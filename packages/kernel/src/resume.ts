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
import type { UsageRecord } from "@heniochos/contracts/model";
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
