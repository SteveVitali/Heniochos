// Deliverable 5: compose's kit cases hold over the built package, each assertion by name, so T27's
// compose kit can run them as they are.
import { describe, expect, it } from "vitest";
import { COMPOSE_CASES } from "./cases.js";

describe("compose's kit cases (T22 slice, for T27's kit)", () => {
  it("every case holds, and each case id is unique", async () => {
    expect(new Set(COMPOSE_CASES.map((c) => c.id)).size).toBe(COMPOSE_CASES.length);
    for (const c of COMPOSE_CASES) {
      const results = await c.run(undefined as never);
      expect(results.length, c.id).toBeGreaterThan(0);
      for (const r of results) expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
    }
  });
});
