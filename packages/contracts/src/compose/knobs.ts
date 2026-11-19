/**
 * Knob readers and the schema/runtime parity check (SD-053; REQ-KRN-215, REQ-SCOPE-304; K7 §5.6, U1
 * §5.3 rule 1). A part declares each configurable field as a `KnobSpec` and registers, beside it, the
 * reader its code reads the field through, and the effect tests its kit runs. Reading the
 * configuration only through `readKnobs` makes the registered readers the part's runtime path, so the
 * parity check over a registration is a check of what runs. Pure functions over data: a part that
 * only provides components needs nothing but `contracts` (REQ-KRN-204).
 */
import { ContractViolation } from "../errors.js";
import type { Issue, KnobSpec } from "../generated/types.js";
import type { JsonObject, JsonValue } from "../json.js";

/** How a part's code reads one knob from its configuration: its value, or `undefined` when the configuration does not set it. */
export type KnobReader = (config: JsonObject) => JsonValue | undefined;

/** One part's (or one component's) knobs: each declaration, the reader registered for it, and the effect-test ids its kit runs. */
export interface KnobRegistration {
  readonly knobs: readonly KnobSpec[];
  readonly readers: Readonly<Record<string, KnobReader>>;
  readonly effectTests: readonly string[];
}

/** The parity check's issue codes, a closed list. */
export const KNOB_PARITY_CODES = [
  "knob_reader_missing",
  "knob_reader_undeclared",
  "knob_effect_test_missing",
] as const;

/**
 * The schema/runtime parity check: an issue for each declared knob with no registered reader or whose
 * effect test the kit does not run, and for each reader registered for no declared knob (a field read
 * at runtime that no schema declares). Empty when the declarations and the runtime agree.
 */
export function knobParity(registration: KnobRegistration): Issue[] {
  const { knobs, readers, effectTests } = registration;
  const declared = new Set(knobs.map((k) => k.name));
  const out: Issue[] = [];
  knobs.forEach((k, i) => {
    if (typeof readers[k.name] !== "function" || !Object.hasOwn(readers, k.name)) {
      out.push({
        code: "knob_reader_missing",
        path: ["knobs", i],
        message: "a declared knob has a registered runtime reader",
      });
    }
    if (!effectTests.includes(k.effectTest)) {
      out.push({
        code: "knob_effect_test_missing",
        path: ["knobs", i, "effectTest"],
        message: "a declared knob's effect test is one the kit runs",
      });
    }
  });
  for (const name of Object.keys(readers)) {
    if (!declared.has(name)) {
      out.push({
        code: "knob_reader_undeclared",
        path: ["readers", name],
        message: "a runtime reader reads only a declared knob",
      });
    }
  }
  return out;
}

/**
 * The configuration as the part's code reads it: each declared knob through its registered reader,
 * its declared default where the reader finds no value. Throws `ContractViolation` for a knob with no
 * reader: a registration that fails the parity check is a broken precondition.
 */
export function readKnobs(registration: KnobRegistration, config: JsonObject): JsonObject {
  const out: Record<string, JsonValue> = {};
  for (const k of registration.knobs) {
    const read = Object.hasOwn(registration.readers, k.name)
      ? registration.readers[k.name]
      : undefined;
    if (typeof read !== "function") {
      throw new ContractViolation(
        "contracts/knob_reader_missing",
        "every-knob-has-a-reader",
        "every declared knob has a registered runtime reader",
      );
    }
    const value = read(config);
    out[k.name] = value === undefined ? (k.default as JsonValue) : value;
  }
  return out;
}
