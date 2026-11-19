// T22 deliverable 5, T26 deliverable 6 and T27 deliverables 1–3: compose's kit cases hold over the
// built package, each assertion by name, as the compose kit (kit.ts) runs them.
import { describe, expect, it } from "vitest";
import { ASSEMBLY_CASES, COMPOSE_CASES } from "./cases.js";
import { KNOB_CASES } from "./knob-cases.js";

describe("compose's kit cases (T22, T26 and T27 slices; the kit in kit.ts runs them)", () => {
  it("every case holds, and each case id is unique", async () => {
    const cases = [...COMPOSE_CASES, ...ASSEMBLY_CASES, ...KNOB_CASES];
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
    for (const c of cases) {
      const results = await c.run(undefined as never);
      expect(results.length, c.id).toBeGreaterThan(0);
      for (const r of results) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    }
  });
});
