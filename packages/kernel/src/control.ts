/**
 * The kernel's loop-control seams (T65; SD-129, SD-130; ADR-223 to ADR-225; spec §9.6; K1 §5.7–§5.10).
 * Each is injected and typed in `contracts`, and the composition binds it (T94): the kernel links no
 * content store, wait builder, authority stage, output pipeline or clock of its own.
 * - **The timer.** Every deadline and backoff waits on it, over the run's clock; tests pass one over a
 *   manual clock, so no wall-clock sleep is ever the kernel's own.
 * - **Principal input** (SD-130). The port captures an input, or a cancellation's reason, as content in
 *   the run's erasure scope and commits the scope's keyed request digest a resubmission is matched on.
 * - **The approval waits** (D-T57-5's kernel half; D-T62-4). They give the run's suspension over stage A's
 *   wait, an optional advisory wake, and the one path back to authority: T63's `Revalidator` over the
 *   run's decision point.
 * - **The final-output check** (K1 §5.9; T68's pipeline). It types a declared final output from the
 *   response that ends the run.
 */
import type {
  CallOptions,
  ContentRef,
  Refusal,
  Result,
  RunRef,
  SchemaRef,
} from "@heniochos/contracts";
import type { Decision, Revalidator } from "@heniochos/contracts/authority";
import type { FinalOutput } from "@heniochos/contracts/harness";
import type { ModelEvent } from "@heniochos/contracts/model";
import type { ContentInput, EventDraft } from "@heniochos/contracts/run";
import type { RequestCommitter } from "@heniochos/budget";

/** The run's timer (K1 §5.8): `sleep` settles after `ms` on the run's clock, or at once when `signal` aborts. */
export interface Timer {
  sleep(ms: number, signal?: AbortSignal): Promise<void>;
}
/** The host's timer, the default when none is injected. */
export const hostTimer: Timer = Object.freeze({
  sleep: (ms: number, signal?: AbortSignal) =>
    new Promise<void>((resolve) => {
      if (signal?.aborted) {
        return resolve();
      }
      const done = () => (clearTimeout(t), signal?.removeEventListener("abort", done), resolve());
      const t = setTimeout(done, Math.max(0, ms));
      signal?.addEventListener("abort", done, { once: true });
    }),
});

/** The principal-input port (SD-130): content captured into the run's erasure scope, and the scope's keyed request commitment (`ledger`'s content writer and the request key; T94). */
export interface InputPort {
  capture(run: RunRef, content: ContentInput): Promise<ContentRef>;
  readonly commit: RequestCommitter;
}
/** An `ask` the run's decision point answered. */
export type Ask = Extract<Decision, { readonly verdict: "ask" }>;
/** The approval waits (D-T57-5's kernel half; D-T62-4). */
export interface ApprovalWaits {
  /** The run's `ledger.run.suspended` draft over stage A's wait for this ask (`ledger`'s `approvalWait` and `suspendedDraft` over the committed request). */
  suspend(run: RunRef, ask: Ask): Promise<Result<EventDraft, Refusal>>;
  /** An advisory wake, which settles once the approval may have a committed resolution. Without one, the run stays suspended for its resume (T78). */
  answered?(run: RunRef, approval: string, options?: CallOptions): Promise<void>;
  /** The one path back to authority: T63's `Revalidator` over the run's decision point. */
  readonly revalidator: Revalidator;
}
/** The final-output check (K1 §5.9; T68's pipeline): a declared final output's typing from the response that ends the run. */
export type OutputCheck = (
  schema: SchemaRef,
  response: readonly ModelEvent[],
) => Promise<FinalOutput>;

/** How a bounded wait ended: its work's value, the deadline, or the run's cancellation. */
export type Bounded<T> =
  { readonly kind: "done"; readonly value: T } | { readonly kind: "timeout" | "cancelled" };
/** `work`, raced against `ms` on `timer` (none when not finite) and against `cancel`; the timer's sleep is released when the race settles. */
export async function bounded<T>(
  timer: Timer,
  work: Promise<T>,
  ms: number,
  cancel?: AbortSignal,
): Promise<Bounded<T>> {
  const release = new AbortController();
  const racers: Promise<Bounded<T>>[] = [work.then((value) => ({ kind: "done", value }) as const)];
  if (Number.isFinite(ms)) {
    racers.push(
      timer.sleep(Math.max(0, ms), release.signal).then(() => ({ kind: "timeout" }) as const),
    );
  }
  if (cancel) {
    racers.push(
      new Promise((resolve) =>
        cancel.aborted
          ? resolve({ kind: "cancelled" })
          : cancel.addEventListener("abort", () => resolve({ kind: "cancelled" }), {
              once: true,
              signal: release.signal,
            }),
      ),
    );
  }
  try {
    return await Promise.race(racers);
  } finally {
    release.abort();
  }
}
