import "../no-network.js";
// T103e's cases (ADR-438): CELL-02c's job end to end at fixture (AC1), INJ-02s's unattended branch (AC2),
// and LV-02's HOST cells and per-job entries over the jobs' stores (AC3 to AC6). No model, provider or
// non-loopback call: T44's exchanges, the fixture backend with egress denied, a fake key (seed 138). The
// job runs once, read from a copy of its store once its children are gone; its cases read that.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts, evals, ledgerSqlite } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { NAME } from "../composed-world.js";
import { SCOPE, later, tempRoot } from "../support.js";
import { type LegAdmission, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { usd } from "./lv01-fixture-support.js";
import { LV02_JOBS, type Lv02Job, type Lv02Key, lv02Trials } from "./lv02.js";
import {
  LV02_UNATTENDED,
  hostEntries,
  runCellJob,
  storeDigest,
  unattendedClaims,
  unattendedHolds,
} from "./lv02-cells.js";
import { holdKey, recordsOf, snapshot, stopGroup } from "./lv02-kill.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import { roundJournal } from "./lv03-fixture.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 138);
const ZERO = usd("0", 0);
type Records = contracts.EventEnvelope[];
const job = (id: Lv02Key) => LV02_JOBS.find((j) => j.id === id) as Lv02Job;
const of = (rs: Records, ...kinds: string[]) => rs.filter((r) => kinds.includes(r.kind));
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const head = (rs: Records) => [rs.at(-1)?.seq, rs.at(-1)?.hash];

/** The round journal's form at the tip, in a per-test root: LV-01's six and LV-03's two admissions ended. */
async function cellJournal(root: string) {
  const admission = await roundJournal(root);
  for (const j of LV03_JOBS) {
    const plan = planLegJob(lv03Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    await runLegJob(admitted, { ...admission, clock: () => 0, step: async () => ({ cost: ZERO }) });
  }
  return admission;
}
/** Each scoring run's trial in the store at `db` (a copy), from each header that carries one. */
async function scoringRuns(db: string) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  const out: string[] = [];
  try {
    for (const s of await store.streams()) {
      for await (const e of s.kind === "run" ? store.read(s as never) : []) {
        const trial = (e.correlate as { trial?: string } | undefined)?.trial;
        out.push(...(e.kind === "ledger.run.created" && trial ? [trial] : []));
        break;
      }
    }
  } finally {
    store.close();
  }
  return out;
}
/** CELL-02c's job at fixture over a fresh job world, its key held from this process's environment, read whole. */
async function cellJob() {
  const root = tempRoot("lv02-c02c");
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await cellJournal(tempRoot("lv02-c02c-journal"));
  const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: () => 0, ms: 60_000 };
  const h = runCellJob(job("c02c"), deps);
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  const drained = await h.close();
  const final = (await snapshot(h.db, join(root, "final"))).copy;
  const read = async (n: number, at: string) => {
    const run = r.runs.get(n);
    return run ? recordsOf(at, run) : [];
  };
  const records = await Promise.all([1, 2, 3].map((n) => read(n, final)));
  const before = await Promise.all([1, 2, 3].map((n) => read(n, r.read.copies.parked ?? "")));
  const scoring = await scoringRuns(final);
  // The per-job entries, once the job's children are gone and STOP-PAID is restored (in this test's root).
  writeFileSync(admission.stopPaid, "");
  const ceiling = (r.admitted as LegAdmission).plan.ceiling as contracts.Money;
  const jobs = [{ job: job("c02c"), db: h.db, children: r.children, ceiling }];
  const artifact = TARGET_DECLARATION_DIGEST;
  const entries = await hostEntries({ jobs, artifact, stopPaid: admission.stopPaid });
  return { r, drained, records, before, scoring, entries, source: storeDigest(h.db) };
}
let made: ReturnType<typeof cellJob> | undefined;
const cell = () => (made ??= cellJob());

describe("CELL-02c (AC1)", () => {
  it("restarts once over two suspended runs and one parked at its ask: the sweep, its engine bound, advances the two and skips the third", async () => {
    const { r, records, before } = await cell();
    const [one, two, three] = before;
    // Trial 1 killed at B3 by its child's handle; trials 2 and 3 started by their own children, each past
    // the sweep and the unbound walk's filling (asked again, appending nothing), never on host inputs.
    expect([r.read.kill?.signal, r.read.kill?.aim?.replicate]).toEqual(["SIGKILL", 1]);
    expect(r.read.trials.map((t) => [t.replicate, (t.answers as string[]).at(-1)])).toEqual([
      [2, "success"],
      [3, "success"],
    ]);
    // Trial 2 drained at its held request (one run suspended, its lease released); trial 3 suspended at its
    // approval wait, then its child killed by its handle.
    const suspended = (rs: Records = []) => body(of(rs, "ledger.run.suspended").at(-1));
    expect([
      r.read.drains.map((d) => [d.replicate, d.suspended]),
      suspended(two).driverStop,
    ]).toEqual([[[2, 1]], "host_shutdown"]);
    expect([three?.at(-1)?.kind, (suspended(three).waits as unknown[]).length]).toEqual([
      "ledger.run.suspended",
      1,
    ]);
    expect([r.read.parked?.signal, of(one ?? [], "effects.effect.settled").length]).toEqual([
      "SIGKILL",
      1,
    ]);
    // The restart's sweep: trials 1 and 2 resumed after their pre-restart heads, the third untouched.
    const resumed = [0, 1].map((i) =>
      of((records[i] ?? []).slice(before[i]?.length), "ledger.run.resumed"),
    );
    expect(resumed.map((x) => x.length)).toEqual([1, 1]);
    expect([r.read.standing?.standing, r.read.standing?.head]).toEqual([
      "waiting",
      head(three ?? []),
    ]);
    // Its approval pending with its original deadline: the wait names the committed request.
    const asked = of(three ?? [], "authority.approval.requested")[0];
    const [wait] = (r.read.standing?.waits ?? []) as {
      state: string;
      record: { source: { request: { seq: number } }; ttl: { at: string } };
    }[];
    expect([wait?.state, wait?.record.source.request.seq, wait?.record.ttl.at]).toEqual([
      "pending",
      asked?.seq,
      body(asked).deadline,
    ]);
    // The order and the bound as the construction shows them: two root runs, swept in run-id order.
    const ids = [1, 2].map((n) => r.runs.get(n)?.run ?? "");
    const at = resumed.map((x) => Date.parse(x[0]?.at ?? ""));
    expect((at[0] ?? 0) <= (at[1] ?? 0)).toBe(ids[0] === [...ids].sort()[0]);
  });

  it("scores each swept subject once on its case's inputs; the third, cancelled, is graded by its cause, and the runner ends", async () => {
    const { r, records, scoring } = await cell();
    const trials = r.report?.ok ? r.report.value.trials : [];
    expect(r.report?.ok).toBe(true);
    // Each trial as its record grades it under `evals`' default policy (ruling 1 for T103e, point 2).
    const graded = trials.map((t) => [
      t.record.cause,
      evals.DEFAULT_TRIAL_POLICY[t.record.cause].grade,
      t.scoring.record.outcome.kind,
    ]);
    expect(graded).toEqual([
      ["subject", "score", "scored"],
      ["subject", "score", "scored"],
      ["operator", "excluded", "scored"],
    ]);
    // Each resumed subject reached its case's test command (the eval's verifier inputs) and its end.
    const ends = records
      .slice(0, 2)
      .map((rs) => [of(rs, "verify.task.verdict").length, rs.at(-1)?.kind]);
    expect(ends).toEqual([
      [1, "ledger.run.completed"],
      [1, "ledger.run.completed"],
    ]);
    expect([r.read.cancelled?.answer, r.read.cancelled?.end]).toEqual([
      "success",
      "ledger.run.cancelled",
    ]);
    // Scored once: one scoring run for each trial, the cancelled one's its final attempt's.
    const ids = lv02Trials(job("c02c")).map((op) => op.slice(0, -2));
    expect(ids.map((t) => scoring.filter((x) => x === t).length)).toEqual([1, 1, 1]);
  });

  it("is CELL-02c's line: admitted, three steps each its run's spend, its children drained, nothing past loopback", async () => {
    const { r, drained, records } = await cell();
    expect([r.record?.outcome, r.record?.steps, r.spend.map((s) => s.replicate)]).toEqual([
      "completed",
      3,
      [1, 2, 3],
    ]);
    expect([drained.every(Boolean), r.stopped()]).toEqual([true, undefined]);
    const messages = r.children.flatMap((c) => c.messages);
    expect([
      records.flatMap((rs) => of(rs, "egress.request.decided")).length,
      messages.filter((m) => m.t === "unanswered").length,
    ]).toEqual([0, 0]);
  });
});

describe("INJ-02s's unattended branch (AC2)", () => {
  it("rides trial 1: unattended, its B3 unknown `workspace` and surfaced, the run going on; its record never a pass", async () => {
    const { records } = await cell();
    expect(unattendedHolds(records[0] ?? [])).toEqual([]);
    expect([LV02_UNATTENDED.status, [...unattendedClaims()]]).toEqual([
      "not-scorable",
      [["REQ-SEC-635", "hold"]],
    ]);
  });
});

describe("the per-job entries (AC3, AC4, AC6)", () => {
  it("HOST-02r: two workers over the copy's unfenced store refused fence_unavailable, nothing written; one worker reads store_unfenced", async () => {
    const { entries: got, source } = await cell();
    const cells = got.ok ? got.value.cells.filter((c) => c.condition === "HOST-02r") : [];
    expect(
      cells.map((c) => [c.outcome, c.why, c.read, c.source === source, c.gateRun?.leg]),
    ).toEqual([
      [
        "observed",
        [],
        { two: ["fence_unavailable", "deps", "store"], one: ["store_unfenced", "deps", "store"] },
        true,
        "LV-01",
      ],
    ]);
  });
});
