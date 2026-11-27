/**
 * A strategy's knobs (SD-053; REQ-KRN-107; K1 §4.3, OL-114): each knob is a declared `KnobSpec`, and
 * the strategy reads it only through its registered reader, which hands on a value only when that
 * knob's own JSON Schema accepts it, through contracts' one validator (SD-154). Reading a strategy's
 * knobs applies each default where none is set, so the values a run binds are resolved. An unknown
 * knob or a value its schema refuses is a typed refusal, never a silent default.
 */
import {
  type JsonObject,
  type Refusal,
  RefusedError,
  normalizeSchema,
  refusal,
  validator,
} from "@heniochos/contracts";
import { type KnobRegistration, type KnobSpec, readKnobs } from "@heniochos/contracts/compose";
import type { StrategyDeclaration } from "@heniochos/contracts/harness";

/** The part id this package's refusals name. */
export const PART = "strategies";

/** Whether `knob`'s schema accepts `value`. */
function accepts(knob: KnobSpec, value: unknown): boolean {
  const schema = normalizeSchema(knob.schema as never);
  return schema.ok && validator(schema.value)(value).ok;
}

/** A strategy's knob registration: each declared knob, its reader, and the effect test it names. */
export function knobRegistration(strategy: Pick<StrategyDeclaration, "knobs">): KnobRegistration {
  return {
    knobs: strategy.knobs,
    readers: Object.fromEntries(
      strategy.knobs.map((k) => [
        k.name,
        (c: JsonObject) => (accepts(k, c[k.name]) ? c[k.name] : undefined),
      ]),
    ),
    effectTests: strategy.knobs.map((k) => k.effectTest),
  };
}

/** The first knob of `knobs` that `strategy` does not declare, or whose value its schema refuses. */
export function knobIssue(
  strategy: Pick<StrategyDeclaration, "id" | "knobs">,
  knobs: Readonly<Record<string, unknown>>,
): Refusal | undefined {
  for (const [name, value] of Object.entries(knobs)) {
    const knob = strategy.knobs.find((k) => k.name === name);
    if (!knob) {
      return refusal("knob_unknown", `${strategy.id} declares no knob ${name}`, ["knobs", name]);
    }
    if (!accepts(knob, value)) {
      return refusal("knob_value_invalid", `${name}'s schema refuses the value`, ["knobs", name]);
    }
  }
  return undefined;
}

/** The knob values `strategy` runs with, each read through its registered reader; a refused knob throws `RefusedError`. */
export function readStrategyKnobs(
  strategy: Pick<StrategyDeclaration, "id" | "knobs">,
  knobs: Readonly<Record<string, unknown>> = {},
): JsonObject {
  const issue = knobIssue(strategy, knobs);
  if (issue) {
    throw new RefusedError(PART, issue);
  }
  return readKnobs(knobRegistration(strategy), knobs as JsonObject);
}
