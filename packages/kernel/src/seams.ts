/**
 * The kernel's typed host seams, C0 slice (REQ-KRN-123, REQ-POS-300; K1 §3.3; ADR-193): request
 * preparation, turn finish, the retry decision and the outcome observer, each with a default and
 * each named by its slot key. Every call is guarded: a throw, a rejection or a malformed return is a
 * seam fault the loop records as `kernel.seam.faulted` and ends as `failed/seam_fault` with the
 * seam's id. The C1 seams (`admitToolBatch`, `completeTurnOverride`, `hydrateDeferredTool`) are not here.
 */
import type { RunRef } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import type { CallOutcome } from "@heniochos/contracts/harness";
import type { ModelRequest } from "@heniochos/contracts/model";
import type {
  AttemptInfo,
  RetryDecision,
  RetryPolicy,
  StepFailure,
  TurnOutcome,
} from "@heniochos/contracts/run";

type Awaitable<T> = T | Promise<T>;
/** Where a step is when its request is prepared. */
export interface StepView {
  readonly run: RunRef;
  readonly turn: number;
  readonly step: number;
}
/** A turn as it closes without ending the run. */
export interface TurnView {
  readonly run: RunRef;
  readonly turn: number;
  readonly steps: number;
  readonly outcome: TurnOutcome;
}
/** The step's retries so far by kind, counted from its recorded `kernel.retry.scheduled` decisions: timeout retries are capped apart (REQ-POS-402). */
export interface RetryCounts {
  readonly timeouts: number;
}
export interface HostSeams {
  /** Use the request as assembled, or replace its context, model or reasoning; its call, attempt and purpose never change. */
  prepareRequest(
    request: ModelRequest,
    at: StepView,
  ): Awaitable<"use" | { readonly replace: ModelRequest }>;
  /** At a turn the strategy yielded: `end` ends the run's driving there (the default), `continue` opens the next turn. */
  finishTurn(at: TurnView): Awaitable<"end" | "continue">;
  /** Retry a failed model call, or give up (default: SD-129's policy over the execution envelope's `RetryPolicy`; `noRetry` switches it off). */
  decideRetry(
    failure: StepFailure,
    attempt: AttemptInfo,
    counts: RetryCounts,
  ): Awaitable<RetryDecision>;
  /** Observes every proposed call's outcome, executed or never executed. */
  afterOutcome(outcome: CallOutcome): Awaitable<void>;
}
export type SeamName = keyof HostSeams;
/** Each C0 seam's slot key (`contracts/compose` `SLOT_KEYS`), the id a fault names. */
export const HOST_SEAMS: { readonly [K in SeamName]: string } = Object.freeze({
  prepareRequest: SLOT_KEYS.prepareRequest,
  finishTurn: SLOT_KEYS.finishTurn,
  decideRetry: SLOT_KEYS.retry,
  afterOutcome: SLOT_KEYS.observeOutcome,
});

/** SD-129's bounds beside the envelope's policy (REQ-POS-402): a provider's retry-after is honoured up to `retryAfterCapMs`, and at most `maxTimeoutRetries` retries follow a timeout. */
export interface RetryLimits {
  readonly retryAfterCapMs: number;
  readonly maxTimeoutRetries: number;
}
/** The default bounds: a retry-after capped at 15 minutes (REQ-POS-402), and one retry after a timeout, counted apart from the others. */
export const DEFAULT_RETRY_LIMITS: RetryLimits = Object.freeze({
  retryAfterCapMs: 15 * 60_000,
  maxTimeoutRetries: 1,
});
/**
 * SD-129's default retry decision over the envelope's policy (REQ-KRN-117, REQ-POS-402): only a listed
 * class retries, until `maxAttempts`, after a jittered exponential backoff from the recorded jitter draw.
 * A retry-after is honoured up to its cap, and timeout retries stop at their own cap.
 */
export function policyRetry(
  policy: RetryPolicy,
  limits: RetryLimits = DEFAULT_RETRY_LIMITS,
): HostSeams["decideRetry"] {
  return (f, a, counts) => {
    if (
      !(policy.retryable as readonly string[]).includes(f.class) ||
      a.attempt >= policy.maxAttempts
    ) {
      return { kind: "give_up" };
    }
    if (f.class === "timeout" && (counts?.timeouts ?? 0) >= limits.maxTimeoutRetries) {
      return { kind: "give_up" };
    }
    const b = policy.backoff;
    const base = Math.min(b.capMs, b.initialMs * b.factor ** (a.attempt - 1));
    const delay = Math.floor(b.jitter ? base * (0.5 + a.jitter / 2) : base);
    return {
      kind: "retry",
      delayMs:
        b.honorRetryAfter && f.retryAfterMs !== undefined
          ? Math.max(delay, Math.min(f.retryAfterMs, limits.retryAfterCapMs))
          : delay,
    };
  };
}
/** The host's switch: no model call is ever retried, each failure giving up at once (REQ-POS-327). Synchronous, so it declares no wait. */
export const noRetry: (
  failure: StepFailure,
  attempt: AttemptInfo,
  counts: RetryCounts,
) => RetryDecision = () => ({ kind: "give_up" });
export function defaultSeams(policy: RetryPolicy): HostSeams {
  return {
    prepareRequest: () => "use",
    finishTurn: () => "end",
    decideRetry: policyRetry(policy),
    afterOutcome: () => undefined,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
/** Whether a seam's return is one of its typed decisions. */
const WELL_FORMED: {
  readonly [K in SeamName]: (v: unknown, args: Parameters<HostSeams[K]>) => boolean;
} = {
  prepareRequest: (v, [request]) => {
    if (v === "use") {
      return true;
    }
    const r = isObject(v) && Object.keys(v).length === 1 ? v.replace : undefined;
    return (
      isObject(r) &&
      r.call === request.call &&
      r.attempt === request.attempt &&
      r.purpose === request.purpose &&
      isObject(r.model) &&
      isObject(r.output) &&
      Array.isArray(r.system) &&
      Array.isArray(r.messages)
    );
  },
  finishTurn: (v) => v === "end" || v === "continue",
  decideRetry: (v) =>
    isObject(v) &&
    (v.kind === "give_up"
      ? Object.keys(v).length === 1
      : v.kind === "retry" &&
        Number.isSafeInteger(v.delayMs) &&
        (v.delayMs as number) >= 0 &&
        Object.keys(v).length === 2),
  afterOutcome: (v) => v === undefined,
};
export type SeamResult<T> =
  | { readonly ok: true; readonly value: T }
  | {
      readonly ok: false;
      readonly seam: string;
      readonly fault: "threw" | "malformed";
      readonly errorClass: string;
    };
const errorClass = (e: unknown): string => {
  const name: unknown = e instanceof Error ? ((e as { code?: unknown }).code ?? e.name) : typeof e;
  return String(name).replace(/\s+/gu, "_").slice(0, 128) || "unknown";
};

/** Calls one seam inside the guard (K1 §3.3): its value when well formed, otherwise the fault. */
export async function callSeam<K extends SeamName>(
  seams: HostSeams,
  name: K,
  ...args: Parameters<HostSeams[K]>
): Promise<SeamResult<Awaited<ReturnType<HostSeams[K]>>>> {
  let v: unknown;
  try {
    v = await (seams[name] as (...a: unknown[]) => unknown)(...args);
  } catch (e) {
    return { ok: false, seam: HOST_SEAMS[name], fault: "threw", errorClass: errorClass(e) };
  }
  return WELL_FORMED[name](v, args)
    ? { ok: true, value: v as Awaited<ReturnType<HostSeams[K]>> }
    : { ok: false, seam: HOST_SEAMS[name], fault: "malformed", errorClass: "malformed_return" };
}
