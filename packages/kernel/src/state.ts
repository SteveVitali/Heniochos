/**
 * The kernel's state as a projection (K1 §3.5, §3.8; REQ-ARCH-101, REQ-KRN-131, REQ-POS-107, -406; gap
 * MAP-RUN G-11): `KernelState` is folded from the run's committed events on T38's projection contract,
 * and never kept on its own. The live loop folds every commit through it, and resume and replay refold
 * the whole record, so a resumed run starts from exactly the state its ledger holds.
 * - **The fold.** The strategy's state is its `reduce` over every fact after the header, from its init.
 *   Beside it: the loop's position (turn and step, whether each is open, the last closed step), the
 *   counters a suspension record carries, the last suspension's waits, the last takeover and the terminal.
 * - **Sequence and links** (REQ-POS-406). Each event holds the next position on its run and names the
 *   hash of the one before it. Any other event is a typed divergence, and the fold stops there.
 */
import {
  type EventEnvelope,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ControlStrategy, StepOpenedBody } from "@heniochos/contracts/harness";
import { type LedgerReader, type Projection, projectEvent } from "@heniochos/contracts/run";

/** A position on the run's own stream. */
export interface Position {
  readonly seq: number;
  readonly hash: string;
}
/** Where a committed sequence stopped matching (REQ-POS-406): the position and link expected, and what was found. */
export interface Divergence {
  readonly at: number;
  readonly expected: { readonly seq: number; readonly previous?: string };
  readonly found: { readonly seq: number; readonly previous: string };
}
/** The run's kernel state at a position, every member derived from its committed events. */
export interface KernelState {
  readonly strategy: unknown;
  /** The header committed `ledger.run.started`: the strategy folds the facts after it. */
  readonly started: boolean;
  readonly conversation?: string | undefined;
  readonly principal?: string | undefined;
  readonly turn: number;
  readonly step: number;
  readonly openTurn: boolean;
  readonly openStep: boolean;
  readonly maxTokensHit: boolean;
  readonly last?: { readonly stop: string; readonly proposed: number; readonly truncated: boolean };
  /** The open step's directive, the highest attempt any record names for its call, and how its last attempt ended. */
  readonly directive?: StepOpenedBody["directive"] | undefined;
  readonly attempt: number;
  /** The open (or last) step's call: one past the highest call any record names when it opened, since a summariser's call takes its own (ADR-309). */
  readonly call: number;
  /** The highest call any record names. */
  readonly calls: number;
  readonly callState?: "requested" | "completed" | "failed" | "may_have_run" | undefined;
  /** What a suspension record carries (R5 §4.3): active time carried from the last one, and counts. */
  readonly counters: {
    readonly activeMs: number;
    readonly steps: number;
    readonly modelCalls: number;
    readonly effects: number;
  };
  readonly waits: readonly unknown[];
  /** Whether the last fact before now records the run's stop (a suspension or a park). */
  readonly stopRecorded: boolean;
  /** The last takeover: when, why, and whether the stop before it was recorded and at what instant. */
  readonly takeover?: {
    readonly at: string;
    readonly reason: string;
    readonly recorded: boolean;
    readonly from?: string;
  };
  readonly terminal?: Position & { readonly kind: string; readonly payload: unknown };
  readonly head?: Position & { readonly at: string };
  readonly diverged?: Divergence;
}

const TERMINALS = ["completed", "failed", "cancelled", "budget_exhausted", "refused"].map(
  (k) => `ledger.run.${k}`,
);
const STOPS = ["ledger.run.suspended", "ledger.run.parked"];
/** The members the fold reads, of whichever body carries them. */
interface Body {
  readonly conversation?: string;
  readonly principal?: string;
  readonly turn?: number;
  readonly step?: number;
  readonly directive?: StepOpenedBody["directive"];
  readonly stop?: string;
  readonly proposed?: number;
  readonly truncated?: boolean;
  readonly reason?: string;
  readonly waits?: readonly unknown[];
  readonly counters?: { readonly activeMs?: number };
  readonly providerEffects?: string;
  readonly call?: unknown;
  readonly attempt?: unknown;
}
const CALL_ENDS = { "model.call.completed": "completed", "model.call.failed": "failed" } as const;
/** The call and attempt a record names: a model record's members, or a guard record's attempt id (`<run>:<call>:<attempt>`). */
const callOf = (kind: string, p: Body): readonly [number, number] | undefined => {
  if (kind.startsWith("model.call.")) {
    return [Number(p.call), Number(p.attempt)];
  }
  const m = /:(\d+):(\d+)$/u.exec(String(p.attempt));
  return kind.startsWith("budget.") && m ? [Number(m[1]), Number(m[2])] : undefined;
};
/** The state before any event: the strategy at `init`. */
export const initialState = (init: unknown): KernelState => ({
  strategy: init,
  started: false,
  turn: 0,
  step: 0,
  openTurn: false,
  openStep: false,
  maxTokensHit: false,
  attempt: 0,
  call: 0,
  calls: 0,
  counters: { activeMs: 0, steps: 0, modelCalls: 0, effects: 0 },
  waits: [],
  stopRecorded: false,
});

/** `P-replay`, the kernel's state over one run (G-11): per run, synchronous, never a source of truth. */
export function kernelState(
  strategy: Pick<ControlStrategy<unknown>, "reduce"> | undefined,
  init?: unknown,
): Projection<KernelState> {
  return {
    declaration: {
      id: "P-replay",
      sources: "all",
      ephemeral: false,
      schemaVersion: 1,
      drops: [],
      maxLagMs: "synchronous",
      rows: "per-run",
      update: "on-demand",
    },
    apply(e, current) {
      const s = current ?? initialState(init);
      if (s.diverged) {
        return undefined;
      }
      const expected = s.head ? s.head.seq + 1 : s.started ? e.seq : 1;
      if (e.seq !== expected || (s.head && e.previous !== s.head.hash)) {
        return {
          ...s,
          diverged: {
            at: e.seq,
            expected: { seq: expected, ...(s.head ? { previous: s.head.hash } : {}) },
            found: { seq: e.seq, previous: e.previous },
          },
        };
      }
      const p = (e.payload ?? {}) as Body;
      const c = s.counters;
      const next: { -readonly [K in keyof KernelState]: KernelState[K] } = {
        ...s,
        strategy: s.started && strategy ? strategy.reduce(s.strategy, e) : s.strategy,
        head: { seq: e.seq, hash: e.hash, at: e.at },
        stopRecorded: STOPS.includes(e.kind),
      };
      if (e.kind === "ledger.run.created") {
        [next.conversation, next.principal] = [p.conversation, p.principal];
      } else if (e.kind === "ledger.run.started") {
        next.started = true;
      } else if (e.kind === "ledger.turn.opened") {
        [next.turn, next.openTurn, next.maxTokensHit] = [p.turn ?? s.turn + 1, true, false];
      } else if (e.kind === "ledger.turn.closed") {
        next.openTurn = false;
      } else if (e.kind === "ledger.step.opened") {
        [next.step, next.openStep, next.directive, next.attempt, next.call] = [
          p.step ?? s.step + 1,
          true,
          p.directive,
          0,
          Math.max(s.call, s.calls) + 1,
        ];
        next.callState = undefined;
        next.counters = { ...c, steps: c.steps + 1 };
      } else if (e.kind === "ledger.step.closed") {
        next.openStep = false;
        next.last = {
          stop: p.stop ?? "error",
          proposed: p.proposed ?? 0,
          truncated: p.truncated === true,
        };
        next.maxTokensHit = s.maxTokensHit || p.truncated === true;
      } else if (e.kind === "model.call.requested") {
        next.counters = { ...c, modelCalls: c.modelCalls + 1 };
        next.callState = "requested";
      } else if (e.kind === "effects.effect.intended") {
        next.counters = { ...c, effects: c.effects + 1 };
      } else if (e.kind === "ledger.run.suspended") {
        next.waits = p.waits ?? [];
        next.counters = { ...c, activeMs: p.counters?.activeMs ?? c.activeMs };
      } else if (e.kind === "ledger.run.resumed") {
        next.takeover = {
          at: e.at,
          reason: p.reason ?? "unknown",
          recorded: s.stopRecorded,
          ...(s.head ? { from: s.head.at } : {}),
        };
        next.stopRecorded = s.stopRecorded;
      } else if (e.kind === "ledger.run.unparked") {
        next.stopRecorded = s.stopRecorded;
      } else if (TERMINALS.includes(e.kind)) {
        next.terminal = { seq: e.seq, hash: e.hash, kind: e.kind, payload: e.payload };
      }
      const named = callOf(e.kind, p);
      if (named && Number.isSafeInteger(named[0])) {
        next.calls = Math.max(next.calls, named[0]);
      }
      if (named?.[0] === s.call && s.openStep) {
        next.attempt = Math.max(next.attempt, named[1]);
        const end = CALL_ENDS[e.kind as keyof typeof CALL_ENDS] as KernelState["callState"];
        next.callState =
          end === "failed" && p.providerEffects === "may_have_run"
            ? "may_have_run"
            : (end ?? next.callState);
      }
      return next;
    },
  };
}

/** The fold of one run's committed record through `p`: none for an empty run, or the typed divergence (REQ-POS-406). */
export async function foldRun(
  reader: Pick<LedgerReader, "events">,
  run: RunRef,
  p: Projection<KernelState>,
): Promise<Result<KernelState | undefined, Refusal>> {
  let s: KernelState | undefined;
  for await (const e of reader.events(run)) {
    s = projectEvent(p, e as EventEnvelope, () => s)?.row ?? s;
  }
  return s?.diverged
    ? err(
        refusal(
          "replay_diverged",
          `the committed sequence diverges at position ${s.diverged.at}: it neither holds the next position nor names the one before it`,
          ["events", s.diverged.at],
        ),
      )
    : ok(s);
}
