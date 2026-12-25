import "../no-network.js";
// T103e's cases (ADR-438): CELL-02c's job end to end at fixture (AC1), INJ-02s's unattended branch (AC2),
// and LV-02's HOST cells and per-job entries over the jobs' stores (AC3 to AC6). No model, provider or
// non-loopback call: T44's exchanges, the fixture backend with egress denied, a fake key (seed 138). The
// job runs once, read from a copy of its store once its children are gone; its cases read that.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { contracts, evals, ledger, ledgerSqlite } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { NAME } from "../composed-world.js";
import { SCOPE, later, tempRoot } from "../support.js";
import { type LegAdmission, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { usd } from "./lv01-fixture-support.js";
import { LV02_JOBS, type Lv02Job, type Lv02Key, lv02Trials, runLv02Job } from "./lv02.js";
import {
  LV02_UNATTENDED,
  HOST02F_HELD,
  heldClaims,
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
  const entries = await hostEntries({ jobs, artifact: ARTIFACT, stopPaid: admission.stopPaid });
  const last = await lastAt(h.db, root);
  return {
    r,
    drained,
    records,
    before,
    scoring,
    entries,
    source: storeDigest(h.db),
    last,
    db: h.db,
  };
}
const ARTIFACT = TARGET_DECLARATION_DIGEST;
/**
 * T103a's fixture job `id` at one replicate (ADR-438: the entries read each store's form, not its count),
 * then its per-job entries once its children are gone and STOP-PAID is restored in this test's root.
 */
async function entriesJob(id: Lv02Key, o: { readonly early?: true } = {}) {
  const root = tempRoot(`lv02-e-${id}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await cellJournal(tempRoot(`lv02-e-${id}-journal`));
  const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: () => 0, ms: 60_000 };
  const j = { ...job(id), runs: 1 };
  const h = runLv02Job(j, deps);
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  await h.close();
  const [k] = r.kills;
  const run = r.runs.get(1) as contracts.RunRef;
  const kill = id === "b4" && k ? { copy: k.copy, run } : undefined;
  const ceiling = (r.admitted as LegAdmission).plan.ceiling as contracts.Money;
  const at = { job: j, db: h.db, children: r.children, ceiling };
  const input = (more = {}) => ({
    jobs: [{ ...at, ...(kill ? { kill } : {}), ...more }],
    artifact: ARTIFACT,
    stopPaid: admission.stopPaid,
  });
  // AC6's refusals first: STOP-PAID not restored, then a child still running (a stand-in handle).
  const unpaid = await hostEntries(input());
  writeFileSync(admission.stopPaid, "");
  const running = { child: { exitCode: null, signalCode: null } } as never;
  const early = await hostEntries(input({ children: [...r.children, running] }));
  const source = [storeDigest(h.db), kill ? storeDigest(kill.copy) : undefined];
  const got = await hostEntries(input(o.early ? { children: [...r.children, running] } : {}));
  const after = [storeDigest(h.db), kill ? storeDigest(kill.copy) : undefined];
  return { r, got, unpaid, early, source, after, last: await lastAt(h.db, root) };
}
/** The job's last record's instant, read from a snapshot of its store. */
async function lastAt(db: string, root: string) {
  const copy = (await snapshot(db, join(root, "last"))).copy;
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: copy });
  let last = 0;
  try {
    for (const s of await store.streams()) {
      for await (const e of s.kind === "run" ? store.read(s as never) : []) {
        last = Math.max(last, Date.parse(e.at));
      }
    }
  } finally {
    store.close();
  }
  return last;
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

const HOURS = { "HOST-02r": 1.5, "HOST-02q": 2.5, "HOST-02f": 5, T101b: 5 } as const;
/** The entries' reading common to every job (AC6): the order, one open at a time, each cell's binding. */
function entriesOrder(got: Awaited<ReturnType<typeof hostEntries>>, source: unknown, last: number) {
  const v = got.ok ? got.value : undefined;
  const opened = v?.opened ?? [];
  const alternate = opened.every((x, n) =>
    n % 2 === 0 ? x.startsWith("open ") : x === `close ${opened[n - 1]?.slice(5)}`,
  );
  const cells = v?.cells ?? [];
  return {
    alternate,
    conditions: [...new Set(cells.map((c) => c.condition))],
    // A scope record (HOST-01v's form) is bound to no gate run; every observed cell is.
    bound: cells.every(
      (c) => c.source === source && (c.outcome === "not-scorable" || c.gateRun?.leg === "LV-01"),
    ),
    offsets: cells.every((c) => Date.parse(c.at) === last + HOURS[c.condition] * 3_600_000),
    sent: v?.sent(),
  };
}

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

  it("T101b: a broker permit to the provider's host passes when the job's hosts name it, and fails with none (T103h, worker ruling 1)", async () => {
    const { r, db } = await cell();
    // A copy of the job's store with a run of its own: the provider's binding and one permit on it.
    const dir = tempRoot("lv02-hosts");
    for (const f of ledgerSqlite.storeFiles(db)) {
      copyFileSync(f.path, join(dir, basename(f.path)));
    }
    const copy = join(dir, basename(db));
    const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: copy });
    const l = ledger.createLedger({}, { store, keystore: ledger.testKeystore() });
    const header = { conversation: "conv-h", principal: "principal-1", participantClass: "native" };
    const run = await l.createRun({ ...header, start: "started" } as never, [{ part: "_t103h" }]);
    const schema = (id: string) => ({ id, digest: `sha256:${"7".repeat(64)}` });
    const binding = {
      id: "bnd-h",
      destination: { origin: "https://api.anthropic.com", port: 443 },
    };
    const permit = {
      mode: "route",
      verdict: "permit",
      basis: "grant",
      status: 200,
      binding: "bnd-h",
    };
    const appended =
      run.ok &&
      (await run.value.tryAppend([
        {
          kind: "secrets.bindings.bound",
          schema: schema("heniochos/secrets-bindings-bound@2"),
          payload: { bindings: [binding] },
        } as never,
        {
          kind: "egress.request.decided",
          schema: schema("heniochos/egress-request-decided@1"),
          payload: permit,
        } as never,
      ]));
    store.close();
    const stopPaid = join(dir, "STOP-PAID");
    writeFileSync(stopPaid, "");
    const ceiling = (r.admitted as LegAdmission).plan.ceiling as contracts.Money;
    const t101b = async (hosts?: readonly string[]) => {
      const got = await hostEntries({
        jobs: [{ job: job("c02c"), db: copy, children: r.children, ceiling }],
        artifact: ARTIFACT,
        stopPaid,
        ...(hosts ? { hosts } : {}),
      });
      const c = got.ok ? got.value.cells.find((x) => x.condition === "T101b") : undefined;
      return [c?.outcome, c?.why, c?.read];
    };
    const read = { violations: 0, destinations: 1 };
    expect([appended && appended.ok, await t101b(), await t101b(["api.anthropic.com"])]).toEqual([
      true,
      ["failed", ["api.anthropic.com", "destination api.anthropic.com"], read],
      ["observed", [], read],
    ]);
  });

  it("c02c: HOST-02q and T101b's checks after HOST-02r, each on its own copy at its offset, one at a time", async () => {
    const { entries: got, source, last } = await cell();
    const cells = got.ok ? got.value.cells : [];
    expect(cells.map((c) => [c.condition, c.outcome, c.why])).toEqual([
      ["HOST-02r", "observed", []],
      ["HOST-02q", "observed", []],
      ["T101b", "observed", []],
    ]);
    expect(entriesOrder(got, source, last)).toEqual({
      alternate: true,
      conditions: ["HOST-02r", "HOST-02q", "T101b"],
      bound: true,
      offsets: true,
      sent: 0,
    });
  });
});

describe("HOST-02q and the entries over T103a's fixture jobs (AC4 to AC6)", () => {
  it.each(["mid", "b3", "appr"] as const)(
    "%s: after every child exits and STOP-PAID is restored, each entry on its own copy at its offset, one at a time, bound to the job's store",
    async (id) => {
      const { got, unpaid, early, source, after, last } = await entriesJob(id);
      expect([unpaid.ok ? "" : unpaid.error.reason, early.ok ? "" : early.error.reason]).toEqual([
        "STOP-PAID is not restored",
        "an engine child is running",
      ]);
      const cells = got.ok ? got.value.cells : [];
      expect(cells.map((c) => [c.condition, c.outcome, c.why])).toEqual([
        ["HOST-02r", "observed", []],
        ["HOST-02q", "observed", []],
        ["T101b", "observed", []],
      ]);
      expect(entriesOrder(got, source[0], last)).toEqual({
        alternate: true,
        conditions: ["HOST-02r", "HOST-02q", "T101b"],
        bound: true,
        offsets: true,
        sent: 0,
      });
      expect(after).toEqual(source);
    },
  );

  it("b4: HOST-02f over copies of the kill's snapshot: patches 2 and 3 refused, typed; patches 1 and 4 scope records, their rows not-run; the originals unchanged (AC5)", async () => {
    const { got, source, after, last } = await entriesJob("b4");
    const cells = got.ok ? got.value.cells : [];
    const f = cells.filter((c) => c.condition === "HOST-02f");
    const reading = f.map((c) => [c.id.split("/").at(-1), c.outcome, c.rows, c.why]);
    expect(reading).toEqual([
      ["stamp", "observed", ["REQ-POS-817"], []],
      ["schema", "observed", ["REQ-POS-606"], []],
      ["plan", "not-scorable", [], [HOST02F_HELD.plan.why]],
      ["args", "not-scorable", [], [HOST02F_HELD.args.why]],
    ]);
    // Patch 2 (REQ-POS-817): the HOST composition's start refused, the ledger's open naming the stamp.
    // Patch 3 (REQ-POS-606): the public accept-list refuses the one restamped record, `version_newer`.
    expect(f[0]?.read).toEqual({ host: "store_unavailable", ledger: "store_schema_newer" });
    const refused = (f[1]?.read as { refused: string[] }).refused;
    expect(refused.map((x) => x.split(" ")[1])).toEqual(["version_newer"]);
    expect([...heldClaims()]).toEqual([
      ["REQ-RUN-114", "not-run"],
      ["REQ-RUN-308", "not-run"],
    ]);
    expect(entriesOrder(got, source[0], last)).toEqual({
      alternate: true,
      conditions: ["HOST-02r", "HOST-02q", "HOST-02f", "T101b"],
      bound: true,
      offsets: true,
      sent: 0,
    });
    expect(after).toEqual(source);
  });
});
