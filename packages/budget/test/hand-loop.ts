// A hand-rolled loop of about 100 lines (REQ-KRN-124, REQ-POS-600; K1 §5.4, AC-K1-14): no kernel, no
// `compose` and no composition, only `contracts` types and `budget`'s guard. The model and its tools
// are a script; the loop calls the guard at every boundary through the turn-boundary adapter, and ends
// through its own typed exit: `completed`, or `stopped` with the guard's terminal outcome. The kit and
// the package suite drive it; it imports only public entry points (S1).
import type { CallOutcome } from "@heniochos/contracts/harness";
import type { UsagePurpose, UsageRecord } from "@heniochos/contracts/model";
import type { TerminalOutcome } from "@heniochos/contracts/run";
import {
  type ExecutionGuard,
  type TariffBound,
  type TokenEstimate,
  turnBoundary,
} from "@heniochos/budget";

/** One tool call the script makes in a turn: its outcome, and how long it held the sandbox and the clock. */
export interface ScriptedTool {
  readonly outcome: CallOutcome;
  readonly sandboxMs?: number;
  readonly ms?: number;
}
/** One model turn: what the call reports (no usage is an unreported call), how long it takes, and its tool calls. */
export interface ScriptedTurn {
  readonly usage?: UsageRecord;
  readonly ms: number;
  readonly tools: readonly ScriptedTool[];
}
export interface LoopScript {
  readonly turns: readonly ScriptedTurn[];
  /** The rendered whole request's estimate at each step. */
  readonly request: (step: number) => TokenEstimate | undefined;
  readonly output?: number;
  readonly tariff?: TariffBound;
  readonly purpose?: UsagePurpose;
  readonly clock: { advance(ms: number): void };
}
/** The loop's typed exit. */
export type LoopExit =
  | { readonly kind: "completed"; readonly steps: number }
  | { readonly kind: "stopped"; readonly outcome: TerminalOutcome; readonly steps: number };

const stopsOn = (a: {
  readonly verdict: string;
  readonly outcome?: TerminalOutcome;
}): TerminalOutcome | undefined => (a.verdict === "stop" ? a.outcome : undefined);

/** Runs `script` under `guard` until the model answers with no tool call, or the guard stops it. */
export async function runHandLoop(guard: ExecutionGuard, script: LoopScript): Promise<LoopExit> {
  let stopped: TerminalOutcome | undefined;
  // The host's typed exit: the adapter calls it at a stop, and the loop returns on its next check.
  const boundary = turnBoundary(guard, { stop: (outcome) => void (stopped ??= outcome) });
  const exit = (steps: number): LoopExit =>
    stopped ? { kind: "stopped", outcome: stopped, steps } : { kind: "completed", steps };
  const opened = stopsOn(await guard.admit({ kind: "turn" }));
  if (opened) {
    return { kind: "stopped", outcome: opened, steps: 0 };
  }
  for (let step = 1; ; step += 1) {
    const turn = script.turns[step - 1];
    if (!turn) {
      return exit(step - 1);
    }
    const attempt = `call-${step}`;
    const request = script.request(step);
    const proceed = await boundary.before({
      attempt,
      purpose: script.purpose ?? "main",
      ...(request ? { request } : {}),
      ...(script.output !== undefined ? { output: script.output } : {}),
      ...(script.tariff ? { tariff: script.tariff } : {}),
    });
    if (!proceed) {
      return exit(step - 1);
    }
    script.clock.advance(turn.ms); // the model call itself
    if (!(await boundary.after(attempt, turn.usage))) {
      return exit(step);
    }
    for (const tool of turn.tools) {
      const before = stopsOn(
        await guard.admit({ kind: "tool", tool: tool.outcome.tool ?? "unknown" }),
      );
      if (before) {
        return { kind: "stopped", outcome: before, steps: step };
      }
      script.clock.advance(tool.ms ?? 0);
      const after = stopsOn(
        await guard.onToolOutcome(
          tool.outcome,
          tool.sandboxMs !== undefined ? { sandboxMs: tool.sandboxMs } : undefined,
        ),
      );
      if (after) {
        return { kind: "stopped", outcome: after, steps: step };
      }
    }
    if (turn.tools.length === 0) {
      return exit(step);
    }
  }
}
