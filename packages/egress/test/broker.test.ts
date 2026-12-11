import "./no-network.js";
// T59 AC2–AC7 and AC9 at the fixture layer: every case the broker hands T97's egress kit holds by name
// (broker-cases.ts), each over a broker served in this process with a fresh listener, CA and hop, all
// closed and removed at teardown. The child-process placement, AC1 and AC8, is sidecar.test.ts's.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { BROKER_CASES } from "./broker-cases.js";
import { teardown } from "./support.js";

afterEach(teardown);

// Moved unchanged from `broker/fault-hop-529-retry-after-and-cut` (T97, ruling 1 point 3): it reads
// another package's source, which the kit's transpiled copy of the cases cannot.
describe("the fault hop's other half (SD-190)", () => {
  it("model's SD-188 seam refuses a 529 with retry-after as this hop's", () => {
    const scripted = readFileSync(new URL("../../model/src/scripted.ts", import.meta.url), "utf8");
    expect(scripted.includes("fault_hop_not_scripted") && scripted.includes("SD-190")).toBe(true);
  });
});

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
