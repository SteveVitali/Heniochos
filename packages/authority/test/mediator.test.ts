// T62 AC2–AC5 (REQ-SEC-609, -614, -624, -627, REQ-ARCH-815; SD-119): the ApprovalMediator over T57's stage
// rig, the C0 local identity and testkit's fake ledger. Approvals are reached only through list, watch
// and answer (a static check reads the sources); the answer handle stays inside; the decider is the
// authenticated auth session's principal and kind, never a submission's claim; an unreachable route,
// an uncertain clock, absent enforcement, an unbound scope and a failed append are typed refusals or
// holds, and a passed deadline a denial, never an approval; history is kept apart from a later dispatch
// refusal; a lost outcome is reconciled from its receipt without a second approval; and a record at a
// prior contract revision is neither listed nor answerable.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { EventEnvelope } from "@heniochos/contracts";
import type { ApprovalResolved, ApprovalView } from "@heniochos/contracts/authority";
import type { EventSink } from "@heniochos/contracts/run";
import { createApprovalMediator } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { world as continuationWorld, readEffect } from "./continuation-support.js";
import { RUN } from "./decide-support.js";
import { localIdentity, mediatorRig, patchedReader, readAt } from "./mediator-support.js";
import {
  ASKED,
  DEADLINE,
  ROUTE,
  askOf,
  commitment,
  op,
  submission,
  waitStandIn,
} from "./stage-support.js";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const failing: (s: EventSink) => EventSink = () => ({
  append: async () => Promise.reject(new Error("store fault")),
});
/** A sink whose append commits and then loses its acknowledgement: the client cannot tell whether the answer won. */
const lostAck: (s: EventSink) => EventSink = (s) => ({
  append: async (g, o) => (await s.append(g, o), Promise.reject(new Error("acknowledgement lost"))),
});
const hasFunction = (v: unknown, seen = new Set<unknown>()): boolean => {
  if (typeof v === "function") {
    return true;
  }
  if (typeof v !== "object" || v === null || seen.has(v)) {
    return false;
  }
  seen.add(v);
  return Reflect.ownKeys(v).some((k) =>
    hasFunction((v as Record<string | symbol, unknown>)[k], seen),
  );
};
const decider = (e: EventEnvelope | undefined) =>
  (e?.payload as (ApprovalResolved & { decider: object }) | undefined)?.decider;

describe("approvals through list, watch and answer, as the authenticated principal (AC2; REQ-SEC-609, -614)", () => {
  it("lists a pending approval as an ApprovalView with its exact scope and binding, and answers as the auth session's principal, ignoring a claimed identity", async () => {
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    const l = await m.mediator.list(m.session);
    expect(l).toMatchObject({
      ok: true,
      value: [
        {
          approval: d.approval,
          run: RUN,
          effect: 1,
          generation: 1,
          state: "pending",
          class: "routine",
          deadline: new Date(DEADLINE).toISOString(),
          binding: d.binding,
          scope: ["fs.read paths: /fixture/data/a.txt [exactly this path]"],
          preview: { complete: true },
          controls: { deny: true, approve: true },
          history: [],
        },
      ],
    });
    const claimed = {
      ...submission(d.approval, d.binding),
      decider: { kind: "policy", id: "pol-1" },
      principal: "p-2",
      presence: { kind: "verified" },
      choice: { approve: true, scope: "once", decider: "reviewer" },
    };
    const r = await m.mediator.answer(m.session, "op-1", claimed as never);
    expect(r).toMatchObject({
      ok: true,
      value: { kind: "committed", receipt: { result: "approved" } },
    });
    const [res] = await m.world.resolutions();
    expect([decider(res), (res?.payload as { operation?: unknown }).operation]).toEqual([
      { kind: "human", id: "p-1" },
      { scope: RUN.scope, principal: "p-1", id: "op-1" },
    ]);
  });

  it("refuses a client-built copy of an auth session and an ordinary run credential, and commits nothing", async () => {
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    expect(
      await m.mediator.answer(
        { ...(m.session as object) },
        "op-1",
        submission(d.approval, d.binding),
      ),
    ).toMatchObject({ ok: false, error: { code: "not_authenticated" } });
    expect(
      await m.mediator.answer({ kind: "run", run: RUN }, "op-1", submission(d.approval, d.binding)),
    ).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await m.mediator.list({ ...(m.session as object) })).toMatchObject({
      ok: false,
      error: { code: "not_authenticated" },
    });
    expect(
      m.mediator.approver({ scope: RUN.scope, principal: "p-1", id: "op-9" } as never),
    ).toBeUndefined();
    expect(await m.world.resolutions()).toEqual([]);
  });

  it("keeps the answer handle inside: frozen members, none but its own answer an answer handle, a supplied approver ignored, and every result plain data", async () => {
    const m = await mediatorRig({
      approver: () => ({ kind: "policy", principal: "p-1" }),
    } as never);
    const d = askOf(await m.ask());
    const members = Object.keys(m.mediator);
    expect([
      members
        .filter((k) => ["answer", "approver", "list", "reconcile", "watch"].includes(k))
        .sort(),
      Object.isFrozen(m.mediator),
    ]).toEqual([["answer", "approver", "list", "reconcile", "watch"], true]);
    // The invariant the member list stood for: no member exposes stage A's answer, its receipt lookup or a free-decider cancel.
    const handles = members.flatMap((k) => {
      const v = (m.mediator as unknown as Record<string, unknown>)[k];
      return typeof v === "object" && v !== null
        ? Object.keys(v)
            .filter((n) => ["answer", "lookupAnswer", "cancel"].includes(n))
            .map((n) => `${k}.${n}`)
        : [];
    });
    expect(handles).toEqual([]);
    const results = [
      await m.mediator.list(m.session),
      await m.mediator.answer(m.session, "op-1", submission(d.approval, d.binding)),
      await m.mediator.reconcile(m.session, "op-1", commitment()),
      m.mediator.approver({ scope: RUN.scope, principal: "p-1", id: "op-1" } as never),
    ];
    expect(results.map((x) => hasFunction(x))).toEqual([false, false, false, false]);
    expect(results[3]).toEqual({ kind: "human", principal: "p-1" });
    expect(decider((await m.world.resolutions())[0])).toEqual({ kind: "human", id: "p-1" });
  });

  it("lists durably: a mediator built after a process loss lists the same approval, and its answer is the one resolution", async () => {
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    const after = m.restart();
    expect(await after.list(m.session)).toMatchObject({
      ok: true,
      value: [{ approval: d.approval, binding: d.binding, state: "pending" }],
    });
    expect(
      await after.answer(m.session, "op-1", submission(d.approval, d.binding, { approve: false })),
    ).toMatchObject({ ok: true, value: { kind: "committed", receipt: { result: "denied" } } });
    expect(
      await m.mediator.answer(m.session, "op-2", submission(d.approval, d.binding)),
    ).toMatchObject({ ok: true, value: { kind: "already-resolved" } });
    expect(await m.mediator.list(m.session)).toMatchObject({
      ok: true,
      value: [
        {
          state: "denied",
          controls: { deny: false, approve: false, reason: "already_resolved" },
          history: [{ kind: "answered", result: "denied", decider: "p-1" }],
        },
      ],
    });
  });

  it("lists an approval resolved between its two reads once, as resolved", async () => {
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    let raced = false;
    const reader = {
      ...m.world.ledger,
      scope: m.world.ledger.scope,
      head: m.world.ledger.head.bind(m.world.ledger),
      get: m.world.ledger.get.bind(m.world.ledger),
      async *events(run: never, o?: { kinds?: readonly string[] }) {
        if (o?.kinds?.length === 2 && !raced) {
          ((raced = true),
            await m.world.stage.answer(
              op("op-x"),
              submission(d.approval, d.binding, { approve: false }),
            ));
        }
        yield* m.world.ledger.events(run, o as never);
      },
    };
    expect(await m.restart({ reader: reader as never }).list(m.session)).toMatchObject({
      ok: true,
      value: [{ approval: d.approval, state: "denied" }],
    });
    expect(raced).toBe(true);
  });

  it("watch lists on its wake-up hint only, yields a changed list, and ends on an abort or a refused credential", async () => {
    let wake: () => void = () => undefined;
    const m = await mediatorRig({ wake: () => new Promise<void>((r) => (wake = r)) });
    const aborted = new AbortController();
    const it = m.mediator.watch(m.session, { signal: aborted.signal })[Symbol.asyncIterator]();
    expect(await it.next()).toMatchObject({ value: { ok: true, value: [] } });
    const next = it.next();
    await m.ask();
    wake();
    expect(await next).toMatchObject({ value: { ok: true, value: [{ state: "pending" }] } });
    const ended = it.next();
    aborted.abort();
    wake();
    expect(await ended).toEqual({ done: true, value: undefined });
    const refused = m.mediator.watch({ forged: true })[Symbol.asyncIterator]();
    expect([await refused.next(), await refused.next()]).toMatchObject([
      { value: { ok: false, error: { code: "not_authenticated" } } },
      { done: true },
    ]);
  });

  it("statically: no authority module sends a permission request or a JSON-RPC call, and the mediator's deps hold no outbound channel", () => {
    const files = readdirSync(SRC).filter((f) => f.endsWith(".ts"));
    const sources = files.map((f) => readFileSync(`${SRC}${f}`, "utf8"));
    expect(files.length).toBeGreaterThan(20);
    for (const [i, s] of sources.entries()) {
      expect(s, files[i]).not.toMatch(
        /jsonrpc|request_?permission|requestPermission|session\/request|permission\/request/iu,
      );
    }
    const mediator = readFileSync(`${SRC}mediator.ts`, "utf8");
    const deps =
      /export interface ApprovalMediatorDeps[^{]*\{([\s\S]*?)\n\}/u.exec(mediator)?.[1] ?? "";
    expect([...deps.matchAll(/^ {2}readonly (\w+)\??:/gmu)].map((x) => x[1])).toEqual([
      "identity",
      "proposed",
      "issuance",
      "channel",
      "uncertainty",
      "enforcement",
      "wake",
    ]);
    expect(
      [...mediator.matchAll(/^import\b[^;]*?\bfrom "([^"]+)";$/gmu)]
        .map((x) => x[1])
        .filter((f) => !f?.startsWith("./")),
    ).toEqual([
      "@heniochos/contracts",
      "@heniochos/contracts/authority",
      "@heniochos/contracts/run",
    ]);
  });
});

describe("typed refusal, hold or deadline denial, never approval (AC3; REQ-SEC-624)", () => {
  const offAnd = async (over: Parameters<typeof mediatorRig>[0], approve: boolean) => {
    const m = await mediatorRig(over);
    const d = askOf(await m.ask());
    const l = await m.mediator.list(m.session);
    const r = await m.mediator.answer(
      m.session,
      "op-1",
      submission(d.approval, d.binding, { approve }),
    );
    return {
      m,
      d,
      controls: l.ok ? (l.value[0] as ApprovalView).controls : undefined,
      r,
      resolutions: await m.world.resolutions(),
    };
  };

  it("an unreachable route turns both controls off and refuses either answer route_unavailable", async () => {
    for (const approve of [true, false]) {
      const t = await offAnd({ channel: () => false }, approve);
      expect([t.controls, t.r, t.resolutions]).toMatchObject([
        { deny: false, approve: false, reason: "route_unavailable" },
        { ok: true, value: { kind: "unavailable", reason: { code: "route_unavailable" } } },
        [],
      ]);
    }
  });

  it("an uncertain clock that reaches the deadline holds an approval clock_uncertain, while a deny still resolves", async () => {
    const held = await offAnd({ uncertainty: () => DEADLINE - ASKED }, true);
    expect([held.controls, held.r, held.resolutions]).toMatchObject([
      { deny: true, approve: false, reason: "clock_uncertain" },
      { ok: true, value: { kind: "unavailable", reason: { code: "clock_uncertain" } } },
      [],
    ]);
    const denied = await offAnd({ uncertainty: () => DEADLINE - ASKED }, false);
    expect(denied.r).toMatchObject({
      ok: true,
      value: { kind: "committed", receipt: { result: "denied" } },
    });
    const certain = await offAnd({ uncertainty: () => 1_000 }, true);
    expect(certain.r).toMatchObject({
      ok: true,
      value: { kind: "committed", receipt: { result: "approved" } },
    });
  });

  it("absent enforcement refuses an approval enforcement_unavailable and leaves deny; an unbound scope refuses it scope_unbound", async () => {
    const t = await offAnd({ enforcement: () => false }, true);
    expect([t.controls, t.r, t.resolutions]).toMatchObject([
      { deny: true, approve: false, reason: "enforcement_unavailable" },
      { ok: true, value: { kind: "unavailable", reason: { code: "enforcement_unavailable" } } },
      [],
    ]);
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    m.proposals.set(1, readAt(1, "/fixture/data/b.txt"));
    expect(await m.mediator.list(m.session)).toMatchObject({
      ok: true,
      value: [{ scope: [], controls: { deny: true, approve: false, reason: "scope_unbound" } }],
    });
    expect(
      await m.mediator.answer(m.session, "op-1", submission(d.approval, d.binding)),
    ).toMatchObject({
      ok: true,
      value: { kind: "unavailable", reason: { code: "scope_unbound" } },
    });
  });

  it("a failed append is unavailable, never a receipt: the approval stays pending and its operation is absent", async () => {
    const t = await offAnd({ wrapSink: failing }, true);
    expect([t.r, t.resolutions]).toMatchObject([
      { ok: true, value: { kind: "unavailable", reason: { code: "ledger_unavailable" } } },
      [],
    ]);
    expect(await t.m.mediator.reconcile(t.m.session, "op-1", commitment())).toMatchObject({
      ok: true,
      value: { kind: "absent" },
    });
    expect(await t.m.mediator.list(t.m.session)).toMatchObject({
      ok: true,
      value: [{ state: "pending", controls: { approve: true } }],
    });
  });

  it("a passed deadline answers with the deadline's typed denial", async () => {
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    m.world.clock.now = DEADLINE;
    expect(
      await m.mediator.answer(m.session, "op-1", submission(d.approval, d.binding)),
    ).toMatchObject({ ok: true, value: { kind: "already-resolved" } });
    expect(
      (await m.world.resolutions()).map((e) => [
        (e.payload as ApprovalResolved).resolution,
        (e.payload as { code?: string }).code,
      ]),
    ).toEqual([["system-denied", "approval_expired"]]);
  });
});

describe("history apart from a current refusal, and reconciliation without a second approval (AC4; REQ-SEC-627)", () => {
  it("shows a historical approval and the dispatch refusal that followed it as separate items, with no control live", async () => {
    const w = await continuationWorld();
    const { identity, session } = localIdentity();
    const m = createApprovalMediator({
      run: RUN,
      sink: w.ledger.sink(RUN),
      reader: w.ledger,
      route: ROUTE as never,
      point: w.decisions.point,
      current: w.ctx,
      wait: waitStandIn,
      clock: { now: () => w.clock.now },
      identity,
      proposed: (n) => w.proposals.get(n),
      issuance: w.stage,
    });
    if (!m.ok) {
      throw new Error(m.error.code);
    }
    const d = await w.ask(readEffect(1));
    const a = await m.value.answer(session, "op-1", submission(d.approval, d.binding));
    const key =
      a.ok && a.value.kind === "committed" && a.value.receipt.result === "approved"
        ? a.value.receipt.issuance
        : undefined;
    w.now.generation = { placement: 1 };
    expect(await w.stage.continue(key as never)).toMatchObject({
      state: "refused",
      result: { reason: { code: "enforcement_changed" } },
    });
    const l = await m.value.list(session);
    const v = l.ok ? (l.value[0] as ApprovalView) : undefined;
    expect(v).toMatchObject({
      state: "approved",
      controls: { deny: false, approve: false, reason: "already_resolved" },
      history: [
        { kind: "answered", result: "approved", decider: "p-1" },
        { kind: "dispatch-refused", code: "enforcement_changed" },
      ],
    });
    expect(v?.history.map((h) => h.record.stream.kind)).toEqual(["run", "control"]);
  });

  it("reconciles an uncertain operation id to its recorded receipt and never resolves or issues twice", async () => {
    const m = await mediatorRig({ wrapSink: lostAck });
    const d = askOf(await m.ask());
    const lost = await m.mediator.answer(m.session, "op-1", submission(d.approval, d.binding));
    expect(lost).toMatchObject({ ok: true, value: { kind: "unavailable" } });
    const found = await m.mediator.reconcile(m.session, "op-1", commitment());
    expect(found).toMatchObject({
      ok: true,
      value: { kind: "visible", value: { result: "approved" } },
    });
    const resent = await m.restart().answer(m.session, "op-1", submission(d.approval, d.binding));
    expect(
      resent.ok &&
        resent.value.kind === "committed" &&
        found.ok &&
        found.value.kind === "visible" &&
        resent.value.receipt,
    ).toEqual(found.ok && found.value.kind === "visible" && found.value.value);
    expect(await m.mediator.reconcile(m.session, "op-1", commitment("2"))).toMatchObject({
      ok: true,
      value: { kind: "binding-conflict" },
    });
    expect((await m.world.resolutions()).length).toBe(1);
  });
});

describe("a record at a prior contract revision is never listed or answered (AC5; REQ-ARCH-815)", () => {
  it("omits the approval from list and answers submission-refused unsupported-revision, recording nothing", async () => {
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    const patched = m.restart({ reader: patchedReader(m.world.ledger, d.approval) });
    expect(await patched.list(m.session)).toEqual({ ok: true, value: [] });
    expect(await patched.answer(m.session, "op-1", submission(d.approval, d.binding))).toEqual({
      ok: true,
      value: {
        kind: "submission-refused",
        operation: { scope: RUN.scope, principal: "p-1", id: "op-1" },
        reason: "unsupported-revision",
      },
    });
    expect(await m.world.resolutions()).toEqual([]);
  });
});
