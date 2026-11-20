// T74 AC4's harness (REQ-PLAT-420; ADR-250): testkit's `ApprovalHarness` bound to one run's real
// mediation. The run is admitted through `createAuthority` with an ask grant over `/fixture/data/**` and
// one pending approval (T58's world); the mediator lists and answers through the local identity's auth
// session and reads stage B's issuance; an approved answer is issued by stage B, its grant revoked through
// `RunAuthority.revoke`, and its dispatch tried through stage C's marker group. `mutant` names the one
// rule a broken mediation breaks, for the suite's mutant check. Every id and path is fictitious.
import { unwrap } from "@heniochos/contracts";
import type { AnswerReceipt, IssuanceKey } from "@heniochos/contracts/authority";
import { createApprovalMediator } from "@heniochos/authority";
import {
  type ApprovalHarness,
  type ApprovalViewAdapter,
  type Scenario,
  approvalRevocationSuite,
} from "@heniochos/testkit";
import { readEffect, world } from "./continuation-support.js";
import { RUN } from "./decide-support.js";
import { localIdentity } from "./mediator-support.js";
import { ROUTE, commitment, submission, waitStandIn } from "./stage-support.js";
import { standInSurface } from "./surfaces.js";

const TEXT = "read /fixture/data/a.txt and return its first 64 bytes";

/** A harness over a fresh run whose one pending approval asks to read `/fixture/data/a.txt`. */
export async function approvalHarness(
  surface: ApprovalViewAdapter,
  mutant?: "replays-on-reconcile",
): Promise<ApprovalHarness> {
  const w = await world();
  const { identity, session } = localIdentity();
  const mediator = unwrap(
    createApprovalMediator({
      run: RUN,
      sink: w.ledger.sink(RUN),
      reader: w.ledger,
      route: ROUTE as never,
      point: w.decisions.point,
      current: () => w.ctx(),
      wait: waitStandIn,
      clock: { now: () => w.clock.now },
      identity,
      proposed: (n) => w.proposals.get(n),
      issuance: w.stage,
    }),
    "authority",
  );
  const e = readEffect(1);
  await w.ask(e);
  const keys = new Map<string, IssuanceKey>();
  const answer: ApprovalHarness["answer"] = async (operation, intent) => {
    const r = await mediator.answer(
      session,
      operation,
      submission(intent.approval, intent.binding, {
        approve: intent.kind === "approve",
        ...(intent.kind === "approve" ? { scope: intent.scope } : {}),
      }),
    );
    if (!r.ok || r.value.kind !== "committed") {
      return undefined;
    }
    const receipt = r.value.receipt as AnswerReceipt & { readonly issuance?: IssuanceKey };
    if (receipt.issuance) {
      keys.set(intent.approval, receipt.issuance);
      await w.stage.continue(receipt.issuance);
    }
    return JSON.stringify(receipt);
  };
  return {
    surface,
    scope: "run",
    async list() {
      const l = await mediator.list(session);
      return l.ok ? l.value : [];
    },
    previewText: () => TEXT,
    answer,
    async reconcile(operation) {
      if (mutant === "replays-on-reconcile") {
        // The broken mediation answers a lost operation again: a fresh approval, approved and issued anew.
        const d = await w.ask(readEffect(2));
        return answer(`${operation}-again`, {
          kind: "approve",
          approval: d.approval,
          binding: d.binding,
          scope: "run",
        });
      }
      const l = await mediator.reconcile(session, operation, commitment());
      return l.ok && l.value.kind === "visible" ? JSON.stringify(l.value.value) : undefined;
    },
    async revoke(approval) {
      const minted = w.admitted
        .view()
        .grants()
        .find((g) => g.origin === "approval");
      const key = keys.get(approval);
      if (minted) {
        await w.admitted.revoke(minted.id.id, "operator");
      }
      return !!key && !(await w.gate(w.command(key, e))).ok;
    },
    async issued() {
      const approved = (await w.runEvents(["authority.approval.resolved"])).filter(
        (x) => (x.payload as { resolution?: string }).resolution === "approved",
      );
      const issued = w.journal.records().filter((x) => x.kind === "authority.issuance.issued");
      return approved.length + issued.length;
    },
  };
}

/** The kit's case: the suite holds on each C0 stand-in surface over the run's real mediation. */
export const REVOCATION_CASES: readonly Scenario[] = [
  {
    id: "approval-revocation-suite-holds-on-every-c0-surface",
    run: async () =>
      (
        await Promise.all(
          (["rich", "plain", "headless"] as const).map(async (kind) =>
            (await approvalRevocationSuite(() => approvalHarness(standInSurface(kind)))).map(
              (c) => ({ name: `${kind}: ${c.name}`, holds: c.holds }),
            ),
          ),
        )
      ).flat(),
  },
];
