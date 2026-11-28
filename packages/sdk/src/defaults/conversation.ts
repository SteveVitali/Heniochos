/**
 * The explicitly unverified conversation definition (REQ-DX-303; U2:154; ADR-294), as data over the
 * reference coding definition. It keeps the coding definition's `RunSettings`, its mode, its debt
 * records and every component except two: `tests-pass` is removed, and `control` is rebound to
 * `toolLoop`, which declares no validator, as A3 does. It stops on no validator, so it binds no task
 * contract and no completion gate, and a run of it completes with verification `not-run`, never with
 * the verified label. Its identity is its own, apart from A3's.
 */
import type { ControlStrategy } from "@heniochos/contracts/harness";
import { toolLoop } from "@heniochos/strategies";
import {
  type CodingDefinition,
  type CodingInputs,
  referenceCodingDefinition,
  strategyComponent,
} from "./coding.js";
import { freeze } from "./values.js";

/** The conversation definition: the coding definition's shape under its own identity. */
export interface ConversationDefinition extends Omit<CodingDefinition, "name" | "version"> {
  readonly name: "reference-conversation";
  readonly version: "0.1.0";
}
/** The conversation definition's name and version, distinct from the coding definition's and A3's. */
export const CONVERSATION_DEFINITION: Pick<ConversationDefinition, "name" | "version"> = freeze({
  name: "reference-conversation",
  version: "0.1.0",
});

/** The conversation definition for `inputs.model` (U2:154's "explicitly unverified conversation definition"). Pure and frozen. */
export function referenceConversationDefinition(inputs: CodingInputs): ConversationDefinition {
  const coding = referenceCodingDefinition(inputs);
  const control = strategyComponent(toolLoop as ControlStrategy<unknown>);
  const components = coding.plan.components
    .filter((c) => c.name !== "tests-pass")
    .map((c) => (c.name === control.name ? control : c));
  return freeze({
    ...coding,
    ...CONVERSATION_DEFINITION,
    strategy: { id: toolLoop.id, version: toolLoop.version, knobs: {} },
    verify: { stopOn: [] },
    plan: { ...coding.plan, components },
  });
}
