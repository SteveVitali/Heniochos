import "./no-network.js";
// T69 AC1–AC5 and AC9 at the fixture layer: every built-in case the tools kit runs holds by name.
import { describe, expect, it } from "vitest";
import { CODING_CASES } from "./coding.js";
import { PIPELINE_CASES } from "./pipeline.js";
import { TOOLS_CASES } from "./cases.js";

describe("the tools kit's T69 cases", () => {
  it("names each case once, apart from T54's and T68's", () => {
    const ids = [...TOOLS_CASES, ...PIPELINE_CASES, ...CODING_CASES].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  for (const c of CODING_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
