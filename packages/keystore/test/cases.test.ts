// T32 deliverable 6 in the package suite: every kit case holds in-process (the sidecar suite runs the
// port cases again over a custody child).
import { describe, expect, it } from "vitest";
import { KEYSTORE_CASES } from "./cases.js";

describe("the keystore kit cases, in-process", () => {
  for (const c of KEYSTORE_CASES) {
    it(
      c.id,
      async () => {
        const checks = await c.run({} as never);
        expect(checks.length).toBeGreaterThan(0);
        expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
      },
      30_000,
    );
  }
});
