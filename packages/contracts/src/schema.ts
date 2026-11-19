/**
 * Schemas supplied by adopters (REQ-DX-124; SD-154; ADR-021; U1 C3). A public API accepts a raw
 * JSON Schema or any `StandardJSONSchemaV1` object and normalises it once, at registration, to a
 * plain JSON Schema 2020-12 document. From then on the normalised form is the canonical schema:
 * what is validated, digested and recorded. The adopter's object is never recorded, and Heniochos
 * depends on no schema library.
 */
import { type Refusal, refusal } from "./errors.js";
import { type JsonSchema, checkIJson } from "./json.js";
import { type Result, err, ok } from "./result.js";
import type { StandardJSONSchemaV1 } from "./standard-schema.js";
import { JSON_SCHEMA_2020_12, isSchema2020 } from "./validator.js";

export type SchemaInput = JsonSchema | boolean | StandardJSONSchemaV1;

const unconvertible = (
  reason: string,
  path?: readonly (string | number)[],
): Result<never, Refusal> => err(refusal("schema_unconvertible", reason, path));

const deepFreeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null) {
    for (const child of Object.values(v)) {
      deepFreeze(child);
    }
    Object.freeze(v);
  }
  return v;
};

/**
 * Normalises an adopter schema to a frozen, plain JSON Schema 2020-12 document carrying `$schema`.
 * A `StandardJSONSchemaV1` object converts through `~standard.jsonSchema.input({ target:
 * 'draft-2020-12' })`. Refuses `schema_unconvertible` when there is no converter, the converter
 * throws, the result is not I-JSON, it declares another dialect, or it is not a valid 2020-12
 * document. Draft-07 and older dialects are refused, not translated (ADR-021).
 */
export function normalizeSchema(input: SchemaInput): Result<JsonSchema, Refusal> {
  let raw: unknown = input;
  if (typeof input === "boolean") {
    raw = input ? {} : { not: {} };
  } else if (typeof input === "object" && input !== null && "~standard" in input) {
    const props = (input as { readonly "~standard": unknown })[
      "~standard"
    ] as Partial<StandardJSONSchemaV1.Props> | null;
    const converter = props?.jsonSchema;
    if (props?.version !== 1 || typeof converter?.input !== "function") {
      return unconvertible("the schema offers no Standard JSON Schema converter");
    }
    try {
      raw = converter.input({ target: "draft-2020-12" });
    } catch {
      return unconvertible("the schema's converter cannot produce draft-2020-12");
    }
  }
  const json = checkIJson(raw);
  if (!json.ok) {
    return unconvertible("the schema is not I-JSON data", json.error[0]?.path);
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return unconvertible("a JSON Schema document is an object or a boolean");
  }
  const { $schema: dialect, ...body } = structuredClone(raw) as Record<string, unknown>;
  if (
    dialect !== undefined &&
    dialect !== JSON_SCHEMA_2020_12 &&
    dialect !== `${JSON_SCHEMA_2020_12}#`
  ) {
    return unconvertible("the schema declares a dialect other than JSON Schema 2020-12", [
      "$schema",
    ]);
  }
  const schema = { $schema: JSON_SCHEMA_2020_12, ...body };
  if (!isSchema2020(schema)) {
    return unconvertible("the schema is not a valid JSON Schema 2020-12 document");
  }
  return ok(deepFreeze(schema) as JsonSchema);
}
