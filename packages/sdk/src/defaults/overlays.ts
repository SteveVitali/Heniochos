/**
 * The reference coding definition's ablation overlays as data (SD-165; REQ-DX-305; K7 §5.8, U2:156).
 * Each changes only the members it names and shares the definition's `RunSettings`, so a matched budget
 * holds by construction. A1 removes the compaction component. A3 is U2's one declared compound
 * treatment: it removes the `tests-pass` validator, clears the validators the run stops on, and rebinds
 * control to `toolLoop`, which declares K1's `any` as `verify-retry` does; the offline scorer stays
 * fixed in its own verification environment. K7's A2, the edit-strategy knob, needs REQ-KRN-429's C1
 * knob, which `tools` does not declare at C0, so it is not published.
 */
import type { ControlStrategy, StrategyBinding } from "@heniochos/contracts/harness";
import type { PlanOverlay } from "@heniochos/compose";
import { toolLoop } from "@heniochos/strategies";
import { strategyComponent } from "./coding.js";
import { freeze } from "./values.js";

/** An overlay over the definition: its plan layer and, where it changes them, the strategy binding and the validators the run stops on. */
export interface DefinitionOverlay {
  readonly name: string;
  readonly cell: "A1" | "A3";
  readonly plan: PlanOverlay;
  readonly strategy?: StrategyBinding;
  readonly verify?: { readonly stopOn: readonly string[] };
}

/** A1, no compaction (thesis T3): `context/compact@1` is removable. */
export const ABLATE_COMPACTION: DefinitionOverlay = freeze({
  name: "ablate-compaction",
  cell: "A1",
  plan: { exclude: ["compact"], description: "A1: no compaction" },
});
/** A3, no in-loop validator (thesis T6): the three changes U2:156 records, as one treatment. */
export const ABLATE_VALIDATOR: DefinitionOverlay = freeze({
  name: "ablate-validator",
  cell: "A3",
  plan: {
    components: [strategyComponent(toolLoop as ControlStrategy<unknown>)],
    exclude: ["tests-pass"],
    description: "A3: no in-loop validator, control rebound to toolLoop",
  },
  strategy: { id: toolLoop.id, version: toolLoop.version, knobs: {} },
  verify: { stopOn: [] },
});
/** The published overlays, in cell order. */
export const CODING_OVERLAYS: readonly DefinitionOverlay[] = freeze([
  ABLATE_COMPACTION,
  ABLATE_VALIDATOR,
]);
