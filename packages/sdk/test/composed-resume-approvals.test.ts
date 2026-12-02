import "./no-network.js";
// T94j deliverable 8 (D-T63-3's `resumeApprovals`; D-T78-4's approvals and refold clauses; D-T94g.1-1's
// cut 1; REQ-SEC-221, REQ-SEC-621, REQ-SEC-622; ADR-317; worker ruling 4 for T94j, point 1): each case
// resumes a composed run stopped before its first placement by a fresh build over the same store, through
// `resumeRun`. The resume binding runs `resumeApprovals` over every unanswered approval, each presented by
// its proposing step folded from the record: an attended run with a channel resumes `awaiting_decision`
// with its original deadline, and the approval is listed and answered through the resumed run's mediator,
// over the taken-over writer; one with no channel takes its `resume-invalidated` denial, its call answered
// on the record, and continues. The resumed run's next request refolds both earlier steps from the ledger.
import type { EventEnvelope } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import {
  ASKED,
  approvalWorld,
  kindsOf,
  resumeAsking,
  sessionOf,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import { BIG, bodyTurns, eventsOf } from "./composed-support.js";

const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });
const resumedAt = (events: readonly EventEnvelope[]) =>
  events.filter((e) => e.kind === "ledger.run.resumed").at(-1)?.seq ?? 0;

describe("approvals at a composed run's resume (AC6)", () => {
  it("resumes an attended run awaiting_decision, its approval listed through the resumed run's mediator with its original deadline", async () => {
    const k = await approvalWorld("resume-attended");
    const first = await startAsking(k, 81, [[shell("toolu_1", ASKED)]]);
    const before = await until(first, suspended);
    const request = kindsOf(before, "authority.approval.requested")[0]?.payload as {
      approval: string;
      deadline: string;
    };
    first.started.run.handle.stop("evicted");
    expect(await first.exit()).toMatchObject({ kind: "suspended", stop: "evicted" });
    const r = await resumeAsking(first, []);
    // The kernel names the approval from the latest suspension's waits; the host's driver stop recorded
    // none, so it reads `unknown` (REC.2), while the approval stays pending with its original deadline.
    expect(await r.exit()).toMatchObject({ kind: "awaiting_decision" });
    // Listed through the resumed run's mediator, as its record holds it: still pending, its deadline the
    // original. Resumed before its first placement, the run has no admitted probe on the record (ADR-288),
    // so an approve is held for enforcement. The kernel left the run parked, its lease released, so no
    // answer commits through this mediator (F7, D-T94j-1).
    const views = await r.started.approvals()?.mediator.list(sessionOf(r));
    const view = views?.ok ? views.value[0] : undefined;
    expect([view?.approval, view?.state, view?.deadline]).toEqual([
      request.approval,
      "pending",
      request.deadline,
    ]);
    expect(view?.controls).toEqual({
      deny: true,
      approve: false,
      reason: "enforcement_unavailable",
    });
    const events = await eventsOf(k, r.run);
    expect(kindsOf(events, "authority.approval.resolved")).toEqual([]);
    expect(resumedAt(events)).toBeGreaterThan(0);
  });

  it("invalidates an approval with no channel at the resume, answers its call on the record, and refolds both earlier steps into the next request", async () => {
    const k = await approvalWorld("resume-invalidated");
    const first = await startAsking(k, 82, [[shell("toolu_1", BIG)], [shell("toolu_2", ASKED)]], {
      host: { forbid: [BIG] },
    });
    await until(first, suspended);
    const sent = k.bodies.length;
    first.started.run.handle.stop("evicted");
    await first.exit();
    const r = await resumeAsking(first, [], { channel: false });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    const resolved = kindsOf(events, "authority.approval.resolved")[0];
    expect(resolved?.payload).toMatchObject({
      resolution: "system-denied",
      decider: { kind: "resume-invalidated" },
    });
    expect((resolved?.seq ?? 0) > resumedAt(events)).toBe(true);
    // The resumed run's first request: both earlier steps, each call paired with its answer by order.
    const next = bodyTurns(k, sent).flatMap((m) => m.blocks);
    expect(next.filter((b) => b.startsWith("use ") || b.startsWith("result "))).toEqual([
      "use toolu_1 shell",
      'result toolu_1 error: {"kind":"denied","tool":"shell"}',
      "use toolu_2 shell",
      'result toolu_2 error: {"kind":"denied","tool":"shell"}',
    ]);
  });
});
