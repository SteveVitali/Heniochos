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
 *   before the closure: its refusal, a command-requiring run's probe reporting none, or grants past
 *   `GRANTS_BOUND_LIMITS` end the header; otherwise the header records `authority.grants.bound`. Every
 *   call is proposed by the tools plane and decided through `RunEnv.decide`; only a permit executes, its
 *   `Authorization` on every command through `ExecHandle`, each command's time charged as sandbox time.
 *   An `ask` dispatches nothing. A read-only or plan run keeps only tools at or below `observe`.
 */
import { type AmbientDeps, type EventSeq, type JsonValue, type RecordRef, type Refusal, RefusedError, type Result, type RunRef, ambient, canonicalize, digest, err, kindTable, ok, refusal, requireSeams, validateConfig } from "@heniochos/contracts";
import { type Decision, PRESENCE_VERIFIER_NOT_ADMITTED } from "@heniochos/contracts/authority";
import type { CallOutcome, ControlStrategy, Directive, Observation, Participant, RunEnv, RunHandle, RunSpec, StepOpenedBody, StrategyBinding, StrategyBoundBody } from "@heniochos/contracts/harness";
import { type CredentialHandle, type ModelEvent, type ModelRef, type ModelRequest, checkPurpose } from "@heniochos/contracts/model";
import type { AppendError, AttemptInfo, BudgetMeter, DriverStop, EventDraft, EventSink, ExecutionEnvelopePolicy, Ledger, PlanBinding, RunHeader, RunWriter, TerminalOutcome, TurnOutcome } from "@heniochos/contracts/run";
import type { Admission, CallBound, ExecutionGuard, TariffBound } from "@heniochos/budget";
import type { ToolRegistry } from "@heniochos/tools";
import { type ClosureReserve, admitClosure, effectiveEnvelope, envelopeIssue, unmetRequirement } from "./admission.js";
import { type HostSeams, type SeamResult, callSeam, defaultSeams } from "./seams.js";
import { type FactClass, type Handling, directiveFact, errorFact, handle, stopFact } from "./table.js";
import { type AdmissionAnswer, type DecisionInputs, type KernelAdmission, type Materialize, type PlaneCall, type Proposal, RUN_MODES, type RunMode, type ToolPlane, grantsBoundIssue, modeTools, permitExec, probeIssue } from "./wiring.js";

const PART = "kernel";
const schema = (id: string, hex: string) => ({ id, digest: `sha256:${hex}` as const });
/** Each draft's committed body schema, by kind; a test holds each digest equal to the committed file. */
export const KERNEL_SCHEMAS = Object.freeze({
  "kernel.strategy.bound": schema("heniochos/kernel/strategy-bound@1", "002451062017133262a98b86409bed8b75bfb2da1e819baedef608459ac78d41"),
  "kernel.seam.faulted": schema("heniochos/kernel/seam-faulted@1", "b27b42af8d8c9ff05710637489cc3b1f1e82c33fbdfd7f732a438856cdbbda50"),
  "kernel.retry.scheduled": schema("heniochos/kernel/retry-scheduled@1", "a3c5fa1d77b4c26ba7d2c3a930a896253e1b4f7716ba2ee625fd33da36deba5b"),
  "kernel.retry.abandoned": schema("heniochos/kernel/retry-abandoned@1", "a5b9c86c776a0d64db7f12a3de017ad28596637455a3c7e69fa456a4581b4d82"),
  "ledger.turn.opened": schema("heniochos/ledger/turn-opened@1", "02a63bf78488029fd62030499af844ad2968e9e6db7e5447a15df0a904da81ed"),
  "ledger.turn.closed": schema("heniochos/ledger/turn-closed@1", "2f24df45f0e6332e84f6c11529d1911aa2108709c146e8325e8d006843012c20"),
  "ledger.step.opened": schema("heniochos/ledger/step-opened@1", "ca8a4c4697344a4cb56ff745f48cc6992d13e7505f8a6585a8992b5189a64ee5"),
  "ledger.step.closed": schema("heniochos/ledger/step-closed@1", "137abd4ff764b634da42f930ba5327ab1bda9b9f6aba88de1c3966b8f8c9abfc"),
  terminal: schema("heniochos/terminal-outcome@1", "8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4"),
});
/** The producers a kernel run's writer appends under, one per owning part of the kinds the run carries (ADR-103). */
export const KERNEL_PRODUCERS = Object.freeze([{ part: "ledger" }, { part: "compose" }, { part: "kernel" }, { part: "model" }, { part: "budget" }, { part: "authority" }, { part: "sandbox" }] as const);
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
}
type ModelStep = Extract<Directive, { kind: "model_step" }>;
type ToolCall = Extract<ModelEvent, { type: "tool_call" }>;
type ModelEnd = Extract<ModelEvent, { type: "finish" | "error" | "aborted" }>;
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
}
export type MessageProjection = (view: ProjectionView) => Pick<ModelRequest, "system" | "messages"> & Partial<Pick<ModelRequest, "tools" | "reasoning" | "cache">>;
/** The model plane's builders of its own records (ADR-103: `model` is the sole writer of model attempts); `model`'s payload builders, bound by the composition. */
export interface CallRecorder {
  requested(request: ModelRequest, start: Extract<ModelEvent, { type: "start" }>, credentialMode?: CredentialHandle["kind"]): Promise<Result<EventDraft, Refusal>>;
  ended(request: ModelRequest, end: ModelEnd): Promise<Result<EventDraft, Refusal>>;
}
/** A run's execution guard, over its writer, the run's meter and the envelope the run was admitted under (`policy`, with any recorded unpriced override); the composition binds the account and reader. */
export type GuardFactory = (run: RunRef, seams: { readonly sink: EventSink; readonly meter: BudgetMeter; readonly policy: ExecutionEnvelopePolicy; readonly unpricedOverride?: RecordRef }) => ExecutionGuard;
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
  readonly bound?: (request: ModelRequest) => Pick<CallBound, "request" | "tariff" | "supported" | "contextWindow">;
  /** The bound model's tariff, from the run's price table; without one, a cost ceiling with no recorded override is refused at admission (REQ-KRN-114). */
  readonly tariff?: (model: ModelRef) => TariffBound | undefined;
  readonly credentials?: CredentialHandle;
  readonly seams?: Partial<HostSeams>;
}
/** How the kernel stopped driving a run: its one terminal outcome, or a driver stop that leaves it suspended. */
export type KernelExit =
  | { readonly kind: "ended"; readonly outcome: TerminalOutcome; readonly refusal?: Refusal }
  | { readonly kind: "suspended"; readonly stop: DriverStop; readonly error?: AppendError }
  /** An `ask` stopped the turn (`awaiting_decision`) with nothing dispatched; T65 makes the wait durable (ADR-221). */
  | { readonly kind: "awaiting_decision"; readonly approval: string };
export interface KernelRunHandle extends RunHandle {
  readonly exit: Promise<KernelExit>;
}
export interface Kernel extends Participant {
  readonly participantClass: "native";
  start(spec: RunSpec, env: RunEnv): KernelRunHandle;
}

const CONFIG = {
  type: "object",
  required: ["plan", "strategy", "envelope", "model", "maxOutputTokens", "closure"],
  additionalProperties: false,
  properties: { plan: { type: "object", required: ["planDigest"] }, strategy: { type: "object", required: ["id", "version", "knobs"] }, envelope: { type: "object", required: ["retry"] }, model: { type: "object" }, maxOutputTokens: { type: "integer", minimum: 1 }, closure: { type: "object", required: ["identity", "serializer", "terminalClasses", "protected"] }, unpricedOverride: { type: "object" }, mode: { enum: [...RUN_MODES] } },
};
const KNOB = /^_?[a-z][a-zA-Z0-9]{0,63}$/u;
const LABEL64 = /^\S{1,64}$/u;
const scalar = (v: unknown) => v === null || typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && v.length <= 128);
/** The strategy binding's recorded body, or null when it is not the bound strategy's or its knobs are not bounded scalars (`refused/definition_invalid`). */
function strategyBody(binding: StrategyBinding, strategy: ControlStrategy<unknown>, mode?: RunMode): StrategyBoundBody | null {
  const knobs = Object.entries(binding.knobs);
  if (binding.id !== strategy.id || binding.version !== strategy.version || knobs.length > 32 || !knobs.every(([k, v]) => KNOB.test(k) && scalar(v))) return null;
  const h = digest(binding.knobs as JsonValue);
  return h.ok ? ({ id: binding.id, version: binding.version, family: strategy.family, knobsHash: h.value, knobs: binding.knobs, ...(mode ? { mode } : {}) } as StrategyBoundBody) : null;
}
/** A strategy's directive is executable as recorded: a known kind, a model step with a closed purpose, a bounded tool set and no declared final output at C0. */
function wellFormed(d: unknown): d is Directive {
  if (typeof d !== "object" || d === null) return false;
  const x = d as Record<string, unknown>;
  if (x["kind"] === "finish") return ["answered", "submitted", "plan_complete"].includes(x["reason"] as string);
  if (x["kind"] === "dispatch") return Array.isArray(x["calls"]) && x["calls"].length > 0 && x["calls"].every((n) => Number.isSafeInteger(n) && n >= 1);
  if (x["kind"] === "give_up") return typeof (x["reason"] as { code?: unknown } | undefined)?.code === "string";
  if (x["kind"] === "invoke") return typeof (x["call"] as { tool?: unknown } | undefined)?.tool === "string" && typeof (x["call"] as { args?: unknown }).args === "object";
  if (x["kind"] !== "model_step") return typeof x["kind"] === "string" && Object.hasOwn(STRATEGY_KINDS, x["kind"]);
  const t = x["toolset"];
  return checkPurpose(x["purpose"]).ok && typeof x["need"] === "object" && x["output"] === undefined && (t === "all" || t === "none" || (Array.isArray(t) && t.length >= 1 && t.length <= 64 && t.every((n) => typeof n === "string" && LABEL64.test(n))));
}
const STRATEGY_KINDS = { dispatch: 1, invoke: 1, validate: 1, compact: 1, await_input: 1, yield_turn: 1, finish: 1, give_up: 1 };
const draft = (kind: Exclude<keyof typeof KERNEL_SCHEMAS, "terminal">, payload: object, scope?: { turn: number; step?: number }): EventDraft => ({ kind, schema: KERNEL_SCHEMAS[kind], ...(scope ? { scope } : {}), payload }) as EventDraft;
const terminalDraft = (o: TerminalOutcome): EventDraft => ({ kind: `ledger.run.${o.kind}`, schema: KERNEL_SCHEMAS.terminal, payload: o }) as EventDraft;
const withDetail = (o: TerminalOutcome, detail: { errorClass?: string; seam?: string }): TerminalOutcome => (o.kind === "failed" ? ({ ...o, ...(o.errorClass ? {} : detail.errorClass ? { errorClass: detail.errorClass } : {}), ...(detail.seam ? { seam: detail.seam } : {}) } as TerminalOutcome) : o);
type LoopEnv = RunEnv & Required<Pick<RunEnv, (typeof REQUIRED_SEAMS)[number]>>;
/** A usage record's purpose tag: an attempt's own, or an aggregate's single known purpose. */
const purposeOf = (u: NonNullable<ModelEnd["usage"]>): unknown => (u.attribution.kind === "attempt" ? u.attribution.purpose : u.attribution.kind === "aggregate" && u.attribution.purposes.kind === "known" && u.attribution.purposes.values.length === 1 ? u.attribution.purposes.values[0] : undefined);
const failure = (reason: string, errorClass: string): TerminalOutcome => ({ kind: "failed", reason, cause: "unknown", errorClass }) as TerminalOutcome;
/** A model step's toolset within the mode's tools (A-11): `none` when nothing is left. */
const narrowed = (toolset: ModelStep["toolset"], ids: ReadonlySet<string>): ModelStep["toolset"] => {
  const left = toolset === "none" ? [] : toolset === "all" ? [...ids] : toolset.filter((t) => ids.has(t));
  return left.length ? (left as unknown as ModelStep["toolset"]) : "none";
};
/** The request with only the kept tools, and no tool choice naming one it lost. */
const onlyKept = (request: ModelRequest, names: ReadonlySet<string>): ModelRequest => {
  const { toolChoice, ...rest } = request;
  const keep = toolChoice !== undefined && (typeof toolChoice === "string" || names.has(toolChoice.tool));
  return { ...rest, ...(request.tools ? { tools: request.tools.filter((t) => names.has(t.surfaceName)) } : {}), ...(keep ? { toolChoice } : {}) } as ModelRequest;
};

/** A stop of the drive: a terminal outcome with the drafts recorded before it, or a driver stop. */
class Stop {
  constructor(readonly exit: { readonly outcome: TerminalOutcome; readonly before: readonly EventDraft[]; readonly refusal?: Refusal } | { readonly suspended: DriverStop; readonly error?: AppendError } | { readonly awaiting: string }) {}
}
const ended = (outcome: TerminalOutcome, before: readonly EventDraft[] = []) => new Stop({ outcome, before });
/** The outcome a handling row gives a fact, or the stop it implies. */
const ending = (h: Handling, detail: { errorClass?: string; seam?: string } = {}, before: readonly EventDraft[] = []) => ("end" in h ? ended(withDetail(h.end, detail), before) : ended(failure("internal", "unhandled_transition"), before));

export function createKernel(config: KernelDefinition, deps: KernelDeps): Kernel {
  const def = validateConfig<KernelDefinition>(PART, CONFIG, config);
  requireSeams(PART, deps, ["ledger", "strategy", "guard", "project", "calls"]);
  const { clock, ids, random } = ambient(deps);
  const seams: HostSeams = { ...defaultSeams(def.envelope.retry), ...deps.seams };
  const strategy = deps.strategy;
  const requiresExec = strategy.requires?.tools === "exec";
  type Refused = { readonly outcome: Handling; readonly refusal: Refusal };
  const refusing = (fact: FactClass, r: Refusal): Refused => ({ outcome: handle(fact), refusal: r });
  /** Authority's K1 reasons (S3 §3.7) as the handling table's admission facts. */
  const ANSWERED = new Map<string, FactClass>([["denied", "authority.denied_at_admission"], ["enforcement_unavailable", "sandbox.probe_none"], ["definition_invalid", "admission.definition_invalid"], ["unsupported_requirement", "admission.unsupported_requirement"]]);

  /** The admission seam's step (D-T49-4; REQ-KRN-126): one call and one probe; its refusal, a command-requiring run's probe reporting none, or grants past their bounds. */
  async function admission(run: RunRef, spec: RunSpec, sink: EventSink): Promise<{ readonly refused?: Refused; readonly grantsBound?: RunHeader["grantsBound"]; readonly offered?: boolean }> {
    if (!deps.admission) return requiresExec ? { refused: refusing("sandbox.probe_none", probeIssue(undefined) as Refusal) } : {};
    let a: AdmissionAnswer | undefined;
    try {
      a = await deps.admission.admit({ run, spec, ...(def.mode ? { mode: def.mode } : {}), sink });
    } catch {
      a = undefined;
    }
    if (a?.kind === "refused") return { refused: refusing(ANSWERED.get(a.cause) ?? "admission.definition_invalid", a.refusal) };
    if (a?.kind !== "admitted") return { refused: refusing("sandbox.probe_none", refusal("enforcement_unavailable", "the admission seam failed, so enforcement cannot be established", ["admission"])) };
    const none = requiresExec ? probeIssue(a.probes) : undefined;
    const over = a.grantsBound ? grantsBoundIssue(a.grantsBound.payload) : undefined;
    const offered = a.grantsBound !== undefined;
    if (none || over) return { offered, refused: none ? refusing("sandbox.probe_none", none) : refusing("admission.definition_invalid", over as Refusal) };
    return a.grantsBound ? { offered, grantsBound: a.grantsBound as RunHeader["grantsBound"] } : {};
  }
  /** The committed `authority.grants.bound`, read back from the run's header group. */
  async function boundRecord(run: RunRef): Promise<Result<RecordRef, Refusal>> {
    try {
      for await (const e of deps.ledger.reader.events(run, { kinds: ["authority.grants.bound"] })) return ok({ stream: { kind: "run", ref: run }, seq: e.seq, hash: e.hash } as RecordRef);
    } catch {
      // Unreadable: reported as not committed below.
    }
    return err(refusal("ledger_unavailable", "the committed authority.grants.bound could not be read back", ["header"]));
  }

  async function drive(run: RunRef, spec: RunSpec, env: RunEnv): Promise<KernelExit> {
    const missing = REQUIRED_SEAMS.find((n) => env[n] == null);
    const body = strategyBody(def.strategy, strategy, def.mode);
    const invalid = envelopeIssue(def.envelope);
    const unmet = unmetRequirement(strategy.requires, { tools: deps.tools !== undefined && deps.decisions !== undefined, exec: env.exec != null });
    const unpriced = () => def.envelope.budget.cost_usd !== "not-enforced" && def.unpricedOverride === undefined && deps.tariff?.(def.model) === undefined;
    const closure = () => {
      try {
        return admitClosure(def.closure, deps.ledger.describe().capabilities, KERNEL_SCHEMAS);
      } catch {
        return undefined;
      }
    };
    // The run's part sink (D-T61-4): the sandbox's own kinds, on the run's stream after its header and before its terminal.
    let writer: RunWriter | undefined;
    let ended = false;
    const sink: EventSink = {
      async append(group, options) {
        if (!writer || ended) throw new RefusedError(PART, ended ? refusal("after_terminal", "a terminal run takes no later fact", ["sink"]) : refusal("header_order", "a part's record follows the run's header group", ["sink"]));
        const foreign = group.findIndex((d) => kindTable.find((k) => k.kind === d?.kind)?.owner !== "sandbox");
        if (group.length === 0 || foreign >= 0) throw new RefusedError(PART, refusal("owner_mismatch", "the run's part sink takes the sandbox's own kinds only", ["group", Math.max(0, foreign)]));
        return writer.append(group, options);
      },
    };
    // In order, each checked only when the ones before it pass: the closure is evaluated once, last.
    let refusedBy: Refused | undefined = missing
      ? refusing("admission.unsupported_requirement", refusal("seam_missing", `the run env has no ${missing}`, ["env", missing]))
      : body === null
        ? refusing("admission.definition_invalid", refusal("definition_invalid", "the strategy binding is not the bound strategy's, or a knob is not a bounded scalar", ["strategy"]))
        : invalid
          ? refusing("admission.definition_invalid", invalid)
          : unmet
            ? refusing("admission.unsupported_requirement", refusal("unsupported_requirement", `the bound parts cannot meet the strategy's ${unmet} requirement, and no other strategy is tried`, ["strategy", "requires", unmet]))
            : unpriced()
              ? refusing("admission.budget_unpriced", refusal("tariff_bound_missing", "a cost ceiling over a model with no tariff, and no operator override recorded", ["model"]))
              : undefined;
    let grantsBound: RunHeader["grantsBound"];
    let offered = false;
    if (!refusedBy) {
      const a = await admission(run, spec, sink);
      ({ refused: refusedBy, grantsBound, offered = false } = a);
    }
    if (!refusedBy) {
      const fit = closure();
      if (!fit) return { kind: "suspended", stop: "ledger_unavailable" };
      if (fit.kind === "refused") refusedBy = refusing("admission.budget_insufficient", refusal(fit.code, fit.reason, fit.path ?? ["closure"]));
    }
    const outcome = refusedBy && "end" in refusedBy.outcome ? (refusedBy.outcome.end as Extract<TerminalOutcome, { kind: "refused" }>) : undefined;
    const header: RunHeader = {
      run: run.run as NonNullable<RunHeader["run"]>,
      conversation: spec.conversation.conversation,
      principal: spec.principal,
      participantClass: "native",
      plan: def.plan,
      ...(invalid ? {} : { effectiveEnvelope: effectiveEnvelope(def.envelope) }),
      ...(grantsBound && !outcome ? { grantsBound } : {}),
      ...(body ? { strategy: { schema: KERNEL_SCHEMAS["kernel.strategy.bound"], payload: body } } : {}),
      start: outcome ? { refused: outcome } : "started",
    };
    // Authority's header seam settles once, with the committed record or why there is none.
    const settle = (o: Result<RecordRef, Refusal>) => {
      try {
        if (offered) deps.admission?.recorded?.(run, o);
      } catch {
        // The seam's own fault; the run's record stands.
      }
    };
    let opened: Awaited<ReturnType<KernelDeps["ledger"]["createRun"]>>;
    try {
      // The task is captured content, sealed into the run's erasure scope in the header's own commit (T33; ADR-142).
      const task = spec.task ? canonicalize(spec.task as JsonValue) : undefined;
      opened = await deps.ledger.createRun(header, KERNEL_PRODUCERS, undefined, task?.ok ? { task: { bytes: new TextEncoder().encode(task.value), mediaType: "application/json" } } : undefined);
    } catch {
      settle(err(refusal("ledger_unavailable", "the header group was not committed", ["header"])));
      return { kind: "suspended", stop: "ledger_unavailable" };
    }
    if (!opened.ok) {
      settle(err(refusal("ledger_unavailable", "the header group was not committed", ["header"])));
      return { kind: "suspended", stop: opened.error.code === "superseded" ? "superseded" : "ledger_unavailable", error: opened.error };
    }
    if (outcome && refusedBy) {
      ended = true;
      settle(err(refusedBy.refusal));
      return { kind: "ended", outcome, refusal: refusedBy.refusal };
    }
    if (grantsBound) settle(await boundRecord(run));
    writer = opened.value;
    const exit = await loop(run, spec, env as LoopEnv, opened.value);
    ended = exit.kind === "ended";
    return exit;
  }

  async function loop(run: RunRef, spec: RunSpec, env: LoopEnv, w: RunWriter): Promise<KernelExit> {
    let guard: ExecutionGuard;
    let judge: ExecutionGuard | undefined;
    try {
      guard = deps.guard(run, { sink: w, meter: env.budget, policy: def.envelope, ...(def.unpricedOverride ? { unpricedOverride: def.unpricedOverride } : {}) });
      judge = deps.judge?.(run);
    } catch {
      return close(w, ending(handle("guard.meter_unavailable"), { errorClass: "guard_unbuilt" }), false);
    }
    let cursor: EventSeq | undefined = w.head.kind === "committed" ? w.head.seq : undefined;
    let state: unknown;
    let turn = 0;
    let open = false;
    let step = 0;
    let call = 0;
    let maxTokensHit = false;
    let last: Observation["last"];
    let outcomes: CallOutcome[] = [];
    let proposed: readonly ToolCall[] = [];
    const history: StepRecord[] = [];
    // A read-only or plan run's tool set, by effect class (A-11); none filtered otherwise.
    const kept = def.mode ? modeTools(deps.registry) : undefined;
    // The materialise hook, called once before the placement's first command (D-T48-3); a fault holds every command.
    let materialized: Promise<Refusal | null> | undefined;
    const ready = () => (materialized ??= env.exec && deps.materialize ? deps.materialize(env.exec.placement).then((r) => r ?? null, () => refusal("recovery_required", "the placement's workspace materialisation is in doubt", ["materialize"])) : Promise.resolve(null));

    const commit = async (group: readonly EventDraft[]): Promise<void> => {
      try {
        await w.append(group);
      } catch (e) {
        const error = (e as { error?: AppendError }).error;
        throw new Stop({ suspended: error?.code === "superseded" ? "superseded" : "ledger_unavailable", ...(error ? { error } : {}) });
      }
      const facts = [];
      try {
        for await (const e of deps.ledger.reader.events(run, cursor === undefined ? {} : { after: cursor })) facts.push(e);
      } catch {
        throw new Stop({ suspended: "ledger_unavailable" });
      }
      for (const e of facts) {
        cursor = e.seq;
        try {
          state = strategy.reduce(state, e);
        } catch {
          throw ending(handle("strategy.threw"), { errorClass: "reduce_threw" });
        }
      }
    };
    const guarded = async (g: ExecutionGuard, f: (g: ExecutionGuard) => Promise<Admission>, before: readonly EventDraft[] = []): Promise<void> => {
      let a: Admission;
      try {
        a = await f(g);
      } catch {
        throw ending(handle("guard.meter_unavailable"), {}, before);
      }
      if (a.verdict === "stop") throw ended(a.outcome, before);
      if (a.verdict !== "admit") throw ending(handle(`guard.${a.verdict}`), {}, before);
    };
    const seam = async <T>(r: Promise<SeamResult<T>>, before: readonly EventDraft[] = []): Promise<T> => {
      const v = await r;
      if (v.ok) return v.value;
      const faulted = draft("kernel.seam.faulted", { seam: v.seam, fault: v.fault, errorClass: v.errorClass }, { turn });
      throw ending(handle("seam.fault"), { seam: v.seam, errorClass: v.errorClass }, [...before, faulted]);
    };
    const remaining = async () => {
      try {
        return (await guard.view()).remaining;
      } catch {
        throw ending(handle("guard.meter_unavailable"));
      }
    };
    /** One outcome through the observer seam and the guard, with the call's measured sandbox time (D-T43-9). */
    const observe = async (outcome: CallOutcome, g: ExecutionGuard, sandboxMs = 0) => {
      await seam(callSeam(seams, "afterOutcome", outcome));
      await guarded(g, (x) => x.onToolOutcome(outcome, sandboxMs > 0 ? { sandboxMs } : undefined));
    };
    const turnOutcome = (kind: TurnOutcome["kind"]): TurnOutcome => ({ kind, maxTokensHit });
    const closeTurn = (kind: TurnOutcome["kind"], d?: Directive): EventDraft => {
      const reason = d?.kind === "finish" ? d.reason : d?.kind === "give_up" ? d.reason.code.slice(0, 256).replace(/\s/gu, "_") : undefined;
      return draft("ledger.turn.closed", { turn, outcome: turnOutcome(kind), ...(d && (d.kind === "finish" || d.kind === "give_up" || d.kind === "yield_turn" || d.kind === "await_input") ? { directive: { kind: d.kind, ...(reason ? { reason } : {}) } } : {}) }, { turn });
    };

    /** One model step (K1 §3.6): admitted, opened with its directive, called with retries the retry seam decides, closed. */
    async function modelStep(d: ModelStep): Promise<void> {
      const g = d.purpose === "judge" ? judge : guard;
      if (!g) throw ending(handle("strategy.invalid_directive"), { errorClass: "judge_budget_unbound" });
      await guarded(g, (x) => x.admit({ kind: "step" }));
      step += 1;
      call += 1;
      const directive: StepOpenedBody["directive"] = { kind: "model_step", purpose: d.purpose, need: d.need, toolset: d.toolset, ...(d.modelRole ? { modelRole: d.modelRole } : {}) };
      await commit([draft("ledger.step.opened", { turn, step, directive }, { turn, step })]);
      const startedAt = clock.now();
      for (let attempt = 1; ; attempt += 1) {
        const purpose = attempt > 1 ? "retry" : d.purpose;
        const base: ModelRequest = { call, attempt, model: def.model, purpose, output: { maxTokens: def.maxOutputTokens }, ...deps.project({ run, spec, turn, step, directive: kept ? { ...d, toolset: narrowed(d.toolset, kept.ids) } : d, history }) } as ModelRequest;
        const prepared = await seam(callSeam(seams, "prepareRequest", base, { run, turn, step }));
        // The mode removes write tools from the request itself, after every seam (A-11): never prompt text.
        const request = kept ? onlyKept(prepared === "use" ? base : prepared.replace, kept.names) : prepared === "use" ? base : prepared.replace;
        // An id the guard records on `budget.usage.consumed`: unique per run, call and attempt.
        const attemptId = `${run.run}:${call}:${attempt}`;
        await guarded(g, (x) => x.beforeModelCall({ ...deps.bound?.(request), attempt: attemptId, purpose, output: request.output.maxTokens }));
        const events: ModelEvent[] = [];
        let sent = false;
        try {
          for await (const e of env.model.stream(request, { capture: { requestBody: "digest", raw: false }, ...(deps.credentials ? { credentials: deps.credentials } : {}) })) {
            if (e.type === "start") {
              // Committed before the next pull, which is what dispatches the request (ADR-167; D-T44-8).
              const rec = await deps.calls.requested(request, e, deps.credentials?.kind);
              if (!rec.ok) throw ending(handle("model.record_refused"));
              await commit([rec.value]);
              sent = true;
            }
            events.push(e);
          }
        } catch (e) {
          if (e instanceof Stop) throw e;
          events.push({ type: "error", error: { class: "unknown", retryable: false } });
        }
        const end = events.at(-1) as ModelEnd | undefined;
        if (!end || !["finish", "error", "aborted"].includes(end.type)) throw ending(handle("model.stream_unterminated"));
        // Every usage record carries a closed purpose tag (REQ-KRN-133); an untagged one is a fact no row maps.
        if (end.usage && !checkPurpose(purposeOf(end.usage)).ok) throw ending(handle("model.usage_untagged"));
        const rec = await deps.calls.ended(request, end);
        if (!rec.ok) throw ending(handle("model.record_refused"));
        await commit([rec.value]);
        await guarded(g, (x) => x.afterResponse(attemptId, end.usage));
        if (end.type === "finish") {
          const calls = events.filter((e): e is ToolCall => e.type === "tool_call");
          const truncated = end.stop === "max_tokens";
          const closed = draft("ledger.step.closed", { turn, step, stop: end.stop, proposed: calls.length, truncated }, { turn, step });
          const h = handle(stopFact(end.stop));
          if ("end" in h) throw ending(h, { errorClass: end.stop }, [closed]);
          await commit([closed]);
          last = { stop: end.stop, proposed: calls.length, truncated };
          proposed = h.next === "truncate" ? [] : calls;
          outcomes = h.next === "truncate" ? calls.map((): CallOutcome => ({ kind: "rejected", rejection: "truncated_arguments", errors: [] })) : [];
          if (h.next === "truncate") maxTokensHit = true;
          history.push({ response: events, outcomes });
          for (const o of outcomes) await observe(o, g);
          return;
        }
        const error = end.type === "error" ? end.error : ({ class: "aborted", retryable: false } as const);
        const closed = draft("ledger.step.closed", { turn, step, stop: "error", proposed: 0, truncated: false }, { turn, step });
        const fact = errorFact(error, def.envelope.retry);
        if (fact !== "model.error.retryable") throw ending(handle(fact), { errorClass: error.class }, [closed]);
        const decision = await seam(callSeam(seams, "decideRetry", { class: error.class, ...(error.retryAfterMs !== undefined ? { retryAfterMs: error.retryAfterMs } : {}), dispatch: sent ? "sent" : "not-sent" }, { attempt: attempt as AttemptInfo["attempt"], elapsedMs: clock.now() - startedAt, jitter: Math.min(random.next(), 0.999999) }), [closed]);
        if (decision.kind === "give_up") throw ending(handle("model.retry.abandoned"), { errorClass: error.class }, [draft("kernel.retry.abandoned", { call, attempt, errorClass: error.class }, { turn, step }), closed]);
        await commit([draft("kernel.retry.scheduled", { call, attempt: attempt + 1, delayMs: decision.delayMs, errorClass: error.class }, { turn, step })]);
        if (decision.delayMs > 0) await new Promise((r) => setTimeout(r, decision.delayMs));
      }
    }

    /** A plane call, its faults ending the run as the table's unmapped `tools.*` facts do. */
    const planed = async <T>(f: () => Promise<T> | T): Promise<T> => {
      try {
        return await f();
      } catch {
        throw ending(handle("tools.dispatch_threw"));
      }
    };
    /** One proposal through the run's decision point, with the injected context and the proposal's facts (D-T55-6, D-T56-5); a fault is `authority.fault`. */
    async function decide(p: Extract<Proposal, { effect: unknown }>): Promise<Decision> {
      const inputs = deps.decisions as DecisionInputs;
      let d: Decision;
      try {
        const context = await inputs.context(run, p.effect);
        const command = p.command ? (p.command.kind === "argv" ? p.command.argv : p.command.script) : undefined;
        inputs.facts?.(p.effect, { ...p.facts, ...(command !== undefined ? { command } : {}) });
        d = await env.decide.decide(p.effect, context);
      } catch {
        throw ending(handle("authority.fault"), { errorClass: "decision_point_threw" });
      }
      const ok = d?.verdict === "permit" ? typeof d.authorization === "object" && d.authorization !== null : d?.verdict === "deny" ? typeof d.record === "object" && d.record !== null : d?.verdict === "ask" && typeof d.approval === "string";
      if (!ok) throw ending(handle("authority.fault"), { errorClass: "decision_malformed" });
      return d;
    }
    /** One call: proposed, decided, and run only on a permit (K1 rows 20–24, 28). An ask answers its approval id and dispatches nothing. */
    async function effect(c: PlaneCall): Promise<{ readonly outcome: CallOutcome; readonly sandboxMs: number } | string> {
      const plane = deps.tools as ToolPlane;
      const none = (outcome: CallOutcome) => ({ outcome, sandboxMs: 0 });
      // Outside a read-only or plan run's tool set: an unknown tool, never proposed, decided or run.
      if (kept && !(c.proposed ? kept.names : kept.ids).has(c.tool)) return none({ kind: "rejected", rejection: "unknown_tool", errors: [] });
      const p = await planed(() => plane.propose(c));
      if ("outcome" in p) return none(p.outcome);
      if (typeof p.tool !== "string" || p.effect?.effect?.run?.run !== run.run) throw ending(handle("tools.proposal_invalid"));
      const d = await decide(p);
      const h = handle(`authority.${d.verdict}`);
      // C0 admits no weaker sandbox mode, acknowledged or granted, and the kernel has no exec path outside `ExecHandle` (REQ-ARCH-1500; INJ-04f).
      if (d.verdict !== "deny" && p.effect.requirements.some((r) => r.kind === "sandbox.weaken")) return none(await planed(() => plane.refused(c, refusal(PRESENCE_VERIFIER_NOT_ADMITTED, "a command outside the sandbox, or under any weaker mode, needs an admitted presence verifier, and C0 admits none", ["requirements"]))));
      if (d.verdict === "deny") return none({ kind: "denied", tool: p.tool, decision: d.record } as CallOutcome);
      if ("next" in h && h.next === "await_decision" && d.verdict === "ask") return d.approval;
      if (d.verdict !== "permit") throw ending(h);
      const meter = { ms: 0, lost: false };
      const exec = env.exec && requiresExec ? permitExec(env.exec, d.authorization, ready, meter) : undefined;
      let outcome: CallOutcome | undefined;
      try {
        outcome = await plane.execute(c, { effect: p.effect, authorization: d.authorization, ...(exec ? { exec } : {}) });
      } catch {
        outcome = undefined;
      }
      if (meter.lost) throw ending(handle("sandbox.lost"));
      if (!outcome) throw ending(handle("tools.dispatch_threw"));
      return { outcome, sandboxMs: meter.ms };
    }
    /** A dispatch or invoke directive, call by call through the plane and the decision point; each outcome observed. */
    async function dispatch(d: Extract<Directive, { kind: "dispatch" | "invoke" }>): Promise<void> {
      const calls = d.kind === "dispatch" ? d.calls.map((n) => proposed[n - 1]) : [];
      if (!deps.tools || !deps.decisions || calls.some((c) => c === undefined)) throw ending(handle("strategy.invalid_directive"), { errorClass: deps.tools && deps.decisions ? "call_not_proposed" : "tools_unbound" });
      // The tool-call ceiling is checked before the batch (LIMIT_CHECKS): a batch that would pass it never starts.
      const tools = d.kind === "dispatch" ? (calls as ToolCall[]).map((c) => c.name) : [d.call.tool];
      const ceiling = def.envelope.budget.tool_calls;
      const left = (await remaining()).tool_calls;
      if (typeof ceiling === "number" && left !== undefined && tools.length > left) {
        throw ended({ kind: "budget_exhausted", dimension: "tool_calls", limit: ceiling, observed: ceiling - left, overshoot: { value: 0, provenance: "measured" }, cause: "subject" } as TerminalOutcome);
      }
      for (const tool of tools) await guarded(guard, (x) => x.admit({ kind: "tool", tool }));
      const at = { run, turn, step };
      const sites: PlaneCall[] = d.kind === "dispatch" ? (calls as ToolCall[]).map((c) => ({ directive: d, proposed: c, tool: c.name, at })) : [{ directive: d, tool: d.call.tool, at }];
      const got: { readonly outcome: CallOutcome; readonly sandboxMs: number }[] = [];
      let asked: string | undefined;
      for (const c of sites) {
        const r = await effect(c);
        if (typeof r === "string") {
          asked = r;
          break;
        }
        got.push(r);
      }
      outcomes = got.map((g) => g.outcome);
      last = undefined;
      proposed = [];
      const prior = history.at(-1);
      if (prior) history[history.length - 1] = { response: prior.response, outcomes: [...prior.outcomes, ...outcomes] };
      for (const g of got) await observe(g.outcome, guard, g.sandboxMs);
      // Until T65 makes the wait durable, an ask closes the turn awaiting the decision, and nothing after it runs.
      if (asked !== undefined) throw new Stop({ awaiting: asked });
    }

    try {
      const budget = await remaining();
      try {
        state = strategy.init({ ...(spec.task ? { task: spec.task } : {}), tools: [], knobs: def.strategy.knobs, budget });
      } catch {
        throw ending(handle("strategy.threw"), { errorClass: "init_threw" });
      }
      for (let trigger: "task" | "continue" = "task"; ; trigger = "continue") {
        await guarded(guard, (x) => x.admit({ kind: "turn" }));
        turn += 1;
        maxTokensHit = false;
        await commit([draft("ledger.turn.opened", { turn, trigger }, { turn })]);
        open = true;
        for (;;) {
          // The wall clocks and the no-progress window, before each decision: so after each tool batch, tool time included.
          await guarded(guard, (x) => x.tick());
          const observation = { ...(last ? { last } : {}), outcomes, validations: [], budget: await remaining(), turn: { turn, step: step + 1 }, inputs: [] } as unknown as Observation;
          let d: unknown;
          try {
            d = strategy.decide(state, observation);
          } catch {
            throw ending(handle("strategy.threw"), { errorClass: "decide_threw" });
          }
          if (!wellFormed(d)) throw ending(handle("strategy.invalid_directive"), { errorClass: "directive_malformed" });
          const h = handle(directiveFact(d));
          if ("end" in h) throw ending(h, { errorClass: d.kind === "give_up" ? d.reason.code.slice(0, 256).replace(/\s/gu, "_") : d.kind }, [closeTurn("run_ended", d)]);
          if (h.next === "step") await modelStep(d as ModelStep);
          else if (h.next === "dispatch") await dispatch(d as Extract<Directive, { kind: "dispatch" | "invoke" }>);
          else if (h.next === "finish" && d.kind === "finish") {
            const done: TerminalOutcome = { kind: "completed", reason: d.reason, cause: "subject", verification: { required: false, status: "not-run" }, ...(d.result ? { result: d.result } : {}) };
            throw ended(done, [closeTurn("run_ended", d)]);
          } else if (h.next === "close_turn") {
            const kind = d.kind === "await_input" ? "awaiting_input" : "idle";
            const next = await seam(callSeam(seams, "finishTurn", { run, turn, steps: step, outcome: turnOutcome(kind) }));
            if (next === "end") throw ended({ kind: "completed", reason: "answered", cause: "subject", verification: { required: false, status: "not-run" } }, [closeTurn("run_ended", d)]);
            await commit([closeTurn(kind, d)]);
            open = false;
            break;
          } else throw ending(handle("strategy.invalid_directive"), { errorClass: `${d.kind}_unbound` });
        }
      }
    } catch (e) {
      const stop = e instanceof Stop ? e : ended(failure("internal", "kernel_exception"));
      if ("awaiting" in stop.exit) return close(w, stop, [closeTurn("awaiting_decision")]);
      return close(w, stop, open && !("outcome" in stop.exit && stop.exit.before.some((x) => x.kind === "ledger.turn.closed")) ? [closeTurn("run_ended")] : []);
    }
  }

  /** Records a stop: the drafts before it, the open turn's close, and the run's one terminal event, in one group; or the driver stop. */
  async function close(w: RunWriter, stop: Stop, closing: readonly EventDraft[] | false): Promise<KernelExit> {
    if ("suspended" in stop.exit) return { kind: "suspended", stop: stop.exit.suspended, ...(stop.exit.error ? { error: stop.exit.error } : {}) };
    const awaiting = "awaiting" in stop.exit ? stop.exit.awaiting : undefined;
    try {
      if (awaiting !== undefined) {
        await w.append(closing || []);
        return { kind: "awaiting_decision", approval: awaiting };
      }
    } catch (x) {
      const error = (x as { error?: AppendError }).error;
      return { kind: "suspended", stop: error?.code === "superseded" ? "superseded" : "ledger_unavailable", ...(error ? { error } : {}) };
    }
    const { outcome, before } = stop.exit as Extract<Stop["exit"], { outcome: unknown }>;
    try {
      await w.append([...before, ...(closing || []), terminalDraft(outcome)]);
    } catch (x) {
      const error = (x as { error?: AppendError }).error;
      return { kind: "suspended", stop: error?.code === "superseded" ? "superseded" : "ledger_unavailable", ...(error ? { error } : {}) };
    }
    return { kind: "ended", outcome };
  }

  const refuse = async (): Promise<never> => {
    throw new RefusedError(PART, refusal("feature_unavailable", "steering, follow-up and cancellation are the loop-control slice (T65)"));
  };
  return {
    participantClass: "native",
    start(spec, env) {
      const run: RunRef = { scope: spec.conversation.scope, run: ids.next() } as RunRef;
      const exit = drive(run, spec, env).catch((): KernelExit => ({ kind: "suspended", stop: "crashed" }));
      return {
        run,
        exit,
        done: exit.then((x) => (x.kind === "ended" ? x.outcome : new Promise<TerminalOutcome>(() => undefined))),
        send: refuse,
        cancel: refuse,
        events: (after, options) => deps.ledger.reader.events(run, { ...options, ...(after !== undefined ? { after } : {}) }),
      };
    },
    resume() {
      throw new RefusedError(PART, refusal("feature_unavailable", "resume is the durability slice (T78)"));
    },
  };
}

