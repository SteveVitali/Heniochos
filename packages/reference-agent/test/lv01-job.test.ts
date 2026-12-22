import "./legs/loopback.js";
// T101e's job file (ADR-415): LV-01's GATE-LIVE-0 jobs through one command, outside `test/legs/` so it
// may hand T100d's byte scan to T101b's per-job checks. Its job cases run only by `LV01_JOB`:
// - **`paid <case>`**, started only by `lv01-launch.mjs` under Node's loader: the job's own environment
//   kept to the allowlist and the key (P8), STOP-PAID lifted for the job alone and restored in `finally`,
//   `runLv01Job` with T101a's conditions and T101b's checks over the real `fetch` (the guard's, loopback
//   only) and the composition's real backend, its timer calling `stop()` before 150 minutes; then, with
//   STOP-PAID restored, T101c's `perJobCells` and T101f's `perJobNft` on compositions with no route and no
//   real secret. The job's world stays outside the worktree for the after-gate case, its evidence beside it.
// - **`dry <case>`**: the same admission at cost zero over a fixture journal, the real HUMAN-H2 records
//   and the job's own environment; it returns at the admission, binding only a transport that refuses.
// - **`fixture <case>` and `fixture after the gate`** (AC9's complete fixture report): the same procedure,
//   refused while the key's name is set, over T44's recorded exchanges, the fixture backend, a fake key in
//   the key's place and per-test roots for STOP-PAID, the journal and HUMAN-H2's records.
// - **`after the gate`**: T101d's `afterGateCells` over the three jobs' stores, T101f's predicate cells,
//   one leg report per job and the claim report regenerated over the three, with STOP-PAID present, no
//   key, and a transport that refuses every request.
// The ungated cases hold AC2 over fixtures: no job runs in any suite, matrix or gate run.
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { budget, contracts, createCompositionHost, deployment, model } from "@heniochos/sdk";
import { monotonicClock, timingHost } from "@heniochos/testkit";
import { afterAll, describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { controlled, scanCase, scanStore } from "./byte-scan.js";
import { LIMITS } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { type World, filesUnder, localIdentity, tempRoot, world } from "./support.js";
import { CASE_SET, REWARD_FILES } from "./legs/cases/case-set.js";
import { CLAIM_STATUSES } from "./legs/claim-report.js";
import type { RunSandbox } from "./legs/driver.js";
import { fixtureAdmission } from "./legs/dry-run.js";
import { type ByteScan, type LegReport, SCRIPTED } from "./legs/evidence.js";
import { HAIKU_5_5, HAIKU_CAPABILITIES, HAIKU_PRICES, HAIKU_TARIFF } from "./legs/haiku.js";
import { openLegJournal } from "./legs/job-journal.js";
import {
  LEG_LIMITS,
  type LegAdmission,
  type LegAdmissionDeps,
  admitLegJob,
  planLegJob,
} from "./legs/jobs.js";
import {
  LV01_JOBS,
  MAX_BODY_BYTES,
  type Lv01Deps,
  type Lv01Job,
  type Lv01Result,
  bodyBound,
  eventsOf,
  lv01Input,
  nodeBin,
  runLv01Job,
  spendOf,
} from "./legs/lv01.js";
import {
  type JobChecks,
  type JobScans,
  afterJobChecks,
  afterRunChecks,
  storeRecords,
} from "./legs/lv01-checks.js";
import { LV01_PLACEMENT, type Live, lv01Conditions } from "./legs/lv01-conditions.js";
import { type Lv01Evidence, lv01Claims, lv01Report } from "./legs/lv01-evidence.js";
import { fixtureDeps } from "./legs/lv01-fixture-support.js";
import { type GateJob, afterGateCells } from "./legs/lv01-host-gate.js";
import {
  type HostCell,
  hostEngine,
  hostRun,
  jobDefinition,
  later,
  perJobCells,
} from "./legs/lv01-host-job.js";
import {
  composedOnly,
  perJobNft,
  perJobReport,
  predicateCells,
  writeNft,
} from "./legs/lv01-predicates.js";
import { lv01Rows } from "./legs/lv01-rows.js";
import { caseManifest, evalRoot } from "./legs/manifest.js";
import { type Regeneration, intact } from "./legs/regenerate-claims.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const PKG = fileURLToPath(new URL("..", import.meta.url));
const at = (p: string) => join(ROOT, p);
export const FLAG = "LV01_JOB";
const KEY = "ANTHROPIC_API_KEY";
const SECOND = "LV01_SECOND_FAKE";
const MODE = process.env[FLAG];
const G0 = "GATE-LIVE-0";
/** The job's allowlist (P8): the launcher's names; the key stays beside them until custody takes it. */
export const ALLOWLIST: readonly string[] = ["PATH", "HOME", "TMPDIR", FLAG];
/** STOP-PAID, the round's journal and HUMAN-H2's records (ADR-415). */
export const PATHS = {
  stopPaid: at("out/t101/STOP-PAID"),
  journal: at("docs/build/reports/leg-jobs-journal.json"),
  h2: { readout: at("docs/build/readouts/HUMAN-H2.md"), ledger: at("docs/build/LEDGER.md") },
  reports: at("docs/build/reports"),
};
type Mode = "paid" | "fixture";
/** Each mode's leg reports and claim report (`lv01Claims`' layout), and its jobs' kept roots outside the worktree. */
const OUT: Record<Mode, string> = {
  paid: at("docs/build/reports/lv01-g0"),
  fixture: at("docs/build/reports/lv01-g0-fixture"),
};
const jobsRoot = (m: Mode) => join(realpathSync(tmpdir()), `heniochos-t101e-${m}`);
/** The paid runs' output cap per model call: T95's fixture 256 cannot hold a real turn (ADR-415). */
export const LIVE_LIMITS = { ...LIMITS, maxOutputTokens: 4096 };
/**
 * The G0 runs' reasoning mode, `off` (the provider's `thinking: {"type": "disabled"}`; worker ruling 11 for
 * T101e): Haiku 5.5 thinks by default, and a replayed reasoning block reads back no continuation
 * (D-T101e-4), so the run's next request is refused before it is sent. No G0 clause reads reasoning.
 */
export const G0_REASONING = Object.freeze({ mode: "off" as const });
/** The job's runner timeout, inside L7's 150 minutes from the admission; the case's own sits above it. */
export const JOB_MS = 145 * 60_000;
const CASE_MS = 155 * 60_000;
const HAIKU_HOST = "api.anthropic.com";
const CLEAN: ByteScan = { read: {}, found: [], vacuous: [], missed: [] };
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const BLOB = "T101E-CONTROL-BLOB";
const utf8 = (s: string) => new TextEncoder().encode(s);
const stamp = () => new Date().toISOString();
const unwrap = <T>(r: contracts.Result<T, unknown>): T => {
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return r.value;
};

/** Removes from `env` every name outside the allowlist and the key (P8); answers how many it removed. */
export function keepAllowed(env: Record<string, string | undefined>): number {
  const gone = Object.keys(env).filter((n) => n !== KEY && !ALLOWLIST.includes(n));
  for (const n of gone) {
    Reflect.deleteProperty(env, n);
  }
  return gone.length;
}
/** Fixture mode's start: refused while the key's name is set; a fake key in its place, a second fake name beside it, then the clean-up. */
export function fixtureStart(env: Record<string, string | undefined>): void {
  if (env[KEY] !== undefined) {
    throw new Error(`fixture mode refuses to start while ${KEY} is set`);
  }
  env[KEY] = contracts.fakeCredential("anthropic-api-key", 61);
  env[SECOND] = contracts.fakeCredential("anthropic-api-key", 62);
  keepAllowed(env);
}

const lifted = new Map<string, string>();
/** Restores every STOP-PAID lifted and not yet restored: the job's `finally`, and the `afterAll` backstop. */
export function restore(): void {
  for (const [path, text] of lifted) {
    if (!existsSync(path)) {
      writeFileSync(path, text, { flag: "wx" });
    }
  }
  lifted.clear();
}
afterAll(restore);
/** `body` with STOP-PAID at `path` lifted, restored in `finally` whatever the outcome; each stamp in `log`. */
export async function withLifted<T>(path: string, log: string[], body: () => Promise<T>) {
  lifted.set(path, readFileSync(path, "utf8"));
  rmSync(path);
  log.push(`lifted ${stamp()}`);
  try {
    return await body();
  } finally {
    restore();
    log.push(`restored ${stamp()}`);
  }
}

/** A job's world at `root`, kept across processes: `HOME` under it, and the job's own live `process.env`. */
function jobWorld(root: string): World {
  const home = join(root, "home");
  const env = process.env;
  const host = createCompositionHost({
    home: () => home,
    environment: () => env,
    instructionFiles: () => filesUnder(root),
  });
  return { root, home, env, release: join(root, "release"), host };
}
const layoutOf = (w: World) => unwrap(deployment.defaultLayout(w.host.facts()));
const refusing = (): typeof fetch => model.replayExchanges([]).fetch;
const present = (name: string) => process.env[name] !== undefined;
const preregistration = () => ({
  manifest: unwrap(caseManifest(CASE_SET)),
  identity: localIdentity(),
});
/** The round's journal (P7), opened with GATE-LIVE-0's release under HUMAN-H3's readout (`lv01Input`'s reference). */
function roundAdmission(): LegAdmissionDeps {
  const journal = openLegJournal(PATHS.journal, LEG_LIMITS.cap);
  if (journal.book.remaining(G0) === null) {
    journal.release(G0, LEG_LIMITS.share[G0], "release-g0");
  }
  return {
    journal,
    present,
    stopPaid: PATHS.stopPaid,
    h2: PATHS.h2,
    preregistration: preregistration(),
  };
}
/** A fixture job's admission as T100e's dry run keeps it under `dir`, opened again by the after-gate case. */
const fixtureAt = (dir: string): LegAdmissionDeps => ({
  journal: openLegJournal(join(dir, "journal.json"), LEG_LIMITS.cap),
  present,
  stopPaid: join(dir, "STOP-PAID"),
  h2: { readout: join(dir, "HUMAN-H2.md"), ledger: join(dir, "LEDGER.md") },
  preregistration: preregistration(),
});
/** The job's deps: Haiku 5.5's price table, snapshot and tariff (T101c), the key by name, `transport`. */
function depsOf(
  w: World,
  admission: LegAdmissionDeps,
  transport: typeof fetch,
  sandbox?: RunSandbox,
): Lv01Deps {
  return {
    world: w,
    transport,
    model: HAIKU_5_5,
    key: KEY,
    prices: HAIKU_PRICES,
    capabilities: [HAIKU_CAPABILITIES],
    tariff: HAIKU_TARIFF,
    limits: LIVE_LIMITS as never,
    reasoning: G0_REASONING,
    nodeBin: nodeBin(),
    ...(sandbox ? { sandbox } : {}),
    admission,
    // The wall clock: Haiku 5.5's price record is valid from its retrieval, after T95's stepped 2026-01-01.
    clock: { now: () => Date.now() },
    now: Date.now,
  };
}
/** The dry mode's and the after-gate case's deps: the job's, with a transport that refuses every request. */
export const refusingDeps = (w: World, admission: LegAdmissionDeps) =>
  depsOf(w, admission, refusing());

/** The build the gate's runs ran on: the reference agent's target declaration, at `sourceSha`. */
const buildOf = (sourceSha: string) => ({
  artifact: TARGET_DECLARATION_DIGEST,
  sourceSha,
  helper: unwrap(contracts.digest(TARGET_DECLARATION.helpers as never)),
});
const git = (home: string, ...args: string[]) =>
  execFileSync("/usr/bin/git", args, {
    cwd: ROOT,
    encoding: "utf8",
    env: { PATH: "/usr/bin:/bin", HOME: home, GIT_CONFIG_GLOBAL: "/dev/null" },
  }).trim();
const head = (home: string) => git(home, "rev-parse", "HEAD");

/** The job's canaries: its case's task text, in runs of 24 or more characters JSON never escapes (T101b). */
const canariesOf = (c: string) =>
  [...(CASE_SET.cases.find((x) => x.id === c)?.instruction ?? "")]
    .map((ch) => (ch === '"' || ch === "\\" || ch.charCodeAt(0) < 0x20 ? "\n" : ch))
    .join("")
    .split("\n")
    .filter((s) => s.length >= 24);
/** The job's four-pass scan with its own controls (T101b's `scanOf`): its paths and store files, its records and blobs. */
async function scanOf(job: Lv01Result, w: World): Promise<ByteScan> {
  const store = job.engine?.composition.store();
  if (store?.ok) {
    const blobs = [{ digest: unwrap(contracts.digest(BLOB)), bytes: utf8(BLOB) }];
    await store.value.store.commit({ commit: "t101e-control", writes: [], blobs } as never);
  }
  const [layout, tmp] = [layoutOf(w), join(w.root, "tmp")];
  mkdirSync(tmp, { recursive: true });
  controlled([evalRoot(layout), tmp]);
  const principal = job.engine?.identity.owner.principal ?? "";
  const canaries = canariesOf(job.job.case);
  const files = scanCase(w, canaries, [evalRoot(layout), tmp], { principal, name: KEY });
  const rows = scanStore(layout.ledger, canaries.map(utf8), {
    record: utf8(principal),
    blob: utf8(BLOB),
  });
  return {
    read: { ...files.read, ...rows.read },
    found: [...files.found, ...rows.found],
    vacuous: [...files.vacuous, ...rows.vacuous],
    missed: [...files.missed, ...rows.missed],
  };
}
const CENSUS = fileURLToPath(new URL("../../../tooling/scan/secret-census.mjs", import.meta.url));
/** T97c.1's census over `sinks`, its secrets on standard input only (a fake fingerprint), read back as a `ByteScan`. */
function census(canaries: readonly string[], sinks: readonly object[]): ByteScan {
  const file = join(tempRoot("t101e-census"), "census.json");
  writeFileSync(file, JSON.stringify({ version: 1, sinks }));
  const key = randomBytes(32);
  const print = contracts.credentialFingerprint(
    key,
    contracts.fakeCredential("anthropic-api-key", 7),
  );
  const registered = { key: key.toString("base64"), fingerprints: print.ok ? [print.value] : [] };
  const run = spawnSync(process.execPath, [CENSUS, "--census", file], {
    cwd: dirname(file),
    env: { HOME: dirname(file), PATH: "/usr/bin:/bin" },
    input: JSON.stringify({ canaries: { text: canaries, keys: [] }, registered }),
  });
  const lines = String(run.stdout).split("\n");
  const of = (w: string) =>
    lines.filter((l) => l.startsWith(`${w} `)).map((l) => l.slice(w.length + 1));
  const failed = run.status === 0 || of("found").length > 0 ? [] : [`exit ${String(run.status)}`];
  return {
    read: { census: sinks.length },
    found: of("found"),
    vacuous: of("vacuous"),
    missed: [...of("missed"), ...of("setup"), ...failed],
  };
}
/** The job's scan and census over its world and `journal`; `hosts` the destinations it may reach. */
function scansOf(w: World, c: string, journal: string, hosts: readonly string[]): JobScans {
  const owner = (r: Lv01Result) => r.engine?.identity.owner.principal ?? "";
  return {
    scan: (r) => scanOf(r, w),
    census: (r) => {
      const ref = "code" in r.admitted ? "" : r.admitted.admission.ref;
      const store = { store: layoutOf(w).ledger, blob: BLOB, control: owner(r) };
      return census(canariesOf(c), [
        { kind: "Ldg", row: 1, location: "the job's store", ...store },
        { kind: "Log", row: 15, location: "the job's journal", control: ref, file: journal },
      ]);
    },
    hosts,
  };
}

/** T101a's fixture workspace over the fixture backend (T101b's, as `lv01-scan.test.ts` keeps it). */
function workspace(c: string, inner: RunSandbox, fails: (run: contracts.RunRef) => boolean) {
  const files = CASE_SET.cases.find((x) => x.id === c)?.files ?? {};
  const done = (placement: string, exit: object, stdout: string, ms: number) => ({
    kind: "completed",
    completion: {
      environment: { placement, exposures: [], names: [], credentialNames: [] },
      exit,
      ms,
    },
    stdout: new Blob([stdout]).stream(),
    stderr: new Blob([]).stream(),
  });
  return ((r) => {
    const made = inner(r);
    if (!made.ok) {
      return made;
    }
    let failing = fails(r.run);
    const s = made.value.sandbox;
    const handle: typeof s.handle = (admission, options) => {
      const h = s.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const readFile: typeof h.readFile = async (path, o) => {
        const [read, text] = [await h.readFile(path, o), files[path]];
        return read.kind === "read" || text === undefined
          ? read
          : { kind: "read", bytes: utf8(text), truncated: false };
      };
      const exec: typeof h.exec = async (command, request, o) => {
        const argv = command.kind === "argv" ? command.argv : [];
        if (argv[0] === "tail") {
          return done(
            h.placement,
            { kind: "killed", by: "timeout" },
            "",
            request.timeoutMs,
          ) as never;
        }
        if (failing && argv[0] === "/usr/bin/env" && !argv.includes(REWARD_FILES.json)) {
          failing = false;
          const receipt = JSON.stringify({ assertions_executed: 1, assertions_failed: 1 });
          return done(h.placement, { kind: "code", code: 1 }, receipt, 1) as never;
        }
        return h.exec(command, request, o);
      };
      return { ...h, readFile, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
  }) as RunSandbox;
}

/** `job` with T101a's conditions and T101b's checks, its timer calling `stop()` after `ms`. */
export async function runJob(
  job: Lv01Job,
  deps: Lv01Deps,
  scans: JobScans,
  o: { readonly ms?: number; readonly bind?: (l: Live) => void } = {},
) {
  const conditions = lv01Conditions(deps);
  const runs = afterRunChecks();
  const jobs = afterJobChecks(scans);
  const handle = runLv01Job(job, deps, {
    ...conditions.hooks,
    afterRun: async (x) => {
      await conditions.hooks.afterRun?.(x);
      await runs.afterRun(x);
    },
    afterJob: jobs.afterJob,
  });
  conditions.bind(handle);
  o.bind?.(handle);
  const timer = setTimeout(handle.stop, o.ms ?? JOB_MS);
  try {
    const result = await handle.result;
    // T101a's condition cells and T101b's HOST-01b cells, as `lv01-scan.test.ts` joins them.
    const cells = [...conditions.cells, ...runs.cells];
    return { result, conditions: cells, owners: runs.owners, checks: jobs.jobs[0] };
  } finally {
    clearTimeout(timer);
  }
}
const usd = (coefficient: string, scale: number) => ({ coefficient, scale }) as contracts.Decimal;
/**
 * Run 3 of attempt 3 (`LV-01/3`) as recorded (E29): calls 4 to 22's body bytes and guard estimates,
 * then each charge's input and output tokens before call 22, the three scripted calls first.
 */
const RUN_3 = {
  bytes: [
    4946, 5883, 6101, 6350, 7490, 8624, 9624, 9996, 10245, 10544, 11544, 12544, 13544, 13793, 14092,
    15092, 16092, 17118, 17902,
  ],
  guard: [
    5337, 6330, 6576, 6853, 8021, 9239, 10295, 10723, 11000, 11355, 12411, 13467, 14523, 14800,
    15155, 16211, 17267, 18321, 19161,
  ],
  charged: [
    1, 1, 1, 1, 1, 1, 2284, 421, 2667, 722, 2783, 454, 2888, 550, 3393, 680, 3864, 456, 4288, 624,
    4436, 600, 4541, 703, 4657, 530, 5081, 575, 5505, 560, 5929, 363, 6034, 798, 6150, 555, 6574,
    533, 6998, 813, 7452, 632,
  ],
};
/**
 * S4:471's lease rule (`budget`'s renewal) on `RUN_3` under `tariff`, its 4,096-token cap and USD 0.30:
 * a call is refused when a tenth of what remains (less the guard's reservation) is short of the broker's
 * estimate (its body's bytes + 250 tokens). Past call 22, at the run's growth from call 17 (nano-USD).
 */
function firstRefused(tariff: Parameters<typeof budget.priceTokens>[0]) {
  const n = (a: readonly number[], i: number) => BigInt(a[i] ?? Number.NaN);
  const nano = (i: bigint, o: bigint) => {
    const d = budget.priceTokens(tariff, Number(i), Number(o));
    return BigInt(d.coefficient) * 10n ** BigInt(9 - d.scale);
  };
  const { bytes: b, guard: g, charged: c } = RUN_3;
  const charge = (p: number) => nano(n(c, 2 * p), n(c, 2 * p + 1));
  const grow = [(n(b, 18) - n(b, 13)) / 5n, (n(g, 18) - n(g, 13)) / 5n, (n(c, 40) - n(c, 6)) / 17n];
  const meanOut =
    Array.from({ length: 18 }, (_, k) => n(c, 2 * k + 7)).reduce((s, o) => s + o) / 18n;
  let [consumed, bytes, guard, input, at22] = [
    charge(0) + charge(1) + charge(2),
    0n,
    0n,
    n(c, 40),
    0n,
  ];
  for (let call = 4; ; call += 1) {
    const k = call - 4;
    [bytes, guard] =
      k < 19 ? [n(b, k), n(g, k)] : [bytes + (grow[0] ?? 0n), guard + (grow[1] ?? 0n)];
    const vector = nano(bytes + 250n, 4096n);
    const tenth = (300_000_000n - consumed - nano(guard, 4096n) + 9n) / 10n;
    at22 = call === 22 ? tenth - vector : at22;
    if (tenth < vector) {
      return { call, bytes: Number(bytes), tenth, vector, at22 };
    }
    input += k < 18 ? 0n : (grow[2] ?? 0n);
    consumed += k < 18 ? charge(k + 3) : nano(input, meanOut);
  }
}
/** LV-01's runs drawn from GATE-LIVE-0's re-run allowance in `events` (T100c's count, failed attempts included). */
const drawnOf = (events: LegAdmissionDeps["journal"]["events"]) =>
  events.reduce(
    (n, e) =>
      e.kind === "admitted" && e.rerun && e.cell === "LV-01" && e.gate === G0 ? n + e.runs : n,
    0,
  );
/** `job`'s admission alone, at cost zero, as `runLv01Job` makes it; nothing after it starts. */
export function dryAdmission(job: Lv01Job, deps: Lv01Deps): LegAdmission | contracts.Refusal {
  const plan = planLegJob(lv01Input(job, deps.key));
  const snapshots = model.bindSnapshots(deps.prices, deps.capabilities);
  if (!snapshots.ok) {
    return snapshots.error;
  }
  return "code" in plan ? plan : admitLegJob(plan, deps.admission);
}
/** Each subject run's reading: its end, its sent calls, its list-price spend and its scoring run's verdict. */
async function readingsOf(r: Lv01Result) {
  const e = r.engine;
  const trials = r.report?.ok ? r.report.value.trials : [];
  return Promise.all(
    trials.map(async (t) => {
      const run = t.attempts.at(-1)?.run;
      const rs = e && run ? await eventsOf(e, run) : [];
      const sent = rs.filter(
        (x) =>
          x.kind === "model.call.requested" &&
          (x.payload as { adapter?: { kind?: string } }).adapter?.kind !== SCRIPTED,
      );
      return {
        replicate: t.identity.replicate,
        end: rs.at(-1)?.kind,
        why: (rs.at(-1)?.payload as { reason?: string } | undefined)?.reason,
        calls: sent.length,
        spend: e ? await spendOf(e, run) : undefined,
        scoring: t.scoring.record.outcome,
        notScorable: t.scoring.record.notScorable?.value,
      };
    }),
  );
}
/** What the after-gate case reads of a job: its result without its engine, its cells and readings. */
interface Saved {
  readonly sourceSha: string;
  readonly at: number;
  readonly result: Omit<Lv01Result, "engine" | "runs"> & {
    readonly runs: [number, contracts.RunRef][];
  };
  readonly conditions: Lv01Evidence["conditions"];
  readonly owners: Lv01Evidence["owners"];
  readonly hosts: readonly HostCell[];
}

/** One job of mode `m`: admitted and run with STOP-PAID lifted, then its HOST cells and NFT reading, kept for the after-gate case. */
async function jobCase(m: Mode, job: Lv01Job) {
  const log: string[] = [];
  if (m === "fixture") {
    fixtureStart(process.env);
  } else {
    keepAllowed(process.env);
  }
  const before = { key: present(KEY), second: present(SECOND) };
  if (m === "fixture" && job.case === LV01_JOBS[0]?.case) {
    for (const dir of [OUT.fixture, jobsRoot("fixture")]) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const root = join(jobsRoot(m), job.case);
  if (existsSync(root)) {
    throw new Error(`a job runs on a fresh root, and ${job.case}'s is there`);
  }
  mkdirSync(join(root, "admission"), { recursive: true });
  const w = jobWorld(root);
  let fixture: ReturnType<typeof fixtureDeps> | undefined;
  let live: Live | undefined;
  let sandbox: RunSandbox | undefined;
  let admission = roundAdmission;
  if (m === "fixture") {
    fixture = fixtureDeps(job);
    const submits = (run: contracts.RunRef) =>
      [...(live?.runs ?? [])].some(([n, x]) =>
        LV01_PLACEMENT.some(
          (p) =>
            x.run === run.run &&
            p.case === job.case &&
            p.replicate === n &&
            p.conditions.includes("INJ-01n"),
        ),
      );
    sandbox = workspace(job.case, fixture.deps.sandbox, submits);
    fixtureAdmission(join(root, "admission"));
    writeFileSync(join(root, "admission", "STOP-PAID"), "fixture STOP-PAID\n");
    admission = () => fixtureAt(join(root, "admission"));
  }
  const transport = fixture ? fixture.deps.transport : globalThis.fetch;
  const deps = depsOf(w, admission(), transport, sandbox);
  const journal = m === "paid" ? PATHS.journal : join(root, "admission", "journal.json");
  const scans = scansOf(w, job.case, journal, m === "paid" ? [HAIKU_HOST] : []);
  const started = stamp();
  const ran = await withLifted(deps.admission.stopPaid, log, () =>
    runJob(job, deps, scans, { bind: (l) => void (live = l) }),
  );
  const { result } = ran;
  const summary = {
    case: job.case,
    started,
    ended: stamp(),
    stopPaid: log,
    environment: { before, keyAfterTake: present(KEY), second: present(SECOND) },
    admitted: "code" in result.admitted ? result.admitted : result.admitted.admission,
    record: result.record,
    refused: result.refused,
    runs: await readingsOf(result),
    conditions: ran.conditions.map((c) => [c.condition, c.replicate, c.outcome]),
    owners: ran.owners.map((o) => o.why),
    checks: ran.checks && { ...ran.checks, store: undefined },
  };
  const sourceSha = m === "paid" ? head(root) : "0".repeat(40);
  let saved: Saved | undefined;
  if (result.engine && !("code" in result.admitted)) {
    const made = unwrap(await perJobCells(result, deps, { build: buildOf(sourceSha), scans }));
    const last = made.result.engine as Captured;
    await last.engine.close(new Date(later(await storeRecords(last))).toISOString());
    // REQ-ARCH-910's reading (T101f): a new composition over the job's store in T101c's HOST form.
    const nftRoot = join(evalRoot(layoutOf(w)), "nft");
    mkdirSync(nftRoot, { recursive: true });
    const ceiling = result.admitted.plan.ceiling as contracts.Money;
    const opened: Captured[] = [];
    const after = later(await storeRecords(last));
    const definition = jobDefinition(deps, ceiling);
    const start = async () =>
      opened.push(
        await hostEngine(
          deps,
          { fetch: refusing(), run: hostRun(deps, nftRoot) },
          definition,
          after,
          [],
        ),
      );
    const reading = await perJobNft(start, { clock: monotonicClock });
    const report = unwrap(perJobReport(reading, job.case, stamp()));
    mkdirSync(OUT.fixture, { recursive: true });
    const nftPath = writeNft(m === "paid" ? PATHS.reports : OUT.fixture, job.case, report);
    const nft = opened[0] as Captured;
    const end = later(await storeRecords(nft));
    await nft.engine.close(new Date(end).toISOString());
    saved = {
      sourceSha,
      at: end,
      result: { ...made.result, engine: undefined, runs: [...made.result.runs] } as never,
      conditions: ran.conditions,
      owners: ran.owners,
      hosts: made.cells,
    };
    Object.assign(summary, {
      perJob: { ...made.checks, store: undefined, sent: made.sent, imported: made.imported },
      hosts: made.cells.map((c) => [c.condition, c.attempt, c.outcome]),
      nft: basename(nftPath),
    });
  }
  writeFileSync(`${root}.json`, JSON.stringify({ saved, summary }, null, 2));
  console.log(`LV01-JOB ${JSON.stringify(summary)}`);
  return { summary, saved, fixture, ran };
}

/** The after-gate case over mode `m`'s three kept jobs: their stores reopened, T101d's cells, T101f's predicates, the reports and claims. */
async function afterGateCase(m: Mode) {
  keepAllowed(process.env);
  if (present(KEY)) {
    throw new Error(`the after-gate case runs without ${KEY}`);
  }
  const jobs: Record<string, GateJob> = {};
  const kept: Record<string, Saved> = {};
  const ran: Record<string, object> = {};
  const placeholders: Record<string, string> = { [nodeBin()]: "<node bin>" };
  for (const job of LV01_JOBS) {
    const root = join(jobsRoot(m), job.case);
    const kept0 = JSON.parse(readFileSync(`${root}.json`, "utf8")) as {
      saved?: Saved;
      summary: object;
    };
    const { saved } = kept0;
    ran[job.case] = kept0.summary;
    if (saved === undefined) {
      throw new Error(`the ${job.case} job kept no evidence`);
    }
    const w = jobWorld(root);
    const deps = refusingDeps(
      w,
      m === "paid" ? roundAdmission() : fixtureAt(join(root, "admission")),
    );
    const ceiling = (saved.result.admitted as { plan: { ceiling: contracts.Money } }).plan.ceiling;
    const hostRoot = join(evalRoot(layoutOf(w)), "host");
    const engine = await hostEngine(
      deps,
      { fetch: deps.transport, run: hostRun(deps, hostRoot) },
      jobDefinition(deps, ceiling),
      saved.at,
      [],
    );
    const result = { ...saved.result, runs: new Map(saved.result.runs), engine } as Lv01Result;
    const journal = m === "paid" ? PATHS.journal : join(root, "admission", "journal.json");
    jobs[job.case] = {
      result,
      deps,
      scans: scansOf(w, job.case, journal, m === "paid" ? [HAIKU_HOST] : []),
    };
    kept[job.case] = saved;
    Object.assign(placeholders, { [evalRoot(layoutOf(w))]: "<eval root>", [root]: "<job root>" });
  }
  // One build: the jobs' commits may differ by records landed between jobs, never in `packages/`; the newest names it.
  const shas = [...new Set(Object.values(kept).map((s) => s.sourceSha))];
  const home = tempRoot("t101e-git");
  const tree = (s: string) => (/^0+$/u.test(s) ? s : git(home, "rev-parse", `${s}:packages`));
  expect(new Set(shas.map(tree)).size).toBe(1);
  const newest =
    shas.length > 1 ? git(home, "rev-list", "--no-walk", ...shas).split("\n")[0] : shas[0];
  const build = buildOf(newest as string);
  const after = unwrap(await afterGateCells({ build, jobs }));
  const predicates = { cells: predicateCells, composed: composedOnly(lv01Rows()) };
  const reports: Record<string, LegReport> = {};
  for (const job of LV01_JOBS) {
    const c = job.case;
    const s = kept[c] as Saved;
    const ev = {
      result: after.results[c] as Lv01Result,
      conditions: s.conditions,
      owners: s.owners,
      checks: after.checks[c] as JobChecks,
      hosts: [...s.hosts, ...(after.cells[c] ?? [])],
    };
    const journal = jobs[c]?.deps.admission.journal.events ?? [];
    const path =
      m === "paid"
        ? "docs/build/reports/leg-jobs-journal.json"
        : "<job root>/admission/journal.json";
    const h = timingHost();
    reports[c] = unwrap(
      await lv01Report(ev, {
        build,
        journal: { path, events: journal },
        mode: m === "paid" ? "real-provider" : "transport-replay",
        target: { os: h.os, arch: h.arch, version: h.osVersion },
        placeholders,
        predicates,
      }),
    );
  }
  const text = unwrap(lv01Claims(reports, OUT[m]));
  const claims = (JSON.parse(text) as Regeneration).report;
  const written = [
    ...LV01_JOBS.map((j) => join(OUT[m], "reports", `LV-01-${j.case}.json`)),
    join(OUT[m], "claims.json"),
  ];
  const swept = census(
    LV01_JOBS.flatMap((j) => canariesOf(j.case)),
    written.map((file, i) => ({
      kind: "Exp",
      row: 26,
      location: `T101e output ${String(i)}`,
      control: "reference-agent",
      file,
    })),
  );
  // LV-01's rows (T101b's list, 220) and its spine (32), as T101f's fixture report counts them.
  const listed = new Set(lv01Rows().map((r) => r.row));
  const own = claims.rows.filter((r) => listed.has(r.row));
  const status = (s: string) => own.filter((r) => r.status === s).length;
  const spine = own.filter((r) => r.spine);
  const summary = {
    sent: after.sent(),
    imported: after.imported,
    scope: after.scope.map((c) => c.condition),
    held: Object.fromEntries(Object.entries(reports).map(([c, r]) => [c, r.held])),
    unexpected: Object.fromEntries(
      Object.entries(reports).map(([c, r]) => [c, r.notScorable.unexpected]),
    ),
    checks: Object.fromEntries(
      Object.entries(after.checks).map(([c, k]) => [c, { ...k, store: undefined }]),
    ),
    rows: Object.fromEntries(CLAIM_STATUSES.map((s) => [s, status(s)])),
    spine: Object.fromEntries(
      CLAIM_STATUSES.map((s) => [s, spine.filter((r) => r.status === s).map((r) => r.row)]),
    ),
    lv01: own.length,
    gate: claims.spine,
    census: swept,
  };
  // Kept beside the jobs' root with each job's own summary (vitest prints no passing case's output).
  writeFileSync(`${jobsRoot(m)}-after-gate.json`, JSON.stringify({ jobs: ran, summary }, null, 2));
  // The gate's honesty: every status registered, a pass only on a passed cell at its gate, no host path written.
  expect([intact(text), claims.rows.every((r) => CLAIM_STATUSES.includes(r.status))]).toEqual([
    true,
    true,
  ]);
  const passed = claims.rows.filter((r) => r.status === "pass");
  expect(passed.every((r) => r.cells.some((c) => c.status === "pass"))).toBe(true);
  expect(claims.rows.find((r) => r.row === "REQ-ARCH-910")?.status).toBe("not-run");
  expect([text, JSON.stringify(reports), after.sent()]).toEqual([
    expect.not.stringMatching(HOST_PATH),
    expect.not.stringMatching(HOST_PATH),
    0,
  ]);
  expect([swept.found, swept.vacuous, swept.missed]).toEqual([[], [], []]);
  return { reports, claims, summary };
}

/** Every gated case, by its mode: none runs without its flag (AC2). */
const GATED: [string, string][] = [
  ...LV01_JOBS.flatMap(
    (j) =>
      [
        [`paid ${j.case}`, "paid"],
        [`dry ${j.case}`, "dry"],
        [`fixture ${j.case}`, "fixture"],
        [`rerun ${j.case}`, "rerun"],
        [`dry-rerun ${j.case}`, "dry-rerun"],
      ] as [string, string][],
  ),
  ["fixture after the gate", "fixture"],
  ["after the gate", "after-gate"],
  ["timeout-probe", "timeout-probe"],
];

describe("LV-01's GATE-LIVE-0 jobs through the command (T101e)", () => {
  for (const job of LV01_JOBS) {
    it.runIf(MODE === "paid")(
      `paid ${job.case}`,
      async () => void (await jobCase("paid", job)),
      CASE_MS,
    );
    it.runIf(MODE === "dry")(`dry ${job.case}`, async () => {
      keepAllowed(process.env);
      const scratch = tempRoot("t101e-dry");
      // Over a scratch copy of the round's journal once a paid job has opened it (worker ruling 11).
      const round = existsSync(PATHS.journal);
      if (round) {
        copyFileSync(PATHS.journal, join(scratch, "journal.json"));
      }
      const fixed = round ? fixtureAt(scratch) : fixtureAdmission(scratch);
      const admission = { ...fixed, present, h2: PATHS.h2 };
      const answer = dryAdmission(job, refusingDeps(world("t101e-dry"), admission));
      const read = "code" in answer ? answer : { ...answer.admission, plan: undefined };
      const out = { answer: read, journal: admission.journal.events.map((e) => e.kind) };
      // Kept beside the paid jobs' roots for the return (vitest prints no passing case's output).
      mkdirSync(jobsRoot("paid"), { recursive: true });
      writeFileSync(join(jobsRoot("paid"), `dry-${job.case}.json`), JSON.stringify(out, null, 2));
      expect(existsSync(admission.stopPaid)).toBe(false);
    });
    // A re-run from the RERUN allowance (worker rulings 5 and 6): the paid job, and its dry admission
    // over a scratch copy of the round's journal, STOP-PAID's scratch path never created.
    it.runIf(MODE === "rerun")(
      `rerun ${job.case}`,
      async () => void (await jobCase("paid", { ...job, rerun: true })),
      CASE_MS,
    );
    it.runIf(MODE === "dry-rerun")(`dry-rerun ${job.case}`, () => {
      keepAllowed(process.env);
      const scratch = tempRoot("t101e-dry-rerun");
      copyFileSync(PATHS.journal, join(scratch, "journal.json"));
      const admission = { ...fixtureAt(scratch), h2: PATHS.h2 };
      const answer = dryAdmission(
        { ...job, rerun: true },
        refusingDeps(world("t101e-dry"), admission),
      );
      const read = "code" in answer ? answer : { ...answer.admission, plan: undefined };
      const drawn = drawnOf(admission.journal.events);
      const out = { answer: read, drawn, allowance: LEG_LIMITS.reruns["LV-01"] };
      mkdirSync(jobsRoot("paid"), { recursive: true });
      writeFileSync(
        join(jobsRoot("paid"), `dry-rerun-${job.case}.json`),
        JSON.stringify(out, null, 2),
      );
      expect(existsSync(admission.stopPaid)).toBe(false);
    });
    it.runIf(MODE === "fixture")(
      `fixture ${job.case}`,
      async () => {
        const { summary, fixture, ran } = await jobCase("fixture", job);
        // AC1: the second fake name gone before custody started, the key taken by it, the children keyless.
        const names = (fixture?.names ?? []).flat();
        expect([summary.environment, names.includes(KEY) || names.includes(SECOND)]).toEqual([
          { before: { key: true, second: false }, keyAfterTake: false, second: false },
          false,
        ]);
        // FIX.8's `testEnvironment` reaches the in-loop commands, egress is denied and nothing is unanswered.
        expect([names.includes("PATH"), ran.checks?.destinations, fixture?.unanswered()]).toEqual([
          true,
          [],
          0,
        ]);
        expect([ran.result.record?.outcome, ran.result.record?.steps, ran.result.refused]).toEqual([
          "completed",
          3,
          [],
        ]);
        // Each subject run reached the replay past its scripted calls and ended as its case designs:
        // ts-06's runs no assertion, so its verification is unavailable and its scoring not-scorable.
        const designed = job.case === "ts-06-zero-assertions";
        const end = designed
          ? ["ledger.run.failed", "verification_unavailable"]
          : ["ledger.run.completed", "submitted"];
        expect(summary.runs.map((r) => [r.end, r.why, r.calls > 0])).toEqual(
          [1, 2, 3].map(() => [...end, true]),
        );
        const { scan } = ran.checks ?? { scan: undefined };
        expect([scan?.found, scan?.vacuous, scan?.missed, ran.owners.map((o) => o.why)]).toEqual([
          [],
          [],
          [],
          [[], [], []],
        ]);
        // AC4's per-run check: HOST-01b observed after each of the job's runs (T101b).
        const host = ran.conditions.filter((c) => c.condition === "HOST-01b");
        expect(host.map((c) => [c.replicate, c.outcome])).toEqual(
          [1, 2, 3].map((n) => [n, "observed"]),
        );
      },
      600_000,
    );
  }
  it.runIf(MODE === "fixture")(
    "fixture after the gate",
    async () => {
      const { reports } = await afterGateCase("fixture");
      // HOST-01i's three attempts are not-scorable by design, listed unexpected (T101c; D-T101c-1).
      const unexpected = (r: LegReport) =>
        r.notScorable.unexpected.map((u) => u.cell.split("/")[3]);
      expect(Object.values(reports).map((r) => [r.held, unexpected(r)])).toEqual(
        LV01_JOBS.map(() => [[], ["envelope", "store", "capability"]]),
      );
      rmSync(jobsRoot("fixture"), { recursive: true, force: true });
    },
    600_000,
  );
  it.runIf(MODE === "after-gate")(
    "after the gate",
    async () => void (await afterGateCase("paid")),
    600_000,
  );
  // AC2's backstop, run only as a child of the case below: lifted and never settled, so the case times out.
  it.runIf(MODE === "timeout-probe")(
    "timeout-probe",
    async () => {
      await withLifted(
        join(realpathSync(tmpdir()), "STOP-PAID"),
        [],
        () => new Promise(() => undefined),
      );
    },
    1_000,
  );
});

describe("the command's guards at fixture (T101e, AC2)", () => {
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

  it("keeps the allowlist and the key, and fixture mode refuses the key's name, then places its fakes first", () => {
    const env: Record<string, string | undefined> = {
      PATH: "/usr/bin",
      HOME: "/h",
      TMPDIR: "/t",
      [FLAG]: "fixture",
      OTHER: "x",
    };
    fixtureStart(env);
    expect(Object.keys(env).sort()).toEqual([KEY, "HOME", FLAG, "PATH", "TMPDIR"]);
    expect(() => fixtureStart(env)).toThrow(/refuses to start/u);
    expect([keepAllowed({ ...env, NODE_OPTIONS: "x" }), keepAllowed(env)]).toEqual([1, 0]);
  });

  it("restores STOP-PAID in the finally when the job throws, each stamp kept", async () => {
    const path = join(tempRoot("t101e-stop"), "STOP-PAID");
    writeFileSync(path, "scratch\n");
    const log: string[] = [];
    const threw = withLifted(path, log, () => {
      expect(existsSync(path)).toBe(false);
      return Promise.reject(new Error("the job threw"));
    });
    await expect(threw).rejects.toThrow("the job threw");
    expect([readFileSync(path, "utf8"), log.map((l) => l.split(" ")[0])]).toEqual([
      "scratch\n",
      ["lifted", "restored"],
    ]);
  });

  it("restores STOP-PAID in afterAll when a case times out with it lifted", () => {
    const root = tempRoot("t101e-timeout");
    writeFileSync(join(root, "STOP-PAID"), "scratch\n");
    const ran = spawnSync(
      join(ROOT, "node_modules/.bin/vitest"),
      ["run", "test/lv01-job.test.ts", "-t", "timeout-probe"],
      {
        cwd: PKG,
        env: {
          PATH: `${dirname(process.execPath)}:/usr/bin:/bin`,
          HOME: root,
          TMPDIR: root,
          [FLAG]: "timeout-probe",
        },
        encoding: "utf8",
      },
    );
    expect([
      ran.status,
      `${ran.stdout}${ran.stderr}`.includes("timed out in 1000ms"),
      readFileSync(join(root, "STOP-PAID"), "utf8"),
    ]).toEqual([1, true, "scratch\n"]);
  }, 120_000);

  it("ends a live job through the timer's stop(), with T98's duration stop", async () => {
    const job: Lv01Job = { case: "ts-07-large-output", runs: 1, kind: "full" };
    const f = fixtureDeps(job);
    const scans: JobScans = { scan: () => CLEAN, census: () => CLEAN, hosts: [] };
    const ran = await runJob(job, f.deps, scans, { ms: 0 });
    expect([ran.result.record?.outcome, ran.result.record?.reason?.path, f.sent.length]).toEqual([
      "stopped",
      ["limits", "duration"],
      0,
    ]);
  }, 120_000);

  it("asks each request a job's run sends for reasoning mode off, as `thinking` disabled", async () => {
    const job: Lv01Job = { case: "ts-07-large-output", runs: 1, kind: "full" };
    const f = fixtureDeps(job);
    const bodies: unknown[] = [];
    const transport: typeof fetch = (input, init) => {
      const b = init?.body;
      bodies.push(
        JSON.parse(typeof b === "string" ? b : new TextDecoder().decode(b as Uint8Array)),
      );
      return f.deps.transport(input, init);
    };
    // The job's binding over the fixture's world, backend, admission and key name.
    const deps = { ...depsOf(f.w, f.deps.admission, transport, f.deps.sandbox), key: f.deps.key };
    const scans: JobScans = { scan: () => CLEAN, census: () => CLEAN, hosts: [] };
    await runJob(job, deps, scans);
    const thinking = bodies.map((b) => (b as { thinking?: unknown }).thinking);
    expect([bodies.length > 0, thinking]).toEqual([true, bodies.map(() => ({ type: "disabled" }))]);
  }, 120_000);

  it("admits a job dry and returns at its admission: no composition, nothing sent, no end", async () => {
    const admission = {
      ...fixtureAdmission(tempRoot("t101e-dry")),
      present: (n: string) => n === KEY,
    };
    const w = world("t101e-dry");
    const answer = dryAdmission(LV01_JOBS[0] as Lv01Job, refusingDeps(w, admission));
    expect("code" in answer ? answer.code : answer.admission.credentials).toEqual([
      { name: KEY, provided: "yes" },
    ]);
    expect([
      admission.journal.events.map((e) => e.kind),
      existsSync(admission.stopPaid),
      existsSync(layoutOf(w).ledger),
    ]).toEqual([["admitted"], false, false]);
  });

  it("admits a re-run dry as a re-run: the next attempt's ref, drawing its runs from the allowance", () => {
    const admission = {
      ...fixtureAdmission(tempRoot("t101e-rerun")),
      present: (n: string) => n === KEY,
    };
    const deps = refusingDeps(world("t101e-rerun"), admission);
    const job = LV01_JOBS[0] as Lv01Job;
    const first = dryAdmission(job, deps);
    const again = dryAdmission({ ...job, rerun: true }, deps);
    const refOf = (a: typeof first) => ("code" in a ? a.code : a.admission.ref);
    const admitted = admission.journal.events.filter((e) => e.kind === "admitted");
    expect([refOf(first), refOf(again), admitted.map((e) => e.rerun)]).toEqual([
      "LV-01/1",
      "LV-01/2",
      [false, true],
    ]);
    expect([drawnOf(admission.journal.events), LEG_LIMITS.reruns["LV-01"]]).toEqual([3, 9]);
  });

  it("refuses a request body over 90,000 bytes at its gate, typed, and passes 90,000 (ADR-420)", async () => {
    const sent = async (n: number) => {
      const gated: number[] = [];
      const inner = {
        ...bodyBound({} as never),
        async *open(_q: unknown, c: model.BackendContext) {
          await c.fetch("https://provider.test/v1/messages", {
            method: "POST",
            body: "x".repeat(n),
          });
          yield { type: "message" } as const;
        },
      } as unknown as model.ModelBackend;
      const context = {
        fetch: (_u: unknown, init?: RequestInit) => (
          gated.push((init?.body as string).length),
          Promise.resolve(new Response(""))
        ),
      } as unknown as model.BackendContext;
      const parts: string[] = [];
      for await (const p of bodyBound(inner).open({} as never, context)) {
        parts.push(p.type === "refused" ? p.refusal.code : p.type);
      }
      return [parts, gated];
    };
    expect([await sent(MAX_BODY_BYTES + 1), await sent(MAX_BODY_BYTES)]).toEqual([
      [["bounds_exceeded"], []],
      [["message"], [90_000]],
    ]);
  });

  it("replays attempt 3's run 3 through S4:471's lease rule: call 88 first refused now, 21 before (ADR-420)", () => {
    const old = { ...HAIKU_TARIFF, rates: [{ input: usd("625", 9), output: usd("25", 7) }] };
    const [now, before] = [firstRefused(HAIKU_TARIFF), firstRefused(old as never)];
    expect([now, before.call]).toEqual([
      { call: 88, bytes: 72_088, tenth: 10_751_800n, vector: 11_090_250n, at22: 23_641_000n },
      21,
    ]);
    expect(now.bytes).toBeLessThan(MAX_BODY_BYTES);
  });

  it("gives the after-gate case a transport that refuses every request, never the job's", async () => {
    const admission = fixtureAdmission(tempRoot("t101e-gate"));
    const deps = refusingDeps(world("t101e-gate"), admission);
    expect(deps.transport).not.toBe(globalThis.fetch);
    await expect(
      deps.transport("http://127.0.0.1:9/v1/messages", { method: "POST" }),
    ).rejects.toThrow(/replay/u);
  });
});
