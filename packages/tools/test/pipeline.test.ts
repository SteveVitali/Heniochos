import "./no-network.js";
// T68 AC1–AC7 at the fixture layer: every case T68 hands T69's tools kit holds by name (deliverable 7).
import { describe, expect, it } from "vitest";
import { PIPELINE_CASES } from "./pipeline.js";
import { TOOLS_CASES } from "./cases.js";

describe("the tools kit's T68 cases", () => {
  it("names each case once, apart from T54's", () => {
    const ids = [...TOOLS_CASES, ...PIPELINE_CASES].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  for (const c of PIPELINE_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
