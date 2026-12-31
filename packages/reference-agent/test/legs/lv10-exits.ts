// T105e's typed exits (ADR-462; REQ-DX-319, REQ-DX-537; D-T96-3): T96's `exitCodeOf` over a run's own
// terminal facts, as the headless client maps them. Every in-process run LV-10's fixture reads back
// passes `exitFindings` (`lv10-fixture.ts`), so none whose record is no completion reads as a success.
// - The terminal is the run's last record, as committed. A run read back with none, and not suspended,
//   is `unknown`; an unknown or an incomplete result is nonzero (8).
// - A `bin` step's own exit code is its process's, never worked out here (`lv10-bin.ts`).
import { contracts, type contractsRun } from "@heniochos/sdk";
import { type ExitFacts, type Observed, exitCodeOf } from "../../src/index.js";

type Records = readonly contracts.EventEnvelope[];
const RUN = "ledger.run.";
/** A run's exit beside the terminal it is mapped from. */
export interface TypedExit {
  readonly observed: Observed;
  readonly exit: number;
}
/** `rs`' typed exit; `facts` are the client's own: a caught signal, a detach, an incomplete output. */
export function exitOf(
  rs: Records,
  facts: Partial<Pick<ExitFacts, "signal" | "detached" | "outputComplete">> = {},
): TypedExit {
  const last = rs.at(-1);
  const state = last?.kind.startsWith(RUN) ? last.kind.slice(RUN.length) : "";
  const isOutcome = (contracts.RUN_OUTCOMES as readonly string[]).includes(state);
  const observed = isOutcome || state === "suspended" ? (state as Observed) : "unknown";
  const terminal = isOutcome ? { terminal: last?.payload as contractsRun.TerminalOutcome } : {};
  const exit = exitCodeOf({
    operation: "accepted",
    outputComplete: true,
    observed,
    ...terminal,
    ...facts,
  });
  return { observed, exit };
}
/** What is wrong with `rs`' exit: a success on any end but a completion, or a completion that is none. */
export function exitFindings(rs: Records): string[] {
  const { observed, exit } = exitOf(rs);
  return (exit === 0) === (observed === "completed") ? [] : [`${observed} exits ${String(exit)}`];
}
