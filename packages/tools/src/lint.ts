/**
 * The tool-schema lint (REQ-ARCH-1400; SR-16; O1 synthesis Appendix B.4). It warns where a tool input
 * schema places type constraints inside `oneOf` branches, because a branch that does not match does
 * not enforce them, and recommends declaring them in root-level `properties`. Branches that only name
 * `required` members (the discriminated form over root-level properties) pass. A warning, never a refusal.
 */
import type { Issue, JsonValue } from "@heniochos/contracts";

/** Keywords that constrain a value; inside a `oneOf` branch they bind only when that branch matches. */
const CONSTRAINTS: readonly string[] = Object.freeze([
  "type",
  "properties",
  "patternProperties",
  "additionalProperties",
  "items",
  "prefixItems",
  "enum",
  "const",
  "format",
  "pattern",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
]);
/** Where a schema nests further schemas, by keyword: a map of schemas, a list, or one. */
const NESTED = {
  map: ["properties", "patternProperties", "$defs"],
  list: ["anyOf", "allOf", "oneOf", "prefixItems"],
  one: ["items", "additionalProperties", "not"],
} as const;
const isObject = (v: unknown): v is Record<string, JsonValue> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The lint's warnings for `schema`, each at the branch's path, in document order; empty for a schema with no constrained `oneOf` branch. */
export function lintToolSchema(schema: unknown, path: readonly (string | number)[] = []): Issue[] {
  if (!isObject(schema)) {
    return [];
  }
  const out: Issue[] = [];
  const branches = schema.oneOf;
  if (Array.isArray(branches)) {
    branches.forEach((b, i) => {
      if (isObject(b) && Object.keys(b).some((k) => CONSTRAINTS.includes(k))) {
        out.push({
          code: "oneof_branch_constraint",
          path: [...path, "oneOf", i],
          message:
            "a oneOf branch holds type constraints, which a branch that does not match never enforces; declare them in root-level properties and keep only required members in the branches",
        });
      }
    });
  }
  for (const k of NESTED.map) {
    if (isObject(schema[k])) {
      for (const [name, s] of Object.entries(schema[k] as Record<string, JsonValue>)) {
        out.push(...lintToolSchema(s, [...path, k, name]));
      }
    }
  }
  for (const k of NESTED.list) {
    if (Array.isArray(schema[k])) {
      (schema[k] as JsonValue[]).forEach((s, i) => out.push(...lintToolSchema(s, [...path, k, i])));
    }
  }
  for (const k of NESTED.one) {
    out.push(...lintToolSchema(schema[k], [...path, k]));
  }
  return out;
}
