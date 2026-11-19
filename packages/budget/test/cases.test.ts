// T34 AC1–AC7 at the fixture layer, through `budget`'s re-export: every case T34 hands T43's budget kit
// holds by name (D-T34-1). T36's meter cases over the memory journal hold the same way (D-T36-1), and
// T43's guard cases too; the kit runs all three sets in S3 (kit.test.ts).
import { describe, expect, it } from "vitest";
import { ACCOUNTING_CASES, METER_CASES } from "./cases.js";
import { GUARD_CASES } from "./guard-cases.js";

for (const [set, cases] of [
  ["T34", ACCOUNTING_CASES],
  ["T36 meter (memory journal)", METER_CASES],
  ["T43 guard", GUARD_CASES],
] as const) {
  describe(`the budget kit's ${set} cases`, () => {
    it("names each case once", () => {
      expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
    });
    for (const c of cases) {
      it(c.id, async () => {
        const checks = await c.run(undefined as never);
        expect(checks.length).toBeGreaterThan(0);
        for (const r of checks) {
          expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
        }
      });
    }
  });
}
