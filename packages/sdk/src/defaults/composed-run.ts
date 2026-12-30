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
 * run's approvals and records the stored definition's digest on the plan binding (ADR-311). T94k.1 binds
 * the run's trust (the principal's admissions reconciled at each fresh start, the admission store's
 * check, `{ part: "trust" }` among the producers) and its MCP servers, each in its own placement,
 * started in the kernel's late admission and revoked before the run's terminal (ADR-320, ADR-321).
 * T94k.2 binds the run's skills (the catalogue in the instruction compile, the index, an invocation from
 * principal input, the resource read as a tool call, the rebuild on a resume), the static prefix's
 * admission in the late admission on every run, and each later surface with the MCP refresh (ADR-322).
 */
import {
  type AmbientDeps,
  type CallOptions,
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
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  AnswerCallResult,
  AuthenticatedSubmission,
  Authorization,
  AuthorizationGuard,
  Decision,
  DecisionPoint,
  EgressPreset,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { Assembly } from "@heniochos/contracts/compose";
import type {
  ComputeFence,
  ExecHandle,
  HolderGeneration,
  PlacementCredentials,
  ProbeReport,
} from "@heniochos/contracts/compute";
import type { RunEnv, RunSpec } from "@heniochos/contracts/harness";
import type {
  BudgetVector,
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EventDraft,
  EventSink,
  ExecutionEnvelopePolicy,
  ReservationHold,
  RunLease,
  RunWriter,
} from "@heniochos/contracts/run";
import {
  type AuthorityConfig,
  type AuthorityDeps,
  type ContentReleaseAuthority,
  type EnforcementBackend,
  type LocalIdentity,
  type PlacementInput,
  type RecoveryOperationRecord,
  type RecoveryOperations,
  type RunAuthority,
  type WorkspaceResidual,
  createRecoveryOperations,
  residualsOf,
  resumeApprovals,
  unknownPolicy,
} from "@heniochos/authority";
import { assemble, createPlanBinder } from "@heniochos/compose";
import type { RequestCommitter } from "@heniochos/budget";
import { type DormantKnob, HANDLE_TABLE, type StaticBudgets, TRANSCRIPT } from "@heniochos/context";
import { closeWith, createEffectGate } from "@heniochos/effects";
import {
  type InstructionFold,
  SKILL_CATALOGUE_REQUEST,
  instructionsFromAssembly,
} from "@heniochos/instructions";
import { createResumer } from "@heniochos/effects/replay";
import {
  type AssemblyDeps,
  type DecisionInputs,
  type InputPort,
  KERNEL_PRODUCERS,
  type KernelDefinition,
  type LateAdmissionAnswer,
  type ResumeBinding,
  type ResumePort,
  type RunMode,
  STOP_GRACE_MS,
  type Timer,
  bounded,
  createKernelFromAssembly,
  headerProducers,
  hostTimer,
} from "@heniochos/kernel";
import {
  CONTENT_EPOCH,
  type CreateRunOptions,
  HEADER_SCHEMAS,
  type LedgerWriter,
  type RunLedger,
  SPEC_VERSIONS,
  TERMINAL_KINDS,
  conversationScope,
  decodeEvent,
  loadKindRegistry,
  longHitl,
  scopeJournal,
} from "@heniochos/ledger";
import { defaultLayout } from "@heniochos/deployment";
import { failedDraft } from "@heniochos/model";
import {
  type LoadedWorkspace,
  MATERIALIZE_TOOL,
  type SandboxHandle,
  type SandboxSessionRef,
} from "@heniochos/sandbox";
import {
  type OutputBudget,
  type ToolOutputStrategy,
  type ToolRegistry,
  createOutputCheck,
  toolsFromAssembly,
} from "@heniochos/tools";
import { type McpServerConfig, createListCache } from "@heniochos/tools-mcp";
import {
  type AttemptLimits,
  TEST_COMMAND_TOOL,
  type TaskValidator,
  type TestCommandConfig,
  type TestCommandDeps,
  type TestCommandIntent,
  createTestCommand,
  testCommandAttempt,
} from "@heniochos/verify";
import {
  type DefinitionCompileOptions,
  type DefinitionFillers,
  type PublishedDefinition,
  compileDefinition,
  definitionComponents,
} from "./assembly.js";
import { pairCompletionGate } from "./completion.js";
import { type CompositionHost, compositionRoots } from "./host.js";
import type { LiveCoreComposition } from "./live.js";
import type { ModelRouteRequest } from "./model-route.js";
import type { DefinitionOverlay } from "./overlays.js";
import { runAdmission } from "./run-admission.js";
import { type RunApprovals, runApprovals, runContext } from "./run-approvals.js";
import {
  type ModelPolicyOption,
  type RunBroker,
  connectRunBroker,
  grantedSecrets,
} from "./run-broker.js";
import {
  type RunBudget,
  type RunBudgetInputs,
  runAllocation,
  runBound,
  runBudget,
} from "./run-budget.js";
import { latestAuthorization, runDecisions } from "./run-decide.js";
import { type RunEgress, foldPresented, runEgress } from "./run-egress.js";
import { type StoredRequest, runContextPlane } from "./run-context.js";
import { type FlowProbe, runFlow } from "./run-flow.js";
import {
  type InstructionSetHolder,
  compileRunSet,
  rebindRunSet,
  setHolder,
} from "./run-instructions.js";
import { type RunMcp, checkMcpPresets, mcpPlacements, runMcp } from "./run-mcp.js";
import { runCalls } from "./run-model.js";
import {
  type MaterializeInputs,
  copiesWorkspace,
  materializeHook,
  materializeStep,
  mountRootFor,
  oracleOf,
  placementHandle,
  planStore,
  producersOf,
  recordedOperator,
  skillMounts,
  withMount,
  withOracleLayer,
} from "./run-parts.js";
import { runRecorder, recordSink } from "./run-records.js";
import type { RunSandbox } from "./run-sandbox.js";
import {
  type RunSkills,
  SKILL_PROVIDER,
  type SkillSelection,
  type SkillSessions,
  runSkills,
  skillSources,
} from "./run-skills.js";
import {
  FENCE_APPLIED,
  type StepRebuild,
  completedUsage,
  openSteps,
  presentedOf,
  proposedCalls,
  recoveryActions,
  takerGeneration,
} from "./run-takeover.js";
import {
  type ComposedToolPlane,
  assembledBuiltins,
  builtinPrecondition,
  builtinRecovery,
  composedToolPlane,
  runCodingTools,
} from "./run-tools.js";
import { resolveRunPlan } from "./run-plan.js";
import { type ConfiguredAdmission, extensionsRoot, runTrust } from "./run-trust.js";
import { runUse } from "./run-use.js";
import { runWaits } from "./run-waits.js";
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
  /** The principal's configured extension admissions, reconciled at each fresh start; absent, none is reconciled (T94k.1). */
  readonly trust?: { readonly admissions: readonly ConfiguredAdmission[] };
  /**
   * The run's configured stdio MCP servers, each in its own `mcp-stdio` placement (T94k.1), and the egress
   * presets bound to each server's placement, keyed by its id; a key naming no server refuses the run (T94n.5b).
   */
  readonly mcp?: {
    readonly servers: readonly McpServerConfig[];
    readonly presets?: Readonly<Record<string, readonly EgressPreset[]>>;
  };
  /** The run's skill selection, each skill by its installed path with its namespace (T94k.2); none, no loader. */
  readonly skills?: { readonly selection: readonly SkillSelection[] };
}
/**
 * The per-run seams later inserts bind, each a `contracts` type (ADR-301 lists each with its insert).
 * The tariff stays a typed input: no part maps a price record to one, and none is fetched (ADR-305).
 */
export interface ComposedRunSeams extends Pick<AssemblyDeps, "tools" | "tariff"> {
  /**
   * The kernel's decision inputs: given, the run's tools plane is bound. Every decision's context is the
   * run's own (`runContext`, T94f), so only the facts hook is a seam.
   */
  readonly decisions?: Pick<DecisionInputs, "facts">;
  /** The model route's request: its endpoint and bound capability records; the run binds `identify` and `content`, and mints the credentials. */
  readonly model: Omit<ModelRouteRequest, "identify" | "content" | "credentials">;
  /** The plan's schema store: a declared final output's schema by its `SchemaRef`; without it, a run declaring one is refused at start. */
  readonly output?: { readonly schemas: (ref: SchemaRef) => JsonObject | undefined };
  /** The run's tool registry; default the assembly's (`toolsFromAssembly`). */
  readonly registry?: ToolRegistry;
  /** The compaction chain's summariser role: bound only in a test configuration, since no plan member binds one at C0 (ADR-310). */
  readonly summariser?: { readonly role: string };
  /** The static tiers' token budgets: bound only in a test configuration, since no plan declares one at C0 (ADR-322). */
  readonly budgets?: StaticBudgets;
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
  /**
   * The run's timer, which every deadline waits on, the approval wait's among them (T94j; ADR-316): the
   * host's by default. It is injected with `clock`, which the kernel and the run's approvals read.
   */
  readonly timer?: Timer;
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
/** What a resume brings the run's builder (T94f; ADR-307): the run's authority's reopen and the run's records. */
export interface Resumption {
  /**
   * Reopens the run's authority over the restarted broker's endpoint and egress enforcer and `backend`,
   * the run's own sandbox backend, made once at the build (T94n.2b; ADR-342).
   */
  readonly reopen: (
    backend: EnforcementBackend | undefined,
  ) => Promise<Result<RunAuthority, Refusal>>;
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
  /** Told the approvals the resume binding counted pending, which the resume's exit or drive follows (ADR-456). */
  readonly counted?: (pending: number) => void;
}
/** What the engine binds beside the request (ADR-311): the stored definition's digest, and its request committer. */
export interface BuildOptions {
  /** Recorded on the plan binding as the run's definition (`compose.plan.bound`'s `definitionDigest`). */
  readonly definitionDigest?: Digest;
  /** The engine's request committer: given, the run's input port is bound, so it takes input and a cancellation. */
  readonly commit?: RequestCommitter;
  /**
   * Whether an approval route serves the run now: the engine's approval methods over the run it holds
   * (T94j; ADR-317). Without it no route does, so an ask is denied rather than held.
   */
  readonly channel?: () => boolean;
  /** The engine's held auth sessions and guarded identity, which an invocation's session is checked through (T94k.2; ADR-322). */
  readonly sessions?: SkillSessions;
  /** Compose's census of the run (T94k.3; ADR-323): given, its assembly and seams stand in for the run's own. */
  readonly census?: ComposedRunCensus;
  /** The test-only seam on the run's flow facts and secret-use check (ADR-326); no production caller binds it. */
  readonly flow?: FlowProbe;
  /** The test-only replacement of the model placement's routes (T94m; ADR-328); no production caller binds it. */
  readonly modelPolicy?: ModelPolicyOption;
  /** An engine method's answer to a run it held no lease of, which the resume binding commits (ADR-339). */
  readonly held?: HeldAnswer;
  /** The engine's run submission, its operation and request commitment, which the run's own header records (ADR-357). */
  readonly submission?: CreateRunOptions["submission"];
  /** The engine's T70 release, whose `covers` the run's secret-use check takes (T94n.9a; ADR-364); else it covers nothing. */
  readonly release?: Pick<ContentReleaseAuthority, "covers">;
  /** Read once a resume's build is done, before anything takes the run over: a refusal ends it there (ADR-456). */
  readonly halted?: () => Refusal | undefined;
}
/**
 * An answer to an approval of a run with no lease (T94n.2; ADR-339): the resume binding commits it
 * through the resumed run's own mediator, after the takeover, and tells `reply` the mediator's result.
 * Nothing replies if the resume ends before the binding commits it.
 */
export interface HeldAnswer {
  readonly credential: unknown;
  readonly operation: string;
  readonly submission: AuthenticatedSubmission;
  reply(answer: Result<AnswerCallResult, Refusal>): void;
}
/** A principal's cancel of a run no engine drives (T94n.2; ADR-339): its reason, credential and operation id. */
export interface ParkedCancel {
  readonly reason: string;
  readonly credential: unknown;
  readonly operation: string;
}
/**
 * A composed run under compose's census (T94k.3; ADR-323). Compose assembles the bound plan over the
 * census world's forwarding fillers and instruments its forwarding seams before the run is built. The
 * run takes that assembly in place of its own, and the instrumented seams, with its own rejecting
 * `sink`, as its kernel's env. It hands each filler and seam it builds to the world's own binders, so
 * no binding is a call on an instance or a seam, and no filler is built twice.
 */
export interface ComposedRunCensus {
  /** Compose's assembly of the run's bound plan, over the world's forwarding fillers. */
  readonly assembly: Assembly;
  /** Compose's instrumented seams, which the kernel's env takes with the run's own `sink`. */
  readonly seams: Partial<RunEnv>;
  /** The world's binder of its forwarding fillers, given the run's own before the assembly is read. */
  fillers(own: DefinitionFillers): void;
  /** The world's binder of its forwarding seams, given the run's own before the kernel starts. */
  env(own: Required<Pick<RunEnv, "decide" | "budget" | "model" | "effects" | "exec">>): void;
}
/** Whether a run's drive can act on an answer or a cancel now, and the wait for that to change (ADR-456). */
export interface DriveSignal {
  readonly open: () => boolean;
  /** Settles at the next change. Once the kernel's own exit has shut the signal, there is none. */
  readonly changed: () => Promise<void>;
}
/** A drive's signal, `isOpen` at first, with its setter. */
export function driveSignal(isOpen: boolean): DriveSignal & { set(open: boolean): void } {
  let tell = () => undefined as void;
  const next = () => new Promise<void>((resolve) => (tell = resolve));
  let change = next();
  return {
    open: () => isOpen,
    changed: () => change,
    set(open) {
      if (open !== isOpen) {
        isOpen = open;
        tell();
        change = next();
      }
    },
  };
}
/** A started run, with its approvals kept for the engine (ADR-311); `startComposedRun` drops them. */
export interface StartedRun {
  readonly run: ComposedRun;
  readonly approvals: () => RunApprovals | undefined;
  /** The run's decider and egress asks (T94j.1; ADR-318), kept off `ComposedRun` as its approvals are. */
  readonly egress?: RunEgress;
  /** The run sandbox's compute fence, kept off `ComposedRun`: an erasure's compute stop (T94l; ADR-325). */
  readonly fence?: () => ComputeFence | undefined;
  /** T63's recovery operations, built in the hand-over and kept per run, as its approvals are (ADR-339). */
  readonly operations: () => RecoveryOperations | undefined;
  /** The run's live meter and account, kept off `ComposedRun` (REQ-POS-221): a held run's disclosure reserves on it (ADR-364). */
  readonly budget: () => Pick<RunBudget, "meter" | "account"> | undefined;
  /**
   * Whether the run's drive can act on an answer or a cancel now, kept off `ComposedRun` (ADR-456). A started
   * run's is open from its start. A resumed run's opens once its binding has counted no approval pending. Each
   * shuts when the kernel's own exit settles, before the run's servers and broker close.
   */
  readonly drive: DriveSignal;
}
/** A built run: the kernel over its assembly and the environment it runs in, before it starts or resumes. */
interface BuiltRun extends Omit<ComposedRun, "handle"> {
  readonly kernel: ReturnType<typeof createKernelFromAssembly>;
  readonly env: RunEnv;
  /** The run's writer once handed over, for the lease rule. */
  readonly writer: () => LedgerWriter | undefined;
  /** The run's approval mediator and revalidator, built over its handed writer (ADR-307 decision 6); kept off `ComposedRun`, which yields no capability (REQ-POS-221). */
  readonly approvals: () => RunApprovals | undefined;
  readonly egress: RunEgress;
  /** The run's MCP servers, when it configures any (T94k.1). */
  readonly mcp?: RunMcp;
  /** The run sandbox's compute fence, once admission made the sandbox (T94l). */
  readonly fence: () => ComputeFence | undefined;
  readonly operations: () => RecoveryOperations | undefined;
  /** A resumed build's cancel: the resumer's takeover and close, in place of the kernel's resume (ADR-339). */
  readonly cancel: (c: ParkedCancel) => Promise<Result<unknown, Refusal>>;
  /** Empties the run's skill mount root after its terminal, once any copy began (T94n.5). */
  readonly unmount: () => void;
  /** The run's spend (`runBudget`), kept off `ComposedRun`. */
  readonly budget: RunBudget;
}

const MEDIATION = {
  origin: "mediated",
  missing: [],
  placement: "workload",
  coverage: [],
  completeness: "complete",
} as const;
const utf8 = (s: string) => new TextEncoder().encode(s);
/** The tools whose recorded step T94n's table rebuilds (`rebuild`; ADR-335), which F7's pre-check reads (ADR-339). */
export const REBUILT_TOOLS: readonly string[] = [
  MATERIALIZE_TOOL,
  TEST_COMMAND_TOOL,
  "write",
  "edit",
];
const SUSPENDED = "ledger.run.suspended";
const SETTLED = "effects.effect.settled";
/**
 * The static prefix's own refusals (ADR-233, ADR-234): a tier over its budget, or the helper's. Any other
 * refusal of the admission (the context tier unreadable) is left to the first request, as before (ADR-322).
 */
const PREFIX_REFUSALS = new Set([
  "static_budget_exceeded",
  "budget_insufficient",
  "token_count_unknown",
]);
/** The ceilings the static prefix is checked against (ADR-322): each where the envelope enforces it, never `total_tokens`. */
const STATIC_CEILINGS = ["steps", "model_calls", "input_tokens"] as const;
/** The catalogue version a run's `instruction.discovered` bound (ADR-265), from the rebind's fold. */
const catalogueOf = (fold: InstructionFold | undefined) =>
  fold?.discovered?.bindings.find((b) => b.subject === SKILL_CATALOGUE_REQUEST.subject)?.version;
/**
 * A construction a client's request can refuse, answered as a value (ADR-374 decision 1): its
 * `RefusedError` is the build's refusal as thrown, with its code, reason and path; any other throw
 * propagates, as `instructionSet`'s and the composition's `sandbox` field's catches answer it.
 */
function constructed<T>(construct: () => T): Result<T, Refusal> {
  try {
    return ok(construct());
  } catch (e) {
    if (e instanceof RefusedError) {
      return err(e.refusal);
    }
    throw e;
  }
}
/**
 * Runs `build` over a connected broker: a throw abandons and closes the broker, as a refused build's
 * `err` does, then propagates the error thrown (ADR-374 decision 3).
 */
export async function closedOnThrow<T>(broker: RunBroker, build: () => Promise<T>): Promise<T> {
  try {
    return await build();
  } catch (e) {
    broker.abandon();
    await broker.close().catch(() => undefined);
    throw e;
  }
}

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

/**
 * Starts one composed run of `request.definition` under compose's census (T94k.3; ADR-323): the
 * start's own code, `startRun` and `buildRun`, with `census`'s assembly and seams in place of the
 * run's own (`ComposedRunCensus`). It resolves as `startComposedRun` does.
 */
export async function startCensusRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  census: ComposedRunCensus,
): Promise<Result<ComposedRun, Refusal | readonly Issue[]>> {
  const started = await startRun(request, deps, { census });
  return started.ok ? ok(started.value.run) : started;
}

/** `startComposedRun`'s body, which keeps the run's approvals and binds `options` (the engine's `launch`). */
export async function startRun(
  request: ComposedRunRequest,
  deps: ComposedRunDeps,
  options: BuildOptions = {},
): Promise<Result<StartedRun, Refusal | readonly Issue[]>> {
  const presets = checkMcpPresets(request.mcp?.servers ?? [], request.mcp?.presets);
  if (!presets.ok) {
    return presets;
  }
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
    exec: request.placement.id,
    ...(options.modelPolicy ? { modelPolicy: options.modelPolicy } : {}),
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
  const built = await closedOnThrow(broker.value, () =>
    buildRun(request, deps, live.value, broker.value, calls, undefined, options),
  );
  if (!built.ok) {
    broker.value.abandon();
    await broker.value.close();
    return built;
  }
  const {
    kernel,
    env,
    writer,
    approvals,
    egress,
    mcp,
    fence,
    operations,
    cancel: _,
    unmount,
    budget,
    ...started
  } = built.value;
  const handle = kernel.start(request.spec, env);
  const drive = driveSignal(true);
  shutAt(handle, drive);
  // The broker's third same-reason refusal in a pushed turn interrupts that turn (ADR-331).
  broker.value.interrupts((turn) => handle.interrupt(turn));
  // The servers close with every exit. Their placements are revoked ahead of the drive's last group,
  // through the run's writer; `closingWith` closes a suspended run's again before its lease is
  // released, which revokes only what its writer did not (ADR-321).
  const closing = {
    close: async (exit?: "suspended") => (await mcp?.close(), await broker.value.close(exit)),
  };
  return ok({
    run: {
      ...started,
      handle: closingWith(
        handle,
        closing,
        async () => {
          await mcp?.close();
          await releaseRecordedStop(live.value.ledger, writer());
        },
        unmount,
      ),
    },
    approvals,
    egress,
    fence,
    operations,
    budget: () => budget,
    drive,
  });
}

/** Shuts `drive` when `handle`'s own exit settles; called before `closingWith`, so ahead of its closes. */
export function shutAt(handle: ComposedRun["handle"], drive: ReturnType<typeof driveSignal>): void {
  const shut = () => drive.set(false);
  void handle.exit.then(shut, shut);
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
  ended: () => void = () => undefined,
): ComposedRun["handle"] {
  const exit = handle.exit.then(
    async (x: unknown) => {
      const { kind } = x as { kind?: string };
      if (kind === "suspended") {
        await suspended();
      }
      // An exit that did not end the run may already be another's: nothing is settled after it (ADR-328).
      await broker.close(kind === "ended" ? undefined : "suspended");
      // After the terminal, the run's skill mount root is emptied, as a best effort (T94n.5).
      if (kind === "ended") {
        ended();
      }
      return x;
    },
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
  const compileOptions: DefinitionCompileOptions = {
    ...(overlay ? { overlay } : {}),
    implDigests: digests.digests,
    credentialChecks: broker.checks,
  };
  const compiled = compileDefinition(definition, compileOptions);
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
  // `trust` is part-only, for the run's own `trust.*` facts (D-T80-5; ADR-321).
  const extra: ProducerRef[] = [
    { part: "effects" },
    { part: "tools" },
    { part: "egress" },
    { part: "trust" },
    ...producers.value,
    ...(producers.value.some((p) => p.part === "context") ? [] : [{ part: "context" }]),
  ];
  const { ledger } = live.value;
  let writer: LedgerWriter | undefined;
  let gate: EffectGate | undefined;
  /** Revokes a held dispatch's credentials ahead of the run's terminal, which waits for the stop grace at most (ADR-458). */
  const revokeHeld = async () =>
    void (await bounded(deps.timer ?? hostTimer, broker.closeDispatch(), STOP_GRACE_MS));
  const envelope = compiled.value.plan.bindings.envelope as KernelDefinition["envelope"];
  const model = compiled.value.plan.bindings.model.ref;
  // The model client's per-run ports and recorder, over observe-only wraps of the ledger and the meter (ADR-302).
  // The client and the base are the run's broker's, built lazily inside `createRun` (ADR-305). The recorder
  // names each request's call and attempt to the context plane, which binds its assembly to them, and
  // then to the run's egress, which decides it on the credentialed model route (T94n.4c; ADR-351).
  const named = {
    bind: (_call: number, _attempt: number, _body: ContentRef) =>
      Promise.resolve(ok(undefined)) as Promise<Result<void, Refusal>>,
    request: (_call: number, _attempt: number, _digest: string, _body: ContentRef) =>
      Promise.resolve(
        err(refusal("not_admitted", "the run's egress decides each model request")),
      ) as Promise<Result<void, Refusal>>,
    stored: (_call: number, _attempt: number) => undefined as StoredRequest | undefined,
  };
  const calls = runCalls({
    run,
    ledger,
    reader: ledger.reader,
    writer: () => writer,
    client: () => broker.client,
    baseUrl: () => broker.base(),
    observer: "sdk.composed-run",
    // The model placement's turn is pushed at each opening, and its answer awaited before the turn's
    // first request is recorded (T94m.2; ADR-331).
    named: async (call, attempt, body, digest) => {
      await broker.turned();
      const covered = await named.bind(call, attempt, body);
      return covered.ok ? named.request(call, attempt, digest, body) : covered;
    },
    opened: (turn) => broker.turn(turn),
    // Each request at revision 2: the chunk manifest and stored assembly the plane staged at its bind (ADR-355).
    stored: (call, attempt) => named.stored(call, attempt),
    // Each request's strict value reads the record the surface compiled against, bound below (ADR-356).
    capabilities: () => capabilities,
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
  // The run's broker leases draw on that spend; the child estimates a call from the same tariff (ADR-328).
  const tariff = deps.seams.tariff?.(model);
  broker.leases.bind({
    budget,
    principal: request.spec.principal as string,
    inputs: {
      funded: Object.keys(runAllocation(envelope)),
      tariffs: new Map(tariff ? [[model.model, tariff]] : []),
    },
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
  // The run's flow facts (T94l.1; ADR-326): each request covered before it is sent, and the decider's check.
  const flow = runFlow({
    run,
    scope: live.value.scope,
    reader: ledger.reader,
    writer: () => writer,
    generation: () => contextOf(run).generation,
    instructions: () => filler?.current()?.set,
    ...(options.flow ? { probe: options.flow } : {}),
    ...(options.release ? { releases: options.release } : {}),
  });
  // The installation's roots: the admission store (`trust/`), the protected roots and the installed
  // extensions' directory (ADR-321).
  const host = deps.host.facts();
  const layout = defaultLayout(host);
  if (!layout.ok) {
    return layout;
  }
  const roots = compositionRoots(layout.value, host.home);
  // The run's skill mount root, read-only on its exec placement at every start and resume (T94n.5).
  const mountRoot = mountRootFor(deps.host, run.run);
  if (!mountRoot.ok) {
    return mountRoot;
  }
  // Strong verification (T94n.8; ADR-359): with `oracleFiles`, the oracle's own placement and forbid
  // layer, and with no `custody` given, the run's erasure scope as its captures' custody. The early
  // binding, the task, the command and recovery all read this effective config.
  const declared = request.verification?.config;
  const oracle = oracleOf(request.placement, declared?.oracleFiles, mountRoot.value);
  const conversation = request.spec.conversation.conversation as string;
  const config =
    oracle && declared && !declared.custody
      ? { ...declared, custody: conversationScope(live.value.scope, conversation) }
      : declared;
  const installed = deps.host.extensions(extensionsRoot(layout.value));
  // A fresh start reconciles the principal's configured admissions; a resume calls no admission.
  const trust = await runTrust({
    ledger,
    principal: request.spec.principal as string,
    conversation: request.spec.conversation.conversation as string,
    files: deps.host.instructionFiles(),
    resolver: installed,
    ...(resumption ? {} : request.trust ? { admissions: request.trust.admissions } : {}),
  });
  if (!trust.ok) {
    return trust;
  }
  // A fresh start resolves its plan against trust, the host's own digests first-party (ADR-365); a
  // resume keeps the compiled resolution, since its header was recorded at the start.
  const planned = resumption
    ? ok(compiled.value.resolution)
    : await resolveRunPlan(compiled.value, {
        run,
        options: compileOptions,
        firstParty: Object.values(digests.digests),
        reader: trust.value,
      });
  if (!planned.ok) {
    return planned;
  }
  // The skill selection, each path resolved and its tree digested for the loader's resolver (ADR-322).
  const selection = request.skills?.selection ?? [];
  const selected =
    selection.length > 0
      ? await skillSources(selection, deps.host.instructionFiles(), installed)
      : undefined;
  if (selected && !selected.ok) {
    return selected;
  }
  const servers = request.mcp?.servers ?? [];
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
  // Inside the start's `createRun` wrap the kernel holds no writer yet, so its part sink refuses: a
  // declared workspace's materialisation records through the handed writer there (ADR-319).
  let heading = false;
  const handed = () => writer as RunWriter | undefined;
  const records = (sink: RunEnv["sink"]) => {
    const r = { sink, writer: handed, completing: () => completing > 0 || heading };
    return { record: runRecorder(run, r), sink: recordSink(r) };
  };
  // The run's decision point, built once admission has taken the run's authority (ADR-303).
  const decisions = runDecisions(
    () => admission.authority(),
    {
      approvalDeadlineMs: envelope.timeouts.approvalDeadlineMs,
      permitTtlMs: envelope.timeouts.stepMs,
    },
    {
      current: () => contextOf(run),
      repeatFence: () => stopEvidence,
      // An ask's requirements, captured as content before its drafts (ADR-316).
      capture: async (value) => capture(utf8(JSON.stringify(value)), "application/json"),
    },
  );
  // The sandbox core's guard answers `absent` until the run's authority is taken, then defers to the point's.
  const authorizations: AuthorizationGuard = {
    use: (ref, call) => (admission.authority() ? decisions.guard.use(ref, call) : "absent"),
  };
  const admission = runAdmission({
    scope: live.value.scope,
    // The run's own broker listener is an endpoint its exec placement's profile, and a networked MCP
    // server's (ADR-354), reaches: the host cannot name it, since each run's broker listens afresh
    // (ADR-318). A networked profile is refused without one.
    config: { ...deps.authority, broker: [...(deps.authority.broker ?? []), broker.endpoint] },
    ...(deps.identity ? { identity: deps.identity } : {}),
    ids: () => deps.ids?.next() ?? crypto.randomUUID(),
    facts: request.admission.facts,
    ...(request.admission.layers || oracle
      ? { layers: withOracleLayer(request.admission.layers ?? [], oracle?.layer) }
      : {}),
    placement: withMount({ kind: "exec", ...request.placement }, mountRoot.value),
    others: [
      ...mcpPlacements(servers, request.placement.forbids, request.mcp?.presets),
      ...(oracle ? [oracle.placement] : []),
    ],
    store: { admissions: roots.sandbox.admission, repositories: request.placement.workspace ?? [] },
    // Bound on every fresh run, so every run's static prefix is admitted (ADR-322, against ADR-321).
    late: () => lateAdmission(),
    selection: definition.mode,
    // A resume's takeover takes the sandbox and the recorder its build made, binding their part sink.
    // Every sandbox request carries the run's registered fingerprints, read by the core's guard and the backend (T94n.3).
    sandbox: (r) =>
      kept ? ok(kept.made) : deps.composition.sandbox({ ...r, fingerprints: broker.fingerprints }),
    record: (sink) => (kept ? ((partSink = sink), kept.records) : records(sink)),
    authorizations,
    writer: handed,
    ...(request.mode ? { mode: request.mode } : {}),
    hitl: (q) => longHitl(envelope as ExecutionEnvelopePolicy, q),
  });
  // A resume's sandbox (T94n.2b; ADR-342): made once here, construction only, over a part sink the
  // takeover binds, which refuses an append before it. Its provider is the backend the reopened
  // authority probes a grant change through, and the one the run's commands dispatch through.
  let partSink: EventSink | undefined;
  const deferred: EventSink = {
    append: (group, o) =>
      partSink
        ? partSink.append(group, o)
        : Promise.reject(new RangeError("a resumed run's sandbox records once it is taken over")),
  };
  let kept: { readonly records: ReturnType<typeof records>; readonly made: RunSandbox } | undefined;
  let reopened: RunAuthority | undefined;
  if (resumption) {
    const r = records(deferred);
    const made = deps.composition.sandbox({
      run,
      fingerprints: broker.fingerprints,
      ...(request.mode ? { mode: request.mode } : {}),
      sink: r.sink,
      record: r.record,
      authorizations,
    });
    if (!made.ok) {
      return made;
    }
    kept = { records: r, made: made.value };
    const provider = made.value.provider;
    const authority = await resumption.reopen(
      provider && { capabilities: provider.capabilities, probe: (p) => provider.probe(p) },
    );
    if (!authority.ok) {
      return authority;
    }
    reopened = authority.value;
  }
  // The materialise hook runs once, before the placement's first command, whichever path calls first.
  let materialized: Promise<Refusal | null> | undefined;
  const hooks: { materialize?: (placement: string) => Promise<Refusal | null> } = {};
  const ready = () =>
    (materialized ??= hooks.materialize
      ? hooks.materialize(request.placement.id)
      : Promise.resolve(null));
  // The operator binding the run's own record binds, read once for every placement (ADR-401).
  const operator = recordedOperator(ledger.reader, run);
  const exec = placementHandle(
    {
      id: request.placement.id,
      fence,
      operator,
      ...(resumption?.reference ? { reference: () => resumption.reference } : {}),
    },
    admission,
    ready,
  );
  // The oracle's own handle (T94n.8): never attached, so a resume places it anew at the taker's generation.
  const oracleExec =
    oracle && placementHandle({ id: oracle.placement.id, fence, operator }, admission, ready);
  const box = oracleExec ?? exec;
  // The effect gate's decisions, by effect ordinal: a validator's command carries the authorization
  // its own effect was minted, stamped as T64a's permit handle stamps a tool call's (D-T87a-6).
  const minted = new Map<number, Authorization>();
  // Each gate decision by effect ordinal, which the kernel's decide path answers with (ADR-316).
  const decided = new Map<number, Decision>();
  // An approved call's dispatch re-decides it (the gate's re-check, then stage C's use), and the point
  // mints each re-decision's authorization for the effect, superseding the one the kernel's permit
  // stamped; so its command carries the one minted at its dispatch (ADR-316), as a validator's does.
  const redecided = new Map<number, Authorization>();
  const point: DecisionPoint = {
    ...decisions.gate,
    async decide(effect, context, options) {
      const d = await decisions.gate.decide(effect, context, options);
      decided.set(effect.effect.ordinal, d);
      if (d.verdict === "permit") {
        minted.set(effect.effect.ordinal, d.authorization);
      }
      return d;
    },
    async revalidate(ref, effect, why, options) {
      const d = await decisions.gate.revalidate(ref, effect, why, options);
      if (d.verdict === "permit") {
        redecided.set(effect.effect.ordinal, d.authorization);
      }
      return d;
    },
  };
  /** A command's authorization, or the one its own effect's dispatch minted since, for the same effect, arguments and requirements. */
  const currentFor = (a: Authorization | undefined) => latestAuthorization(redecided, a);
  // The kernel's handle on the run's placement: each command carries its effect's current authorization.
  const runExec: ExecHandle = {
    placement: exec.placement,
    get capabilities() {
      return exec.capabilities;
    },
    exec: (command, r, options) => {
      const a = currentFor(r.authorization);
      return exec.exec(command, a ? { ...r, authorization: a } : r, options);
    },
    readFile: (path, options) => exec.readFile(path, options),
    writeFile: (path, bytes, options) => exec.writeFile(path, bytes, options),
    list: (path, options) => exec.list(path, options),
    close: () => exec.close(),
  };
  let dispatching: Authorization | undefined;
  // The validator's command, in the oracle's box with `oracleFiles` (T94n.8), presents its dispatch's
  // minted credentials as its credential environment (ADR-318).
  let credentials: PlacementCredentials | undefined;
  const validatorExec: ExecHandle = {
    placement: box.placement,
    get capabilities() {
      return box.capabilities;
    },
    exec: (command, r, options) =>
      box.exec(
        command,
        {
          ...r,
          ...(dispatching ? { authorization: dispatching } : {}),
          ...(credentials ? { environment: { ...r.environment, credentials } } : {}),
        },
        options,
      ),
    readFile: (path, options) => box.readFile(path, options),
    writeFile: (path, bytes, options) => box.writeFile(path, bytes, options),
    list: (path, options) => box.list(path, options),
    close: () => box.close(),
  };
  // The validator's dispatch (ADR-318): after its marker, its gate ordinal's `load` and `mint`, then the
  // command, stamped with `authorization`; after the gate's settle, `revoke`. A failed `load` or `mint`
  // runs no command and settles a typed error. A fresh attempt and recovery's re-execution share it (T94n).
  const validatorDispatch = async (
    permit: DispatchPermit,
    tool: string,
    authorization: Authorization | undefined,
    attempt: (permit: DispatchPermit) => Promise<EffectOutcome>,
  ): Promise<EffectOutcome> => {
    dispatching = authorization;
    // The oracle's command mints nothing (T94n.8; ADR-359): its box holds no credential.
    if (oracle) {
      return attempt(permit);
    }
    const opened = await broker.dispatch(permit.effect);
    if (!opened.ok) {
      return {
        kind: "tool_error",
        tool,
        errorClass: "sandbox_refused",
        message: await capture(utf8(opened.error.reason), "text/plain"),
      } as unknown as EffectOutcome;
    }
    credentials = opened.value;
    return attempt(permit);
  };
  const validatorSettled = async (effect: number) => {
    credentials = undefined;
    await broker.settled(effect);
  };
  const validatorGate = (g: EffectGate): Pick<EffectGate, "run"> => ({
    async run(proposal, context, attempt, options) {
      let held: number | undefined;
      try {
        return await g.run(
          proposal,
          context,
          async (permit) => {
            held = permit.effect;
            return validatorDispatch(permit, proposal.tool.id, minted.get(permit.effect), attempt);
          },
          options,
        );
      } finally {
        if (held === undefined) {
          credentials = undefined;
        } else {
          await validatorSettled(held);
        }
      }
    },
  });
  // The test command's captured output, labelled untrusted.
  const commandOutput: TestCommandDeps["capture"] = async (bytes) =>
    ok({
      content: await capture(bytes, "text/plain"),
      label: await capture(
        utf8(JSON.stringify({ integrity: "untrusted", source: "verify.test-command" })),
        "application/json",
      ),
    });
  // The test command's proposal over its intent, its `argv` stored as `args`: a fresh attempt's, and
  // recovery's rebuild of it over the intent's stored arguments (T94n).
  const commandProposal = (intent: TestCommandIntent, args: ContentRef) =>
    ({
      tool: { id: intent.tool, version: (config as TestCommandConfig).version },
      spec: intent.spec,
      args,
      preview: args,
      requirements: [intent.requirement],
      origin: "kernel",
      mediation: MEDIATION,
      timeoutMs: intent.timeoutMs,
    }) as never;
  // The protection view (T94n.8; ADR-359): the subject's and the oracle's sandbox admissions, each
  // placed, and the run's backend capability record. A placement not placed, or no record, answers its refusal.
  const protection: TestCommandDeps["protection"] =
    oracleExec &&
    (async () => {
      const placed = [await exec.placed(), await oracleExec.placed()];
      const record = admission.sandbox()?.provider?.capabilities;
      const refused = placed.find((h): h is Refusal => !("admission" in h));
      if (refused || !record) {
        return refused ?? refusal("not_admitted", "the run's sandbox states no record", ["exec"]);
      }
      const [subject, own] = placed as [SandboxHandle, SandboxHandle];
      const view = ({ admission: a }: SandboxHandle) =>
        ({
          placement: a.placement,
          profile: a.profile,
          probe: a.probe,
          capabilities: record,
        }) as const;
      return { subject: view(subject), oracle: view(own) };
    });
  // The validator: verify's test command over the run's gate, decision context, handle and content.
  const testCommand = (seams: TestCommandDeps) =>
    createTestCommand(config as TestCommandConfig, {
      ...seams,
      ...(protection ? { protection } : {}),
    });
  const unopened = () => Promise.reject(new RangeError("no run is open"));
  // A configuration outside the command's schema is the request's refusal, answered (ADR-374).
  const binding = config
    ? constructed(
        () =>
          testCommand({
            gate: { run: unopened },
            context: contextOf(run),
            exec: validatorExec,
            fence: liveFence,
            budget: budget.validation,
            propose: unopened,
            capture: unopened,
          }).binding,
      )
    : ok(undefined);
  if (!binding.ok) {
    return binding;
  }
  const early = binding.value;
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
  // The run's set holder, the plan's `instructions` filler (ADR-319): on a resume the rebind binds
  // it from the store before the assembly, with nothing compiled; at a start the compile in the
  // run's `createRun` wrap binds it, before the kernel's loop. A refusal here appends nothing.
  const instructions = setHolder();
  if (resumption) {
    const rebound = await rebindRunSet(ledger.reader, run, request.placement.workspace ?? []);
    if (!rebound.ok) {
      return err(rebound.error);
    }
    instructions.bind(rebound.value.bound, rebound.value.fold);
  }
  // The built-ins present through the plan's `tools/output@1` filler, bound once the assembly is,
  // so every presentation is a call on that instance (ADR-323).
  const presented: { output?: ToolOutputStrategy } = {};
  const coding = runCodingTools(
    {
      root,
      fence: liveFence,
      ...(knob ? { output: knob } : {}),
      ...(submit ? { submit } : {}),
    },
    store,
    (text, budget, seam) => {
      if (!presented.output) {
        throw new RangeError("the run's built-ins present once its assembly is bound");
      }
      return presented.output(text, budget, seam);
    },
  );
  const plans = planStore();
  // The engine's stored definition is named on the plan binding as data: compose writes `sdk-built`
  // after `planDigest` is taken, so no plan digest covers it (ADR-311).
  const resolution = planned.value;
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
  const fillers: DefinitionFillers = {
    instructions: instructions.holder,
    tools: coding,
    ...(validator ? { validator } : {}),
  };
  // Under compose's census its assembly over the world's forwarders stands in for this one, and
  // each forwarder takes the run's own filler before the assembly is first read (ADR-323).
  const { census } = options;
  census?.fillers(fillers);
  // A plan with a validator and no test command is the request's refusal, answered (ADR-374).
  const components = census
    ? ok([])
    : constructed(() => [...definitionComponents(compiled.value, fillers)]);
  if (!components.ok) {
    return components;
  }
  const assembled = census
    ? ok(census.assembly)
    : await assemble(bound.value, { components: components.value, seams: {} });
  if (!assembled.ok) {
    return assembled;
  }
  const assembledTools = toolsFromAssembly(assembled.value);
  if (!assembledTools.ok) {
    return assembledTools;
  }
  presented.output = assembledTools.value.output;
  const registry = deps.seams.registry ?? assembledTools.value.registry;
  // The set as the assembly holds it: the run reads it only through the holder's `current`
  // (ADR-319).
  const [filler] = instructionsFromAssembly(assembled.value) as readonly InstructionSetHolder[];
  const strategy = overlay?.strategy ?? definition.strategy;
  /** The code a resume runs (REQ-RUN-404), as the kernel derives it: the plan digest and strategy binding. */
  const codeIdentity = () => {
    const knobs = digest(strategy.knobs as JsonValue);
    const { id, version } = strategy;
    const knobsHash = knobs.ok ? knobs.value : undefined;
    return { planDigest: compiled.value.planDigest, strategy: { id, version, knobsHash } } as never;
  };
  // A definition and configuration that do not match are the request's refusal, answered (ADR-374).
  const { verification } = request;
  const tasked =
    config && verification
      ? constructed(() => bindCodingTask(definition, config, verification.task))
      : ok(undefined);
  if (!tasked.ok) {
    return tasked;
  }
  const task = tasked.value;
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
  let operations: RecoveryOperations | undefined;
  let cancelParked: BuiltRun["cancel"] | undefined;
  // The mediator's principal boundary: the host's `LocalIdentity`, when the deps give the whole identity (T94h).
  const given = deps.identity as Partial<Pick<LocalIdentity, "authorize">> | undefined;
  const boundary =
    typeof given?.authorize === "function"
      ? (given as Pick<LocalIdentity, "authorize">)
      : undefined;
  // Whether an approval route serves the run now: the engine's methods over the run it holds (ADR-317).
  const channel = options.channel ?? (() => false);
  // The mediator's other sources (ADR-317): the placement's admitted probe, as T94c keeps it, and the
  // run's recorded clock-uncertainty interval, read from its record at a takeover (none at a start).
  const probesNow = () => resumption?.probes ?? admission.probes();
  const enforced = () => {
    const p = probesNow();
    return p.length > 0 && p.every((x) => x.level !== "none");
  };
  let uncertainMs = 0;
  // An approved call's issuance (stage B) and its use (stage C) at its dispatch (deliverable 7; ADR-317).
  const uses = runUse({
    run,
    principal: request.spec.principal as string,
    reader: ledger.reader,
    continuation: () => approvals?.continuation,
    proposed: (n) => presentedAt(n),
    key: () => broker.key(),
  });
  // The broker's decider and the run's egress asks (deliverables 1 and 2; ADR-318), bound late on the
  // run's broker connection: a start's and a resume's alike, since both build here.
  const egress = runEgress({
    run,
    point: decisions.point,
    drafts: decisions.drafts,
    context: () => contextOf(run),
    content: async (value) => capture(utf8(JSON.stringify(value)), "application/json"),
    writer: () => writer,
    reader: ledger.reader,
    channel: () => channel(),
    revalidator: () => approvals?.revalidator,
    issue: (approval) => uses.issue(approval, false),
    push: () => broker.push(),
    wake: (o) => nextCommit(o),
    binding: (facts) => broker.binding(facts),
    use: {
      secretUse: (binding, facts) => broker.secretUse(binding, facts),
      check: flow.check((a, c) => decisions.point.verify(a, c)),
      // The model route's request check (T94n.4c; ADR-351): its decisions, its route and its check.
      requests: decisions.requests,
      modelRoute: () => broker.modelRoute(),
      requestCheck: flow.requestCheck(
        (a, c) => decisions.point.verify(a, c),
        (a, exact) => decisions.requests.verify(a, exact),
      ),
    },
  });
  broker.decide(egress.decider);
  named.request = (call, attempt, digest, body) => egress.request(call, attempt, digest, body);
  // Stage C's current decision mints the use's authorization, which its command carries (ADR-316).
  const approvedUse: typeof decisions.approved = (effect, context, ask) => {
    const d = decisions.approved(effect, context, ask);
    if (d.verdict === "permit") {
      redecided.set(effect.effect.ordinal, d.authorization);
    }
    return d;
  };
  const timeouts = envelope.timeouts as { readonly approvalDeadlineMs: number };
  const walls = (envelope as { readonly budget?: Readonly<Record<string, unknown>> }).budget;
  // A standing grant's lifetime from the run's envelope: its run wall clock, else its turn's (REC.2).
  const standingTtlMs =
    [walls?.run_wall_ms, walls?.turn_wall_ms].find((v): v is number => typeof v === "number") ??
    timeouts.approvalDeadlineMs;
  // Recovery's re-decisions (T94n; ADR-335): while the gate's `recover` runs, and while the binding's
  // approves run through its `answer` (T94n.2b; ADR-342), each permit the run's revalidator answers
  // through `runApprovals`' point and approval is filed under `redecided`, so a re-executed or approved
  // call carries the authorization minted for its effect; otherwise each answers unchanged.
  let recovering = false;
  const recovered = <D extends Decision>(effect: ProposedEffect, d: D): D => {
    if (recovering && d.verdict === "permit") {
      redecided.set(effect.effect.ordinal, d.authorization);
    }
    return d;
  };
  const recoveryPoint: DecisionPoint = {
    ...decisions.point,
    decide: async (effect, context, options) =>
      recovered(effect, await decisions.point.decide(effect, context, options)),
  };
  const recoveryApproved: typeof decisions.approved = (effect, context, ask) =>
    recovered(effect, decisions.approved(effect, context, ask));
  // A first attempt's precondition, for a recorded `write` or `edit` with no marker, read after the
  // takeover as the fresh path reads it (T94n.2b; ADR-342); set with the plane below.
  let builtinRead: ReturnType<typeof builtinPrecondition> | undefined;
  const handOver = (w: RunWriter, lease: RunLease): EffectGate => {
    writer = w as LedgerWriter;
    const built = runApprovals({
      run,
      writer: w,
      reader: ledger.reader,
      point: recoveryPoint,
      approved: recoveryApproved,
      authority: admission.authority() as RunAuthority,
      context: contextOf,
      principal: request.spec.principal as string,
      ...(boundary ? { identity: boundary } : {}),
      channel,
      proposed: (n) => presentedAt(n),
      ...(deps.clock ? { clock: deps.clock } : {}),
      uncertainty: () => uncertainMs,
      enforcement: () => enforced(),
      wake: (o) => nextCommit(o),
      continuation: {
        journal: scopeJournal(ledger, {
          producers: [{ part: "authority" }],
          conversation: request.spec.conversation.conversation as string,
        }),
        decisions: {
          point: decisions.point,
          guard: decisions.guard,
          drafts: decisions.drafts,
          approved: approvedUse,
          requests: decisions.requests,
        },
        standingTtlMs,
        dispatch: uses.dispatch,
      },
      authoring: {
        workspace: () =>
          (request.workspace?.manifest.digest ?? compiled.value.planDigest) as Digest,
        fidelity: () => probesNow()[0]?.capabilities as Digest,
      },
    });
    if (!built.ok) {
      throw new RefusedError("sdk", built.error);
    }
    approvals = built.value;
    // T63's recovery operations over the run's point, revalidator and context (ADR-339): each answers a
    // record, and each commit is its owning part's: a definite attest's resolution through the gate's
    // `resolve`; a compensation answers its decision only, and nothing of it is dispatched here.
    const committing = (o: RecoveryOperations): RecoveryOperations => ({
      async request(credential, r, opts) {
        const record = await o.request(credential, r, opts);
        if (!record.ok || record.value.kind !== "attest" || !record.value.resolution) {
          return record;
        }
        const resolved = await gate?.resolve(record.value.effect, record.value.resolution, opts);
        return resolved?.ok
          ? record
          : (resolved ?? err(refusal("not_admitted", "no gate is built")));
      },
    });
    const ops =
      boundary &&
      createRecoveryOperations({
        run,
        identity: boundary,
        point: decisions.point,
        revalidator: approvals.revalidator,
        current: () => contextOf(run),
      });
    operations = ops?.ok ? committing(ops.value) : undefined;
    gate = createEffectGate(
      { onUnknown: unknownPolicy(contextOf(run).residency) },
      {
        writer: settlingWith(w, settling),
        reader: ledger.reader,
        lease,
        decide: point,
        decisionDrafts: decisions.drafts,
        revalidator: approvals.revalidator,
        ...((f) => (f ? { fence: f } : {}))(admission.sandbox()?.sandbox.fence),
        reservations: budget.meter as unknown as ReservationHold,
        ...(deps.clock ? { clock: deps.clock } : {}),
        ...(builtinRead ? { firstPrecondition: builtinRead } : {}),
      },
    );
    if (config) {
      command = testCommand({
        gate: validatorGate(gate),
        context: contextOf(run),
        exec: validatorExec,
        fence: liveFence,
        budget: budget.validation,
        propose: async (intent) =>
          commandProposal(
            intent,
            await capture(utf8(JSON.stringify({ argv: intent.argv })), "application/json"),
          ),
        capture: commandOutput,
      });
    }
    return gate;
  };
  // The writer is handed over once: the start's `createRun` wrap hands the header's writer over
  // first, so `ledgerOf`'s later call with the same writer finds it handed and does nothing
  // (ADR-319).
  const opened = (w: RunWriter) => {
    if (writer === w) {
      return;
    }
    resolveGeneration(leaseGeneration(ledger, w));
    handOver(w, (w as LedgerWriter).lease);
  };
  // Each call's facts held for the group that settles it: a resource read's load facts (ADR-322).
  const settling = new Map<number, readonly EventDraft[]>();
  // The run's MCP servers (ADR-321): each in its own placement, started through the run's gate in the
  // late admission, with its credentials minted at its start; none on a run that configures none.
  const handles = new Map<string, ReturnType<typeof placementHandle>>();
  const mcp =
    servers.length > 0
      ? runMcp({
          run,
          servers,
          root,
          gate: () => gate,
          context: () => contextOf(run),
          authorization: (effect) => currentFor(minted.get(effect)),
          handle: (id) => {
            const h = handles.get(id) ?? placementHandle({ id, fence, operator }, admission);
            handles.set(id, h);
            return h;
          },
          broker,
          fence,
          protectedRoots: [
            roots.sandbox.heniochos?.keystore,
            roots.sandbox.heniochos?.custody,
            roots.sandbox.heniochos?.secrets,
            roots.sandbox.admission,
          ].filter((x): x is string => typeof x === "string"),
          // A server lives as long as the run's wall clock, else a day (REC.2).
          lifetimeMs: typeof walls?.run_wall_ms === "number" ? walls.run_wall_ms : 86_400_000,
          client: {
            admissions: trust.value,
            cache: createListCache(),
            content: async (v) => capture(utf8(JSON.stringify(v)), "application/json"),
            record: async (d) => void (await (writer as LedgerWriter).append([d])),
            now: () => deps.clock?.now() ?? Date.now(),
          },
          capture,
        })
      : undefined;
  /**
   * The late admission (ADR-320, ADR-321, ADR-322): after the first `openTurn`, every server is started
   * in order, and the connected servers' tools join the plane before the first request. A required
   * server's refusal, or a surface the plane cannot compile, refuses the run `unsupported_requirement`.
   * Then the static prefix: the first surface recorded and admitted once over the instruction set the
   * wrap committed; its refusal refuses the run `budget_insufficient`.
   */
  async function lateAdmission(): Promise<LateAdmissionAnswer> {
    const up = mcp ? await mcp.connect() : ok([]);
    const sources = up.ok ? up.value.map((c) => c.source()) : [];
    const joined = up.ok && sources.length > 0 ? (plane?.extend(sources) ?? ok(undefined)) : up;
    if (!joined.ok) {
      return { kind: "refused", cause: "unsupported_requirement", refusal: joined.error };
    }
    const admitted = await planeOfContext.admit(staticCeilings);
    return admitted.ok || !PREFIX_REFUSALS.has(admitted.error.code)
      ? { kind: "admitted" }
      : { kind: "refused", cause: "budget_insufficient", refusal: admitted.error };
  }
  // The tools plane, with the run's decision inputs (ADR-302); the kernel binds tools only with them.
  const facts = deps.seams.decisions?.facts;
  const inputs: DecisionInputs | undefined = deps.seams.decisions && {
    context: (r, e) => contextOf(r, e),
    ...(facts ? { facts } : {}),
  };
  let plane: ComposedToolPlane | undefined;
  // Recovery's adapter for a recorded `write` or `edit`, over the plane's own inputs (T94n; D-T69-5).
  let builtinStep: ReturnType<typeof builtinRecovery> | undefined;
  if (inputs) {
    // The plane runs the built-ins through the plan's `tools/provider@1` filler, never around it (ADR-323).
    const builtins = assembledBuiltins(assembled.value);
    if (!builtins) {
      return err(
        refusal("seam_missing", "the plan's tools/provider@1 filler carries the run's built-ins", [
          "plan",
          "tools/provider@1",
        ]),
      );
    }
    if (!capabilities) {
      return err(
        refusal(
          "capabilities_unknown",
          "the run's surface is compiled over its model's bound capability record",
          ["seams", "model", "capabilities"],
        ),
      );
    }
    const planeInputs: Parameters<typeof composedToolPlane>[0] = {
      ...store,
      run,
      ...(request.mode ? { mode: request.mode } : {}),
      registry,
      coding: builtins,
      capabilities,
      model: model.model,
      gate: () => gate,
      context: (r, e) => contextOf(r, e),
      decide: decisions.point,
      placement: exec,
      use: (effect, send) => uses.use(effect, send),
      current: (a) => currentFor(a) ?? a,
      // Each dispatch in the run's `exec` placement: `load` and `mint` after its marker, `revoke` after its settle (ADR-318).
      credentials: {
        open: (effect, timeoutMs) => broker.dispatch(effect, timeoutMs),
        close: async (effect) => void (await broker.settled(effect)),
      },
      // An MCP call runs through its server's connection, never a dispatch's credentials (ADR-321).
      mcp: (server) => mcp?.connection(server)?.execute,
      // A skill tool's call runs through its source's executor; its load facts join its settle (ADR-322).
      skills: (provider) =>
        provider === SKILL_PROVIDER && skilled ? (input) => skilled.execute(input) : undefined,
      facts: (effect, facts) => void settling.set(effect, facts),
      ...(deps.timer ? { timer: deps.timer } : {}),
    };
    const built = composedToolPlane(planeInputs);
    if (!built.ok) {
      return built;
    }
    plane = built.value;
    builtinStep = builtinRecovery(planeInputs, runExec);
    builtinRead = builtinPrecondition(planeInputs, runExec);
  }
  // The run's skills (ADR-322): one loader over the selection, built at its first use after the
  // hand-over; none for a run that selects no skill. A read-only or plan run joins no skill tool.
  const skilled: RunSkills | undefined =
    selected &&
    runSkills(
      {
        run,
        principal: request.spec.principal as string,
        selection,
        files: deps.host.instructionFiles(),
        installed,
        admissions: trust.value,
        reader: ledger.reader,
        writer: () => writer,
        generation: () => contextOf(run).generation,
        ...(options.sessions ? { sessions: options.sessions } : {}),
        join: (source) =>
          request.mode ? ok(undefined) : (plane?.extend([source], true) ?? ok(undefined)),
        mount: (skill) => mounts.mount(skill),
        // A script runs at its tree's mount, admitted by the run's guard, under its fence (ADR-353).
        mounted: (tree) => mounts.table.get(tree),
        budget: budget.script,
        fence: liveFence,
      },
      selected.value,
    );
  // The context plane over the plan's assembler and chain, and the run's records (ADR-310).
  const ceilings = (envelope as { readonly budget?: Readonly<Record<string, unknown>> }).budget;
  const most = [ceilings?.input_tokens, ceilings?.total_tokens].find((v) => typeof v === "number");
  const staticCeilings = Object.fromEntries(
    STATIC_CEILINGS.flatMap((k) => (typeof ceilings?.[k] === "number" ? [[k, ceilings[k]]] : [])),
  ) as BudgetVector;
  const contextPlane = runContextPlane({
    run,
    reader: ledger.reader,
    writer: () => writer,
    assembly: assembled.value,
    plan: { digest: compiled.value.planDigest, instances: compiled.value.plan.instances as never },
    ...(capabilities ? { capabilities } : {}),
    surface: () => plane?.surface,
    instructions: () => filler?.current()?.set,
    skills: () => skilled?.index(),
    ...(deps.seams.budgets ? { budgets: deps.seams.budgets } : {}),
    // Before each request: each stale MCP connection refreshed with its summaries, then any invocation (ADR-322).
    prepare: async (lineage) => {
      const told = mcp
        ? await mcp.refresh((source) => plane?.extend([source], true) ?? ok(undefined))
        : [];
      if (told.length > 0) {
        await (writer as LedgerWriter).append(told);
      }
      const invoked = skilled ? await skilled.invoked(lineage) : false;
      return told.length > 0 || invoked;
    },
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
    flow: (call, chunks, body, lineage) => flow.request(call, chunks, body, lineage),
    reach: {
      ...(typeof most === "number" ? { maxInputTokens: most } : {}),
      outputTokens: request.limits.maxOutputTokens,
    },
  });
  if (!contextPlane.ok) {
    return contextPlane;
  }
  const planeOfContext = contextPlane.value;
  named.bind = (call, attempt, body) => planeOfContext.bind(call, attempt, body);
  named.stored = (call, attempt) => planeOfContext.stored(call, attempt);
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
   * and its fence, the gate, the mediator and revalidator, and the test command. The gate it returns
   * repeats what the start's `createRun` wrap does inside `recover`, once the resumer's crash-loop guard
   * passes and before any action (T94n; ADR-335): the broker's admission (`load`, `bind`, `mint`, the
   * route) and the account's request key, so a re-executed dispatch runs admitted, and a parked run is
   * never admitted. A refusal the hand-over throws (the admission's, `admission.resumed`'s,
   * `runApprovals`' or a step recovery cannot rebuild) is caught at the port: the leases the admission
   * opened are closed, the lease is released, and the kernel is answered with it, typed. A later refusal
   * closes and releases the same way in `finish`. The run stays open with its takeover recorded (ruling
   * 4 for T94f, point 5).
   */
  // The materialise hook's inputs, which recovery's re-execution of the copy reruns over (T94n; D-T48-3).
  const copyInputs: MaterializeInputs = {
    run,
    ...(request.workspace ? { workspace: request.workspace } : {}),
    handle: () => exec.placed(),
    gate: () => gate,
    record: () => admission.recorder(),
    reader: ledger.reader,
    context: (r) => contextOf(r),
    capture,
    // The copy's store list is rooted at the composition's sandbox roots, its home and Heniochos stores
    // (REQ-SEC-518; ADR-402).
    roots: roots.sandbox,
  };
  // The run's skill mounts over the same inputs, their table T94n.5a's executor's (T94n.5; ADR-352).
  const mounts = skillMounts(copyInputs, mountRoot.value, deps.host);
  /**
   * Each open effect's step as recovery rebuilds it from the record (T94n; ADR-335): the copy over the
   * hook's proposal and `rematerialize`; the test command over `verify`'s own intent and attempt, its
   * stored arguments its `argv`; a recorded `write` or `edit` through the plane's adapter. Any other
   * has no step, and the table refuses it.
   */
  const rebuild: StepRebuild = async (n, intent, args) => {
    const tool = intent.tool.id as string;
    if (tool === MATERIALIZE_TOOL) {
      return copiesWorkspace(copyInputs, args) ? materializeStep(copyInputs, n, intent) : undefined;
    }
    if (tool === TEST_COMMAND_TOOL) {
      // A strong command has no step (T94n.8; ADR-359): its attempt takes no protection check.
      const own =
        config && !oracle
          ? testCommandAttempt(config, {
              exec: validatorExec,
              fence: liveFence,
              capture: commandOutput,
            })
          : undefined;
      const command = own?.intent("validation");
      if (!own || !command || JSON.stringify(args) !== JSON.stringify({ argv: command.argv })) {
        return undefined;
      }
      return {
        presented: presentedOf(run, n, intent, commandProposal(command, intent.args)),
        execute: async (permit) => {
          await settleRecovered();
          recoveryHeld = permit.effect;
          return validatorDispatch(permit, tool, redecided.get(permit.effect), (p) =>
            own.attempt(p, { captured: [] }),
          );
        },
      };
    }
    const step = await builtinStep?.(n, intent, args);
    return (
      step && {
        presented: step.presented,
        execute: (permit) => step.execute(permit, redecided.get(permit.effect)),
      }
    );
  };
  // A re-executed test command's dispatch, settled after its gate settle: at the next one, or at `recover`'s end (ADR-318).
  let recoveryHeld: number | undefined;
  const settleRecovered = async () => {
    const n = recoveryHeld;
    recoveryHeld = undefined;
    if (n !== undefined) {
      await validatorSettled(n);
    }
  };
  const resumed = (r: Resumption): ResumeBinding => {
    const registry = loadKindRegistry();
    // This resume's takeover, as the hook records it, and whether its hand-over admitted the run.
    let taken: { readonly writer: RunWriter; readonly lease: RunLease } | undefined;
    let admitted = false;
    const admit = async (w: RunWriter) => {
      admitted = true;
      const a = await broker.admit(
        w,
        async () => reopened as RunAuthority,
        () => undefined,
      );
      const funded = a.ok ? await budget.open(broker.key() as Uint8Array, CONTENT_EPOCH) : a;
      // An earlier child's leases, settled once the account is open, before any recovery act or grant (ADR-364).
      const settled = funded.ok ? await broker.leases.restart() : funded;
      if (!settled.ok) {
        throw new RefusedError("sdk", settled.error);
      }
    };
    // The gate `recover` admits at: after the resumer's guard passes, before the fold and any action.
    const admittedAt = (g: EffectGate, w: RunWriter): EffectGate => {
      const recover: EffectGate["recover"] = async (request, options) => {
        const guard = async (o?: CallOptions) => {
          if (request.guard && !(await request.guard(o))) {
            return false;
          }
          await admit(w);
          // The turn the record keeps open, pushed once the admission has loaded the model
          // placement: recovery's dispatches and the first model request count under it (ADR-337).
          const kept = await keptTurn(ledger.reader, run);
          if (kept !== undefined) {
            broker.turn(kept);
          }
          return true;
        };
        recovering = true;
        try {
          return await g.recover({ ...request, guard }, options);
        } finally {
          recovering = false;
          await settleRecovered();
        }
      };
      return new Proxy(g, {
        get: (t, k): unknown => (k === "recover" ? recover : Reflect.get(t, k)),
      });
    };
    // Closes what the hand-over's admission opened, then releases the lease (ADR-328 decision 8).
    const closed = async (lease: RunLease) => {
      if (admitted) {
        await broker.leases.end();
      }
      await lease.release().catch(() => undefined);
    };
    const resumerDeps: Parameters<typeof createResumer>[1] = {
      ledger: {
        reader: ledger.reader,
        acquire: (q, p, a) => ledger.acquire(q, p, a),
      },
      producers: headerProducers(KERNEL_PRODUCERS, extra),
      effects: (t) => {
        taken = t;
        resolveGeneration(takerGeneration(t.reader, run));
        const part: EventSink = {
          async append(group) {
            const receipt = await t.writer.append(group);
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
        r.handed?.(t.writer);
        const held = admission.resumed(reopened as RunAuthority, part);
        if (held) {
          throw new RefusedError("sdk", held);
        }
        return cancelling
          ? cancelGate(handOver(t.writer, t.lease))
          : admittedAt(handOver(t.writer, t.lease), t.writer);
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
        if (admitted && taken) {
          await closed(taken.lease);
        }
        return answer;
      }
      const { writer: w, lease } = answer.value as { writer: RunWriter; lease: RunLease };
      // The recorded skills catalogue, rebuilt after the takeover over its writer (ADR-322), then the
      // run's flow facts rebound from their records (ADR-336).
      const rebuilt = skilled
        ? await skilled.rebuild(w as LedgerWriter, catalogueOf(instructions.holder.fold))
        : ok(undefined);
      const rebound = rebuilt.ok ? await flow.rebind() : rebuilt;
      if (!rebound.ok) {
        await closed(lease);
        return err(rebound.error);
      }
      // The run's servers reconnected through its gate, their tools joining the plane before the first
      // request; a required server's failure closes those connected and refuses the resume (ADR-336).
      const up = mcp ? await mcp.connect() : ok([]);
      const sources = up.ok ? up.value.map((c) => c.source()) : [];
      const joined = up.ok && sources.length > 0 ? (plane?.extend(sources) ?? ok(undefined)) : up;
      if (!joined.ok) {
        await mcp?.close();
        await closed(lease);
        return err(refusal("unsupported_requirement", joined.error.reason, joined.error.path));
      }
      // The writer observed as a fresh run's, innermost: each turn it opens is pushed and each
      // request record kept (ADR-337). Each server closes before the group that ends the resumed
      // drive (ADR-321), and a held dispatch's credentials are revoked before a terminal (ADR-458).
      return ok({
        ...(answer.value as object),
        writer: closingBefore(
          calls.observe(w),
          async (ends) => {
            await mcp?.close().catch(() => undefined);
            await (ends ? revokeHeld() : undefined);
          },
          () => undefined,
          () => gate,
        ),
      });
    };
    // The port's catch: a refusal the hand-over throws closes, releases the lease the hook recorded, and is answered typed.
    const fresh = () => {
      [taken, admitted] = [undefined, false];
    };
    const answered = async (go: () => Promise<Result<unknown, Refusal>>) => {
      fresh();
      let answer: Result<unknown, Refusal>;
      try {
        answer = await go();
      } catch (e) {
        if (!(e instanceof RefusedError) || !taken) {
          throw e;
        }
        await closed(taken.lease);
        return err(e.refusal);
      }
      return finish(answer);
    };
    // The parked cancel (deliverable 5; ADR-339): the hook's gate builds the closing group after the
    // takeover, since the reason is content that only the taken-over writer's append commits. It is
    // captured through the run's input port, T63's `cancel` is asked under the principal's credential,
    // and the gate closes with its outcome. No recovery runs, so nothing is admitted or minted.
    let cancelling: ParkedCancel | undefined;
    const unbound = (r: Refusal): never => {
      throw new RefusedError("sdk", r);
    };
    const cancelGate = (g: EffectGate): EffectGate => {
      const close: EffectGate["close"] = async (_group, o) => {
        const c = cancelling as ParkedCancel;
        const input = inputPort ?? unbound(refusal("seam_missing", "the run has no input port"));
        const reason = await input.capture(run, { bytes: utf8(c.reason), mediaType: "text/plain" });
        const r = await operations?.request(c.credential, {
          kind: "cancel",
          operation: c.operation,
          reason,
        });
        if (!r?.ok) {
          return unbound(r?.error ?? refusal("not_admitted", "the run's operations are not built"));
        }
        const { terminal } = r.value as Extract<RecoveryOperationRecord, { kind: "cancel" }>;
        const ended = { kind: "ledger.run.cancelled", schema: HEADER_SCHEMAS.terminal };
        return g.close([{ ...ended, payload: terminal } as unknown as EventDraft], o);
      };
      return new Proxy(g, {
        get: (t, k): unknown => (k === "close" ? close : Reflect.get(t, k)),
      });
    };
    cancelParked = async (c) => {
      cancelling = c;
      try {
        const r = await answered(() => resumer.cancel(run, [], { code: codeIdentity() }));
        if (r.ok && taken) {
          await closed(taken.lease);
        }
        return r;
      } catch (e) {
        // A throw after the takeover, which `answered` rethrows, releases the taken lease before it
        // propagates, as a refusal's does (ADR-374 decision 4).
        if (taken) {
          await closed(taken.lease);
        }
        throw e;
      } finally {
        cancelling = undefined;
      }
    };
    /**
     * F7's held answer (deliverable 3), committed through the resumed run's own mediator over the
     * taken-over writer. An approve of an effect whose step `rebuild` refuses (a test command whose
     * recorded arguments no longer match) is not committed. An approved egress ask's stage B is issued
     * through the run's one continuation and pushed to the restarted broker, as `runEgress` does.
     */
    const heldAnswer = async (a: RunApprovals, q: RunRef) => {
      const h = options.held;
      if (!h) {
        return;
      }
      const recorded = await a.mediator.resume.recorded();
      const x = recorded.ok
        ? recorded.value.find((y) => y.approval === h.submission.approval.id)
        : undefined;
      const n = x?.request.effect.ordinal ?? 0;
      const view = await gate?.view(n);
      const asked = view?.ok === true && view.value.state === "pending_approval";
      const approve = h.submission.choice.approve === true;
      if (approve && asked && !(await openSteps(ledger.reader, q, rebuild)).has(n)) {
        const operation = { scope: run.scope, principal: request.spec.principal, id: h.operation };
        const reason = { code: "recovery_unsupported" };
        h.reply(ok({ kind: "unavailable", operation, reason } as unknown as AnswerCallResult));
        return;
      }
      const r = await a.mediator.answer(h.credential, h.operation, h.submission);
      if (r.ok && r.value.kind === "committed" && approve && x && !asked) {
        await uses.issue(x.approval, false);
        await broker.push();
      }
      h.reply(r);
    };
    /**
     * Each approval answered before the stop whose effect is still pending (deliverable 1): an approve
     * through the gate's `answer` with T94n's table, inside the recorder's window, so the dispatched call
     * carries the authorization its re-decision minted (T94n.2b; ADR-342); a deny through the waits'
     * answer, which presents the call by its proposing step and never dispatches. A `write` or `edit`
     * with no marker reads its precondition after the takeover, or settles `abandoned` where its own
     * check fails. A refused approve (a step the table cannot rebuild, or a read that was not possible)
     * is thrown, so nothing of it runs and the resume ends `suspended` `crashed` (ADR-339).
     */
    const answerResolved = async (a: RunApprovals, q: RunRef) => {
      const recorded = await a.mediator.resume.recorded();
      for (const x of recorded.ok ? recorded.value : []) {
        const n = x.request.effect.ordinal;
        const view = x.resolved ? await gate?.view(n) : undefined;
        if (!view?.ok || view.value.state !== "pending_approval") {
          continue;
        }
        if (x.resolved?.body.resolution !== "approved") {
          await waits.answer(n);
          continue;
        }
        const actions = recoveryActions(await openSteps(ledger.reader, q, rebuild));
        recovering = true;
        let settled: Awaited<ReturnType<EffectGate["answer"]>>;
        try {
          settled = await (gate as EffectGate).answer(n, { context: contextOf(q), actions });
        } finally {
          recovering = false;
          await settleRecovered();
        }
        if (!settled.ok) {
          throw new RefusedError("sdk", settled.error);
        }
      }
    };
    const port = {
      resume: (q: RunRef, o: object) =>
        answered(() => resumer.resume(q, { ...o, projections } as never)),
      unpark: (q: RunRef, u: unknown, o: object) =>
        answered(() => resumer.unpark(q, u as never, { ...o, projections } as never)),
    } as unknown as ResumePort;
    return {
      resumer: port,
      // Each open effect's step, rebuilt from the record before the resumer acts (T94n; ADR-335).
      recovery: async (q) => ({
        placements: r.placements,
        context: contextOf(q),
        actions: recoveryActions(await openSteps(ledger.reader, q, rebuild)),
      }),
      usage: (completed) => completedUsage(ledger.reader, completed),
      // A closed step's proposed calls, from its stored response (ADR-340), with the ids its answers name
      // (ADR-358): none where an answer's id cannot be read, or where answers follow and none names a call.
      proposed: (completed) => proposedCalls(ledger.reader, completed),
      probes: () => r.probes,
      // T63's `resumeApprovals` over the run's unanswered approvals (deliverable 8; D-T63-3; ADR-317):
      // each is re-validated as its proposing step presents it, from the run's record alone, and stays
      // pending or takes its typed system denial, whose call the gate then answers from the record.
      approvals: async (q) => {
        await foldBegun();
        uncertainMs = await clockUncertainty(ledger.reader, run);
        const a = approvals;
        if (!a) {
          throw new RefusedError(
            "sdk",
            refusal("not_admitted", "the run's approvals are not built"),
          );
        }
        // The binding's answers (deliverables 1 and 3; ADR-339): F7's held answer, then each approval
        // answered before the stop.
        await heldAnswer(a, q);
        await answerResolved(a, q);
        const recorded = await a.mediator.resume.recorded();
        const done = await resumeApprovals(
          a.revalidator,
          a.mediator.resume,
          (n) => presentedAt(n),
          contextOf(q),
        );
        if (!done.ok) {
          throw new RefusedError("sdk", done.error);
        }
        for (const d of done.value.denied) {
          const x = recorded.ok ? recorded.value.find((y) => y.approval === d.approval) : undefined;
          if (x) {
            await waits.answer(x.request.effect.ordinal);
          }
        }
        const pending = done.value.pending.length;
        r.counted?.(pending);
        return { pending };
      },
    };
  };
  // This ticket's `createRun` wrap, stacked outside T94d's observe-only one: producers pass through as
  // given. After the header it settles the grants, records the broker's admission and opens the account.
  const admitting: AssemblyDeps["ledger"] = {
    reader: calls.ledger.reader,
    describe: () => calls.ledger.describe(),
    async createRun(header, ...rest) {
      // The engine's run submission, on this run's own header only, as `ledger`'s fifth argument, which
      // `run-model.ts`' spread carries past the `Ledger` seam's four (ADR-357). Beside it, the text of
      // any header plan this run's store holds, which `ledger` commits as the structural artifact the
      // binding names (ADR-402), merged into any fifth argument the caller gave.
      const own = !header.parent && !header.forkOf && !header.continues;
      const create = calls.ledger.createRun as (
        ...a: unknown[]
      ) => ReturnType<typeof calls.ledger.createRun>;
      const [producers, evidence, content] = rest;
      const text = header.plan && (await plans.get(header.plan.planDigest));
      const fifth = {
        ...((rest as readonly unknown[])[3] as object | undefined),
        ...(options.submission && own ? { submission: options.submission } : {}),
        ...(text ? { plan: utf8(text) } : {}),
      };
      const opened = Object.keys(fifth).length
        ? await create(header, producers, evidence, content, fifth)
        : await calls.ledger.createRun(header, ...rest);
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
      // The writer the kernel and the hand-over both take: before a group that ends the drive, it closes
      // the run's servers and revokes their placements (ADR-321), then its leases, the broker's batch
      // committed first (ADR-328), and before a terminal a held dispatch's credentials (ADR-458).
      const w = closingBefore(
        opened.value,
        async (ends) => {
          await mcp?.close().catch(() => undefined);
          await broker.leases.end().catch(() => undefined);
          await (ends ? revokeHeld() : undefined);
        },
        () => broker.leases.reopen(),
        () => gate,
      );
      const set = funded.ok ? await instructionSet(w as LedgerWriter) : funded;
      // Refused after the header: the kernel suspends the run before its loop, so no model call is made.
      return set.ok ? ok(w) : err(set.error as never);
    },
  };
  /**
   * The run's instruction set, after the header, the broker's admission and the account (ADR-319):
   * 1. the hand-over, so the run's gate, recorder and contexts exist. A throw from it is answered
   *    as the wrap's refusal: a throw from `createRun` would suspend the run `ledger_unavailable`;
   * 2. a declared workspace's materialisation, the memoised one the kernel's hook and the placement
   *    handle share, so the compile reads the tree the run's commands see;
   * 3. the compile over the placement's roots through the host port's reader, at the run's current
   *    generations, and its `instruction.discovered` through the handed writer, before the kernel's
   *    loop. The holder takes the bound set.
   */
  async function instructionSet(w: LedgerWriter): Promise<Result<true, Refusal>> {
    try {
      opened(w);
    } catch (e) {
      // Any fault is answered typed, never thrown, so the committed header stands (ADR-319).
      return err(
        e instanceof RefusedError
          ? e.refusal
          : refusal("not_admitted", "the run's writer was not handed over", ["opened"]),
      );
    }
    let held: Refusal | null = null;
    if (request.workspace) {
      heading = true;
      try {
        held = await ready();
      } finally {
        heading = false;
      }
    }
    if (held) {
      return err(held);
    }
    // The skills catalogue and its index, their load facts through the handed writer, joining the
    // compile as its channel input so `instruction.discovered` binds the catalogue's version (ADR-322).
    const channels = skilled ? await skilled.catalogue(w) : ok(undefined);
    if (!channels.ok) {
      return channels;
    }
    const bound = await compileRunSet(
      {
        roots: request.placement.workspace ?? [],
        files: deps.host.instructionFiles(),
        reader: ledger.reader,
        ...(channels.value ? { channels: channels.value } : {}),
      },
      w,
      contextOf(run).generation,
    );
    if (!bound.ok) {
      return bound;
    }
    instructions.bind(bound.value);
    return ok(true);
  }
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
  /**
   * The kernel's decide path (deliverable 5; ADR-316, amending ADR-303 decision 3): a call the plane
   * proposed begins its effect on the run's gate, which decides it once and commits its intent with
   * that decision, an ask's approval request or a deny's settle; the kernel is answered with it. A begin
   * that records nothing denies the call, which never runs. An effect the plane did not propose is
   * decided by the point.
   */
  const decidePath: DecisionPoint = {
    ...decisions.point,
    async decide(effect, context, options) {
      const begun = await plane?.begin(effect, context);
      if (begun === undefined) {
        return decisions.point.decide(effect, context, options);
      }
      const d = begun.ok ? decided.get(begun.value.effect.ordinal) : undefined;
      if (d) {
        return d;
      }
      const bound =
        admission.authority()?.bound ??
        (() => {
          throw new RefusedError("sdk", refusal("not_admitted", "no run is admitted"));
        })();
      return {
        verdict: "deny",
        reason: { code: begun.ok ? "decision_unrecorded" : begun.error.code },
        record: bound,
      } as Decision;
    },
  };
  // The begun calls a resume presents (deliverable 8; ADR-317): each asked call's proposing step, folded
  // from its committed intent and approval request (its arguments, preview and captured requirements),
  // keyed on the gate's ordinal. A call begun in this process is the plane's own.
  // An egress ask recorded since is its ordinal's latest proposing step, ahead of the plane's own (ADR-318).
  const folded = new Map<number, ProposedEffect>();
  const presentedAt = (n: number): ProposedEffect | undefined =>
    egress.presented(n) ?? plane?.proposed(n) ?? folded.get(n);
  async function foldBegun(): Promise<void> {
    for (const [n, e] of await foldPresented(ledger.reader, run, MEDIATION)) {
      folded.set(n, e);
    }
  }
  /** The store's next commit notification for the run's stream: the mediator's `watch` wake-up hint. */
  function nextCommit(o?: { readonly signal?: AbortSignal }): Promise<void> {
    return new Promise<void>((resolve) => {
      const done = () => (off(), o?.signal?.removeEventListener("abort", done), resolve());
      const off = ledger.onCommit((w) => {
        const s = w.stream as { kind?: string; ref?: { run?: string } };
        if (s.kind === "run" && s.ref?.run === run.run) {
          done();
        }
      });
      o?.signal?.addEventListener("abort", done, { once: true });
    });
  }
  // The kernel's approval waits (deliverable 5; ADR-316), over the run's revalidator and gate, current at each call.
  const waits = runWaits({
    run,
    reader: ledger.reader,
    onCommit: (listener) => ledger.onCommit(listener),
    revalidator: () => approvals?.revalidator,
    gate: () => gate,
    context: () => contextOf(run),
    proposed: (n) => presentedAt(n),
    channel,
    issue: (approval) => uses.issue(approval),
    ...(deps.clock ? { clock: deps.clock } : {}),
  });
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
    approvals: waits,
    ...(deps.timer ? { timer: deps.timer } : {}),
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
  hooks.materialize = materializeHook(copyInputs);
  const own = {
    decide: decidePath,
    budget: calls.meter(budget.meter),
    model: calls.client(broker.client),
    effects,
    exec: runExec,
  };
  // Under compose's census the world's forwarding seams take these, and its instrumented seams are
  // the kernel's env, never merged with this one (ADR-323).
  census?.env(own);
  const env = {
    ...(census ? census.seams : own),
    sink: { append: () => Promise.reject(new RangeError("the kernel appends through its writer")) },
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
    egress,
    fence: () => admission.sandbox()?.sandbox.fence,
    operations: () => operations,
    cancel: (c) =>
      cancelParked?.(c) ??
      Promise.resolve(err(refusal("not_resumed", "only a resumed build cancels a parked run"))),
    writer: () => writer,
    unmount: mounts.close,
    budget,
    ...(mcp ? { mcp } : {}),
  });
}

/**
 * The run's writer, calling `before` ahead of the first group that ends its drive, a terminal or a
 * suspension (ADR-321): the kernel appends each through the writer its `createRun` returned, so the MCP
 * placements are revoked while the run's stream still takes an append, and a suspension's record stays
 * the run's head, which the lease rule reads. `before` is told whether the group ends the run; a
 * terminal's then goes through the run's `gate` (`closedThrough`; ADR-458). A group after a suspension is
 * a drive that went on in place (an answered approval wait), which `again` is told first. Every other
 * member is the writer's own.
 */
function closingBefore(
  w: RunWriter,
  before: (ends: boolean) => Promise<void>,
  again: () => void,
  gate: () => EffectGate | undefined,
): RunWriter {
  let suspended = false;
  return new Proxy(w, {
    get: (t, k) => {
      if (k === "append") {
        return async (group: Parameters<RunWriter["append"]>[0], ...rest: unknown[]) => {
          const append = (all: typeof group) =>
            (t.append as (...a: unknown[]) => ReturnType<RunWriter["append"]>)(all, ...rest);
          if (suspended) {
            suspended = false;
            again();
          }
          const ends = group.some((d) => TERMINAL_KINDS.includes(d.kind));
          if (!ends && !group.some((d) => d.kind === SUSPENDED)) {
            return append(group);
          }
          await before(ends).catch(() => undefined);
          suspended = !ends;
          const g = ends ? gate() : undefined;
          return g ? closedThrough(g, group, append) : append(group);
        };
      }
      const v: unknown = Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
}
/**
 * Appends a run's last group through its gate (REQ-RUN-342; ADR-458), so what the run leaves open is
 * settled and listed in that one group. The terminal is always attempted: where the closing records
 * cannot be read or built, or the store refuses the group they grew as over its limit, `group` is
 * appended alone and nothing is listed. Any other refusal of the store is the kernel's to map.
 */
async function closedThrough<T>(
  gate: EffectGate,
  group: readonly EventDraft[],
  append: (all: readonly EventDraft[]) => Promise<T>,
): Promise<T> {
  let given = 0;
  try {
    return await closeWith(gate, group, (all) => {
      given = all.length;
      return append(all);
    });
  } catch (e) {
    const { error } = e as { error?: { detail?: { code?: string } } };
    const grown = given > group.length && error?.detail?.code === "group_over_limit";
    if (given === 0 || grown) {
      return append(group);
    }
    throw e;
  }
}

/**
 * The gate's writer (ADR-322): a group that settles an effect whose facts `held` holds commits them
 * after the settle, so a resource read's load facts are in its settle group. The gate folds only the
 * drafts it passes; every other member is the writer's own.
 */
function settlingWith(w: RunWriter, held: Map<number, readonly EventDraft[]>): RunWriter {
  const effectOf = (d: EventDraft) => (d as { scope?: { effect?: number } }).scope?.effect;
  return new Proxy(w, {
    get: (t, k) => {
      if (k === "append") {
        return async (group: Parameters<RunWriter["append"]>[0], ...rest: unknown[]) => {
          const facts: EventDraft[] = [];
          for (const d of group.filter((x) => x.kind === SETTLED)) {
            const effect = effectOf(d);
            facts.push(...(effect === undefined ? [] : (held.get(effect) ?? [])));
            held.delete(effect as number);
          }
          const all = facts.length > 0 ? [...group, ...facts] : group;
          return (t.append as (...a: unknown[]) => ReturnType<RunWriter["append"]>)(all, ...rest);
        };
      }
      const v: unknown = Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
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

/** The run's recorded clock-uncertainty interval (ADR-317): the latest suspension's or resume's `clock.uncertain`, in milliseconds; 0 when the latest records none. */
async function clockUncertainty(reader: RunLedger["reader"], run: RunRef): Promise<number> {
  let ms = 0;
  for await (const e of reader.events(run, {
    kinds: ["ledger.run.suspended", "ledger.run.resumed"],
  })) {
    const u = (e.payload as { clock?: { uncertain?: { from: string; to: string } } } | null)?.clock
      ?.uncertain;
    ms = u ? Math.max(0, Date.parse(u.to) - Date.parse(u.from)) : 0;
  }
  return ms;
}

/**
 * The turn the run's record keeps open, as the kernel folds it: its last opening with no close
 * after it (ADR-337).
 */
async function keptTurn(reader: RunLedger["reader"], run: RunRef): Promise<number | undefined> {
  let open: number | undefined;
  for await (const e of reader.events(run, {
    kinds: ["ledger.turn.opened", "ledger.turn.closed"],
  })) {
    open =
      e.kind === "ledger.turn.opened" ? (e.payload as { readonly turn: number }).turn : undefined;
  }
  return open;
}
