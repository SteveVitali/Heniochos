import "./no-network.js";
// T76 at the fixture layer: the state block's kit cases hold by name (deliverable 3; AC4 and AC5).
import { describe, expect, it } from "vitest";
import { BLOCK_CASES } from "./block.js";

describe("the context kit's T76 cases", () => {
  it("names each case once", () => {
    expect(new Set(BLOCK_CASES.map((c) => c.id)).size).toBe(BLOCK_CASES.length);
  });
  for (const c of BLOCK_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
