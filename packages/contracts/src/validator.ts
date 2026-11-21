/**
 * The one validator engine for schemas of every origin, untrusted ones included (REQ-DX-125;
 * SD-154; ADR-021). It interprets a JSON Schema 2020-12 document keyword by keyword with
 * TypeBox's `typebox/schema` `Check` and `Errors` and never generates code: TypeBox's
 * `Compile`/`Build` path, the only one that evaluates a function body, is never called here. A
 * schema from an unadmitted MCP server or component therefore cannot reach a code-generation path.
 * T3's bounded check for untrusted JSON (REQ-PLAT-226) applies its bounds over this engine rather
 * than building a second one.
 */
import { Check, Errors, Meta } from "typebox/schema";
import { ContractViolation } from "./errors.js";
import type { JsonSchema } from "./json.js";
import { type Issue, type Result, err, ok } from "./result.js";

export const JSON_SCHEMA_2020_12 = "https://json-schema.org/draft/2020-12/schema";

export type Validate = (value: unknown) => Result<unknown, Issue[]>;

type CheckEngine = Parameters<typeof Check>[0];
const metaSchema = (): CheckEngine => Meta[JSON_SCHEMA_2020_12] as unknown as CheckEngine;

/** True when `schema` is a valid JSON Schema 2020-12 document, judged by the same engine against the 2020-12 meta-schema. */
export function isSchema2020(schema: unknown): boolean {
  if ((typeof schema !== "object" || schema === null) && typeof schema !== "boolean") {
    return false;
  }
  try {
    return Check(metaSchema(), schema);
  } catch {
    return false; // a structure the engine cannot walk (a cycle, say) is no schema document
  }
}

/** A JSON Pointer instance path to path segments: indexes where the value holds an array there. */
function segments(pointer: string, value: unknown): (string | number)[] {
  if (pointer === "") {
    return [];
  }
  const out: (string | number)[] = [];
  let at: unknown = value;
  for (const raw of pointer.slice(1).split("/")) {
    const key = raw.replaceAll("~1", "/").replaceAll("~0", "~");
    const index = Array.isArray(at) && /^(0|[1-9][0-9]*)$/u.test(key) ? Number(key) : key;
    out.push(index);
    at =
      at !== null && typeof at === "object"
        ? (at as Record<string | number, unknown>)[index]
        : undefined;
  }
  return out;
}

/**
 * A validating function for a normalised schema (see `normalizeSchema`). It is total: an invalid
 * value, or one the schema cannot be evaluated against, yields issues that name the failed keyword
 * and its location, never the value. Throws `ContractViolation` when `schema` is not a valid
 * 2020-12 document: normalise first.
 */
export function validator(schema: JsonSchema): Validate {
  if (!isSchema2020(schema)) {
    throw new ContractViolation(
      "contracts/schema_invalid",
      "validator-takes-a-normalised-schema",
      "the validator takes a valid JSON Schema 2020-12 document; normalise it first",
    );
  }
  const s = schema as unknown as CheckEngine;
  return (value) => {
    try {
      if (Check(s, value)) {
        return ok(value);
      }
      const issues = Errors(s, value)[1].map((e) => {
        const path = segments(e.instancePath, value);
        // TypeBox reports a `false` subschema (additionalProperties: false, say) as keyword "boolean".
        return e.keyword === "boolean"
          ? { code: "false_schema", path, message: "no value is allowed here" }
          : { code: e.keyword, path, message: `the value fails the ${e.keyword} keyword` };
      });
      return err(
        issues.length > 0
          ? issues
          : [{ code: "schema", path: [], message: "the value fails the schema" }],
      );
    } catch {
      // A degenerate schema (an unproductive $ref cycle, say) exhausts the engine; the result stays a value.
      return err([
        {
          code: "schema_unevaluable",
          path: [],
          message: "the schema cannot be evaluated against the value",
        },
      ]);
    }
  };
}
