// The effects kit's T42 cases (deliverable 7), for T73's kit: a pending approval answered from the
// run's own record through the revalidate seam after a takeover (REQ-POS-805), its deny, its expiry
// and a presented call that differs from the recorded one; a wake and a sweep that never authorize
// (REQ-ARCH-220); and the start-up sweep over the real resumer under pinned bindings (REQ-PLAT-315).
// Like the earlier ledger-backed cases they run in the package suite until T73's kit admits SD-080's
// stores (D-T28-3). They import only public entry points and the shared fixtures.
import type { RunRef } from "@heniochos/contracts";
import type { Revalidator } from "@heniochos/contracts/authority";
import type { EffectGate, RecoveryActions } from "@heniochos/contracts/run";
import type { Resumer } from "@heniochos/effects/replay";
import { type SweepOutcome, createSweeper } from "@heniochos/ledger";
import type { Scenario } from "@heniochos/testkit";
import { decisions } from "./fixtures/gate.fixture.js";
import { CODE, PRODUCERS, type ResumeRig, effect, resumeRig } from "./fixtures/resume.fixture.js";

/** A revalidator answering `verdict`, recording each request's purpose, effect and recorded kind. */
function answering(verdict: "permit" | "deny" | "ask") {
  const rv: Revalidator & { verdict: typeof verdict; readonly seen: string[] } = {
    verdict,
    seen: [],
    async revalidate(request, e, context) {
      rv.seen.push(`${request.purpose}:${request.effect.ordinal}:${request.recorded.kind}`);
      return decisions(rv.verdict).decide(e, context);
    },
  };
  return rv;
}
/** Process 2 takes the run over through the resumer and hands back its gate. */
async function takeover(r: ResumeRig, rv: Revalidator): Promise<EffectGate> {
  const out = await r.resumer(2, {}, {}, { deps: { revalidator: rv } }).resume(r.run, r.options());
  if (!out.ok || !("resumed" in out.value)) {
    throw new Error("the takeover did not resume");
  }
  return out.value.gate;
}
const sweepResume =
  (resumer: Resumer, r: ResumeRig, code = CODE) =>
  async (run: RunRef): Promise<SweepOutcome> => {
    const o = await resumer.resume(run, r.options({ code }));
    if (!o.ok) {
      return { kind: "refused", code: o.error.code };
    }
    const v = o.value;
    return "resumed" in v
      ? { kind: "resumed", writer: v.writer }
      : "parked" in v
        ? { kind: "parked" }
        : { kind: "refused", code: "refused" in v ? v.refused.code : v.closed.refusal.code };
  };

/** T42's cases (REQ-POS-805, REQ-RUN-610, REQ-PLAT-315, REQ-ARCH-220). */
export const EFFECTS_WAIT_CASES: readonly Scenario[] = [
  {
    id: "answers-a-pending-approval-from-the-run-record-after-a-takeover",
    run: async () => {
      const r = await resumeRig();
      const e = await effect(r, "Ik", { verdict: "ask" });
      const rv = answering("ask");
      const gate = await takeover(r, rv);
      const head = await r.head();
      const asked = await gate.answer(e, { context: r.context, actions: r.options().actions });
      const held = (await r.head()) === head;
      rv.verdict = "permit";
      const permitted = await gate.answer(e, { context: r.context, actions: r.options().actions });
      const markers = await r.events(["effects.effect.dispatched"]);
      return [
        {
          name: "an ask keeps it pending and writes nothing",
          holds: asked.ok && asked.value.state === "pending_approval" && held,
        },
        {
          name: "the revalidate seam is asked over the recorded approval",
          holds: rv.seen.every((s) => s === `resume:${e}:pending-approval`) && rv.seen.length === 2,
        },
        {
          name: "a permit dispatches attempt 1 under the recorded arguments and settles it",
          holds:
            permitted.ok &&
            permitted.value.state === "settled" &&
            permitted.value.outcome.kind === "ok" &&
            markers.length === 1 &&
            (markers[0]?.payload as { attempt?: number }).attempt === 1 &&
            r.world.applied(e) === 1,
        },
        {
          name: "the effect is answered once",
          holds: ((x) => !x.ok && x.error.code === "not_pending_approval")(
            await gate.answer(e, { context: r.context, actions: r.options().actions }),
          ),
        },
      ];
    },
  },
  {
    id: "denies-expires-and-refuses-another-call-for-a-pending-approval",
    run: async () => {
      const r = await resumeRig();
      const [denied, expiring, mismatched] = [
        await effect(r, "Ik", { verdict: "ask" }),
        await effect(r, "Ik", { verdict: "ask" }),
        await effect(r, "Ik", { verdict: "ask" }),
      ];
      const rv = answering("deny");
      const gate = await takeover(r, rv);
      const actions = r.options().actions;
      const d = await gate.answer(denied, { context: r.context, actions });
      const other: RecoveryActions = {
        ...actions,
        propose: (s) =>
          ({ ...actions.propose(s), argsDigest: `hmac-sha256:${"0".repeat(64)}` }) as never,
      };
      rv.verdict = "permit";
      const head = await r.head();
      const m = await gate.answer(mismatched, { context: r.context, actions: other });
      const unchanged = (await r.head()) === head;
      r.time.advance(60_001);
      const x = await gate.answer(expiring, { context: r.context, actions });
      return [
        { name: "a deny settles it denied", holds: d.ok && d.value.state === "settled_denied" },
        {
          name: "a call presented with other arguments is refused digest_mismatch and nothing is written",
          holds:
            !m.ok &&
            m.error.code === "digest_mismatch" &&
            unchanged &&
            ((v) => v.ok && v.value.state === "pending_approval")(await gate.view(mismatched)),
        },
        {
          name: "past the recorded deadline an answer takes the typed default deny",
          holds:
            x.ok &&
            x.value.state === "abandoned" &&
            x.value.outcome.kind === "abandoned" &&
            (x.value.outcome as { reason?: string }).reason === "approval_expired",
        },
      ];
    },
  },
  {
    id: "a-wake-and-a-sweep-never-authorize-a-pending-approval",
    run: async () => {
      const r = await resumeRig();
      const e = await effect(r, "Ik", { verdict: "ask" });
      const rv = answering("permit");
      const l2 = r.ledger(2);
      const resumer = r.resumer(2, {}, {}, { deps: { revalidator: rv } });
      const report = await createSweeper({
        ledger: l2,
        resume: sweepResume(resumer, r),
        clock: r.time.clock,
      }).sweep({ limit: 4 });
      const states = await r.events([
        "effects.effect.settled",
        "effects.effect.dispatched",
        "authority.decision.recorded",
      ]);
      return [
        {
          name: "the sweep resumed the crashed run",
          holds: report.advanced === 1 && report.visited[0]?.advanced?.kind === "resumed",
        },
        {
          name: "the approval stays pending: no dispatch, settle or new decision, and no revalidation of it",
          holds:
            states.filter((x) => x.kind !== "authority.decision.recorded").length === 0 &&
            states.length === 1 &&
            rv.seen.length === 0 &&
            (await r.events(["ledger.run.suspended"])).length === 1 &&
            e === 1,
        },
      ];
    },
  },
  {
    id: "sweeps-under-the-pinned-bindings",
    run: async () => {
      const r = await resumeRig();
      const head = await r.head();
      const resumer = r.resumer(2);
      const other = { ...CODE, planDigest: `sha256:${"9".repeat(64)}` } as never;
      const refused = await createSweeper({
        ledger: r.ledger(2),
        resume: sweepResume(resumer, r, other),
        clock: r.time.clock,
      }).sweep({ limit: 1 });
      const unchanged = (await r.head()) === head;
      const resumed = await createSweeper({
        ledger: r.ledger(2),
        resume: sweepResume(resumer, r),
        clock: r.time.clock,
      }).sweep({ limit: 1 });
      const taken = (await r.events(["ledger.run.resumed"])).map(
        (x) => (x.payload as { reason?: string }).reason,
      );
      return [
        {
          name: "a resume on other code is refused resume_code_mismatch and appends nothing",
          holds:
            refused.visited[0]?.advanced?.kind === "refused" &&
            (refused.visited[0]?.advanced as { code?: string }).code === "resume_code_mismatch" &&
            unchanged,
        },
        {
          name: "on the recorded code the sweep takes the fence exclusively, once",
          holds:
            resumed.visited[0]?.advanced?.kind === "resumed" &&
            taken.join() === "holder_dead" &&
            PRODUCERS.length > 0,
        },
      ];
    },
  },
];
