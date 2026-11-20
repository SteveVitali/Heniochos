/**
 * The named repair rules (REQ-KRN-410, -411, REQ-POS-104, -507; SD-136; ADR-235; K3 §4.3). Each rule
 * is a named, versioned transform under the set `heniochos/repair-rules@1`, recorded by its id
 * (`<name>@<version>`) wherever it applies, and removable one at a time: a call runs only the rules
 * both its run and its tool enable. Syntactic rules run only on unparseable text. Schema-guided rules
 * run only after a validation failure, only at a location whose subschema admits exactly one reading
 * and whose value is invalid there, and an ambiguous repair keeps the original value.
 */
import type { JsonSchema, JsonValue } from "@heniochos/contracts";
import { type Validators, validators } from "./validate.js";

/** The stage a rule belongs to: name resolution, parse, schema-guided repair, or the opt-in model repair. */
export type RepairStage = "name" | "syntax" | "schema" | "model";
/** One rule: its recorded id, its stage and its K3 §4.3 design letter. */
export interface RepairRule {
  readonly id: string;
  readonly stage: RepairStage;
  readonly design: string;
}
/** The rule set every recorded rule id belongs to. */
export const REPAIR_RULE_SET = "heniochos/repair-rules@1";
const rule = (id: string, stage: RepairStage, design: string): RepairRule =>
  Object.freeze({ id, stage, design });
/** K3 §4.3's rules N1–N3, S1–S4 and R1–R7, and the opt-in model repair, in the order each stage runs them. */
export const REPAIR_RULES: readonly RepairRule[] = Object.freeze([
  rule("case-fold@1", "name", "N1"),
  rule("dialect-prefix@1", "name", "N2"),
  rule("alias@1", "name", "N3"),
  rule("unwrap@1", "syntax", "S4"),
  rule("trailing-comma@1", "syntax", "S1"),
  rule("control-character@1", "syntax", "S2"),
  rule("double-encoding@1", "syntax", "S3"),
  rule("stringified-structure@1", "schema", "R1"),
  rule("scalar-string@1", "schema", "R2"),
  rule("empty-optional@1", "schema", "R3"),
  rule("scalar-to-array@1", "schema", "R4"),
  rule("extra-property@1", "schema", "R5"),
  rule("enum-case@1", "schema", "R6"),
  rule("dictionary-values@1", "schema", "R7"),
  rule("model-repair@1", "model", "model"),
]);
/** The default chain: every rule but the model repair, which is opt-in (K3 §4.2). */
export const DEFAULT_REPAIRS: readonly string[] = Object.freeze(
  REPAIR_RULES.filter((r) => r.stage !== "model").map((r) => r.id),
);

type JsonRecord = Record<string, JsonValue>;
type Schema = Record<string, unknown>;
const isRecord = (v: unknown): v is JsonRecord =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const parse = (text: string): { readonly value: JsonValue } | undefined => {
  try {
    return { value: JSON.parse(text) as JsonValue };
  } catch {
    // Unparseable text is the case under repair, not a fault.
    return undefined;
  }
};

/** `text` with each character outside an escape passed to `edit`, which knows whether it sits inside a string. */
function rewrite(
  text: string,
  edit: (ch: string, inString: boolean, at: number) => string,
): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i);
    if (inString && ch === "\\") {
      out += ch + text.charAt(i + 1);
      i += 1;
      continue;
    }
    out += ch === '"' ? ch : edit(ch, inString, i);
    inString = ch === '"' ? !inString : inString;
  }
  return out;
}
/** The text inside a code fence, or from the first `{` to the last `}` (S4). */
const unwrap = (text: string): string => {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/u.exec(text);
  const inner = fenced?.[1] ?? text;
  const start = inner.indexOf("{");
  const end = inner.lastIndexOf("}");
  return start >= 0 && end > start ? inner.slice(start, end + 1) : inner;
};
/** Whether only whitespace stands between `at` and the next closing bracket. */
const closesAfter = (text: string, at: number): boolean => {
  const closer = /\s*[}\]]/uy;
  closer.lastIndex = at;
  return closer.test(text);
};
const SYNTAX: Readonly<Record<string, (text: string) => string>> = {
  "unwrap@1": unwrap,
  "trailing-comma@1": (text) =>
    rewrite(text, (ch, inString, at) =>
      !inString && ch === "," && closesAfter(text, at + 1) ? "" : ch,
    ),
  "control-character@1": (text) =>
    rewrite(text, (ch, inString) =>
      inString && ch.charCodeAt(0) < 0x20
        ? `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`
        : ch,
    ),
};

/**
 * The value of unparseable argument text after the enabled syntactic rules, in K3's order, each kept
 * only if it changed the text; then one level of double encoding (S3). Undefined when no enabled rule
 * yields one JSON object.
 */
export function syntaxRepair(
  text: string,
  enabled: readonly string[],
): { readonly value: JsonRecord; readonly applied: readonly string[] } | undefined {
  const applied: string[] = [];
  let current = text;
  let parsed = parse(current);
  for (const [id, fix] of Object.entries(SYNTAX)) {
    if (parsed !== undefined || !enabled.includes(id)) {
      continue;
    }
    const next = fix(current);
    if (next !== current) {
      applied.push(id);
      current = next;
      parsed = parse(current);
    }
  }
  if (typeof parsed?.value === "string" && enabled.includes("double-encoding@1")) {
    applied.push("double-encoding@1");
    parsed = parse(parsed.value);
  }
  return isRecord(parsed?.value) ? { value: parsed.value, applied } : undefined;
}

const COMPOSITION = ["anyOf", "oneOf", "allOf", "not", "if", "$ref", "$dynamicRef"];
/** Whether `value` is valid against the subschema; one the engine cannot take reads as valid, so nothing is repaired there. */
function holds(schema: Schema, value: JsonValue, compile: Validators): boolean {
  const run = compile(schema as JsonSchema);
  return run === undefined || run(value).ok;
}
/** The subschema's one type, or undefined when it admits more than one reading. */
const single = (schema: Schema): string | undefined => {
  if (COMPOSITION.some((k) => k in schema)) {
    return undefined;
  }
  const types = Array.isArray(schema.type) ? (schema.type as unknown[]) : [schema.type];
  return types.length === 1 && typeof types[0] === "string" ? types[0] : undefined;
};
/** Levenshtein distance, for R5's misspelling rule and the nearest-name list. */
export function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      next.push(Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, (row[j - 1] ?? 0) + cost));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

/** JSON's number grammar, so a numeric string has exactly one reading. */
const NUMBER = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/u;
/** A numeric or boolean string read as the one scalar type its subschema names (R2's reading), or undefined. */
function scalarOf(value: string, type: string | undefined): JsonValue | undefined {
  if ((type === "number" || type === "integer") && NUMBER.test(value)) {
    const number = Number(value);
    const fits = type === "integer" ? Number.isSafeInteger(number) : Number.isFinite(number);
    return fits ? number : undefined;
  }
  if (type === "boolean" && (value === "true" || value === "false")) {
    return value === "true";
  }
  return undefined;
}

interface Walk {
  readonly enabled: readonly string[];
  readonly applied: Set<string>;
  readonly compile: Validators;
}
/** The rule's result, recorded when the rule is enabled and gave one; otherwise undefined and nothing recorded. */
function apply(walk: Walk, id: string, result: JsonValue | undefined): JsonValue | undefined {
  if (result === undefined || !walk.enabled.includes(id)) {
    return undefined;
  }
  walk.applied.add(id);
  return result;
}
/** A string read as the structure (R1) or scalar (R2) its subschema's one type names, or undefined. */
function fromString(value: string, type: string, walk: Walk): JsonValue | undefined {
  if (type === "object" || type === "array") {
    const parsed = parse(value)?.value;
    const matches = type === "array" ? Array.isArray(parsed) : isRecord(parsed);
    return apply(walk, "stringified-structure@1", matches ? parsed : undefined);
  }
  return apply(walk, "scalar-string@1", scalarOf(value, type));
}
/** An enum value that differs only in case from exactly one declared value (R6); two such values are ambiguous. */
function enumCase(schema: Schema, value: JsonValue, walk: Walk): JsonValue | undefined {
  if (!Array.isArray(schema.enum) || typeof value !== "string") {
    return undefined;
  }
  const hits = schema.enum.filter(
    (e): e is string => typeof e === "string" && e.toLowerCase() === value.toLowerCase(),
  );
  return apply(walk, "enum-case@1", hits.length === 1 ? hits[0] : undefined);
}
/** An undeclared member: dropped from a closed object unless it may be a misspelling (R5), or a typed dictionary's value coerced (R7). */
function undeclared(
  schema: Schema,
  member: JsonValue,
  nearMiss: boolean,
  walk: Walk,
): JsonValue | undefined {
  if (schema.additionalProperties === false) {
    const dropped = nearMiss ? undefined : apply(walk, "extra-property@1", member);
    return dropped === undefined ? member : undefined;
  }
  const dictionary = isRecord(schema.additionalProperties) ? schema.additionalProperties : {};
  const coerced =
    typeof member === "string" && !holds(dictionary, member, walk.compile)
      ? scalarOf(member, single(dictionary))
      : undefined;
  return apply(walk, "dictionary-values@1", coerced) ?? member;
}
/** An object's members repaired: R3, R5 and R7 at this object, and each declared member against its subschema. */
function repairObject(schema: Schema, value: JsonRecord, walk: Walk): JsonRecord {
  const props = isRecord(schema.properties) ? (schema.properties as Record<string, Schema>) : {};
  const required = Array.isArray(schema.required) ? (schema.required as unknown[]) : [];
  const extra = Object.keys(value).filter((k) => !(k in props));
  const nearMiss = extra.some((k) => Object.keys(props).some((p) => editDistance(k, p) <= 2));
  const out: JsonRecord = {};
  for (const [key, member] of Object.entries(value)) {
    const sub = props[key];
    if (sub === undefined) {
      const kept = undeclared(schema, member, nearMiss, walk);
      if (kept !== undefined) {
        out[key] = kept;
      }
      continue;
    }
    const isEmpty = member === null || (isRecord(member) && Object.keys(member).length === 0);
    const omit = !required.includes(key) && isEmpty && !holds(sub, member, walk.compile);
    if (apply(walk, "empty-optional@1", omit ? member : undefined) === undefined) {
      out[key] = repairValue(sub, member, walk);
    }
  }
  return out;
}
/** `value` repaired against `schema` where it is invalid and the schema admits one reading; otherwise `value` itself. */
function repairValue(schema: Schema, value: JsonValue, walk: Walk): JsonValue {
  if (holds(schema, value, walk.compile)) {
    return value;
  }
  const type = single(schema);
  const fromEnum = enumCase(schema, value, walk);
  if (fromEnum !== undefined || type === undefined) {
    return fromEnum ?? value;
  }
  const current = (typeof value === "string" ? fromString(value, type, walk) : undefined) ?? value;
  const items = isRecord(schema.items) ? (schema.items as Schema) : undefined;
  if (type === "array" && items !== undefined) {
    const isScalar = current === null || typeof current !== "object";
    const wrapped = isScalar && single(items) !== undefined ? [current] : undefined;
    const list = apply(walk, "scalar-to-array@1", wrapped) ?? current;
    return Array.isArray(list) ? list.map((v: JsonValue) => repairValue(items, v, walk)) : list;
  }
  return type === "object" && isRecord(current) ? repairObject(schema, current, walk) : current;
}

/**
 * The schema-guided repair of a value that failed validation (stage 4): the enabled rules R1–R7 over
 * `schema`, each applied only where it admits one reading. The rules applied are listed in K3's order.
 */
export function schemaRepair(
  schema: JsonSchema,
  value: JsonValue,
  enabled: readonly string[],
  compile: Validators = validators(),
): { readonly value: JsonValue; readonly applied: readonly string[] } {
  const walk: Walk = { enabled, applied: new Set(), compile };
  const repaired = isRecord(schema) ? repairValue(schema, value, walk) : value;
  const applied = REPAIR_RULES.filter((r) => walk.applied.has(r.id)).map((r) => r.id);
  return { value: repaired, applied };
}
