// T94n.2b deliverable 1 (AC1; REQ-RUN-307, REQ-RUN-308, REQ-RUN-309; ADR-342; ruling 1 for T94n.2b,
// point 1) at the fixture layer: a first attempt's precondition read, `firstPrecondition`, over the
// resume rig's memory store with fixture time. A `precondition` effect with no marker, answered after a
// takeover or found permitted by recovery, reads its precondition under the taken-over lease, or settles
// `abandoned` where the call's own check fails; a marked effect keeps its first marker's precondition.
import type { EventEnvelope } from "@heniochos/contracts";
import type { DispatchPermit, EffectGate, RecoveringEffect } from "@heniochos/contracts/run";
import type { EffectGateDeps } from "@heniochos/effects";
import { describe, expect, it } from "vitest";
import { type ResumeRig, effect, resumeRig } from "./fixtures/resume.fixture.js";

type Reader = NonNullable<EffectGateDeps["firstPrecondition"]>;
type Answer = Awaited<ReturnType<Reader>>;
const DISPATCHED = "effects.effect.dispatched";
const SETTLED = "effects.effect.settled";
const READ = { pre: `sha256:${"a".repeat(64)}`, post: `sha256:${"b".repeat(64)}` } as const;
const of = (e: number) => (x: EventEnvelope) => (x.scope as { effect?: number }).effect === e;

/** A reader answering `answer` (or throwing it), by effect when a function, recording each subject it is given. */
function reader(answer: Answer | Error | ((effect: number) => Answer | Error)) {
  const seen: RecoveringEffect[] = [];
  const read: Reader = async (subject) => {
    seen.push(subject);
    const a = typeof answer === "function" ? answer(subject.effect) : answer;
    if (a instanceof Error) {
      throw a;
    }
    return a;
  };
  return { read, seen };
}
/** Process 2's takeover with `read` bound, its recovery's executions recording their permits. */
async function takeover(r: ResumeRig, read?: Reader) {
  const permits: DispatchPermit[] = [];
  const base = r.options().actions;
  const actions = {
    ...base,
    execute: (s: RecoveringEffect, p: DispatchPermit, o?: object) => (
      permits.push(p),
      base.execute(s, p, o)
    ),
  } as typeof base;
  const out = await r
    .resumer(2, {}, {}, { deps: read ? { firstPrecondition: read } : {} })
    .resume(r.run, r.options({ actions }));
  if (!out.ok || !("resumed" in out.value)) {
    throw new Error("the takeover did not resume");
  }
  const gate: EffectGate = out.value.gate;
  return {
    permits,
    answer: (e: number) => gate.answer(e, { context: r.context, actions }),
  };
}
const markersOf = async (r: ResumeRig, e: number) =>
  (await r.events([DISPATCHED])).filter(of(e)).map((x) => x.payload);
const outcomesOf = async (r: ResumeRig, e: number) =>
  (await r.events([SETTLED])).filter(of(e)).map((x) => (x.payload as { outcome: object }).outcome);

describe("a first attempt's precondition read (deliverable 1; AC1)", () => {
  it("dispatches an answered precondition effect with no marker as attempt 1, its marker and permit carrying the read", async () => {
    const r = await resumeRig();
    const e = await effect(r, "Ip", { verdict: "ask" });
    const { read, seen } = reader({ kind: "read", precondition: READ });
    const t = await takeover(r, read);
    const answered = await t.answer(e);
    expect(answered).toMatchObject({ ok: true, value: { state: "settled" } });
    expect(seen.map((s) => [s.effect, s.attempt, s.intent.tool.id])).toEqual([[e, 1, "acme-send"]]);
    expect(await markersOf(r, e)).toMatchObject([{ attempt: 1, precondition: READ }]);
    expect(t.permits.map((p) => [p.attempt, p.precondition])).toEqual([[1, READ]]);
    expect(await outcomesOf(r, e)).toMatchObject([{ kind: "ok" }]);
  });

  it("never reads for a marked effect: its re-execution carries its first marker's precondition", async () => {
    const r = await resumeRig();
    const e = await effect(r, "Ip", { dispatch: true });
    const first = (await markersOf(r, e))[0] as { precondition?: object };
    const { read, seen } = reader({ kind: "read", precondition: READ });
    const t = await takeover(r, read);
    expect(first.precondition).toBeDefined();
    expect(seen).toEqual([]);
    expect(t.permits.map((p) => [p.attempt, p.precondition])).toEqual([[2, first.precondition]]);
    expect(
      (await markersOf(r, e)).map((m) => (m as { precondition?: object }).precondition),
    ).toEqual([first.precondition, first.precondition]);
  });

  it("asserts the lease before the read: a lease it cannot renew answers lease_low, nothing read or appended", async () => {
    const r = await resumeRig();
    const e = await effect(r, "Ip", { verdict: "ask" });
    const { read, seen } = reader({ kind: "read", precondition: READ });
    const t = await takeover(r, read);
    // The last third of the taken-over lease, with a store that cannot renew it.
    Object.assign(r.store, { keep: async () => ({ kind: "refused", code: "store_error" }) });
    r.time.advance(21_000);
    const head = await r.head();
    const answered = await t.answer(e);
    expect(answered).toMatchObject({ ok: false, error: { code: "lease_low" } });
    expect([seen, await r.head()]).toEqual([[], head]);
  });

  it("settles abandoned cancelled where the call's own check fails: no marker, no execution, one group", async () => {
    const r = await resumeRig();
    const e = await effect(r, "Ip", { verdict: "ask" });
    const { read, seen } = reader({ kind: "check_failed" });
    const t = await takeover(r, read);
    const head = await r.head();
    const answered = await t.answer(e);
    expect(answered).toMatchObject({
      ok: true,
      value: { state: "abandoned", outcome: { kind: "abandoned", reason: "cancelled" } },
    });
    expect(seen).toHaveLength(1);
    expect([await markersOf(r, e), t.permits]).toEqual([[], []]);
    const settled = (await r.events([SETTLED])).filter(of(e));
    expect(settled).toHaveLength(1);
    // The settle is the one group the answer appended.
    const since = (await r.events()).filter((x) => x.seq > head);
    expect(since.every((x) => x.commit === settled[0]?.commit)).toBe(true);
    expect(r.log.calls.filter((c) => c.startsWith(`execute:${String(e)}:`))).toEqual([]);
  });

  it("refuses precondition_required when no read is possible, or the reader throws, with the head unchanged", async () => {
    const r = await resumeRig();
    const [unreadable, thrown] = [
      await effect(r, "Ip", { verdict: "ask" }),
      await effect(r, "Ip", { verdict: "ask" }),
    ];
    const { read, seen } = reader((e) =>
      e === unreadable ? { kind: "unreadable" } : new Error("the read failed"),
    );
    const t = await takeover(r, read);
    const head = await r.head();
    const codes = [await t.answer(unreadable), await t.answer(thrown)].map((a) =>
      a.ok ? "ok" : a.error.code,
    );
    expect(codes).toEqual(["precondition_required", "precondition_required"]);
    expect([seen.map((s) => s.effect), await r.head()]).toEqual([[unreadable, thrown], head]);
    // With no reader bound such an effect is refused as before this ticket, nothing read.
    const u = await resumeRig();
    const unbound = await effect(u, "Ip", { verdict: "ask" });
    const g = await takeover(u);
    const before = await u.head();
    expect(await g.answer(unbound)).toMatchObject({
      ok: false,
      error: { code: "precondition_required" },
    });
    expect(await u.head()).toBe(before);
  });
});

describe("recovery's B1b over the read (deliverable 1; AC1; ruling 1 for T94n.2b, point 1(a))", () => {
  it("dispatches a permitted precondition effect with no marker as attempt 1 under the read precondition", async () => {
    const r = await resumeRig();
    const e = await effect(r, "Ip");
    const { read, seen } = reader({ kind: "read", precondition: READ });
    const t = await takeover(r, read);
    expect(seen.map((s) => s.effect)).toEqual([e]);
    expect(await markersOf(r, e)).toMatchObject([{ attempt: 1, precondition: READ }]);
    expect(t.permits.map((p) => [p.attempt, p.precondition])).toEqual([[1, READ]]);
    expect(await outcomesOf(r, e)).toMatchObject([{ kind: "ok" }]);
  });

  it("settles it abandoned once, not twice, when its own check fails", async () => {
    const r = await resumeRig();
    const e = await effect(r, "Ip");
    const { read } = reader({ kind: "check_failed" });
    const t = await takeover(r, read);
    expect([await markersOf(r, e), t.permits]).toEqual([[], []]);
    expect(await outcomesOf(r, e)).toEqual([
      { kind: "abandoned", tool: "acme-send", reason: "cancelled" },
    ]);
  });
});
