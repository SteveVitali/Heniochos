import "./no-network.js";
// T59 AC2–AC7 and AC9 at the fixture layer: every case the broker hands T97's egress kit holds by name
// (broker-cases.ts), each over a broker served in this process with a fresh listener, CA and hop, all
// closed and removed at teardown. The child-process placement, AC1 and AC8, is sidecar.test.ts's.
import { afterEach, describe, expect, it } from "vitest";
import { BROKER_CASES } from "./broker-cases.js";
import { teardown } from "./support.js";

afterEach(teardown);

describe("the egress kit's T59 broker cases", () => {
  it("names each case once", () => {
    expect(new Set(BROKER_CASES.map((c) => c.id)).size).toBe(BROKER_CASES.length);
  });
  for (const c of BROKER_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
