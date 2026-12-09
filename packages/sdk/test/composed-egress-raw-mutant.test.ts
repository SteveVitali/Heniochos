import "./no-network.js";
// Deliverable 4a's mutant (T94o; ADR-365): `checkEnforceability` answers no issue, so the raw-TCP
// preset is admitted and the case's refusal fails: the run starts, its session is created and its
// command runs.
import type * as Egress from "@heniochos/egress";
import { describe, expect, it, vi } from "vitest";
import { rawRun } from "./egress-raw-support.js";

vi.mock("@heniochos/egress", async (original) => ({
  ...(await original<typeof Egress>()),
  checkEnforceability: () => [],
}));

describe("deliverable 4a's mutant: the egress check answers no issue (T94o)", () => {
  it("admits the raw-TCP preset: the run starts, creates its session and runs its command", async () => {
    const { r, kinds, calls } = await rawRun("egress-raw-mutant", 62);
    expect(r.exit?.outcome).not.toMatchObject({ kind: "refused" });
    expect(kinds).toContain("ledger.run.started");
    expect(calls).toEqual(expect.arrayContaining(["create", "setup", "exec"]));
  });
});
