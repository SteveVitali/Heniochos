/**
 * `createKernel` (SD-126, SD-127; ADR-191 to ADR-193; spec §9.6; K1 §3.1–§3.8): the kernel's loop
 * driver as a native `Participant`, C0 core. It links no provider, sandbox or store: every part arrives
 * injected, typed by `contracts` seams or `budget`'s `ExecutionGuard`.
 * - **The header.** A run opens through the injected `Ledger` seam's `createRun` with the `RunHeader`
 *   the kernel states: `ledger.run.created`, `compose.plan.bound` at seq 2 with the definition's
 *   `PlanBinding`, `kernel.strategy.bound`, then `ledger.run.started` or the refusal (ADR-112). Every
 *   later group goes through the `RunWriter` it returns, each draft under its kind's registry owner.
 * - **The loop** (K1 §3.3 B). Per turn: the guard admits it; then the pure strategy decides on typed
 *   observations, and the handling table maps each fact to a transition or a terminal outcome. A
 *   `model_step` is the only stochastic operation: the guard admits the step and the call before the
 *   model is pulled, `model.call.requested` commits from `start` before the next pull (ADR-167), and
 *   the facts the run appended are folded back into the strategy through the ledger's reader.
 * - **Exits.** Exactly one terminal lifecycle event per run, after the turn's one `ledger.turn.closed`.
 *   A refused or lost append is a driver stop, never a terminal: the run stays suspended.
 * - **Admission** (SD-128; ADR-220; T64). Before the header, `admission.ts` checks the strategy's
 *   requirements, the envelope, unpriced spend and the run's closure; a refusal ends the header. The
 *   header records `effectiveEnvelope` on `ledger.run.created`, and the guard is built from that envelope.
 * - **Authority and sandbox** (ADR-221, ADR-222; T64a; `wiring.ts`). Admission calls the injected seam
 *   before the closure: its refusal, an `exec` run's probe reporting none, or grants past
 *   `GRANTS_BOUND_LIMITS` end the header; otherwise the header records `authority.grants.bound`. Every
 *   call is proposed by the tools plane and decided through `RunEnv.decide`; only a permit executes, its
 *   `Authorization` on every command through `ExecHandle`, each command's time charged as sandbox time.
 *   A read-only or plan run keeps only tools at or below `observe`.
 * - **K1's `any`** (ADR-288; K1:375, :509). An `any` strategy's permits carry the run's `ExecHandle` only
 *   when its placement is admitted with enforcement, judged by the `exec` probe rule once at start and
 *   from the resume binding's probe reports at resume. Otherwise its first call on the command path ends
 *   the run `refused/enforcement_unavailable` before it is decided; `non-exec` and `none` get no handle.
 * - **Loop control** (T65; SD-129, SD-130; ADR-223 to ADR-225; `control.ts`). The retry seam's default is
 *   SD-129's bounded policy, every attempt and decision recorded and charged. The envelope's deadlines
 *   abort the stream through its signal and stop a tool cooperatively, then by the sandbox kill. A
 *   declared final output is validated with bounded repair. Principal input is admitted once per
 *   operation, as a ledger event, and applied from the record at the next step boundary or turn close.
 *   A cancellation is drained at every directive boundary, to the stream, the tools and the children.
 *   An `ask` closes the turn `awaiting_decision` and suspends the run with stage A's wait; only the
 *   decision point answers it, and nothing before it runs again.
 * - **The completion gate** (T87a; SD-140; ADR-282 decision 2; K6 §4.2). With `deps.completion` bound,
 *   both completion paths pass the run's gate: the candidate's head, `beforeFinish`, an allow's `admit`
 *   and the terminal group run in one section under the run's serial. Every decision's verdict drafts
 *   commit before the kernel acts on it, and `Observation.validations` holds only committed verdicts.
 */
import {
  type AmbientDeps,
  type ContentRef,
  type EventEnvelope,
  type EventSeq,
  HeniochosError,
  type JsonValue,
  type Ordinal,
  type OutcomeRecord,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RequestCommitment,
  type Result,
  type RunRef,
  ambient,
  canonicalize,
  digest,
  err,
  kindTable,
  ok,
  refusal,
  requireSeams,
  validateConfig,
} from "@heniochos/contracts";
import { type Decision, PRESENCE_VERIFIER_NOT_ADMITTED } from "@heniochos/contracts/authority";
import type { ExecHandle, ProbeReport } from "@heniochos/contracts/compute";
import type { Spawner } from "@heniochos/contracts/coordination";
import type {
  CallOutcome,
  CompletionDecision,
  CompletionGate,
  ControlStrategy,
  Directive,
  FinishCandidate,
  Observation,
  Participant,
  PrincipalInput,
  RunEnv,
  RunHandle,
  RunSpec,
  StepOpenedBody,
  StrategyBinding,
  StrategyBoundBody,
} from "@heniochos/contracts/harness";
import type { VerifyRequirementVerdictBody } from "@heniochos/contracts/measurement";
import {
  type CredentialHandle,
  type ModelCallOptions,
  type ModelEvent,
  type ModelRef,
  type ModelRequest,
  checkPurpose,
} from "@heniochos/contracts/model";
import {
  type AppendError,
  type AttemptInfo,
  type BudgetMeter,
  type CodeIdentity,
  type ControlOutcome,
  type DriverStop,
  type EffectGate,
  type EventDraft,
  type EventSink,
  type ExecutionEnvelopePolicy,
  type Ledger,
  type OperationRef,
  type PlanBinding,
  type ResumeRefusal,
  type RunHeader,
  type RunLease,
  type RunWriter,
  type TerminalOutcome,
  type TurnOutcome,
  projectEvent,
} from "@heniochos/contracts/run";
import type { Admission, CallBound, ExecutionGuard, TariffBound } from "@heniochos/budget";
import { type ToolRegistry, mangle } from "@heniochos/tools";
import {
  type ClosureReserve,
  admitClosure,
  effectiveEnvelope,
  envelopeIssue,
  unmetRequirement,
} from "./admission.js";
import { type CompactionDriver, type CompactionPlane, compactionDriver } from "./compaction.js";
import {
  type ApprovalWaits,
  type Ask,
  type InputPort,
  type OutputCheck,
  type Timer,
  bounded,
  hostTimer,
} from "./control.js";
import {
  type ResumeBinding,
  SUSPENDED_SCHEMA,
  type UnparkRequest,
  attemptId,
  recordedCalls,
  restoredCalls,
  suspendedDraft,
} from "./resume.js";
import { type HostSeams, type SeamResult, callSeam, defaultSeams, policyRetry } from "./seams.js";
import { type KernelState, type Position, foldRun, initialState, kernelState } from "./state.js";
import {
  type FactClass,
  type Handling,
  directiveFact,
  errorFact,
  handle,
  stopFact,
} from "./table.js";
import {
  type AdmissionAnswer,
  type DecisionInputs,
  type KernelAdmission,
  type LateAdmissionAnswer,
  type Materialize,
  type PlaneCall,
  type Proposal,
  RUN_MODES,
  type RunMode,
  type ToolPlane,
  grantsBoundIssue,
  modeTools,
  onCommandPath,
  permitExec,
  probeIssue,
} from "./wiring.js";

const PART = "kernel";
const schema = (id: string, hex: string) => ({ id, digest: `sha256:${hex}` as const });
/** Each draft's committed body schema, by kind; a test holds each digest equal to the committed file. */
export const KERNEL_SCHEMAS = Object.freeze({
  "kernel.strategy.bound": schema(
    "heniochos/kernel/strategy-bound@1",
    "002451062017133262a98b86409bed8b75bfb2da1e819baedef608459ac78d41",
  ),
  "kernel.seam.faulted": schema(
    "heniochos/kernel/seam-faulted@1",
    "b27b42af8d8c9ff05710637489cc3b1f1e82c33fbdfd7f732a438856cdbbda50",
  ),
  "kernel.retry.scheduled": schema(
    "heniochos/kernel/retry-scheduled@2",
    "348009681d430fe37644643a88457c4528c07ec7e569d5b0aa1fdb270343a501",
  ),
  "kernel.retry.abandoned": schema(
    "heniochos/kernel/retry-abandoned@2",
    "a54aa43c19558c4f4a84ca3f9fca05d90108397e2c09808f20af7479d12a6898",
  ),
  "kernel.interrupt.applied": schema(
    "heniochos/kernel/interrupt-applied@1",
    "a4e3eba92edac78ca9490d59bf67bf2fce93c16db0ea4b3bcd6fb0f5a3b79fb8",
  ),
  "ledger.input.received": schema(
    "heniochos/ledger/input-received@1",
    "c793a16a6e57217ed253211ef0eade78a0b0a139c32d00227e155a50cd4e883a",
  ),
  "ledger.input.steered": schema(
    "heniochos/ledger/input-steered@1",
    "e240a8f72a414db942f03887605547e1770f15c17f2eecc839a9a172fb04c2da",
  ),
  "ledger.turn.opened": schema(
    "heniochos/ledger/turn-opened@1",
    "02a63bf78488029fd62030499af844ad2968e9e6db7e5447a15df0a904da81ed",
  ),
  "ledger.turn.closed": schema(
    "heniochos/ledger/turn-closed@1",
    "2f24df45f0e6332e84f6c11529d1911aa2108709c146e8325e8d006843012c20",
  ),
  "ledger.step.opened": schema(
    "heniochos/ledger/step-opened@1",
    "ca8a4c4697344a4cb56ff745f48cc6992d13e7505f8a6585a8992b5189a64ee5",
  ),
  "ledger.step.closed": schema(
    "heniochos/ledger/step-closed@1",
    "137abd4ff764b634da42f930ba5327ab1bda9b9f6aba88de1c3966b8f8c9abfc",
  ),
  "ledger.run.suspended": SUSPENDED_SCHEMA,
  terminal: schema(
    "heniochos/terminal-outcome@1",
    "8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4",
  ),
});
/** The request schema an input's receipt binds (`runs.send`'s `PrincipalInput`). */
const INPUT_SCHEMA = schema(
  "heniochos/principal-input@1",
  "795882a4524dc3096c6b529d8d14f0a7bb52fa669197276a1446198039d5257e",
);
/** How long a stopped tool, stream or child has to acknowledge before the kernel moves to the next stop (K1 §5.10; ADR-225). */
export const STOP_GRACE_MS = 5_000;
/** The producers a kernel run's writer appends under, one per owning part of the kinds the run carries (ADR-103); `verify` for the completion gate's verdict drafts (T87a). */
export const KERNEL_PRODUCERS = Object.freeze([
  { part: "ledger" },
  { part: "compose" },
  { part: "kernel" },
  { part: "model" },
  { part: "budget" },
  { part: "authority" },
  { part: "sandbox" },
  { part: "verify" },
] as const);
/** The `RunEnv` seams a kernel run requires; a run missing one is refused, naming it. */
export const REQUIRED_SEAMS = Object.freeze(["sink", "decide", "budget", "model"] as const);

export interface KernelDefinition {
  readonly plan: PlanBinding;
  readonly strategy: StrategyBinding;
  readonly envelope: ExecutionEnvelopePolicy;
  readonly model: ModelRef;
  readonly maxOutputTokens: number;
  /** The run's closure reserve; the kernel derives its transitions and admits it once before the header (SD-128). */
  readonly closure: ClosureReserve;
  /** A recorded operator override that lets unpriced spend proceed under a cost ceiling (REQ-KRN-114); the guard is given the same. */
  readonly unpricedOverride?: RecordRef;
  /** The minimal C0 read-only or plan mode (REQ-POS-1306; A-11): recorded on `kernel.strategy.bound` and handed to the admission seam. */
  readonly mode?: RunMode;
  /** The stop grace: a cooperative stop's window before the sandbox kill (default `STOP_GRACE_MS`). */
  readonly stopGraceMs?: number;
}
type ModelStep = Extract<Directive, { kind: "model_step" }>;
type ToolCall = Extract<ModelEvent, { type: "tool_call" }>;
type ModelEnd = Extract<ModelEvent, { type: "finish" | "error" | "aborted" }>;
/** One model attempt's result: its events, its terminal, which deadline fired, whether the stream was cut and whether the request was sent. */
interface Attempted {
  readonly events: readonly ModelEvent[];
  readonly end: ModelEnd;
  readonly fired: "chunk" | "call" | "step" | "cancelled" | "interrupted" | undefined;
  readonly cut: boolean;
  readonly sent: boolean;
}
/** One completed step as the projection sees it: the response's events and the outcomes of its calls. */
export interface StepRecord {
  readonly response: readonly ModelEvent[];
  readonly outcomes: readonly CallOutcome[];
}
/** The message projection's input (REQ-POS-300): the run, its spec, the step's directive and the steps so far. */
export interface ProjectionView {
  readonly run: RunRef;
  readonly spec: RunSpec;
  readonly turn: number;
  readonly step: number;
  readonly directive: ModelStep;
  readonly history: readonly StepRecord[];
  /** The principal inputs applied so far, each at the step boundary it was applied before (SD-130): the content by reference. */
  readonly inputs: readonly AppliedInput[];
}
/** One applied input: where it was applied, how it was sent, and its captured content. */
export interface AppliedInput {
  readonly turn: number;
  readonly step: number;
  readonly whenBusy: "steer" | "follow_up";
  readonly input: ContentRef;
}
/** The message projection (REQ-POS-300): the request's parts, or a promise of them, which the kernel awaits (ADR-309). */
export type MessageProjection = (
  view: ProjectionView,
) =>
  | (Pick<ModelRequest, "system" | "messages"> &
      Partial<Pick<ModelRequest, "tools" | "reasoning" | "cache">>)
  | Promise<
      Pick<ModelRequest, "system" | "messages"> &
        Partial<Pick<ModelRequest, "tools" | "reasoning" | "cache">>
    >;
/** The model plane's builders of its own records (ADR-103: `model` is the sole writer of model attempts); `model`'s payload builders, bound by the composition. */
export interface CallRecorder {
  requested(
    request: ModelRequest,
    start: Extract<ModelEvent, { type: "start" }>,
    credentialMode?: CredentialHandle["kind"],
  ): Promise<Result<EventDraft, Refusal>>;
  ended(request: ModelRequest, end: ModelEnd): Promise<Result<EventDraft, Refusal>>;
}
/** A run's execution guard, over its writer, the run's meter and the envelope the run was admitted under (`policy`, with any recorded unpriced override); the composition binds the account and reader. */
export type GuardFactory = (
  run: RunRef,
  seams: {
    readonly sink: EventSink;
    readonly meter: BudgetMeter;
    readonly policy: ExecutionEnvelopePolicy;
    readonly unpricedOverride?: RecordRef;
  },
) => ExecutionGuard;
/**
 * A run's completion gate (SD-140; ADR-282 decision 2; T87a), built once per drive over what its
 * validators need of the run and the kernel holds: the run's committed head, which an allow's token
 * binds after the validation's own records (T87a ruling 2), and the run's `ExecHandle`, effect gate
 * and decision inputs where bound. Typed by `contracts` alone; the composition binds `verify`'s
 * `createCompletionGate` (T90, T94).
 */
export type CompletionFactory = (
  run: RunRef,
  seams: {
    readonly head: () => Promise<EventSeq>;
    readonly exec?: ExecHandle;
    readonly effects?: EffectGate;
    readonly decisions?: DecisionInputs;
  },
) => CompletionGate;
export interface KernelDeps extends AmbientDeps {
  /** The Run plane's ledger: the kernel admits each run's closure against its store, opens the run through it and reads its committed facts back. */
  readonly ledger: Pick<Ledger, "createRun" | "reader" | "describe">;
  readonly strategy: ControlStrategy<unknown>;
  readonly guard: GuardFactory;
  /** Judge spend's own guard, over the judge's account and its own stream, never the subject run's; a judge step without one is not admissible (REQ-KRN-133). */
  readonly judge?: (run: RunRef) => ExecutionGuard;
  readonly project: MessageProjection;
  readonly calls: CallRecorder;
  /** The tools plane: proposes each call's effect and runs a permitted one (ADR-221). Bound with `decisions`, or tools are not bound. */
  readonly tools?: ToolPlane;
  /** Each decision's context and the proposal's facts (D-T56-5, D-T55-6). */
  readonly decisions?: DecisionInputs;
  /** The run's admission seam over authority and the sandbox's probe (D-T49-4; REQ-KRN-126); without it, a command-requiring run is refused. */
  readonly admission?: KernelAdmission;
  /** The materialise hook, awaited before a placement's first command (D-T48-3). */
  readonly materialize?: Materialize;
  /** The run's tool registry, which a read-only or plan run's tool set is filtered from by effect class (A-11). */
  readonly registry?: ToolRegistry;
  /** The rendered request's admission bound: its token estimate, tariff and route enforcement (T64 binds the conservative estimate); without it, an enforced token or cost ceiling refuses the call. */
  readonly bound?: (
    request: ModelRequest,
  ) => Pick<CallBound, "request" | "tariff" | "supported" | "contextWindow">;
  /** The bound model's tariff, from the run's price table; without one, a cost ceiling with no recorded override is refused at admission (REQ-KRN-114). */
  readonly tariff?: (model: ModelRef) => TariffBound | undefined;
  readonly credentials?: CredentialHandle;
  /** The run's request-body capture (K4 §3.3, request bodies by policy): `digest+artifact` stores each request's body; without it, every call asks `digest` only. */
  readonly capture?: { readonly requestBody: ModelCallOptions["capture"]["requestBody"] };
  readonly seams?: Partial<HostSeams>;
  /** The run's timer, which every deadline and backoff waits on (default: the host's). */
  readonly timer?: Timer;
  /** Principal input and a cancellation's reason, as content (SD-130); without it, `send` and `cancel` are refused. */
  readonly inputs?: InputPort;
  /** The approval waits (D-T57-5's kernel half); without them, an `ask` is denied: the call site cannot obtain approval. */
  readonly approvals?: ApprovalWaits;
  /** The final-output check a declared final output needs (K1 §5.9); without it, such a run is refused. */
  readonly output?: OutputCheck;
  /** The resume binding (T41's resumer and recovery's inputs; T94); without it, a resume is refused `seam_missing`. */
  readonly resume?: ResumeBinding;
  /** The completion gate's factory (T87a): every finish passes it, and only with it may a strategy declare validators; without it, a finish completes with verification not run. */
  readonly completion?: CompletionFactory;
  /**
   * The context plane (T94g; ADR-309): the plan's compaction chain and the composition's observation,
   * summariser request and state check. With it, the kernel compacts before each `model_step`, takes a
   * `compact` directive and answers an overflow with a compaction and a retried step (REQ-KRN-519 to
   * -521); without it, none of these happens. Its records need a `context` producer on the header.
   */
  readonly compaction?: CompactionPlane;
}
/**
 * How the kernel stopped driving a run: its one terminal outcome; a driver stop that leaves it suspended,
 * with a failed append surfaced at once as `recording-degraded` (REQ-POS-706); a durable approval wait; or,
 * for a resume or an unpark, a typed refusal, a park, or a repeated unpark, none of which drives the run.
 */
export type KernelExit =
  | { readonly kind: "ended"; readonly outcome: TerminalOutcome; readonly refusal?: Refusal }
  | {
      readonly kind: "suspended";
      readonly stop: DriverStop | "recording-degraded";
      readonly error?: AppendError;
    }
  /** An `ask` closed the turn `awaiting_decision` and suspended the run with stage A's wait (ADR-225). */
  | { readonly kind: "awaiting_decision"; readonly approval: string }
  | { readonly kind: "resume_refused"; readonly refusal: Refusal | ResumeRefusal }
  | { readonly kind: "parked"; readonly at: Position; readonly resumesWithoutProgress: number }
  | { readonly kind: "unparked"; readonly at: Position; readonly repeated: true };
/** The host's driver stops of one run (K1 §6.2): drained at the next directive boundary, recorded, and the lease released. */
export type HostStop = Extract<DriverStop, "evicted" | "host_shutdown">;
export interface KernelRunHandle extends RunHandle {
  readonly exit: Promise<KernelExit>;
  stop(stop: HostStop): void;
  /**
   * Interrupts the run's open turn `turn`, never the run (T94m.2; ADR-330): what runs in it is stopped, its
   * calls not yet run are answered `cancelled`, and it closes `awaiting_input`. Inert for any other turn,
   * and once the run is cancelled, stopped or ended; never throws.
   */
  interrupt(turn: number): void;
}
export interface Kernel extends Participant {
  readonly participantClass: "native";
  start(spec: RunSpec, env: RunEnv): KernelRunHandle;
  /** Resumes a suspended run through the bound resumer (REQ-KRN-131, REQ-POS-107): refolded from its ledger, then driven on. */
  resume(run: RunRef, env: RunEnv): KernelRunHandle;
  /** A recorded unpark by a principal or operator, then the resume it allows (REQ-RUN-406); a repeat of its operation appends nothing. */
  unpark(run: RunRef, request: UnparkRequest, env: RunEnv): KernelRunHandle;
  /** The model-free replay (REQ-POS-406): the run's `KernelState` folded from its record, appending nothing, or the typed divergence. */
  replay(run: RunRef): Promise<Result<KernelState, Refusal>>;
  /** A fork (REQ-POS-107): a new run whose `ledger.run.created` carries `forkOf` with the source's exclusive position. */
  fork(source: RunRef, before: EventSeq, spec: RunSpec, env: RunEnv): KernelRunHandle;
}

const CONFIG = {
  type: "object",
  required: ["plan", "strategy", "envelope", "model", "maxOutputTokens", "closure"],
  additionalProperties: false,
  properties: {
    plan: { type: "object", required: ["planDigest"] },
    strategy: { type: "object", required: ["id", "version", "knobs"] },
    envelope: { type: "object", required: ["retry"] },
    model: { type: "object" },
    maxOutputTokens: { type: "integer", minimum: 1 },
    closure: {
      type: "object",
      required: ["identity", "serializer", "terminalClasses", "protected"],
    },
    unpricedOverride: { type: "object" },
    mode: { enum: [...RUN_MODES] },
    stopGraceMs: { type: "integer", minimum: 0 },
  },
};
const KNOB = /^_?[a-z][a-zA-Z0-9]{0,63}$/u;
const LABEL64 = /^\S{1,64}$/u;
const scalar = (v: unknown) =>
  v === null ||
  typeof v === "boolean" ||
  (typeof v === "number" && Number.isFinite(v)) ||
  (typeof v === "string" && v.length <= 128);
/** The strategy binding's recorded body, or null when it is not the bound strategy's or its knobs are not bounded scalars (`refused/definition_invalid`). */
function strategyBody(
  binding: StrategyBinding,
  strategy: ControlStrategy<unknown>,
  mode?: RunMode,
): StrategyBoundBody | null {
  const knobs = Object.entries(binding.knobs);
  if (
    binding.id !== strategy.id ||
    binding.version !== strategy.version ||
    knobs.length > 32 ||
    !knobs.every(([k, v]) => KNOB.test(k) && scalar(v))
  ) {
    return null;
  }
  const h = digest(binding.knobs as JsonValue);
  return h.ok
    ? ({
        id: binding.id,
        version: binding.version,
        family: strategy.family,
        knobsHash: h.value,
        knobs: binding.knobs,
        ...(mode ? { mode } : {}),
      } as StrategyBoundBody)
    : null;
}
/** A strategy's directive is executable as recorded: a known kind, a model step with a closed purpose, a bounded tool set and no declared final output at C0. */
function wellFormed(d: unknown): d is Directive {
  if (typeof d !== "object" || d === null) {
    return false;
  }
  const x = d as Record<string, unknown>;
  if (x.kind === "finish") {
    return ["answered", "submitted", "plan_complete"].includes(x.reason as string);
  }
  if (x.kind === "dispatch") {
    return (
      Array.isArray(x.calls) &&
      x.calls.length > 0 &&
      x.calls.every((n) => Number.isSafeInteger(n) && n >= 1)
    );
  }
  if (x.kind === "give_up") {
    return typeof (x.reason as { code?: unknown } | undefined)?.code === "string";
  }
  if (x.kind === "invoke") {
    return (
      typeof (x.call as { tool?: unknown } | undefined)?.tool === "string" &&
      typeof (x.call as { args?: unknown }).args === "object"
    );
  }
  if (x.kind !== "model_step") {
    return typeof x.kind === "string" && Object.hasOwn(STRATEGY_KINDS, x.kind);
  }
  const t = x.toolset;
  return (
    checkPurpose(x.purpose).ok &&
    typeof x.need === "object" &&
    x.output === undefined &&
    (t === "all" ||
      t === "none" ||
      (Array.isArray(t) &&
        t.length >= 1 &&
        t.length <= 64 &&
        t.every((n) => typeof n === "string" && LABEL64.test(n))))
  );
}
const STRATEGY_KINDS = {
  dispatch: 1,
  invoke: 1,
  validate: 1,
  compact: 1,
  await_input: 1,
  yield_turn: 1,
  finish: 1,
  give_up: 1,
};
const draft = (
  kind: Exclude<keyof typeof KERNEL_SCHEMAS, "terminal">,
  payload: object,
  scope?: { turn: number; step?: number },
): EventDraft =>
  ({ kind, schema: KERNEL_SCHEMAS[kind], ...(scope ? { scope } : {}), payload }) as EventDraft;
const terminalDraft = (o: TerminalOutcome): EventDraft =>
  ({ kind: `ledger.run.${o.kind}`, schema: KERNEL_SCHEMAS.terminal, payload: o }) as EventDraft;
const withDetail = (
  o: TerminalOutcome,
  detail: { errorClass?: string; seam?: string },
): TerminalOutcome =>
  o.kind === "failed"
    ? ({
        ...o,
        ...(o.errorClass ? {} : detail.errorClass ? { errorClass: detail.errorClass } : {}),
        ...(detail.seam ? { seam: detail.seam } : {}),
      } as TerminalOutcome)
    : o;
type LoopEnv = RunEnv & Required<Pick<RunEnv, (typeof REQUIRED_SEAMS)[number]>>;
/** A usage record's purpose tag: an attempt's own, or an aggregate's single known purpose. */
const purposeOf = (u: NonNullable<ModelEnd["usage"]>): unknown =>
  u.attribution.kind === "attempt"
    ? u.attribution.purpose
    : u.attribution.kind === "aggregate" &&
        u.attribution.purposes.kind === "known" &&
        u.attribution.purposes.values.length === 1
      ? u.attribution.purposes.values[0]
      : undefined;
const failure = (reason: string, errorClass: string): TerminalOutcome =>
  ({ kind: "failed", reason, cause: "unknown", errorClass }) as TerminalOutcome;
/** A model step's toolset within the mode's tools (A-11): `none` when nothing is left. */
const narrowed = (
  toolset: ModelStep["toolset"],
  ids: ReadonlySet<string>,
): ModelStep["toolset"] => {
  const left =
    toolset === "none" ? [] : toolset === "all" ? [...ids] : toolset.filter((t) => ids.has(t));
  return left.length ? (left as unknown as ModelStep["toolset"]) : "none";
};
/** The request with only the kept tools, and no tool choice naming one it lost. */
const onlyKept = (request: ModelRequest, names: ReadonlySet<string>): ModelRequest => {
  const { toolChoice, ...rest } = request;
  const keep =
    toolChoice !== undefined && (typeof toolChoice === "string" || names.has(toolChoice.tool));
  return {
    ...rest,
    ...(request.tools ? { tools: request.tools.filter((t) => names.has(t.surfaceName)) } : {}),
    ...(keep ? { toolChoice } : {}),
  } as ModelRequest;
};

/**
 * A stop of the drive: a terminal outcome with the drafts recorded before it, a driver stop, a
 * durable approval wait, or a cancellation to drain. It is thrown to unwind the drive, so it is an
 * error of the one family (REQ-PLAT-411; ADR-229), and the drive's own `catch` takes every one: no
 * `Stop` leaves the kernel.
 */
class Stop extends HeniochosError {
  constructor(
    readonly exit:
      | {
          readonly outcome: TerminalOutcome;
          readonly before: readonly EventDraft[];
          readonly refusal?: Refusal;
        }
      | {
          readonly suspended: DriverStop | "recording-degraded";
          readonly error?: AppendError;
          readonly record?: readonly EventDraft[];
        }
      | { readonly awaiting: string }
      | { readonly cancel: true }
      /** A terminal the completion section already committed with its group (T87a). */
      | { readonly recorded: TerminalOutcome },
  ) {
    super("kernel/stop", "the run's drive stopped");
  }
}
const CANCEL = new Stop({ cancel: true });
/** An attempt's terminal as the kernel's own stop leaves it: the client's `aborted`, or the kernel-made error of class `aborted`. */
const aborts = (end: ModelEnd): boolean =>
  end.type === "aborted" || (end.type === "error" && end.error.class === "aborted");
const unpriced = (o: TerminalOutcome): boolean =>
  o.kind === "failed" && (o as { readonly reason?: string }).reason === "budget_unpriced";
/** The exit's refusal when an `any` run's first call on the command path meets no enforced placement (K1:375, row 25; ADR-288). */
const UNENFORCED = refusal(
  "enforcement_unavailable",
  "an `any` strategy's command path needs the run's placement admitted with enforcement and its ExecHandle bound, so its first exec call is refused",
  ["admission"],
);
/** The exit's refusal when the late admission throws or answers untyped (ADR-320): it never admits. */
const LATE_FAULT = refusal(
  "enforcement_unavailable",
  "the late admission failed, so the inputs the run admits after its header cannot be established",
  ["admission", "late"],
);
/** The late admission's two causes as the handling table's admission facts (ADR-320). */
const LATE_ANSWERED: ReadonlyMap<string, FactClass> = new Map([
  ["unsupported_requirement", "admission.unsupported_requirement"],
  ["budget_insufficient", "admission.budget_insufficient"],
]);

/** `verify`'s two verdict kinds, which the kernel commits as the gate gives them and never builds (T87a). */
const REQUIREMENT_VERDICT = "verify.requirement.verdict";
const TASK_VERDICT = "verify.task.verdict";
/** The T5 outcome a committed requirement verdict's record rebuilds to, the gate's feedback for it; none when the step did not run. */
const outcomeOf = (body: unknown): OutcomeRecord | undefined => {
  const r = (body as VerifyRequirementVerdictBody | undefined)?.record;
  if (!r) {
    return undefined;
  }
  if (r.outcome === "scored") {
    const { target, scale, value: raw, evidence } = r;
    return { kind: "scored", target, scale, raw, evidence } as OutcomeRecord;
  }
  const reason = { ...r.error, ...(r.details ? { detailsRef: r.details } : {}) };
  return { kind: r.outcome, target: r.target, cause: r.cause, reason } as OutcomeRecord;
};
const DECISION_KINDS: readonly string[] = ["allow", "retry", "escalate", "block", "exhausted"];
/** Whether the gate answered a typed decision; a required gate allows only with its required verification passed. */
function decisionOf(d: unknown, required: boolean): CompletionDecision | undefined {
  const x = d as CompletionDecision | undefined;
  if (!x || !DECISION_KINDS.includes(x.kind) || !Array.isArray(x.drafts)) {
    return undefined;
  }
  const typed =
    x.kind === "allow"
      ? typeof x.token === "object" &&
        x.token !== null &&
        (!required || (x.verification?.required === true && x.verification.status === "passed"))
      : x.kind === "block"
        ? x.reason === "verification_failed" || x.reason === "verification_unavailable"
        : x.kind !== "exhausted" || x.outcome?.kind === "budget_exhausted";
  return typed ? x : undefined;
}
/** One admitted input, as its committed record holds it. */
interface Received {
  readonly operationId: string;
  readonly principal: string;
  readonly whenBusy: "steer" | "follow_up";
  readonly input: ContentRef;
  readonly request: RequestCommitment;
  readonly at: RecordRef;
}
/** A run's live control: its cancellation, its writer once the header commits, its children, and whether it still drives. */
interface Control {
  readonly cancel: AbortController;
  cancelled?: {
    readonly by: "principal" | "parent" | "operator";
    readonly reason: string;
    readonly ref: Promise<ContentRef>;
  };
  readonly opened: Promise<RunWriter | undefined>;
  open(w: RunWriter | undefined): void;
  stopped: boolean;
  ended: boolean;
  /** A driver stop the host or the lease asked for, drained like a cancellation but never ending the run (K1 §6.2). */
  halt?: DriverStop;
  /** A resumed run's lease, renewed at each directive boundary and released when the drive stops. */
  lease?: RunLease;
  /** The open turn and its own stop, which the turn interrupt aborts (ADR-330): set once its opening commits, cleared once its close does. */
  turn?: { readonly n: number; readonly stop: AbortController } | undefined;
  readonly children: RunHandle[];
  /** Serializes the run's appends, the loop's and principal input's, so each lands whole and in order. */
  serial<T>(f: () => Promise<T>): Promise<T>;
}
/** A resumed run as the loop takes it: the state its ledger folds to, its guard, the stop to record, and whether recovery's policy ends it. */
interface Resuming {
  readonly state: KernelState;
  readonly guard: ExecutionGuard;
  readonly stop?: DriverStop;
  readonly end: boolean;
}
function control(): Control {
  let open: (w: RunWriter | undefined) => void = () => undefined;
  const opened = new Promise<RunWriter | undefined>((r) => (open = r));
  let chain: Promise<unknown> = Promise.resolve();
  return {
    cancel: new AbortController(),
    opened,
    open: (w) => open(w),
    stopped: false,
    ended: false,
    children: [],
    serial<T>(f: () => Promise<T>) {
      const p = chain.then(f);
      chain = p.catch(() => undefined);
      return p;
    },
  };
}
const encode = (text: string) => new TextEncoder().encode(text);
const canon = (v: unknown): string | undefined => {
  const c = canonicalize(v as JsonValue);
  return c.ok ? c.value : undefined;
};
/** A `principal-input@1` record, closed: text or captured content parts, nothing else (no input carries an envelope, strategy, tool set or authority). */
const isInput = (v: unknown): v is PrincipalInput =>
  typeof v === "object" &&
  v !== null &&
  Object.keys(v).length === 1 &&
  Array.isArray((v as { parts?: unknown }).parts) &&
  (v as PrincipalInput).parts.length > 0 &&
  (v as PrincipalInput).parts.every(
    (p) =>
      typeof p === "object" &&
      p !== null &&
      Object.keys(p).length === 2 &&
      (p.kind === "text"
        ? typeof p.text === "string" && p.text.length > 0
        : p.kind === "content" && typeof p.ref === "object" && p.ref !== null),
  );
const ended = (outcome: TerminalOutcome, before: readonly EventDraft[] = [], why?: Refusal) =>
  new Stop({ outcome, before, ...(why ? { refusal: why } : {}) });
/** The outcome a handling row gives a fact, or the stop it implies, with the refusal its exit carries. */
const ending = (
  h: Handling,
  detail: { errorClass?: string; seam?: string } = {},
  before: readonly EventDraft[] = [],
  why?: Refusal,
) =>
  "end" in h
    ? ended(withDetail(h.end, detail), before, why)
    : ended(failure("internal", "unhandled_transition"), before);

export function createKernel(config: KernelDefinition, deps: KernelDeps): Kernel {
  const def = validateConfig<KernelDefinition>(PART, CONFIG, config);
  requireSeams(PART, deps, ["ledger", "strategy", "guard", "project", "calls"]);
  const { clock, ids, random } = ambient(deps);
  const seams: HostSeams = { ...defaultSeams(def.envelope.retry), ...deps.seams };
  // A host hook's retry decision is recorded beside the default policy's own (REQ-POS-402).
  const ownRetry = deps.seams?.decideRetry ? policyRetry(def.envelope.retry) : undefined;
  const timer = deps.timer ?? hostTimer;
  const graceMs = def.stopGraceMs ?? STOP_GRACE_MS;
  const strategy = deps.strategy;
  const requiresExec = strategy.requires?.tools === "exec";
  // K1's `any` (ADR-288): the run's command handle only under a placement admitted with enforcement.
  const requiresAny = strategy.requires?.tools === "any";
  /** Whether a permit carries the run's `ExecHandle`: an `exec` strategy's always (ADR-221), an `any` strategy's only when enforced and bound (ADR-288). */
  const execOffered = (enforced: boolean, env: RunEnv) =>
    requiresExec || (requiresAny && enforced && env.exec != null);
  // The driver stops this kernel saw but could not record, by run: its next resume records them (REQ-POS-706).
  const unrecorded = new Map<string, DriverStop>();
  /** At resume and replay the strategy restarts from its recorded knobs (budget and task are observed afresh), then folds every fact after the header. */
  const restart = () =>
    strategy.init({ tools: [], knobs: def.strategy.knobs, budget: {} } as Parameters<
      typeof strategy.init
    >[0]);
  const bound = strategyBody(def.strategy, strategy, def.mode);
  /** The code resuming (REQ-RUN-404): the plan digest and the strategy binding the header records. */
  const code: CodeIdentity = {
    planDigest: def.plan.planDigest,
    ...(bound
      ? { strategy: { id: bound.id, version: bound.version, knobsHash: bound.knobsHash } }
      : {}),
  } as CodeIdentity;
  type Refused = { readonly outcome: Handling; readonly refusal: Refusal };
  const refusing = (fact: FactClass, r: Refusal): Refused => ({
    outcome: handle(fact),
    refusal: r,
  });
  /** Authority's K1 reasons (S3 §3.7) as the handling table's admission facts. */
  const ANSWERED = new Map<string, FactClass>([
    ["denied", "authority.denied_at_admission"],
    ["enforcement_unavailable", "sandbox.probe_none"],
    ["definition_invalid", "admission.definition_invalid"],
    ["unsupported_requirement", "admission.unsupported_requirement"],
  ]);

  /**
   * The admission seam's step (D-T49-4; REQ-KRN-126): one call and one probe; its refusal, an `exec` run's
   * probe reporting none, or grants past their bounds. `enforced` is the probe judgement an `any` run's
   * handle needs (ADR-288): admitted with at least one report and none at `none`, by the `exec` rule.
   */
  async function admission(
    run: RunRef,
    spec: RunSpec,
    sink: EventSink,
  ): Promise<{
    readonly refused?: Refused;
    readonly grantsBound?: RunHeader["grantsBound"];
    readonly offered?: boolean;
    readonly enforced?: boolean;
  }> {
    if (!deps.admission) {
      return requiresExec
        ? { refused: refusing("sandbox.probe_none", probeIssue(undefined) as Refusal) }
        : {};
    }
    let a: AdmissionAnswer | undefined;
    try {
      a = await deps.admission.admit({ run, spec, ...(def.mode ? { mode: def.mode } : {}), sink });
    } catch {
      a = undefined;
    }
    if (a?.kind === "refused") {
      return {
        refused: refusing(ANSWERED.get(a.cause) ?? "admission.definition_invalid", a.refusal),
      };
    }
    if (a?.kind !== "admitted") {
      return {
        refused: refusing(
          "sandbox.probe_none",
          refusal(
            "enforcement_unavailable",
            "the admission seam failed, so enforcement cannot be established",
            ["admission"],
          ),
        ),
      };
    }
    const none = requiresExec ? probeIssue(a.probes) : undefined;
    const over = a.grantsBound ? grantsBoundIssue(a.grantsBound.payload) : undefined;
    const offered = a.grantsBound !== undefined;
    if (none || over) {
      return {
        offered,
        refused: none
          ? refusing("sandbox.probe_none", none)
          : refusing("admission.definition_invalid", over as Refusal),
      };
    }
    const enforced = probeIssue(a.probes) === undefined;
    return a.grantsBound
      ? { offered, enforced, grantsBound: a.grantsBound as RunHeader["grantsBound"] }
      : { enforced };
  }
  /** The committed `authority.grants.bound`, read back from the run's header group. */
  async function boundRecord(run: RunRef): Promise<Result<RecordRef, Refusal>> {
    try {
      for await (const e of deps.ledger.reader.events(run, { kinds: ["authority.grants.bound"] })) {
        return ok({ stream: { kind: "run", ref: run }, seq: e.seq, hash: e.hash } as RecordRef);
      }
    } catch {
      // Unreadable: reported as not committed below.
    }
    return err(
      refusal("ledger_unavailable", "the committed authority.grants.bound could not be read back", [
        "header",
      ]),
    );
  }

  /** The run's admitted inputs and those not yet applied, from its committed records alone (REQ-POS-400): a steer leaves at its `ledger.input.steered`, a follow-up when a turn opens for input. */
  async function readInputs(
    run: RunRef,
  ): Promise<{ readonly received: readonly Received[]; readonly pending: readonly Received[] }> {
    const received: Received[] = [];
    let pending: Received[] = [];
    for await (const e of deps.ledger.reader.events(run, {
      kinds: ["ledger.input.received", "ledger.input.steered", "ledger.turn.opened"],
    })) {
      const p = e.payload as Record<string, unknown>;
      if (e.kind === "ledger.input.received") {
        const r = {
          ...(p as unknown as Received),
          at: { stream: { kind: "run", ref: run }, seq: e.seq, hash: e.hash } as RecordRef,
        };
        received.push(r);
        pending.push(r);
      } else if (e.kind === "ledger.input.steered") {
        pending = pending.filter((x) => x.operationId !== p.operationId);
      } else if (p.trigger === "input") {
        pending = pending.filter((x) => x.whenBusy === "steer");
      }
    }
    return { received, pending };
  }

  async function drive(
    run: RunRef,
    spec: RunSpec,
    env: RunEnv,
    ctl: Control,
    forkOf?: RunHeader["forkOf"],
  ): Promise<KernelExit> {
    const missing = REQUIRED_SEAMS.find((n) => env[n] == null);
    const body = strategyBody(def.strategy, strategy, def.mode);
    const invalid = envelopeIssue(def.envelope);
    const unmet = unmetRequirement(strategy.requires, {
      tools: deps.tools !== undefined && deps.decisions !== undefined,
      exec: env.exec != null,
      validators: deps.completion !== undefined,
    });
    const unpriced = () =>
      def.envelope.budget.cost_usd !== "not-enforced" &&
      def.unpricedOverride === undefined &&
      deps.tariff?.(def.model) === undefined;
    const closure = () => {
      try {
        return admitClosure(def.closure, deps.ledger.describe().capabilities, KERNEL_SCHEMAS);
      } catch {
        return undefined;
      }
    };
    // The run's part sink (D-T61-4): the sandbox's own kinds, on the run's stream after its header and before its terminal.
    // The sink reads it before the header group commits, so it starts `undefined` and is set once.
    let writer: RunWriter | undefined = undefined;
    const sink: EventSink = {
      async append(group, options) {
        const w = writer;
        if (!w || ctl.ended) {
          throw new RefusedError(
            PART,
            ctl.ended
              ? refusal("after_terminal", "a terminal run takes no later fact", ["sink"])
              : refusal("header_order", "a part's record follows the run's header group", ["sink"]),
          );
        }
        const foreign = group.findIndex(
          (d) => kindTable.find((k) => k.kind === d?.kind)?.owner !== "sandbox",
        );
        if (group.length === 0 || foreign >= 0) {
          throw new RefusedError(
            PART,
            refusal("owner_mismatch", "the run's part sink takes the sandbox's own kinds only", [
              "group",
              Math.max(0, foreign),
            ]),
          );
        }
        // Re-checked in turn: a sink append queued behind the terminal's group lands nowhere (T87a).
        return ctl.serial(async () => {
          if (ctl.ended) {
            throw new RefusedError(
              PART,
              refusal("after_terminal", "a terminal run takes no later fact", ["sink"]),
            );
          }
          return w.append(group, options);
        });
      },
    };
    // In order, each checked only when the ones before it pass: the closure is evaluated once, last.
    const firstRefusal = (): Refused | undefined => {
      if (missing) {
        return refusing(
          "admission.unsupported_requirement",
          refusal("seam_missing", `the run env has no ${missing}`, ["env", missing]),
        );
      }
      if (body === null) {
        return refusing(
          "admission.definition_invalid",
          refusal(
            "definition_invalid",
            "the strategy binding is not the bound strategy's, or a knob is not a bounded scalar",
            ["strategy"],
          ),
        );
      }
      if (invalid) {
        return refusing("admission.definition_invalid", invalid);
      }
      if (unmet) {
        return refusing(
          "admission.unsupported_requirement",
          refusal(
            "unsupported_requirement",
            `the bound parts cannot meet the strategy's ${unmet} requirement, and no other strategy is tried`,
            ["strategy", "requires", unmet],
          ),
        );
      }
      if (def.envelope.validation.finalOutput !== undefined && !deps.output) {
        return refusing(
          "admission.unsupported_requirement",
          refusal(
            "unsupported_requirement",
            "a declared final output needs the output check bound",
            ["envelope", "validation", "finalOutput"],
          ),
        );
      }
      if (unpriced()) {
        return refusing(
          "admission.budget_unpriced",
          refusal(
            "tariff_bound_missing",
            "a cost ceiling over a model with no tariff, and no operator override recorded",
            ["model"],
          ),
        );
      }
      return undefined;
    };
    let refusedBy = firstRefusal();
    let grantsBound: RunHeader["grantsBound"];
    let offered = false;
    let enforced = false;
    if (!refusedBy) {
      const a = await admission(run, spec, sink);
      ({ refused: refusedBy, grantsBound, offered = false, enforced = false } = a);
    }
    if (!refusedBy) {
      const fit = closure();
      if (!fit) {
        return { kind: "suspended", stop: "ledger_unavailable" };
      }
      if (fit.kind === "refused") {
        refusedBy = refusing(
          "admission.budget_insufficient",
          refusal(fit.code, fit.reason, fit.path ?? ["closure"]),
        );
      }
    }
    const outcome =
      refusedBy && "end" in refusedBy.outcome
        ? (refusedBy.outcome.end as Extract<TerminalOutcome, { kind: "refused" }>)
        : undefined;
    const header: RunHeader = {
      run: run.run as NonNullable<RunHeader["run"]>,
      conversation: spec.conversation.conversation,
      principal: spec.principal,
      participantClass: "native",
      plan: def.plan,
      ...(forkOf ? { forkOf } : {}),
      ...(invalid ? {} : { effectiveEnvelope: effectiveEnvelope(def.envelope) }),
      ...(grantsBound && !outcome ? { grantsBound } : {}),
      ...(body
        ? { strategy: { schema: KERNEL_SCHEMAS["kernel.strategy.bound"], payload: body } }
        : {}),
      start: outcome ? { refused: outcome } : "started",
    };
    // Authority's header seam settles once, with the committed record or why there is none.
    const settle = (o: Result<RecordRef, Refusal>) => {
      try {
        if (offered) {
          deps.admission?.recorded?.(run, o);
        }
      } catch {
        // The seam's own fault; the run's record stands.
      }
    };
    let opened: Awaited<ReturnType<KernelDeps["ledger"]["createRun"]>>;
    try {
      // The task is captured content, sealed into the run's erasure scope in the header's own commit (T33; ADR-142).
      const task = spec.task ? canonicalize(spec.task as JsonValue) : undefined;
      opened = await deps.ledger.createRun(
        header,
        KERNEL_PRODUCERS,
        undefined,
        task?.ok
          ? { task: { bytes: new TextEncoder().encode(task.value), mediaType: "application/json" } }
          : undefined,
      );
    } catch {
      settle(err(refusal("ledger_unavailable", "the header group was not committed", ["header"])));
      return { kind: "suspended", stop: "ledger_unavailable" };
    }
    if (!opened.ok) {
      settle(err(refusal("ledger_unavailable", "the header group was not committed", ["header"])));
      return {
        kind: "suspended",
        stop: opened.error.code === "superseded" ? "superseded" : "recording-degraded",
        error: opened.error,
      };
    }
    if (outcome && refusedBy) {
      ctl.ended = true;
      settle(err(refusedBy.refusal));
      return { kind: "ended", outcome, refusal: refusedBy.refusal };
    }
    if (grantsBound) {
      settle(await boundRecord(run));
    }
    writer = opened.value;
    ctl.open(opened.value);
    const exit = await loop(
      run,
      spec,
      env as LoopEnv,
      opened.value,
      ctl,
      execOffered(enforced, env),
    );
    ctl.ended = exit.kind === "ended";
    return exit;
  }

  /** The run's guard over its writer and meter, under the envelope it was admitted with. */
  const guardOf = (run: RunRef, w: RunWriter, env: LoopEnv) =>
    deps.guard(run, {
      sink: w,
      meter: env.budget,
      policy: def.envelope,
      ...(def.unpricedOverride ? { unpricedOverride: def.unpricedOverride } : {}),
    });
  /** The run's loop; `withExec` is whether its permits carry the run's `ExecHandle`, judged once before it (ADR-288). */
  async function loop(
    run: RunRef,
    spec: RunSpec,
    env: LoopEnv,
    w: RunWriter,
    ctl: Control,
    withExec: boolean,
    resumed?: Resuming,
  ): Promise<KernelExit> {
    let guard: ExecutionGuard;
    let judge: ExecutionGuard | undefined;
    try {
      guard = resumed?.guard ?? guardOf(run, w, env);
      judge = deps.judge?.(run);
    } catch {
      return close(
        w,
        ctl,
        ending(handle("guard.meter_unavailable"), { errorClass: "guard_unbuilt" }),
        false,
      );
    }
    // The run's state is the fold of its committed facts (G-11): the live loop folds each commit, a resume starts from its refold.
    const projection = kernelState(strategy);
    let ks: KernelState = resumed?.state ?? { ...initialState(undefined), started: true };
    let cursor: EventSeq | undefined = resumed
      ? (resumed.state.head?.seq as EventSeq | undefined)
      : w.head.kind === "committed"
        ? w.head.seq
        : undefined;
    const drivenAt = clock.now();
    let turn = 0;
    let open = false;
    // The late admission is due once, on a fresh run's first turn (ADR-320); a resume never calls it.
    let lateDue = !resumed && deps.admission?.late !== undefined;
    let step = 0;
    let call = 0;
    let maxTokensHit = false;
    let last: Observation["last"];
    let outcomes: CallOutcome[] = [];
    let proposed: readonly ToolCall[] = [];
    // A resume's restored calls (ADR-340): the ordinals the record already answers, which no dispatch runs again;
    // whether a closed turn still owes the rest the batch's answer; and that batch's own refusal while it runs.
    let answered: ReadonlySet<number> = new Set();
    let owed = false;
    let refusing = false;
    // The verdicts committed since the strategy's last decision, rebuilt from their committed facts alone (T87a).
    let validations: OutcomeRecord[] = [];
    const history: StepRecord[] = [];
    const applied: AppliedInput[] = [];
    // The follow-ups a turn opened for input delivers at its first boundary.
    let opening: Received[] = [];
    const T = def.envelope.timeouts;
    // A read-only or plan run's tool set, by effect class (A-11); none filtered otherwise.
    const kept = def.mode ? modeTools(deps.registry) : undefined;
    // The materialise hook, called once before the placement's first command (D-T48-3); a fault holds every command.
    let materialized: Promise<Refusal | null> | undefined;
    const ready = () =>
      (materialized ??=
        env.exec && deps.materialize
          ? deps.materialize(env.exec.placement).then(
              (r) => r ?? null,
              () =>
                refusal(
                  "recovery_required",
                  "the placement's workspace materialisation is in doubt",
                  ["materialize"],
                ),
            )
          : Promise.resolve(null));
    // The run's spawner, tracked so a cancellation reaches every child it started (REQ-KRN-122).
    const spawner: Spawner | undefined = env.spawn && {
      async spawn(q, o, options) {
        const h = await (env.spawn as Spawner).spawn(q, o, options);
        if (typeof (h as RunHandle).cancel === "function") {
          ctl.children.push(h as RunHandle);
        }
        return h;
      },
      attach: (c, options) => (env.spawn as Spawner).attach(c, options),
    };

    /** Folds the facts committed since the cursor into the run's state; a fact that breaks the sequence is a replay divergence. */
    const catchUp = async (): Promise<void> => {
      const facts = [];
      try {
        for await (const e of deps.ledger.reader.events(
          run,
          cursor === undefined ? {} : { after: cursor },
        )) {
          facts.push(e);
        }
      } catch {
        throw new Stop({ suspended: "ledger_unavailable" });
      }
      for (const e of facts) {
        cursor = e.seq;
        try {
          ks = projectEvent(projection, e, () => ks)?.row ?? ks;
        } catch {
          throw ending(handle("strategy.threw"), { errorClass: "reduce_threw" });
        }
        const v = e.kind === REQUIREMENT_VERDICT ? outcomeOf(e.payload) : undefined;
        if (v) {
          validations.push(v);
        }
      }
      if (ks.diverged) {
        throw ending(handle("ledger.replay_diverged"), { errorClass: "sequence_mismatch" });
      }
    };
    // A failed append is the typed driver stop `recording-degraded`, surfaced at once (REQ-POS-706); a lost fence is `superseded`.
    const commit = async (group: readonly EventDraft[]): Promise<void> => {
      try {
        await ctl.serial(() => w.append(group));
      } catch (e) {
        const error = (e as { error?: AppendError }).error;
        throw new Stop({
          suspended: error?.code === "superseded" ? "superseded" : "recording-degraded",
          ...(error ? { error } : {}),
        });
      }
      await catchUp();
    };
    const guarded = async (
      g: ExecutionGuard,
      f: (g: ExecutionGuard) => Promise<Admission>,
      before: readonly EventDraft[] = [],
    ): Promise<void> => {
      let a: Admission;
      try {
        a = await f(g);
      } catch {
        throw ending(handle("guard.meter_unavailable"), {}, before);
      }
      if (a.verdict === "stop") {
        throw ended(a.outcome, before);
      }
      if (a.verdict !== "admit") {
        throw ending(handle(`guard.${a.verdict}`), {}, before);
      }
    };
    const seam = async <T>(
      r: Promise<SeamResult<T>>,
      before: readonly EventDraft[] = [],
    ): Promise<T> => {
      const v = await r;
      if (v.ok) {
        return v.value;
      }
      const faulted = draft(
        "kernel.seam.faulted",
        { seam: v.seam, fault: v.fault, errorClass: v.errorClass },
        { turn },
      );
      throw ending(handle("seam.fault"), { seam: v.seam, errorClass: v.errorClass }, [
        ...before,
        faulted,
      ]);
    };
    const remaining = async () => {
      try {
        return (await guard.view()).remaining;
      } catch {
        throw ending(handle("guard.meter_unavailable"));
      }
    };
    const pendingInputs = async () => {
      try {
        return (await readInputs(run)).pending;
      } catch {
        throw new Stop({ suspended: "ledger_unavailable" });
      }
    };
    /** One outcome through the observer seam and the guard, with the call's measured sandbox time (D-T43-9). */
    const observe = async (outcome: CallOutcome, g: ExecutionGuard, sandboxMs = 0) => {
      await seam(callSeam(seams, "afterOutcome", outcome));
      await guarded(g, (x) => x.onToolOutcome(outcome, sandboxMs > 0 ? { sandboxMs } : undefined));
    };
    const turnOutcome = (kind: TurnOutcome["kind"]): TurnOutcome => ({ kind, maxTokensHit });
    const closeTurn = (kind: TurnOutcome["kind"], d?: Directive): EventDraft => {
      const reason =
        d?.kind === "finish"
          ? d.reason
          : d?.kind === "give_up"
            ? d.reason.code.slice(0, 256).replace(/\s/gu, "_")
            : undefined;
      return draft(
        "ledger.turn.closed",
        {
          turn,
          outcome: turnOutcome(kind),
          ...(d &&
          (d.kind === "finish" ||
            d.kind === "give_up" ||
            d.kind === "yield_turn" ||
            d.kind === "await_input")
            ? { directive: { kind: d.kind, ...(reason ? { reason } : {}) } }
            : {}),
        },
        { turn },
      );
    };
    const openTurn = async (trigger: "task" | "input" | "continue") => {
      await guarded(guard, (x) => x.admit({ kind: "turn" }));
      turn += 1;
      maxTokensHit = false;
      await commit([draft("ledger.turn.opened", { turn, trigger }, { turn })]);
      held(true);
    };
    const interrupted = (target: "stream" | "tool" | "child", stop: "hard" | "cooperative") =>
      draft("kernel.interrupt.applied", { target, stop }, turn > 0 ? { turn } : undefined);
    /** Whether a turn is open, as its committed opening and close say; an open one takes its own stop (ADR-330). */
    const held = (now: boolean) => {
      open = now;
      ctl.turn = now ? { n: turn, stop: new AbortController() } : undefined;
    };
    /** Whether the open turn was interrupted (ADR-330). */
    const isCut = () => ctl.turn?.stop.signal.aborted === true;
    /** The run's cancellation joined with the open turn's own stop, at the stops an interrupt reaches (ADR-330). */
    const cutBy = (): AbortSignal =>
      ctl.turn ? AbortSignal.any([ctl.cancel.signal, ctl.turn.stop.signal]) : ctl.cancel.signal;
    /**
     * The directive boundary (K1 §3.3 B.1): a cancellation stops the loop here; each pending steer is recorded
     * as `ledger.input.steered` and applied before the next model request, with the follow-ups that opened
     * this turn. Every input is read from the run's record, never from memory (REQ-POS-400).
     */
    async function boundary(): Promise<Observation["inputs"]> {
      if (ctl.cancel.signal.aborted) {
        throw CANCEL;
      }
      // A resumed run's lease is renewed here; a lost one is a driver stop, never a terminal (REQ-KRN-131).
      const held = await ctl.lease
        ?.renew()
        .catch(() => ({ kind: "lost", why: "unavailable" }) as const);
      if (held?.kind === "lost") {
        throw new Stop({
          suspended: held.why === "superseded" ? "superseded" : "ledger_unavailable",
        });
      }
      if (!deps.inputs) {
        return [];
      }
      const steers = (await pendingInputs()).filter((x) => x.whenBusy === "steer");
      if (steers.length) {
        await commit(
          steers.map((x) =>
            draft(
              "ledger.input.steered",
              { operationId: x.operationId, turn, step: step + 1 },
              { turn },
            ),
          ),
        );
      }
      const delivered = [...opening, ...steers];
      opening = [];
      applied.push(
        ...delivered.map((x) => ({ turn, step: step + 1, whenBusy: x.whenBusy, input: x.input })),
      );
      return delivered.map(
        (x) => ({ parts: [{ kind: "content", ref: x.input }] }) as PrincipalInput,
      );
    }

    /** The run's committed lineage, read through the ledger's reader; an unreadable store is a driver stop. */
    const lineageOf = async (): Promise<EventEnvelope[]> => {
      const out: EventEnvelope[] = [];
      try {
        for await (const e of deps.ledger.reader.events(run, {})) {
          out.push(e);
        }
      } catch {
        throw new Stop({ suspended: "ledger_unavailable" });
      }
      return out;
    };
    /**
     * One model attempt (K1 §3.6, §5.8; ADR-309): the request dispatched through the run's model seam
     * under the envelope's deadlines from `startedAt`, `model.call.requested` committed from `start`
     * before the next pull, and its terminal recorded and charged to the attempt's reservation. A step's
     * attempts and the summariser's call share it.
     */
    async function attempted(
      g: ExecutionGuard,
      request: ModelRequest,
      attemptOf: string,
      startedAt: number,
    ): Promise<Attempted> {
      // Committed before the next pull, which is what dispatches the request (ADR-167; D-T44-8).
      const requested = async (start: Extract<ModelEvent, { type: "start" }>) => {
        const rec = await deps.calls.requested(request, start, deps.credentials?.kind);
        if (!rec.ok) {
          throw ending(handle("model.record_refused"));
        }
        await commit([rec.value]);
      };
      const events: ModelEvent[] = [];
      let sent = false;
      let dispatchedAt = 0;
      // Which deadline fired, or the cancellation or the turn interrupt; the stream is then aborted through its signal and drained within the grace (K1 §5.8).
      let fired: Attempted["fired"];
      let cut = false;
      let drainBy = 0;
      const stop = new AbortController();
      const cancel = cutBy();
      try {
        const stream = env.model.stream(
          request,
          {
            capture: { requestBody: deps.capture?.requestBody ?? "digest", raw: false },
            ...(deps.credentials ? { credentials: deps.credentials } : {}),
          },
          { signal: AbortSignal.any([stop.signal, cancel]) },
        );
        const it = stream[Symbol.asyncIterator]();
        // A pull that lost its race to a deadline or the cancellation stays the one the drain waits on.
        let pull: Promise<IteratorResult<ModelEvent>> | undefined;
        for (;;) {
          const now = clock.now();
          let which: NonNullable<typeof fired> = "step";
          let ms = fired ? drainBy - now : T.stepMs - (now - startedAt);
          if (!fired && sent && T.modelCallMs - (now - dispatchedAt) < ms) {
            [which, ms] = ["call", T.modelCallMs - (now - dispatchedAt)];
          }
          if (
            !fired &&
            sent &&
            events.length === 1 &&
            T.modelFirstChunkMs - (now - dispatchedAt) < ms
          ) {
            [which, ms] = ["chunk", T.modelFirstChunkMs - (now - dispatchedAt)];
          }
          pull ??= it.next();
          const r = await bounded(timer, pull, ms, fired ? undefined : cancel);
          if (r.kind !== "done" && fired) {
            cut = true;
            void Promise.resolve(it.return?.()).catch(() => undefined);
            break;
          }
          if (r.kind !== "done") {
            const by = ctl.cancel.signal.aborted ? "cancelled" : "interrupted";
            fired = r.kind === "cancelled" ? by : which;
            drainBy = clock.now() + graceMs;
            stop.abort();
            continue;
          }
          pull = undefined;
          if (r.value.done) {
            break;
          }
          const e = r.value.value;
          if (e.type === "start" && !sent && !fired) {
            await requested(e);
            sent = true;
            dispatchedAt = clock.now();
          }
          events.push(e);
        }
      } catch (e) {
        if (e instanceof Stop) {
          throw e;
        }
        events.push({ type: "error", error: { class: "unknown", retryable: false } });
      }
      // A cancellation that lands in an interrupt's drain wins (ADR-330).
      if (fired === "interrupted" && ctl.cancel.signal.aborted) {
        fired = "cancelled";
      }
      let end = events.at(-1) as ModelEnd | undefined;
      const timedOut = fired !== undefined && fired !== "cancelled" && fired !== "interrupted";
      // A stopped stream that ended without its terminal is closed by the kernel; an abort the kernel's deadline caused is a timeout (K1 §5.8).
      if (fired && (!end || !["finish", "error", "aborted"].includes(end.type))) {
        events.push(
          (end = {
            type: "error",
            error: timedOut
              ? { class: "timeout", retryable: true }
              : { class: "aborted", retryable: false },
          }),
        );
      } else if (timedOut && end?.type === "aborted") {
        events[events.length - 1] = end = { ...end, by: "timeout" };
      }
      // A stream cut before its terminal recovers by the declared `retry_step` (REQ-KRN-118; ADR-072, ADR-165; the guard
      // refuses `continue_from_partial` at C0): its attempt ends as a transport failure the retry policy decides on,
      // charged like any attempt, and nothing it streamed is dispatched.
      if (!end || !["finish", "error", "aborted"].includes(end.type)) {
        events.push((end = { type: "error", error: { class: "transport", retryable: true } }));
      }
      // Every usage record carries a closed purpose tag (REQ-KRN-133); an untagged one is a fact no row maps.
      if (end.usage && !checkPurpose(purposeOf(end.usage)).ok) {
        throw ending(handle("model.usage_untagged"));
      }
      const rec = await deps.calls.ended(request, end);
      if (!rec.ok) {
        throw ending(handle("model.record_refused"));
      }
      await commit([rec.value]);
      // A cancel's or a host stop's cut keeps the stop's own end over the aborted call's `budget_unpriced`
      // verdict, the call still charged at its bound (D-T94h-1; ADR-330). A lost lease's stop, the
      // interrupt's cut and every other verdict stand; an interrupt's stop rides in the terminal's group.
      const yields =
        fired === "cancelled" &&
        aborts(end) &&
        (ctl.cancelled !== undefined || ctl.halt === "evicted" || ctl.halt === "host_shutdown");
      await guarded(
        g,
        async (x) => {
          const a = await x.afterResponse(attemptOf, end.usage);
          return yields && a.verdict === "stop" && unpriced(a.outcome) ? { verdict: "admit" } : a;
        },
        fired === "interrupted" && aborts(end)
          ? [interrupted("stream", cut ? "hard" : "cooperative")]
          : [],
      );
      return { events, end, fired, cut, sent };
    }
    /**
     * The summariser's call (ADR-254 decision 11; ADR-309): reserved through the run's guard under purpose
     * `compaction`, so charged to model calls, tokens and cost and never to a step; recorded by the call
     * recorder; outside the transcript. A refused reservation, or an attempt that ends without a
     * completion, answers `refused`, and the compaction evicts. An interrupted turn makes none, and the
     * interrupt's cut answers `refused` with its stop recorded, a `finish` in its drain completing (ADR-330).
     */
    const summaryCall = async (request: ModelRequest): Promise<"completed" | "refused"> => {
      if (isCut()) {
        return "refused";
      }
      const attemptOf = attemptId(run, request.call, request.attempt);
      let admitted: Admission;
      try {
        admitted = await guard.beforeModelCall({
          ...deps.bound?.(request),
          attempt: attemptOf,
          purpose: "compaction",
          output: request.output.maxTokens,
        });
      } catch {
        throw ending(handle("guard.meter_unavailable"));
      }
      if (admitted.verdict === "stop") {
        return "refused";
      }
      if (admitted.verdict !== "admit") {
        throw ending(handle(`guard.${admitted.verdict}`));
      }
      const { end, fired, cut } = await attempted(guard, request, attemptOf, clock.now());
      if (fired === "cancelled") {
        await commit([interrupted("stream", cut ? "hard" : "cooperative")]);
        throw CANCEL;
      }
      if (fired === "interrupted" && aborts(end)) {
        await commit([interrupted("stream", cut ? "hard" : "cooperative")]);
      }
      return end.type === "finish" && (!fired || fired === "interrupted") ? "completed" : "refused";
    };
    // The context plane's driver at K1's points, over the run's own ports (ADR-309).
    const compaction =
      deps.compaction &&
      compactionDriver(deps.compaction, {
        run,
        output: def.maxOutputTokens,
        lineage: lineageOf,
        commit,
        next: () => {
          call += 1;
          return { call, model: def.model } as Pick<ModelRequest, "call" | "model">;
        },
        call: summaryCall,
        end: (outcome, before) => ended(outcome, before),
        fault: (code, before) =>
          ending(handle("seam.fault"), { seam: "compaction", errorClass: code }, before),
      });

    /**
     * One model step (K1 §3.6): admitted, opened with its directive, called with retries the retry seam decides
     * under the envelope's deadlines, closed. A resumed run re-enters its interrupted step at `resumeAt`, the
     * attempt after every one a record names, by the envelope's declared `retry_step` (REQ-KRN-118).
     */
    async function modelStep(d: ModelStep, resumeAt?: number): Promise<void> {
      // An interrupted turn opens no further step (ADR-330).
      if (resumeAt === undefined && isCut()) {
        return;
      }
      const g = d.purpose === "judge" ? judge : guard;
      if (!g) {
        throw ending(handle("strategy.invalid_directive"), { errorClass: "judge_budget_unbound" });
      }
      if (resumeAt === undefined) {
        await guarded(g, (x) => x.admit({ kind: "step" }));
        step += 1;
        call += 1;
        const directive: StepOpenedBody["directive"] = {
          kind: "model_step",
          purpose: d.purpose,
          need: d.need,
          toolset: d.toolset,
          ...(d.modelRole ? { modelRole: d.modelRole } : {}),
        };
        await commit([draft("ledger.step.opened", { turn, step, directive }, { turn, step })]);
      } else if (resumeAt > 1) {
        await commit([
          draft(
            "kernel.retry.scheduled",
            {
              call,
              attempt: resumeAt,
              delayMs: 0,
              errorClass: "aborted",
              decision: { by: "policy" },
            },
            { turn, step },
          ),
        ]);
      }
      const startedAt = clock.now();
      let timeouts = 0;
      /** Row 8 with the context plane bound (REQ-KRN-519): a model-free compaction, then the step retried, recorded. */
      const overflowed = async (
        error: "context_overflow" | "context_window_exceeded",
        attempt: number,
        closed: EventDraft,
      ) => {
        await (compaction as CompactionDriver).overflow(error, [closed]);
        const retry = { call, attempt: attempt + 1, delayMs: 0, errorClass: "context_overflow" };
        await commit([
          draft("kernel.retry.scheduled", { ...retry, decision: { by: "policy" } }, { turn, step }),
        ]);
      };
      /**
       * The interrupted turn's step (ADR-330): the stop it made, if any, with the step's close while it is
       * open. No attempt follows, and the strategy's view is the step deadline's, with no history added.
       */
      const uncut = async (stopped: readonly EventDraft[] = []) => {
        const closing = { turn, step, stop: "error", proposed: 0, truncated: false };
        const group = [
          ...stopped,
          ...(ks.openStep ? [draft("ledger.step.closed", closing, { turn, step })] : []),
        ];
        if (group.length) {
          await commit(group);
        }
        last = { stop: "error", proposed: 0, truncated: false };
        proposed = [];
        outcomes = [];
      };
      for (let attempt = resumeAt ?? 1; ; attempt += 1) {
        if (ctl.cancel.signal.aborted) {
          throw CANCEL;
        }
        if (isCut()) {
          return uncut();
        }
        const purpose = attempt > 1 ? "retry" : d.purpose;
        const base: ModelRequest = {
          call,
          attempt,
          model: def.model,
          purpose,
          output: { maxTokens: def.maxOutputTokens },
          // The projection may answer a promise, which the kernel awaits (ADR-309; REQ-POS-300).
          ...(await deps.project({
            run,
            spec,
            turn,
            step,
            directive: kept ? { ...d, toolset: narrowed(d.toolset, kept.ids) } : d,
            history: [...history],
            inputs: [...applied],
          })),
        } as ModelRequest;
        const prepared = await seam(callSeam(seams, "prepareRequest", base, { run, turn, step }));
        // The mode removes write tools from the request itself, after every seam (A-11): never prompt text.
        const request = kept
          ? onlyKept(prepared === "use" ? base : prepared.replace, kept.names)
          : prepared === "use"
            ? base
            : prepared.replace;
        // INV-K2-1 before each main request, over the chunks the composition assembled for it (ADR-309).
        if (compaction && d.purpose === "main") {
          await compaction.check(call, attempt);
        }
        // An id the guard records on `budget.usage.consumed`: unique per run, call and attempt, never a reconciled reservation's.
        const attemptOf = attemptId(run, call, attempt);
        if (isCut()) {
          return uncut();
        }
        await guarded(g, (x) =>
          x.beforeModelCall({
            ...deps.bound?.(request),
            attempt: attemptOf,
            purpose,
            output: request.output.maxTokens,
          }),
        );
        const { events, end, fired, cut, sent } = await attempted(g, request, attemptOf, startedAt);
        const timedOut = fired !== undefined && fired !== "cancelled" && fired !== "interrupted";
        // A `finish` that arrives in an interrupt's drain was not stopped: the step closes as finished (ADR-330).
        if (end.type === "finish" && (!fired || fired === "interrupted")) {
          const calls = events.filter((e): e is ToolCall => e.type === "tool_call");
          const truncated = end.stop === "max_tokens";
          const closed = draft(
            "ledger.step.closed",
            { turn, step, stop: end.stop, proposed: calls.length, truncated },
            { turn, step },
          );
          const h = handle(stopFact(end.stop));
          if ("end" in h && compaction && end.stop === "context_window_exceeded") {
            await overflowed(end.stop, attempt, closed);
            continue;
          }
          if ("end" in h) {
            throw ending(h, { errorClass: end.stop }, [closed]);
          }
          await commit([closed]);
          last = { stop: end.stop, proposed: calls.length, truncated };
          proposed = h.next === "truncate" ? [] : calls;
          answered = new Set();
          outcomes =
            h.next === "truncate"
              ? calls.map((): CallOutcome => ({
                  kind: "rejected",
                  rejection: "truncated_arguments",
                  errors: [],
                }))
              : [];
          if (h.next === "truncate") {
            maxTokensHit = true;
            // The plane records each call the kernel rejects itself, before its outcome reaches the history (ADR-309).
            for (const [i, c] of calls.entries()) {
              await rejectedBy({ proposed: c, tool: c.name, at: { run, turn, step } }, outcomes[i]);
            }
          }
          history.push({ response: events, outcomes });
          for (const o of outcomes) {
            await observe(o, g);
          }
          return;
        }
        const closed = draft(
          "ledger.step.closed",
          { turn, step, stop: "error", proposed: 0, truncated: false },
          { turn, step },
        );
        if (fired === "cancelled") {
          await commit([interrupted("stream", cut ? "hard" : "cooperative"), closed]);
          throw CANCEL;
        }
        if (fired === "interrupted") {
          return uncut(aborts(end) ? [interrupted("stream", cut ? "hard" : "cooperative")] : []);
        }
        if (fired === "step") {
          // The step's own deadline ends the step, not the run: no retry follows, and the strategy decides on it (K1 §5.8).
          await commit([closed]);
          last = { stop: "error", proposed: 0, truncated: false };
          proposed = [];
          outcomes = [];
          history.push({ response: events, outcomes });
          return;
        }
        const error = timedOut
          ? ({ class: "timeout", retryable: true } as const)
          : end.type === "error"
            ? end.error
            : ({ class: "aborted", retryable: false } as const);
        const fact = errorFact(error, def.envelope.retry);
        if (compaction && fact === "model.error.context_overflow") {
          await overflowed("context_overflow", attempt, closed);
          continue;
        }
        if (fact !== "model.error.retryable") {
          throw ending(handle(fact), { errorClass: error.class }, [closed]);
        }
        const failure = {
          class: error.class,
          ...(error.retryAfterMs !== undefined ? { retryAfterMs: error.retryAfterMs } : {}),
          dispatch: sent ? "sent" : "not-sent",
        } as const;
        const info = {
          attempt: attempt as AttemptInfo["attempt"],
          elapsedMs: clock.now() - startedAt,
          jitter: Math.min(random.next(), 0.999999),
        };
        const decision = await seam(callSeam(seams, "decideRetry", failure, info, { timeouts }), [
          closed,
        ]);
        const decided = ownRetry
          ? { by: "hook", policy: ownRetry(failure, info, { timeouts }) }
          : { by: "policy" };
        if (decision.kind === "give_up") {
          throw ending(handle("model.retry.abandoned"), { errorClass: error.class }, [
            draft(
              "kernel.retry.abandoned",
              { call, attempt, errorClass: error.class, decision: decided },
              { turn, step },
            ),
            closed,
          ]);
        }
        await commit([
          draft(
            "kernel.retry.scheduled",
            {
              call,
              attempt: attempt + 1,
              delayMs: decision.delayMs,
              errorClass: error.class,
              ...(failure.retryAfterMs !== undefined ? { retryAfterMs: failure.retryAfterMs } : {}),
              decision: decided,
            },
            { turn, step },
          ),
        ]);
        if (error.class === "timeout") {
          timeouts += 1;
        }
        if (decision.delayMs > 0) {
          await timer.sleep(decision.delayMs, cutBy());
        }
      }
    }

    /** A call the kernel rejects itself, handed with its outcome to the plane's `rejected` where bound (ADR-309). */
    const rejectedBy = async (
      c: Parameters<NonNullable<ToolPlane["rejected"]>>[0],
      outcome: CallOutcome | undefined,
    ): Promise<CallOutcome> => {
      const o = outcome as CallOutcome;
      const plane = deps.tools;
      if (plane?.rejected) {
        await planed(() => plane.rejected?.(c, o));
      }
      return o;
    };
    /** A plane call, its faults ending the run as the table's unmapped `tools.*` facts do. */
    const planed = async <T>(f: () => Promise<T> | T): Promise<T> => {
      try {
        return await f();
      } catch {
        throw ending(handle("tools.dispatch_threw"));
      }
    };
    /** A decision of the run's decision point, typed; a fault is `authority.fault`. */
    async function decided(f: () => Promise<Decision>): Promise<Decision> {
      let d: Decision;
      try {
        d = await f();
      } catch {
        throw ending(handle("authority.fault"), { errorClass: "decision_point_threw" });
      }
      const ok =
        d?.verdict === "permit"
          ? typeof d.authorization === "object" && d.authorization !== null
          : d?.verdict === "deny"
            ? typeof d.record === "object" && d.record !== null
            : d?.verdict === "ask" && typeof d.approval === "string";
      if (!ok) {
        throw ending(handle("authority.fault"), { errorClass: "decision_malformed" });
      }
      return d;
    }
    type Effectful = Extract<Proposal, { effect: unknown }>;
    /** One proposal through the run's decision point, with the injected context and the proposal's facts (D-T55-6, D-T56-5). */
    const decide = (p: Effectful) =>
      decided(async () => {
        const inputs = deps.decisions as DecisionInputs;
        const context = await inputs.context(run, p.effect);
        const command = p.command
          ? p.command.kind === "argv"
            ? p.command.argv
            : p.command.script
          : undefined;
        inputs.facts?.(p.effect, { ...p.facts, ...(command !== undefined ? { command } : {}) });
        return env.decide.decide(p.effect, context);
      });
    type Ran = { readonly outcome: CallOutcome; readonly sandboxMs: number };
    /** A call's own deadline: its registry tool's declared timeout, else the envelope's `toolCallMs` (K1 §5.8). */
    const toolMs = (tool: string) =>
      deps.registry?.tools.find(
        (t) => t.definition.id === tool || mangle(t.definition.model.name) === tool,
      )?.definition.execution.timeoutMs.default ?? T.toolCallMs;
    /** One call: proposed, decided, and run only on a permit (K1 rows 20–24, 28). An ask is returned to the batch, which waits on it. */
    async function effect(
      c: PlaneCall,
      batchAt: number,
    ): Promise<Ran | { readonly ask: Ask; readonly p: Effectful }> {
      const plane = deps.tools as ToolPlane;
      const none = (outcome: CallOutcome) => ({ outcome, sandboxMs: 0 });
      // Outside a read-only or plan run's tool set: an unknown tool, never proposed, decided or run.
      if (kept && !(c.proposed ? kept.names : kept.ids).has(c.tool)) {
        return none(
          await rejectedBy(c, { kind: "rejected", rejection: "unknown_tool", errors: [] }),
        );
      }
      // Malformed output: an unparseable call reaches the model as its typed error, never proposed (REQ-KRN-120).
      if (c.proposed && "malformed" in c.proposed.parsed) {
        return none(
          await rejectedBy(c, { kind: "rejected", rejection: "unparseable", errors: [] }),
        );
      }
      const p = await planed(() => plane.propose(c));
      if ("outcome" in p) {
        return none(p.outcome);
      }
      if (typeof p.tool !== "string" || p.effect?.effect?.run?.run !== run.run) {
        throw ending(handle("tools.proposal_invalid"));
      }
      // K1:375 (ADR-288): an `any` run offered no handle ends at its first call on the command path, never decided, never run.
      if (requiresAny && !withExec && onCommandPath(p)) {
        throw ending(handle("sandbox.probe_none"), {}, [], UNENFORCED);
      }
      const d = await decide(p);
      const h = handle(`authority.${d.verdict}`);
      // C0 admits no weaker sandbox mode, acknowledged or granted, and the kernel has no exec path outside `ExecHandle` (REQ-ARCH-1500; INJ-04f).
      if (d.verdict !== "deny" && p.effect.requirements.some((r) => r.kind === "sandbox.weaken")) {
        return none(
          await planed(() =>
            plane.refused(
              c,
              refusal(
                PRESENCE_VERIFIER_NOT_ADMITTED,
                "a command outside the sandbox, or under any weaker mode, needs an admitted presence verifier, and C0 admits none",
                ["requirements"],
              ),
            ),
          ),
        );
      }
      if (d.verdict === "deny") {
        return none({ kind: "denied", tool: p.tool, decision: d.record } as CallOutcome);
      }
      if ("next" in h && h.next === "await_decision" && d.verdict === "ask") {
        return { ask: d, p };
      }
      if (d.verdict !== "permit") {
        throw ending(h);
      }
      // An interrupted turn dispatches nothing more (ADR-330), nor does a restored closed turn's batch (ADR-340):
      // the plane settles the begun call undispatched, and its one outcome is the kernel's own `cancelled`.
      if (refusing || isCut()) {
        const why = refusal(
          "cancelled",
          refusing
            ? "the run was stopped before this call was dispatched, and its turn is closed"
            : "the turn was interrupted before this call was dispatched",
        );
        await planed(() => plane.refused(c, why));
        return none({ kind: "cancelled", tool: p.tool, stop: "cooperative" } as CallOutcome);
      }
      return execute(c, p, d, batchAt);
    }
    /**
     * A permitted call under its deadline: its tool's own, within the step's (K1 §5.8). On the deadline or a
     * cancellation the plane is stopped cooperatively, then, past the grace, its commands are killed through
     * `ExecHandle`; the stop is recorded, and the call's outcome is the typed `timeout` or `cancelled` with it.
     */
    async function execute(
      c: PlaneCall,
      p: Effectful,
      d: Extract<Decision, { verdict: "permit" }>,
      batchAt: number,
    ): Promise<Ran> {
      // Checkpoint before side effect (REQ-POS-208, -108, -305): a call above `pure` runs only through the run's effect
      // gate, which commits its intent and class before any dispatch; without the seam it is refused and never run.
      if (p.effect.effectClass !== "pure" && !env.effects) {
        return {
          outcome: await planed(() =>
            (deps.tools as ToolPlane).refused(
              c,
              refusal(
                "seam_missing",
                "a side-effecting call runs only through the run's effect gate, which records its intent first",
                ["env", "effects"],
              ),
            ),
          ),
          sandboxMs: 0,
        };
      }
      const meter = { ms: 0, lost: false, killed: false };
      const coop = new AbortController();
      const kill = new AbortController();
      const exec =
        env.exec && withExec
          ? permitExec(env.exec, d.authorization, ready, meter, kill.signal)
          : undefined;
      const permit = {
        effect: p.effect,
        authorization: d.authorization,
        ...(exec ? { exec } : {}),
        ...(spawner ? { spawn: spawner } : {}),
        ...(env.effects ? { effects: env.effects } : {}),
      };
      const running = Promise.resolve()
        .then(() => (deps.tools as ToolPlane).execute(c, permit, { signal: coop.signal }))
        .catch(() => undefined);
      const r = await bounded(
        timer,
        running,
        Math.min(toolMs(c.tool), T.stepMs - (clock.now() - batchAt)),
        cutBy(),
      );
      let outcome = r.kind === "done" ? r.value : undefined;
      if (r.kind !== "done") {
        coop.abort();
        const acked = (await bounded(timer, running, graceMs)).kind === "done";
        if (!acked) {
          kill.abort();
          await bounded(timer, running, graceMs);
        }
        const stop = acked ? "cooperative" : "hard";
        await commit([interrupted("tool", stop)]);
        outcome = (
          r.kind === "timeout"
            ? { kind: "timeout", tool: p.tool, stop, acknowledged: acked }
            : { kind: "cancelled", tool: p.tool, stop }
        ) as CallOutcome;
      }
      if (meter.lost) {
        throw ending(handle("sandbox.lost"));
      }
      if (!outcome) {
        throw ending(handle("tools.dispatch_threw"));
      }
      return { outcome, sandboxMs: meter.ms };
    }
    /** The record a call denied for want of an approval route names: its committed request, else the run's bound grants, else its creation. */
    async function recordOf(approval: string): Promise<RecordRef> {
      const found = new Map<string, RecordRef>();
      try {
        for await (const e of deps.ledger.reader.events(run, {
          kinds: ["authority.approval.requested", "authority.grants.bound", "ledger.run.created"],
        })) {
          if (
            e.kind !== "authority.approval.requested" ||
            (e.payload as { approval?: unknown } | null)?.approval === approval
          ) {
            found.set(e.kind, {
              stream: { kind: "run", ref: run },
              seq: e.seq,
              hash: e.hash,
            } as RecordRef);
          }
        }
      } catch {
        // Unreadable: the run cannot name the record, so it stops as a driver stop below.
      }
      const ref =
        found.get("authority.approval.requested") ??
        found.get("authority.grants.bound") ??
        found.get("ledger.run.created");
      if (!ref) {
        throw new Stop({ suspended: "ledger_unavailable" });
      }
      return ref;
    }
    /**
     * An ask (K1 §5.10; REQ-KRN-122, REQ-POS-118; D-T57-5's kernel half): the turn closes `awaiting_decision`
     * and the run suspends with stage A's wait, in one group. Woken, or at the approval's deadline, only the
     * decision point answers it, through the revalidator; nothing before the wait runs again, and the call is
     * dispatched or denied in a turn opened to continue. Without a wake the run stays suspended for its
     * resume (T78). A call site that cannot obtain approval denies.
     */
    async function awaited(c: PlaneCall, ask: Ask, p: Effectful): Promise<Ran> {
      const waits = deps.approvals;
      const denied = async (): Promise<Ran> => ({
        outcome: {
          kind: "denied",
          tool: p.tool,
          decision: await recordOf(ask.approval),
        } as CallOutcome,
        sandboxMs: 0,
      });
      const suspension = waits ? await waits.suspend(run, ask).catch(() => undefined) : undefined;
      if (!waits || !suspension?.ok) {
        return denied();
      }
      await commit([closeTurn("awaiting_decision"), suspension.value]);
      held(false);
      if (!waits.answered) {
        throw new Stop({ awaiting: ask.approval });
      }
      const request = {
        purpose: "resume",
        effect: p.effect.effect,
        recorded: {
          kind: "pending-approval",
          approval: ask.approval,
          binding: ask.binding,
          deadline: ask.deadline,
        },
      } as const;
      for (;;) {
        const woken = waits
          .answered(run, ask.approval, { signal: ctl.cancel.signal })
          .catch(() => undefined);
        const r = await bounded(
          timer,
          woken,
          Date.parse(ask.deadline) - clock.now(),
          ctl.cancel.signal,
        );
        if (r.kind === "cancelled") {
          throw CANCEL;
        }
        const d = await decided(async () =>
          waits.revalidator.revalidate(
            request as never,
            p.effect,
            await (deps.decisions as DecisionInputs).context(run, p.effect),
          ),
        );
        if (d.verdict === "ask" && r.kind === "timeout") {
          throw ending(handle("authority.fault"), { errorClass: "approval_unresolved" });
        }
        if (d.verdict === "ask") {
          continue;
        }
        await openTurn("continue");
        return d.verdict === "permit"
          ? execute(c, p, d, clock.now())
          : {
              outcome: { kind: "denied", tool: p.tool, decision: d.record } as CallOutcome,
              sandboxMs: 0,
            };
      }
    }
    /** A dispatch or invoke directive, call by call through the plane and the decision point; each outcome observed. */
    async function dispatch(d: Extract<Directive, { kind: "dispatch" | "invoke" }>): Promise<void> {
      const named = d.kind === "dispatch" ? d.calls.map((n) => proposed[n - 1]) : [];
      if (!deps.tools || !deps.decisions || named.some((c) => c === undefined)) {
        throw ending(handle("strategy.invalid_directive"), {
          errorClass: deps.tools && deps.decisions ? "call_not_proposed" : "tools_unbound",
        });
      }
      // A restored call the record already answers is left out: never proposed, decided or run again (ADR-340).
      const calls =
        d.kind === "dispatch"
          ? d.calls.filter((n) => !answered.has(n)).map((n) => proposed[n - 1])
          : [];
      // The tool-call ceiling is checked before the batch (LIMIT_CHECKS): a batch that would pass it never starts.
      const tools =
        d.kind === "dispatch" ? (calls as ToolCall[]).map((c) => c.name) : [d.call.tool];
      const ceiling = def.envelope.budget.tool_calls;
      const left = (await remaining()).tool_calls;
      if (typeof ceiling === "number" && left !== undefined && tools.length > left) {
        throw ended({
          kind: "budget_exhausted",
          dimension: "tool_calls",
          limit: ceiling,
          observed: ceiling - left,
          overshoot: { value: 0, provenance: "measured" },
          cause: "subject",
        } as TerminalOutcome);
      }
      for (const tool of tools) {
        await guarded(guard, (x) => x.admit({ kind: "tool", tool }));
      }
      const at = { run, turn, step };
      const sites: PlaneCall[] =
        d.kind === "dispatch"
          ? (calls as ToolCall[]).map((c) => ({ directive: d, proposed: c, tool: c.name, at }))
          : [{ directive: d, tool: d.call.tool, at }];
      outcomes = [];
      last = undefined;
      proposed = [];
      answered = new Set();
      /** The batch's outcomes so far, to the projection's history and the guard. */
      const settle = async (batch: readonly Ran[]) => {
        outcomes = [...outcomes, ...batch.map((g) => g.outcome)];
        const prior = history.at(-1);
        if (prior) {
          history[history.length - 1] = {
            response: prior.response,
            outcomes: [...prior.outcomes, ...batch.map((g) => g.outcome)],
          };
        }
        for (const g of batch) {
          await observe(g.outcome, guard, g.sandboxMs);
        }
      };
      let got: Ran[] = [];
      const batchAt = clock.now();
      for (const c of sites) {
        if (ctl.cancel.signal.aborted) {
          break;
        }
        const r = await effect(c, batchAt);
        if ("ask" in r) {
          // The calls before the ask are observed first; the wait then holds the rest of the batch.
          await settle(got);
          got = [await awaited(c, r.ask, r.p)];
        } else {
          got.push(r);
        }
      }
      await settle(got);
      if (ctl.cancel.signal.aborted) {
        throw CANCEL;
      }
    }
    const headOf = () => (w.head.kind === "committed" ? w.head.seq : 0) as EventSeq;
    // The run's completion gate, built once per drive over the run's head reader and its bound seams (T87a).
    let gate: CompletionGate | undefined;
    const completionGate = (bind: CompletionFactory): CompletionGate =>
      (gate ??= bind(run, {
        head: () => Promise.resolve(headOf()),
        ...(env.exec ? { exec: env.exec } : {}),
        ...(env.effects ? { effects: env.effects } : {}),
        ...(deps.decisions ? { decisions: deps.decisions } : {}),
      }));
    const completedWith = (
      reason: FinishCandidate["reason"],
      result: ContentRef | undefined,
      verification: Extract<TerminalOutcome, { kind: "completed" }>["verification"],
    ): TerminalOutcome => ({
      kind: "completed",
      reason,
      cause: "subject",
      verification,
      ...(result ? { result } : {}),
    });
    /** A block's terminal: K1's rows 18 and 19, `verification_failed` · subject or `verification_unavailable` · instrument. */
    const blockedWith = (reason: Extract<CompletionDecision, { kind: "block" }>["reason"]) =>
      (
        handle(reason === "verification_failed" ? "verify.failed" : "verify.unavailable") as {
          readonly end: TerminalOutcome;
        }
      ).end;
    type Settled =
      | { readonly ended: TerminalOutcome }
      | { readonly first: readonly EventDraft[]; readonly escalate?: true; readonly held?: true }
      | { readonly fault: string }
      | { readonly cancelled: true }
      | { readonly lost: unknown };
    /**
     * Terminal admission (SD-140; ADR-282 decision 2; K6 §4.2; T87a): the finish candidate passes the
     * run's completion gate, and the run completes only on an `allow` its `admit` accepts. The candidate's
     * head, `beforeFinish`, the `admit` and the terminal group run in one section under the run's serial,
     * appended through the writer itself, so the run gains only the gate's own validation records between
     * the candidate and the terminal (T87a ruling 2, guard 1). An allow, a block and an exhausted decision
     * commit their drafts in the terminal's group; a retry, an escalate and a refused admission leave the
     * section and commit theirs first, before the loop decides again. A decision settled after a
     * cancellation appends nothing, and a gate that throws or answers no typed decision ends the run
     * `failed/verification_unavailable`, as does a hold that no pending input answers, in its
     * `awaiting_input` close's group (FIX.20; ADR-442). Returns how the loop goes on; every other way out
     * is a stop.
     */
    async function complete(
      reason: FinishCandidate["reason"],
      result: ContentRef | undefined,
      d: Directive,
    ): Promise<"retry" | "escalate"> {
      const verification = { required: false, status: "not-run" } as const;
      if (!deps.completion) {
        throw ended(completedWith(reason, result, verification), [closeTurn("run_ended", d)]);
      }
      const options = { signal: ctl.cancel.signal };
      const settled = await ctl.serial(async (): Promise<Settled> => {
        let g: CompletionGate;
        let decision: CompletionDecision | undefined;
        try {
          g = completionGate(deps.completion as CompletionFactory);
          const candidate = { run, reason, ...(result ? { result } : {}), head: headOf() };
          decision = decisionOf(await g.beforeFinish(candidate, options), g.required);
        } catch {
          return { fault: "gate_threw" };
        }
        if (ctl.cancel.signal.aborted) {
          return { cancelled: true };
        }
        if (!decision) {
          return { fault: "decision_untyped" };
        }
        if (decision.kind === "retry" || decision.kind === "escalate") {
          // A hold is an escalate with no drafts and no feedback (verify's `HOLD`, ADR-285 decision 3); an
          // adopter's escalate with feedback continues (FIX.20). `decisionOf` checks the drafts only.
          const hold =
            decision.kind === "escalate" &&
            decision.drafts.length === 0 &&
            !decision.feedback?.length;
          return {
            first: decision.drafts,
            ...(decision.kind === "escalate" ? { escalate: true } : {}),
            ...(hold ? { held: true } : {}),
          };
        }
        let outcome: TerminalOutcome;
        if (decision.kind === "allow") {
          let admitted: Awaited<ReturnType<CompletionGate["admit"]>> | undefined;
          try {
            admitted = await g.admit(decision.token, { head: headOf() }, options);
          } catch {
            return { fault: "admit_threw" };
          }
          if (ctl.cancel.signal.aborted) {
            return { cancelled: true };
          }
          // A refused admission records no completion: the allow's drafts commit first, and a later finish asks again (K6:265).
          if (admitted?.ok !== true) {
            return { first: decision.drafts };
          }
          outcome = completedWith(reason, result, decision.verification);
        } else {
          outcome = decision.kind === "block" ? blockedWith(decision.reason) : decision.outcome;
        }
        try {
          await w.append([...decision.drafts, closeTurn("run_ended", d), terminalDraft(outcome)]);
        } catch (x) {
          return { lost: x };
        }
        ctl.ended = true;
        return { ended: outcome };
      });
      if ("ended" in settled) {
        throw new Stop({ recorded: settled.ended });
      }
      if ("lost" in settled) {
        const error = (settled.lost as { error?: AppendError }).error;
        throw new Stop({
          suspended: error?.code === "superseded" ? "superseded" : "recording-degraded",
          ...(error ? { error } : {}),
        });
      }
      if ("cancelled" in settled) {
        throw CANCEL;
      }
      if ("fault" in settled) {
        throw ending(handle("verify.unavailable"), { errorClass: settled.fault }, [
          closeTurn("run_ended", d),
        ]);
      }
      if (settled.escalate) {
        // A hold that no pending input answers ends the run in the close's own group: only an authoritative
        // resolution ends a hold and no input gives one, so with no input wait at C0 its block applies
        // (K6:341, :343); a `continue` turn would send the last request again, ending with the model's own
        // reply (FIX.20; ADR-442).
        if (settled.held && !(deps.inputs && (await pendingInputs()).length > 0)) {
          throw ending(handle("verify.unavailable"), { errorClass: "verification_held" }, [
            closeTurn("awaiting_input", d),
          ]);
        }
        // K1:1028 at C0: the principal is asked by the turn's `awaiting_input` close; no escalation kind is stated.
        await commit([...settled.first, closeTurn("awaiting_input", d)]);
        return "escalate";
      }
      if (settled.first.length) {
        await commit(settled.first);
      }
      return "retry";
    }
    /**
     * After an escalation's close: a pending input opens the next turn for itself (SD-130), else the loop
     * continues. A hold reaches here only with an input pending (FIX.20; ADR-442).
     */
    async function reopen(): Promise<"input" | "continue"> {
      held(false);
      const waiting = deps.inputs ? await pendingInputs() : [];
      opening = waiting.filter((x) => x.whenBusy === "follow_up");
      return waiting.length ? "input" : "continue";
    }
    /**
     * A resumed run's first validations (T87a): the latest gate decision's requirement verdicts, read from
     * the record, unless a model step opened after them. The decide boundary is not recorded at C0, so
     * this is what the live run decided on at that point (ADR; REC.2).
     */
    async function reseed(): Promise<OutcomeRecord[]> {
      let seed: OutcomeRecord[] = [];
      let decision: OutcomeRecord[] = [];
      try {
        for await (const e of deps.ledger.reader.events(run, {
          kinds: [REQUIREMENT_VERDICT, TASK_VERDICT, "ledger.step.opened"],
        })) {
          const v = e.kind === REQUIREMENT_VERDICT ? outcomeOf(e.payload) : undefined;
          if (v) {
            decision.push(v);
          } else if (e.kind === TASK_VERDICT) {
            [seed, decision] = [decision, []];
          } else if (e.kind === "ledger.step.opened") {
            [seed, decision] = [[], []];
          }
        }
      } catch {
        throw new Stop({ suspended: "ledger_unavailable" });
      }
      return seed;
    }
    /** A declared final output (K1 §5.9): validated, with at most `maxRepairAttempts` repair steps; each failure is a typed malformed outcome the guard counts. Its result, or null when refused. */
    async function finalOutput(): Promise<ContentRef | undefined | null> {
      const schema = def.envelope.validation.finalOutput;
      if (schema === undefined) {
        return undefined;
      }
      for (let repairs = 0; ; repairs += 1) {
        let v: Awaited<ReturnType<OutputCheck>>;
        try {
          v = await (deps.output as OutputCheck)(schema, history.at(-1)?.response ?? []);
        } catch {
          throw ending(handle("verify.unavailable"), { errorClass: "output_check_threw" });
        }
        if (v?.kind === "valid") {
          return v.result;
        }
        const rejected: CallOutcome = {
          kind: "rejected",
          rejection: v?.kind === "invalid" ? v.rejection : "truncated_arguments",
          errors: v?.kind === "invalid" ? v.errors : [],
        };
        outcomes = [rejected];
        const prior = history.at(-1);
        if (prior) {
          history[history.length - 1] = {
            response: prior.response,
            outcomes: [...prior.outcomes, rejected],
          };
        }
        await observe(rejected, guard);
        // A truncated output is never repaired (K3 §9.3); past the bound, the finish is refused and the strategy decides.
        if (v?.kind !== "invalid" || repairs >= def.envelope.validation.maxRepairAttempts) {
          return null;
        }
        await modelStep({
          kind: "model_step",
          purpose: "validation",
          need: { view: "full" },
          toolset: "none",
        } as ModelStep);
        // An interrupted repair ends the repairs: the finish is refused, its old response never checked again (ADR-330).
        if (isCut()) {
          return null;
        }
      }
    }

    /**
     * A resumed run's first steps (K1 §3.8; REQ-KRN-131, REQ-POS-207, REQ-KRN-136): the driver stop the previous
     * holder left unrecorded, as `ledger.run.suspended` with its registered value; recovery's `fail` policy ends
     * the run; the guard reconciles every crashed reservation before any model call; then the interrupted step is
     * re-entered by `retry_step` at its next attempt, or closed when its call completed or may have run.
     */
    async function reenter(r: Resuming): Promise<void> {
      // The open step's call, else the highest any record names: a summariser's call takes its own (ADR-309).
      [turn, step, call, maxTokensHit, open] = [
        ks.turn,
        ks.step,
        Math.max(ks.call, ks.calls),
        ks.maxTokensHit,
        ks.openTurn,
      ];
      // A turn the record keeps open is the open turn, which the interrupt reaches (ADR-330).
      held(open);
      if (r.stop) {
        await commit([suspendedDraft(r.stop, ks, { now: new Date(clock.now()).toISOString() })]);
      }
      if (r.end) {
        throw ending(handle("effects.unknown"));
      }
      let recorded: Awaited<ReturnType<typeof recordedCalls>>;
      try {
        recorded = await recordedCalls(
          deps.ledger.reader,
          run,
          (completed) => (deps.resume as ResumeBinding).usage(completed),
          deps.tariff?.(def.model),
        );
      } catch {
        throw new Stop({ suspended: "ledger_unavailable" });
      }
      await guarded(guard, (x) => x.reconcile(recorded));
      await catchUp();
      if (!ks.openStep) {
        // The closed step's calls, from its own completion through the binding (ADR-340): a kept turn's go to
        // the strategy as its last step's; a closed turn's are answered at the drive's first boundary.
        let restored: Awaited<ReturnType<typeof restoredCalls>>;
        try {
          restored = await restoredCalls(deps.ledger.reader, run, ks, deps.resume);
        } catch {
          throw new Stop({ suspended: "ledger_unavailable" });
        }
        if (restored) {
          ({ last, calls: proposed, answered } = restored);
          owed = !restored.kept;
        }
        return;
      }
      if (ks.directive && ks.callState !== "completed" && ks.callState !== "may_have_run") {
        return modelStep(ks.directive as ModelStep, ks.attempt + 1);
      }
      // A call that completed (its response is content the kernel does not hold) or may have run is not sent again.
      await commit([
        draft(
          "ledger.step.closed",
          { turn, step, stop: "error", proposed: 0, truncated: false },
          { turn, step },
        ),
      ]);
    }

    /**
     * The late admission (ADR-320): its refusal ends the run through the admission facts, the open turn
     * closed in the terminal's group; a throw or an untyped answer ends it as the pre-header seam's fault.
     */
    async function lateAdmission(): Promise<void> {
      let a: LateAdmissionAnswer | undefined;
      try {
        a = await deps.admission?.late?.(run);
      } catch {
        a = undefined;
      }
      if (a?.kind === "admitted") {
        return;
      }
      const fact = a?.kind === "refused" ? LATE_ANSWERED.get(a.cause) : undefined;
      const why = (a as { readonly refusal?: Refusal } | undefined)?.refusal;
      throw fact && typeof why?.code === "string"
        ? ending(handle(fact), {}, [], why)
        : ending(handle("sandbox.probe_none"), {}, [], LATE_FAULT);
    }

    /**
     * An interrupted turn's close (ADR-330), at its first boundary, a cancellation first: the last step's
     * calls still unanswered are dispatched as one batch, whose permitted calls are never run; then the turn
     * closes `awaiting_input` with no directive. False when an approval wait closed it instead, so the rest
     * of the batch ran in the turn its answer opened.
     */
    async function cutClose(): Promise<boolean> {
      if (ctl.cancel.signal.aborted) {
        throw CANCEL;
      }
      if (proposed.length) {
        const calls = proposed.map((_, i) => (i + 1) as Ordinal);
        await dispatch({ kind: "dispatch", calls });
        if (!isCut()) {
          return false;
        }
      }
      await commit([closeTurn("awaiting_input")]);
      return true;
    }
    /**
     * A restored step's calls whose turn the record closed (ADR-340), at the resumed drive's first boundary:
     * the unanswered ones as one batch, by ADR-330 decision 4's rule, with the batch's own refusal held to its
     * last call. A permitted call is answered `cancelled` and never run, even after an ask's answer opens a turn.
     */
    async function restoredClose(): Promise<void> {
      owed = false;
      refusing = true;
      try {
        await dispatch({ kind: "dispatch", calls: proposed.map((_, i) => (i + 1) as Ordinal) });
      } finally {
        refusing = false;
      }
    }

    /** The drive: the strategy's turns and steps, until a stop unwinds it. */
    async function drive(): Promise<never> {
      if (resumed) {
        await reenter(resumed);
        validations = await reseed();
      } else {
        const budget = await remaining();
        try {
          ks = {
            ...ks,
            strategy: strategy.init({
              ...(spec.task ? { task: spec.task } : {}),
              tools: [],
              knobs: def.strategy.knobs,
              budget,
            }),
          };
        } catch {
          throw ending(handle("strategy.threw"), { errorClass: "init_threw" });
        }
      }
      for (let trigger: "task" | "input" | "continue" = resumed ? "continue" : "task"; ;) {
        if (ctl.cancel.signal.aborted) {
          throw CANCEL;
        }
        if (!open) {
          await openTurn(trigger);
          if (lateDue) {
            lateDue = false;
            await lateAdmission();
          }
        }
        for (;;) {
          if (owed) {
            await restoredClose();
          }
          if (isCut() && (await cutClose())) {
            trigger = await reopen();
            break;
          }
          const inputs = await boundary();
          // The wall clocks and the no-progress window, before each decision: so after each tool batch, tool time included.
          await guarded(guard, (x) => x.tick());
          const observation = {
            ...(last ? { last } : {}),
            outcomes,
            validations,
            budget: await remaining(),
            turn: { turn, step: step + 1 },
            inputs,
          } as unknown as Observation;
          validations = [];
          let d: unknown;
          try {
            d = strategy.decide(ks.strategy, observation);
          } catch {
            throw ending(handle("strategy.threw"), { errorClass: "decide_threw" });
          }
          if (!wellFormed(d)) {
            throw ending(handle("strategy.invalid_directive"), {
              errorClass: "directive_malformed",
            });
          }
          const h = handle(directiveFact(d));
          if ("end" in h) {
            throw ending(
              h,
              {
                errorClass:
                  d.kind === "give_up" ? d.reason.code.slice(0, 256).replace(/\s/gu, "_") : d.kind,
              },
              [closeTurn("run_ended", d)],
            );
          }
          if (h.next === "step") {
            // The implicit directive before each model step (REQ-KRN-520; ADR-309).
            await compaction?.before();
            await modelStep(d as ModelStep);
          } else if (h.next === "compact" && compaction) {
            // A strategy's `compact` directive, for a non-threshold reason only (REQ-KRN-520).
            const refused = await compaction.directive(
              d as Parameters<CompactionDriver["directive"]>[0],
            );
            if (refused) {
              throw ending(handle("strategy.invalid_directive"), { errorClass: refused.code });
            }
          } else if (h.next === "dispatch") {
            await dispatch(d as Extract<Directive, { kind: "dispatch" | "invoke" }>);
          } else if (h.next === "finish" && d.kind === "finish") {
            const result = await finalOutput();
            // An interrupted turn takes no finish (ADR-330).
            if (result === null || isCut()) {
              continue;
            }
            // The valid submission is the finish candidate, never repaired by the gate (K3 FO-10).
            if ((await complete(d.reason, result ?? d.result, d)) === "retry") {
              continue;
            }
            trigger = await reopen();
            break;
          } else if (h.next === "close_turn") {
            const kind = d.kind === "await_input" ? "awaiting_input" : "idle";
            // A pending input opens the next turn for itself, a follow-up delivered at its first boundary (SD-130).
            const waiting = deps.inputs ? await pendingInputs() : [];
            if (waiting.length) {
              await commit([closeTurn(kind, d)]);
              held(false);
              opening = waiting.filter((x) => x.whenBusy === "follow_up");
              trigger = "input";
              break;
            }
            const next = await seam(
              callSeam(seams, "finishTurn", { run, turn, steps: step, outcome: turnOutcome(kind) }),
            );
            // An idle close passes the gate too (K6:269); a retry keeps the turn open, as a refused final output does.
            const then = next === "end" ? await complete("answered", undefined, d) : undefined;
            if (then === "retry") {
              continue;
            }
            if (then === "escalate") {
              trigger = await reopen();
              break;
            }
            await commit([closeTurn(kind, d)]);
            held(false);
            trigger = "continue";
            break;
          } else {
            throw ending(handle("strategy.invalid_directive"), { errorClass: `${d.kind}_unbound` });
          }
        }
      }
    }

    try {
      return await drive();
    } catch (e) {
      let stop = e instanceof Stop ? e : ended(failure("internal", "kernel_exception"));
      // A host's driver stop with the ledger reachable is recorded (K1 §6.2): the open turn closed `suspended` and the stop.
      if ("cancel" in stop.exit && ctl.halt) {
        const record =
          ctl.halt === "evicted" || ctl.halt === "host_shutdown"
            ? [
                ...(ks.openStep
                  ? [
                      draft(
                        "ledger.step.closed",
                        { turn, step, stop: "error", proposed: 0, truncated: false },
                        { turn, step },
                      ),
                    ]
                  : []),
                ...(open ? [closeTurn("suspended")] : []),
                suspendedDraft(ctl.halt, ks, {
                  now: new Date(clock.now()).toISOString(),
                  activeMs: clock.now() - drivenAt,
                }),
              ]
            : undefined;
        stop = new Stop({ suspended: ctl.halt, ...(record ? { record } : {}) });
      }
      if ("cancel" in stop.exit) {
        try {
          stop = await cancelling();
        } catch (x) {
          stop = x instanceof Stop ? x : ended(failure("internal", "kernel_exception"));
        }
      }
      if ("awaiting" in stop.exit) {
        return close(w, ctl, stop, []);
      }
      return close(
        w,
        ctl,
        stop,
        open &&
          !("outcome" in stop.exit && stop.exit.before.some((x) => x.kind === "ledger.turn.closed"))
          ? [closeTurn("run_ended")]
          : [],
      );
    }

    /** The cancellation's last steps (K1 §5.10; REQ-POS-322): every child cancelled bottom-up and given the grace to end before the parent's own terminal, each step recorded. */
    async function cancelling(): Promise<Stop> {
      const c = ctl.cancelled as NonNullable<Control["cancelled"]>;
      for (const child of [...ctl.children].reverse()) {
        const ended = Promise.resolve()
          .then(() => child.cancel(c.reason, "parent"))
          .then(() => child.done)
          .catch(() => undefined);
        await bounded(timer, ended, graceMs);
        await commit([interrupted("child", "cooperative")]);
      }
      let reason: ContentRef;
      try {
        reason = await c.ref;
      } catch {
        return ended(failure("internal", "cancel_reason_uncaptured"));
      }
      return ended({ kind: "cancelled", by: c.by, reason, cause: "operator" } as TerminalOutcome);
    }
  }

  /**
   * Records a stop: the drafts before it, the open turn's close, and the run's one terminal event, in one
   * group; or the driver stop, with its record when the ledger is reachable; or the durable wait already
   * committed. A stop nobody could record is kept, so this kernel's next resume of the run records it, as
   * the registered `run.driver-stop@1` value (`recording-degraded` is `ledger_unavailable` there).
   */
  async function close(
    w: RunWriter,
    ctl: Control,
    stop: Stop,
    closing: readonly EventDraft[] | false,
  ): Promise<KernelExit> {
    if ("suspended" in stop.exit) {
      const { suspended, error, record } = stop.exit;
      const recorded =
        record !== undefined &&
        (await ctl
          .serial(() => w.append(record))
          .then(
            () => true,
            () => false,
          ));
      if (!recorded) {
        unrecorded.set(
          w.run.run,
          suspended === "recording-degraded" ? "ledger_unavailable" : suspended,
        );
      }
      return { kind: "suspended", stop: suspended, ...(error ? { error } : {}) };
    }
    if ("awaiting" in stop.exit) {
      return { kind: "awaiting_decision", approval: stop.exit.awaiting };
    }
    if ("recorded" in stop.exit) {
      return { kind: "ended", outcome: stop.exit.recorded };
    }
    const {
      outcome,
      before,
      refusal: why,
    } = stop.exit as Extract<Stop["exit"], { outcome: unknown }>;
    try {
      await ctl.serial(() => w.append([...before, ...(closing || []), terminalDraft(outcome)]));
    } catch (x) {
      const error = (x as { error?: AppendError }).error;
      unrecorded.set(w.run.run, error?.code === "superseded" ? "superseded" : "ledger_unavailable");
      return {
        kind: "suspended",
        stop: error?.code === "superseded" ? "superseded" : "recording-degraded",
        ...(error ? { error } : {}),
      };
    }
    return { kind: "ended", outcome, ...(why ? { refusal: why } : {}) };
  }

  const no = (code: string, why: string, path: readonly (string | number)[] = []) =>
    new RefusedError(PART, refusal(code, why, path));
  /** An admitted input's receipt, from its committed record: replayed for a resubmission (REQ-DX-204's in-process half). */
  const receiptOf = (run: RunRef, r: Received, replayed: boolean): ControlOutcome =>
    ({
      kind: "accepted",
      receipt: {
        operation: { scope: r.request.scope, principal: r.principal, id: r.operationId },
        binding: {
          method: "runs.send",
          schema: INPUT_SCHEMA,
          target: { kind: "run", ref: run },
          requestDigest: r.request,
        },
        accepted: r.at,
        targets: [],
        result: { whenBusy: r.whenBusy },
        replayed,
      },
    }) as unknown as ControlOutcome;
  /**
   * Principal input (SD-130; REQ-KRN-121, REQ-POS-400): admitted once per operation id, the first admission
   * winning, as `ledger.input.received` with the input captured by reference. A steer is applied at the next
   * step boundary, a follow-up opens the next turn; the loop reads both from the record and is only woken.
   */
  async function send(
    run: RunRef,
    ctl: Control,
    input: PrincipalInput,
    operation: OperationRef,
    options?: { readonly whenBusy?: "steer" | "follow_up" },
  ): Promise<ControlOutcome> {
    const port = deps.inputs;
    if (!port) {
      throw no("seam_missing", "principal input needs the run's input port", ["inputs"]);
    }
    const whenBusy = options?.whenBusy ?? "follow_up";
    if (
      !isInput(input) ||
      (whenBusy !== "steer" && whenBusy !== "follow_up") ||
      typeof operation?.id !== "string" ||
      typeof operation.principal !== "string"
    ) {
      throw no(
        "input_invalid",
        "an input is a principal-input@1 record sent with its operation and a whenBusy of steer or follow_up; it carries nothing else",
        ["input"],
      );
    }
    if (whenBusy === "follow_up" && !def.envelope.steering.followUpWhenIdle) {
      throw no("follow_up_disabled", "the envelope's steering takes no follow-up", [
        "envelope",
        "steering",
        "followUpWhenIdle",
      ]);
    }
    const w = await ctl.opened;
    if (!w || ctl.stopped) {
      throw no(
        ctl.ended ? "after_terminal" : "run_not_driven",
        "the run is not being driven: a terminal run takes no input, and a suspended one takes it through its resume",
      );
    }
    const request = port.commit(run.scope, { input, whenBusy });
    return ctl.serial(async () => {
      // An input queued behind the terminal's group lands nowhere (T87a).
      if (ctl.ended) {
        throw no("after_terminal", "a terminal run takes no input");
      }
      const { received, pending } = await readInputs(run);
      const prior = received.find((x) => x.operationId === operation.id);
      if (prior) {
        if (canon(prior.request) !== canon(request)) {
          throw no("operation_conflict", "the operation id was admitted with another request", [
            "operation",
            "id",
          ]);
        }
        return receiptOf(run, prior, true);
      }
      if (pending.length >= def.envelope.steering.maxQueued) {
        throw no(
          "bounds_exceeded",
          `at most ${def.envelope.steering.maxQueued} inputs wait to be applied`,
          ["envelope", "steering", "maxQueued"],
        );
      }
      const ref = await port.capture(run, {
        bytes: encode(canon(input) ?? ""),
        mediaType: "application/json",
      });
      const body = {
        operationId: operation.id,
        principal: operation.principal,
        whenBusy,
        input: ref,
        request,
      };
      const receipt = await w.append([draft("ledger.input.received", body)]);
      return receiptOf(
        run,
        {
          ...body,
          at: {
            stream: { kind: "run", ref: run },
            seq: receipt.last,
            hash: receipt.head.hash,
          } as RecordRef,
        },
        false,
      );
    });
  }
  /** Cancellation (K1 §5.10; REQ-KRN-122): signalled at once and drained by the loop at its next directive boundary or in-flight stop; idempotent, and inert after the terminal. */
  async function cancel(
    run: RunRef,
    ctl: Control,
    reason: string,
    by: "principal" | "parent" | "operator",
  ): Promise<void> {
    if (ctl.ended || ctl.cancelled || ctl.halt) {
      return;
    }
    if (ctl.stopped) {
      throw no("run_not_driven", "a suspended run is cancelled through its resume");
    }
    if (!deps.inputs) {
      throw no(
        "seam_missing",
        "a cancellation's reason is captured content and needs the run's input port",
        ["inputs"],
      );
    }
    if (typeof reason !== "string" || !["principal", "parent", "operator"].includes(by)) {
      throw no(
        "input_invalid",
        "a cancellation names its reason and one of principal, parent or operator",
        ["by"],
      );
    }
    const ref = deps.inputs.capture(run, { bytes: encode(reason), mediaType: "text/plain" });
    ref.catch(() => undefined);
    ctl.cancelled = { by, reason, ref };
    ctl.cancel.abort();
  }

  /** The model-free fold of the run's record (REQ-POS-406), appending nothing: none for an unknown run. */
  async function replayOf(run: RunRef, withStrategy: boolean) {
    return foldRun(
      deps.ledger.reader,
      run,
      withStrategy ? kernelState(strategy, restart()) : kernelState(undefined),
    );
  }
  const declined = (r: Refusal | ResumeRefusal): KernelExit => ({
    kind: "resume_refused",
    refusal: r,
  });
  /**
   * A resume (K1 §3.8; REQ-KRN-131, REQ-POS-107, REQ-RUN-400, -401): the model-free replay first, which
   * refuses a broken sequence or a closed run and appends nothing; then T41's resumer takes the fenced claim,
   * applies the crash-loop guard and recovers each effect by its plan, or refuses, parks or reports a repeated
   * unpark. An unknown its policy cannot answer is never crossed, and a pending approval keeps the run
   * suspended. Otherwise the run is refolded from its ledger and driven on under its lease.
   */
  async function resumeRun(
    run: RunRef,
    env: RunEnv,
    ctl: Control,
    unpark?: UnparkRequest,
  ): Promise<KernelExit> {
    const b = deps.resume;
    const missing = b ? REQUIRED_SEAMS.find((n) => env[n] == null) : "resume";
    if (!b || missing) {
      return declined(
        refusal("seam_missing", `a resume needs the ${missing} seam bound`, [String(missing)]),
      );
    }
    const pre = await replayOf(run, false).catch(() => undefined);
    if (!pre) {
      return { kind: "suspended", stop: "ledger_unavailable" };
    }
    if (!pre.ok || !pre.value || pre.value.terminal) {
      const t = pre.ok ? pre.value?.terminal : undefined;
      return declined(
        !pre.ok
          ? pre.error
          : t
            ? ({ code: "closed", terminal: { seq: t.seq, hash: t.hash } } as ResumeRefusal)
            : refusal("run_unknown", "the store holds no committed event of the run", ["run"]),
      );
    }
    let answer: Awaited<ReturnType<ResumeBinding["resumer"]["unpark"]>>;
    try {
      const request = { code, ...(await b.recovery(run)) };
      answer = unpark
        ? await b.resumer.unpark(run, unpark, request)
        : await b.resumer.resume(run, request);
    } catch {
      return { kind: "suspended", stop: "ledger_unavailable" };
    }
    if (!answer.ok) {
      return declined(answer.error);
    }
    const o = answer.value;
    if ("unparked" in o) {
      return { kind: "unparked", at: o.unparked, repeated: true };
    }
    if ("refused" in o || "closed" in o) {
      return declined("refused" in o ? o.refused : o.closed.refusal);
    }
    if ("parked" in o) {
      return { kind: "parked", ...o.parked };
    }
    const { writer: w, lease } = o;
    ctl.lease = lease;
    const off = lease.onLost((why) => {
      ctl.halt ??= why === "superseded" ? "superseded" : "ledger_unavailable";
      ctl.cancel.abort();
    });
    const leave = async (exit: KernelExit): Promise<KernelExit> => {
      off();
      if (!(exit.kind === "suspended" && exit.stop === "superseded")) {
        await lease.release().catch(() => undefined);
      }
      return exit;
    };
    const blocked = o.resumed.effects.unknown.find((u) => u.refused !== undefined);
    if (blocked) {
      return leave(
        declined(
          refusal(
            "unresolved_effects",
            "an in-doubt effect's unknown policy cannot be answered at C0, and the resume does not cross it",
            ["effects", blocked.effect],
          ),
        ),
      );
    }
    let state: KernelState | undefined;
    let pending: number;
    let guard: ExecutionGuard;
    try {
      pending = b.approvals ? (await b.approvals(run, w)).pending : o.resumed.approvals.pending;
      guard = guardOf(run, w, env as LoopEnv);
      const folded = await replayOf(run, true);
      if (!folded.ok) {
        return await leave(declined(folded.error));
      }
      state = folded.value;
    } catch {
      return leave({ kind: "suspended", stop: "crashed" });
    }
    if (!state || state.terminal) {
      return leave(declined(refusal("run_unknown", "the resumed run has no open record", ["run"])));
    }
    if (pending > 0) {
      const wait = state.waits.find(
        (x) => (x as { source?: { kind?: string } }).source?.kind === "hitl_response",
      ) as { source: { approval: string } } | undefined;
      return leave({ kind: "awaiting_decision", approval: wait?.source.approval ?? "unknown" });
    }
    const t = state.takeover;
    const stop =
      t && !t.recorded && t.reason !== "released"
        ? (unrecorded.get(run.run) ?? "crashed")
        : undefined;
    unrecorded.delete(run.run);
    // An `any` run's start judgement is not on the record (ADR-288): its placements' probe reports come
    // from the binding, by the same rule; without the member, on a throw or with no report it fails closed.
    let reports: readonly ProbeReport[] | undefined;
    try {
      reports = requiresAny ? await b.probes?.(run) : undefined;
    } catch {
      reports = undefined;
    }
    ctl.open(w);
    const spec = {
      conversation: { scope: run.scope, conversation: state.conversation },
      principal: state.principal,
    } as unknown as RunSpec;
    const exit = await loop(
      run,
      spec,
      env as LoopEnv,
      w,
      ctl,
      execOffered(!probeIssue(reports), env),
      {
        state,
        guard,
        ...(stop ? { stop } : {}),
        end: o.resumed.effects.end !== undefined,
      },
    );
    ctl.ended = exit.kind === "ended";
    return leave(exit);
  }

  /** A driven run's handle: its exit, its terminal, principal input, cancellation, the host's driver stop and its events. */
  function handleOf(run: RunRef, ctl: Control, driving: Promise<KernelExit>): KernelRunHandle {
    const exit = driving
      .catch(
        (): KernelExit => (
          unrecorded.set(run.run, "crashed"),
          { kind: "suspended", stop: "crashed" }
        ),
      )
      .then(
        (x) => ((ctl.stopped = true), (ctl.ended ||= x.kind === "ended"), ctl.open(undefined), x),
      );
    return {
      run,
      exit,
      done: exit.then((x) =>
        x.kind === "ended" ? x.outcome : new Promise<TerminalOutcome>(() => undefined),
      ),
      send: (input, operation, options) => send(run, ctl, input, operation, options),
      cancel: (reason, by) => cancel(run, ctl, reason, by),
      stop(s) {
        if (!(s === "evicted" || s === "host_shutdown") || ctl.ended || ctl.stopped || ctl.halt) {
          return;
        }
        ctl.halt = s;
        ctl.cancel.abort();
      },
      interrupt(turn) {
        const open = ctl.turn;
        if (open?.n !== turn || ctl.ended || ctl.stopped || ctl.halt || ctl.cancel.signal.aborted) {
          return;
        }
        open.stop.abort();
      },
      events: (after, options) =>
        deps.ledger.reader.events(run, { ...options, ...(after !== undefined ? { after } : {}) }),
    };
  }
  const fresh = (spec: RunSpec): RunRef =>
    ({ scope: spec.conversation.scope, run: ids.next() }) as RunRef;

  return {
    participantClass: "native",
    start(spec, env) {
      const run = fresh(spec);
      const ctl = control();
      return handleOf(run, ctl, drive(run, spec, env, ctl));
    },
    fork(source, before, spec, env) {
      const run = fresh(spec);
      const ctl = control();
      return handleOf(
        run,
        ctl,
        drive(run, spec, env, ctl, { run: source.run, before } as RunHeader["forkOf"]),
      );
    },
    resume(run, env) {
      const ctl = control();
      return handleOf(run, ctl, resumeRun(run, env, ctl));
    },
    unpark(run, request, env) {
      const ctl = control();
      return handleOf(run, ctl, resumeRun(run, env, ctl, request));
    },
    async replay(run) {
      try {
        const r = await replayOf(run, true);
        return !r.ok
          ? r
          : r.value
            ? ok(r.value)
            : err(refusal("run_unknown", "the store holds no committed event of the run", ["run"]));
      } catch {
        return err(
          refusal(
            "replay_failed",
            "the run's record could not be read, or the strategy's fold threw",
          ),
        );
      }
    },
  };
}
