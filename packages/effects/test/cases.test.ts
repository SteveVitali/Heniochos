// T28 AC1–AC6 and AC8, T37's, T39's and T40's deliverable 7, T41's deliverable 8 and T42's deliverable 7, at the fixture layer: every case T28, T37, T39, T40 and T41 hand
// T73's effects kit holds by name, the store-free cases and those over the memory store.
import { describe, expect, it } from "vitest";
import { EFFECTS_CASES } from "./cases.js";
import { EFFECTS_GATE_CASES } from "./gate-cases.js";
import { EFFECTS_LEDGER_CASES } from "./ledger-cases.js";
import { EFFECTS_RECOVERY_CASES } from "./recovery-cases.js";
import { EFFECTS_RESUME_CASES } from "./resume-cases.js";
import { EFFECTS_SETTLEMENT_CASES } from "./settlement-cases.js";
import { EFFECTS_WAIT_CASES } from "./wait-cases.js";

const CASES = [
  ...EFFECTS_CASES,
  ...EFFECTS_LEDGER_CASES,
  ...EFFECTS_GATE_CASES,
  ...EFFECTS_RECOVERY_CASES,
  ...EFFECTS_SETTLEMENT_CASES,
  ...EFFECTS_RESUME_CASES,
  ...EFFECTS_WAIT_CASES,
];

describe("the effects kit's T28, T37, T39, T40, T41 and T42 cases", () => {
  it("names each case once", () => {
    expect(new Set(CASES.map((c) => c.id)).size).toBe(CASES.length);
  });
  for (const c of CASES) {
    it(
      c.id,
      async () => {
        const checks = await c.run(undefined as never);
        expect(checks.length).toBeGreaterThan(0);
        for (const r of checks) {
          expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
        }
      },
      30_000,
    );
  }
});
