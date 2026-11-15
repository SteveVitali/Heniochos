// T35 AC1–AC6 at the fixture layer, through `model`'s public entry: every case T35 hands T45's model
// kit holds by name (D-T35-1).
import { describe, expect, it } from "vitest";
import { MODEL_CASES } from "./cases.js";

describe("the model kit's T35 cases", () => {
  it("names each case once", () => {
    expect(new Set(MODEL_CASES.map((c) => c.id)).size).toBe(MODEL_CASES.length);
  });
  for (const c of MODEL_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
    });
  }
});
