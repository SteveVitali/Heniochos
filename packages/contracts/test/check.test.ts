// AC4 (REQ-PLAT-226; ADR-024): `check` applies its bounds over T2's one validator engine and has
// none of its own; it validates bounded untrusted JSON without generating code; it refuses an input
// over its bounds with a typed refusal; it takes no executable extension and no mutable callback.
import { readFileSync, readdirSync } from "node:fs";
import { Format } from "typebox/format";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContractViolation, DEFAULT_CHECK_BOUNDS, check } from "../src/index.js";
import * as engine from "../src/validator.js";
import { DIST, PACKAGE_DIR, fixture, runNode } from "./support/node.js";

vi.mock("../src/validator.js", { spy: true });
afterEach(() => vi.clearAllMocks());

const refusedWith = (code: string) => ({
  ok: false,
  error: expect.objectContaining({ kind: "refused", code }) as unknown,
});

describe("check: bounded, non-generating validation of untrusted JSON (REQ-PLAT-226)", () => {
  it("validates through T2's validator engine, and only through it", () => {
    expect(check({ type: "integer" }, 3)).toEqual({ ok: true, value: 3 });
    expect(check({ type: "integer" }, "3")).toEqual({
      ok: false,
      error: { kind: "invalid", issues: [expect.objectContaining({ code: "type" })] },
    });
    expect(engine.validator).toHaveBeenCalledTimes(2);
    vi.mocked(engine.validator).mockImplementationOnce(() => () => ({
      ok: false,
      error: [{ code: "sentinel", path: [], message: "m" }],
    }));
    expect(check({ type: "integer" }, 3)).toEqual({
      ok: false,
      error: { kind: "invalid", issues: [expect.objectContaining({ code: "sentinel" })] },
    });
  });

  it("declares no engine: only validator.ts imports TypeBox's schema engine, and check.ts imports no TypeBox module", () => {
    const src = `${PACKAGE_DIR}src/`;
    const engines = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (f) =>
        f.endsWith(".ts") &&
        /from "typebox\/(schema|compile)"/u.test(readFileSync(src + f, "utf8")),
    );
    expect(engines).toEqual(["validator.ts"]);
    expect(readFileSync(`${src}check.ts`, "utf8")).not.toMatch(/from "typebox/u);
  });

  it("refuses inputs over its bounds with typed refusals that locate, and never quote, the input", () => {
    let deep: unknown = 1;
    for (let i = 0; i < DEFAULT_CHECK_BOUNDS.maxDepth + 1; i++) {
      deep = [deep];
    }
    expect(check({}, deep)).toEqual(refusedWith("value_too_deep"));
    expect(check({}, [[[1]]], { maxDepth: 2 })).toEqual(refusedWith("value_too_deep"));
    expect(check({}, [[1]], { maxDepth: 2 })).toEqual({ ok: true, value: [[1]] });
    expect(check({}, [1, 2, 3], { maxNodes: 3 })).toEqual(refusedWith("value_too_large"));
    expect(check({}, { ["k".repeat(9)]: 1 }, { maxStringLength: 8 })).toEqual(
      refusedWith("value_string_too_long"),
    );
    const secret = "s".repeat(9);
    const r = check({}, { a: [secret] }, { maxStringLength: 8 });
    expect(r).toEqual({ ok: false, error: expect.objectContaining({ path: ["a", 0] }) as unknown });
    expect(JSON.stringify(r)).not.toContain(secret);
    let deepSchema: Record<string, unknown> = {};
    for (let i = 0; i < 70; i++) {
      deepSchema = { not: { not: deepSchema } };
    }
    expect(check(deepSchema, 1)).toEqual(refusedWith("schema_too_deep"));
    let cycle: Record<string, unknown> = {};
    cycle = { items: cycle };
    (cycle.items as Record<string, unknown>).items = cycle;
    expect(check(cycle, [])).toEqual(refusedWith("schema_too_deep"));
  });

  it("takes plain JSON data only, in the schema and the value", () => {
    expect(check({}, { a: () => 1 })).toEqual(refusedWith("value_not_json"));
    expect(check({}, new Map())).toEqual(refusedWith("value_not_json"));
    expect(check({}, [Number.NaN])).toEqual(refusedWith("value_not_json"));
    expect(check({ type: "string", pattern: () => "x" }, "x")).toEqual(
      refusedWith("schema_not_json"),
    );
    expect(check({ type: "object", required: ["a", "a"] }, {})).toEqual(
      refusedWith("schema_invalid"),
    );
    expect(check({ $schema: "http://json-schema.org/draft-07/schema#" }, 1)).toEqual(
      refusedWith("schema_invalid"),
    );
  });

  it("accepts no executable extension: TypeBox refinement and other ~ keys are refused anywhere in the schema", () => {
    let called = 0;
    const refine = [{ check: () => ((called += 1), false), error: () => "no" }];
    expect(check({ type: "string", "~refine": refine }, "x")).toEqual(
      refusedWith("schema_extension_refused"),
    );
    expect(check({ properties: { a: { "~refine": [] } } }, {})).toEqual({
      ok: false,
      error: expect.objectContaining({
        code: "schema_extension_refused",
        path: ["properties", "a", "~refine"],
      }) as unknown,
    });
    expect(check({ "~codec": {} }, 1)).toEqual(refusedWith("schema_extension_refused"));
    expect(called).toBe(0);
  });

  it("calls no mutable callback: a format registered in TypeBox's global registry never runs (format is an annotation)", () => {
    let called = 0;
    Format.Set("heniochos-test-format", () => ((called += 1), false));
    try {
      const schema = {
        type: "object",
        properties: { a: { type: "string", format: "heniochos-test-format" } },
        $defs: { x: { format: "heniochos-test-format" } },
        anyOf: [{ format: "heniochos-test-format" }],
      };
      expect(check(schema, { a: "anything" })).toEqual({ ok: true, value: { a: "anything" } });
      expect(called).toBe(0);
      // A member named `format` is data, not the keyword, and is kept.
      expect(
        check({ type: "object", properties: { format: { const: 1 } } }, { format: 2 }).ok,
      ).toBe(false);
    } finally {
      Format.Clear();
      Format.Reset();
    }
  });

  it("refuses bounds that are not positive integers within their ceilings, or that carry a callback", () => {
    for (const bad of [
      { maxDepth: 0 },
      { maxNodes: 1.5 },
      { maxDepth: 10_000 },
      { onValue: () => true },
      { maxDepth: "8" },
    ]) {
      expect(() => check({}, 1, bad as never)).toThrow(ContractViolation);
    }
  });

  it("validates a crafted untrusted schema without reaching any code-generation route", () => {
    const crafted = {
      $id: "urn:x:');globalThis.pwned=1;('",
      type: "object",
      properties: {
        "a'); globalThis.pwned = 1; //": { type: "string", pattern: "^[a-z]+$", format: "email" },
      },
      required: ["a'); globalThis.pwned = 1; //"],
      $defs: { node: { type: "array", prefixItems: [{ $ref: "#/$defs/node" }] } },
      additionalProperties: { $ref: "#/$defs/node" },
    };
    const r = runNode(
      `const C = await import(${JSON.stringify(DIST)}); const s = JSON.parse(${JSON.stringify(JSON.stringify(crafted))}); const k = "a'); globalThis.pwned = 1; //";
       const out = [C.check(s, { [k]: "ok" }), C.check(s, { [k]: "NO" }), C.check(s, { [k]: "ok", other: [[[]]] }), C.check(s, {})].map((x) => x.ok);
       console.log(JSON.stringify({ out, reached: globalThis.__codegen, pwned: globalThis.pwned ?? null }));`,
      { preload: fixture("deny-codegen.mjs") },
    );
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      out: [true, false, true, false],
      reached: [],
      pwned: null,
    });
  });
});
