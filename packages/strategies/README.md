# @heniochos/strategies

The strategies part holds a run's control strategies. Each one implements `contracts`' `ControlStrategy` contract with pure `init`, `decide` and `reduce` over a serialisable state rebuilt from ledger facts. It emits only typed directives and never calls a model, a tool, a sandbox or a store: the loop that binds it executes each directive. It is a standalone core package with `@heniochos/contracts` as its only dependency. No strategy imports the kernel, and importing the package has no side effect.

This package contains no third-party proprietary material.

## The C0 family

C0 ships two strategies. Each declares a stable id, a semver version, a family, its requirements and its knobs, each knob a `KnobSpec` with a schema, a default, its observable effect and its effect test.

| strategy | id | family | requirements | knobs |
|---|---|---|---|---|
| `toolLoop` | `TOOL_LOOP_ID` | `tool-loop` | `tools: any` | `onFinal`: `finish` (default) or `yield` |
| `verifyRetry` | `VERIFY_RETRY_ID` | `verify-retry` | `tools: any`; one validator, `TASK_VALIDATORS` | `onFinal`; `maxRounds`: 1 to 64, default 3 |

- **`toolLoop`.** The model chooses the next action at each step. The strategy dispatches every call a step proposed, steps again after a truncated or errored step, and ends the turn when a step proposes none: `finish` with `answered`, or `yield_turn` under `onFinal: "yield"`. The observation's last step outlives a turn, so the state folds one fact, `ledger.turn.opened`, and a fresh turn steps first.
- **`verifyRetry`** is `toolLoop` inside `withVerification`, the C0 combinator, which takes the composite's id and the validator it declares. The inner strategy chooses, and acceptance is the run's completion gate's. The inner `finish` becomes `finish` with `submitted`, and the gate runs the task contract's validators on it. Its decision is a committed `verify.task.verdict`, and its outcomes reach the next observation as `validations`. On the gate's `retry` feedback the strategy repairs with a model step whose purpose is `retry`, so a repair round's steps are their own cost line.
- **Which bound ends the rounds.** The gate's own rounds come from the task contract, and its final `block` ends the run `failed/verification_failed`. With `maxRounds` equal to the contract's rounds, that is how every exhausted run ends. When `maxRounds` is smaller, the strategy gives up first, after `maxRounds` failed rounds, and the run ends `failed/strategy_gave_up` with the error class `verification_failed`. The strategy never decides `validate`, which stays unbound at C0.
- **Not at C0.** K1's `feedback` knob is not declared: choosing between the verifier's output and a summary of it needs a content port, which a strategy does not hold, and a knob without a reader and an effect is not admitted. Both strategies declare K1's `tools: any`, so admission never refuses them for want of enforcement. Their commands run through the permit's `ExecHandle` only when the run's placement is admitted with enforcement, at start and at resume. Otherwise the first exec call, a command or a file call through the handle, ends the run `refused/enforcement_unavailable`. `plan-execute`, `state-graph` and `code-mode` are C1.

## Selecting a strategy by data

A definition names its strategy as a `StrategyBinding`: its id, its version and its knob values. `selectStrategy(binding)` finds the strategy with that id and version in `STRATEGIES` and resolves every knob, its default where the binding sets none. It refuses an unknown id (`strategy_unknown`), another version (`strategy_version_mismatch`), an undeclared knob (`knob_unknown`) and a value the knob's schema refuses (`knob_value_invalid`). A host builds its run from the selected strategy and the resolved binding, so the binding the run records at its start, with the hash of its knob values, holds resolved values. Swapping strategies changes the binding alone. A strategy reads its knobs only through `readStrategyKnobs`, with the readers `knobRegistration` registers, and `init` refuses a knob `knobIssue` names. A combinator whose inner strategy already declares `maxRounds` is refused `knob_conflict`.

## Adopting `strategies` by hand

The smallest adopter is `test/adopter.ts`, shown below as it is. A hand-rolled loop, here testkit's bare loop, applies `tool-loop` selected from its binding, with no kernel or composer. The indexed example, `examples/strategies/swap.ts`, drives two bindings, `tool-loop` and `verify-retry`, through one hand-written loop whose own executor runs the calls and plays the completion gate.

```ts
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
```

## The conformance kit and fixtures

`test/kit.ts` runs on testkit's stage runner over the bare loop, and `strategies` owes S0 to S4. S5 is C1, and S6 is not applicable, because the part has no real backend.

- **Construction** is `selectStrategy`. The kit's configuration is the binding flattened: `strategy`, the id, and the knob values. A configuration without `strategy` is the selection's own typed refusal. A strategy needs no seam.
- **S2** checks that the construction is a plain library, and runs the adopter above on the bare loop. Its module-load probe admits only `contracts`, `testkit` and this part.
- **S3** replays each published conformance fixture, `test/fixtures/strategies.fixture.ts`, and checks every directive. Each fixture is a binding, then recorded ledger facts and observations, each with the directive it must give. The interpreter checklist there names the directive kinds a host must execute to bind each strategy; a host that cannot execute one refuses the binding. `strategies` states no event kind.
- **S4** shows each configuration key taking effect on the directives: `strategy`, the swap by data, then `onFinal` and `maxRounds`.

## Claims and their evidence layers

Each claim names the layer its evidence reached, in BM-STATUS-01's words. Nothing here is above `fixture-verified`, and every live leg is owed.

| claim | layer | evidence | the rest is owed to |
|---|---|---|---|
| Pure, deterministic and total strategies over state rebuilt from ledger facts, emitting typed directives and calling nothing | fixture-verified | `test/strategies.test.ts`, over generated histories from fixed seeds | the API report over the composed build, on LV-11 (T106, then T121) |
| `tool-loop` and `verify-retry` pass their published fixtures, and `verify-retry` follows the completion gate | fixture-verified | the kit's S3, and `tooling/test/strategies-kernel.test.mjs` over T87's gate | LV-01 (T101, then T121) |
| The declarations, the knobs and the recorded binding and knob hash | fixture-verified | `test/strategies.test.ts`, the kit's S4 and `tooling/test/strategies-kernel.test.mjs` | LV-01 (T101, then T121) |
| Swapping by data keeps the execution envelope, parts, event kinds and terminal vocabulary | fixture-verified | `tooling/test/strategies-kernel.test.mjs` and the kit's S4 | LV-01's host condition HOST-01h (T101, then T121) |
| `verify-retry` around `tool-loop` runs a command through the permit's handle under an enforced placement, and is refused at its first exec call without one | fixture-verified | `tooling/test/strategies-command-path.test.mjs`, over the kernel and testkit's probe and sandbox fakes | LV-01 (T101, then T121) and LV-03 (T102, then T121) |
| This page and its adopter, as shown | fixture-verified | `test/docs.test.ts` | LV-11's CI-11a (T121) |
