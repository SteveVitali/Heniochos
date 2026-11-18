// T35 AC1–AC6 at the fixture layer, through `model`'s public entry: every case T35 hands T45's model
// kit holds by name (D-T35-1).
import "./no-network.js";
import { describe, expect, it } from "vitest";
import { MODEL_CASES, PROVIDER_CASES, recordedEvidence } from "./cases.js";
import { TEXT } from "./fixtures/exchanges.fixture.js";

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

describe("T44's provider cases (REQ-PLAT-412): transport replay apart from recorded evidence", () => {
  it("every provider case is transport replay, and each check holds", async () => {
    for (const c of PROVIDER_CASES) {
      expect(c.mode, c.id).toBe("transport-replay");
      const checks = await c.run(undefined as never);
      expect(checks.length, c.id).toBeGreaterThan(0);
      for (const r of checks) expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
    }
  });
  it("the recorded-evidence case is real-provider and runs nothing over synthetic exchanges", async () => {
    const c = recordedEvidence([TEXT]);
    expect([c.mode, (await c.run(undefined as never)).length]).toEqual(["real-provider", 0]);
  });
});
