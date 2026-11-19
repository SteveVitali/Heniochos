// T39 AC1–AC7 at the fixture layer: `EffectGate.recover` over the ledger's memory store, after a
// takeover, with fixture time, fakes of the fence, revalidate and hold seams, and a world that counts
// applications. Each case crashes an earlier writer at a lifecycle boundary (it stops writing there)
// and recovers in a new writer; `recovery-kill.test.ts` repeats the boundaries with real SIGKILLs.
import type { EventEnvelope, RecordRef } from "@heniochos/contracts";
import type {
  EffectGate,
  EffectOutcome,
  EffectTicket,
  LedgerReader,
  RecoveryReport,
  RunLease,
} from "@heniochos/contracts/run";
import { RECOVERY_STEPS } from "@heniochos/contracts/run";
import {
  RECOVERY_TABLE,
  effectDelivery,
  effectKey,
  intendedDraft,
  markerDraft,
  planPolicy,
  recoveryAction,
} from "@heniochos/effects";
import { describe, expect, it } from "vitest";
import { type GateRig, PRODUCERS, cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";
import {
  type FenceMode,
  PRE,
  VARIANTS,
  VARIANT_NAMES,
  type Variant,
  type World,
  actions,
  fence,
  memoryWorld,
  ok,
  reservations,
  revalidator,
} from "./fixtures/recovery.fixture.js";

const SETTLED = "effects.effect.settled";
const DISPATCHED = "effects.effect.dispatched";
const WITH_SANDBOX = [...PRODUCERS, { part: "sandbox" }];
const PLACEMENTS = ["placement-1"] as never;
const value = <T>(r: { ok: boolean; value?: T; error?: { code: string } }): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error?.code}`);
  }
  return r.value as T;
};
type Boundary = "B1b" | "B2" | "B4" | "B5";

interface Crashed {
  readonly r: GateRig;
  readonly world: World;
  readonly variants: Map<number, Variant>;
  readonly tickets: EffectTicket[];
}
/** An earlier writer begins one effect per variant and stops at `boundary`: no marker, a marker only, the world changed, or settled. */
async function crash(
  names: readonly Variant[],
  boundary: Boundary,
  config: Parameters<GateRig["gate"]>[0] = {},
  fault?: { point: number },
): Promise<Crashed> {
  const r = await gateRig(fault ? { fault } : {});
  const before = r.gate(config);
  const world = memoryWorld();
  const variants = new Map<number, Variant>();
  const tickets: EffectTicket[] = [];
  for (const v of names) {
    const t = value(await before.begin(proposal(VARIANTS[v]), r.context));
    variants.set(t.effect.ordinal, v);
    tickets.push(t);
    if (boundary === "B1b") {
      continue;
    }
    const p = value(await before.dispatch(t, v === "Ip" ? { precondition: PRE } : undefined));
    if (boundary === "B2") {
      continue;
    }
    world.apply(t.effect.ordinal, p.key);
    if (boundary === "B5") {
      value(await before.settle(t.effect.ordinal, ok("acme-send")));
    }
  }
  return { r, world, variants, tickets };
}

interface Recovered {
  readonly report: RecoveryReport;
  readonly gate: EffectGate;
  readonly log: string[];
  readonly calls: string[];
  readonly rv: ReturnType<typeof revalidator>;
  readonly holds: ReturnType<typeof reservations>;
}
/** A new process takes the run over and recovers it; `log` records the seams in the order recovery reached them. */
async function recover(
  c: Crashed,
  o: {
    readonly fence?: FenceMode | "none";
    readonly pid?: number;
    readonly verdict?: "permit" | "deny" | "ask";
    readonly consistency?: "read-your-writes" | "eventual";
    readonly reader?: (inner: LedgerReader) => LedgerReader;
    readonly receipt?: unknown;
    readonly onExecute?: (key: string) => Promise<void>;
  } = {},
): Promise<Recovered> {
  const leased = await c.r.acquire(o.pid ?? 2, WITH_SANDBOX);
  const log: string[] = [];
  const calls: string[] = [];
  const base = o.reader ? o.reader(c.r.ledger.reader) : c.r.ledger.reader;
  const reader = new Proxy(base, {
    get: (t, k) =>
      k === "events"
        ? (run: never, opt?: { kinds?: readonly string[] }) => (
            opt?.kinds?.includes("effects.effect.intended") && log.push("fold"),
            t.events(run, opt)
          )
        : (Reflect.get(t, k) as unknown),
  });
  const lease = new Proxy(leased.lease, {
    get: (t, k) =>
      k === "renew"
        ? (opt?: never) => (log.push("acquire"), t.renew(opt))
        : (Reflect.get(t, k) as unknown),
  }) as RunLease;
  const f =
    o.fence === "none"
      ? undefined
      : fence(o.fence ?? "confirmed", () => leased.writer, c.r.ledger.reader, log);
  const rv = revalidator(o.verdict);
  const holds = reservations();
  const gate = c.r.gate(
    {},
    { reader, lease, ...(f ? { fence: f } : {}), revalidator: rv, reservations: holds },
    leased.writer,
  );
  const acts = actions(
    c.world,
    (e) => c.variants.get(e) as Variant,
    { calls },
    o.consistency ? { consistency: o.consistency } : {},
  );
  const logged = {
    ...acts,
    execute: async (s: never, p: { key: string }) => (
      log.push("act"),
      await o.onExecute?.(p.key),
      acts.execute(s, p as never)
    ),
  };
  const report = value(
    await gate.recover({
      takeover: leased.resumed,
      placements: PLACEMENTS,
      context: c.r.context,
      actions: logged,
      ...(o.receipt ? { receipt: o.receipt as never } : {}),
    } as never),
  );
  log.push("report");
  return { report, gate, log, calls, rv, holds };
}
const row = (rep: RecoveryReport, effect: number) =>
  rep.effects.find((x) => x.effect === effect) as RecoveryReport["effects"][number];
const settles = async (r: GateRig, effect: number) =>
  (await r.events([SETTLED])).filter((e) => e.scope.effect === effect);
const markers = async (r: GateRig, effect: number) =>
  (await r.events([DISPATCHED])).filter((e) => e.scope.effect === effect).length;

describe("one procedure in one order (AC1, REQ-RUN-340)", () => {
  it("acquires, fences, folds, acts and reports, in that order, and the report says so", async () => {
    const c = await crash(["In"], "B2");
    const { report, log } = await recover(c);
    expect(report.steps).toEqual([...RECOVERY_STEPS]);
    const at = (s: string) => log.findIndex((x) => x.startsWith(s));
    expect(
      [at("acquire"), at("fence"), at("fold"), at("act"), at("report")].every(
        (x, i, a) => x >= 0 && (i === 0 || x > (a[i - 1] as number)),
      ),
    ).toBe(true);
    expect(report.takeover).toMatchObject({ fence: 2, previousFence: 1, reason: "holder_dead" });
  });

  it("writes no unknown while the plan still offers a definite action: a probe settles, a missing stop holds", async () => {
    const fenced = await crash(["Cp"], "B2");
    const a = await recover(fenced);
    expect([
      row(a.report, 1).action,
      row(a.report, 1).state,
      (await settles(fenced.r, 1)).map(
        (e) => (e.payload as { outcome: EffectOutcome }).outcome.kind,
      ),
    ]).toEqual(["probe", "settled", ["ok"]]);
    const unfenced = await crash(["Cp"], "B2");
    const b = await recover(unfenced, { fence: "cooperative" });
    expect([
      row(b.report, 1).action,
      row(b.report, 1).state,
      (await settles(unfenced.r, 1)).length,
    ]).toEqual(["quarantine", "in_doubt", 0]);
  });

  it("never infers an unknown from an absent event: a hidden marker or settle yields none, and the store's slots refuse a second one", async () => {
    const hide =
      (kind: string) =>
      (inner: LedgerReader): LedgerReader => ({
        ...inner,
        get: (ref, opt) => inner.get(ref, opt),
        head: (run, opt) => inner.head(run, opt),
        events: (run, opt) =>
          (async function* () {
            for await (const e of inner.events(run, opt)) {
              if (e.kind !== kind) {
                yield e;
              }
            }
          })() as never,
      });
    const hiddenMarker = await crash(["X"], "B2");
    const a = await recover(hiddenMarker, { reader: hide(DISPATCHED) });
    expect([
      row(a.report, 1).found,
      (await settles(hiddenMarker.r, 1)).length,
      await markers(hiddenMarker.r, 1),
      hiddenMarker.world.applied(1),
    ]).toEqual(["permitted", 0, 1, 0]);
    const hiddenSettle = await crash(["X"], "B5");
    await recover(hiddenSettle, { reader: hide(SETTLED) });
    expect(
      (await settles(hiddenSettle.r, 1)).map(
        (e) => (e.payload as { outcome: EffectOutcome }).outcome.kind,
      ),
    ).toEqual(["ok"]);
  });
});

describe("committed before visible, never re-executed, the interrupted effect exposed (AC2, REQ-POS-901, REQ-POS-802)", () => {
  it("leaves every settled effect alone, with no executor, probe or compensation called", async () => {
    const c = await crash(VARIANT_NAMES, "B5");
    const { report, calls } = await recover(c);
    expect(report.effects.map((x) => x.action)).toEqual(VARIANT_NAMES.map(() => "none"));
    expect(calls).toEqual([]);
    expect(report.interrupted).toEqual([]);
  });

  it("commits each outcome before it reports it, and a settle that fails to commit is never reported, its attempt re-run only by the next recovery", async () => {
    const armed = { point: -1 };
    const c = await crash(["In"], "B2", {}, armed);
    const seen: number[] = [];
    const cut = await recover(c, {
      onExecute: async () => (seen.push((await settles(c.r, 1)).length), void (armed.point = 0)),
    });
    armed.point = -1;
    expect([
      seen,
      row(cut.report, 1).state,
      row(cut.report, 1).reason,
      (await settles(c.r, 1)).length,
      await markers(c.r, 1),
    ]).toEqual([[0], "in_doubt", "append_refused", 0, 2]);
    const again = await recover(c, { pid: 3 });
    expect([
      row(again.report, 1).state,
      (await settles(c.r, 1)).length,
      await markers(c.r, 1),
    ]).toEqual(["settled", 1, 3]);
  });

  it("names the interrupted effect with its attempt and the stable key, the same on every attempt and every recovery", async () => {
    const c = await crash(["Ik", "X"], "B4");
    const permits: string[] = [];
    const a = await recover(c, {
      fence: "cooperative",
      onExecute: async (key) => void permits.push(key),
    });
    const key = (e: number) => value(effectKey({ runId: c.r.writer.run.run, effect: e }));
    expect(a.report.interrupted).toEqual([
      { effect: 1, tool: "acme-send", attempt: 1, key: key(1) },
      { effect: 2, tool: "acme-send", attempt: 1, key: key(2) },
    ]);
    const b = await recover(c, { pid: 3 });
    expect([
      c.tickets.map((t) => t.key),
      permits,
      a.report.effects.map((x) => x.key),
      b.report.effects.map((x) => x.key),
    ]).toEqual([[key(1), key(2)], [key(1)], [key(1), key(2)], [key(1), key(2)]]);
    expect([c.world.applied(1), c.world.applied(2)]).toEqual([1, 1]);
  });
});

describe("the per-class order of the recorded plan (AC3, REQ-RUN-313)", () => {
  const EXPECTED: Record<Variant, [string, string, string]> = {
    P: ["recompute", "settled", "settled"],
    O: ["reexecute", "settled", "settled"],
    In: ["reexecute", "settled", "settled"],
    Ik: ["reexecute", "settled", "settled"],
    Ip: ["reexecute", "settled", "settled"],
    C: ["compensate", "resolved", "resolved"],
    Cp: ["probe", "settled", "settled"],
    X: ["surface", "settled_unknown", "settled_unknown"],
    Xp: ["probe", "settled", "settled"],
  };
  it("takes the action the plan records for one in-doubt effect of each class, before (B2) and after (B4) the world changed", async () => {
    for (const boundary of ["B2", "B4"] as const) {
      const c = await crash(VARIANT_NAMES, boundary);
      const { report } = await recover(c);
      for (const [i, v] of VARIANT_NAMES.entries()) {
        const x = row(report, i + 1);
        expect([v, x.action, x.state]).toEqual([
          v,
          (EXPECTED[v] as string[])[0],
          (EXPECTED[v] as string[])[boundary === "B2" ? 1 : 2],
        ]);
        // The table's action is what the recorded plan's doubt action selects.
        expect(x.action).toBe(
          recoveryAction(
            "in_doubt",
            VARIANTS[v].class,
            value(
              effectDelivery({
                runId: c.r.writer.run.run,
                effect: i + 1,
                argsDigest: cref("a").digest,
                spec: VARIANTS[v],
              }),
            ).recovery,
          ),
        );
      }
      // At most one application of each at-most-once effect; the keyed and precondition ones deduplicate.
      for (const v of ["Ik", "Ip", "C", "Cp", "X", "Xp"] as const) {
        expect([v, c.world.applied(VARIANT_NAMES.indexOf(v) + 1)]).toEqual([
          v,
          boundary === "B2" && v === "X" ? 0 : boundary === "B2" && v === "C" ? 0 : 1,
        ]);
      }
      expect(c.world.compensated(VARIANT_NAMES.indexOf("C") + 1)).toBe(true);
    }
    expect(RECOVERY_TABLE.permitted).toBe("dispatch");
  });

  it("dispatches a never-started effect's first attempt after revalidation, and leaves a pending approval pending", async () => {
    const c = await crash(["X", "Cp"], "B1b");
    const { report, rv } = await recover(c, { fence: "cooperative" });
    expect(report.effects.map((x) => [x.found, x.action, x.state, x.attempts])).toEqual([
      ["permitted", "dispatch", "settled", 1],
      ["permitted", "dispatch", "settled", 1],
    ]);
    expect(rv.calls).toEqual(["resume:1", "resume:2"]);
    const asked = await gateRig({ verdict: "ask" });
    value(await asked.gate().begin(proposal(spec()), asked.context));
    const leased = await asked.acquire(2, WITH_SANDBOX);
    const g = asked.gate({}, { lease: leased.lease, revalidator: revalidator() }, leased.writer);
    const rep = value(
      await g.recover({
        takeover: leased.resumed,
        placements: PLACEMENTS,
        context: asked.context,
        actions: actions(memoryWorld(), () => "X"),
      }),
    );
    expect([row(rep, 1).action, row(rep, 1).state]).toEqual(["leave_pending", "pending_approval"]);
  });
});

describe("stop before recovery: recorded stop evidence, cooperative cancel never a fence (AC4, REQ-RUN-333, REQ-ARCH-919, REQ-RUN-607)", () => {
  it("records the fence's stop before acting, and names it as the cause of every at-most-once recovery record", async () => {
    const c = await crash(["Cp", "In"], "B2");
    const { report, log } = await recover(c);
    expect(
      log.findIndex((x) => x.startsWith("fence")) >= 0 &&
        log.findIndex((x) => x.startsWith("fence")) < log.indexOf("act"),
    ).toBe(true);
    expect(report.stop.kind).toBe("confirmed");
    const proof = (report.stop as unknown as { evidence: { proof: RecordRef[] } }).evidence.proof;
    const fenced = (await c.r.events(["sandbox.fence.applied"]))[0] as EventEnvelope;
    expect(proof).toEqual([{ stream: fenced.stream, seq: fenced.seq, hash: fenced.hash }]);
    const cpRecords = (await c.r.events([DISPATCHED, SETTLED])).filter(
      (e) => e.scope.effect === 1 && e.seq > fenced.seq,
    );
    expect(cpRecords.length).toBe(2);
    expect(cpRecords.every((e) => JSON.stringify(e.causes) === JSON.stringify(proof))).toBe(true);
    expect(
      (await c.r.events([SETTLED]))
        .filter((e) => e.scope.effect === 2)
        .every((e) => e.causes.length === 0),
    ).toBe(true);
  });

  it("quarantines at-most-once recovery, and says why, without proven stop evidence; re-executable classes proceed", async () => {
    const reasons: Record<string, string> = {
      unrecorded: "stop_evidence_unrecorded",
      invalid: "stop_evidence_invalid",
      mismatch: "stop_evidence_mismatch",
      cooperative: "stop_unsupported",
      held: "stop_held",
      throws: "fence_failed",
      none: "fence_unavailable",
    };
    for (const [mode, why] of Object.entries(reasons)) {
      const c = await crash(["C", "Cp", "Xp", "X", "Ik"], "B4");
      const { report, calls } = await recover(c, { fence: mode as FenceMode });
      expect([mode, report.stop]).toEqual([mode, { kind: "unproven", reason: why }]);
      expect(
        [1, 2, 3].map((e) => [row(report, e).action, row(report, e).state, row(report, e).reason]),
      ).toEqual([1, 2, 3].map(() => ["quarantine", "in_doubt", why]));
      expect([row(report, 4).state, row(report, 5).state]).toEqual(["settled_unknown", "settled"]);
      expect(calls.filter((x) => !x.startsWith("execute:5"))).toEqual([]);
      expect([1, 2, 3, 4].map((e) => c.world.applied(e))).toEqual([1, 1, 1, 1]);
    }
  });

  it("leaves the effect uncertain when only its attempt deadline elapsed", async () => {
    const c = await crash(["Xp", "Cp"], "B2");
    c.r.time.advance(10 * 60_000);
    const { report, calls } = await recover(c, { fence: "cooperative" });
    expect(report.effects.map((x) => [x.action, x.state])).toEqual([
      ["quarantine", "in_doubt"],
      ["quarantine", "in_doubt"],
    ]);
    expect([calls, await markers(c.r, 1), await markers(c.r, 2)]).toEqual([[], 1, 1]);
  });
});

describe("at-most-once re-dispatch only on a determinate not-applied probe after fencing (AC5, REQ-RUN-314, REQ-ARCH-801)", () => {
  it("settles a lost irreversible outcome unknown, never re-dispatches it, and keeps its reservation, under absence, cooperative cancel or deadline expiry", async () => {
    for (const how of ["absence", "cooperative", "deadline"] as const) {
      const c = await crash(["X"], "B2");
      if (how === "deadline") {
        c.r.time.advance(10 * 60_000);
      }
      const { report, calls, holds } = await recover(
        c,
        how === "absence" ? {} : { fence: "cooperative" },
      );
      expect([how, row(report, 1).state, await markers(c.r, 1), calls, c.world.applied(1)]).toEqual(
        [how, "settled_unknown", 1, [], 0],
      );
      expect([report.held, holds.held.has(1), holds.release(1)]).toEqual([
        [1],
        true,
        "reservation_held",
      ]);
    }
  });

  it("re-dispatches a compensable effect only after a read-your-writes not-applied probe, through the revalidate seam", async () => {
    const c = await crash(["Cp"], "B2");
    const { report, calls, rv } = await recover(c);
    expect([row(report, 1).state, calls, rv.calls, c.world.applied(1)]).toEqual([
      "settled",
      ["probe:1", "execute:1:2"],
      ["redispatch:1"],
      1,
    ]);
    const denied = await crash(["Cp"], "B2");
    const d = await recover(denied, { verdict: "deny" });
    expect([
      row(d.report, 1).state,
      row(d.report, 1).reason,
      await markers(denied.r, 1),
      denied.world.applied(1),
    ]).toEqual(["in_doubt", "recheck_denied", 1, 0]);
    const eventual = await crash(["Cp", "Xp"], "B2");
    const e = await recover(eventual, { consistency: "eventual" });
    expect(e.report.effects.map((x) => x.state)).toEqual(["resolved", "settled_unknown"]);
    expect([
      await markers(eventual.r, 1),
      await markers(eventual.r, 2),
      eventual.world.applied(1),
      eventual.world.applied(2),
    ]).toEqual([1, 1, 0, 0]);
  });

  it("refuses to recover without the revalidate seam, or under another writer than the takeover's", async () => {
    const c = await crash(["X"], "B2");
    const leased = await c.r.acquire(2, WITH_SANDBOX);
    const request = {
      takeover: leased.resumed,
      placements: PLACEMENTS,
      context: c.r.context,
      actions: actions(c.world, () => "X"),
    } as never;
    const bare = c.r.gate({}, { lease: leased.lease }, leased.writer);
    expect(await bare.recover(request)).toMatchObject({
      ok: false,
      error: { code: "revalidator_missing" },
    });
    const stale = c.r.gate({}, { revalidator: revalidator() });
    expect(await stale.recover(request)).toMatchObject({ ok: false });
    expect((await settles(c.r, 1)).length).toBe(0);
  });
});

describe("the unknown policy and repeatOf (AC6, REQ-RUN-315)", () => {
  it("surfaces by default and ends a fail boundary failed/unresolved_effects", async () => {
    const surfaced = await crash(["X"], "B2");
    const a = await recover(surfaced);
    expect([a.report.unknown, a.report.end]).toEqual([
      [{ effect: 1, policy: "surface" }],
      undefined,
    ]);
    const failing = await crash(["X"], "B2", { onUnknown: { external: "fail" } });
    const b = await recover(failing);
    expect([b.report.unknown, b.report.end]).toEqual([
      [{ effect: 1, policy: "fail" }],
      { kind: "failed", reason: "unresolved_effects" },
    ]);
  });

  it("refuses ask at C0 with a typed reason, on the gate's policy and on a recorded plan", async () => {
    const r = await gateRig();
    expect(() => r.gate({ onUnknown: { host: "ask" } })).toThrow(
      expect.objectContaining({ code: "effects/ask_unsupported" }),
    );
    const delivery = value(
      effectDelivery(
        { runId: r.writer.run.run, effect: 1, argsDigest: cref("a").digest, spec: spec() },
        value(planPolicy({ onUnknown: { external: "ask" } })),
      ),
    );
    await r.writer.append([intendedDraft(1, proposal(spec()), delivery)]);
    await r.writer.append([
      markerDraft(1, { attempt: 1, fence: 1, deadline: "2026-01-01T00:01:00.000Z" }),
    ]);
    const { report } = await recover({
      r,
      world: memoryWorld(),
      variants: new Map([[1, "X"]]),
      tickets: [],
    });
    expect([row(report, 1).state, report.unknown, report.end]).toEqual([
      "settled_unknown",
      [{ effect: 1, policy: "ask", refused: "ask_unsupported" }],
      undefined,
    ]);
  });

  it("carries repeatOf to the decision point for a later proposal of the same tool and arguments", async () => {
    const c = await crash(["X"], "B2");
    const leased = await c.r.acquire(2, WITH_SANDBOX);
    const seen: { repeatOf?: number }[] = [];
    const decide = {
      ...c.r.decide,
      decide: (e: never, ctx: never) => (seen.push(e), c.r.decide.decide(e, ctx)),
    };
    const gate = c.r.gate(
      {},
      { lease: leased.lease, revalidator: revalidator(), decide },
      leased.writer,
    );
    value(
      await gate.recover({
        takeover: leased.resumed,
        placements: PLACEMENTS,
        context: c.r.context,
        actions: actions(c.world, () => "X"),
      }),
    );
    value(await gate.begin(proposal(spec()), c.r.context));
    value(await gate.begin(proposal(spec(), cref("b")), c.r.context));
    expect(seen.map((e) => e.repeatOf)).toEqual([1, undefined]);
    const intents = (await c.r.events(["effects.effect.intended"])).map(
      (e) => (e.payload as { repeatOf?: number }).repeatOf,
    );
    expect(intents).toEqual([undefined, 1, undefined]);
  });
});

describe("waking keeps keys and class recovery; unknown-delivery reservations stay (AC7, REQ-RUN-608, REQ-SEC-717)", () => {
  it("keeps each key and class-specific recovery across two wakes, and a delivery receipt settles nothing", async () => {
    const c = await crash(["Cp", "X", "Ik"], "B4");
    const receipt = {
      operation: { scope: c.r.writer.run.scope, principal: "principal-1", id: "op-1" },
      binding: {},
      accepted: {},
      targets: [],
      result: { applied: true },
      replayed: true,
    };
    const first = await recover(c, { fence: "cooperative", receipt });
    expect(first.report.effects.map((x) => [x.action, x.state])).toEqual([
      ["quarantine", "in_doubt"],
      ["surface", "settled_unknown"],
      ["reexecute", "settled"],
    ]);
    const second = await recover(c, { pid: 3, receipt });
    expect(second.report.effects.map((x) => [x.action, x.state])).toEqual([
      ["probe", "settled"],
      ["none", "settled_unknown"],
      ["none", "settled"],
    ]);
    const run = c.r.writer.run.run;
    for (const rep of [first.report, second.report]) {
      expect(rep.effects.map((x) => x.key)).toEqual(
        [1, 2, 3].map((e) => value(effectKey({ runId: run, effect: e }))),
      );
    }
    expect([c.world.applied(1), c.world.applied(2), c.world.applied(3)]).toEqual([1, 1, 1]);
  });

  it("refuses a blind resend, a refund and a success closure after an ambiguous handoff", async () => {
    const c = await crash(["X", "Xp"], "B4");
    const { report, gate, holds } = await recover(c, { fence: "cooperative" });
    expect([report.held, [1, 2].map((e) => holds.release(e)), report.successClosure]).toEqual([
      [1, 2],
      ["reservation_held", "reservation_held"],
      "refused",
    ]);
    const [x, xp] = c.tickets as [EffectTicket, EffectTicket];
    expect(
      [await gate.dispatch(x), await gate.dispatch(xp)].map((r) => (r.ok ? "ok" : r.error.code)),
    ).toEqual(["effect_settled", "effect_in_doubt"]);
    expect([await markers(c.r, 1), await markers(c.r, 2)]).toEqual([1, 1]);
    const clean = await crash(["Ik"], "B4");
    expect((await recover(clean)).report).toMatchObject({
      successClosure: "admissible",
      held: [],
      unknown: [],
    });
  });
});
