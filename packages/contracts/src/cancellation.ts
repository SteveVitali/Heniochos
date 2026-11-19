/**
 * Cancellation (REQ-DX-128; SD-150; ADR-017; U1 C5). Every operation that waits on I/O, a process,
 * a model or a human takes `signal?: AbortSignal` in a trailing options object. On abort, an
 * operation with an outcome type settles with its cancelled variant; any other rejects with the
 * caller's `signal.reason` unchanged, never with a `HeniochosError`, so callers recognise their
 * own abort. In-process abort is cooperative; hard stops belong to the sandbox.
 */

/** The trailing options object of a waiting operation. */
export interface CallOptions {
  readonly signal?: AbortSignal;
  /** A relative deadline, combined with `signal` (see `callSignal`). */
  readonly timeoutMs?: number;
}

/**
 * X1's `CommonCallOptions` (REQ-ARCH-214): the common options control a method's execution, never
 * one model call's request; `ModelCallOptions` (`./model`) is separate and shares no member.
 */
export type CommonCallOptions = CallOptions;

/** One signal for an operation: the caller's, its `timeoutMs`, or both combined with `AbortSignal.any`. */
export function callSignal(options: CallOptions = {}): AbortSignal | undefined {
  const { signal, timeoutMs } = options;
  const timeout = timeoutMs === undefined ? undefined : AbortSignal.timeout(Math.max(0, timeoutMs));
  return signal && timeout ? AbortSignal.any([signal, timeout]) : (signal ?? timeout);
}

/** Settles through `onAbort` on abort (or at once if already aborted), else through `work`; the listener never outlives `work`. */
function race<T>(
  work: Promise<T>,
  signal: AbortSignal | undefined,
  onAbort: (reason: unknown) => void,
  settle: (v: T) => void,
  fail: (e: unknown) => void,
): void {
  const abort = () => onAbort(signal?.reason);
  if (signal?.aborted) {
    abort();
  } else {
    signal?.addEventListener("abort", abort, { once: true });
  }
  const done = () => signal?.removeEventListener("abort", abort);
  work.then(
    (v) => (done(), settle(v)),
    (e: unknown) => (done(), fail(e)),
  );
}

/** For an operation without an outcome type: `work`'s result, or a rejection with `signal.reason` when the signal aborts first. */
export const abortable = <T>(work: Promise<T>, signal: AbortSignal | undefined): Promise<T> =>
  new Promise<T>((resolve, reject) => race(work, signal, reject, resolve, reject));

/** For an operation with an outcome type: `work`'s outcome, or `cancelled(signal.reason)` when the signal aborts first. */
export const settleOnAbort = <T, C>(
  work: Promise<T>,
  signal: AbortSignal | undefined,
  cancelled: (reason: unknown) => C,
): Promise<T | C> =>
  new Promise<T | C>((resolve, reject) =>
    race(work, signal, (reason) => resolve(cancelled(reason)), resolve, reject),
  );
