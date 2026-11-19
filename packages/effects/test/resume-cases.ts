// The effects kit's T41 cases (deliverable 8), for T73's kit: the refusal that appends nothing, the
// crash-loop park and its unpark, the pinned code check, the reconstructed model call, the replay
// journal and the expired approval's default deny. Like the earlier ledger-backed cases they run in
// the package suite until T73's kit admits SD-080's stores (D-T28-3). They import only public entry
// points and the shared fixtures.
import { RESUME_REFUSALS } from "@heniochos/contracts/run";
import { checkCode } from "@heniochos/effects/replay";
import type { Scenario } from "@heniochos/testkit";
import {
  CODE,
  OPERATOR,
  PLAN,
  effect,
  requestedCall,
  resumeRig,
} from "./fixtures/resume.fixture.js";

/** T41's resume cases (REQ-RUN-400 to -406, REQ-RUN-114, -307, REQ-POS-800, -817). */
export const EFFECTS_RESUME_CASES: readonly Scenario[] = [
  {
    id: "refuses-a-resume-on-other-code-appending-nothing",
    run: async () => {
      const r = await resumeRig();
      const head = await r.head();
      const out = await r
        .resumer(2)
        .resume(
          r.run,
          r.options({ code: { ...CODE, planDigest: `sha256:${"9".repeat(64)}` } as never }),
        );
      return [
        {
          name: "a changed plan digest is refused resume_code_mismatch",
          holds:
            out.ok && "refused" in out.value && out.value.refused.code === "resume_code_mismatch",
        },
        { name: "the store head is unchanged", holds: (await r.head()) === head },
        {
          name: "the refusal values are exactly REQ-RUN-401's six",
          holds:
            RESUME_REFUSALS.join() ===
            "closed,held,parked,schema_version_unsupported,resume_code_mismatch,history_unavailable",
        },
        {
          name: "the pinned check: equal, a changed plan digest a mismatch, a loop's identity recorded on its first resume",
          holds:
            [
              checkCode(CODE, CODE),
              checkCode(CODE, { planDigest: PLAN } as never),
              checkCode({}, { codeIdentity: PLAN } as never),
            ].join() === "equal,mismatch,recorded",
        },
      ];
    },
  },
  {
    id: "parks-after-five-resumes-without-progress",
    run: async () => {
      const r = await resumeRig();
      const outs = [];
      for (let pid = 2; pid <= 6; pid += 1) {
        outs.push(await r.resumer(pid).resume(r.run, r.options()));
      }
      const last = outs.at(-1);
      const refused = await r.resumer(7).resume(r.run, r.options());
      const unparked = await r
        .resumer(7)
        .unpark(r.run, { by: OPERATOR, operation: "op-1" }, r.options());
      return [
        {
          name: "the fifth resume parks the run with ledger.run.parked",
          holds:
            last?.ok === true &&
            "parked" in last.value &&
            (await r.events(["ledger.run.parked"])).length === 1,
        },
        {
          name: "a later resume is refused parked",
          holds:
            refused.ok && "refused" in refused.value && refused.value.refused.code === "parked",
        },
        {
          name: "the recorded unpark resumes it, counting from one",
          holds:
            unparked.ok &&
            "resumed" in unparked.value &&
            unparked.value.resumed.facts.resumesWithoutProgress === 1,
        },
      ];
    },
  },
  {
    id: "closes-a-cut-off-call-and-serves-the-journal",
    run: async () => {
      const r = await resumeRig();
      await effect(r, "O", { settle: true });
      await r.writer.append([requestedCall(1, 1, "irreversible")]);
      const out = await r.resumer(2).resume(r.run, r.options());
      if (!out.ok || !("resumed" in out.value)) {
        return [{ name: "the run resumes", holds: false }];
      }
      const answer = await out.value.journal.next({ name: "acme-send", kind: "observe" });
      return [
        {
          name: "the cut-off call gets a reconstructed failure flagged may_have_run and is never re-sent",
          holds:
            (await r.events(["model.call.failed"])).length === 1 &&
            out.value.resumed.modelCalls[0]?.resend === "never",
        },
        {
          name: "the settled effect is served from the journal, not executed",
          holds: "served" in answer && r.log.calls.length === 0,
        },
      ];
    },
  },
  {
    id: "default-denies-an-expired-approval-at-resume",
    run: async () => {
      const r = await resumeRig();
      r.askMs = 1_000;
      await effect(r, "X", { verdict: "ask" });
      r.time.advance(2_000);
      const out = await r.resumer(2).resume(r.run, r.options());
      const settled = await r.events(["effects.effect.settled"]);
      return [
        {
          name: "the approval past its recorded deadline settles abandoned{approval_expired}",
          holds:
            out.ok &&
            JSON.stringify((settled[0]?.payload as { outcome?: unknown })?.outcome) ===
              JSON.stringify({ kind: "abandoned", tool: "acme-send", reason: "approval_expired" }),
        },
      ];
    },
  },
];
