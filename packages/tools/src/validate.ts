/**
 * Validation against a tool's canonical input schema (REQ-KRN-410, -413, -414; SD-136; ADR-235; K3
 * §4.3–§4.4). It runs T2's one validator engine over JSON Schema 2020-12 whatever a provider's strict
 * mode did, and states each failure as an `ArgError`: a JSON pointer with the expected and received
 * kinds, at most five, never the value and never a generic retry string.
 */
import {
  type Issue,
  type JsonSchema,
  type JsonValue,
  type Validate,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import type { ArgError } from "@heniochos/contracts/harness";

/** The most argument errors one rejection carries (REQ-KRN-414). */
export const ARG_ERROR_LIMIT = 5;
type Schema = Record<string, unknown>;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A schema's compiled validator, or undefined when it is no 2020-12 document. */
export type Validators = (schema: JsonSchema) => Validate | undefined;
/** A cache of compiled validators for one call: each schema object compiles once, and nothing outlives the call. */
export function validators(): Validators {
  const compiled = new WeakMap<object, Validate>();
  return (schema) => {
    if (!isRecord(schema)) {
      return undefined;
    }
    let run = compiled.get(schema);
    if (run === undefined) {
      const normal = normalizeSchema(schema);
      if (!normal.ok) {
        return undefined;
      }
      run = validator(normal.value);
      compiled.set(schema, run);
    }
    return run;
  };
}

/** A value's JSON kind, as an error's received side names it; an absent member is `missing`. */
export function jsonKind(value: unknown): string {
  if (value === undefined) {
    return "missing";
  }
  if (value === null || Array.isArray(value)) {
    return value === null ? "null" : "array";
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? "integer" : "number";
  }
  return typeof value;
}
const escape = (s: string | number) => String(s).replaceAll("~", "~0").replaceAll("/", "~1");
/** A JSON pointer to `path`; one past the record's 1,024-character bound names the root instead. */
const pointer = (path: readonly (string | number)[]) => {
  const text = path.map((s) => `/${escape(s)}`).join("");
  return text.length <= 1024 ? text : "";
};

/** The subschema and the value at `path`, through `properties`, `items` and a typed `additionalProperties`. */
function at(schema: unknown, value: unknown, path: readonly (string | number)[]) {
  let s: unknown = schema;
  let v: unknown = value;
  for (const key of path) {
    const props = isRecord(s) && isRecord(s.properties) ? s.properties : {};
    const extra = isRecord(s) && isRecord(s.additionalProperties) ? s.additionalProperties : {};
    const items = isRecord(s) ? s.items : undefined;
    s = typeof key === "number" ? items : (props[key] ?? extra);
    v = isRecord(v) || Array.isArray(v) ? (v as Record<string | number, unknown>)[key] : undefined;
  }
  return { schema: isRecord(s) ? (s as Schema) : {}, value: v };
}
/** The argument errors one validator issue states: one per missing required member, else one for its location. */
function errorsOf(schema: JsonSchema, value: JsonValue, issue: Issue): ArgError[] {
  const here = at(schema, value, issue.path);
  if (issue.code === "required") {
    const required = Array.isArray(here.schema.required) ? (here.schema.required as string[]) : [];
    const present = isRecord(here.value) ? here.value : {};
    return required
      .filter((k) => !(k in present))
      .map((k) => ({
        pointer: pointer([...issue.path, k]),
        expected: "present",
        received: "missing",
      }));
  }
  const types = Array.isArray(here.schema.type) ? here.schema.type : [here.schema.type];
  const expectedOf: Record<string, string> = {
    type: types.filter((t) => typeof t === "string").join("|") || "type",
    false_schema: "absent",
  };
  return [
    {
      pointer: pointer(issue.path),
      expected: expectedOf[issue.code] ?? issue.code,
      received: jsonKind(here.value),
    },
  ];
}

/**
 * The value's argument errors against `schema`, or none when it is valid: deduplicated by pointer and
 * expected kind, in the validator's order, at most `ARG_ERROR_LIMIT`. A schema the engine cannot take
 * states one root error, so such a value is never treated as valid.
 */
export function argErrors(
  schema: JsonSchema,
  value: JsonValue,
  compile: Validators = validators(),
): readonly ArgError[] {
  const run = compile(schema);
  if (run === undefined) {
    return [{ pointer: "", expected: "schema", received: jsonKind(value) }];
  }
  const result = run(value);
  if (result.ok) {
    return [];
  }
  // `additionalProperties` restates the `false_schema` issue at each extra member.
  const issues = result.error.filter((i) => i.code !== "additionalProperties");
  const seen = new Set<string>();
  const out: ArgError[] = [];
  for (const e of issues.flatMap((i) => errorsOf(schema, value, i))) {
    const key = `${e.pointer} ${e.expected}`;
    if (!seen.has(key) && out.length < ARG_ERROR_LIMIT) {
      seen.add(key);
      out.push(e);
    }
  }
  return out.length > 0 ? out : [{ pointer: "", expected: "schema", received: jsonKind(value) }];
}
