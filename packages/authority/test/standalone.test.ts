import "./no-network.js";
// T64a AC6 (T64 AC10, moved; REQ-POS-1303, HOST-09f's outcome as Amendment 1's erratum re-targets it):
// `authority` adopted standalone, through its public factories and with no kernel, decides a tool for
// which no explicit policy exists as REQ-SEC-210 contracts. With no approval channel bound, or no
// interactive session, the decision is a typed deny; with a channel bound in an interactive session it
// asks and never permits; nothing records a default permit. REQ-POS-1303's allow-by-default clause is
// superseded by REQ-SEC-210 under SR-11 (design governs).
import type { DecisionContext } from "@heniochos/contracts/authority";
import { type AdmissionFacts, createAuthority, createDecisionPoint } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import {
  BROKER,
  EXEC,
  FACTS,
  ROOTS,
  STORE,
  fakeBackend,
  headerSeam,
  ids,
} from "./admission-support.js";
import { BOUND, CONFIG, R, context, cref, effect } from "./decide-support.js";

/** One standalone run with no policy layer at all: its bound grants, and the decision and record for a tool needing `requirement`. */
async function standalone(facts: AdmissionFacts, ctx: DecisionContext, requirement = R.fetch()) {
  const seam = headerSeam();
  const authority = createAuthority(
    { roots: ROOTS, broker: BROKER },
    { store: STORE, ids: ids(), header: seam.header, append: seam.append, egress: () => [] },
  );
  if (!authority.ok) {
    throw new Error(authority.error.code);
  }
  const run = await authority.value.admit({
    runId: "run-1",
    facts,
    placements: [EXEC],
    backend: fakeBackend(),
  });
  if (!run.ok) {
    throw new Error(run.error.refusal.code);
  }
  const made = createDecisionPoint(CONFIG, {
    grants: () => run.value.view(),
    bound: BOUND,
    requirements: () => cref("9"),
  });
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  const e = effect([requirement]);
  const decision = await made.value.point.decide(e, ctx);
  return {
    decision,
    bound: seam.log[0]?.payload as Record<string, unknown[]>,
    record: made.value.drafts(decision, e, ctx)[0]?.payload as Record<string, unknown>,
  };
}

describe("standalone authority deciding a tool with no explicit policy (AC6; REQ-POS-1303; REQ-SEC-210; HOST-09f)", () => {
  it.each([
    ["no approval channel is bound", { ...FACTS, channel: false }, context()],
    [
      "the run is unattended",
      { ...FACTS, mode: "unattended" },
      context({ residency: "unattended" }),
    ],
    [
      "the decision's approver is unattended-deny",
      FACTS,
      context({ approverEligibility: "unattended-deny" }),
    ],
  ] as const)("denies with a type when %s", async (_name, facts, ctx) => {
    for (const requirement of [R.fetch(), R.read(), R.write()]) {
      const { decision, record } = await standalone(facts as AdmissionFacts, ctx, requirement);
      expect(decision).toMatchObject({
        verdict: "deny",
        reason: { code: "default_deny" },
        record: expect.any(Object) as unknown,
      });
      expect(record).toMatchObject({ verdict: "deny", basis: "default-deny", grantIds: [] });
    }
  });

  it("asks, and never permits, with an approval channel bound in an interactive session", async () => {
    for (const requirement of [R.fetch(), R.read(), R.write()]) {
      const { decision, record } = await standalone(FACTS, context(), requirement);
      expect(decision).toMatchObject({ verdict: "ask", approval: expect.any(String) as unknown });
      expect(record).toMatchObject({ verdict: "ask", basis: "default-ask", grantIds: [] });
    }
  });

  it("records no default permit: the bound grants name no policy, no preset and no granted request", async () => {
    for (const facts of [FACTS, { ...FACTS, channel: false }]) {
      const { bound } = await standalone(facts, context());
      expect([bound.policyDigests, bound.presets, bound.admissionOutcomes]).toEqual([[], [], []]);
    }
  });
});
