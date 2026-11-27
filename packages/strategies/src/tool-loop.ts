/**
 * `tool-loop`, K1 §4.4's default C0 family (REQ-KRN-110). The model chooses the next action at each
 * step; the strategy's deterministic part dispatches every call a step proposed, steps again after a
 * truncated or errored step, and ends the turn when a step proposes none: `finish` with `answered`,
 * or `yield_turn` under `onFinal: "yield"`. The observation's last step outlives a turn, so the state
 * folds one ledger fact: whether a turn opened (`ledger.turn.opened`) since the last step opened.
 * `decide` is total and calls nothing; the strategy holds no seam.
 */
import type { EventEnvelope } from "@heniochos/contracts";
import type { KnobSpec } from "@heniochos/contracts/compose";
import type { ControlStrategy, Directive } from "@heniochos/contracts/harness";
import { readStrategyKnobs } from "./knobs.js";

/** `tool-loop`'s stable id, the component kind a binding names it by. */
export const TOOL_LOOP_ID = "@heniochos/strategies#ToolLoop";
/** The most calls one step can propose (`ledger.step.closed@1`'s bound). */
const MAX_PROPOSED = 4096;
type Call = Extract<Directive, { readonly kind: "dispatch" }>["calls"][number];

/** `tool-loop`'s state: its resolved `onFinal`, and whether the current turn has opened no step yet. */
export interface ToolLoopState {
  readonly onFinal: "finish" | "yield";
  readonly fresh: boolean;
}

const ON_FINAL: KnobSpec = {
  name: "onFinal",
  schema: { enum: ["finish", "yield"] },
  default: "finish",
  effect: [{ observable: "event", kind: "ledger.turn.closed", fields: ["directive"] }],
  effectTest: "onFinal",
};
const STEP: Directive = {
  kind: "model_step",
  purpose: "main",
  need: { view: "full" },
  toolset: "all",
};

/** `tool-loop` 0.1.0: requires K1's `tools: any`, so it runs commands only when its run's placement is admitted with enforcement (ADR-288), and declares one knob, `onFinal`. */
export const toolLoop: ControlStrategy<ToolLoopState> = Object.freeze({
  id: TOOL_LOOP_ID,
  version: "0.1.0",
  family: "tool-loop",
  knobs: [ON_FINAL],
  requires: { tools: "any" },
  init(context) {
    const onFinal = readStrategyKnobs(toolLoop, context.knobs).onFinal as ToolLoopState["onFinal"];
    return { onFinal, fresh: false };
  },
  decide(state, observation) {
    const last = observation?.last;
    if (state.fresh || !last || last.truncated || last.stop === "error") {
      return STEP;
    }
    if (last.proposed > 0) {
      const n = Math.min(last.proposed, MAX_PROPOSED);
      return { kind: "dispatch", calls: Array.from({ length: n }, (_, i) => (i + 1) as Call) };
    }
    return state.onFinal === "yield"
      ? { kind: "yield_turn" }
      : { kind: "finish", reason: "answered" };
  },
  reduce(state, fact: EventEnvelope) {
    if (fact.kind === "ledger.turn.opened") {
      return { ...state, fresh: true };
    }
    return fact.kind === "ledger.step.opened" ? { ...state, fresh: false } : state;
  },
} satisfies ControlStrategy<ToolLoopState>);
