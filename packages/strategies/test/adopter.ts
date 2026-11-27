// The strategies part's smallest adopter (K1 §4.5, standalone adoption): testkit's bare loop, a
// hand-rolled loop with no kernel or composer, applies a strategy selected from its binding as data.
// It asks the strategy at each boundary: before each model request the directive must be a model
// step, whose purpose the request takes; after each response the loop's own next action, dispatching
// the proposed calls or ending, must be the one decided. At the loop's end it refolds the strategy
// from the run's committed facts and recomputes the last directive, which must be the one recorded.
// The kit's S2 runs `adopt` on the bare loop, and the docs page shows this file as it is.
import { type JsonObject, refusal } from "@heniochos/contracts";
import type { Directive, Observation, StrategyContext } from "@heniochos/contracts/harness";
import { type SelectedStrategy, TOOL_LOOP_ID, selectStrategy } from "@heniochos/strategies";
import type { KitAdoption, LoopSeams } from "@heniochos/testkit";

const observe = (o: Partial<Observation>) =>
  ({
    outcomes: [],
    validations: [],
    budget: {},
    turn: { turn: 1, step: 1 },
    inputs: [],
    ...o,
  }) as Observation;
const contextOf = (knobs: JsonObject) =>
  ({ tools: [], knobs, budget: {} }) as unknown as StrategyContext;

/** Attaches `selected` to the bare loop over `seams`; the run fails from `onEnd` unless every check held. */
export function adoptStrategy(selected: SelectedStrategy, seams: LoopSeams): KitAdoption {
  const { strategy, binding } = selected;
  const state = strategy.init(contextOf(binding.knobs as JsonObject));
  const decided: Directive[] = [];
  const problems: string[] = [];
  let observation = observe({});
  const decide = (): Directive => {
    const d = strategy.decide(state, observation);
    decided.push(d);
    return d;
  };
  return {
    attach: {
      beforeModel: async (request) => {
        const d = decide();
        return d.kind === "model_step"
          ? { ...request, purpose: d.purpose }
          : refusal("directive_not_model_step", `the strategy decided ${d.kind}`);
      },
      afterModel: async (events) => {
        const end = events.at(-1);
        const stop = end?.type === "finish" ? end.stop : "error";
        const proposed = events.filter((e) => e.type === "tool_call").length;
        observation = observe({ last: { stop, proposed, truncated: stop === "max_tokens" } });
        const d = decide();
        const own = proposed > 0 ? "dispatch" : "finish";
        if (d.kind !== own) {
          problems.push(`the strategy decided ${d.kind} where the loop takes ${own}`);
        }
        observation = proposed > 0 ? observe({}) : observation;
      },
      beforeTool: async (call) =>
        decided.at(-1)?.kind === "dispatch" ? call : refusal("call_not_dispatched", call.name),
      onEnd: async (result) => {
        let refolded = strategy.init(contextOf(binding.knobs as JsonObject));
        for await (const e of seams.reader.events(result.terminal.run)) {
          refolded = strategy.reduce(refolded, e);
        }
        const again = JSON.stringify(strategy.decide(refolded, observation));
        if (again !== JSON.stringify(decided.at(-1))) {
          problems.push("the refolded strategy decides another last directive");
        }
        if (result.outcome !== "completed" || decided.at(-1)?.kind !== "finish") {
          problems.push(`the loop ended ${result.outcome} after ${decided.at(-1)?.kind}`);
        }
        if (problems.length) {
          throw new Error(problems.join("; "));
        }
      },
    },
  };
}

/** The kit's S2 adoption: `tool-loop` selected from its binding, as data. */
export function adopt(seams: LoopSeams): KitAdoption {
  const selected = selectStrategy({ id: TOOL_LOOP_ID, version: "0.1.0", knobs: {} });
  if (!selected.ok) {
    throw new Error(selected.error.code);
  }
  return adoptStrategy(selected.value, seams);
}
