/**
 * Selecting a strategy by data (REQ-KRN-107, REQ-KRN-108; K1 §4.4 "Swappable"): an agent definition
 * names its strategy as a `StrategyBinding`, and `selectStrategy` finds the implementation with that
 * id and version in a catalogue and resolves every knob, its default where the binding sets none. A
 * host builds its run from the selected strategy and the resolved binding, so swapping strategies is
 * a change to the binding alone, and the binding the run records at its start, with the hash of its
 * knobs, holds resolved values. A binding no strategy matches is a typed refusal.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import { readKnobs } from "@heniochos/contracts/compose";
import type { ControlStrategy, StrategyBinding } from "@heniochos/contracts/harness";
import { knobIssue, knobRegistration } from "./knobs.js";
import { toolLoop } from "./tool-loop.js";
import { verifyRetry } from "./verify-retry.js";

/** The C0 strategies: `tool-loop` and `verify-retry`. */
export const STRATEGIES: readonly ControlStrategy<unknown>[] = Object.freeze([
  toolLoop as ControlStrategy<unknown>,
  verifyRetry as ControlStrategy<unknown>,
]);

/** A selected strategy: the implementation, and the binding a run binds and records. */
export interface SelectedStrategy {
  readonly strategy: ControlStrategy<unknown>;
  /** The binding with every declared knob set: what the run binds and records. */
  readonly binding: StrategyBinding;
}

/** The strategy `binding` names in `catalogue`, and the binding with its knobs resolved. */
export function selectStrategy(
  binding: StrategyBinding,
  catalogue: readonly ControlStrategy<unknown>[] = STRATEGIES,
): Result<SelectedStrategy, Refusal> {
  const strategy = catalogue.find((s) => s.id === binding?.id);
  if (!strategy) {
    return err(refusal("strategy_unknown", "no strategy in the catalogue has this id", ["id"]));
  }
  if (strategy.version !== binding.version) {
    const why = `the catalogue holds ${strategy.id} at ${strategy.version}`;
    return err(refusal("strategy_version_mismatch", why, ["version"]));
  }
  const knobs = binding.knobs ?? {};
  const issue = knobIssue(strategy, knobs);
  if (issue) {
    return err(issue);
  }
  const resolved = readKnobs(
    knobRegistration(strategy),
    knobs as never,
  ) as StrategyBinding["knobs"];
  return ok({ strategy, binding: { id: strategy.id, version: strategy.version, knobs: resolved } });
}
