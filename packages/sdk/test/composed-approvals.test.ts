import "./no-network.js";
// T94j deliverable 5 (D-T55-6's `requirements` and ask record, D-T94g.1-1's denied call, D-T65-5's waits
// and timer; REQ-SEC-217, REQ-KRN-122, REQ-POS-118; ADR-316) on an attended composed run whose user
// policy layer asks for one program: the kernel's decide path begins each call's effect on the run's
// gate, so an ask's approval request, with its captured requirements, commits in its decision's group;
// the run suspends `awaiting_decision` and continues in place once answered, through the revalidator
// only; past the deadline, on the injected timer and clock, the call is denied `approval_expired`; and
// every call the kernel denies is answered on the record, so the next request pairs it by order.
import { describe, expect, it } from "vitest";
import {
  ASKED,
  answerPending,
  approvalWorld,
  groupOf,
  kindsOf,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import { BIG, CHECK, bodyTurns, eventsOf, resultsOf } from "./composed-support.js";

const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });
const DEADLINE_MS = 15 * 60_000;

describe("the decide-time ask's record and the approval wait (AC3)", () => {
  it("commits the ask's request with its captured requirements in its decision's group, suspends, and continues in place once answered", async () => {
    const k = await approvalWorld("ask-wait");
    const seen: { command: { argv?: string[] } }[] = [];
    const r = await startAsking(k, 41, [[shell("toolu_1", ASKED)]], {
      backend: { seen: seen as never },
    });
    const before = await until(r, suspended);
    const request = kindsOf(before, "authority.approval.requested")[0];
    expect(groupOf(before, request)).toEqual([
      "effects.effect.intended",
      "authority.decision.recorded",
      "authority.approval.requested",
    ]);
    const body = request?.payload as { requirements?: { digest?: string }; effect?: unknown };
    expect(body.requirements?.digest).toMatch(/^hmac-sha256:/u);
    const intent = kindsOf(before, "effects.effect.intended")[0];
    expect((body.effect as { ordinal: number }).ordinal).toBe(
      (intent?.scope as { effect: number }).effect,
    );
    // The turn's close and the suspension in one group (`kernel.ts:1990`).
    expect(groupOf(before, kindsOf(before, "ledger.run.suspended")[0])).toEqual([
      "ledger.turn.closed",
      "ledger.run.suspended",
    ]);
    expect(seen).toEqual([]);
    const { answer } = await answerPending(r);
    expect(answer).toMatchObject({ ok: true, value: { kind: "committed" } });
    const exit = await r.exit();
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    // In place: no resume, one intent for the call, the turn reopened to continue, and its command run once.
    expect(kindsOf(events, "ledger.run.resumed")).toEqual([]);
    expect(
      kindsOf(events, "effects.effect.intended").map(
        (e) => (e.payload as { tool: { id: string } }).tool.id,
      ),
    ).toEqual(["shell", "verify.test-command"]);
    expect(seen.filter((s) => s.command.argv?.[0] === ASKED)).toHaveLength(1);
    const resolved = kindsOf(events, "authority.approval.resolved")[0];
    expect(resolved?.payload).toMatchObject({ resolution: "approved" });
    const dispatched = kindsOf(events, "effects.effect.dispatched")[0];
    expect(dispatched && resolved && dispatched.seq > resolved.seq).toBe(true);
    expect(resultsOf(k, k.bodies.length - 1)).toHaveLength(1);
  });

  it("denies the call approval_expired with the timer and clock past the deadline, and answers it on the record", async () => {
    const k = await approvalWorld("ask-expired");
    const r = await startAsking(k, 42, [[shell("toolu_1", ASKED)]]);
    await until(r, suspended);
    r.time.advance(DEADLINE_MS + 1000);
    r.time.fire();
    const exit = await r.exit();
    expect(exit.outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    expect(kindsOf(events, "authority.approval.resolved")[0]?.payload).toMatchObject({
      resolution: "system-denied",
    });
    expect(
      kindsOf(events, "effects.effect.settled").map(
        (e) => (e.payload as { outcome: object }).outcome,
      ),
    ).toContainEqual(expect.objectContaining({ kind: "abandoned", reason: "approval_expired" }));
    const last = k.bodies.length - 1;
    expect(bodyTurns(k, last).flatMap((m) => m.blocks)).toContain("use toolu_1 shell");
    expect(resultsOf(k, last)).toEqual([
      'result toolu_1 error: {"kind":"abandoned","reason":"approval_expired","tool":"shell"}',
    ]);
  });

  it("ends the run approval_unresolved when only the timer passes the deadline", async () => {
    const k = await approvalWorld("ask-unresolved");
    const r = await startAsking(k, 43, [[shell("toolu_1", ASKED)]]);
    await until(r, suspended);
    r.time.fire();
    const exit = (await r.exit()) as { outcome?: Record<string, unknown>; errorClass?: string };
    expect(JSON.stringify(exit)).toContain("approval_unresolved");
    expect(exit.outcome).toMatchObject({ kind: "failed" });
  });
});

describe("the denied call's answer, paired by order (AC3; D-T94g.1-1)", () => {
  it("answers a call denied at its decision before the batch's next call, so each result pairs its own call", async () => {
    const k = await approvalWorld("deny-pair");
    const seen: { command: { argv?: string[] } }[] = [];
    const r = await startAsking(k, 44, [[shell("toolu_1", BIG), shell("toolu_2", CHECK)]], {
      host: { forbid: [BIG] },
      backend: { seen: seen as never },
    });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    // The next request was sent, so it passed the client's `checkAnthropicRequest`; its body pairs each
    // `tool_use` with its own `tool_result`, the denied call's first.
    const next = bodyTurns(k, 1);
    expect(next.flatMap((m) => m.blocks).filter((b) => b.startsWith("use "))).toEqual([
      "use toolu_1 shell",
      "use toolu_2 shell",
    ]);
    const results = resultsOf(k, 1);
    expect(results[0]).toBe('result toolu_1 error: {"kind":"denied","tool":"shell"}');
    expect(results[1]).toMatch(/^result toolu_2: /u);
    expect(seen.some((s) => s.command.argv?.[0] === BIG)).toBe(false);
    const events = await eventsOf(k, r.run);
    const denied = kindsOf(events, "effects.effect.settled").find(
      (e) => (e.payload as { outcome: { kind: string } }).outcome.kind === "denied",
    );
    expect(groupOf(events, denied)).toEqual([
      "effects.effect.intended",
      "authority.decision.recorded",
      "effects.effect.settled",
    ]);
  });

  it("answers an asked call the revalidator denies, once its answer is a denial", async () => {
    const k = await approvalWorld("deny-answered");
    const r = await startAsking(k, 45, [[shell("toolu_1", ASKED)]]);
    await until(r, suspended);
    const { answer } = await answerPending(r, { approve: false });
    expect(answer).toMatchObject({ ok: true, value: { kind: "committed" } });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    expect(kindsOf(events, "authority.approval.resolved")[0]?.payload).toMatchObject({
      resolution: "denied",
    });
    expect(resultsOf(k, k.bodies.length - 1)).toEqual([
      'result toolu_1 error: {"kind":"denied","tool":"shell"}',
    ]);
  });

  it("denies an ask no approval route serves, answering it on the record before the next request", async () => {
    const k = await approvalWorld("deny-no-route");
    const r = await startAsking(k, 46, [[shell("toolu_1", ASKED)]], { channel: false });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    expect(kindsOf(events, "ledger.run.suspended")).toEqual([]);
    expect(kindsOf(events, "authority.approval.resolved")[0]?.payload).toMatchObject({
      resolution: "system-denied",
    });
    expect(resultsOf(k, k.bodies.length - 1)).toEqual([
      'result toolu_1 error: {"kind":"denied","tool":"shell"}',
    ]);
  });
});
