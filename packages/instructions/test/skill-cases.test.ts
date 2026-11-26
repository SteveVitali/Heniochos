import "./no-network.js";
// T81 AC1–AC5 at the fixture layer: every case T81 hands T81a's instructions kit holds by name.
import { describe, expect, it } from "vitest";
import { SKILL_CASES } from "./skill-cases.js";

describe("the instructions kit's T81 cases", () => {
  it("names each case once", () => {
    expect(new Set(SKILL_CASES.map((c) => c.id)).size).toBe(SKILL_CASES.length);
  });
  for (const c of SKILL_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
