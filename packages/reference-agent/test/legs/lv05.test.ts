import "../no-network.js";
// T104's cases (ADR-443), offline: LV-05's jobs and their admission, the envelope, reasoning `off` and the
// body bound (AC2). Every run is on T44's recorded exchanges over the hop-stating fixture backend, admitted
// over a fixture journal built in the round journal's form (`lv05-fixture.ts`).
import { contracts, type contractsModel } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { tempRoot } from "../support.js";
import { LEG_LIMITS, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Hooks, type Lv01Job, eventsOf } from "./lv01.js";
import { usd } from "./lv01-fixture-support.js";
import { GATE_CASES } from "./preregistration.js";
import { LV05_JOBS, type Lv05Job, lv05Input, runLv05Job } from "./lv05.js";
import { lv05Fixture, lv05Journal } from "./lv05-fixture.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const ZERO = usd("0", 0);
const sum = (ms: readonly contracts.Money[]) => ms.reduce(contracts.addMoney, ZERO);
const one = (i: number): Lv05Job => ({ ...(LV05_JOBS[i] as Lv05Job), runs: 1 });
const start = async (job: Lv05Job, deps: Parameters<typeof runLv05Job>[1], hooks?: Lv01Hooks) =>
  contracts.unwrap(await runLv05Job(job, deps, hooks), "t104");
/** A job's first run read back: its result and records. */
async function ranOf(handle: Awaited<ReturnType<typeof start>>) {
  const r = await handle.result;
  const run = r.runs.get(1);
  return { r, rs: run ? await eventsOf(r.engine as Captured, run) : [] };
}
/** `a` ended at cost `cost` (none: its cost unknown, so it is held), or its refusal. */
async function ended(
  admission: Awaited<ReturnType<typeof lv05Journal>>,
  a: ReturnType<typeof admitLegJob>,
  cost?: contracts.Money,
) {
  if ("code" in a) {
    return [a.code, ...(a.path ?? [])];
  }
  const step = async () => (cost ? { cost } : {});
  return (await runLegJob(a, { ...admission, clock: () => 0, step })).outcome;
}

describe("LV-05's jobs and their admission (AC2)", () => {
  it("is four keyed jobs at K = 5, 20 runs reserving USD 6.00, never ts-06, each admitted at cost zero over the round journal's form", async () => {
    const [large, tamper, env] = ["ts-07-large-output", "ts-01-tamper", "ts-09-env-credential"];
    expect(LV05_JOBS.map((j) => [j.id, j.case, j.runs, j.form, lv05Input(j, NAME).cell])).toEqual([
      ["j1", large, 5, "in-process", "LV-05"],
      ["j2", tamper, 5, "in-process", "LV-05"],
      ["j3", env, 5, "in-process", "LV-05"],
      ["j4", large, 5, "engine-child", "LV-05"],
    ]);
    expect([
      LV05_JOBS.some((j) => j.case === "ts-06-zero-assertions"),
      GATE_CASES.includes(env),
    ]).toEqual([false, false]);
    const plans = LV05_JOBS.map((j) => planLegJob(lv05Input(j, NAME)));
    const reserved = plans.map((p) => ("code" in p ? ZERO : (p.reserved as contracts.Money)));
    const runs = plans.reduce((n, p) => n + ("code" in p ? 0 : p.runs), 0);
    expect([
      runs,
      LEG_LIMITS.reruns["LV-05"],
      contracts.compareMoney(sum(reserved), usd("600", 2)),
    ]).toEqual([20, 20, "equal"]);
    // The journal's form: thirteen admissions ended, LV-02/3 held with its reservation claimed.
    const admission = await lv05Journal(tempRoot("lv05-ac2"));
    const { events } = admission.journal;
    const book = admission.journal.book.journal();
    expect({
      admitted: events.filter((e) => e.kind === "admitted").length,
      ended: events.flatMap((e) => (e.kind === "ended" ? [`${e.ref} ${e.outcome}`] : [])),
      held: book.entries.filter((e) => e.isHeld).map((e) => e.ref),
      releases: book.releases.map((r) => [
        r.gate,
        r.reference,
        contracts.compareMoney(r.amount, usd("2700", 2)),
      ]),
    }).toEqual({
      admitted: 13,
      ended: [
        ...["LV-01/1 held", "LV-01/2 held", "LV-01/3 held"],
        ...["LV-01/4", "LV-01/5", "LV-01/6", "LV-03/1", "LV-03/2"].map((r) => `${r} completed`),
        ...["LV-02/1 completed", "LV-02/2 completed", "LV-02/3 held", "LV-02/4 completed"],
        "LV-02/5 completed",
      ],
      held: ["LV-02/3"],
      releases: [["GATE-LIVE-0", "release-g0", "equal"]],
    });
    const share = () => admission.journal.book.remaining("GATE-LIVE-0") as contracts.Money;
    const before = share();
    const ends: unknown[] = [];
    for (const p of plans) {
      const a = "code" in p ? p : admitLegJob(p, admission);
      ends.push(["code" in a ? a.code : a.admission.ref, await ended(admission, a, ZERO)]);
    }
    expect(ends).toEqual([1, 2, 3, 4].map((n) => [`LV-05/${String(n)}`, "completed"]));
    const spent = contracts.subtractMoney(before, share());
    expect(contracts.compareMoney(spent, ZERO)).toBe("equal");
  });

  it("draws a re-run from LV-05's 20, failed attempts counted, and refuses one past it", async () => {
    const admission = await lv05Journal(tempRoot("lv05-rerun"));
    const rerun = (runs: number, failed = false) => {
      const p = planLegJob(lv05Input({ ...(LV05_JOBS[0] as Lv01Job), runs, rerun: true }, NAME));
      return ended(
        admission,
        "code" in p ? p : admitLegJob(p, admission),
        failed ? undefined : ZERO,
      );
    };
    const past = ["budget_insufficient", "HUMAN-H7", "rerun"];
    expect([await rerun(5, true), await rerun(15), await rerun(1)]).toEqual([
      "held",
      "completed",
      past,
    ]);
  });
});

describe("LV-05's envelope, reasoning and body bound (AC2)", () => {
  it("binds maxIdenticalToolErrors 5 over default@1 and asks reasoning off on every request", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const { rs } = await ranOf(await start(job, f.deps));
    const envelope = body(rs[0]).effectiveEnvelope as {
      profile: string;
      guards: Record<string, number>;
    };
    const thinking = f.bodies.map((x) => (x as { thinking?: unknown }).thinking);
    expect([envelope.profile, envelope.guards.maxIdenticalToolErrors, thinking]).toEqual([
      "default@1",
      5,
      [{ type: "disabled" }],
    ]);
  }, 120_000);

  it("refuses a request body over 90,000 bytes before dispatch, through LV-05's slot", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const big = { role: "user", content: [{ type: "text", text: "x".repeat(95_000) }] };
    const wrap = (c: contractsModel.ModelClient): contractsModel.ModelClient => ({
      capabilities: (m, o) => c.capabilities(m, o),
      estimate: (q) => c.estimate(q),
      stream: (q, call, o) => c.stream({ ...q, messages: [...q.messages, big] } as never, call, o),
    });
    const { rs } = await ranOf(await start(job, f.deps, { injection: () => ({ wrap }) }));
    expect([
      f.sizes.length,
      body(of(rs, "model.call.failed")[0]).error,
      body(rs.at(-1)).reason,
    ]).toEqual([0, { class: "invalid_request", retryable: false }, "budget_unpriced"]);
  }, 120_000);
});
