import "./no-network.js";
// T61 AC1, AC2, AC6, AC9, D-T48-4 and D-T49-4's kit case at the fixture layer, on the named host's real
// `/usr/bin/sandbox-exec`: every case T61 hands T97's compute kit holds by name.
import { describe, expect, it } from "vitest";
import { LOCAL_CASES } from "./cases.js";

describe("the macOS backend's kit cases", () => {
  it("names each case once", () => {
    expect(new Set(LOCAL_CASES.map((c) => c.id)).size).toBe(LOCAL_CASES.length);
  });
  for (const c of LOCAL_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
