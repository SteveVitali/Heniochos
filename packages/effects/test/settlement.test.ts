// T40 AC1–AC6 at the fixture layer: the recovery guards and run-close settlement over the ledger's
// memory store, with fixture time and T39's fakes of the fence, revalidate and hold seams. An earlier
// writer stops at a lifecycle boundary and a later one recovers, as in recovery.test.ts; the real
// SIGKILL cut-offs of AC3 are in settlement-kill.test.ts.
import type { EventEnvelope, RecordRef } from "@heniochos/contracts";
import type { Decision } from "@heniochos/contracts/authority";
import type {
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectTicket,
  RecoveryActions,
  RecoveryReport,
} from "@heniochos/contracts/run";
import {
  EFFECT_WORDING,
  admitRecoveryWork,
  attemptCount,
  closeWith,
  effectKey,
  markerDraft,
  reconcileWork,
  wordingOf,
} from "@heniochos/effects";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type GateRig, cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";
import {
  PRE,
  VARIANTS,
  type Variant,
  actions,
  fence,
  memoryWorld,
  ok,
  reservations,
  revalidator,
} from "./fixtures/recovery.fixture.js";
import { HEADER } from "./fixtures/ledger.fixture.js";
import { CLOSING, completed, lastEvent, recoverySink } from "./fixtures/settlement.fixture.js";

const SETTLED = "effects.effect.settled";
const DISPATCHED = "effects.effect.dispatched";
const RESOLVED = "effects.effect.resolved";
const PLACEMENTS = ["placement-1"] as never;
const value = <T>(r: { ok: boolean; value?: T; error?: { code: string } }): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error?.code}`);
  }
  return r.value as T;
};
const codeOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
const ofEffect = async (r: GateRig, kind: string, effect: number) =>
  (await r.events([kind])).filter((e) => e.scope.effect === effect);
const outcomes = async (r: GateRig, effect: number) =>
  (await ofEffect(r, SETTLED, effect)).map(
    (e) => (e.payload as { outcome: EffectOutcome }).outcome,
  );
const row = (rep: RecoveryReport, effect: number) =>
  rep.effects.find((x) => x.effect === effect) as RecoveryReport["effects"][number];
const unacked = (tool: string) =>
  ({ kind: "timeout", tool, stop: "cooperative", acknowledged: false }) as EffectOutcome;
const timeout = { kind: "timeout", stop: "cooperative", acknowledged: false };

/** An earlier writer begins one effect per variant and dispatches it (B2), or only begins it (B1b). */
async function crashed(
  names: readonly Variant[],
  boundary: "B1b" | "B2" = "B2",
  o: Parameters<typeof gateRig>[0] = {},
) {
  const r = await gateRig({ producers: CLOSING, ...o });
  const before = r.gate();
  const tickets: EffectTicket[] = [];
  for (const v of names) {
    const t = value(await before.begin(proposal(VARIANTS[v]), r.context));
    tickets.push(t);
    if (boundary === "B2") {
      value(await before.dispatch(t, v === "Ip" ? { precondition: PRE } : undefined));
    }
  }
  return { r, tickets, world: memoryWorld(), variants: names };
}
type Crashed = Awaited<ReturnType<typeof crashed>>;
/** Process `pid` takes the run over and recovers it with `acts` (default: T39's actions over the world) and the fake seams. */
async function recovered(
  c: Crashed,
  pid: number,
  o: {
    readonly acts?: (base: RecoveryActions) => RecoveryActions;
    readonly verdict?: "permit" | "deny";
    readonly cancel?: AbortSignal;
    readonly fault?: () => void;
  } = {},
) {
  const leased = await c.r.acquire(pid, CLOSING);
  const base = actions(c.world, (e) => c.variants[e - 1] as Variant);
  const gate = c.r.gate(
    {},
    {
      lease: leased.lease,
      fence: fence("confirmed", () => leased.writer, c.r.ledger.reader),
      revalidator: revalidator(o.verdict),
      reservations: reservations(),
      ...(o.cancel ? { cancel: o.cancel } : {}),
    },
    leased.writer,
  );
  const report = value(
    await gate.recover({
      takeover: leased.resumed,
      placements: PLACEMENTS,
      context: c.r.context,
      actions: o.acts ? o.acts(base) : base,
    }),
  );
  return { report, gate, leased };
}

describe("recorded arguments and the first marker's precondition (AC1, REQ-RUN-308)", () => {
  // A never-dispatched permit presented with other arguments then settles `abandoned{recheck_denied}` (REQ-RUN-307, T41); an in-doubt one stays in doubt.
  it("refuses a recovery attempt whose presented arguments' digest differs from the intent's, with no marker and no execution", async () => {
    for (const boundary of ["B2", "B1b"] as const) {
      for (const change of [
        { args: cref("b"), argsDigest: cref("b").digest },
        { argsDigest: cref("b").digest },
        { args: cref("b") },
      ]) {
        const c = await crashed(["In"], boundary);
        const calls: string[] = [];
        const { report } = await recovered(c, 2, {
          acts: (b) => ({
            ...b,
            propose: (s) => ({ ...b.propose(s), ...change }) as never,
            execute: async (s, p) => (calls.push("execute"), b.execute(s, p)),
          }),
        });
        expect([
          boundary,
          row(report, 1).reason,
          row(report, 1).state,
          (await ofEffect(c.r, DISPATCHED, 1)).length,
          calls,
        ]).toEqual([
          boundary,
          "digest_mismatch",
          boundary === "B2" ? "in_doubt" : "abandoned",
          boundary === "B2" ? 1 : 0,
          [],
        ]);
      }
      const control = await crashed(["In"], boundary);
      expect(row((await recovered(control, 2)).report, 1).state).toBe("settled");
    }
  });

  it("re-executes a precondition effect under its first marker's precondition, whatever the current state or a later marker says", async () => {
    const c = await crashed(["Ip"]);
    // A later process recomputed the precondition from the changed current state and recorded it on attempt 2.
    const changed = { pre: `sha256:${"a".repeat(64)}`, post: `sha256:${"b".repeat(64)}` } as const;
    const later = await c.r.acquire(2, CLOSING);
    await later.writer.append([
      markerDraft(1, {
        attempt: 2,
        fence: later.writer.fence.fence,
        deadline: "2026-01-01T00:01:00.000Z",
        precondition: changed,
      }),
    ]);
    const seen: unknown[] = [];
    const { report } = await recovered(c, 3, {
      acts: (b) => ({
        ...b,
        execute: async (s, p) => (seen.push(p.precondition), b.execute(s, p)),
      }),
    });
    const markers = (await ofEffect(c.r, DISPATCHED, 1)).map(
      (e) => (e.payload as { precondition?: unknown }).precondition,
    );
    expect([row(report, 1).state, seen, markers]).toEqual(["settled", [PRE], [PRE, changed, PRE]]);
  });
});

describe("an unacknowledged stop of an idempotent effect is re-executed, never handed to the model (AC2, REQ-RUN-317)", () => {
  it("re-executes a keyed effect as attempt 2 under its own key and settles with that outcome", async () => {
    const r = await gateRig();
    const world = memoryWorld();
    const permits: DispatchPermit[] = [];
    const view = value(
      await r.gate().run(proposal(VARIANTS.Ik), r.context, async (p) => {
        permits.push(p);
        if (!world.hasKey(p.key)) {
          world.apply(1, p.key);
        }
        return p.attempt === 1 ? unacked("acme-send") : ok("acme-send");
      }),
    );
    const key = value(effectKey({ runId: r.writer.run.run, effect: 1 }));
    expect([view.state, view.outcome.kind, view.attempts, wordingOf(view)]).toEqual([
      "settled",
      "ok",
      2,
      undefined,
    ]);
    expect([
      permits.map((p) => [p.attempt, p.key]),
      world.applied(1),
      (await outcomes(r, 1)).map((o) => o.kind),
    ]).toEqual([
      [
        [1, key],
        [2, key],
      ],
      1,
      ["ok"],
    ]);
    expect(
      (await ofEffect(r, SETTLED, 1)).map((e) => (e.payload as { attempt: number }).attempt),
    ).toEqual([2]);
    // The unacknowledged attempt is told to stop hard before its re-execution starts.
    expect([
      permits[0]?.signal.aborted,
      permits[0]?.kill.aborted,
      permits[1]?.kill.aborted,
    ]).toEqual([true, true, false]);
  });

  it("re-executes a precondition effect under the precondition its preparation recorded, never reading it again", async () => {
    const r = await gateRig();
    const seen: unknown[] = [];
    let prepared = 0;
    const view = value(
      await r
        .gate()
        .run(
          proposal(VARIANTS.Ip),
          r.context,
          async (p) => (
            seen.push(p.precondition),
            p.attempt === 1 ? unacked("acme-send") : ok("acme-send")
          ),
          { prepare: async () => ((prepared += 1), { precondition: PRE }) },
        ),
    );
    expect([view.state, seen, prepared, (await r.groups()).map((g) => g.join())]).toEqual([
      "settled",
      [PRE, PRE],
      1,
      ["effects.effect.intended,authority.decision.recorded", DISPATCHED, DISPATCHED, SETTLED],
    ]);
  });

  it("settles unknown when no new attempt may run, and never re-executes another class", async () => {
    const cancel = new AbortController();
    const r = await gateRig();
    const g = r.gate({}, { cancel: cancel.signal });
    const stopped = value(
      await g.run(
        proposal(VARIANTS.In),
        r.context,
        async () => (cancel.abort(), unacked("acme-send")),
      ),
    );
    expect([
      stopped.state,
      stopped.outcome,
      wordingOf(stopped),
      (await ofEffect(r, DISPATCHED, 1)).length,
    ]).toEqual([
      "settled_unknown",
      { kind: "unknown", tool: "acme-send", reason: "stop_unacknowledged" },
      EFFECT_WORDING.unknown,
      1,
    ]);
    const others = await gateRig();
    const calls: number[] = [];
    for (const v of ["X", "O"] as const) {
      value(
        await others
          .gate()
          .run(
            proposal(VARIANTS[v]),
            others.context,
            async (p) => (calls.push(p.attempt), unacked("acme-send")),
          ),
      );
    }
    expect([
      calls,
      (await outcomes(others, 1))[0]?.kind,
      (await outcomes(others, 2))[0]?.kind,
    ]).toEqual([[1, 1], "unknown", "timeout"]);
    // A direct settle of an unacknowledged stop above observe records unknown, never timeout (K3 §4.7 rule 3).
    const direct = await gateRig();
    const dg = direct.gate();
    const t = value(await dg.begin(proposal(VARIANTS.X), direct.context));
    value(await dg.dispatch(t));
    expect(
      value(await dg.settle(1, { ...timeout, tool: "acme-send" } as EffectOutcome)).outcome,
    ).toEqual({ kind: "unknown", tool: "acme-send", reason: "stop_unacknowledged" });
  });
});

describe("the durable attempt cap settles typed (AC3, REQ-RUN-341)", () => {
  /** Two later processes each cut the effect off once more after its marker: three durable attempts. */
  async function cutThrice(names: readonly Variant[]) {
    const c = await crashed(names);
    for (const pid of [2, 3]) {
      const w = (await c.r.acquire(pid, CLOSING)).writer;
      for (const [i, v] of names.entries()) {
        await w.append([
          markerDraft(i + 1, {
            attempt: pid,
            fence: w.fence.fence,
            deadline: "2026-01-01T00:01:00.000Z",
            ...(v === "Ip" ? { precondition: PRE } : {}),
          }),
        ]);
      }
    }
    return c;
  }
  it("settles a re-executable effect tool_error{resource_limit, crash_loop} and an at-most-once one unknown{crash_loop}, executing nothing", async () => {
    const c = await cutThrice(["P", "O", "In", "Ik", "Ip", "Xp"]);
    const calls: string[] = [];
    const { report } = await recovered(c, 4, {
      acts: (b) => ({
        ...b,
        execute: async (s, p) => (calls.push(`execute:${s.effect}`), b.execute(s, p)),
      }),
    });
    const crash = {
      kind: "tool_error",
      tool: "acme-send",
      errorClass: "resource_limit",
      reason: "crash_loop",
    };
    for (const e of [1, 2, 3, 4, 5]) {
      expect([
        e,
        row(report, e).state,
        row(report, e).reason,
        row(report, e).attempts,
        await outcomes(c.r, e),
      ]).toEqual([e, "settled", "attempt_cap_reached", 3, [crash]]);
    }
    expect([row(report, 6).action, row(report, 6).state, (await outcomes(c.r, 6))[0]]).toEqual([
      "probe",
      "settled_unknown",
      { kind: "unknown", tool: "acme-send", reason: "crash_loop" },
    ]);
    expect([
      calls,
      await attemptCount(c.r.ledger.reader, c.r.writer.run, 1),
      report.successClosure,
    ]).toEqual([[], 3, "refused"]);
  });

  it("counts durable markers only: an attempt cut off before its marker commits does not count", async () => {
    const armed = { point: -1 };
    const c = await crashed(["In"], "B2", { fault: armed });
    const w = (await c.r.acquire(2, CLOSING)).writer;
    await w.append([
      markerDraft(1, { attempt: 2, fence: w.fence.fence, deadline: "2026-01-01T00:01:00.000Z" }),
    ]);
    // The third attempt's marker never commits: the store faults on it, so nothing ran and nothing counts.
    const cut = await recovered(c, 3, {
      acts: (b) => ({ ...b, propose: (s) => ((armed.point = 0), b.propose(s)) }),
    });
    armed.point = -1;
    expect([
      row(cut.report, 1).reason,
      await attemptCount(c.r.ledger.reader, c.r.writer.run, 1),
    ]).toEqual(["append_refused", 2]);
    const again = await recovered(c, 4);
    expect([
      row(again.report, 1).state,
      row(again.report, 1).attempts,
      (await outcomes(c.r, 1)).map((o) => o.kind),
    ]).toEqual(["settled", 3, ["ok"]]);
  });

  it("resolves a settled unknown unresolved when its re-execution is capped, and follows the cap the plan recorded", async () => {
    const c = await cutThrice(["Ik"]);
    const w = (await c.r.acquire(4, CLOSING)).writer;
    value(
      await c.r.gate({}, { lease: w.lease }, w).settle(1, {
        kind: "unknown",
        tool: "acme-send",
        reason: "stop_unacknowledged",
      } as EffectOutcome),
    );
    const { report } = await recovered(c, 5);
    expect([
      row(report, 1).found,
      row(report, 1).state,
      (await ofEffect(c.r, RESOLVED, 1)).map((e) => e.payload),
    ]).toEqual([
      "settled_unknown",
      "unresolved",
      [{ correlationId: "e1", resolution: "unresolved", by: "reexecution" }],
    ]);
    const two = await gateRig({ producers: CLOSING });
    const g2 = two.gate({ maxAttempts: 2 });
    value(await g2.dispatch(value(await g2.begin(proposal(VARIANTS.O), two.context))));
    const w2 = (await two.acquire(2, CLOSING)).writer;
    await w2.append([
      markerDraft(1, { attempt: 2, fence: w2.fence.fence, deadline: "2026-01-01T00:01:00.000Z" }),
    ]);
    const rep = (await recovered({ r: two, tickets: [], world: memoryWorld(), variants: ["O"] }, 3))
      .report;
    expect([row(rep, 1).reason, row(rep, 1).attempts]).toEqual(["attempt_cap_reached", 2]);
  });

  it("has no second cap: every cap decision in the gate is T28's admitAttempt over the durable count", () => {
    const gate = readFileSync(new URL("../src/gate.ts", import.meta.url), "utf8");
    expect(gate).not.toMatch(/[<>]=?\s*[\w.?]*maxAttempts|maxAttempts\s*[<>]/u);
    expect(gate.match(/admitAttempt\(\s*reader,\s*run,\s*effect/gu)?.length).toBe(2);
  });
});

describe("never-dispatched effects settle abandoned with their reason; cancellation is re-read per wave (AC4, REQ-RUN-309, REQ-RUN-335)", () => {
  it("abandons for each of the four causes, and says not started", async () => {
    // A cancel before the marker.
    const cancel = new AbortController();
    const a = await gateRig();
    const ga = a.gate({}, { cancel: cancel.signal });
    const ta = value(await ga.begin(proposal(spec()), a.context));
    cancel.abort();
    expect(codeOf(await ga.dispatch(ta))).toBe("cancelled");
    // An expired approval: only past the request's recorded deadline.
    const b = await gateRig({ verdict: "ask" });
    const deadline = new Date(b.time.clock.now() + 60_000).toISOString();
    const ask = {
      ...b.decide,
      decide: async (e: never, ctx: never) =>
        ({ ...(await b.decide.decide(e, ctx)), deadline }) as Decision,
    };
    const gb = b.gate({}, { decide: ask });
    value(await gb.begin(proposal(spec()), b.context));
    const expired = {
      kind: "abandoned",
      tool: "acme-send",
      reason: "approval_expired",
    } as EffectOutcome;
    expect(codeOf(await gb.settle(1, expired))).toBe("outcome_invalid");
    b.time.advance(120_000);
    value(await gb.settle(1, expired));
    // A denied re-check on resume.
    const c = await crashed(["X"], "B1b");
    const denied = await recovered(c, 2, { verdict: "deny" });
    // The run's end: only the closing group abandons for it.
    const d = await gateRig({ producers: CLOSING });
    const gd = d.gate();
    value(await gd.begin(proposal(spec()), d.context));
    expect(
      codeOf(
        await gd.settle(1, {
          kind: "abandoned",
          tool: "acme-send",
          reason: "run_ended",
        } as EffectOutcome),
      ),
    ).toBe("outcome_invalid");
    const closed = value(await gd.close([completed()]));
    const reasons = [
      await outcomes(a, 1),
      await outcomes(b, 1),
      await outcomes(c.r, 1),
      await outcomes(d, 1),
    ].map((o) => (o[0] as { reason?: string }).reason);
    expect([
      reasons,
      row(denied.report, 1).state,
      closed.map((v) => [v.state, wordingOf(v)]),
    ]).toEqual([
      ["cancelled", "approval_expired", "recheck_denied", "run_ended"],
      "abandoned",
      [["abandoned", EFFECT_WORDING.abandoned]],
    ]);
    for (const r of [a, b, c.r, d]) {
      expect((await r.events([DISPATCHED])).length).toBe(0);
    }
  });

  it("commits a wave's markers as one group, and abandons the next wave whole on a cancel recorded during the first", async () => {
    const cancel = new AbortController();
    const r = await gateRig();
    const g = r.gate({}, { cancel: cancel.signal });
    const t = [];
    for (let i = 0; i < 4; i += 1) {
      t.push(value(await g.begin(proposal(VARIANTS.Ik, cref(String(i + 1))), r.context)));
    }
    const first = value(
      await g.wave([{ ticket: t[0] as EffectTicket }, { ticket: t[1] as EffectTicket }]),
    );
    const ran: number[] = [];
    // Wave 1 runs; the cancel is recorded while it does.
    for (const p of first.map((x) => value(x))) {
      ran.push(p.effect);
      cancel.abort();
      value(await g.settle(p.effect, ok("acme-send")));
    }
    const second = value(
      await g.wave([{ ticket: t[2] as EffectTicket }, { ticket: t[3] as EffectTicket }]),
    );
    const groups = (await r.groups()).map((x) => x.join());
    expect([second.map(codeOf), ran, await outcomes(r, 3), await outcomes(r, 4)]).toEqual([
      ["cancelled", "cancelled"],
      [1, 2],
      [{ kind: "abandoned", tool: "acme-send", reason: "cancelled" }],
      [{ kind: "abandoned", tool: "acme-send", reason: "cancelled" }],
    ]);
    expect(groups.slice(4)).toEqual([
      `${DISPATCHED},${DISPATCHED}`,
      SETTLED,
      SETTLED,
      `${SETTLED},${SETTLED}`,
    ]);
    expect((await r.events([DISPATCHED])).map((e) => e.scope.effect)).toEqual([1, 2]);
  });

  it("re-reads the cancel after every wait of the wave, and abandons a permitted effect on resume", async () => {
    const cancel = new AbortController();
    const r = await gateRig();
    const g = r.gate({}, { cancel: cancel.signal });
    const t = value(await g.begin(proposal(spec()), r.context));
    // The cancel lands while stage C's hook is awaited, after the wave began.
    const hook = { stageC: async () => (cancel.abort(), { ok: true, value: [] }) as never };
    const w = value(await g.wave([{ ticket: t, preparation: { hook } }]));
    expect([
      w.map(codeOf),
      (await r.events([DISPATCHED])).length,
      (await outcomes(r, 1))[0],
    ]).toEqual([["cancelled"], 0, { kind: "abandoned", tool: "acme-send", reason: "cancelled" }]);
    const resumed = new AbortController();
    resumed.abort();
    const c = await crashed(["Ik"], "B1b");
    const rep = (await recovered(c, 2, { cancel: resumed.signal })).report;
    expect([
      row(rep, 1).state,
      (await outcomes(c.r, 1))[0],
      (await c.r.events([DISPATCHED])).length,
    ]).toEqual(["abandoned", { kind: "abandoned", tool: "acme-send", reason: "cancelled" }, 0]);
  });
});

/** A run with an unknown nobody resolved (1), an effect still dispatched (2) and a settled one (3), closed. */
async function closedRun() {
  const r = await gateRig({ producers: CLOSING });
  const g = r.gate();
  value(await g.run(proposal(VARIANTS.X), r.context, async () => unacked("acme-send")));
  const live = value(
    await g.dispatch(value(await g.begin(proposal(VARIANTS.X, cref("b")), r.context))),
  );
  value(await g.run(proposal(VARIANTS.Ik, cref("c")), r.context, async () => ok("acme-send")));
  const before = (await r.events()).length;
  const views = value(await g.close([completed()]));
  const terminal = await lastEvent(r);
  return {
    r,
    g,
    live,
    before,
    views,
    terminal,
    ref: { stream: terminal.stream, seq: terminal.seq, hash: terminal.hash } as RecordRef,
  };
}

describe("run close settles everything open in the closing group (AC5, REQ-RUN-342)", () => {
  it("settles the dispatched effect unknown{run_closed} and resolves both unknowns unresolved by run_close, before the terminal event, in one group", async () => {
    const { r, live, before, views, terminal } = await closedRun();
    const group = (await r.events()).slice(before);
    expect(new Set(group.map((e) => e.commit)).size).toBe(1);
    expect(group.map((e) => [e.kind, e.scope.effect, e.payload])).toEqual([
      [RESOLVED, 1, { correlationId: "e1", resolution: "unresolved", by: "run_close" }],
      [
        SETTLED,
        2,
        {
          correlationId: "e2",
          attempt: 1,
          outcome: { kind: "unknown", tool: "acme-send", reason: "run_closed" },
          mediation: "mediated",
        },
      ],
      [RESOLVED, 2, { correlationId: "e2", resolution: "unresolved", by: "run_close" }],
      ["ledger.run.completed", undefined, completed().payload],
    ]);
    expect([
      terminal.kind,
      views.map((v) => [v.effect.ordinal, v.state, wordingOf(v)]),
      live.signal.aborted,
    ]).toEqual([
      "ledger.run.completed",
      [
        [1, "unresolved", EFFECT_WORDING.unknown],
        [2, "unresolved", EFFECT_WORDING.unknown],
      ],
      true,
    ]);
  });

  it("writes nothing after the terminal event: late settles, a second close and a raw append are refused", async () => {
    const { r, g, terminal } = await closedRun();
    expect([
      codeOf(await g.settle(2, ok("acme-send"))),
      codeOf(await g.close([completed()])),
      codeOf(
        await r.writer.tryAppend([
          markerDraft(2, { attempt: 2, fence: 1, deadline: "2026-01-01T00:01:00.000Z" }),
        ]),
      ),
    ]).toEqual(["subject_terminal", "subject_terminal", "closed"]);
    expect((await lastEvent(r)).seq).toBe(terminal.seq);
    const bad = await gateRig({ producers: CLOSING });
    const bg = bad.gate();
    for (const group of [
      [],
      [proposal(spec()) as never],
      [completed(), completed()],
      [markerDraft(1, { attempt: 1, fence: 1, deadline: "2026-01-01T00:01:00.000Z" }), completed()],
    ]) {
      expect(codeOf(await bg.close(group))).toBe("terminal_invalid");
    }
    expect((await bad.events()).length).toBe(2);
  });
});

/** `r`'s writer, which commits a settle's own group at once (`sent`) and answers it only after `release`. */
function heldSettle(r: GateRig) {
  let [release, committed] = [() => undefined as void, () => undefined as void];
  const held = new Promise<void>((x) => (release = x));
  const sent = new Promise<void>((x) => (committed = x));
  const append = async (group: readonly { readonly kind: string }[], ...rest: unknown[]) => {
    const refs = await (r.writer.append as (...a: unknown[]) => Promise<unknown>)(group, ...rest);
    if (group.length === 1 && group[0]?.kind === SETTLED) {
      committed();
      await held;
    }
    return refs;
  };
  const writer = new Proxy(r.writer, {
    get: (t, k) => {
      const v: unknown = k === "append" ? append : Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
  return { writer, sent, release: () => release() };
}

describe("closeWith: the closing group through the caller's own append (REQ-RUN-342)", () => {
  /** A gate over `w` with one effect dispatched. */
  async function dispatched(r: GateRig, w = r.writer) {
    const g = r.gate({}, {}, w);
    value(await g.dispatch(value(await g.begin(proposal(VARIANTS.X), r.context))));
    return g;
  }
  /** What a close wrote, or the reason the store refused its group. */
  const written = (r: GateRig, all: readonly { readonly kind: string }[]) =>
    r.writer.append(all as never).then(
      () => all.map((d) => d.kind),
      (e: unknown) => (e as { readonly error: { readonly reason?: string } }).error.reason,
    );

  it("folds a settle already sent first, so its effect settles once and is not listed", async () => {
    const r = await gateRig({ producers: CLOSING });
    const { writer, sent, release } = heldSettle(r);
    const g = await dispatched(r, writer);
    const settle = g.settle(1, ok("acme-send"));
    await sent;
    const closed = closeWith(g, [completed()], (all) => written(r, all));
    // A close that did not wait has written its group by the next turn.
    await new Promise((x) => setImmediate(x));
    release();
    expect([await closed, codeOf(await settle)]).toEqual([["ledger.run.completed"], "ok"]);
    expect((await outcomes(r, 1)).map((o) => o.kind)).toEqual(["ok"]);
  });

  it("refuses a settle that comes during the write, and lists its effect in the terminal's one group", async () => {
    const r = await gateRig({ producers: CLOSING });
    const g = await dispatched(r);
    value(await g.begin(proposal(VARIANTS.X, cref("b")), r.context));
    const before = (await r.events()).length;
    let late: string | undefined;
    const closed = await closeWith(g, [completed()], async (all) => {
      late = codeOf(await g.settle(1, ok("acme-send")));
      return written(r, all);
    });
    const group = (await r.events()).slice(before);
    expect([late, closed]).toEqual(["subject_terminal", group.map((e) => e.kind)]);
    expect(new Set(group.map((e) => e.commit)).size).toBe(1);
    expect(group.map((e) => [e.kind, e.scope.effect, e.payload])).toMatchObject([
      [SETTLED, 1, { outcome: { kind: "unknown", reason: "run_closed" } }],
      [RESOLVED, 1, { resolution: "unresolved", by: "run_close" }],
      [SETTLED, 2, { outcome: { kind: "abandoned", reason: "run_ended" } }],
      ["ledger.run.completed", undefined, completed().payload],
    ]);
    // The run is terminal: a second close is given its own group alone.
    expect(await closeWith(g, [completed()], async (all) => all.length)).toBe(1);
  });

  it("passes the append's own error through and closes nothing: the effect still settles, and a later close lists none", async () => {
    const r = await gateRig({ producers: CLOSING });
    const g = await dispatched(r);
    const lost = Object.assign(new Error("lost"), { error: { code: "superseded" } });
    await expect(closeWith(g, [completed()], () => Promise.reject(lost))).rejects.toBe(lost);
    expect(codeOf(await g.settle(1, ok("acme-send")))).toBe("ok");
    expect(value(await g.close([completed()]))).toEqual([]);
  });

  it("gives a gate whose lease was lost the group alone, and refuses one effects did not build", async () => {
    const r = await gateRig({ producers: CLOSING });
    let lose: (why: "superseded") => void = () => undefined;
    const lease = { ...r.writer.lease, onLost: (f: typeof lose) => ((lose = f), () => undefined) };
    const g = r.gate({}, { lease } as never);
    value(await g.dispatch(value(await g.begin(proposal(VARIANTS.X), r.context))));
    lose("superseded");
    expect(await closeWith(g, [completed()], async (all) => all.length)).toBe(1);
    let called = false;
    const other = closeWith({ ...g }, [completed()], async () => (called = true));
    await expect(other).rejects.toMatchObject({ refusal: { code: "gate_unknown" } });
    expect(called).toBe(false);
  });
});

describe("after terminality: the recovery stream and recovery-work runs (AC6, REQ-ARCH-802)", () => {
  it("refuses every new action on the terminal subject, including a fresh gate's, and writes reconciliations to its recovery stream only", async () => {
    const { r, g, ref } = await closedRun();
    const head = (await lastEvent(r)).seq;
    const fresh = r.gate();
    const probe = proposal(spec({ class: "observe" }), cref("d"), "acme-lookup", {
      parent: 1,
    } as never);
    const tries = [
      await g.begin(probe, r.context),
      await g.run(probe, r.context, async () => ok("acme-lookup")),
      await fresh.begin(probe, r.context),
      await fresh.wave([]),
      await g.recover({} as never),
      await (r.gate({}, { revalidator: revalidator() }) as EffectGate).recover({
        takeover: { fence: 1 },
      } as never),
    ];
    expect(tries.map(codeOf)).toEqual(tries.map(() => "subject_terminal"));
    const late = { resolution: "applied", by: "late_result" } as const;
    expect([
      codeOf(await g.resolve(1, { resolution: "applied", by: "probe" })),
      codeOf(await g.resolve(1, { resolution: "compensated", by: "compensation" })),
      codeOf(await g.resolve(3, late)),
      codeOf(await g.resolve(1, late)),
    ]).toEqual([
      "recovery_work_required",
      "recovery_work_required",
      "effect_not_unresolved",
      "recovery_stream_missing",
    ]);
    const sink = recoverySink(r, ref);
    const rg = r.gate({}, { recovery: sink });
    value(await rg.resolve(1, late));
    expect([
      codeOf(await rg.resolve(1, late)),
      (await sink.read()).map((e) => [e.kind, e.scope.effect, e.payload]),
      (await lastEvent(r)).seq,
    ]).toEqual(["append_refused", [[RESOLVED, 1, { correlationId: "e1", ...late }]], head]);
  });

  it("admits a separate recovery-work run with the transferred protected account, and records what its probe found on the subject's recovery stream", async () => {
    const r = await gateRig({ producers: CLOSING });
    const g = r.gate();
    for (const [v, arg] of [
      ["Xp", "a"],
      ["X", "b"],
    ] as const) {
      value(
        await g.run(proposal(VARIANTS[v], cref(arg)), r.context, async () => unacked("acme-send")),
      );
    }
    const work = value(await r.ledger.createRun(HEADER, CLOSING));
    const protectedWork = { id: "acct-protected-1", scope: r.writer.run.scope } as never;
    const deps = {
      reader: r.ledger.reader,
      closure: {
        protected: { events: 64, metadataBytes: 65_536, contentBytes: 0, work: protectedWork },
      },
    };
    const request = (o: object = {}) =>
      ({
        subject: r.writer.run,
        terminal: { run: r.writer.run, seq: 1, hash: "sha256:" },
        effect: 1,
        work: "probe",
        run: work.run,
        ...o,
      }) as never;
    expect(codeOf(await admitRecoveryWork(request(), deps))).toBe("subject_open");
    value(await g.close([completed()]));
    const t = await lastEvent(r);
    const terminal = { run: r.writer.run, seq: t.seq, hash: t.hash };
    const refusals = [
      request(),
      request({ terminal, run: r.writer.run }),
      request({ terminal, effect: 9 }),
      request({ terminal, effect: 2 }),
      request({ terminal, work: "compensation" }),
    ];
    expect(
      await Promise.all(refusals.map(async (q) => codeOf(await admitRecoveryWork(q, deps)))),
    ).toEqual([
      "terminal_mismatch",
      "recovery_work_not_separate",
      "effect_unknown",
      "work_undeclared",
      "work_undeclared",
    ]);
    const admitted = value(await admitRecoveryWork(request({ terminal }), deps));
    expect(admitted.account).toEqual(protectedWork);
    // The work run's probe is its own effect, decided under current authority and funded by the transferred account.
    const wg = r.gate({}, {}, work);
    const ctx = { ...r.context, run: work.run, budgetAccount: admitted.account };
    value(
      await wg.run(
        proposal(spec({ class: "observe" }), cref("e"), "acme-lookup"),
        ctx as never,
        async () => ok("acme-lookup"),
      ),
    );
    const settled = (
      await (async () => {
        const out: EventEnvelope[] = [];
        for await (const e of r.ledger.reader.events(work.run, { kinds: [SETTLED] })) {
          out.push(e);
        }
        return out;
      })()
    )[0] as EventEnvelope;
    const evidence = { stream: settled.stream, seq: settled.seq, hash: settled.hash } as RecordRef;
    const sink = recoverySink(r, { stream: t.stream, seq: t.seq, hash: t.hash } as RecordRef);
    const applied = { resolution: "applied", by: "probe", evidence } as const;
    expect([
      codeOf(
        await reconcileWork(
          admitted,
          { ...applied, evidence: { ...evidence, stream: t.stream } as never },
          { ...deps, recovery: sink },
        ),
      ),
      codeOf(
        await reconcileWork(admitted, { ...applied, by: "late_result" } as never, {
          ...deps,
          recovery: sink,
        }),
      ),
      codeOf(await reconcileWork(admitted, applied, deps)),
    ]).toEqual(["evidence_invalid", "evidence_invalid", "recovery_stream_missing"]);
    value(await reconcileWork(admitted, applied, { ...deps, recovery: sink }));
    expect([
      (await sink.read()).map((e) => [e.kind, e.scope.effect, (e.payload as { by: string }).by]),
      (await lastEvent(r)).seq,
    ]).toEqual([[[RESOLVED, 1, "probe"]], t.seq]);
  });
});
