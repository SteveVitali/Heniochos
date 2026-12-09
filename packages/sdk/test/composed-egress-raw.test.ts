import "./no-network.js";
// T94o deliverable 4a (D-T49-4's egress clause; ADR-365): the composed run binds authority's egress
// check to `egress`' `checkEnforceability` over the broker's report, so a preset destination the
// broker cannot hold, raw TCP, refuses the start in its header at that rule. `checkEnforceability`
// is wrapped (`vi.mock`, its original spread) only to keep its issues, which authority's refusal
// names by index.
import type * as Egress from "@heniochos/egress";
import { describe, expect, it, vi } from "vitest";
import { RULE, rawRun } from "./egress-raw-support.js";

const m = vi.hoisted(() => ({ issues: [] as unknown[] }));
vi.mock("@heniochos/egress", async (original) => {
  const e = await original<typeof Egress>();
  const checkEnforceability: typeof e.checkEnforceability = (...a) =>
    ((found) => (m.issues.push(...found), found))(e.checkEnforceability(...a));
  return { ...e, checkEnforceability };
});

describe("a raw-TCP preset destination on the composed run (T94o deliverable 4a)", () => {
  it("refuses the start unenforceable_bound at the preset's rule in its header, creating no session and running nothing", async () => {
    const { r, kinds, calls } = await rawRun("egress-raw", 61);
    expect(m.issues).toEqual([
      expect.objectContaining({ code: "unenforceable_bound", rule: RULE }),
    ]);
    expect(r.exit).toMatchObject({
      outcome: { kind: "refused", reason: "enforcement_unavailable" },
      refusal: { code: "unenforceable_bound", path: ["issues", 0] },
    });
    // The kernel's refused header group only: no grants bound, no start, no session, no effect.
    expect(kinds).toEqual([
      "ledger.run.created",
      "compose.plan.bound",
      "kernel.strategy.bound",
      "ledger.run.refused",
    ]);
    expect(calls).toEqual(["probe"]);
  });
});
