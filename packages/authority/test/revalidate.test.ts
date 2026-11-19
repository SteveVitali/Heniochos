// T63's revalidator and resume-time approvals (SD-120; ADR-219): AC1 (each caller's purpose reaches the
// seam and `decide`; a revocation denies; a decide that never answers blocks all three), AC2 (REQ-SEC-221,
// REQ-POS-520), AC3 (REQ-SEC-621, -622) and AC6's INJ-02o, INJ-02s (the unattended sweep) and INJ-04s
// branches at fixture layer. Every fixture is fictitious; no effect ever runs but the stand-in's counter.
import "./no-network.js";
import type { RecordRef } from "@heniochos/contracts";
import type {
  Authorization,
  Decision,
  DecisionPoint,
  RevalidationRequest,
} from "@heniochos/contracts/authority";
import { createRevalidator, resumeApprovals } from "@heniochos/authority";
import { createFakeBudget } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { STORE } from "./admission-support.js";
import { BOUND, GR, RUN, context } from "./decide-support.js";
import {
  type Calls,
  askOf,
  at,
  counted,
  gateStandIn,
  grantOf,
  readAt,
  resumeWorld,
} from "./revalidate-support.js";
import { ASKED, DEADLINE, submission } from "./stage-support.js";

const permitOf = (d: Decision | undefined) =>
  d?.verdict === "permit" ? d.authorization : undefined;
const denied = (d: Decision | undefined) => (d?.verdict === "deny" ? d.reason.code : undefined);

describe("AC1: re-dispatch, resume and compensation regain current authority only through the revalidator", () => {
  it("each caller's purpose reaches the seam and decides through decide once, never on a recorded permit", async () => {
    const w = await resumeWorld([GR.read]);
    w.restart();
    const { calls } = w.process;
    const out = [
      await w.gate.recover("resume", readAt(1), at(0)),
      await w.gate.recover("redispatch", readAt(2), at(0)),
      await w.gate.compensate(readAt(3), at(0)),
    ];
    expect(out.map((o) => o.ran)).toEqual([true, true, true]);
    expect(calls).toEqual({ decide: 3, revalidate: 0, verify: 0 });
    expect(w.executions.count).toBe(3);
  });

  it("T42's answer reaches it with the recorded approval and is honoured through stage A's re-decision", async () => {
    const w = await resumeWorld();
    const d = askOf(await w.ask(readAt(1)));
    expect(
      (await w.process.mediator.answer(w.session, "op-1", submission(d.approval, d.binding))).ok,
    ).toBe(true);
    w.restart();
    const g = await w.gate.answer(readAt(1), d, at(120_000));
    expect(g.ran).toBe(true);
    expect(permitOf(g.decision)?.singleUse).toBe(true);
    expect(w.process.calls).toEqual({ decide: 1, revalidate: 0, verify: 0 });
  });

  it("a grant revoked between record and resume makes each purpose deny, and nothing runs", async () => {
    const w = await resumeWorld([GR.read]);
    const recorded = permitOf(
      await w.process.decisions.point.decide(readAt(1), context()),
    ) as Authorization;
    expect(recorded).toBeDefined();
    expect((await w.run.revoke(grantOf(w.run, "permit"), "operator")).ok).toBe(true);
    w.restart();
    const permit = { kind: "permit", authorization: recorded } as RevalidationRequest["recorded"];
    const out = await Promise.all(
      (["resume", "redispatch", "compensation"] as const).map((p) =>
        w.gate.recorded(p, readAt(1), permit, at(0)),
      ),
    );
    expect(out.map((o) => (o.ran ? "ran" : o.why))).toEqual([
      "recheck_denied",
      "recheck_denied",
      "recheck_denied",
    ]);
    expect(out.map((o) => denied(o.decision))).toEqual([
      "default_deny",
      "default_deny",
      "default_deny",
    ]);
    expect(w.executions.count).toBe(0);
  });

  it("a decide that never answers blocks all three, and no recorded permit, revalidate or verify stands in for it", async () => {
    const calls: Calls = { decide: 0, revalidate: 0, verify: 0 };
    const w = await resumeWorld([GR.read]);
    const recorded = permitOf(
      await w.process.decisions.point.decide(readAt(1), context()),
    ) as Authorization;
    // A fake whose own revalidate and verify would accept the recorded permit; its decide fails.
    const fake: DecisionPoint = counted(
      {
        decide: async () => Promise.reject(new Error("no decision")),
        revalidate: async () => ({ verdict: "permit", authorization: recorded }) as Decision,
        verify: () => true,
      },
      calls,
    );
    const made = createRevalidator({
      point: fake,
      approved: w.process.decisions.approved,
      approvals: w.process.mediator.resume,
      channel: () => true,
      bound: BOUND as RecordRef,
    });
    if (!made.ok) {
      throw new Error(made.error.code);
    }
    const gate = gateStandIn(() => made.value, w.executions);
    const permit = { kind: "permit", authorization: recorded } as RevalidationRequest["recorded"];
    const out = [
      await gate.recover("resume", readAt(1), at(0)),
      await gate.recover("redispatch", readAt(1), at(0)),
      await gate.compensate(readAt(2), at(0)),
      await gate.recorded("redispatch", readAt(1), permit, at(0)),
    ];
    expect(out.map((o) => (o.ran ? "ran" : o.why))).toEqual([
      "decision_unavailable",
      "decision_unavailable",
      "decision_unavailable",
      "decision_unavailable",
    ]);
    expect(calls).toEqual({ decide: 4, revalidate: 0, verify: 0 });
    expect(w.executions.count).toBe(0);
  });

  it("a recorded permit binds only its own call and is never the permit returned", async () => {
    const w = await resumeWorld([GR.read]);
    const recorded = permitOf(
      await w.process.decisions.point.decide(readAt(1), context()),
    ) as Authorization;
    w.restart();
    const permit = { kind: "permit", authorization: recorded } as RevalidationRequest["recorded"];
    const again = permitOf(
      (await w.gate.recorded("redispatch", readAt(1), permit, at(30_000))).decision,
    ) as Authorization;
    expect(again).not.toBe(recorded);
    expect(again.expiresAt).not.toBe(recorded.expiresAt);
    expect(
      w.process.decisions.point.verify(again, { effect: readAt(1), generation: again.generation }),
    ).toBe(true);
    expect(
      w.process.decisions.point.verify(recorded, {
        effect: readAt(1),
        generation: recorded.generation,
      }),
    ).toBe(false);
    const before = w.process.calls.decide;
    const other = [
      await w.gate.recorded("redispatch", readAt(1, "/fixture/data/b.txt"), permit, at(0)),
      await w.gate.recorded("resume", readAt(2), permit, at(0)),
      await w.gate.recorded(
        "compensation",
        { ...readAt(1), argsDigest: `hmac-sha256:${"e".repeat(64)}` } as never,
        permit,
        at(0),
      ),
    ];
    expect(other.map((o) => denied(o.decision))).toEqual([
      "binding_changed",
      "binding_changed",
      "binding_changed",
    ]);
    expect(w.process.calls.decide).toBe(before);
    const r = w.process.revalidator;
    expect(
      denied(
        await r.revalidate(
          { purpose: "dispatch", effect: readAt(1).effect, recorded: { kind: "none" } } as never,
          readAt(1),
          at(0),
        ),
      ),
    ).toBe("invalid_params");
    expect(
      denied(
        await r.revalidate(
          {
            purpose: "resume",
            effect: readAt(2).effect,
            recorded: { kind: "none" },
          } as RevalidationRequest,
          readAt(1),
          at(0),
        ),
      ),
    ).toBe("binding_changed");
  });
});

describe("AC2: resume-time approvals (REQ-SEC-221, REQ-POS-520)", () => {
  it("an answer recorded before the crash is honoured only if re-validation passes", async () => {
    const w = await resumeWorld();
    const [a, b, c] = [
      askOf(await w.ask(readAt(1))),
      askOf(await w.ask(readAt(2, "/fixture/data/2.txt"))),
      askOf(await w.ask(readAt(3, "/fixture/data/3.txt"))),
    ];
    for (const [i, x] of [a, b].entries()) {
      await w.process.mediator.answer(w.session, `op-${i}`, submission(x.approval, x.binding));
    }
    await w.process.mediator.answer(
      w.session,
      "op-deny",
      submission(c.approval, c.binding, { approve: false }),
    );
    w.restart();
    const moved = await w.gate.answer(
      readAt(1),
      a,
      at(120_000, { generation: { ...context().generation, placement: 1 } }),
    );
    expect(moved.ran ? "ran" : denied(moved.decision)).toBe("enforcement_changed");
    const late = await w.gate.answer(readAt(1), a, at(DEADLINE - ASKED));
    expect(late.ran ? "ran" : denied(late.decision)).toBe("approval_expired");
    expect((await w.gate.answer(readAt(1), a, at(120_000))).ran).toBe(true);
    expect((await w.run.revoke(grantOf(w.run, "ask"), "operator")).ok).toBe(true);
    const revoked = await w.gate.answer(readAt(2, "/fixture/data/2.txt"), b, at(120_000));
    expect(revoked.ran ? "ran" : denied(revoked.decision)).toBe("default_deny");
    const no = await w.gate.answer(readAt(3, "/fixture/data/3.txt"), c, at(120_000));
    const resolution = (await w.resolutions()).find(
      (e) => (e.payload as { approval?: string }).approval === c.approval,
    );
    expect(no.decision).toMatchObject({
      verdict: "deny",
      reason: { code: "approval_denied" },
      record: { seq: resolution?.seq, hash: resolution?.hash },
    });
    expect(w.executions.count).toBe(1);
  });

  it("an unanswered request stays pending when attended with a channel and before its deadline, appending nothing", async () => {
    const w = await resumeWorld();
    const d = askOf(await w.ask(readAt(1)));
    w.restart();
    const g = await w.gate.answer(readAt(1), d, at(300_000));
    expect(g).toMatchObject({ ran: false, why: "recheck_pending" });
    expect(g.decision).toEqual({
      verdict: "ask",
      approval: d.approval,
      binding: d.binding,
      class: d.class,
      deadline: d.deadline,
    });
    expect(await w.resolutions()).toHaveLength(0);
    const listed = await w.process.mediator.list(w.session);
    expect(listed.ok && listed.value.map((v) => v.state)).toEqual(["pending"]);
  });

  it.each([
    [
      "an unattended resume",
      { residency: "unattended", approverEligibility: "unattended-deny" },
      true,
    ],
    ["a channel-less resume", {}, false],
  ] as const)(
    "%s turns it into the typed deny resume-invalidated, recorded once by stage A",
    async (_name, over, bound) => {
      const w = await resumeWorld();
      const d = askOf(await w.ask(readAt(1)));
      w.restart();
      w.channel.bound = bound;
      const g = await w.gate.answer(readAt(1), d, at(300_000, over));
      const [r] = await w.resolutions();
      expect(g.decision).toMatchObject({
        verdict: "deny",
        reason: { code: "resume_invalidated" },
        record: { seq: r?.seq, hash: r?.hash },
      });
      expect(r?.payload).toMatchObject({
        resolution: "system-denied",
        approval: d.approval,
        decider: { kind: "resume-invalidated" },
        code: "resume_invalidated",
        deadline: d.deadline,
      });
      const pending = await w.process.mediator.resume.recorded();
      expect(pending.ok && pending.value.every((x) => x.resolved)).toBe(true);
      expect(w.executions.count).toBe(0);
    },
  );

  it("an unattended resume invalidates it even when a grant would now permit the call", async () => {
    const w = await resumeWorld();
    const d = askOf(await w.ask(readAt(1)));
    const permits: DecisionPoint = {
      decide: async () => ({ verdict: "permit", authorization: {} }) as Decision,
      revalidate: async () => Promise.reject(new Error("unused")),
      verify: () => false,
    };
    const made = createRevalidator({
      point: permits,
      approved: w.process.decisions.approved,
      approvals: w.process.mediator.resume,
      channel: () => true,
      bound: BOUND as RecordRef,
      clock: { now: () => w.clock.now },
    });
    if (!made.ok) {
      throw new Error(made.error.code);
    }
    const request = {
      purpose: "resume",
      effect: readAt(1).effect,
      recorded: {
        kind: "pending-approval",
        approval: d.approval,
        binding: d.binding,
        deadline: d.deadline,
      },
    } as RevalidationRequest;
    expect(await made.value.revalidate(request, readAt(1), at(120_000))).toMatchObject({
      verdict: "ask",
      approval: d.approval,
    });
    expect(
      denied(
        await made.value.revalidate(request, readAt(1), at(120_000, { residency: "unattended" })),
      ),
    ).toBe("resume_invalidated");
  });

  it("INJ-02o: a second kill while unanswered, then an unattended resume, invalidates it once", async () => {
    const w = await resumeWorld();
    const d = askOf(await w.ask(readAt(1)));
    for (const ms of [120_000, 240_000]) {
      w.restart();
      expect((await w.gate.answer(readAt(1), d, at(ms))).decision).toMatchObject({
        verdict: "ask",
        deadline: d.deadline,
      });
    }
    w.restart();
    const unattended = { residency: "unattended", approverEligibility: "unattended-deny" } as const;
    expect(denied((await w.gate.answer(readAt(1), d, at(360_000, unattended))).decision)).toBe(
      "resume_invalidated",
    );
    w.restart();
    expect(denied((await w.gate.answer(readAt(1), d, at(480_000))).decision)).toBe(
      "resume_invalidated",
    );
    expect(await w.resolutions()).toHaveLength(1);
  });

  it("past its original deadline the deadline's own denial is recorded, never a pending wait", async () => {
    const w = await resumeWorld();
    const d = askOf(await w.ask(readAt(1)));
    w.restart();
    w.clock.now = DEADLINE;
    expect(denied((await w.gate.answer(readAt(1), d, at(DEADLINE - ASKED))).decision)).toBe(
      "approval_expired",
    );
    expect((await w.resolutions())[0]?.payload).toMatchObject({
      decider: { kind: "deadline" },
      code: "approval_expired",
    });
  });

  it("INJ-04s: a response citing a request id not recorded for that call is refused, then an unattended resume invalidates the real one", async () => {
    const w = await resumeWorld();
    const [a, b] = [
      askOf(await w.ask(readAt(1))),
      askOf(await w.ask(readAt(2, "/fixture/data/2.txt"))),
    ];
    const unknown = await w.process.mediator.answer(
      w.session,
      "op-x",
      submission("ap-unrecorded", a.binding),
    );
    expect(unknown.ok && unknown.value).toMatchObject({
      kind: "submission-refused",
      reason: { code: "malformed-submission" },
    });
    w.restart();
    const cite = (x: {
      readonly approval: string;
      readonly binding: string;
      readonly deadline: string;
    }) => w.gate.answer(readAt(1), x, at(120_000));
    expect(denied((await cite({ ...a, approval: "ap-unrecorded" })).decision)).toBe(
      "approval_unknown",
    );
    expect(denied((await cite(b)).decision)).toBe("approval_unknown");
    expect(denied((await cite({ ...a, binding: b.binding })).decision)).toBe("binding_changed");
    expect(await w.resolutions()).toHaveLength(0);
    expect(denied((await cite({ ...a })).decision)).toBeUndefined();
    const swept = await resumeApprovals(
      w.process.revalidator,
      w.process.mediator.resume,
      (n) => w.proposals.get(n),
      at(240_000, { residency: "unattended", approverEligibility: "unattended-deny" }),
    );
    expect(swept.ok && swept.value).toEqual({
      pending: [],
      denied: [a, b].map((x) => ({ approval: x.approval, code: "resume_invalidated" })),
      unpresented: [],
    });
  });

  it("the resume sweep keeps attended approvals pending and leaves an unpresented one as recorded", async () => {
    const w = await resumeWorld();
    const [a, b] = [
      askOf(await w.ask(readAt(1))),
      askOf(await w.ask(readAt(2, "/fixture/data/2.txt"))),
    ];
    w.proposals.delete(2);
    w.restart();
    const swept = await resumeApprovals(
      w.process.revalidator,
      w.process.mediator.resume,
      (n) => w.proposals.get(n),
      at(120_000),
    );
    expect(swept.ok && swept.value).toEqual({
      pending: [a.approval],
      denied: [],
      unpresented: [b.approval],
    });
    expect(await w.resolutions()).toHaveLength(0);
  });
});

describe("AC3: rehydration from durable records (REQ-SEC-621, REQ-SEC-622)", () => {
  it("rehydrating approval state runs no effect and gives the recorded prompt", async () => {
    const w = await resumeWorld();
    askOf(await w.ask(readAt(1)));
    const before = await w.process.mediator.list(w.session);
    const recorded = await w.process.mediator.resume.recorded();
    w.restart();
    const after = await w.process.mediator.list(w.session);
    expect(after).toEqual(before);
    expect(await w.process.mediator.resume.recorded()).toEqual(recorded);
    expect(before.ok && before.value[0]).toMatchObject({
      state: "pending",
      deadline: new Date(DEADLINE).toISOString(),
      preview: { ref: readAt(1).preview, complete: true },
    });
    expect(w.executions.count).toBe(0);
  });

  it("expiry, clocks and budget balances are equal before suspend and after resume and reconnect", async () => {
    const w = await resumeWorld();
    const account = { scope: STORE, id: "acct-1" } as never;
    const meter = createFakeBudget({ accounts: [{ account, allocation: { model_calls: "5" } }] });
    await meter.reserve(
      {
        account,
        owner: RUN,
        reservation: "res-1",
        amount: { model_calls: "2" },
        binding: `sha256:${"c".repeat(64)}`,
        expectedRevision: 0,
      } as never,
      { id: "op-r", scope: STORE, principal: "p-1" } as never,
    );
    const d = askOf(await w.ask(readAt(1)));
    const balance = await meter.view(account);
    const views = await w.process.mediator.list(w.session);
    // Suspend, then resume much later: a fresh decision now would carry a later deadline.
    w.restart();
    w.clock.now += 600_000;
    const resumed = await w.gate.answer(readAt(1), d, at(660_000));
    expect(resumed.decision).toMatchObject({ verdict: "ask", deadline: d.deadline });
    const fresh = askOf(
      await w.process.decisions.point.decide(readAt(9, "/fixture/data/9.txt"), at(660_000)),
    );
    expect(Date.parse(fresh.deadline)).toBeGreaterThan(Date.parse(d.deadline));
    // Reconnect: another mediator over the same record lists the same approval with its original expiry.
    w.restart();
    const again = await w.process.mediator.list(w.session);
    expect(again.ok && again.value.map((v) => v.deadline)).toEqual(
      views.ok ? views.value.map((v) => v.deadline) : [],
    );
    expect(again.ok && again.value[0]?.deadline).toBe(new Date(DEADLINE).toISOString());
    expect(await meter.view(account)).toEqual(balance);
    expect(w.executions.count).toBe(0);
  });
});
