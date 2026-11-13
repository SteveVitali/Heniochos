// T22 deliverable 5 and T26 deliverable 6: compose's kit cases hold over the built package, each
// assertion by name, so T27's compose kit can run them as they are.
import { describe, expect, it } from "vitest";
import { ASSEMBLY_CASES, COMPOSE_CASES } from "./cases.js";

describe("compose's kit cases (T22 and T26 slices, for T27's kit)", () => {
  it("every case holds, and each case id is unique", async () => {
    const cases = [...COMPOSE_CASES, ...ASSEMBLY_CASES];
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
    for (const c of cases) {
      const results = await c.run(undefined as never);
      expect(results.length, c.id).toBeGreaterThan(0);
      for (const r of results) expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
    }
  });
});
