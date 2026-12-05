/**
 * The kernel's resume seam (spec §9.6; K1 §3.8, §6.2; REQ-KRN-131, REQ-POS-107, REQ-POS-405; R4 §3.3):
 * the kernel runs no recovery of its own. T41's resumer (`effects/replay`) reads and admits the run,
 * takes the fenced claim through T25's lease, fences compute, applies the crash-loop guard and recovers
 * each effect by its recorded plan, then hands the run back. The kernel cannot import `effects`, so the
 * resumer arrives injected, typed here by the members the kernel calls; T94 binds the real one.
 * - **What the kernel adds** after the handoff: the driver stop the previous holder left unrecorded,
 *   T63's `resumeApprovals`, the guard's reconciliation of crashed reservations (REQ-KRN-136; D-T77a-1),
 *   then the loop from the state its ledger folds to.
 */
import type {
  CallOptions,
  EventEnvelope,
  Refusal,
  Result,
  RunRef,
  RunUnparkedBody,
} from "@heniochos/contracts";
import type { DecisionContext } from "@heniochos/contracts/authority";
import type { FenceTarget, ProbeReport } from "@heniochos/contracts/compute";
import type { ModelEvent, StopReason, UsageRecord } from "@heniochos/contracts/model";
import type {
  CodeIdentity,
  DriverStop,
  EventDraft,
  LedgerReader,
  RecoveryActions,
  RecoveryReport,
  ResumeRefusal,
  RunLease,
  RunWriter,
} from "@heniochos/contracts/run";
import type { RecordedCall, TariffBound } from "@heniochos/budget";
import type { KernelState, Position } from "./state.js";
import { handle, stopFact } from "./table.js";

type Awaitable<T> = T | Promise<T>;
/** What a resume asks the resumer for: the code resuming, and what recovery acts with. */
export interface ResumeRequest extends CallOptions {
  readonly code: CodeIdentity;
  readonly placements: FenceTarget["placements"];
  readonly context: DecisionContext;
  readonly actions: RecoveryActions;
}
/** A principal's or operator's recorded unpark (REQ-RUN-406), by its operation. */
export interface UnparkRequest {
  readonly by: RunUnparkedBody["by"];
  readonly operation: string;
}
/** The resumer's answer: the run handed back at its raised fence, parked, closed, or a typed `ResumeRefusal` that appended nothing. */
export type Resumed =
  | {
      readonly resumed: {
        readonly effects: RecoveryReport;
        readonly approvals: { readonly pending: number };
      };
      readonly writer: RunWriter;
      readonly lease: RunLease;
    }
  | { readonly parked: { readonly at: Position; readonly resumesWithoutProgress: number } }
  | { readonly closed: { readonly refusal: ResumeRefusal } }
  | { readonly refused: ResumeRefusal };
/** T41's resumer, by the members the kernel calls (structurally `effects/replay`'s `Resumer`). */
export interface ResumePort {
  resume(run: RunRef, options: ResumeRequest): Promise<Result<Resumed, Refusal>>;
  unpark(
    run: RunRef,
    request: UnparkRequest,
    options: ResumeRequest,
  ): Promise<Result<Resumed | { readonly unparked: Position; readonly repeated: true }, Refusal>>;
}
/** The composition's resume binding (T94): the resumer, recovery's inputs, the completed calls' usage and the approvals' re-check. */
export interface ResumeBinding {
  readonly resumer: ResumePort;
  /** The placements recovery's fence stops, the current decision context, and the actions over each effect's durable proposing step. */
  recovery(run: RunRef): Awaitable<Pick<ResumeRequest, "placements" | "context" | "actions">>;
  /** A completed call's recorded usage (`model`'s reader of its usage artifact); a call it cannot read is charged at its bound. */
  usage(completed: EventEnvelope): Promise<UsageRecord | undefined>;
  /** T63's `resumeApprovals` over the run's unanswered approvals (D-T63-3): how many stay pending. */
  approvals?(run: RunRef, writer: RunWriter): Promise<{ readonly pending: number }>;
  /**
   * The probe reports the run's placements were admitted under, which the composition keeps with each
   * `SandboxAdmission` (T94). A resumed `any` run is offered the handle only when they show enforcement;
   * without the member, on a throw or with no report, it fails closed (ADR-288).
   */
  probes?(run: RunRef): Awaitable<readonly ProbeReport[]>;
  /**
   * The calls a closed step proposed (ADR-340; REQ-KRN-415), handed only that step's own completion: its
   * stored response's tool calls, in order and each as the stream gave it, with the ids of those the run's
   * record already answers. Answering nothing restores nothing, as without the member.
   */
  proposed?(completed: EventEnvelope): Promise<
    | {
        readonly calls: readonly Extract<ModelEvent, { type: "tool_call" }>[];
        readonly answered?: readonly string[];
      }
    | undefined
  >;
}

/** The kernel's attempt id, unique per run, call and attempt; `budget` derives the reservation id from it. */
export const attemptId = (run: RunRef, call: number, attempt: number) =>
  `${run.run}:${call}:${attempt}`;

/**
 * Each completed call whose usage no guard record charged (REQ-KRN-136): its recorded usage, for
 * `ExecutionGuard.reconcile`. A reservation with no completion is charged at its bound by the guard itself.
 */
export async function recordedCalls(
  reader: Pick<LedgerReader, "events">,
  run: RunRef,
  usage: ResumeBinding["usage"],
  tariff?: TariffBound,
): Promise<RecordedCall[]> {
  const purposes = new Map<string, string>();
  const charged = new Set<string>();
  const completed: [string, EventEnvelope][] = [];
  for await (const e of reader.events(run, {
    kinds: [
      "model.call.requested",
      "model.call.completed",
      "budget.usage.consumed",
      "budget.reservation.released",
    ],
  })) {
    const p = e.payload as { call?: number; attempt?: number | string; purpose?: string };
    const id = e.kind.startsWith("budget.")
      ? String(p.attempt)
      : attemptId(run, Number(p.call), Number(p.attempt));
    if (e.kind.startsWith("budget.")) {
      charged.add(id);
    } else if (e.kind === "model.call.requested") {
      purposes.set(id, String(p.purpose));
    } else {
      completed.push([id, e]);
    }
  }
  const out: RecordedCall[] = [];
  for (const [id, e] of completed.filter(([x]) => !charged.has(x))) {
    const u = await usage(e);
    if (u) {
      out.push({
        attempt: id,
        purpose: (purposes.get(id) ?? "main") as RecordedCall["purpose"],
        usage: u,
        ...(tariff ? { tariff } : {}),
      });
    }
  }
  return out;
}

type ToolCall = Extract<ModelEvent, { type: "tool_call" }>;
/** A closed step's calls as a resume restores them (ADR-340): the close, its calls at their own ordinals, the ordinals the record answers, and whether the record keeps the step's turn open. */
export interface RestoredCalls {
  readonly last: {
    readonly stop: StopReason;
    readonly proposed: number;
    readonly truncated: boolean;
  };
  readonly calls: readonly ToolCall[];
  readonly answered: ReadonlySet<number>;
  readonly kept: boolean;
}
/** The records after a close that answer one of its calls: the first durable record of a dispatch that runs, and the plane's record of a call rejected before any decision. */
const ANSWERS = ["effects.effect.intended", "tools.call.rejected"];
const distinct = (xs: readonly unknown[]) => new Set(xs).size === xs.length;

/**
 * The closed step's calls a resume restores (ADR-340; REQ-KRN-415). Only where the folded last close proposed
 * calls under a stop the handling table hands to the strategy (so never `error`, a truncated close or an
 * overflow) and `proposed` is bound: the member is handed that step's own `model.call.completed`, at its
 * last attempt, and nothing else. None when it answers nothing, or when the record answers every call. An
 * answer the record does not hold throws, so the resume suspends: a count other than the close's and the
 * completion's, a call without its own id or with a repeated one, an answered id that names no call or
 * repeats, or an answered set that is empty exactly when an answer follows the close, or the reverse.
 */
export async function restoredCalls(
  reader: Pick<LedgerReader, "events">,
  run: RunRef,
  state: KernelState,
  binding: Pick<ResumeBinding, "proposed"> | undefined,
): Promise<RestoredCalls | undefined> {
  const last = state.last;
  const h = last && handle(stopFact(last.stop as StopReason));
  if (
    !last?.proposed ||
    last.truncated ||
    !binding?.proposed ||
    !h ||
    !("next" in h) ||
    h.next !== "decide"
  ) {
    return undefined;
  }
  let close: EventEnvelope | undefined;
  let completed: EventEnvelope | undefined;
  let answeredAfter = false;
  for await (const e of reader.events(run, {
    kinds: ["ledger.step.closed", "model.call.completed", ...ANSWERS],
  })) {
    if (e.kind === "ledger.step.closed") {
      [close, answeredAfter] = [e, false];
    } else if (e.kind === "model.call.completed") {
      // The step's own call (ADR-309): a summariser's or a judge's call takes its own ordinal.
      completed = (e.payload as { call?: unknown }).call === state.call ? e : completed;
    } else {
      answeredAfter = true;
    }
  }
  const closed = close?.payload as { readonly turn?: number; readonly step?: number } | undefined;
  if (!completed || closed?.step !== state.step || completed.seq > (close as EventEnvelope).seq) {
    throw new RangeError("the closed step's close or its completion is not on the record");
  }
  const answer = await binding.proposed(completed);
  if (!answer) {
    return undefined;
  }
  const { calls, answered = [] } = answer;
  const ids = calls.map((c) => (c.type === "tool_call" && c.call ? c.call : undefined));
  if (
    calls.length !== last.proposed ||
    calls.length !== (completed.payload as { toolCalls?: unknown }).toolCalls ||
    ids.includes(undefined) ||
    !distinct(ids) ||
    !distinct(answered) ||
    answered.some((id) => !ids.includes(id)) ||
    answered.length > 0 !== answeredAfter
  ) {
    throw new RangeError("the restored calls are not the ones the record holds");
  }
  if (answered.length === calls.length) {
    return undefined;
  }
  return {
    last: { ...last, stop: last.stop as StopReason },
    calls,
    answered: new Set(answered.map((id) => ids.indexOf(id) + 1)),
    // The step's turn is kept only while the record holds that very turn open; a later one is closed's.
    kept: state.openTurn && closed.turn === state.turn,
  };
}

/** `ledger.run.suspended`'s committed schema; a test holds it equal to its file. */
export const SUSPENDED_SCHEMA = {
  id: "heniochos/ledger/run-suspended@1",
  digest: "sha256:04d32bf822b6be17b491a131f3543a123819d29c1bcd416935d1f124c41deecf",
} as const;
/**
 * The driver stop's record (K1 §6.2; R5 §4.3; REQ-KRN-131, REQ-POS-706): `ledger.run.suspended` with the
 * registered `run.driver-stop@1` value and the run's counters. A stop the next holder reconstructs carries
 * the last suspension's waits and the interval it cannot account for as `uncertain`, never counted active.
 */
export function suspendedDraft(
  stop: DriverStop,
  s: KernelState,
  at: { readonly now: string; readonly activeMs?: number },
): EventDraft {
  const from = s.takeover?.from ?? s.takeover?.at ?? at.now;
  const reconstructed = at.activeMs === undefined;
  return {
    kind: "ledger.run.suspended",
    schema: SUSPENDED_SCHEMA,
    payload: {
      waits: reconstructed ? s.waits : [],
      counters: { ...s.counters, activeMs: s.counters.activeMs + (at.activeMs ?? 0) },
      clock: reconstructed
        ? { confirmedAt: from, uncertain: { from, to: s.takeover?.at ?? at.now } }
        : { confirmedAt: at.now },
      driverStop: stop,
      ...(reconstructed ? { reconstructed: true } : {}),
    },
  } as unknown as EventDraft;
}
