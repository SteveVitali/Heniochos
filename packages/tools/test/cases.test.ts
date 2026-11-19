import "./no-network.js";
// T54 AC1–AC7 and AC9 at the fixture layer: every case T54 hands T69's tools kit holds by name (deliverable 7).
import { describe, expect, it } from "vitest";
import { TOOLS_CASES } from "./cases.js";

describe("the tools kit's T54 cases", () => {
  it("names each case once", () => {
    expect(new Set(TOOLS_CASES.map((c) => c.id)).size).toBe(TOOLS_CASES.length);
  });
  for (const c of TOOLS_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
