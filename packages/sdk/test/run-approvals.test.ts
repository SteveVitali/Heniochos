import "./no-network.js";
// T94f deliverable 2 (ADR-307 decision 6; D-T56-5, D-T55-6; REQ-SEC-607): every decision's context comes
// from the run's mediation through authority's `mediationContext` and from the run's own facts, current
// at the call: an attended run's decisions are `attached` and `human`, an unattended run's `unattended`
// and `unattended-deny`, and each call reads the clock now, so no re-decision reuses a context.
import type { RunRef } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { runContext } from "../src/defaults/run-approvals.js";

const run = { scope: { store: "s" }, run: "run-ctx" } as unknown as RunRef;
const inputs = (mediation: string, at: { now: number }) => ({
  principal: "principal-1",
  mode: { mediation },
  authority: () => ({ view: () => ({ version: 2, digest: `sha256:${"a".repeat(64)}` }) }) as never,
  writer: () => ({ fence: { fence: 3 } }) as never,
  account: { scope: run.scope, id: "acct-run-ctx" } as never,
  storeEpoch: 0,
  now: () => at.now,
});

describe("the run's decision context (AC2)", () => {
  it("takes residency and eligibility from the mediation, and the generations, policy and account from the run", () => {
    const at = { now: Date.parse("2026-01-01T00:00:00.000Z") };
    const attended = runContext(inputs("attended", at));
    const unattended = runContext(inputs("unattended", at));
    expect(attended.ok && attended.value(run)).toMatchObject({
      residency: "attached",
      approverEligibility: "human",
      principal: "principal-1",
      generation: { grants: 2, writer: 3 },
      policy: { digest: `sha256:${"a".repeat(64)}` },
      budgetAccount: { id: "acct-run-ctx" },
    });
    expect(unattended.ok && unattended.value(run)).toMatchObject({
      residency: "unattended",
      approverEligibility: "unattended-deny",
    });
    expect(runContext(inputs("blanket", at)).ok).toBe(false);
  });

  it("is current at each call: a re-decision reads the clock now, never the first context", () => {
    const at = { now: Date.parse("2026-01-01T00:00:00.000Z") };
    const context = runContext(inputs("attended", at));
    const first = context.ok ? context.value(run).evaluatedAt : undefined;
    at.now += 60_000;
    const later = context.ok ? context.value(run).evaluatedAt : undefined;
    expect([first, later]).toEqual(["2026-01-01T00:00:00.000Z", "2026-01-01T00:01:00.000Z"]);
  });
});
