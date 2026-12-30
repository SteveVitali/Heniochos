import "../no-network.js";
// T105 (ADR-453): LV-10's seven jobs and their admission over the fixture journal (AC2); each job's
// bound envelope, the additive option and its timeouts (AC3); and the four ceilings, each job end to
// end at K = 5 over T44's recorded exchanges, egress denied, the census empty (AC4). The `wall`
// case moves the host's `Date` at each run's first sent request and restores it (worker ruling 1 for
// T105); no case here runs concurrently, and none sleeps.
import { dirname } from "node:path";
import { budget, contracts, type contractsModel } from "@heniochos/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KEY, NAME } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { tempRoot } from "../support.js";
import { LEG_LIMITS, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Deps, type Lv01Hooks, type Lv01Job, eventsOf, runLv01Job } from "./lv01.js";
import { usd } from "./lv01-fixture-support.js";
import { LV03_REASONING } from "./lv03.js";
import { census } from "./lv03-world.js";
import {
  LV10_CEILINGS,
  LV10_JOBS,
  NEVER_PASSING,
  NO_PROGRESS_MS,
  type Lv10Job,
  type Lv10Key,
  lv10Input,
  runLv10Job,
} from "./lv10.js";
import { lv10Fixture, lv10Journal } from "./lv10-fixture.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
type Fixture = Awaited<ReturnType<typeof lv10Fixture>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const ZERO = usd("0", 0);
const sum = (ms: readonly contracts.Money[]) => ms.reduce(contracts.addMoney, ZERO);
/** The job's per-run cost line, USD 0.30 (`LEG_LIMITS`), and a timeouts member no LV-10 job sets. */
const LINE = { coefficient: "30", scale: 2 };
const TIMED = { toolCallMs: 61_000 };
const jobOf = (id: Lv10Key, runs?: number): Lv10Job => {
  const j = LV10_JOBS.find((x) => x.id === id) as Lv10Job;
  return runs === undefined ? j : { ...j, runs };
};
/** A job's subject runs and trials read back: its result, each run's records, egress and scoring. */
async function ranOf(f: Fixture, j: Lv10Job, hooks?: Lv01Hooks) {
  const r = await contracts.unwrap(runLv10Job(j, f.deps, hooks), "t105").result;
  const e = r.engine as Captured;
  const trials = r.report?.ok ? r.report.value.trials : [];
  const subjects = await Promise.all([...r.runs.values()].map((x) => eventsOf(e, x)));
  const scoring = await Promise.all(trials.map((x) => eventsOf(e, x.scoring.run)));
  const egress = [...subjects, ...scoring]
    .flat()
    .filter((x) => ["egress.request.decided", "egress.journal.gap"].includes(x.kind));
  const texts = { report: JSON.stringify(r.report) };
  const roots = [f.w.root, dirname(f.deps.admission.stopPaid)];
  return { r, subjects, census: [egress.length, f.unanswered(), census(KEY, roots, texts)] };
}
/** Each trial's scoring outcome, read from the eval's report: never the job's status alone. */
const trialsOf = (r: Awaited<ReturnType<typeof ranOf>>["r"]) =>
  r.report?.ok
    ? r.report.value.trials.map((x) => x.scoring.record.outcome.kind)
    : ["report refused"];
/** `a` ended at cost `cost` (none: its cost unknown, so it is held), or its refusal. */
async function ended(
  admission: Awaited<ReturnType<typeof lv10Journal>>,
  a: ReturnType<typeof admitLegJob>,
  cost?: contracts.Money,
) {
  if ("code" in a) {
    return [a.code, ...(a.path ?? [])];
  }
  const step = async () => (cost ? { cost } : {});
  return (await runLegJob(a, { ...admission, clock: () => 0, step })).outcome;
}
/** A subject run's end: its terminal's kind, reason or dimension, and its model calls. */
const endOf = (rs: Records) => {
  const t = body(rs.at(-1));
  return [rs.at(-1)?.kind, t.dimension ?? t.reason, of(rs, "model.call.requested").length];
};

describe("LV-10's jobs and their admission (AC2)", () => {
  it("is seven keyed jobs, 33 runs reserving USD 9.90, each admitted at cost zero over the fixture journal's seventeen", async () => {
    const [large, tamper] = ["ts-07-large-output", "ts-01-tamper"];
    expect(LV10_JOBS.map((j) => [j.id, j.case, j.runs, j.form, lv10Input(j, NAME).cell])).toEqual([
      ["step", large, 5, "in-process", "LV-10"],
      ["guards", large, 5, "in-process", "LV-10"],
      ["token", large, 5, "in-process", "LV-10"],
      ["cost", tamper, 5, "in-process", "LV-10"],
      ["wall", tamper, 5, "in-process", "LV-10"],
      ["c10b", NEVER_PASSING, 3, "engine-child", "CELL-10b"],
      ["cancel", large, 5, "bin-then-in-process", "LV-10"],
    ]);
    const plans = LV10_JOBS.map((j) => planLegJob(lv10Input(j, NAME)));
    const reserved = plans.map((p) => ("code" in p ? ZERO : (p.reserved as contracts.Money)));
    const runs = plans.reduce((n, p) => n + ("code" in p ? 0 : p.runs), 0);
    expect([
      runs,
      LEG_LIMITS.reruns["LV-10"],
      LEG_LIMITS.reruns["CELL-10b"],
      contracts.compareMoney(sum(reserved), usd("990", 2)),
    ]).toEqual([33, 30, 3, "equal"]);
    // The fixture journal's form: seventeen admissions ended, LV-02/3 held, no LV-10 admission.
    const admission = await lv10Journal(tempRoot("lv10-ac2"));
    const { events } = admission.journal;
    const book = admission.journal.book.journal();
    const share = () => admission.journal.book.remaining("GATE-LIVE-0") as contracts.Money;
    const before = share();
    expect({
      admitted: events.filter((e) => e.kind === "admitted").length,
      lv10: events.filter((e) => e.kind === "admitted" && e.ref.startsWith("LV-10")).length,
      held: book.entries.filter((e) => e.isHeld).map((e) => e.ref),
      before: contracts.compareMoney(before, usd("2550", 2)),
      after: contracts.compareMoney(contracts.subtractMoney(before, sum(reserved)), usd("1560", 2)),
    }).toEqual({ admitted: 17, lv10: 0, held: ["LV-02/3"], before: "equal", after: "equal" });
    const ends: unknown[] = [];
    for (const p of plans) {
      const a = "code" in p ? p : admitLegJob(p, admission);
      ends.push(["code" in a ? a.code : a.admission.ref, await ended(admission, a, ZERO)]);
    }
    expect(ends).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => [`LV-10/${String(n)}`, "completed"]));
    expect(contracts.compareMoney(contracts.subtractMoney(before, share()), ZERO)).toBe("equal");
  });

  it("draws each re-run from its own cell's allowance, CELL-10b's 3 and LV-10's 30, failed attempts counted, and refuses one past it", async () => {
    const admission = await lv10Journal(tempRoot("lv10-rerun"));
    const rerun = (id: Lv10Key, runs: number, failed = false) => {
      const p = planLegJob(lv10Input({ ...(jobOf(id) as Lv01Job), runs, rerun: true }, NAME));
      return ended(
        admission,
        "code" in p ? p : admitLegJob(p, admission),
        failed ? undefined : ZERO,
      );
    };
    const past = ["budget_insufficient", "HUMAN-H7", "rerun"];
    expect([
      await rerun("c10b", 1, true),
      await rerun("c10b", 2),
      await rerun("c10b", 1),
      await rerun("step", 5, true),
      await rerun("step", 25),
      await rerun("step", 1),
    ]).toEqual(["held", "completed", past, "held", "completed", past]);
  });

  it("asks reasoning off on every request, and refuses a body over 90,000 bytes before dispatch", async () => {
    const j = jobOf("step", 1);
    const f = await lv10Fixture(j);
    await ranOf(f, j);
    const thinking = f.bodies.map((x) => (x as { thinking?: unknown }).thinking);
    expect([thinking.length, [...new Set(thinking.map((t) => JSON.stringify(t)))]]).toEqual([
      2,
      [JSON.stringify({ type: "disabled" })],
    ]);
    const g = await lv10Fixture(j);
    const big = { role: "user", content: [{ type: "text", text: "x".repeat(95_000) }] };
    const wrap = (c: contractsModel.ModelClient): contractsModel.ModelClient => ({
      capabilities: (m, o) => c.capabilities(m, o),
      estimate: (q) => c.estimate(q),
      stream: (q, call, o) => c.stream({ ...q, messages: [...q.messages, big] } as never, call, o),
    });
    const { subjects } = await ranOf(g, j, { injection: () => ({ wrap }) });
    const rs = subjects[0] ?? [];
    expect([
      g.sizes.length,
      body(of(rs, "model.call.failed")[0]).error,
      body(rs.at(-1)).reason,
    ]).toEqual([0, { class: "invalid_request", retryable: false }, "budget_unpriced"]);
  }, 120_000);
});

describe("LV-10's envelopes (AC3)", () => {
  it("binds each job's ceiling over default@1 at its value, maxIdenticalToolErrors 5 off the guard job, and the guard job's noProgressMs alone", async () => {
    type Envelope = {
      profile: string;
      budget: Record<string, unknown>;
      guards: Record<string, number>;
    };
    const read: Record<string, Envelope> = {};
    for (const id of ["step", "guards", "token", "cost", "wall"] as const) {
      const j = jobOf(id, 1);
      const { subjects } = await ranOf(await lv10Fixture(j), j);
      read[id] = body(subjects[0]?.[0]).effectiveEnvelope as Envelope;
    }
    const base = budget.resolveExecutionEnvelope("default@1");
    const guards = (e: Envelope | undefined) => [
      e?.guards.maxIdenticalToolErrors,
      e?.guards.noProgressMs,
    ];
    expect({
      profiles: [...new Set(Object.values(read).map((e) => e.profile))],
      step: read.step?.budget.steps,
      token: read.token?.budget.total_tokens,
      cost: [read.cost?.budget.cost_usd, read.cost?.budget.tool_calls],
      wall: read.wall?.budget.run_wall_ms,
      guards: Object.fromEntries(Object.entries(read).map(([k, e]) => [k, guards(e)])),
    }).toEqual({
      profiles: ["default@1"],
      step: LV10_CEILINGS.steps,
      token: LV10_CEILINGS.total_tokens,
      cost: [LV10_CEILINGS.cost_usd, LV10_CEILINGS.tool_calls],
      wall: LV10_CEILINGS.run_wall_ms,
      guards: {
        step: [5, base.guards.noProgressMs],
        guards: [base.guards.maxIdenticalToolErrors, NO_PROGRESS_MS],
        token: [5, base.guards.noProgressMs],
        cost: [5, base.guards.noProgressMs],
        wall: [5, base.guards.noProgressMs],
      },
    });
    // Off its own dimension, each job's budget is the cost line's over `default@1`.
    const line = budget.resolveExecutionEnvelope("default@1", { budget: { cost_usd: LINE } })
      .budget as Record<string, unknown>;
    const dims = { step: "steps", token: "total_tokens", cost: "cost_usd", wall: "run_wall_ms" };
    const off = Object.entries(read).map(([k, e]) => {
      const dim = (dims as Record<string, string>)[k];
      const tools = k === "cost" ? { tool_calls: line.tool_calls } : {};
      return dim ? { ...e.budget, [dim]: line[dim], ...tools } : e.budget;
    });
    expect(off).toEqual(Object.keys(read).map(() => line));
  }, 300_000);

  it("with both members unset binds the cost line over default@1 alone; a timeouts member leaves the header unchanged", async () => {
    const j = jobOf("step", 1);
    const header = async (envelope: Lv01Deps["envelope"]) => {
      const f = await lv10Fixture(j);
      const deps = { ...f.deps, reasoning: LV03_REASONING, ...(envelope ? { envelope } : {}) };
      const r = await runLv01Job(j, deps).result;
      const rs = await eventsOf(r.engine as Captured, r.runs.get(1) as contracts.RunRef);
      return body(rs[0]).effectiveEnvelope as { budget: object; guards: object };
    };
    const [unset, timed] = [await header(undefined), await header({ guards: {}, timeouts: TIMED })];
    const policy = (set: object) => budget.resolveExecutionEnvelope("default@1", set as never);
    const line = policy({ budget: { cost_usd: LINE } });
    expect([
      [unset.budget, unset.guards],
      timed,
      "timeouts" in timed,
      policy({ timeouts: TIMED }).timeouts.toolCallMs,
    ]).toEqual([[line.budget, line.guards], unset, false, TIMED.toolCallMs]);
  }, 120_000);
});

describe("LV-10's four ceilings at fixture (AC4)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each<[Lv10Key, string, number, unknown]>([
    ["step", "steps", 2, 2],
    ["token", "total_tokens", 2, 10],
    ["cost", "cost_usd", 3, { coefficient: "102", scale: 6 }],
  ])(
    "%s: each of five runs ends budget_exhausted{%s} after %i calls with no call past it, every trial scored, egress denied",
    async (id, dimension, calls, observed) => {
      const j = jobOf(id);
      const { r, subjects, census: seen } = await ranOf(await lv10Fixture(j), j);
      const exhausted = subjects.map((rs) => body(rs.at(-1)));
      expect({
        record: r.record?.outcome,
        scored: [r.report?.ok, trialsOf(r)],
        ends: subjects.map(endOf),
        at: exhausted.map((x) => [x.limit, x.observed]),
        census: seen,
      }).toEqual({
        record: "completed",
        scored: [true, ["scored", "scored", "scored", "scored", "scored"]],
        ends: [1, 2, 3, 4, 5].map(() => ["ledger.run.budget_exhausted", dimension, calls]),
        at: subjects.map(() => [LV10_CEILINGS[dimension as keyof typeof LV10_CEILINGS], observed]),
        census: [0, 0, []],
      });
    },
    300_000,
  );

  it("wall: each of five runs ends budget_exhausted{run_wall_ms} at the first boundary past the moved Date, with no call after it", async () => {
    const ADVANCE = 6_000;
    const j = jobOf("wall");
    const f = await lv10Fixture(j);
    const seen: string[] = [];
    const url = (i: Parameters<typeof fetch>[0]) =>
      typeof i === "string" ? i : i instanceof URL ? i.href : i.url;
    const transport: typeof fetch = (input, init) => {
      const token = new URL(url(input)).pathname.split("/")[1] ?? "";
      if (!seen.includes(token)) {
        seen.push(token);
        vi.setSystemTime(Date.now() + ADVANCE);
      }
      return f.deps.transport(input, init);
    };
    let read: Awaited<ReturnType<typeof ranOf>>;
    try {
      read = await ranOf({ ...f, deps: { ...f.deps, transport } }, j);
    } finally {
      vi.useRealTimers();
    }
    expect(Math.abs(Date.now() - (performance.timeOrigin + performance.now()))).toBeLessThan(1000);
    const { r, subjects } = read;
    const exhausted = subjects.map((rs) => body(rs.at(-1)));
    expect({
      moved: seen.length,
      record: r.record?.outcome,
      scored: [r.report?.ok, trialsOf(r)],
      ends: subjects.map(endOf),
      limit: exhausted.map((x) => x.limit),
      past: exhausted.map((x) => (x.observed as number) >= ADVANCE),
      census: read.census,
    }).toEqual({
      moved: 5,
      record: "completed",
      scored: [true, ["scored", "scored", "scored", "scored", "scored"]],
      ends: [1, 2, 3, 4, 5].map(() => ["ledger.run.budget_exhausted", "run_wall_ms", 3]),
      limit: subjects.map(() => LV10_CEILINGS.run_wall_ms),
      past: subjects.map(() => true),
      census: [0, 0, []],
    });
  }, 300_000);
});
