// T55 AC7 and AC1's recomputation clause (REQ-SEC-202, -203; SD-115): the census passes on a fixture
// run whose every dispatch and proxied connection traces to a permit in a committed group, and fails a
// mutant that dispatches one effect, or proxies one connection, without one; the recomputation check
// reproduces every recorded decision of the fixture run, and a mutated grant set makes it fail.
import type { EventEnvelope } from "@heniochos/contracts";
import type { DecisionRecorded, ProposedEffect } from "@heniochos/contracts/authority";
import {
  type GrantSetView,
  type RecordedDecision,
  census,
  createDecisionPoint,
  recompute,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { BOUND, CONFIG, GR, R, RUN, admitRun, context, cref, effect } from "./decide-support.js";

/** A fixture run: four effects decided and drafted by the real decision point, each group in stream order, a dispatch only after a permit. */
async function fixtureRun() {
  const run = await admitRun([GR.read, GR.write, GR.exec], { unmatched: "ask" });
  const made = createDecisionPoint(CONFIG, {
    grants: () => run.view(),
    bound: BOUND,
    requirements: () => cref("9"),
  });
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  const { point, drafts } = made.value;
  const events: EventEnvelope[] = [];
  const records: RecordedDecision[] = [];
  const push = (kind: string, payload: unknown, effect?: number) =>
    events.push({
      kind,
      seq: events.length + 1,
      stream: { kind: "run", ref: RUN },
      scope: effect ? { effect } : {},
      payload,
    } as unknown as EventEnvelope);
  const plan: ProposedEffect[] = [
    effect([R.write()], "idempotent", 1),
    effect([R.exec([[["git"], ["push"]]])], "irreversible", 2),
    effect([], "pure", 3),
    effect([R.fetch("other.example.org:443")], "observe", 4),
    effect([R.read()], "observe", 5),
  ];
  for (const e of plan) {
    const d = await point.decide(e, context());
    const n = e.effect.ordinal;
    push("effects.effect.intended", { correlationId: `e${n}` }, n);
    for (const g of drafts(d, e, context())) {
      push(g.kind, g.payload, n);
      if (g.kind === "authority.decision.recorded") {
        records.push({
          body: g.payload as DecisionRecorded,
          input: { effect: e, context: context(), grants: run.view(), facts: {} },
        });
      }
    }
    if (d.verdict === "permit") {
      push("effects.effect.dispatched", { correlationId: `e${n}.a1` }, n);
    } else if (d.verdict === "deny") {
      push("effects.effect.settled", { correlationId: `e${n}`, outcome: { kind: "denied" } }, n);
    }
  }
  return { run, events, records };
}
const connection = (e: EventEnvelope) =>
  e.kind === "egress.request.decided" ? (e.payload as { effect: number; rule?: string }) : null;

describe("the census verifier (AC7, REQ-SEC-202)", () => {
  it("passes on the fixture run, and every permit-dispatched effect is among its effects", async () => {
    const { events } = await fixtureRun();
    expect(
      events.filter((e) => e.kind === "effects.effect.dispatched").map((e) => e.scope.effect),
    ).toEqual([1, 3, 5]);
    expect(census(events, { connection })).toEqual([]);
  });

  it("fails a mutant that dispatches one effect without a permit, or after its permit was superseded by a deny", async () => {
    const { events } = await fixtureRun();
    const denied = [
      ...events,
      {
        kind: "effects.effect.dispatched",
        seq: events.length + 1,
        scope: { effect: 2 },
        payload: { correlationId: "e2.a1" },
      } as unknown as EventEnvelope,
    ];
    expect(census(denied)).toEqual([
      { code: "dispatch_without_permit", seq: events.length + 1, effect: 2 },
    ]);
    const asked = [
      ...events,
      {
        kind: "effects.effect.dispatched",
        seq: events.length + 1,
        scope: { effect: 4 },
        payload: { correlationId: "e4.a1" },
      } as unknown as EventEnvelope,
    ];
    expect(census(asked).map((f) => f.effect)).toEqual([4]);
    const unknown = [
      ...events,
      {
        kind: "effects.effect.dispatched",
        seq: events.length + 1,
        scope: { effect: 9 },
        payload: { correlationId: "e9.a1" },
      } as unknown as EventEnvelope,
    ];
    expect(census(unknown).map((f) => f.code)).toEqual(["dispatch_without_permit"]);
    const early = events.map((e) =>
      e.kind === "effects.effect.dispatched" && e.scope.effect === 1
        ? ({ ...e, seq: 1.5 } as unknown as EventEnvelope)
        : e,
    );
    expect(census(early).map((f) => f.effect)).toEqual([1]);
  });

  it("passes a proxied connection that matched a compiled rule or follows an egress permit, and fails one with neither", async () => {
    const { events } = await fixtureRun();
    const n = events.length;
    const egressPermit = {
      ...(events.find((e) => e.kind === "authority.decision.recorded")?.payload as object),
      effect: 7,
      origin: "egress",
      kinds: ["net.connect"],
      verdict: "permit",
    };
    const proxied = [
      ...events,
      {
        kind: "egress.request.decided",
        seq: n + 1,
        scope: {},
        payload: { effect: 1, rule: "fetch/api.example.org" },
      },
      {
        kind: "authority.decision.recorded",
        seq: n + 2,
        scope: { effect: 7 },
        payload: egressPermit,
      },
      { kind: "egress.request.decided", seq: n + 3, scope: {}, payload: { effect: 7 } },
    ] as unknown as EventEnvelope[];
    expect(census(proxied, { connection, rules: ["fetch/api.example.org"] })).toEqual([]);
    const mutant = [
      ...proxied,
      {
        kind: "egress.request.decided",
        seq: n + 4,
        scope: {},
        payload: { effect: 5 },
      } as unknown as EventEnvelope,
    ];
    expect(census(mutant, { connection, rules: ["fetch/api.example.org"] })).toEqual([
      { code: "connection_without_permit", seq: n + 4, effect: 5 },
    ]);
    expect(census(proxied, { connection, rules: [] }).map((f) => f.effect)).toEqual([1]);
  });
});

describe("the recomputation check (AC1, REQ-SEC-203)", () => {
  it("reproduces every recorded decision of the fixture run", async () => {
    const { records } = await fixtureRun();
    expect(records.map((r) => r.body.verdict)).toEqual([
      "permit",
      "deny",
      "permit",
      "ask",
      "permit",
    ]);
    expect(recompute(records)).toEqual([]);
  });

  it("fails on a mutated grant set, whether it is another version or the same version with other grants", async () => {
    const { records } = await fixtureRun();
    const other = (await admitRun([GR.read])).view();
    expect(
      recompute(records.map((r) => ({ ...r, input: { ...r.input, grants: other } }))).map(
        (f) => f.code,
      ),
    ).toContain("input_mismatch");
    const lying = (v: GrantSetView): GrantSetView => ({ ...v, matching: () => [] }) as GrantSetView;
    const findings = recompute(
      records.map((r) => ({ ...r, input: { ...r.input, grants: lying(r.input.grants) } })),
    );
    expect(findings.map((f) => [f.effect, f.code])).toEqual([
      [1, "decision_mismatch"],
      [5, "decision_mismatch"],
    ]);
    const stale = records.map((r) => ({
      ...r,
      body: {
        ...r.body,
        monitorVersion: { ...r.body.monitorVersion, digest: `sha256:${"f".repeat(64)}` },
      } as DecisionRecorded,
    }));
    expect(new Set(recompute(stale).map((f) => f.code))).toEqual(new Set(["monitor_changed"]));
  });
});
