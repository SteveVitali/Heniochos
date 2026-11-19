import "./no-network.js";
// T52 AC1–AC7 at the fixture layer: every case T52 hands T76's context kit holds by name (deliverable 7).
import { describe, expect, it } from "vitest";
import { CONTEXT_CASES } from "./cases.js";

describe("the context kit's T52 cases", () => {
  it("names each case once", () => {
    expect(new Set(CONTEXT_CASES.map((c) => c.id)).size).toBe(CONTEXT_CASES.length);
  });
  for (const c of CONTEXT_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
