// AC11 (REQ-DX-125): validating a schema from an untrusted source never generates code. The run
// fails if validation reaches the Function constructor, eval, node:vm or TypeBox's compiler; a
// control run of that compiler under the same trap shows the trap is live.
import { describe, expect, it } from "vitest";
import { DIST, fixture, runNode } from "./support/node.js";

// A crafted schema of the kind an unadmitted MCP server could send: names and values shaped as code.
const CRAFTED = {
  $id: "urn:x:');globalThis.pwned=1;('",
  type: "object",
  properties: {
    "a'); globalThis.pwned = 1; //": { type: "string", pattern: "^[a-z]+$" },
    ["__proto__"]: { const: "constructor" },
  },
  required: ["a'); globalThis.pwned = 1; //"],
  patternProperties: { "^x-": { enum: ["`${globalThis.pwned = 1}`", "\\u0000"] } },
  $defs: { node: { type: "array", prefixItems: [{ $ref: "#/$defs/node" }] } },
  additionalProperties: { $ref: "#/$defs/node" },
};

const run = (body: string) => {
  const r = runNode(body, { preload: fixture("deny-codegen.mjs") });
  expect(r.status, r.stderr).toBe(0);
  return JSON.parse(r.stdout) as Record<string, unknown>;
};

describe("untrusted schemas are validated without generating code (REQ-DX-125)", () => {
  it("normalises and validates a crafted untrusted schema, reaching no code-generation route", () => {
    const out = run(`const C = await import(${JSON.stringify(DIST)});
      const n = C.normalizeSchema(JSON.parse(${JSON.stringify(JSON.stringify(CRAFTED))}));
      const v = C.validator(n.value);
      const key = "a'); globalThis.pwned = 1; //";
      const results = [v({ [key]: "ok" }).ok, v({ [key]: "NO" }).ok, v({ [key]: "ok", "x-1": "\`\${globalThis.pwned = 1}\`" }).ok, v({}).ok, v({ [key]: "ok", other: [[[]]] }).ok];
      console.log(JSON.stringify({ normalised: n.ok, results, reached: globalThis.__codegen, pwned: globalThis.pwned ?? null }));`);
    expect(out).toEqual({
      normalised: true,
      results: [true, false, true, false, true],
      reached: [],
      pwned: null,
    });
  });

  it("the trap is live: TypeBox's compiler under it reaches the Function constructor and is recorded", () => {
    const out = run(`const { Compile } = await import("typebox/schema");
      let check; try { check = Compile({ type: "string" }).Check("x"); } catch { check = "threw"; }
      let direct; try { new Function("return 1"); } catch { direct = "refused"; }
      console.log(JSON.stringify({ check, direct, reached: globalThis.__codegen }));`);
    expect(out.direct).toBe("refused");
    expect(out.reached).toEqual(expect.arrayContaining(["Function"]));
  });
});
