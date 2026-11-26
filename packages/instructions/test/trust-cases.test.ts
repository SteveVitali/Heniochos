import "./no-network.js";
// T80 AC1–AC7 at the fixture layer: every case T80 hands T81's instructions kit holds by name (deliverable 8).
import { describe, expect, it } from "vitest";
import { TRUST_CASES } from "./trust-cases.js";

describe("the instructions kit's T80 cases", () => {
  it("names each case once", () => {
    expect(new Set(TRUST_CASES.map((c) => c.id)).size).toBe(TRUST_CASES.length);
  });
  for (const c of TRUST_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
