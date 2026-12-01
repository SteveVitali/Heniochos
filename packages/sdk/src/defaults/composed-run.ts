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
 * model route that the kernel's handle and client resolve to (ADR-304, ADR-305). T94g.1 binds the run's
 * context plane: the message projection over the plan's assembler and `KernelDeps.compaction` over the
 * plan's chain and the real state port (`runContextPlane`), the model client's observe-only wrap that
 * gives each completed call its response, and the tools plane's `rejected` (ADR-310). T94h binds the
 * kernel's input port, given the scope's request committer, and the engine's start, which keeps each
 * run's approvals and records the stored definition's digest on the plan binding (ADR-311).
 */
import {
  type AmbientDeps,
  type ContentRef,
  type Digest,
  type JsonObject,
  type JsonValue,
  type Issue,
  type ProducerRef,
  type RecordRef,
  type Refusal,
  RefusedError,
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
  DecisionPoint,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration, ProbeReport } from "@heniochos/contracts/compute";
import type { RunEnv, RunSpec } from "@heniochos/contracts/harness";
import type {
  EffectGate,
  EventSink,
  ExecutionEnvelopePolicy,
  ReservationHold,
  RunLease,
  RunWriter,
} from "@heniochos/contracts/run";
import {
  type AuthorityConfig,
  type AuthorityDeps,
  type LocalIdentity,
  type PlacementInput,
  type RunAuthority,
  type WorkspaceResidual,
  residualsOf,
  unknownPolicy,
} from "@heniochos/authority";
import { assemble, createPlanBinder } from "@heniochos/compose";
import type { RequestCommitter } from "@heniochos/budget";
import { type DormantKnob, HANDLE_TABLE, TRANSCRIPT } from "@heniochos/context";
import { createEffectGate } from "@heniochos/effects";
import { createResumer } from "@heniochos/effects/replay";
import {
  type AssemblyDeps,
  type DecisionInputs,
  type InputPort,
  KERNEL_PRODUCERS,
  type KernelDefinition,
  type ResumeBinding,
  type ResumePort,
  type RunMode,
  createKernelFromAssembly,
  headerProducers,
} from "@heniochos/kernel";
import {
  CONTENT_EPOCH,
  type LedgerWriter,
  type RunLedger,
  SPEC_VERSIONS,
  decodeEvent,
  loadKindRegistry,
  longHitl,
} from "@heniochos/ledger";
import { failedDraft } from "@heniochos/model";
import type { LoadedWorkspace, SandboxSessionRef } from "@heniochos/sandbox";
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
import { type RunApprovals, runApprovals, runContext } from "./run-approvals.js";
import { type RunBroker, connectRunBroker, grantedSecrets } from "./run-broker.js";
import { type RunBudgetInputs, runBound, runBudget } from "./run-budget.js";
import { runDecisions } from "./run-decide.js";
import { runContextPlane } from "./run-context.js";
import { runCalls } from "./run-model.js";
import { materializeHook, placementHandle, planStore, producersOf } from "./run-parts.js";
import { runRecorder, recordSink } from "./run-records.js";
import { FENCE_APPLIED, completedUsage, recoveryActions, takerGeneration } from "./run-takeover.js";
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
  /** The run's one placement: its id and its workspace roots; its holder generation is the ledger's (T94f). */
  readonly placement: Pick<PlacementInput, "id" | "workspace" | "forbids" | "presets">;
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
export interface ComposedRunSeams extends Pick<AssemblyDeps, "tools" | "tariff"> {
  /** The validator's budget admission (T94n, by worker ruling 1 for T94e). */
  readonly validationBudget: TestCommandDeps["budget"];
  /**
   * The kernel's decision inputs: given, the run's tools plane is bound. Every decision's context is the
   * run's own (`runContext`, T94f), so only the facts hook is a seam.
   */
  readonly decisions?: Pick<DecisionInputs, "facts">;
  /** `definitionComponents`' host-held `instructions` filler (T94g). */
  readonly fillers: Pick<DefinitionFillers, "instructions">;
  /** The model route's request: its endpoint and bound capability records; the run binds `identify` and `content`, and mints the credentials. */
  readonly model: Omit<ModelRouteRequest, "identify" | "content" | "credentials">;
  /** The plan's schema store: a declared final output's schema by its `SchemaRef`; without it, a run declaring one is refused at start. */
  readonly output?: { readonly schemas: (ref: SchemaRef) => JsonObject | undefined };
  /** The run's tool registry; default the assembly's (`toolsFromAssembly`). */
  readonly registry?: ToolRegistry;
  /** The compaction chain's summariser role: bound only in a test configuration, since no plan member binds one at C0 (ADR-310). */
  readonly summariser?: { readonly role: string };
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
  /** The run's residuals (REQ-SEC-605): `residualsOf` over its compiled authority, once admission took it. */
  readonly residuals: () => readonly WorkspaceResidual[];
  /** The compaction strategies' threshold knobs no request of the run can reach (K2 §4.4; ADR-310). */
  readonly dormant: readonly DormantKnob[];
}
/** What a resume brings the run's builder (T94f; ADR-307): the reopened authority and the run's records. */
export interface Resumption {
  readonly authority: RunAuthority;
  /** The recorded placement (`sandbox.session.created`), attached at the taker's generation. */
  readonly reference?: SandboxSessionRef;
  /** The placements recovery's fence stops: the recorded one. */
  readonly placements: ReturnType<ResumeBinding["recovery"]> extends infer R
    ? Awaited<R> extends { readonly placements: infer P }
      ? P
      : never
    : never;
  /** The placements' recorded probe reports (`sandbox.probe.recorded`), which a resumed `any` run is offered. */
  readonly probes: readonly ProbeReport[];
  /** The run's account as its accounting stream holds it. */
  readonly taken: NonNullable<RunBudgetInputs["taken"]>;
  /** Told the taken-over writer at the hand-over, for the reopened authority's later grant changes. */
  readonly handed?: (writer: RunWriter) => void;
}
/** What the engine binds beside the request (ADR-311): the stored definition's digest, and its request committer. */
export interface BuildOptions {
  /** Recorded on the plan binding as the run's definition (`compose.plan.bound`'s `definitionDigest`). */
  readonly definitionDigest?: Digest;
  /** The engine's request committer: given, the run's input port is bound, so it takes input and a cancellation. */
  readonly commit?: RequestCommitter;
}
/** A started run, with its approvals kept for the engine (ADR-311); `startComposedRun` drops them. */
export interface StartedRun {
  readonly run: ComposedRun;
  readonly approvals: () => RunApprovals | undefined;
}
/** A built run: the kernel over its assembly and the environment it runs in, before it starts or resumes. */
interface BuiltRun extends Omit<ComposedRun, "handle"> {
  readonly kernel: ReturnType<typeof createKernelFromAssembly>;
  readonly env: RunEnv;
  /** The run's writer once handed over, for the lease rule. */
  readonly writer: () => LedgerWriter | undefined;
  /** The run's approval mediator and revalidator, built over its handed writer (ADR-307 decision 6); kept off `ComposedRun`, which yields no capability (REQ-POS-221). */
  readonly approvals: () => RunApprovals | undefined;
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
  const started = await startRun(request, deps);
  return started.ok ? ok(started.value.run) : started;
}

/** `startComposedRun`'s body, which keeps the run's approvals and binds `options` (the engine's `launch`). */
export async function startRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  options: BuildOptions = {},
): Promise<Result<StartedRun, Refusal | readonly Issue[]>> {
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
  const built = await buildRun(request, deps, live.value, broker.value, calls, undefined, options);
  if (!built.ok) {
    broker.value.abandon();
    await broker.value.close();
    return built;
  }
  const { kernel, env, writer, approvals, ...started } = built.value;
  const handle = kernel.start(request.spec, env);
  return ok({
    run: {
      ...started,
      handle: closingWith(handle, broker.value, () =>
        releaseRecordedStop(live.value.ledger, writer()),
      ),
    },
    approvals,
  });
}

/**
 * The lease rule (D-T78-4; ADR-307): the kernel releases only a resumed run's lease, and a recorded and
 * an unrecorded driver stop give the same exit. So once a fresh run's exit is a suspension, the
 * composition reads the run's head, and only a committed `ledger.run.suspended` naming a driver stop
 * releases the writer's lease, so the next process takes over at once (`released`). After an
 * unrecorded stop, or `superseded`, the lease is kept, and a takeover waits for it.
 */
export async function releaseRecordedStop(
  ledger: Pick<RunLedger, "reader">,
  writer: LedgerWriter | undefined,
): Promise<void> {
  if (!writer) {
    return;
  }
  let last: { kind: string; payload: unknown } | undefined;
  for await (const e of ledger.reader.events(writer.run)) {
    last = e;
  }
  const stop = (last?.payload as { driverStop?: string } | undefined)?.driverStop;
  if (last?.kind === "ledger.run.suspended" && stop !== undefined && stop !== "superseded") {
    await writer.lease.release().catch(() => undefined);
  }
}

/** The run's handle, whose exit resolves once the run's broker has closed, so the next run finds the sidecar free. */
export function closingWith(
  handle: ComposedRun["handle"],
  broker: Pick<RunBroker, "close">,
  suspended: () => Promise<void> = async () => undefined,
): ComposedRun["handle"] {
  const exit = handle.exit.then(
    async (x: unknown) => (
      (x as { kind?: string }).kind === "suspended" && (await suspended()),
      await broker.close(),
      x
    ),
    async (e: unknown) => {
      await broker.close();
      throw e;
    },
  );
  return new Proxy(handle, {
    get: (t, k) => {
      if (k === "exit") {
        return exit;
      }
      const v: unknown = Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
}

/**
 * The run's builder, shared by `startComposedRun` and `resumeComposedRun` (T94f; ADR-307): it compiles
 * and binds the definition, assembles it and builds the kernel over the same seams, so a resume's code
 * identity is the start's. Given a `resumption`, the kernel's `resume` binding is the composition's
 * resumer port, whose `effects` factory hands the taken-over writer to every seam the start's `opened`
 * and `createRun` wrap bind.
 */
export async function buildRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  liveStore: Extract<ReturnType<ComposedRunDeps["composition"]["store"]>, { ok: true }>["value"],
  broker: RunBroker,
  late: { identify: ModelRouteRequest["identify"]; content: ModelRouteRequest["content"] },
  resumption?: Resumption,
  options: BuildOptions = {},
): Promise<Result<BuiltRun, Refusal | readonly Issue[]>> {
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
  // The composition's producers beyond the kernel's, which `headerProducers` orders on the header and on a
  // takeover. The `context` producer is `compact`'s instance, or part-only on a plan with none (ADR-309
  // decision 10), so the context plane's records are attributed on a fresh run and a resumed one alike.
  const extra: ProducerRef[] = [
    { part: "effects" },
    { part: "tools" },
    { part: "egress" },
    ...producers.value,
    ...(producers.value.some((p) => p.part === "context") ? [] : [{ part: "context" }]),
  ];
  const { ledger } = live.value;
  let writer: LedgerWriter | undefined;
  let gate: EffectGate | undefined;
  const envelope = compiled.value.plan.bindings.envelope as KernelDefinition["envelope"];
  const model = compiled.value.plan.bindings.model.ref;
  // The model client's per-run ports and recorder, over observe-only wraps of the ledger and the meter (ADR-302).
  // The client and the base are the run's broker's, built lazily inside `createRun` (ADR-305). The recorder
  // names each request's call and attempt to the context plane, which binds its assembly to them.
  const named = { bind: (_call: number, _attempt: number) => undefined as void };
  const calls = runCalls({
    run,
    ledger,
    reader: ledger.reader,
    writer: () => writer,
    client: () => broker.client,
    baseUrl: () => broker.base(),
    observer: "sdk.composed-run",
    named: (call, attempt) => named.bind(call, attempt),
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
    ...(resumption ? { taken: resumption.taken } : {}),
  });
  // Every decision's context, current at the call (deliverable 2): the start's mediation, the run's facts.
  const context = runContext({
    principal: request.spec.principal as string,
    mode: definition.mode,
    authority: () => admission.authority(),
    writer: () => writer,
    account: budget.account,
    storeEpoch: live.value.scope.storeEpoch,
    // The host's clock: the run's sandbox core reads a permit's expiry on it, so the instant a decision
    // is evaluated at, which its expiry runs from, is read there too (ADR-307 decision 6).
    now: () => Date.now(),
  });
  if (!context.ok) {
    return context;
  }
  const contextOf = context.value;
  // The run's holder generation, read from the ledger at the writer's hand-over (deliverable 3).
  let generation: Promise<HolderGeneration> | undefined;
  const fence = () =>
    generation ?? Promise.reject(new RangeError("the run's generation is read at its hand-over"));
  // The live value the built-ins and the test command carry; the run's handle stamps the resolved one.
  let held: HolderGeneration | undefined;
  const liveFence = {
    get holder() {
      return held?.holder;
    },
    get generation() {
      return held?.generation;
    },
  } as unknown as HolderGeneration;
  const resolveGeneration = (g: Promise<HolderGeneration>) => {
    generation = g.then((v) => ((held = v), v));
    generation.catch(() => undefined);
  };
  // The last committed stop evidence (`sandbox.fence.applied`), which a repeat is decided against (D-T63-3).
  let stopEvidence: RecordRef | undefined;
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
  const decisions = runDecisions(
    () => admission.authority(),
    {
      approvalDeadlineMs: envelope.timeouts.approvalDeadlineMs,
      permitTtlMs: envelope.timeouts.stepMs,
    },
    { current: () => contextOf(run), repeatFence: () => stopEvidence },
  );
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
    ...(request.mode ? { mode: request.mode } : {}),
    hitl: (q) => longHitl(envelope as ExecutionEnvelopePolicy, q),
  });
  // The materialise hook runs once, before the placement's first command, whichever path calls first.
  let materialized: Promise<Refusal | null> | undefined;
  const hooks: { materialize?: (placement: string) => Promise<Refusal | null> } = {};
  const ready = () =>
    (materialized ??= hooks.materialize
      ? hooks.materialize(request.placement.id)
      : Promise.resolve(null));
  const exec = placementHandle(
    {
      id: request.placement.id,
      fence,
      ...(resumption?.reference ? { reference: () => resumption.reference } : {}),
    },
    admission,
    ready,
  );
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
        context: contextOf(run),
        exec: validatorExec,
        fence: liveFence,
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
      fence: liveFence,
      ...(knob ? { output: knob } : {}),
      ...(submit ? { submit } : {}),
    },
    store,
  );
  const plans = planStore(live.value.scope);
  // The engine's stored definition is named on the plan binding as data: compose writes `sdk-built`
  // after `planDigest` is taken, so no plan digest covers it (ADR-311).
  const { resolution } = compiled.value;
  const resolved = options.definitionDigest
    ? {
        ...resolution,
        binding: { ...resolution.binding, definitionDigest: options.definitionDigest },
      }
    : resolution;
  const bound = await createPlanBinder({}, { plans }).bind(run, resolved);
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
  // The writer's hand-over (deliverable 3): at the start's `opened`, or in a resume's `effects` factory.
  let approvals: RunApprovals | undefined;
  // The mediator's principal boundary: the host's `LocalIdentity`, when the deps give the whole identity (T94h).
  const given = deps.identity as Partial<Pick<LocalIdentity, "authorize">> | undefined;
  const boundary =
    typeof given?.authorize === "function"
      ? (given as Pick<LocalIdentity, "authorize">)
      : undefined;
  const handOver = (w: RunWriter, lease: RunLease): EffectGate => {
    writer = w as LedgerWriter;
    const built = runApprovals({
      run,
      writer: w,
      reader: ledger.reader,
      point: decisions.point,
      approved: decisions.approved,
      authority: admission.authority() as RunAuthority,
      context: contextOf,
      principal: request.spec.principal as string,
      ...(boundary ? { identity: boundary } : {}),
    });
    if (!built.ok) {
      throw new RefusedError("sdk", built.error);
    }
    approvals = built.value;
    gate = createEffectGate(
      { onUnknown: unknownPolicy(contextOf(run).residency) },
      {
        writer: w,
        reader: ledger.reader,
        lease,
        decide: point,
        decisionDrafts: decisions.drafts,
        revalidator: approvals.revalidator,
        ...((f) => (f ? { fence: f } : {}))(admission.sandbox()?.sandbox.fence),
        reservations: budget.meter as unknown as ReservationHold,
        ...(deps.clock ? { clock: deps.clock } : {}),
      },
    );
    if (config) {
      command = testCommand({
        gate: validatorGate(gate),
        context: contextOf(run),
        exec: validatorExec,
        fence: liveFence,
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
    return gate;
  };
  const opened = (w: RunWriter) => {
    resolveGeneration(leaseGeneration(ledger, w));
    handOver(w, (w as LedgerWriter).lease);
  };
  // The tools plane, with the run's decision inputs (ADR-302); the kernel binds tools only with them.
  const facts = deps.seams.decisions?.facts;
  const inputs: DecisionInputs | undefined = deps.seams.decisions && {
    context: (r, e) => contextOf(r, e),
    ...(facts ? { facts } : {}),
  };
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
      context: (r, e) => contextOf(r, e),
      decide: decisions.point,
      placement: exec,
    });
    if (!built.ok) {
      return built;
    }
    plane = built.value;
  }
  // The context plane over the plan's assembler and chain, and the run's records (ADR-310).
  const ceilings = (envelope as { readonly budget?: Readonly<Record<string, unknown>> }).budget;
  const most = [ceilings?.input_tokens, ceilings?.total_tokens].find((v) => typeof v === "number");
  const contextPlane = runContextPlane({
    run,
    reader: ledger.reader,
    writer: () => writer,
    assembly: assembled.value,
    plan: { digest: compiled.value.planDigest, instances: compiled.value.plan.instances as never },
    ...(capabilities ? { capabilities } : {}),
    surface: () => plane?.surface,
    host: {
      workspaceRoot: root,
      sandbox: compiled.value.plan.bindings.sandbox.backend,
      network: definition.settings.sandbox.network ?? "none",
      platform: deps.host.facts().platform,
      secretNames: grantedSecrets(deps.authority.policies as readonly unknown[] | undefined).map(
        (r) => r.name,
      ),
    },
    ...(deps.seams.summariser ? { summariser: deps.seams.summariser } : {}),
    reach: {
      ...(typeof most === "number" ? { maxInputTokens: most } : {}),
      outputTokens: request.limits.maxOutputTokens,
    },
  });
  if (!contextPlane.ok) {
    return contextPlane;
  }
  const planeOfContext = contextPlane.value;
  named.bind = (call, attempt) => planeOfContext.bind(call, attempt);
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
  /**
   * A resume's binding (deliverable 3; ADR-307): the composition's port over T41's resumer, which the
   * kernel awaits before the taken-over writer reaches its loop (`kernel.ts:2652–2656`), so the hand-over
   * runs here with no `kernel` change. The resumer's synchronous `effects` factory, called after the
   * takeover and before `recover`, hands the writer over: the generation, the part sink, the sandbox core
   * and its fence, the gate, the mediator and revalidator, and the test command. On the `resumed` answer
   * the port repeats what the start's `createRun` wrap does: the broker's admission (`load`, `bind`,
   * `mint`, the route) and the account's request key. A refusal there releases the lease and answers the
   * kernel with it, typed; the run stays open with its takeover recorded (ruling 4, point 5).
   */
  const resumed = (r: Resumption): ResumeBinding => {
    const registry = loadKindRegistry();
    const resumerDeps: Parameters<typeof createResumer>[1] = {
      ledger: {
        reader: ledger.reader,
        acquire: (q, p, a) => ledger.acquire(q, p, a),
      },
      producers: headerProducers(KERNEL_PRODUCERS, extra),
      effects: (taken) => {
        resolveGeneration(takerGeneration(taken.reader, run));
        const part: EventSink = {
          async append(group) {
            const receipt = await taken.writer.append(group);
            if (group.some((d) => d.kind === FENCE_APPLIED)) {
              stopEvidence = {
                stream: { kind: "run", ref: run },
                seq: receipt.last,
                hash: receipt.head.hash,
              } as RecordRef;
            }
            return receipt;
          },
        };
        r.handed?.(taken.writer);
        const held = admission.resumed(r.authority, part);
        if (held) {
          throw new RefusedError("sdk", held);
        }
        return handOver(taken.writer, taken.lease);
      },
      verify: (q, o) =>
        ledger.verify({ kind: "run", ref: q }, o?.anchor ? { anchor: o.anchor } : {}),
      versions: { supported: SPEC_VERSIONS, decode: (e) => decodeEvent(e, registry) },
      callFailed: failedDraft as Parameters<typeof createResumer>[1]["callFailed"],
      ...(deps.clock ? { clock: deps.clock } : {}),
    };
    const resumer = createResumer({}, resumerDeps);
    const projections = { transcript: TRANSCRIPT, handles: HANDLE_TABLE };
    const finish = async (answer: Result<unknown, Refusal>) => {
      if (!answer.ok || !("writer" in (answer.value as object))) {
        return answer;
      }
      const { writer: w, lease } = answer.value as { writer: RunWriter; lease: RunLease };
      const admitted = await broker.admit(
        w,
        async () => r.authority,
        () => undefined,
      );
      const funded = admitted.ok
        ? await budget.open(broker.key() as Uint8Array, CONTENT_EPOCH)
        : admitted;
      if (!funded.ok) {
        await lease.release().catch(() => undefined);
        return err(funded.error);
      }
      return answer;
    };
    const port = {
      resume: async (q: RunRef, o: object) =>
        finish(await resumer.resume(q, { ...o, projections } as never)),
      unpark: async (q: RunRef, u: unknown, o: object) =>
        finish(await resumer.unpark(q, u as never, { ...o, projections } as never)),
    } as unknown as ResumePort;
    return {
      resumer: port,
      recovery: (q) => ({
        placements: r.placements,
        context: contextOf(q),
        actions: recoveryActions(),
      }),
      usage: (completed) => completedUsage(ledger.reader, completed),
      probes: () => r.probes,
    };
  };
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
  // The run's input port (D-T65-5; ADR-311): an input or a cancellation's reason is captured into the
  // run's erasure scope through its content writer, and committed under the engine's request key.
  const inputPort: InputPort | undefined = options.commit && {
    async capture(_run, content) {
      const r = await (writer as LedgerWriter).content.capture(content);
      if (!r.ok) {
        throw new RefusedError("sdk", r.error);
      }
      return r.value.ref as ContentRef;
    },
    commit: options.commit,
  };
  const { seams } = deps;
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
    project: contextPlane.value.project,
    compaction: contextPlane.value.compaction,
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
    ...(inputPort ? { inputs: inputPort } : {}),
    // The composed run stores each request's body (K4 §3.3; ruling 0 for T94d, point 2).
    capture: { requestBody: "digest+artifact" },
    bound: runBound(() => broker.client, seams.tariff, capabilities),
    ...(seams.tariff ? { tariff: seams.tariff } : {}),
    credentials: broker.handle,
    admission,
    materialize: ready,
    ...(completion ? { completion } : {}),
    producers: extra,
    opened,
    ...(resumption ? { resume: resumed(resumption) } : {}),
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
    context: (r) => contextOf(r),
    capture,
  });
  const env = {
    sink: { append: () => Promise.reject(new RangeError("the kernel appends through its writer")) },
    decide: decisions.point,
    budget: calls.meter(budget.meter),
    model: calls.client(broker.client),
    effects,
    exec,
  } as unknown as RunEnv;
  return ok({
    planDigest: compiled.value.planDigest,
    identified: compiled.value.plan.identified,
    unread: digests.unread,
    producers: producers.value,
    kernel,
    env,
    gate: () => gate,
    tools: () => plane,
    residuals: () => {
      const taken = admission.authority();
      return taken ? residualsOf(taken.compile()) : [];
    },
    dormant: contextPlane.value.dormant,
    approvals: () => approvals,
    writer: () => writer,
  });
}

/** A fresh run's holder generation (deliverable 3): its lease's holder, read from the store's open runs, at the writer's fence. */
async function leaseGeneration(ledger: RunLedger, w: RunWriter): Promise<HolderGeneration> {
  const mine = (await ledger.open()).find((o) => o.run.run === w.run.run);
  if (!mine) {
    throw new RangeError("the run's lease is not open");
  }
  return { holder: mine.holder.instance, generation: w.fence.fence } as unknown as HolderGeneration;
}
