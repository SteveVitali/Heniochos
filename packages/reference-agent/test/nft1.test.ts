import "./no-network.js";
// T99a deliverable 1 (REQ-ARCH-909, NFT-1; X3 §9; ADR-389): the composed coding run's per-step
// overhead, the kernel's own non-model, non-tool wall time per step, on T20's timing record. One scripted
// run of `steps` model steps (each answer but the last names one `shell` call, which the fixture exec
// answers) on a fresh composed world over its durable SQLite store, on the host clock. The world marks
// each answer and each fixture exec (`marks`); a step's sample runs from answer k's end to request k+1's
// start, less the fixture exec's intervals inside it. A warm-up run, then `runs` measured runs, one
// condition each, sequential in this worker. The committed record comes from the one case that runs
// only when `T99A_NFT1_OUT` names its absolute path, run alone by `COMMAND`; the record holds no verdict
// (T99a's `nft-lines.ts` judges it through T99's `judgeNft`). No case reads a duration or sleeps.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import {
  type contracts,
  type ledgerSqlite,
  referenceCodingDefinition,
  referenceConversationDefinition,
} from "@heniochos/sdk";
import { digest, unwrap } from "@heniochos/contracts";
import {
  type TimingCollection,
  type TimingRecord,
  checkTimingClaim,
  monotonicClock,
  timingHost,
  timingRecord,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import type { Captured } from "./flow-support.js";
import { type Mark, answer, composedWorld, sessionOf, until } from "./composed-world.js";
import { MODEL } from "./support.js";

const REPORT = fileURLToPath(
  new URL("../../../docs/build/reports/T99a-nft1-macos.json", import.meta.url),
);
const OUT = process.env.T99A_NFT1_OUT;
/** The one line that writes the committed record on the named Mac, on the toolchain's Node 26, from `packages/reference-agent`. */
export const COMMAND =
  'PATH="$PWD/../../.toolchain/node-v26/bin:$PATH" T99A_NFT1_OUT="$PWD/../../docs/build/reports/T99a-nft1-macos.json" ../../node_modules/.bin/vitest run test/nft1.test.ts -t "writes the committed record" --testTimeout=1800000 --hookTimeout=120000';
/** R2's 200-step run's records and commit groups (X3 §9), which each run's counts stand beside. */
const R2 = { events: 2412, groups: 887 };
/** The run's ceilings past `default@1`'s 100 steps and 150 model calls, so 200 steps fit. */
const CEILING = { steps: 256, model_calls: 256 };
const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused|ended)$/u;

/** The coding definition, its run settings naming `default@1` with the ceilings raised (T96c's `output`). */
function ceilinged() {
  const d = referenceCodingDefinition({ model: MODEL });
  const envelope = { profile: "default@1", set: { budget: CEILING } };
  const coding = { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } };
  return {
    definitions: { coding, conversation: referenceConversationDefinition({ model: MODEL }) },
    schemas: () => undefined,
  };
}
/** `steps` answers: each but the last names one `shell` call in argv form, and the last ends the run. */
const script = (steps: number) => [
  ...Array.from({ length: steps - 1 }, (_, k) =>
    answer(`Step ${k + 1}`, [
      { tool: "shell", id: `toolu_${k + 1}`, input: { argv: ["/bin/sh", "-c", `echo ${k + 1}`] } },
    ]),
  ),
  answer("Done"),
];

/** One mark: its moment on the monotonic clock and the worker's resident set beside it. */
interface Stamp {
  readonly mark: Mark;
  readonly t: number;
  readonly rss: number;
}
/** One step's sample: answer k's end, request k+1's start, and the time between less the execs in it. */
export interface Step {
  readonly from: number;
  readonly to: number;
  readonly ms: number;
}
/** Each step's sample from a run's marks: from an answer's end to the next request, less the execs between. */
export function stepsOf(stamps: readonly Stamp[]): Step[] {
  const steps: Step[] = [];
  let open: { from: number; less: number; exec?: number } | undefined;
  for (const { mark, t } of stamps) {
    if (mark === "answered") {
      open = { from: t, less: 0 };
    } else if (open && mark === "exec") {
      open.exec = t;
    } else if (open?.exec !== undefined && mark === "executed") {
      open = { from: open.from, less: open.less + t - open.exec };
    } else if (open && mark === "request") {
      steps.push({ from: open.from, to: t, ms: t - open.from - open.less });
      open = undefined;
    }
  }
  return steps;
}
/** The steps whose span overlaps a model answer's (request to answer): a sample holding model time. */
export function overlapping(steps: readonly Step[], stamps: readonly Stamp[]): Step[] {
  const asked = stamps.filter((s) => s.mark === "request");
  const pairs = stamps
    .filter((s) => s.mark === "answered")
    .map((s, n) => [asked[n]?.t ?? Number.NaN, s.t] as const);
  return steps.filter((s) => pairs.some(([r, a]) => r < s.to && a > s.from));
}
const median = (xs: readonly number[]) =>
  [...xs].sort((a, b) => a - b)[Math.max(0, Math.ceil(xs.length / 2) - 1)] ?? Number.NaN;

/** The committed records of `run` after `seq` (all, by default), read by pages of 1024 with `after`. */
async function pagesOf(e: Captured, run: contracts.RunRef, seq?: number) {
  const out: contracts.EventEnvelope[] = [];
  for (;;) {
    const after = out.at(-1)?.seq ?? seq;
    const reply = await sessionOf(e).runs.events({
      run,
      limit: 1024,
      ...(after === undefined ? {} : { after }),
    });
    if (reply.kind !== "result") {
      throw new Error(reply.error.data.code);
    }
    const { events } = reply.value as { readonly events: readonly contracts.EventEnvelope[] };
    out.push(...events);
    if (events.length < 1024) {
      return out;
    }
  }
}
/** The store's settings, read back and on the run's row; any but WAL, FULL and fullfsync fails the run. */
function durable(e: Captured, run?: contracts.RunRef) {
  const opened = e.composition.store();
  if (!opened.ok) {
    throw new Error(opened.error.code);
  }
  const store = opened.value.store as ledgerSqlite.SqliteStore;
  const s = run === undefined ? store.settings() : store.runMetadata(run)?.settings;
  const { journalMode, synchronous, fullfsync, durability } = s ?? {};
  if (!(journalMode === "wal" && synchronous === "FULL" && fullfsync === true)) {
    throw new Error(`the store is not WAL, FULL and fullfsync: ${JSON.stringify(s)}`);
  }
  const mode = store.describe().capabilities.durability.mode;
  return { settings: { journalMode, synchronous, fullfsync, durability }, mode };
}

/** One run of `steps` steps on a fresh world: its marks, its samples, head and tail, records and settings. */
async function runOnce(label: string, steps: number) {
  const stamps: Stamp[] = [];
  let answers = 0;
  const marks = (mark: Mark) => {
    answers += mark === "answered" ? 1 : 0;
    // Read before an interval of the product's opens, and after one closes, so no read lies in a sample.
    const opens = mark === "answered" || mark === "executed";
    const before = opens ? process.memoryUsage.rss() : 0;
    const t = monotonicClock.now();
    stamps.push({ mark, t, rss: opens ? before : process.memoryUsage.rss() });
  };
  const host = { now: () => Date.now() };
  const o = { check: true, clock: host, output: ceilinged(), marks };
  const e = await composedWorld(label, script(steps), o).start();
  durable(e);
  const t0 = monotonicClock.now();
  const started = await sessionOf(e).runs.start({
    operationId: `op-${label}`,
    definition: { tag: "coding" },
  } as never);
  if (started.kind !== "result" || started.value.class !== "success") {
    throw new Error(JSON.stringify(started));
  }
  const { run } = started.value.receipt.result as { readonly run: contracts.RunRef };
  // No store read while the run moves: one only after 30 s with no mark, for an early end. Then, past
  // the last answer, its new records until the terminal one.
  const records: contracts.EventEnvelope[] = [];
  const read = async () => {
    records.push(...(await pagesOf(e, run, records.at(-1)?.seq)));
    return records.find((r) => TERMINAL.test(r.kind))?.kind;
  };
  await until(async () => {
    if (answers === steps) {
      return true;
    }
    if (monotonicClock.now() - (stamps.at(-1)?.t ?? t0) < 30_000) {
      return false;
    }
    const end = await read();
    if (end !== undefined) {
      throw new Error(`the run ended ${end} after ${String(answers)} answers`);
    }
    return false;
  }, Number.MAX_SAFE_INTEGER);
  let end: string | undefined;
  await until(async () => (end = await read()) !== undefined, Number.MAX_SAFE_INTEGER);
  const t1 = monotonicClock.now();
  if (end !== "ledger.run.completed" || answers !== steps) {
    throw new Error(`the run ended ${String(end)} after ${String(answers)} answers`);
  }
  const store = durable(e, run);
  await e.engine.close(new Date(Date.now() + 60_000).toISOString());
  const rss = stamps.map((s) => s.rss);
  const first = stamps.find((s) => s.mark === "request")?.t ?? t0;
  const last = stamps.findLast((s) => s.mark === "answered")?.t ?? t1;
  return {
    stamps,
    steps: stepsOf(stamps),
    store,
    events: { count: records.length, headMs: first - t0, tailMs: t1 - last },
    groups: new Set(records.map((r) => r.commit)).size,
    rss: { peak: Math.max(...rss), steady: median(rss.slice(Math.floor(rss.length / 2))) },
  };
}

/**
 * NFT-1's record: one warm-up run, then `runs` measured runs, each a fresh world, sequential. Each run is
 * one condition, `nft1.run-<n>`; the warm-up run's samples are `nft1.run-1`'s warm-ups.
 */
export async function runNft1(
  o: {
    readonly steps?: number;
    readonly runs?: number;
    readonly collection?: TimingCollection;
  } = {},
) {
  const { steps = 200, runs = 5, collection = "isolated" } = o;
  const warmup = await runOnce("nft1-warmup", steps);
  const measured: Awaited<ReturnType<typeof runOnce>>[] = [];
  for (let n = 1; n <= runs; n += 1) {
    measured.push(await runOnce(`nft1-run-${String(n)}`, steps));
  }
  const iterations = (s: readonly Step[], phase: "warmup" | "sample", from: number) =>
    s.map((x, i) => ({ iteration: from + i + 1, phase, ms: x.ms }));
  const sampled = measured.map((r, i) => {
    const warmups = i === 0 ? iterations(warmup.steps, "warmup", 0) : [];
    const samples = iterations(r.steps, "sample", warmups.length);
    const condition = { name: `nft1.run-${String(i + 1)}`, collection, warmups, samples };
    return { basis: monotonicClock.basis, condition };
  });
  const record = timingRecord(
    {
      claim:
        "REQ-ARCH-909 (NFT-1): the composed coding run's per-step overhead, the time from a model answer's end to the next model request, less the fixture exec's intervals, on the reference agent's composed world over its durable SQLite store",
      subjectDigest: unwrap(digest({ part: "kernel", benchmark: "nft1-step@1" }), "t99a"),
      qualification: {
        host: timingHost(),
        durability: { store: "sqlite", mode: warmup.store.mode },
        workload: { name: "nft1-coding-run", parameters: { steps, runs, warmupRuns: 1 } },
      },
    },
    sampled,
  );
  return { record, warmup, measured };
}

/** Each condition's name, collection, warm-ups and samples, and whether each phase is in place. */
const shapeOf = (record: TimingRecord) =>
  record.conditions.map((c) => [
    c.name,
    c.collection,
    c.warmups.length,
    c.samples.length,
    [...c.warmups, ...c.samples].every(
      (x, n) => x.iteration === n + 1 && x.phase === (n < c.warmups.length ? "warmup" : "sample"),
    ),
  ]);
/** The host's swap, as `sysctl` reads it. */
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
const DURABLE = { journalMode: "wal", synchronous: "FULL", fullfsync: true, durability: "durable" };

describe("NFT-1's per-step driver on the composed world (T99a deliverable 1)", () => {
  // Run alone, by `COMMAND`, on the named Mac: skipped, and named as skipped, in every suite run.
  it.runIf(OUT?.startsWith("/") === true)(
    "writes the committed record: 5 measured runs of 200 steps after one warm-up run, isolated, with the load and swap around it",
    async () => {
      const [startLoad, startSwap] = [loadavg(), swap()];
      const { record, warmup, measured } = await runNft1();
      const all = [warmup, ...measured];
      const report = {
        recordedAt: new Date().toISOString(),
        load: { start: startLoad, end: loadavg() },
        swap: { start: startSwap, end: swap() },
        store: warmup.store.settings,
        record,
        events: { r2: R2.events, warmup: warmup.events, runs: measured.map((r) => r.events) },
        groups: { r2: R2.groups, warmup: warmup.groups, runs: measured.map((r) => r.groups) },
        rss: { unit: "bytes", warmup: warmup.rss, runs: measured.map((r) => r.rss) },
      };
      expect(all.every((r) => overlapping(r.steps, r.stamps).length === 0)).toBe(true);
      writeFileSync(OUT ?? "", `${JSON.stringify(report, null, 2)}\n`);
      expect(checkTimingClaim(record).ok).toBe(true);
    },
  );

  it("yields an admitted record from a short run (N = 5 runs of 20 steps after one warm-up run, parallel-suite): warm-ups apart, the store durable, no sample over a model answer", async () => {
    const { record, warmup, measured } = await runNft1({
      steps: 20,
      collection: "parallel-suite",
    });
    expect(checkTimingClaim(record).ok).toBe(true);
    expect(shapeOf(record)).toEqual([
      ["nft1.run-1", "parallel-suite", 19, 19, true],
      ...[2, 3, 4, 5].map((n) => [`nft1.run-${String(n)}`, "parallel-suite", 0, 19, true]),
    ]);
    expect(record.qualification.workload.parameters).toEqual({ steps: 20, runs: 5, warmupRuns: 1 });
    for (const r of [warmup, ...measured]) {
      expect([r.store.settings, r.store.mode]).toEqual([DURABLE, "sqlite-wal-full-fullfsync"]);
      expect(overlapping(r.steps, r.stamps)).toEqual([]);
    }
  });

  // The committed record is a frozen, dated artifact of this ticket's run on the named Mac.
  it("holds the committed record: 5 measured runs of 199 samples after one warm-up run, isolated, on Node 26 and the durable store, with the load, the swap and each run's counts", () => {
    const report = JSON.parse(readFileSync(REPORT, "utf8")) as {
      readonly record: TimingRecord;
      readonly store: object;
      readonly swap: { readonly start: string; readonly end: string };
      readonly [k: string]: unknown;
    };
    expect(Object.keys(report)).toEqual([
      "recordedAt",
      "load",
      "swap",
      "store",
      "record",
      "events",
      "groups",
      "rss",
    ]);
    expect(checkTimingClaim(report.record).ok).toBe(true);
    expect(shapeOf(report.record)).toEqual([
      ["nft1.run-1", "isolated", 199, 199, true],
      ...[2, 3, 4, 5].map((n) => [`nft1.run-${String(n)}`, "isolated", 0, 199, true]),
    ]);
    const { qualification } = report.record;
    expect([qualification.workload.parameters, report.store, qualification.durability]).toEqual([
      { steps: 200, runs: 5, warmupRuns: 1 },
      DURABLE,
      { store: "sqlite", mode: "sqlite-wal-full-fullfsync" },
    ]);
    expect([qualification.host.node, report.swap.start, report.swap.end]).toEqual([
      expect.stringMatching(/^26\./u),
      expect.stringMatching(/^total = .+ used = .+ free = /u),
      expect.stringMatching(/^total = .+ used = .+ free = /u),
    ]);
    const runs = ["events", "groups", "rss"].map(
      (k) => (report[k] as { runs: unknown[] }).runs.length,
    );
    expect(runs).toEqual([5, 5, 5]);
    expect(JSON.stringify(report)).not.toMatch(/verdict|judgement/u);
  });
});
