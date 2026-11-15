// T34 AC1–AC7 at the fixture layer, through `budget`'s re-export: every case T34 hands T43's budget kit
// holds by name (D-T34-1). T36's meter cases over the memory journal hold the same way (D-T36-1).
import { describe, expect, it } from "vitest";
import { ACCOUNTING_CASES, METER_CASES } from "./cases.js";

describe("the budget kit's T34 cases", () => {
  it("names each case once", () => {
    expect(new Set(ACCOUNTING_CASES.map((c) => c.id)).size).toBe(ACCOUNTING_CASES.length);
  });
  for (const c of ACCOUNTING_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
    });
  }
});

describe("the budget kit's T36 meter cases, over the memory journal", () => {
  it("names each case once", () => {
    expect(new Set(METER_CASES.map((c) => c.id)).size).toBe(METER_CASES.length);
  });
  for (const c of METER_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
    });
  }
});
