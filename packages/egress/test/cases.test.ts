import "./no-network.js";
// T47 AC1–AC6 and AC8 at the fixture layer: every case T47 hands T97's egress kit holds by name, and
// every decision the cases make carries a registered `egress.basis@1` value (AC6).
import { valueEntries } from "@heniochos/contracts";
import { EGRESS_BASES } from "@heniochos/egress";
import { describe, expect, it } from "vitest";
import { DECISIONS, EGRESS_CASES } from "./cases.js";

describe("the egress kit's T47 cases", () => {
  it("names each case once", () => {
    expect(new Set(EGRESS_CASES.map((c) => c.id)).size).toBe(EGRESS_CASES.length);
  });
  for (const c of EGRESS_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
  it("records egress.basis@1 on every decision, and EGRESS_BASES is the registered domain exactly", () => {
    const registered = valueEntries
      .filter((v) => v.domain === "egress.basis@1")
      .map((v) => v.value);
    expect([...EGRESS_BASES]).toEqual(registered);
    expect(DECISIONS.length).toBeGreaterThan(60);
    for (const d of DECISIONS) {
      expect(registered, JSON.stringify(d)).toContain(d.basis);
    }
  });
});
