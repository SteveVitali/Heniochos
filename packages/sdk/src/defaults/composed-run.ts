/**
 * The composed coding run's start (T94 ruling 1, T94c's entry; REQ-DX-110 as a part; ADR-301).
 * `startComposedRun` starts one run of a published definition over a started `LiveCoreComposition`:
 * 1. it compiles the definition with the implementation digests the host port reads (`implDigests`),
 *    binds the plan through compose's binder over the composition's in-process plan store, and
 *    assembles it with `definitionComponents`' fillers, verify's test command as the real validator;
 * 2. it builds the kernel from the assembly with the run's admission seam, its materialise hook, the
 *    completion gate `pairCompletionGate` pairs, and each non-silent instance's producer;
 * 3. it starts the run over the scope's SQLite store.
 * The run's `env.exec` is a handle on the run's one placement that refuses `not_admitted` until
 * admission has placed the run, then dispatches to the sandbox core's handle over the placement's
 * admitted profile. Every seam a later insert binds is a typed input of `ComposedRunSeams`.
 */
import {
  type AmbientDeps,
  type ContentRef,
  type Digest,
  type Issue,
  type ProducerRef,
  type Refusal,
  type Result,
  type RunRef,
  ok,
} from "@heniochos/contracts";
import type {
  Authorization,
  AuthorizationGuard,
  DecisionContext,
  DecisionPoint,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type { RunEnv, RunSpec } from "@heniochos/contracts/harness";
import type { DecisionDrafts, EffectGate, RunWriter } from "@heniochos/contracts/run";
import type { AuthorityConfig, AuthorityDeps, PlacementInput } from "@heniochos/authority";
import { assemble, createPlanBinder } from "@heniochos/compose";
import { createEffectGate } from "@heniochos/effects";
import {
  type AssemblyDeps,
  type KernelDefinition,
  createKernelFromAssembly,
} from "@heniochos/kernel";
import type { LedgerWriter } from "@heniochos/ledger";
import type { LoadedWorkspace } from "@heniochos/sandbox";
import {
  type AttemptLimits,
  type TaskValidator,
  type TestCommandConfig,
  type TestCommandDeps,
  createTestCommand,
} from "@heniochos/verify";
import {
  type DefinitionFillers,
  type PublishedDefinition,
  compileDefinition,
  definitionComponents,
} from "./assembly.js";
import { pairCompletionGate } from "./completion.js";
import type { CompositionHost } from "./host.js";
import type { LiveCoreComposition } from "./live.js";
import type { ModelRouteRequest } from "./model-route.js";
import type { DefinitionOverlay } from "./overlays.js";
import { runAdmission } from "./run-admission.js";
import { materializeHook, placementHandle, planStore, producersOf } from "./run-parts.js";
import { runRecorder, recordSink } from "./run-records.js";
import { type CodingTaskFields, bindCodingTask } from "./task.js";

/** One run to start: the definition, the run's identity, its workspace and its verification. */
export interface ComposedRunRequest {
  readonly definition: PublishedDefinition;
  readonly overlay?: DefinitionOverlay;
  readonly run: RunRef;
  readonly spec: RunSpec;
  /** The kernel definition values no published data carries at C0 (REQ-KRN-114's closure reserve, the output cap). */
  readonly limits: Pick<KernelDefinition, "maxOutputTokens" | "closure">;
  /** The run's one placement: its id, its workspace roots and its holder generation. */
  readonly placement: Pick<PlacementInput, "id" | "workspace" | "forbids" | "presets"> & {
    readonly fence: HolderGeneration;
  };
  /** The workspace the hook materialises into the placement's root before its first command. */
  readonly workspace?: { readonly manifest: LoadedWorkspace; readonly root: string };
  /** The run's admission facts and its definition and repository layers. */
  readonly admission: Pick<Parameters<typeof runAdmission>[0], "facts" | "layers">;
  /** The test command and the task a verified definition binds; none for one that declares no validator. */
  readonly verification?: {
    readonly config: TestCommandConfig;
    readonly task: CodingTaskFields;
    readonly limits?: AttemptLimits;
  };
}
/** The per-run seams later inserts bind, each a `contracts` type (ADR-301 lists each with its insert). */
export interface ComposedRunSeams extends Pick<
  AssemblyDeps,
  "guard" | "project" | "calls" | "tools" | "decisions" | "bound" | "tariff"
> {
  /** The run's budget meter (`env.budget`) and the validator's budget admission (T94e). */
  readonly budget: RunEnv["budget"];
  readonly validationBudget: TestCommandDeps["budget"];
  /** The validator's own decision context (T94f). */
  readonly validationContext: (run: RunRef) => DecisionContext;
  /** The decide port (T94d): the run's and its effect gate's `decide`, its drafts, and the sandbox core's guard. */
  readonly decide: {
    readonly point: DecisionPoint;
    readonly drafts: DecisionDrafts;
    readonly guard: AuthorizationGuard;
  };
  /** `definitionComponents`' host-held `tools` (T94d) and `instructions` (T94g) fillers. */
  readonly fillers: Pick<DefinitionFillers, "tools" | "instructions">;
  /** The model route's request: its placement's minted credentials (T94e) and the call identity (T94d). */
  readonly model: ModelRouteRequest;
}
export interface ComposedRunDeps extends AmbientDeps {
  /** A started composition: its store, model and sandbox fields. */
  readonly composition: Pick<LiveCoreComposition, "store" | "model" | "sandbox">;
  readonly host: CompositionHost;
  /** The host's authority configuration (policy layers read by `readPolicyFiles`, protected roots, broker endpoints, operator settings). */
  readonly authority: AuthorityConfig;
  /** The host's `LocalIdentity`, which binds the operator layer. */
  readonly identity?: AuthorityDeps["identity"];
  readonly seams: ComposedRunSeams;
}
/** A started composed run: its compiled plan's digest and identification, the run's handle and its gate. */
export interface ComposedRun {
  readonly planDigest: Digest;
  readonly identified: boolean;
  readonly unread: readonly string[];
  readonly producers: readonly ProducerRef[];
  readonly handle: ReturnType<ReturnType<typeof createKernelFromAssembly>["start"]>;
  /** The run's effect gate, once the header committed. */
  readonly gate: () => EffectGate | undefined;
}

const MEDIATION = {
  origin: "mediated",
  missing: [],
  placement: "workload",
  coverage: [],
  completeness: "complete",
} as const;
const utf8 = (s: string) => new TextEncoder().encode(s);

/** Starts one composed run of `request.definition`; resolves the started run, or a refusal or compose's issues before it starts. */
export async function startComposedRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
): Promise<Result<ComposedRun, Refusal | readonly Issue[]>> {
  const { run, definition, overlay } = request;
  const live = deps.composition.store();
  if (!live.ok) {
    return live;
  }
  const kinds = [...definition.plan.components, ...(overlay?.plan.components ?? [])].map(
    (c) => c.declaration.kind,
  );
  const digests = deps.host.implDigests(kinds);
  const compiled = compileDefinition(definition, {
    ...(overlay ? { overlay } : {}),
    implDigests: digests.digests,
  });
  if (!compiled.ok) {
    return compiled;
  }
  const producers = producersOf(compiled.value);
  if (!producers.ok) {
    return producers;
  }
  const route = deps.composition.model(deps.seams.model);
  if (!route.ok) {
    return route;
  }
  const { ledger } = live.value;
  let writer: LedgerWriter | undefined;
  let gate: EffectGate | undefined;
  let completing = 0;
  const handed = () => writer as RunWriter | undefined;
  const records = (sink: RunEnv["sink"]) => {
    const r = { sink, writer: handed, completing: () => completing > 0 };
    return { record: runRecorder(run, r), sink: recordSink(r) };
  };
  // The sandbox core's guard answers `absent` until the run's authority is taken, then defers to the decide port's.
  const authorizations: AuthorizationGuard = {
    use: (ref, call) => (admission.authority() ? deps.seams.decide.guard.use(ref, call) : "absent"),
  };
  const admission = runAdmission({
    scope: live.value.scope,
    config: deps.authority,
    ...(deps.identity ? { identity: deps.identity } : {}),
    ids: () => deps.ids?.next() ?? crypto.randomUUID(),
    facts: request.admission.facts,
    ...(request.admission.layers ? { layers: request.admission.layers } : {}),
    placement: { kind: "exec", ...request.placement },
    selection: definition.mode,
    sandbox: (r) => deps.composition.sandbox(r),
    record: records,
    authorizations,
    writer: handed,
  });
  // The materialise hook runs once, before the placement's first command, whichever path calls first.
  let materialized: Promise<Refusal | null> | undefined;
  const hooks: { materialize?: (placement: string) => Promise<Refusal | null> } = {};
  const ready = () =>
    (materialized ??= hooks.materialize
      ? hooks.materialize(request.placement.id)
      : Promise.resolve(null));
  const exec = placementHandle(request.placement, admission, ready);
  // The effect gate's decisions, by effect ordinal: a validator's command carries the authorization
  // its own effect was minted, stamped as T64a's permit handle stamps a tool call's (D-T87a-6).
  const minted = new Map<number, Authorization>();
  const point: DecisionPoint = {
    ...deps.seams.decide.point,
    async decide(effect, context, options) {
      const d = await deps.seams.decide.point.decide(effect, context, options);
      if (d.verdict === "permit") {
        minted.set(effect.effect.ordinal, d.authorization);
      }
      return d;
    },
  };
  let dispatching: Authorization | undefined;
  const validatorExec: ExecHandle = {
    placement: exec.placement,
    get capabilities() {
      return exec.capabilities;
    },
    exec: (command, r, options) =>
      exec.exec(command, dispatching ? { ...r, authorization: dispatching } : r, options),
    readFile: (path, options) => exec.readFile(path, options),
    writeFile: (path, bytes, options) => exec.writeFile(path, bytes, options),
    list: (path, options) => exec.list(path, options),
    close: () => exec.close(),
  };
  const validatorGate = (g: EffectGate): Pick<EffectGate, "run"> => ({
    run: (proposal, context, attempt, options) =>
      g.run(
        proposal,
        context,
        (permit) => {
          dispatching = minted.get(permit.effect);
          return attempt(permit);
        },
        options,
      ),
  });
  // The validator: verify's test command over the run's gate, decision context, handle and content.
  const config = request.verification?.config;
  const testCommand = (seams: TestCommandDeps) =>
    createTestCommand(config as TestCommandConfig, seams);
  const unopened = () => Promise.reject(new RangeError("no run is open"));
  const early = config
    ? testCommand({
        gate: { run: unopened },
        context: deps.seams.validationContext(run),
        exec: validatorExec,
        fence: request.placement.fence,
        budget: deps.seams.validationBudget,
        propose: unopened,
        capture: unopened,
      }).binding
    : undefined;
  let command: TaskValidator | undefined;
  const capture = async (value: Uint8Array, mediaType: string) => {
    const r = await (writer as LedgerWriter).content.capture({ bytes: value, mediaType });
    if (!r.ok) {
      throw new RangeError(r.error.reason);
    }
    return r.value.ref as ContentRef;
  };
  const validator: TaskValidator | undefined =
    early &&
    ({
      get binding() {
        return command?.binding ?? early;
      },
      validate: (requirement, target, options) =>
        (command as TaskValidator).validate(requirement, target, options),
    } as TaskValidator);
  const plans = planStore(live.value.scope);
  const bound = await createPlanBinder({}, { plans }).bind(run, compiled.value.resolution);
  if (!bound.ok) {
    return bound;
  }
  const assembled = await assemble(bound.value, {
    components: [
      ...definitionComponents(compiled.value, {
        ...deps.seams.fillers,
        ...(validator ? { validator } : {}),
      }),
    ],
    seams: {},
  });
  if (!assembled.ok) {
    return assembled;
  }
  const strategy = overlay?.strategy ?? definition.strategy;
  const task =
    config && request.verification
      ? bindCodingTask(definition, config, request.verification.task)
      : undefined;
  const paired = pairCompletionGate(
    { strategy },
    { run, assembly: assembled.value },
    {
      ...(task ? { task } : {}),
      ...(request.verification?.limits ? { limits: request.verification.limits } : {}),
      snapshot: async () =>
        (request.workspace?.manifest.digest ?? compiled.value.planDigest) as Digest,
      history: ledger.reader,
      ...(deps.clock ? { clock: deps.clock } : {}),
    },
  );
  // The kernel runs `beforeFinish` and `admit` in the completion section: the sandbox's records take the handed writer then.
  const completion: AssemblyDeps["completion"] =
    paired &&
    ((r, s) => {
      const g = paired(r, s);
      const inSection =
        <A extends unknown[], T>(f: (...a: A) => Promise<T>) =>
        async (...a: A): Promise<T> => {
          completing += 1;
          try {
            return await f(...a);
          } finally {
            completing -= 1;
          }
        };
      return {
        ...g,
        beforeFinish: inSection(g.beforeFinish.bind(g)),
        admit: inSection(g.admit.bind(g)),
      };
    });
  const opened = (w: RunWriter) => {
    writer = w as LedgerWriter;
    gate = createEffectGate(
      {},
      {
        writer: w,
        reader: ledger.reader,
        lease: (w as LedgerWriter).lease,
        decide: point,
        decisionDrafts: deps.seams.decide.drafts,
        ...(deps.clock ? { clock: deps.clock } : {}),
      },
    );
    if (config) {
      command = testCommand({
        gate: validatorGate(gate),
        context: deps.seams.validationContext(run),
        exec: validatorExec,
        fence: request.placement.fence,
        budget: deps.seams.validationBudget,
        propose: async (intent) => {
          const args = await capture(
            utf8(JSON.stringify({ argv: intent.argv })),
            "application/json",
          );
          return {
            tool: { id: intent.tool, version: config.version },
            spec: intent.spec,
            args,
            preview: args,
            requirements: [intent.requirement],
            origin: "kernel",
            mediation: MEDIATION,
            timeoutMs: intent.timeoutMs,
          } as never;
        },
        capture: async (bytes) =>
          ok({
            content: await capture(bytes, "text/plain"),
            label: await capture(
              utf8(JSON.stringify({ integrity: "untrusted", source: "verify.test-command" })),
              "application/json",
            ),
          }),
      });
    }
  };
  const effects = new Proxy({} as EffectGate, {
    get: (_t, k) =>
      k === "then"
        ? undefined
        : k === "stopped"
          ? gate?.stopped
          : (...a: unknown[]) =>
              (gate as unknown as Record<string | symbol, (...x: unknown[]) => unknown>)[k]?.(...a),
  });
  const { seams } = deps;
  const kernel = createKernelFromAssembly(bound.value.binding, assembled.value, {
    definition: {
      strategy,
      envelope: compiled.value.plan.bindings.envelope as KernelDefinition["envelope"],
      model: compiled.value.plan.bindings.model.ref,
      ...request.limits,
    },
    ledger,
    guard: seams.guard,
    project: seams.project,
    calls: seams.calls,
    ...(seams.tools ? { tools: seams.tools } : {}),
    ...(seams.decisions ? { decisions: seams.decisions } : {}),
    ...(seams.bound ? { bound: seams.bound } : {}),
    ...(seams.tariff ? { tariff: seams.tariff } : {}),
    credentials: route.value.credentials,
    admission,
    materialize: ready,
    ...(completion ? { completion } : {}),
    producers: [{ part: "effects" }, ...producers.value],
    opened,
    ids: { next: () => run.run },
    ...(deps.clock ? { clock: deps.clock } : {}),
  } as AssemblyDeps);
  hooks.materialize = materializeHook({
    run,
    ...(request.workspace ? { workspace: request.workspace } : {}),
    handle: () => exec.placed(),
    gate: () => gate,
    record: () => admission.recorder(),
    reader: ledger.reader,
    context: deps.seams.validationContext,
    capture,
  });
  const handle = kernel.start(request.spec, {
    sink: { append: () => Promise.reject(new RangeError("the kernel appends through its writer")) },
    decide: seams.decide.point,
    budget: seams.budget,
    model: route.value.client,
    effects,
    exec,
  } as unknown as RunEnv);
  return ok({
    planDigest: compiled.value.planDigest,
    identified: compiled.value.plan.identified,
    unread: digests.unread,
    producers: producers.value,
    handle,
    gate: () => gate,
  });
}
