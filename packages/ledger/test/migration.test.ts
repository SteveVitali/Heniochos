// T25 AC4 (REQ-ARCH-814, REQ-ARCH-920): the SQLite migration gate, run as the kit's scenario so the kit
// and this test hold one definition. Every check must hold; a check that stops holding fails here.
import { describe, expect, it } from "vitest";
import { MIGRATION_SCENARIO } from "./kit.js";

describe("store migrations on SQLite under the maintenance fence (AC4)", () => {
  it("gates each step by its declared minimum versions and keeps every run's spec version", async () => {
    const checks = await MIGRATION_SCENARIO.run({} as never);
    expect(checks.filter((c) => !c.holds).map((c) => c.name)).toEqual([]);
    expect(checks.length).toBeGreaterThan(0);
  }, 30_000);
});
