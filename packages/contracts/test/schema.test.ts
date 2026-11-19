// AC10 (REQ-DX-124): adopter schemas normalise once, at registration, to JSON Schema 2020-12, and
// only the normalised form is recorded. AC11 (REQ-DX-125): the one validator engine. AC12
// (REQ-DX-133): the I-JSON boundary check.
import type {
  StandardJSONSchemaV1 as UpstreamJSONSchema,
  StandardSchemaV1 as UpstreamSchema,
  StandardTypedV1 as UpstreamTyped,
} from "@standard-schema/spec";
import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  ContractViolation,
  JSON_SCHEMA_2020_12,
  type JsonSchema,
  type SchemaInput,
  type StandardJSONSchemaV1,
  type StandardSchemaV1,
  type StandardTypedV1,
  checkIJson,
  isSchema2020,
  normalizeSchema,
  unwrap,
  validator,
} from "../src/index.js";

const RAW = {
  type: "object",
  properties: { path: { type: "string" }, depth: { type: "integer", minimum: 0 } },
  required: ["path"],
  additionalProperties: false,
} as const;

/** A Standard JSON Schema object as a schema library would supply it. */
const standard = (
  convert: (o: StandardJSONSchemaV1.Options) => Record<string, unknown>,
): StandardJSONSchemaV1 & { readonly calls: string[] } => {
  const calls: string[] = [];
  return {
    calls,
    "~standard": {
      version: 1,
      vendor: "fixture",
      jsonSchema: { input: (o) => (calls.push(o.target), convert(o)), output: convert },
    },
  };
};

/** A reference registry: records only what normalisation returns. */
function registry() {
  const recorded: JsonSchema[] = [];
  return {
    recorded,
    register: (s: SchemaInput) => {
      const n = normalizeSchema(s);
      if (n.ok) {
        recorded.push(n.value);
      }
      return n;
    },
  };
}

describe("adopter schemas (REQ-DX-124)", () => {
  it("normalises a raw JSON Schema and a StandardJSONSchemaV1 schema to the same 2020-12 document, recording only that", () => {
    const reg = registry();
    const lib = standard(() => ({ $schema: `${JSON_SCHEMA_2020_12}#`, ...RAW }));
    expect(reg.register(RAW).ok && reg.register(lib).ok).toBe(true);
    expect(lib.calls).toEqual(["draft-2020-12"]);
    expect(reg.recorded).toHaveLength(2);
    for (const s of reg.recorded) {
      expect(s).toEqual({ $schema: JSON_SCHEMA_2020_12, ...RAW });
      expect(Object.isFrozen(s) && Object.isFrozen(s.properties)).toBe(true);
      expect(checkIJson(s).ok).toBe(true);
      expect("~standard" in s).toBe(false);
    }
    expect(reg.recorded[0]).not.toBe(RAW);
    const method = {
      "~standard": {
        version: 1,
        vendor: "v",
        jsonSchema: {
          source: RAW,
          input(this: { source: object }) {
            return this.source;
          },
          output() {
            return {};
          },
        },
      },
    };
    expect(normalizeSchema(method as unknown as SchemaInput)).toEqual({
      ok: true,
      value: { $schema: JSON_SCHEMA_2020_12, ...RAW },
    });
    expect(normalizeSchema(true)).toEqual({ ok: true, value: { $schema: JSON_SCHEMA_2020_12 } });
  });

  it.each([
    [
      "a Standard Schema without a JSON Schema converter",
      { "~standard": { version: 1, vendor: "v", validate: () => ({ value: 1 }) } },
    ],
    [
      "a converter that cannot produce draft-2020-12",
      standard(() => {
        throw new Error("only draft-07");
      }),
    ],
    [
      "a converter returning a non-JSON value",
      standard(() => ({ type: "string", default: new Date(0) })),
    ],
    [
      "a schema declaring draft-07",
      { $schema: "http://json-schema.org/draft-07/schema#", type: "string" },
    ],
    ["a document that is not a valid 2020-12 schema", { type: "objectt" }],
    ["an invalid regular expression", { type: "string", pattern: "(" }],
    ["an array", [] as unknown as JsonSchema],
  ])("refuses %s with schema_unconvertible", (_case, input) => {
    const reg = registry();
    const r = reg.register(input as SchemaInput);
    expect(r).toMatchObject({
      ok: false,
      error: { kind: "refused", code: "schema_unconvertible" },
    });
    expect(reg.recorded).toEqual([]);
  });

  it("vendors the upstream Standard Schema interfaces unchanged (@standard-schema/spec 1.1.0)", () => {
    expectTypeOf<StandardJSONSchemaV1<{ a: string }, number>>().toEqualTypeOf<
      UpstreamJSONSchema<{ a: string }, number>
    >();
    expectTypeOf<StandardSchemaV1<string>>().toEqualTypeOf<UpstreamSchema<string>>();
    expectTypeOf<StandardTypedV1>().toEqualTypeOf<UpstreamTyped>();
    expectTypeOf<StandardJSONSchemaV1.Options>().toEqualTypeOf<UpstreamJSONSchema.Options>();
    const shipped = readFileSync(new URL("../dist/standard-schema.d.ts", import.meta.url), "utf8");
    expect(shipped).toContain("MIT License");
    expect(shipped).toContain("Copyright (c) 2024 Colin McDonnell");
  });
});

describe("the validator engine (REQ-DX-125)", () => {
  const validate = validator(unwrap(normalizeSchema(RAW)));

  it("accepts a valid value and locates every issue without quoting the value", () => {
    expect(validate({ path: "a" })).toEqual({ ok: true, value: { path: "a" } });
    const r = validate({ path: 7, depth: -1, secret: "CAPTURED-9" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.map((i) => [i.code, i.path])).toEqual(
        expect.arrayContaining([
          ["type", ["path"]],
          ["minimum", ["depth"]],
          ["false_schema", ["secret"]],
          ["additionalProperties", []],
        ]),
      );
      expect(JSON.stringify(r.error)).not.toContain("CAPTURED-9");
    }
    const list = validator({
      type: "array",
      items: { type: "object", properties: { "a/b": { type: "integer" } } },
    });
    expect(list([{ "a/b": 1 }, { "a/b": "x" }])).toMatchObject({
      ok: false,
      error: [{ code: "type", path: [1, "a/b"] }],
    });
  });

  it("is total: a degenerate schema yields an issue, not a throw", () => {
    expect(validator({ $ref: "#" })(1)).toMatchObject({
      ok: false,
      error: [{ code: "schema_unevaluable" }],
    });
  });

  it("takes only a valid 2020-12 document, and says so with ContractViolation", () => {
    expect(() => validator({ type: 42 } as unknown as JsonSchema)).toThrow(ContractViolation);
    expect(isSchema2020({ type: "string" })).toBe(true);
    expect(isSchema2020("string")).toBe(false);
    const cyclic: Record<string, unknown> = { type: "object" };
    cyclic.properties = { self: cyclic };
    expect(isSchema2020(cyclic)).toBe(false);
  });
});

describe("the I-JSON boundary rule (REQ-DX-133)", () => {
  class Point {
    constructor(readonly x: number) {}
  }
  it.each([
    ["a class instance", { p: new Point(1) }, "class_instance", ["p"]],
    ["a date", { at: new Date(0) }, "date", ["at"]],
    ["a map", { m: new Map() }, "map", ["m"]],
    ["a set", [new Set()], "map", [0]],
    ["a bigint", { n: 1n }, "bigint", ["n"]],
    ["implicit absence (undefined)", { a: undefined }, "implicit_absence", ["a"]],
    // Index 1 is a hole: only 0 and 2 are assigned.
    [
      "implicit absence (an array hole)",
      { list: Object.assign(Array<number>(3), { 0: 1, 2: 3 }) },
      "implicit_absence",
      ["list", 1],
    ],
    ["the integer 2^53", { seq: 2 ** 53 }, "unsafe_integer", ["seq"]],
    ["an integer above 2^53", { seq: 1e300 }, "unsafe_integer", ["seq"]],
    ["an integer at or below -2^53", { seq: -(2 ** 53) }, "unsafe_integer", ["seq"]],
    ["NaN", { x: Number.NaN }, "non_finite_number", ["x"]],
    ["a function", { f: () => 1 }, "non_json_value", ["f"]],
    ["an unpaired surrogate", { s: "\uD800" }, "ill_formed_string", ["s"]],
  ])("rejects %s", (_case, value, code, path) => {
    const r = checkIJson(value);
    expect(r).toMatchObject({ ok: false, error: [{ code, path }] });
  });

  it("accepts plain I-JSON, including integers just below 2^53 and explicit absence values", () => {
    const record = {
      seq: 2 ** 53 - 1,
      neg: -(2 ** 53 - 1),
      ratio: 0.5,
      cost: "unknown",
      parent: null,
      tags: ["a"],
      nested: Object.assign(Object.create(null) as object, { ok: true }),
    };
    expect(checkIJson(record)).toEqual({ ok: true, value: record });
  });

  it("rejects a cycle without recursing forever", () => {
    const a: Record<string, unknown> = {};
    a.self = a;
    expect(checkIJson(a)).toMatchObject({ ok: false, error: [{ code: "cycle", path: ["self"] }] });
    const shared = { x: 1 };
    expect(checkIJson({ a: shared, b: shared }).ok).toBe(true);
  });
});
