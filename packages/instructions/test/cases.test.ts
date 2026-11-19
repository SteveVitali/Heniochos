import "./no-network.js";
// T53 AC1–AC5 and AC7 at the fixture layer: every case T53 hands T81's instructions kit holds by name (deliverable 6).
import { describe, expect, it } from "vitest";
import { INSTRUCTIONS_CASES } from "./cases.js";

describe("the instructions kit's T53 cases", () => {
  it("names each case once", () => {
    expect(new Set(INSTRUCTIONS_CASES.map((c) => c.id)).size).toBe(INSTRUCTIONS_CASES.length);
  });
  for (const c of INSTRUCTIONS_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
