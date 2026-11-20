/**
 * The final-output pipeline (REQ-KRN-416, REQ-SCOPE-306; SD-137; ADR-236; K3 §9.3, K1 §5.9). A declared
 * final output, by native structured output or by the `submit` tool, passes the same parse, validate,
 * repair and strict stages as a tool call's arguments, under K1's repair bound: with no repair
 * attempt left, nothing is repaired. An output whose response stopped at `max_tokens` is `truncated`:
 * never parsed, repaired or accepted. `createOutputCheck` returns the kernel's `OutputCheck` shape
 * (`(schema, response) => Promise<FinalOutput>`), so the composition binds it as it is (D-T65-5).
 * Well-typed is not accepted: acceptance stays the validators'.
 */
import {
  type ContentRef,
  type JsonSchema,
  type JsonValue,
  RefusedError,
  type SchemaRef,
} from "@heniochos/contracts";
import type { ArgError, FinalOutput } from "@heniochos/contracts/harness";
import type { ModelEvent } from "@heniochos/contracts/model";
import { PART, refuse } from "./kinds.js";
import { DEFAULT_REPAIRS, schemaRepair, syntaxRepair } from "./repair.js";
import { strictRepresentable } from "./surface.js";
import { argErrors, validators } from "./validate.js";

export interface OutputCheckDeps {
  /** The declared final-output schema the execution envelope's `validation.finalOutput` names; undefined is a seam fault. */
  readonly schema: (ref: SchemaRef) => JsonSchema | undefined;
  /** Stores a valid result as content in the run's erasure scope. */
  readonly store: (result: JsonValue) => Promise<ContentRef>;
  /** K1's `validation.maxRepairAttempts`: at 0 no repair runs, so a repairable output stays invalid. */
  readonly maxRepairAttempts: number;
  /** The `submit` tool's surface name when the profile chose the tool route; its call carries the output. Default `submit`. */
  readonly submit?: string;
  /** The enabled repair rules, each removable; default every rule but the model repair. */
  readonly rules?: readonly string[];
  /** The provider's strict echo for this response, when the model part reports one: `false` is a downgrade (REQ-KRN-417). */
  readonly strictApplied?: (response: readonly ModelEvent[]) => boolean | "unknown";
}
/** The kernel's `OutputCheck` seam, structurally: a declared final output's typing from the response that ends the run. */
export type FinalOutputCheck = (
  schema: SchemaRef,
  response: readonly ModelEvent[],
) => Promise<FinalOutput>;

/** The output's route and its raw text or parsed value, from the response's `submit` call or its text. */
function located(response: readonly ModelEvent[], submit: string) {
  const call = response.find(
    (e): e is Extract<ModelEvent, { type: "tool_call" }> =>
      e.type === "tool_call" && e.name === submit,
  );
  if (call !== undefined) {
    const parsed = "malformed" in call.parsed ? undefined : (call.parsed as JsonValue);
    return { route: "submit" as const, text: call.argumentsJson, parsed };
  }
  const text = response.flatMap((e) => (e.type === "text_delta" ? [e.delta] : [])).join("");
  return { route: "native" as const, text, parsed: undefined };
}
/** The text as JSON, or after the enabled syntactic rules when it does not parse. */
function parsedOutput(text: string, rules: readonly string[]) {
  try {
    return { value: JSON.parse(text) as JsonValue, applied: [] as readonly string[] };
  } catch {
    // Unparseable output goes to the syntactic rules, which never run on text that parses.
    return syntaxRepair(text, rules);
  }
}

/**
 * The final-output check for one run: route, truncation, parse, validate, repair while the bound
 * allows, strict re-validation, then the result stored. `strict` reads `unrepresentable` for a schema
 * outside the strict subset, `downgraded` when the provider's echo says so, and otherwise `enforced`:
 * Heniochos's own strict stage enforced the schema, whatever the provider did (REQ-KRN-413).
 */
export function createOutputCheck(deps: OutputCheckDeps): FinalOutputCheck {
  const submit = deps.submit ?? "submit";
  return async (ref, response) => {
    const { route, text, parsed } = located(response, submit);
    const finish = response.find((e) => e.type === "finish");
    if (finish?.type === "finish" && finish.stop === "max_tokens") {
      return { kind: "truncated", route };
    }
    const schema = deps.schema(ref);
    if (schema === undefined) {
      throw new RefusedError(
        PART,
        refuse("tool_schema_invalid", `no final-output schema ${ref.id}`),
      );
    }
    const rules = deps.maxRepairAttempts > 0 ? (deps.rules ?? DEFAULT_REPAIRS) : [];
    const read = parsed === undefined ? parsedOutput(text, rules) : { value: parsed, applied: [] };
    const invalid = (
      rejection: "unparseable" | "invalid_arguments",
      errors: readonly ArgError[],
      repairs: readonly string[],
    ): FinalOutput => ({ kind: "invalid", route, rejection, errors, repairs });
    if (read === undefined) {
      return invalid("unparseable", [{ pointer: "", expected: "json", received: "text" }], []);
    }
    const compile = validators();
    let value = read.value;
    const repairs = [...read.applied];
    if (argErrors(schema, value, compile).length > 0) {
      const repaired = schemaRepair(schema, value, rules, compile);
      value = repaired.value;
      repairs.push(...repaired.applied);
    }
    const errors = argErrors(schema, value, compile);
    if (errors.length > 0) {
      return invalid("invalid_arguments", errors, repairs);
    }
    const echo = deps.strictApplied?.(response);
    const strict = !strictRepresentable(schema)
      ? "unrepresentable"
      : echo === false
        ? "downgraded"
        : "enforced";
    return { kind: "valid", route, result: await deps.store(value), repairs, strict };
  };
}
