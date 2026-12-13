// T99a deliverable 3 (REQ-ARCH-909, REQ-ARCH-911; ADR-389): T99a's dated NFT report. It reads T99's
// committed report and T99a's NFT-1 record, replaces the three lines T99 left not-run `measured-by-t99a`,
// keeps every other line as T99 committed it, and writes the report through T99's `nftReport` only once
// `checkNftReport` accepts it. NFT-1 is one line per measured run and target, each judged by `judgeNft`.
// NFT-6 is one line per C0 queue or page (`CAPS`): measured where its case overflows the cap at least
// five times, in T99's line form with `nft6Verdict` (`judgeNft` judges only timing conditions), and
// not-run otherwise. It runs under plain node and reads JSON only:
// `node test/nft-lines.ts --insert T99a --out <absolute path>`.
// T99b deliverable 4 (REQ-ARCH-910; ADR-390): `--insert T99b` builds T99b's report from T99a's committed
// report and T99b's NFT-3/4 record (`t99bReport`), replacing the five lines T99 left not-run
// `measured-by-t99b`. NFT-3 is two lines a target, warm by `judgeNft` and the cold cache not-run; NFT-4's
// measured lines are in T99's line form with `nft4Verdict`, and its 200-step line is not-run.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, unwrap } from "@heniochos/contracts";
import {
  type NftLine,
  type NftReport,
  type NftTarget,
  type NftVerdict,
  type TimingRecord,
  checkNftReport,
  judgeNft,
  nftReport,
} from "@heniochos/testkit";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/** The committed records the report reads, by their paths in the tree. */
export const SOURCES = {
  t99: "docs/build/reports/T99-nft-macos.json",
  nft1: "docs/build/reports/T99a-nft1-macos.json",
  t99a: "docs/build/reports/T99a-nft-macos.json",
  nft34: "docs/build/reports/T99b-nft34-macos.json",
} as const;
const readJson = (path: string): unknown => JSON.parse(readFileSync(`${ROOT}${path}`, "utf8"));

/** One C0 queue or page: its cap, the case or S4 stage it relies on, and, where measured, its count. */
export interface Cap {
  readonly name: string;
  readonly part: string;
  readonly limit: number;
  readonly unit: "count" | "MiB";
  readonly outcome: string;
  /** The case's file from the tree's root, and its title; none where no case exists. */
  readonly file?: string;
  readonly title?: string;
  /** Measured: the largest count the part accepted over the control at the cap and the overflows. */
  readonly observed?: number;
  readonly overflows?: number;
}
const UNDER =
  "its case overflows the cap fewer than 5 times, at the landed or a configured cap, and X3's queue age is not recorded at C0 (D-T99a-1)";
/**
 * NFT-6's list (C0; the contract's § Notes), one cap a row: name | part | limit | unit | observed and
 * overflows (measured rows only, else `-`) | outcome past the cap | the case's or S4 stage's file and
 * title (`-` where none exists).
 */
const TABLE = `
runs-list-page | kernel | 1024 | count | 1024 | 5 | engine/invalid_params, refusal invalid_params, no page answered | packages/kernel/test/c0-runs.test.ts | answers runs/list, runs/events and runs/receipts a page at limit 1024, and engine/invalid_params with no page at five limits past it
runs-events-page | kernel | 1024 | count | 1024 | 5 | engine/invalid_params, refusal invalid_params, no page answered | packages/kernel/test/c0-runs.test.ts | answers runs/list, runs/events and runs/receipts a page at limit 1024, and engine/invalid_params with no page at five limits past it
runs-receipts-page | kernel | 1024 | count | 1024 | 5 | engine/invalid_params, refusal invalid_params, no page answered | packages/kernel/test/c0-runs.test.ts | answers runs/list, runs/events and runs/receipts a page at limit 1024, and engine/invalid_params with no page at five limits past it
ledger-group | ledger | 64 | count | 64 | 5 | envelope_invalid, detail group_over_limit, nothing stored | packages/ledger/test/content.test.ts | refuses groups of 65 to 69 drafts envelope_invalid group_over_limit, storing none, and commits 64, on the memory and SQLite stores
release-chunks | authority | 4 | count | 4 | 5 | limit_exceeded, each chunk zero-filled, the admitted chunks delivered intact | packages/authority/test/release.test.ts | refuses 1 to 5 chunks past the decision's 4 each limit_exceeded, zero-filled, and delivers the 4 admitted intact
broker-batch | egress | 32 | count | 32 | 5 | a group of 32 at the bound, the rest at the flush, contiguous; loss recorded egress.journal.gap (S3 broker/journal-gap-recorded) | packages/egress/test/broker.test.ts | sends 33 to 37 observations as one group of 32 at the bound and one of the rest at the flush, contiguous with no gap, and 32 as one
headless-deltas | reference-agent | 4 | count | 4 | 6 | each delta past the share dropped and counted (dropped: 6) | packages/reference-agent/test/headless-output.test.ts | drops a delta past its share of the queue with a count, and carries the count on
stream-queue | kernel | 256 | count | - | - | slow, then evicted with resumeFrom; a heartbeat past the cap dropped unrecorded (D-T99a-1) | packages/kernel/test/c0-runs.test.ts | INJ-01r: a slow subscriber past its bounded queue is told slow, then evicted at its last cursor, and a resubscription from it replays the rest once
steering-queue | kernel | 16 | count | - | - | bounds_exceeded | packages/kernel/test/control.test.ts | bounds the queue at steering.maxQueued, refuses a follow-up the envelope disables, and takes no input after the terminal
receipt-horizon | kernel | 1024 | count | - | - | outcome-unknown, receipt_expired | packages/kernel/test/engine.test.ts | lists a principal's receipts within the horizon, under current authorization
live-run-slot | sdk | 1 | count | - | - | run_limit_reached | packages/sdk/test/composed-engine.test.ts | refuses a second start, and a resume of another run, while one composed run is driven, appending nothing
closure-frontier | contracts | 8 | count | - | - | closure_frontier_over_cap | packages/contracts/test/closure.test.ts | each refusal is typed and located
closure-residual-pages | contracts | 2 | count | - | - | closure_residual_over_limit | packages/contracts/test/closure.test.ts | each refusal is typed and located
sweep-batch | ledger | 256 | count | - | - | truncated, bound_reached, the rest actionable; the composed engine discards the report (D-T99a-1) | packages/ledger/test/sweep.test.ts | visits roots before children, stops at its bound, holds a child whose parent did not resume, and records a crashed holder's stop
skill-catalogue | instructions | 64 | count | - | - | bounds_exceeded:<at> at each of the nine skill limits (S4) | packages/instructions/test/kit.ts | cap("entries", 2, "entries", catalogued)
headless-records | reference-agent | 16 | count | - | - | records wait (back-pressure) | packages/reference-agent/test/headless-output.test.ts | holds the writer at its queue while stdout reads nothing, then writes every record in order
headless-attachments | reference-agent | 64 | count | - | - | the result keeps 64 references, outputComplete false | packages/reference-agent/test/headless-output.test.ts | bounds the result's content references and the presentation cache
presentation-buffer | reference-agent | 4 | MiB | - | - | the buffer zero-filled and dropped whole; presentation/bound-exceeded | packages/reference-agent/test/headless-gate.test.ts | discards a buffer past its bound whole, writing no part of it
interactive-pipe | sandbox | 1 | MiB | - | - | pull back-pressure; no case (D-T99a-1) | - | -
`;
const cell = (v: string | undefined) => (v === undefined || v === "-" ? undefined : v);
/** NFT-6's caps, as `TABLE` gives them. */
export const CAPS: readonly Cap[] = TABLE.trim()
  .split("\n")
  .map((row) => {
    const [name = "", part = "", limit, unit, observed, overflows, outcome = "", file, title] =
      row.split(" | ");
    const at = cell(file);
    return {
      name,
      part,
      limit: Number(limit),
      unit: unit === "MiB" ? "MiB" : "count",
      outcome,
      ...(cell(observed) === undefined ? {} : { observed: Number(observed) }),
      ...(cell(overflows) === undefined ? {} : { overflows: Number(overflows) }),
      ...(at === undefined ? {} : { file: at, title: title ?? "" }),
    };
  });

/** NFT-6's verdict on a measured count: met only within the cap, held past it. */
export const nft6Verdict = (observed: number, limit: number): NftVerdict =>
  observed <= limit ? "met" : "held";
/** One NFT-6 line: measured in T99's line form where its case overflows five times or more, else not-run. */
export function nft6Line(c: Cap, platform: NftLine["platform"]): NftLine {
  const target: NftTarget = {
    nft: "NFT-6",
    name: c.name,
    statistic: "max",
    direction: "at-most",
    limit: c.limit,
    unit: c.unit,
    platform: "any",
    tier: "C0",
  };
  const base = { cell: `nft-6.${c.name}.any`, part: c.part, target, source: c.file ?? "none" };
  const qualification = [
    `outcome past the cap: ${c.outcome}`,
    ...(c.title ? [`case: ${c.title}`] : []),
  ];
  if (c.observed === undefined || (c.overflows ?? 0) < 5) {
    const missing = c.file
      ? { notRun: "skipped" as const, reason: "under-five-overflows" }
      : { notRun: "blocked" as const, reason: "needs-real-backend" };
    const why = c.file ? [UNDER] : ["no case drives the cap (D-T99a-1)"];
    return judgeNft({ ...base, ...missing, platform, qualification: [...qualification, ...why] });
  }
  return {
    ...base,
    nft: "NFT-6",
    platform,
    samples: c.overflows ?? 0,
    warmups: 0,
    observed: c.observed,
    verdict: nft6Verdict(c.observed, c.limit),
    qualification: [
      ...qualification,
      "observed: the largest count the part accepted over the control at the cap and the overflows, as the case asserts it; a case-backed record outside judgeNft (ADR-389)",
    ],
  };
}

/** NFT-1's lines on `target`: one per measured run, each `judgeNft` over that run's condition. */
export function nft1Lines(record: TimingRecord, target: NftTarget): NftLine[] {
  const p = record.qualification.workload.parameters as Record<string, unknown>;
  const runs = record.conditions.length;
  if (runs < 5) {
    throw new Error(`nft1_runs_insufficient: ${String(runs)} measured runs, fewer than 5`);
  }
  const named = record.conditions.every(
    (c, i) =>
      c.name === `nft1.run-${String(i + 1)}` &&
      c.warmups.length === (i === 0 ? c.samples.length : 0),
  );
  if (!(named && p.runs === runs && p.warmupRuns === 1)) {
    throw new Error(
      "nft1_warmup_counted: the warm-up run is run 1's warm-ups, never a measured run",
    );
  }
  return record.conditions.map((c, i) =>
    judgeNft({
      cell: `nft-1.${target.name}.${target.platform}.run-${String(i + 1)}`,
      part: "kernel",
      target,
      source: SOURCES.nft1,
      record,
      condition: c.name,
      qualification: [
        `run ${String(i + 1)} of ${String(runs)}, ${i === 0 ? "its warm-ups the warm-up run's steps" : "after the warm-up run"}, each on a fresh composed world in one vitest worker, sequential`,
        "the fixture backend and the scripted transport: the real backend's per-exec cost is NFT-5's",
      ],
    }),
  );
}

/** T99a's report: T99's lines, its three `measured-by-t99a` lines replaced; refused unless checked. */
export function t99aReport(observedAt: string, read: (path: string) => unknown = readJson) {
  const t99 = read(SOURCES.t99) as NftReport;
  const { record } = read(SOURCES.nft1) as { readonly record: TimingRecord };
  const { host } = record.qualification;
  const platform = { os: host.os, arch: host.arch, version: host.osVersion };
  const lines = t99.lines.flatMap((l): NftLine[] => {
    if (l.reason !== "measured-by-t99a") {
      return [l];
    }
    if (l.nft === "NFT-1") {
      return nft1Lines(record, l.target);
    }
    const none = { notRun: "skipped" as const, reason: "no-c0-operations-list" };
    const qualification = [
      "X1 §5.1's OperationsPort list is operations.*, C1 in the spec's method inventory; no C0 part lists operations, and the engine's run pages are not it (D-T99a-1)",
    ];
    const ops = { ...l, source: "none", platform, qualification };
    return [judgeNft({ ...ops, ...none }), ...CAPS.map((c) => nft6Line(c, platform))];
  });
  const subject = [t99.evidence.subjectDigest, record.subjectDigest];
  const subjectDigest = unwrap(digest({ report: "T99a", subject }), "t99a");
  const report = nftReport(
    { observedAt: observedAt as NftReport["observedAt"], subjectDigest },
    lines,
  );
  const checked = checkNftReport(report);
  if (!checked.ok) {
    const issues = checked.error.map((i) => `${i.code} ${i.path.join(".")}`);
    throw new Error(`checkNftReport refused the report: ${issues.join("; ")}`);
  }
  return report;
}

/** T99b's NFT-3/4 record (`nft34.test.ts`): the timing record and each start's memory in bytes. */
export interface Nft34Record {
  readonly record: TimingRecord;
  readonly memory: {
    readonly starts: readonly {
      readonly phase: "warmup" | "sample";
      readonly kernel: { readonly steady: number };
      readonly custody: number;
    }[];
  };
}
const MIB = 1_048_576;
/** NFT-4's verdict on a measured resident set in MiB: met only within the limit, held past it. */
export const nft4Verdict = (observed: number, limit: number | null): NftVerdict =>
  limit !== null && observed <= limit ? "met" : "held";
/**
 * One measured NFT-4 line in T99's line form: over the kept starts, the kernel process's steady RSS
 * (`engine-rss-idle`, p50) or the custody child's (`custody-rss`, max), by nearest rank, in MiB.
 */
export function nft4Line(l: NftLine, run: Nft34Record, platform: NftLine["platform"]): NftLine {
  const { starts } = run.memory;
  const kept = starts.filter((s) => s.phase === "sample");
  const custody = l.target.name === "custody-rss";
  const mib = kept.map((s) => (custody ? s.custody : s.kernel.steady) / MIB).sort((a, b) => a - b);
  const q = l.target.statistic === "p50" ? 0.5 : 1;
  const observed = mib[Math.max(0, Math.ceil(q * mib.length) - 1)] ?? Number.NaN;
  const turns = String(Number(run.record.qualification.workload.parameters.idleTurns));
  const phase = custody
    ? "the custody child (T94a's sidecar, holding custody and the broker) at idle after the start, with no run: its RSS by /bin/ps while the fixture held, its parent the fixture; observed the largest over the kept starts. Its peak over a run is LV-01's (D-T99-2)"
    : `the kernel process (the reference agent's process, holding the store and the engine) at idle after the start, with no run: its own RSS after ${turns} idle event-loop turns (steady); observed the nearest-rank p50 over the kept starts. Its peak over a run is the 200-step line's, LV-01's (D-T99-2)`;
  return {
    cell: l.cell,
    nft: l.nft,
    part: l.part,
    target: l.target,
    source: SOURCES.nft34,
    platform,
    samples: kept.length,
    warmups: starts.length - kept.length,
    observed,
    verdict: nft4Verdict(observed, l.target.limit),
    qualification: [
      phase,
      "a fresh offline node per start from the packed box on an existing state root, T95c's denial loaded by --import",
      "a record outside judgeNft in T99's line form, its verdict from nft4Verdict (ADR-390)",
    ],
  };
}

/** T99a's 200-step worker figure (ADR-389 decision 4), quoted in NFT-4's not-run run line. */
interface T99aRss {
  readonly warmup: { readonly peak: number; readonly steady: number };
  readonly runs: readonly { readonly peak: number }[];
}
const grouped = (n: number) => Math.round(n).toLocaleString("en-US");
/** NFT-4's 200-step line: not-run, with T99a's warm-up figure quoted inside ADR-389's envelope. */
function runLine(l: NftLine, rss: T99aRss, platform: NftLine["platform"]): NftLine {
  const peaks = rss.runs.map((r) => r.peak / MIB);
  return judgeNft({
    cell: l.cell,
    part: l.part,
    target: l.target,
    source: SOURCES.nft1,
    notRun: "blocked",
    reason: "200-step-run-needs-model-and-sandbox",
    platform,
    qualification: [
      "a 200-step run of the packed kernel process needs a model endpoint and real sandboxed tools, which this offline-only ticket forbids; LV-01's composed run is its leg (D-T99-2, D-T99b-1)",
      `quoted, never judged against ${String(l.target.limit)} MiB: T99a's record's warm-up run, rss.warmup.peak ${grouped(rss.warmup.peak)} bytes (${grouped(rss.warmup.peak / MIB)} MiB), steady ${grouped(rss.warmup.steady / MIB)} MiB, is the vitest worker's resident set at the step marks, which holds the test runner, runs the fixture backend and transport and can miss a peak between marks, so it is not an upper bound on a kernel process (ADR-389 decision 4); one world's figure, with no sample count for X3's N ≥ 5 runs or T99's AC2`,
      `the measured runs' peaks (${grouped(Math.min(...peaks))} to ${grouped(Math.max(...peaks))} MiB) are not one world's and are not used (ADR-390)`,
    ],
  });
}

/** T99b's report: T99a's lines, its five `measured-by-t99b` lines replaced; refused unless checked. */
export function t99bReport(observedAt: string, read: (path: string) => unknown = readJson) {
  const t99a = read(SOURCES.t99a) as NftReport;
  const run = read(SOURCES.nft34) as Nft34Record;
  const { record } = run;
  const { rss } = read(SOURCES.nft1) as { readonly rss: T99aRss };
  const { host } = record.qualification;
  const platform = { os: host.os, arch: host.arch, version: host.osVersion };
  const lines = t99a.lines.flatMap((l): NftLine[] => {
    if (l.reason !== "measured-by-t99b") {
      return [l];
    }
    if (l.nft === "NFT-4") {
      const steps = l.target.name === "engine-rss-run";
      return [steps ? runLine(l, rss, platform) : nft4Line(l, run, platform)];
    }
    const at = { part: l.part, target: l.target };
    const warm = judgeNft({
      ...at,
      cell: `${l.cell}.warm`,
      source: SOURCES.nft34,
      record,
      condition: "nft3.warm",
      qualification: [
        "warm: a fresh node per start from the packed box on an existing state root, T95c's denial loaded by --import, status() read on each setImmediate turn; the sample is the process's time origin to the supervisor reading ready",
      ],
    });
    const cold = judgeNft({
      ...at,
      cell: `${l.cell}.cold-cache`,
      source: "none",
      notRun: "blocked",
      reason: "cold-cache-needs-privileged-purge",
      platform,
      qualification: [
        "a cold file cache needs a privileged purge or a reboot, which the host-safety rules forbid; the warm line is its compensating control (D-T99b-1)",
      ],
    });
    return [warm, cold];
  });
  const subject = [t99a.evidence.subjectDigest, record.subjectDigest];
  const subjectDigest = unwrap(digest({ report: "T99b", subject }), "t99b");
  const report = nftReport(
    { observedAt: observedAt as NftReport["observedAt"], subjectDigest },
    lines,
  );
  const checked = checkNftReport(report);
  if (!checked.ok) {
    const issues = checked.error.map((i) => `${i.code} ${i.path.join(".")}`);
    throw new Error(`checkNftReport refused the report: ${issues.join("; ")}`);
  }
  return report;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k: string) => {
    const at = process.argv.indexOf(k);
    return at > 1 ? process.argv[at + 1] : undefined;
  };
  const out = arg("--out");
  const insert = arg("--insert");
  if (!(insert === "T99a" || insert === "T99b") || !out?.startsWith("/")) {
    throw new Error("usage: node test/nft-lines.ts --insert T99a|T99b --out <absolute path>");
  }
  const now = new Date().toISOString();
  const report = insert === "T99a" ? t99aReport(now) : t99bReport(now);
  writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(report.claims)}\n`);
}
