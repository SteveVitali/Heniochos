/**
 * The bounded check for untrusted JSON (REQ-PLAT-226; L3 F5; ADR-024). It applies bounds over the
 * one code-free validator engine (`validator`, SD-154; ADR-021) and declares no engine of its own,
 * so it never generates code. Both the schema and the value are untrusted: each is walked within
 * the bounds and must be plain JSON data before the engine sees it. The check takes no executable
 * extension and no callback: a schema carrying a function or a `~`-prefixed extension key (TypeBox's
 * refinements and codecs) is refused, and `format` is an annotation, JSON Schema 2020-12's default,
 * so no format function from any registry takes part. Every refusal is a typed value.
 */
import { ContractViolation, type Refusal, refusal } from "./errors.js";
import type { Issue } from "./generated/types.js";
import type { JsonSchema, JsonValue } from "./json.js";
import { type Result, err, ok } from "./result.js";
import { normalizeSchema } from "./schema.js";
import { validator } from "./validator.js";

export interface CheckBounds {
  /** Deepest nesting of arrays and objects, the root at depth 0. */
  readonly maxDepth: number;
  /** Most values in one input, every array element, member value and the root counted. */
  readonly maxNodes: number;
  /** Longest string or member name, in UTF-16 code units. */
  readonly maxStringLength: number;
}

export const DEFAULT_CHECK_BOUNDS: CheckBounds = Object.freeze({
  maxDepth: 64,
  maxNodes: 100_000,
  maxStringLength: 1_048_576,
});
const CEILING: CheckBounds = Object.freeze({
  maxDepth: 1024,
  maxNodes: 10_000_000,
  maxStringLength: 268_435_456,
});

/** A check fails by refusal (an input over its bounds or not plain JSON) or by the value being invalid. */
export type CheckFailure =
  Refusal | { readonly kind: "invalid"; readonly issues: readonly Issue[] };

function bounded(given: Partial<CheckBounds> | undefined): CheckBounds {
  if (given === undefined) {
    return DEFAULT_CHECK_BOUNDS;
  }
  const out: Record<string, number> = { ...DEFAULT_CHECK_BOUNDS };
  for (const [key, v] of Object.entries(given)) {
    const ceiling = (CEILING as unknown as Record<string, number>)[key];
    if (
      ceiling === undefined ||
      !Number.isSafeInteger(v) ||
      (v as number) < 1 ||
      (v as number) > ceiling
    ) {
      throw new ContractViolation(
        "contracts/check_bounds_invalid",
        "check-bounds-are-plain-integers",
        "check bounds are known keys holding positive integers within their ceilings",
      );
    }
    out[key] = v as number;
  }
  return out as unknown as CheckBounds;
}

/** Walks `input` within `b`; the first violation as a refusal under `where`, or null. */
function walk(input: unknown, b: CheckBounds, where: "schema" | "value"): Refusal | null {
  let nodes = 0;
  const visit = (v: unknown, path: (string | number)[]): Refusal | null => {
    if (++nodes > b.maxNodes) {
      return refusal(
        `${where}_too_large`,
        `the ${where} holds more values than the check allows`,
        path,
      );
    }
    if (typeof v === "string") {
      return v.length > b.maxStringLength
        ? refusal(
            `${where}_string_too_long`,
            `a string in the ${where} is longer than the check allows`,
            path,
          )
        : null;
    }
    if (typeof v === "boolean" || v === null || (typeof v === "number" && Number.isFinite(v))) {
      return null;
    }
    if (typeof v !== "object") {
      return refusal(`${where}_not_json`, `the ${where} holds a value that is not JSON data`, path);
    }
    if (path.length >= b.maxDepth) {
      return refusal(`${where}_too_deep`, `the ${where} nests deeper than the check allows`, path);
    }
    const proto: unknown = Object.getPrototypeOf(v);
    if (
      (Array.isArray(v)
        ? proto !== Array.prototype
        : proto !== Object.prototype && proto !== null) ||
      Object.getOwnPropertySymbols(v).length > 0
    ) {
      return refusal(
        `${where}_not_json`,
        `the ${where} holds a value that is not plain JSON data`,
        path,
      );
    }
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) {
        const r =
          i in v
            ? visit(v[i], [...path, i])
            : refusal(`${where}_not_json`, `the ${where} holds an array hole`, [...path, i]);
        if (r) {
          return r;
        }
      }
      return null;
    }
    for (const [key, child] of Object.entries(v)) {
      if (key.length > b.maxStringLength) {
        return refusal(
          `${where}_string_too_long`,
          `a member name in the ${where} is longer than the check allows`,
          path,
        );
      }
      if (where === "schema" && key.startsWith("~")) {
        return refusal(
          "schema_extension_refused",
          "the schema carries an executable extension key",
          [...path, key],
        );
      }
      const r = visit(child, [...path, key]);
      if (r) {
        return r;
      }
    }
    return null;
  };
  return visit(input, []);
}

// Keywords whose value is one subschema, a map of subschemas, or a list of subschemas (2020-12).
const ONE = new Set([
  "additionalProperties",
  "unevaluatedProperties",
  "items",
  "additionalItems",
  "unevaluatedItems",
  "contains",
  "propertyNames",
  "not",
  "if",
  "then",
  "else",
  "contentSchema",
]);
const MAP = new Set([
  "properties",
  "patternProperties",
  "$defs",
  "definitions",
  "dependentSchemas",
  "dependencies",
]);
const LIST = new Set(["allOf", "anyOf", "oneOf", "prefixItems"]);

/** A copy of an already-walked schema without `format` assertions; `format` stays an annotation. */
function annotationOnly(s: unknown): unknown {
  if (s === null || typeof s !== "object" || Array.isArray(s)) {
    return s;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s as Record<string, unknown>)) {
    if (k === "format") {
      continue;
    }
    if (ONE.has(k)) {
      out[k] = Array.isArray(v) ? v.map(annotationOnly) : annotationOnly(v);
    } else if (MAP.has(k) && v !== null && typeof v === "object") {
      out[k] = Object.fromEntries(Object.entries(v).map(([n, sub]) => [n, annotationOnly(sub)]));
    } else if (LIST.has(k) && Array.isArray(v)) {
      out[k] = v.map(annotationOnly);
    } else {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Checks untrusted `value` against untrusted `schema` within `bounds` (each defaulting to
 * `DEFAULT_CHECK_BOUNDS`). Refuses an input over a bound or not plain JSON data, a schema with an
 * extension key, and a schema that is not a valid JSON Schema 2020-12 document; otherwise returns
 * the value, or the engine's issues. Throws `ContractViolation` only for invalid `bounds`, which
 * come from the caller, not the untrusted input.
 */
export function check(
  schema: unknown,
  value: unknown,
  bounds?: Partial<CheckBounds>,
): Result<JsonValue, CheckFailure> {
  const b = bounded(bounds);
  const refused = walk(schema, b, "schema") ?? walk(value, b, "value");
  if (refused) {
    return err(refused);
  }
  const normalized = normalizeSchema(annotationOnly(schema) as JsonSchema | boolean);
  if (!normalized.ok) {
    return err(
      refusal(
        "schema_invalid",
        "the schema is not a valid JSON Schema 2020-12 document",
        normalized.error.path,
      ),
    );
  }
  const r = validator(normalized.value)(value);
  return r.ok ? ok(value as JsonValue) : err({ kind: "invalid", issues: r.error });
}
