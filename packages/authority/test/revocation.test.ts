// T74 AC4 (REQ-PLAT-420; L7:814 and §7.3): testkit's approval and revocation suite runs against each C0
// stand-in surface over one run's real mediation, and every check holds. After an answered request and
// after the approved approval's grant is revoked while displayed, no stale plaintext or control state
// remains displayed and the dispatch is refused; reconciliation re-reads the authorized receipt, and the
// count of issued approvals is unchanged. A surface that keeps stale plaintext fails the two display
// checks, and a mediation that answers a lost operation again fails the reconciliation check.
import { approvalRevocationSuite } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { approvalHarness } from "./revocation-support.js";
import { standInSurface } from "./surfaces.js";

const failing = async (...a: Parameters<typeof approvalHarness>) =>
  (await approvalRevocationSuite(() => approvalHarness(...a)))
    .filter((c) => !c.holds)
    .map((c) => c.name);

describe("the approval and revocation suite over the in-memory surfaces (T74 AC4)", () => {
  it.each(["rich", "plain", "headless"] as const)(
    "holds every check on the %s stand-in",
    async (kind) => {
      const checks = await approvalRevocationSuite(() => approvalHarness(standInSurface(kind)));
      expect(checks.length).toBe(3);
      expect(checks.filter((c) => !c.holds).map((c) => c.name)).toEqual([]);
    },
    60_000,
  );

  it("fails the display checks on a surface that keeps stale plaintext", async () => {
    expect(await failing(standInSurface("plain", "keeps-stale-plaintext"))).toEqual([
      "after an answered request no stale plaintext or control state remains displayed",
      "after a revocation while displayed the approval is historically approved, its plaintext and controls cleared, and its dispatch refused",
    ]);
  }, 60_000);

  it("fails the reconciliation check on a mediation that answers a lost operation again", async () => {
    expect(await failing(standInSurface("rich"), "replays-on-reconcile")).toEqual([
      "reconciliation re-reads the authorized receipt without re-issuing or replaying the approval",
    ]);
  }, 60_000);
});
