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
 * T94d binds the tools plane, the built-ins, the final-output check, the model client's per-run ports
 * and call recorder, and the run's decision point in its three places (ADR-302, ADR-303). T94e binds
 * the run's spend (its journal, meter, guard and admission bound) and its broker at admission: each run
 * connects its own broker before the compile, and inside the run's `createRun`, after the header,
 * records `load`, `bind` (with the custody report) and the model placement's `mint`, then builds the
 * model route that the kernel's handle and client resolve to (ADR-304, ADR-305).
 */
import {
  type AmbientDeps,
  type ContentRef,
  type Digest,
  type JsonObject,
  type JsonValue,
  type Issue,
  type ProducerRef,
  type Refusal,
  type Result,
  type RunRef,
  type SchemaRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Authorization,
  AuthorizationGuard,
  DecisionContext,
  DecisionPoint,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type { RunEnv, RunSpec } from "@heniochos/contracts/harness";
import type { EffectGate, RunWriter } from "@heniochos/contracts/run";
import type { AuthorityConfig, AuthorityDeps, PlacementInput } from "@heniochos/authority";
import { assemble, createPlanBinder } from "@heniochos/compose";
import { createEffectGate } from "@heniochos/effects";
import {
  type AssemblyDeps,
  type KernelDefinition,
  type RunMode,
  createKernelFromAssembly,
} from "@heniochos/kernel";
import { CONTENT_EPOCH, type LedgerWriter } from "@heniochos/ledger";
import type { LoadedWorkspace } from "@heniochos/sandbox";
import {
  type OutputBudget,
  type ToolRegistry,
  createOutputCheck,
  toolsFromAssembly,
} from "@heniochos/tools";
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
import { connectRunBroker, grantedSecrets } from "./run-broker.js";
import { runBound, runBudget } from "./run-budget.js";
import { runDecisions } from "./run-decide.js";
import { runCalls } from "./run-model.js";
import { materializeHook, placementHandle, planStore, producersOf } from "./run-parts.js";
import { runRecorder, recordSink } from "./run-records.js";
import { type ComposedToolPlane, composedToolPlane, runCodingTools } from "./run-tools.js";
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
  /** The run's minimal C0 mode (REQ-POS-1306; A-11): its tool set and its sandbox variant; none for a full run. */
  readonly mode?: RunMode;
  /** The run's admission facts and its definition and repository layers. */
  readonly admission: Pick<Parameters<typeof runAdmission>[0], "facts" | "layers">;
  /** The test command and the task a verified definition binds; none for one that declares no validator. */
  readonly verification?: {
    readonly config: TestCommandConfig;
    readonly task: CodingTaskFields;
    readonly limits?: AttemptLimits;
  };
}
/**
 * The per-run seams later inserts bind, each a `contracts` type (ADR-301 lists each with its insert).
 * The tariff stays a typed input: no part maps a price record to one, and none is fetched (ADR-305).
 */
export interface ComposedRunSeams extends Pick<
  AssemblyDeps,
  "project" | "tools" | "decisions" | "tariff"
> {
  /** The validator's budget admission (T94n, by worker ruling 1 for T94e). */
  readonly validationBudget: TestCommandDeps["budget"];
  /** The validator's own decision context (T94f). */
  readonly validationContext: (run: RunRef) => DecisionContext;
  /** `definitionComponents`' host-held `instructions` filler (T94g). */
  readonly fillers: Pick<DefinitionFillers, "instructions">;
  /** The model route's request: its endpoint and bound capability records; the run binds `identify` and `content`, and mints the credentials. */
  readonly model: Omit<ModelRouteRequest, "identify" | "content" | "credentials">;
  /** The plan's schema store: a declared final output's schema by its `SchemaRef`; without it, a run declaring one is refused at start. */
  readonly output?: { readonly schemas: (ref: SchemaRef) => JsonObject | undefined };
  /** The run's tool registry; default the assembly's (`toolsFromAssembly`). */
  readonly registry?: ToolRegistry;
}
export interface ComposedRunDeps extends AmbientDeps {
  /** A started composition: its store, model, sandbox, keystore and egress fields. */
  readonly composition: Pick<
    LiveCoreComposition,
    "store" | "model" | "sandbox" | "keystore" | "egress"
  >;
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
  /** The run's tools plane, when its decision inputs are bound. */
  readonly tools: () => ComposedToolPlane | undefined;
}

const MEDIATION = {
  origin: "mediated",
  missing: [],
  placement: "workload",
  coverage: [],
  completeness: "complete",
} as const;
const utf8 = (s: string) => new TextEncoder().encode(s);

/**
 * Starts one composed run of `request.definition`; resolves the started run, or a refusal or compose's
 * issues before it starts. The run's broker is connected first and closed when the run exits, or as
 * soon as the start is refused; a second run connected while one is open meets the sidecar's refusal.
 */
export async function startComposedRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
): Promise<Result<ComposedRun, Refusal | readonly Issue[]>> {
  const live = deps.composition.store();
  if (!live.ok) {
    return live;
  }
  const now = () => deps.clock?.now() ?? Date.now();
  const calls = { identify: (() => undefined) as never, content: undefined } as {
    identify: ModelRouteRequest["identify"];
    content: ModelRouteRequest["content"];
  };
  const broker = await connectRunBroker({
    run: request.run,
    composition: deps.composition,
    reader: live.value.ledger.reader,
    secrets: grantedSecrets(deps.authority.policies as readonly unknown[] | undefined),
    route: {
      ...deps.seams.model,
      identify: (r) => calls.identify(r),
      get content() {
        return calls.content;
      },
    } as Omit<ModelRouteRequest, "credentials">,
    now,
  });
  if (!broker.ok) {
    return broker;
  }
  const started = await startOver(request, deps, live.value, broker.value, calls);
  if (!started.ok) {
    broker.value.abandon();
    await broker.value.close();
    return started;
  }
  const { handle } = started.value;
  // The run's exit resolves once its broker has closed, so the next run's client finds the sidecar free.
  const exit = handle.exit.then(
    async (x: unknown) => (await broker.value.close(), x),
    async (e: unknown) => {
      await broker.value.close();
      throw e;
    },
  );
  const closing = new Proxy(handle, {
    get: (t, k) => {
      if (k === "exit") {
        return exit;
      }
      const v: unknown = Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
  return ok({ ...started.value, handle: closing });
}

async function startOver(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  liveStore: Extract<ReturnType<ComposedRunDeps["composition"]["store"]>, { ok: true }>["value"],
  broker: Extract<Awaited<ReturnType<typeof connectRunBroker>>, { ok: true }>["value"],
  late: { identify: ModelRouteRequest["identify"]; content: ModelRouteRequest["content"] },
): Promise<Result<ComposedRun, Refusal | readonly Issue[]>> {
  const { run, definition, overlay } = request;
  const live = { value: liveStore };
  const kinds = [...definition.plan.components, ...(overlay?.plan.components ?? [])].map(
    (c) => c.declaration.kind,
  );
  const digests = deps.host.implDigests(kinds);
  const compiled = compileDefinition(definition, {
    ...(overlay ? { overlay } : {}),
    implDigests: digests.digests,
    credentialChecks: broker.checks,
  });
  if (!compiled.ok) {
    return compiled;
  }
  const producers = producersOf(compiled.value);
  if (!producers.ok) {
    return producers;
  }
  const { ledger } = live.value;
  let writer: LedgerWriter | undefined;
  let gate: EffectGate | undefined;
  const envelope = compiled.value.plan.bindings.envelope as KernelDefinition["envelope"];
  const model = compiled.value.plan.bindings.model.ref;
  // The model client's per-run ports and recorder, over observe-only wraps of the ledger and the meter (ADR-302).
  // The client and the base are the run's broker's, built lazily inside `createRun` (ADR-305).
  const calls = runCalls({
    run,
    ledger,
    reader: ledger.reader,
    writer: () => writer,
    client: () => broker.client,
    baseUrl: () => broker.base(),
    observer: "sdk.composed-run",
  });
  late.identify = calls.identify;
  late.content = calls.content;
  // The run's spend over the scope's store (ADR-305): its journal, meter and guard factory.
  const budget = runBudget({
    run,
    principal: request.spec.principal as string,
    conversation: request.spec.conversation.conversation as string,
    envelope,
    ledger,
  });
  const capabilities = (deps.seams.model.capabilities ?? []).find(
    (c) => c.model.endpoint === model.endpoint && c.model.model === model.model,
  );
  let completing = 0;
  const handed = () => writer as RunWriter | undefined;
  const records = (sink: RunEnv["sink"]) => {
    const r = { sink, writer: handed, completing: () => completing > 0 };
    return { record: runRecorder(run, r), sink: recordSink(r) };
  };
  // The run's decision point, built once admission has taken the run's authority (ADR-303).
  const decisions = runDecisions(() => admission.authority(), {
    approvalDeadlineMs: envelope.timeouts.approvalDeadlineMs,
    permitTtlMs: envelope.timeouts.stepMs,
  });
  // The sandbox core's guard answers `absent` until the run's authority is taken, then defers to the point's.
  const authorizations: AuthorizationGuard = {
    use: (ref, call) => (admission.authority() ? decisions.guard.use(ref, call) : "absent"),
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
    ...decisions.gate,
    async decide(effect, context, options) {
      const d = await decisions.gate.decide(effect, context, options);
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
  // The run's built-ins: `definitionComponents`' `tools` filler, built per run before its assembly (ADR-302).
  const store = { writer: () => writer, reader: ledger.reader };
  const finalOutput = envelope.validation.finalOutput;
  const submit = finalOutput ? deps.seams.output?.schemas(finalOutput) : undefined;
  const knob = compiled.value.plan.instances.find(
    (i) => i.identity.kind === "@heniochos/tools#codingTools",
  )?.knobs.output as OutputBudget | undefined;
  const root = request.placement.workspace?.[0];
  if (root === undefined) {
    return err(
      refusal("config_invalid", "the run's placement names its workspace root", [
        "placement",
        "workspace",
      ]),
    );
  }
  const coding = runCodingTools(
    {
      root,
      fence: request.placement.fence,
      ...(knob ? { output: knob } : {}),
      ...(submit ? { submit } : {}),
    },
    store,
  );
  const plans = planStore(live.value.scope);
  const bound = await createPlanBinder({}, { plans }).bind(run, compiled.value.resolution);
  if (!bound.ok) {
    return bound;
  }
  const assembled = await assemble(bound.value, {
    components: [
      ...definitionComponents(compiled.value, {
        ...deps.seams.fillers,
        tools: coding,
        ...(validator ? { validator } : {}),
      }),
    ],
    seams: {},
  });
  if (!assembled.ok) {
    return assembled;
  }
  const assembledTools = toolsFromAssembly(assembled.value);
  if (!assembledTools.ok) {
    return assembledTools;
  }
  const registry = deps.seams.registry ?? assembledTools.value.registry;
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
        decisionDrafts: decisions.drafts,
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
  // The tools plane, with the run's decision inputs (ADR-302); the kernel binds tools only with them.
  const inputs = deps.seams.decisions;
  let plane: ComposedToolPlane | undefined;
  if (inputs) {
    if (!capabilities) {
      return err(
        refusal(
          "capabilities_unknown",
          "the run's surface is compiled over its model's bound capability record",
          ["seams", "model", "capabilities"],
        ),
      );
    }
    const built = composedToolPlane({
      ...store,
      run,
      ...(request.mode ? { mode: request.mode } : {}),
      registry,
      coding,
      capabilities,
      model: model.model,
      gate: () => gate,
      context: (r, e) => inputs.context(r, e),
      decide: decisions.point,
      placement: exec,
    });
    if (!built.ok) {
      return built;
    }
    plane = built.value;
  }
  // The final-output check, over the plan's schema store and the run's content writer (D-T68-5, D-T65-5).
  const output =
    deps.seams.output && finalOutput
      ? createOutputCheck({
          schema: (ref) => deps.seams.output?.schemas(ref),
          store: async (v: JsonValue) => capture(utf8(JSON.stringify(v)), "application/json"),
          maxRepairAttempts: envelope.validation.maxRepairAttempts,
        })
      : undefined;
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
  // This ticket's `createRun` wrap, stacked outside T94d's observe-only one: producers pass through as
  // given. After the header it settles the grants, records the broker's admission and opens the account.
  const admitting: AssemblyDeps["ledger"] = {
    reader: calls.ledger.reader,
    describe: () => calls.ledger.describe(),
    async createRun(header, ...rest) {
      const opened = await calls.ledger.createRun(header, ...rest);
      if (!opened.ok || header.start !== "started") {
        broker.abandon();
        return opened;
      }
      const admitted = await broker.admit(opened.value, admission.authorized, (o) =>
        admission.recorded?.(run, o),
      );
      const funded = admitted.ok
        ? await budget.open(broker.key() as Uint8Array, CONTENT_EPOCH)
        : admitted;
      // Refused after the header: the kernel suspends the run before its loop, so no model call is made.
      return funded.ok ? opened : err(funded.error as never);
    },
  };
  const kernel = createKernelFromAssembly(bound.value.binding, assembled.value, {
    definition: {
      strategy,
      envelope,
      model,
      ...request.limits,
      ...(request.mode ? { mode: request.mode } : {}),
    },
    ledger: admitting,
    guard: budget.guard,
    project: seams.project,
    calls: calls.recorder,
    ...((seams.tools ?? plane) ? { tools: seams.tools ?? plane } : {}),
    ...(inputs
      ? {
          decisions: {
            ...inputs,
            facts: (e, f) => {
              inputs.facts?.(e, f);
              decisions.facts(e, f);
            },
          },
        }
      : {}),
    registry,
    ...(output ? { output } : {}),
    // The composed run stores each request's body (K4 §3.3; ruling 0 for T94d, point 2).
    capture: { requestBody: "digest+artifact" },
    bound: runBound(() => broker.client, seams.tariff, capabilities),
    ...(seams.tariff ? { tariff: seams.tariff } : {}),
    credentials: broker.handle,
    admission,
    materialize: ready,
    ...(completion ? { completion } : {}),
    producers: [{ part: "effects" }, { part: "tools" }, { part: "egress" }, ...producers.value],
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
    decide: decisions.point,
    budget: calls.meter(budget.meter),
    model: broker.client,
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
    tools: () => plane,
  });
}
