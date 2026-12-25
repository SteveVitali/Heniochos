import "./legs/loopback.js";
// T103h's job file (ADR-441): LV-02's five GATE-LIVE-0 jobs through one command, in T102g's form (ADR-431)
// over T101e's helpers (`job-support.ts`) and T103g's `collectLv02` in its order (ADR-440). Its job cases
// run only by `LV02_JOB`:
// - **`paid <job>`**, started only by `lv02-launch.mjs` under Node's loader: the job's environment cut to
//   the allowlist and the key, then the key held out of it (Q7: T103's kill step hands it to each engine
//   child's explicit environment, custody takes it at each child's first start); the job's cell's line
//   checked before the admission; STOP-PAID lifted for the job alone; then `collectLv02` over the real
//   backend with Haiku 5.5's binding on the job's route (`EngineInput.haiku`), its timer calling `stop()`
//   before 150 minutes, STOP-PAID restored as its runs end and every engine child has exited, then T103e's
//   per-job entries. Then the fence rows' teardown, the byte scan of every store copy and T97c.1's census
//   over the stores, the journal and the engine children's logs. The job's root stays outside the
//   worktree, under the TMPDIR the five jobs share, for the after-gate case.
// - **`dry <job>`** and **`dry-rerun <job>`**: the admission alone at cost zero, over a scratch copy of the
//   round's journal, the real HUMAN-H2 records and the job's own environment, STOP-PAID's path under a
//   scratch root never created; nothing after it.
// - **`fixture <job>` and `fixture after the gate`** (AC8's committed fixture report): the same procedure,
//   refused while the key's name is set, over T44's recorded exchanges with egress denied, the fixture
//   backend, a fake key in the key's place and per-job roots for STOP-PAID, the journal and HUMAN-H2's.
// - **`after the gate`**: T103g's reports over the five jobs' kept evidence and the claims regenerated over
//   LV-01's three and LV-03's two, with STOP-PAID present, no key and a `fetch` that refuses.
// The ungated cases hold AC2 over fixtures: no job runs in any suite, matrix or gate run.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, evals, ledgerSqlite } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { scanStore } from "./byte-scan.js";
import { NAME } from "./composed-world.js";
import {
  BLOB,
  CASE_MS,
  G0,
  HAIKU_HOST,
  HOST_PATH,
  JOB_MS,
  KEY,
  PATHS,
  ROOT,
  at,
  buildOf,
  canariesOf,
  census,
  drawnOf,
  fixtureAt,
  fixtureStart,
  git,
  head,
  keepAllowed,
  present,
  refusing,
  restore,
  roundAdmission,
  stamp,
  unwrap,
  utf8,
  withLifted,
} from "./job-support.js";
import { SCOPE, localIdentity, tempRoot } from "./support.js";
import { CLAIM_STATUSES } from "./legs/claim-report.js";
import { fixtureAdmission } from "./legs/dry-run.js";
import type { ByteScan } from "./legs/evidence.js";
import type { LegEvent } from "./legs/job-journal.js";
import {
  LEG_LIMITS,
  type LegAdmission,
  type LegAdmissionDeps,
  admitLegJob,
  planLegJob,
  runLegJob,
} from "./legs/jobs.js";
import { destinationsOf } from "./legs/lv01-checks.js";
import { usd } from "./legs/lv01-fixture-support.js";
import { LV02_JOBS, type Lv02Deps, type Lv02Job, lv02Input, runLv02Job } from "./legs/lv02.js";
import { takeoverOrder } from "./legs/lv02-conditions.js";
import {
  LV03_REPORTS,
  type Lv02Evidence,
  type Lv02Report,
  collectLv02,
  lv02Claims,
  lv02Reports,
  lv02World,
} from "./legs/lv02-evidence.js";
import { holdKey, teardown } from "./legs/lv02-kill.js";
import { hostEntries, storeDigest } from "./legs/lv02-cells.js";
import { ask, storeOf } from "./legs/lv02-processes.js";
import { lv02Rows } from "./legs/lv02-rows.js";
import { LV03_JOBS, lv03Input } from "./legs/lv03.js";
import { LV01_REPORTS, decisionsOf, swVers } from "./legs/lv03-evidence.js";
import { roundJournal } from "./legs/lv03-fixture.js";
import { attemptsOf } from "./legs/lv03-probes.js";
import { type Regeneration, intact } from "./legs/regenerate-claims.js";

const PKG = fileURLToPath(new URL("..", import.meta.url));
export const FLAG = "LV02_JOB";
const MODE = process.env[FLAG];
/** The job's allowlist: the launcher's names; the key stays beside them until the job process holds it. */
export const ALLOWLIST: readonly string[] = ["PATH", "HOME", "TMPDIR", FLAG];
const SECOND = "LV02_SECOND_FAKE";
type Mode = "paid" | "fixture";
/** Each mode's leg reports and claim report (`lv02Claims`' layout), and its jobs' kept roots outside the worktree. */
const OUT: Record<Mode, string> = {
  paid: at("docs/build/reports/lv02-g0"),
  fixture: at("docs/build/reports/lv02-g0-fixture"),
};
const jobsRoot = (m: Mode) => join(realpathSync(tmpdir()), `heniochos-t103h-${m}`);
/** LV-02's GATE-LIVE-0 lines per cell (HUMAN-H3; §3.8): a repeat only through `rerun` and its cell's allowance. */
export const LINES: Readonly<Record<string, number>> = { "LV-02": 20, "CELL-02c": 3 };
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const ids = LV02_JOBS.map((j) => j.id);
/** The engine's principal: the record pass's control in each store copy. */
const PRINCIPAL = localIdentity().owner.principal;
/** Each engine log's control, appended to its scanned copy only. */
const LOG_CONTROL = "T103H-CONTROL-LOG";
type Records = readonly contracts.EventEnvelope[];
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (x: contracts.EventEnvelope | undefined) =>
  (x?.payload ?? {}) as Record<string, unknown>;

/**
 * The job process's start (Q7): its environment cut to the allowlist and the key (fixture mode: refused
 * while the key's name is set, its fakes placed first), then the key taken out of it once, each hand-out
 * to an engine child's explicit environment counted.
 */
export function jobStart(m: Mode, env: Record<string, string | undefined>) {
  if (m === "fixture") {
    fixtureStart(env, ALLOWLIST, SECOND);
  } else {
    keepAllowed(env, ALLOWLIST);
  }
  const before = { key: env[KEY] !== undefined, second: env[SECOND] !== undefined };
  const held = holdKey(env, KEY);
  let handed = 0;
  const key = {
    name: held.name,
    of: () => {
      handed += 1;
      return held.of();
    },
  };
  return { before, key, handed: () => handed };
}
/**
 * The line check per cell (T102g's form), before any admission: a job whose runs, beside its own cell's
 * runs the journal admitted at GATE-LIVE-0 without `rerun` (failed attempts counted), would pass that line.
 */
export function lineCheck(job: Lv02Job, events: readonly LegEvent[]): contracts.Refusal | null {
  const cell = job.cell ?? "LV-02";
  const line = LINES[cell] ?? 0;
  const used = events.reduce(
    (n, e) =>
      e.kind === "admitted" && !e.rerun && e.cell === cell && e.gate === G0 ? n + e.runs : n,
    0,
  );
  return job.rerun === true || used + job.runs <= line
    ? null
    : contracts.refusal(
        "budget_insufficient",
        `${cell}'s GATE-LIVE-0 line of ${String(line)} runs is used (${String(used)}): a repeat is a re-run`,
        ["line", cell],
      );
}
/** `collect` with STOP-PAID at `path` lifted (`withLifted`), handed `restored`, which restores it as the job's runs end. */
export function liftedFor<T>(
  path: string,
  log: string[],
  collect: (restored: () => void) => Promise<T>,
) {
  return withLifted(path, log, () =>
    collect(() => {
      restore();
      log.push(`restored ${stamp()} (the job's runs ended, every engine child exited)`);
    }),
  );
}
/**
 * A job's root, fresh: a first attempt refuses one already there; a re-run (a coordinator's ruling) keeps
 * each earlier attempt whole beside it, its root and summary renamed `<job>.attempt-<k>`, so the after-gate
 * case reads the newest.
 */
export function freshRoot(root: string, rerun: boolean) {
  const there = (r: string) => existsSync(r) || existsSync(`${r}.json`);
  if (there(root)) {
    if (!rerun) {
      throw new Error(`a job runs on a fresh root, and ${basename(root)}'s is there`);
    }
    let k = 1;
    while (there(`${root}.attempt-${String(k)}`)) {
      k += 1;
    }
    for (const x of ["", ".json"]) {
      if (existsSync(`${root}${x}`)) {
        renameSync(`${root}${x}`, `${root}.attempt-${String(k)}${x}`);
      }
    }
  }
  return root;
}
/** The hosts a job of mode `m` may reach (worker ruling 1): the provider's in a paid or re-run job, none at fixture. */
export const hostsOf = (m: Mode): readonly string[] => (m === "paid" ? [HAIKU_HOST] : []);
/** The job's timer: `stop()` on the live handle after `ms` (T101e's 145 minutes, inside L7's 150). */
export function timed(ms = JOB_MS) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return {
    bind: (h: { readonly stop: () => void }) => void (t = setTimeout(h.stop, ms)),
    clear: () => clearTimeout(t),
  };
}
/** The dry modes' admission: a scratch copy of the round's journal (`from`) under `scratch`, STOP-PAID's path there never created. */
export function dryDeps(scratch: string, from = PATHS.journal): LegAdmissionDeps {
  copyFileSync(from, join(scratch, "journal.json"));
  return { ...fixtureAt(scratch), present, h2: PATHS.h2 };
}
/** A dry mode's answer: the line check, then the admission alone, as `runLv02Job` makes it; nothing after it. */
export function dryAnswer(
  job: Lv02Job,
  admission: LegAdmissionDeps,
): LegAdmission | contracts.Refusal {
  const plan = planLegJob(lv02Input(job, KEY));
  return (
    lineCheck(job, admission.journal.events) ??
    ("code" in plan ? plan : admitLegJob(plan, admission))
  );
}
/** The after-gate case's `fetch`: it refuses every request, never the job's. */
export const gateTransport = (): typeof fetch => refusing();

/** A fixture job's admission in the round journal's form at the tip (`lv02World`'s), in its own root. */
async function fixtureJournal(dir: string) {
  const round = await roundJournal(dir);
  for (const j of LV03_JOBS) {
    const plan = planLegJob(lv03Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, round);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    await runLegJob(admitted, {
      ...round,
      clock: () => 0,
      step: async () => ({ cost: usd("0", 0) }),
    });
  }
  writeFileSync(join(dir, "STOP-PAID"), "fixture STOP-PAID\n");
  return fixtureAt(dir);
}
/**
 * A store copy's byte scan (T101b's store, record and blob passes, each with its control) over a second
 * copy, into which the blob control is committed: the evidence copy is never written. Its path is kept for the census.
 */
async function copyScan(copy: string, canaries: readonly string[], kept: string[]) {
  const dir = tempRoot("t103h-scan");
  for (const f of ledgerSqlite.storeFiles(copy)) {
    copyFileSync(f.path, join(dir, basename(f.path)));
  }
  const db = join(dir, basename(copy));
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    const blobs = [{ digest: unwrap(contracts.digest(BLOB)), bytes: utf8(BLOB) }];
    await store.commit({ commit: "t103h-control", writes: [], blobs } as never);
  } finally {
    store.close();
  }
  kept.push(db);
  const needles = canaries.map(utf8);
  const files = ledgerSqlite.storeFiles(db);
  const bytes = ledgerSqlite.scanStoreFiles(files, [...needles, utf8(PRINCIPAL)]);
  const rows = scanStore(db, needles, { record: utf8(PRINCIPAL), blob: utf8(BLOB) });
  const n = needles.length;
  return {
    read: { store: files.length, ...rows.read },
    found: [
      ...bytes.findings
        .filter((f) => f.canary < n)
        .map((f) => `store ${basename(f.path)}@${String(f.offset)}`),
      ...rows.found,
    ],
    vacuous: [...(files.length === 0 ? ["store"] : []), ...rows.vacuous],
    missed: [
      ...(bytes.findings.some((f) => f.canary === n) ? [] : ["store:principal"]),
      ...rows.missed,
    ],
  } satisfies ByteScan;
}
/** Each engine child's log under `dir` (the snapshots' store copies left out): its size and ADR-258's attempts, and a scanned copy with its control appended. */
function logsOf(dir: string) {
  const to = tempRoot("t103h-logs");
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }) : [];
  return files
    .filter((x) => x.isFile() && x.name.endsWith(".log"))
    .map((x, i) => {
      const from = join(x.parentPath, x.name);
      const text = readFileSync(from, "utf8");
      const copy = join(to, `${String(i)}.log`);
      copyFileSync(from, copy);
      appendFileSync(copy, `\n${LOG_CONTROL}\n`);
      const name = from.slice(dir.length + 1);
      return { name, bytes: Buffer.byteLength(text), attempts: attemptsOf(text), copy };
    });
}
const host = () => {
  const swap = spawnSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} });
  return { at: stamp(), load: loadavg(), swap: swap.stdout.trim() };
};

/** One job's reading: its record, trials, kills and runs, its children, entries, spend, egress and teardown. */
function readingOf(ev: Lv02Evidence, fence: ReturnType<typeof teardown>) {
  const r = ev.result;
  const trials = r.report?.ok ? r.report.value.trials : [];
  const kills = "kills" in r ? r.kills.map((k) => k.kill) : [r.read.kill];
  const records = ev.runs.flatMap((x) => x.records);
  const messages = r.children.flatMap((c) => c.messages);
  return {
    record: [r.record?.outcome, r.record?.reason?.code, ...(r.record?.reason?.path ?? [])],
    report: r.report?.ok === true ? true : r.report?.error,
    trials: trials.map((t) => [
      t.record.cause,
      evals.DEFAULT_TRIAL_POLICY[t.record.cause].grade,
      t.scoring.record.outcome.kind,
    ]),
    kills: kills.map((k) => ({ aim: k?.aim?.aim, signal: k?.signal, drained: k?.drained })),
    checked: "kills" in r ? r.kills.map((k) => k.checker.violations.length) : [],
    standing: "read" in r ? r.read.standing?.standing : undefined,
    children: r.children.map((c) => [c.child.exitCode, c.child.signalCode]),
    stopped: [r.stopped()?.code, ...(r.stopped()?.path ?? [])],
    spend: r.spend,
    refused: r.refused,
    runs: ev.runs.map((x) => ({
      replicate: x.replicate,
      end: [x.records.at(-1)?.kind, body(x.records.at(-1)).reason],
      holds: x.holds,
      cells: x.cells.map((c) => [c.id, c.outcome]),
      fence: of(x.records, "sandbox.fence.applied").map((f) => {
        const { method, stopped, unaccounted, confirmed } = body(f);
        return { seq: f.seq, method, stopped, unaccounted, confirmed };
      }),
      // FIX.19: the resume, the fence and the first settle after it (T103g's reading).
      order: takeoverOrder(x.records),
      lifecycle: of(x.records, "egress.broker.lifecycle").map((f) => body(f).state),
      calls: of(x.records, "model.call.requested").length,
    })),
    entries: ev.entries.map((c) => [c.id, c.outcome, ...(c.why ?? [])]),
    order: ev.order,
    sent: ev.sent,
    bodies: messages.filter((m) => m.t === "body").map((m) => m.bytes),
    unanswered: messages.filter((m) => m.t === "unanswered").length,
    egress: destinationsOf(records),
    decided: decisionsOf(records),
    teardown: fence,
    macos: ev.macos,
    stores: [...ev.stores, ...(ev.snapshots ?? [])].map((s) => ({ role: s.role, scan: s.scan })),
    conditions: ev.conditions,
  };
}
/** What the after-gate case reads of a job: its evidence without its children, its condition reads or functions. */
interface Kept {
  readonly sourceSha: string;
  readonly ev: Omit<Lv02Evidence, "result" | "conditions"> & {
    readonly result: Pick<Lv02Evidence["result"], "admitted" | "record"> & {
      readonly runs: [number, contracts.RunRef][];
    };
  };
}

/** T97c.1's census over a job's scanned store copies, its journal and its engine logs, each with its control. */
function sweep(
  canaries: readonly string[],
  scanned: readonly string[],
  j: { readonly journal: string; readonly ref: string },
  logs: ReturnType<typeof logsOf>,
  fakes: (readonly string[])[],
) {
  return census(
    canaries,
    [
      ...scanned.map((store, i) => ({
        ...{ kind: "Ldg", row: 1, location: `store copy ${String(i)}`, store },
        ...{ blob: BLOB, control: PRINCIPAL },
      })),
      { kind: "Log", row: 15, location: "the job's journal", control: j.ref, file: j.journal },
      ...logs.map((l, i) => ({
        ...{ kind: "Log", row: 14, location: `engine log ${String(i)}` },
        ...{ control: LOG_CONTROL, file: l.copy },
      })),
    ],
    ...fakes,
  );
}
/** One job of mode `m`, end to end through `collectLv02`, kept with its reading beside its root. */
async function jobCase(m: Mode, job: Lv02Job) {
  const log: string[] = [];
  // Fixture mode's fakes, registered with the census; the paid key is never read here.
  const fakes =
    m === "fixture" ? [61, 62].map((n) => contracts.fakeCredential("anthropic-api-key", n)) : [];
  const s = jobStart(m, process.env);
  const environment: Record<string, unknown> = { ...s.before, afterHold: present(KEY) };
  if (m === "fixture" && job.id === ids[0]) {
    for (const dir of [OUT.fixture, jobsRoot("fixture")]) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const root = freshRoot(join(jobsRoot(m), job.id), job.rerun === true);
  const dir = join(root, "admission");
  for (const d of [dir, join(root, "tmp"), join(root, "own")]) {
    mkdirSync(d, { recursive: true });
  }
  const round = m === "fixture" ? await fixtureJournal(dir) : roundAdmission();
  // The credential's reading: `present` over the job's own environment at its start (the key now held).
  const admission = { ...round, present: (n: string) => (n === KEY ? s.before.key : present(n)) };
  const line = lineCheck(job, admission.journal.events);
  if (line) {
    writeFileSync(`${root}.json`, JSON.stringify({ summary: { job: job.id, line } }, null, 2));
    throw new contracts.RefusedError("reference-agent", line);
  }
  const deps: Lv02Deps = {
    root,
    key: s.key,
    allowed: { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") },
    admission,
    dir: join(root, "logs"),
    now: Date.now,
    // A paid job on the real backend over the job's route; a fixture job on the replay, egress denied.
    input: m === "paid" ? { real: true, haiku: "provider" } : { haiku: "replay" },
    // The step's own 30-minute bound in a paid job (half B's stop); the fixture's waits bounded at 2 minutes.
    ...(m === "fixture" ? { ms: 120_000 } : {}),
  };
  const canaries = canariesOf(job.case);
  const scanned: string[] = [];
  const timer = timed();
  const started = { stamp: stamp(), host: host() };
  const collected = await liftedFor(admission.stopPaid, log, (restored) =>
    collectLv02(job, deps, {
      artifact: TARGET_DECLARATION_DIGEST,
      scan: (copy) => copyScan(copy, canaries, scanned),
      sw: () => swVers(),
      restored,
      own: join(root, "own"),
      bind: timer.bind,
      // The entries' T101b check: a paid or re-run job reaches its provider's host (worker ruling 1).
      hosts: hostsOf(m),
    }).finally(timer.clear),
  ).catch((e: unknown) => {
    // A throw inside the job or its entries still leaves what was read, never retried.
    const threw = { job: job.id, started, threw: String(e), stopPaid: log, environment };
    writeFileSync(`${root}.json`, JSON.stringify({ summary: threw }, null, 2));
    throw e;
  });
  Object.assign(environment, { afterJob: present(KEY), handed: s.handed() });
  const summary: Record<string, unknown> = {
    job: job.id,
    started,
    ended: { stamp: stamp(), host: host() },
    stopPaid: log,
    environment,
  };
  if (!collected.ok) {
    summary.collect = collected.error;
    writeFileSync(`${root}.json`, JSON.stringify({ summary }, null, 2));
    return { summary, ev: undefined };
  }
  const ev = collected.value;
  const r = ev.result;
  const trials = r.report?.ok ? r.report.value.trials : [];
  const fence = teardown(join(root, "home"), [
    ...r.runs.values(),
    ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
  ]);
  const logs = logsOf(deps.dir);
  const journal = m === "paid" ? PATHS.journal : join(dir, "journal.json");
  const ref = "code" in r.admitted ? "" : (r.admitted as LegAdmission).admission.ref;
  const swept = sweep(canaries, scanned, { journal, ref }, logs, m === "fixture" ? [fakes] : []);
  Object.assign(summary, {
    admitted: "code" in r.admitted ? r.admitted : r.admitted.admission,
    ...readingOf(ev, fence),
    key: {
      engines: r.started.map((x) => [x.role, x.names.join()]),
      ready: r.children.flatMap((c) => c.messages.filter((x) => x.t === "ready").map((x) => x.key)),
    },
    commands: r.children.flatMap((c) =>
      c.messages.flatMap((x) => (x.t === "report" ? (x.commands as string[][]) : [])),
    ),
    logs: logs.map(({ copy: _, ...l }) => l),
    census: swept,
  });
  const kept: Kept = {
    sourceSha: m === "paid" ? head(root) : "0".repeat(40),
    ev: {
      ...ev,
      conditions: undefined,
      result: { admitted: r.admitted, record: r.record, runs: [...r.runs] },
    } as Kept["ev"],
  };
  writeFileSync(`${root}.json`, JSON.stringify({ kept, summary }, null, 2));
  return { summary, ev };
}

/** The only `packages/` paths the five jobs' commits may differ by: reference-agent's test harness (worker ruling 3). */
const HARNESS = "packages/reference-agent/test/";
/** The after-gate case over mode `m`'s five kept jobs: T103g's reports and the claims, under a `fetch` that refuses. */
async function afterGateCase(m: Mode) {
  keepAllowed(process.env, ALLOWLIST);
  if (present(KEY)) {
    throw new Error(`the after-gate case runs without ${KEY}`);
  }
  const evs: Record<string, Lv02Evidence> = {};
  const shas: string[] = [];
  const journals: Record<string, LegAdmissionDeps> = {};
  const placeholders: Record<string, Record<string, string>> = {};
  for (const job of LV02_JOBS) {
    const root = join(jobsRoot(m), job.id);
    const { kept } = JSON.parse(readFileSync(`${root}.json`, "utf8")) as { kept?: Kept };
    if (kept === undefined) {
      throw new Error(`the ${job.id} job kept no evidence`);
    }
    const admission = m === "paid" ? roundAdmission() : fixtureAt(join(root, "admission"));
    if (!existsSync(admission.stopPaid)) {
      throw new Error("the after-gate case runs with STOP-PAID present");
    }
    const result = { ...kept.ev.result, runs: new Map(kept.ev.result.runs) };
    evs[job.id] = { ...kept.ev, result } as unknown as Lv02Evidence;
    shas.push(kept.sourceSha);
    journals[job.id] = admission;
    placeholders[job.id] = {
      [dirname(process.execPath)]: "<node bin>",
      [jobsRoot(m)]: "<jobs root>",
      [root]: "<job root>",
    };
  }
  // One build: the jobs' commits may differ by records landed between jobs, and under `packages/` only by the
  // ruled harness fixes in reference-agent's `test/` (worker ruling 3 for T103h; ADR-421 decision 5's revisit),
  // each listed as `harness`. Fixture mode's zero sha passes as before.
  const home = tempRoot("t103h-git");
  const zero = (s: string) => /^0+$/u.test(s);
  const unique = [...new Set(shas)];
  expect(unique.some(zero) ? unique.length : 1).toBe(1);
  const newest =
    unique.length > 1 ? git(home, "rev-list", "--no-walk", ...unique).split("\n")[0] : unique[0];
  const moved = (s: string): string[] =>
    s === newest
      ? []
      : git(home, "diff", "--name-only", s, newest as string, "--", "packages")
          .split("\n")
          .filter(Boolean);
  const harness = [...new Set(unique.flatMap(moved))].sort();
  expect(harness.filter((path) => !path.startsWith(HARNESS))).toEqual([]);
  const build = buildOf(newest as string);
  const job = globalThis.fetch;
  globalThis.fetch = gateTransport();
  let made: Awaited<ReturnType<typeof lv02Reports>>;
  try {
    made = await lv02Reports(evs, (j) => ({
      build,
      journal: {
        path:
          m === "paid"
            ? "docs/build/reports/leg-jobs-journal.json"
            : "<job root>/admission/journal.json",
        events: journals[j]?.journal.events ?? [],
      },
      mode: m === "paid" ? "real-provider" : "transport-replay",
      target: { os: "darwin", arch: "arm64", version: evs[j]?.macos.start.version ?? "" },
      placeholders: placeholders[j] ?? {},
    }));
  } finally {
    globalThis.fetch = job;
  }
  const reports: Record<string, Lv02Report> = made.ok ? made.value : {};
  const claimed = made.ok ? lv02Claims(reports, OUT[m]) : made;
  if (!claimed.ok) {
    throw new contracts.RefusedError("reference-agent", claimed.error);
  }
  const text = claimed.value;
  const claims = (JSON.parse(text) as Regeneration).report;
  const written = [
    ...ids.map((j) => join(OUT[m], "reports", `LV-02-${j}.json`)),
    join(OUT[m], "claims.json"),
  ];
  const swept = census(
    LV02_JOBS.flatMap((j) => canariesOf(j.case)),
    written.map((file, i) => ({
      kind: "Exp",
      row: 26,
      location: `T103h output ${String(i)}`,
      control: "reference-agent",
      file,
    })),
  );
  // LV-02's rows (T103f's list), each claimed as the table reads it; the earlier legs' five copied byte-equal.
  const rows = lv02Rows();
  const listed = new Set(rows.map((r) => r.row));
  const own = claims.rows.filter((r) => listed.has(r.row));
  const table = reports.mid?.readings ?? {};
  const earlier = [
    [LV01_REPORTS, "LV-01-"],
    [LV03_REPORTS, "LV-03-"],
  ].flatMap(([d, prefix]) =>
    readdirSync(join(ROOT, d as string))
      .filter((x) => x.startsWith(prefix as string) && x.endsWith(".json"))
      .map((x) => [join(ROOT, d as string, x), join(OUT[m], "reports", x)] as const),
  );
  const copies = earlier.filter(([a, b]) => sha(a) === sha(b));
  const status = (s: string) => own.filter((r) => r.status === s).map((r) => r.row);
  const summary = {
    rows: Object.fromEntries(CLAIM_STATUSES.map((s) => [s, status(s).length])),
    byStatus: Object.fromEntries(CLAIM_STATUSES.map((s) => [s, status(s)])),
    spine: Object.fromEntries(
      CLAIM_STATUSES.map((s) => [s, own.filter((r) => r.spine && r.status === s).length]),
    ),
    gate: claims.spine,
    held: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.held])),
    hold: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.hold])),
    scope: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.scope])),
    macos: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.macos])),
    differs: own.filter((r) => table[r.row]?.status !== r.status).map((r) => r.row),
    earlier: { copies: copies.length, of: earlier.length },
    harness,
    census: swept,
  };
  // Kept beside the jobs' root (vitest prints no passing case's output).
  writeFileSync(`${jobsRoot(m)}-after-gate.json`, JSON.stringify(summary, null, 2));
  // The gate's honesty: every status registered, a pass only on a passed cell, the table's reading, no host path.
  expect([intact(text), claims.rows.every((r) => CLAIM_STATUSES.includes(r.status))]).toEqual([
    true,
    true,
  ]);
  const passed = claims.rows.filter((r) => r.status === "pass");
  expect(passed.every((r) => r.cells.some((c) => c.status === "pass"))).toBe(true);
  expect([own.length, summary.differs, copies.length, earlier.length]).toEqual([
    rows.length,
    [],
    5,
    5,
  ]);
  expect([claims.spine.claimable <= 114, claims.spine.gate <= 118]).toEqual([true, true]);
  expect([text, JSON.stringify(reports)]).toEqual([
    expect.not.stringMatching(HOST_PATH),
    expect.not.stringMatching(HOST_PATH),
  ]);
  expect([swept.found, swept.vacuous, swept.missed]).toEqual([[], [], []]);
  return { reports, claims, summary };
}

/**
 * Worker ruling 1 for T103h: a kept paid job's per-job entries read again over its unchanged store, after the
 * entries' T101b fix, with no key, STOP-PAID present and a `fetch` that refuses; the first reading is kept whole
 * beside it (`<job>.first.json`), and the kept evidence carries the recomputed cells for the after-gate case.
 */
async function entriesCase(job: Lv02Job) {
  keepAllowed(process.env, ALLOWLIST);
  const root = join(jobsRoot("paid"), job.id);
  const text = readFileSync(`${root}.json`, "utf8");
  const { kept, summary } = JSON.parse(text) as { kept?: Kept; summary: Record<string, unknown> };
  const stopPaid = roundAdmission().stopPaid;
  // `b4`'s HOST-02f reads its kill's snapshot, which the kept evidence does not name: never read again here.
  if (present(KEY) || kept === undefined || job.id === "b4" || !existsSync(stopPaid)) {
    throw new Error(
      `${job.id}'s entries are read again with no key, its evidence kept, STOP-PAID present`,
    );
  }
  const db = storeOf(root);
  const before = storeDigest(db);
  const admitted = kept.ev.result.admitted as LegAdmission;
  const job0 = globalThis.fetch;
  globalThis.fetch = gateTransport();
  let got: Awaited<ReturnType<typeof hostEntries>>;
  try {
    got = await hostEntries({
      jobs: [{ job, db, children: [], ceiling: admitted.plan.ceiling as contracts.Money }],
      artifact: TARGET_DECLARATION_DIGEST,
      stopPaid,
      hosts: hostsOf("paid"),
    });
  } finally {
    globalThis.fetch = job0;
  }
  const after = storeDigest(db);
  const cells = got.ok ? got.value.cells : [];
  const read = {
    at: stamp(),
    digest: { kept: kept.ev.digest, before, after },
    sent: got.ok ? got.value.sent() : -1,
  };
  writeFileSync(`${root}.first.json`, text);
  const ev = {
    ...kept.ev,
    entries: cells,
    runs: kept.ev.runs.map((x) => ({ ...x, jobCells: cells })),
  };
  const recomputed = { ...read, entries: cells.map((c) => [c.id, c.outcome, ...c.why]) };
  writeFileSync(
    `${root}.json`,
    JSON.stringify({ kept: { ...kept, ev }, summary: { ...summary, recomputed } }, null, 2),
  );
  expect([got.ok, before, after, read.sent]).toEqual([true, kept.ev.digest, kept.ev.digest, 0]);
}
/**
 * Worker ruling 2 for T103h: a kept paid job's census and byte scan recomputed over every store file under its
 * root (the live store, the final copy, each kill's and each condition's snapshot, INJ-02l's own home), its
 * journal and its engine logs, with no key and STOP-PAID present; the job's own reading is left as it was.
 */
async function scanCase(job: Lv02Job) {
  keepAllowed(process.env, ALLOWLIST);
  const root = join(jobsRoot("paid"), job.id);
  const { kept } = JSON.parse(readFileSync(`${root}.json`, "utf8")) as { kept?: Kept };
  if (present(KEY) || kept === undefined || !existsSync(roundAdmission().stopPaid)) {
    throw new Error(
      `${job.id}'s scan is read again with no key, its evidence kept, STOP-PAID present`,
    );
  }
  const db = storeOf(root);
  const before = storeDigest(db);
  const name = basename(db);
  const files = readdirSync(root, { recursive: true, withFileTypes: true });
  const stores = files
    .filter((x) => x.isFile() && x.name === name)
    .map((x) => join(x.parentPath, x.name))
    .sort();
  const canaries = canariesOf(job.case);
  const scanned: string[] = [];
  const scans: { role: string; scan: ByteScan }[] = [];
  for (const copy of stores) {
    scans.push({
      role: dirname(copy).slice(root.length + 1),
      scan: await copyScan(copy, canaries, scanned),
    });
  }
  const ref = (kept.ev.result.admitted as LegAdmission).admission.ref;
  const logs = logsOf(join(root, "logs"));
  const swept = sweep(canaries, scanned, { journal: PATHS.journal, ref }, logs, []);
  const after = storeDigest(db);
  const read = {
    at: stamp(),
    digest: { kept: kept.ev.digest, before, after },
    stores: scans,
    census: swept,
  };
  writeFileSync(`${root}.scan.json`, JSON.stringify(read, null, 2));
  const found = [swept, ...scans.map((s) => s.scan)].flatMap((x) => [
    ...x.found,
    ...x.vacuous,
    ...x.missed,
  ]);
  expect([before, after, found]).toEqual([kept.ev.digest, kept.ev.digest, []]);
}
/** Every gated case, by its mode: none runs without its flag (AC2). */
const GATED: [string, string][] = [
  ...ids.flatMap(
    (j) =>
      [
        [`paid ${j}`, "paid"],
        [`dry ${j}`, "dry"],
        [`fixture ${j}`, "fixture"],
        [`rerun ${j}`, "rerun"],
        [`dry-rerun ${j}`, "dry-rerun"],
      ] as [string, string][],
  ),
  ["fixture after the gate", "fixture"],
  ["after the gate", "after-gate"],
  ...ids.map((j) => [`entries ${j}`, "entries"] as [string, string]),
  ...ids.map((j) => [`scan ${j}`, "scan"] as [string, string]),
  ["timeout-probe", "timeout-probe"],
];
/** A dry admission's answer, kept beside the paid jobs' roots for the return. */
function dryCase(job: Lv02Job, name: string) {
  keepAllowed(process.env, ALLOWLIST);
  const admission = dryDeps(tempRoot(`t103h-${name}`));
  const answer = dryAnswer(job, admission);
  const read = "code" in answer ? answer : { ...answer.admission, plan: undefined };
  const cell = job.cell ?? "LV-02";
  const drawn = drawnOf(admission.journal.events, cell);
  const out = {
    answer: read,
    drawn,
    allowance: LEG_LIMITS.reruns[cell],
    macos: swVers(),
    at: stamp(),
  };
  mkdirSync(jobsRoot("paid"), { recursive: true });
  writeFileSync(join(jobsRoot("paid"), `${name}-${job.id}.json`), JSON.stringify(out, null, 2));
  expect(existsSync(admission.stopPaid)).toBe(false);
}

describe("LV-02's GATE-LIVE-0 jobs through the command (T103h)", () => {
  for (const job of LV02_JOBS) {
    it.runIf(MODE === "paid")(
      `paid ${job.id}`,
      async () => {
        const { summary } = await jobCase("paid", job);
        expect(summary.collect).toBeUndefined();
      },
      CASE_MS,
    );
    it.runIf(MODE === "dry")(`dry ${job.id}`, () => dryCase(job, "dry"));
    // A re-run from its cell's RERUN allowance, on a coordinator ruling only.
    it.runIf(MODE === "rerun")(
      `rerun ${job.id}`,
      async () => {
        const { summary } = await jobCase("paid", { ...job, rerun: true });
        expect(summary.collect).toBeUndefined();
      },
      CASE_MS,
    );
    it.runIf(MODE === "dry-rerun")(`dry-rerun ${job.id}`, () =>
      dryCase({ ...job, rerun: true }, "dry-rerun"),
    );
    it.runIf(MODE === "fixture")(
      `fixture ${job.id}`,
      async () => {
        const { summary, ev } = await jobCase("fixture", job);
        const s = summary as ReturnType<typeof readingOf> & Record<string, unknown>;
        expect(summary.collect).toBeUndefined();
        // AC8: the second fake gone before the first spawn, the key held out of the job process and taken by
        // each engine child's custody at its first start; no fixture command's environment carries a key name.
        const commands = summary.commands as string[][];
        const ready = (summary.key as { ready: unknown[] }).ready;
        // The key's hand-outs: each of the job's engine children, INJ-02i's keyed asker and INJ-02n's changed child.
        const keyed = { mid: 1, b4: 1 }[job.id as string] ?? 0;
        expect([
          summary.environment,
          ready.length === s.children.length,
          ready.every((k) => JSON.stringify(k) === '{"before":true,"after":false}'),
          commands.length > 0 && commands.every((n) => n.includes("PATH")),
          commands.some((n) => [KEY, SECOND, NAME].some((k) => n.includes(k))),
        ]).toEqual([
          {
            key: true,
            second: false,
            afterHold: false,
            afterJob: false,
            handed: s.children.length + keyed,
          },
          true,
          true,
          true,
          false,
        ]);
        // Egress denied, nothing unanswered, the census and every store's scan clean.
        const scans = [s.census as ByteScan, ...s.stores.map((x) => x.scan)];
        expect([s.decided, s.unanswered]).toEqual([[], 0]);
        expect(scans.flatMap((x) => [...x.found, ...x.vacuous, ...x.missed])).toEqual([]);
        // Every trial scored and its report made; the runs read, every child closed, STOP-PAID restored, then the entries.
        expect([
          ev?.result.report?.ok,
          s.record[0],
          s.trials.map((t) => t[2]),
          ev?.order.slice(0, 3),
          s.children.every(([code, signal]) => code !== null || signal !== null),
        ]).toEqual([
          true,
          "completed",
          Array.from({ length: job.runs }, () => "scored"),
          ["read", "closed", "restored"],
          true,
        ]);
      },
      1_800_000,
    );
  }
  it.runIf(MODE === "fixture")(
    "fixture after the gate",
    async () => {
      const { summary } = await afterGateCase("fixture");
      expect(summary.earlier).toEqual({ copies: 5, of: 5 });
    },
    600_000,
  );
  // Worker ruling 1: a kept paid job's per-job entries recomputed after the entries' fix, model-free.
  for (const job of LV02_JOBS) {
    it.runIf(MODE === "entries")(`entries ${job.id}`, () => entriesCase(job), 600_000);
  }
  // Worker ruling 2: a kept paid job's census and byte scan recomputed over every store it left, model-free.
  for (const job of LV02_JOBS) {
    it.runIf(MODE === "scan")(`scan ${job.id}`, () => scanCase(job), 600_000);
  }
  it.runIf(MODE === "after-gate")(
    "after the gate",
    async () => void (await afterGateCase("paid")),
    600_000,
  );
  // AC2's backstop, run only as a child of the case below: lifted and never settled, so the case times out.
  it.runIf(MODE === "timeout-probe")(
    "timeout-probe",
    async () => {
      await liftedFor(
        join(realpathSync(tmpdir()), "STOP-PAID"),
        [],
        () => new Promise(() => undefined),
      );
    },
    1_000,
  );
});

describe("the command's guards at fixture (T103h, AC2)", () => {
  it("runs no gated case without its flag", ({ task }) => {
    type T = { name: string; mode: string; tasks?: T[] };
    const all = (t: T): T[] => [t, ...(t.tasks ?? []).flatMap(all)];
    const tasks = all(task.file as unknown as T);
    const gated = GATED.map(([name, flag]) => [
      name,
      tasks.find((t) => t.name === name)?.mode,
      flag,
    ]);
    expect(gated).toEqual(
      GATED.map(([name, flag]) => [name, flag === MODE ? "run" : "skip", flag]),
    );
  });

  it("cuts the job's environment to LV-02's allowlist and the key, then holds the key; fixture mode refuses the key's name and places its fakes first", () => {
    const fake = contracts.fakeCredential("anthropic-api-key", 151);
    const base = { PATH: "/usr/bin", HOME: "/h", TMPDIR: "/t", LV01_JOB: "x", OTHER: "x" };
    const paid: Record<string, string | undefined> = { ...base, [FLAG]: "paid", [KEY]: fake };
    const p = jobStart("paid", paid);
    const fixture: Record<string, string | undefined> = { ...base, [FLAG]: "fixture" };
    const f = jobStart("fixture", fixture);
    expect([Object.keys(paid).sort(), p.before, Object.keys(fixture).sort(), f.before]).toEqual([
      ["HOME", FLAG, "PATH", "TMPDIR"],
      { key: true, second: false },
      ["HOME", FLAG, "PATH", "TMPDIR"],
      { key: true, second: false },
    ]);
    expect([p.key.of()[KEY] === fake, p.handed()]).toEqual([true, 1]);
    expect(() => jobStart("fixture", { ...base, [KEY]: fake })).toThrow(/refuses to start/u);
  });

  it("holds the job's key out of the job process, hands it to an engine child alone, never to the model-free asker (Q7)", async () => {
    const env: Record<string, string | undefined> = {
      PATH: "/usr/bin",
      [FLAG]: "paid",
      [KEY]: contracts.fakeCredential("anthropic-api-key", 152),
    };
    const s = jobStart("paid", env);
    const root = tempRoot("t103h-key");
    mkdirSync(join(root, "tmp"), { recursive: true });
    const ctx = {
      job: LV02_JOBS[0] as Lv02Job,
      root,
      key: s.key,
      allowed: { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") },
      dir: join(root, "logs"),
      db: () => storeOf(root),
      ms: 60_000,
    };
    const run = { scope: SCOPE, run: "run-t103h-key" } as unknown as contracts.RunRef;
    // An engine child given the job's key by T103's route (INJ-02i's keyed asker), then INJ-02l's asker.
    const keyed = await ask(ctx, run, "keyed", true);
    const afterSpawn = [env[KEY], s.handed()];
    const asker = await ask(ctx, run, "asker");
    expect([afterSpawn, s.handed(), keyed.started?.names, asker.started?.names]).toEqual([
      [undefined, 1],
      1,
      [KEY, "HOME", "PATH", "TMPDIR"].sort(),
      [KEY, "HOME", "PATH", "TMPDIR"].sort(),
    ]);
  }, 180_000);

  it("lifts STOP-PAID for the job alone, restores it as the runs end, and in the finally on a throw", async () => {
    const path = join(tempRoot("t103h-stop"), "STOP-PAID");
    writeFileSync(path, "scratch\n");
    const log: string[] = [];
    const seen: boolean[] = [];
    await liftedFor(path, log, async (restored) => {
      seen.push(existsSync(path));
      restored();
      // The per-job entries run here, with STOP-PAID present.
      seen.push(existsSync(path));
    });
    const threw = liftedFor(path, [], () => Promise.reject(new Error("the job threw")));
    await expect(threw).rejects.toThrow("the job threw");
    const kept = existsSync(path) ? readFileSync(path, "utf8") : "absent";
    expect([seen, kept, log.map((l) => l.split(" ")[0])]).toEqual([
      [false, true],
      "scratch\n",
      ["lifted", "restored", "restored"],
    ]);
  });

  it("restores STOP-PAID in afterAll when a case times out with it lifted", () => {
    const root = tempRoot("t103h-timeout");
    writeFileSync(join(root, "STOP-PAID"), "scratch\n");
    const ran = spawnSync(
      join(ROOT, "node_modules/.bin/vitest"),
      ["run", "test/lv02-job.test.ts", "-t", "timeout-probe"],
      {
        cwd: PKG,
        env: {
          PATH: `${dirname(process.execPath)}:/usr/bin:/bin`,
          HOME: root,
          TMPDIR: root,
          [FLAG]: "timeout-probe",
        },
        encoding: "utf8",
        // A child that hangs fails this case inside its bound, never blocking the file.
        timeout: 100_000,
      },
    );
    expect([
      ran.status,
      `${ran.stdout}${ran.stderr}`.includes("timed out in 1000ms"),
      readFileSync(join(root, "STOP-PAID"), "utf8"),
    ]).toEqual([1, true, "scratch\n"]);
  }, 120_000);

  it("ends a live LV-02 job through the timer's stop(), T103a's duration stop, every child exited", async () => {
    const w = await lv02World("t103h-timer", contracts.fakeCredential("anthropic-api-key", 153));
    const h = runLv02Job({ ...(LV02_JOBS[0] as Lv02Job), runs: 1 }, w.deps);
    const timer = timed(0);
    timer.bind(h);
    const r = await h.result;
    timer.clear();
    await h.close();
    // The job's record ends at once (its in-flight call refused by the closed gate holds it).
    expect([
      r.record?.outcome !== undefined,
      r.stopped()?.code,
      r.stopped()?.path,
      r.children.every((c) => c.child.exitCode !== null || c.child.signalCode !== null),
    ]).toEqual([true, "budget_exhausted", ["limits", "duration"], true]);
  }, 180_000);

  it("refuses a kill-point job past LV-02's 20 and a c02c past CELL-02c's 3 without rerun, before its admission", () => {
    const ev = (cell: string, runs: number, rerun = false): LegEvent =>
      ({ kind: "admitted", leg: "LV-02", cell, gate: G0, runs, rerun }) as LegEvent;
    const mid = LV02_JOBS[0] as Lv02Job;
    const c02c = LV02_JOBS[4] as Lv02Job;
    const fresh = fixtureAdmission(tempRoot("t103h-line")).journal.events;
    const lv02 = [...fresh, ...[1, 2, 3, 4].map(() => ev("LV-02", 5))];
    const cell = [...fresh, ev("CELL-02c", 3)];
    const [past, full] = [lineCheck(mid, lv02), lineCheck(c02c, cell)];
    expect([
      lineCheck(mid, lv02.slice(0, -1)),
      [past?.code, past?.path],
      lineCheck(c02c, lv02),
      [full?.code, full?.path],
      lineCheck({ ...mid, rerun: true }, lv02),
      lineCheck({ ...c02c, rerun: true }, cell),
      lineCheck(mid, [...lv02.slice(0, -1), ev("LV-02", 5, true)]),
    ]).toEqual([
      null,
      ["budget_insufficient", ["line", "LV-02"]],
      null,
      ["budget_insufficient", ["line", "CELL-02c"]],
      null,
      null,
      null,
    ]);
  });

  it("runs a first attempt on a fresh root only, and a re-run beside each earlier attempt kept whole", () => {
    const root = join(tempRoot("t103h-roots"), "b3");
    mkdirSync(join(root, "own"), { recursive: true });
    writeFileSync(`${root}.json`, "first\n");
    expect(() => freshRoot(root, false)).toThrow(/fresh root/u);
    expect(freshRoot(root, true)).toBe(root);
    mkdirSync(root);
    writeFileSync(`${root}.json`, "second\n");
    freshRoot(root, true);
    expect([
      existsSync(root),
      readFileSync(`${root}.attempt-1.json`, "utf8"),
      existsSync(join(`${root}.attempt-1`, "own")),
      readFileSync(`${root}.attempt-2.json`, "utf8"),
      freshRoot(join(dirname(root), "mid"), false),
    ]).toEqual([false, "first\n", true, "second\n", join(dirname(root), "mid")]);
  });

  it("admits a job dry over a scratch copy of the round's journal, the journal and STOP-PAID untouched", async () => {
    const [journal, stopPaid] = [sha(PATHS.journal), existsSync(PATHS.stopPaid)];
    // The round's journal in its form at T103h's base (LV-01's six and LV-03's two ended), at every commit.
    const base = tempRoot("t103h-round");
    await fixtureJournal(base);
    const scratch = tempRoot("t103h-dry");
    const admission = {
      ...dryDeps(scratch, join(base, "journal.json")),
      present: (n: string) => n === KEY,
    };
    const before = admission.journal.events.length;
    const answer = dryAnswer(LV02_JOBS[4] as Lv02Job, admission);
    // Nothing after the admission: no event follows it once the loop has turned.
    await new Promise((resolve) => setTimeout(resolve, 500));
    const copy = JSON.parse(readFileSync(join(scratch, "journal.json"), "utf8")) as {
      events: unknown[];
    };
    expect("code" in answer ? answer.code : answer.admission.credentials).toEqual([
      { name: KEY, provided: "yes" },
    ]);
    expect([
      admission.journal.events.length - before,
      copy.events.length - before,
      admission.journal.events.at(-1)?.kind,
      existsSync(admission.stopPaid),
      sha(PATHS.journal),
      existsSync(PATHS.stopPaid),
    ]).toEqual([1, 1, "admitted", false, journal, stopPaid]);
  });

  it("gives the after-gate case a fetch that refuses every request, never the job's", async () => {
    const t = gateTransport();
    expect(t).not.toBe(globalThis.fetch);
    await expect(t("http://127.0.0.1:9/v1/messages", { method: "POST" })).rejects.toThrow(
      /replay/u,
    );
  });
});
