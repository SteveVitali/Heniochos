// T101e's job helpers (ADR-415), moved here unchanged from `lv01-job.test.ts` by T102g (Q5; ADR-431)
// so LV-01's and LV-03's job files share them: the allowlist and its clean-up, fixture mode's start,
// STOP-PAID's lift and restore (in `finally`, and in `afterAll` for the importing file), the job's
// world, the round's admission, Haiku 5.5's binding, the build, the four-pass byte scan, T97c.1's
// census, the dry admission and each run's reading. It sits outside `test/legs/`, so it may import
// `byte-scan.ts`. T102g added three parameters, each defaulting to LV-01's value: the allowlist and the
// second fake name of `keepAllowed` and `fixtureStart`, and the cell `drawnOf` counts.
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, createCompositionHost, deployment, model } from "@heniochos/sdk";
import { afterAll } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { controlled, scanCase, scanStore } from "./byte-scan.js";
import { LIMITS } from "./composed-world.js";
import { type World, filesUnder, localIdentity, tempRoot } from "./support.js";
import { CASE_SET } from "./legs/cases/case-set.js";
import type { RunSandbox } from "./legs/driver.js";
import { type ByteScan, SCRIPTED } from "./legs/evidence.js";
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
  type Lv01Deps,
  type Lv01Job,
  type Lv01Result,
  eventsOf,
  lv01Input,
  nodeBin,
  spendOf,
} from "./legs/lv01.js";
import type { JobScans } from "./legs/lv01-checks.js";
import { attemptsOf } from "./legs/lv03-probes.js";
import { caseManifest, evalRoot } from "./legs/manifest.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const at = (p: string) => join(ROOT, p);
export const FLAG = "LV01_JOB";
const KEY = "ANTHROPIC_API_KEY";
const SECOND = "LV01_SECOND_FAKE";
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
export function keepAllowed(
  env: Record<string, string | undefined>,
  allowlist: readonly string[] = ALLOWLIST,
): number {
  const gone = Object.keys(env).filter((n) => n !== KEY && !allowlist.includes(n));
  for (const n of gone) {
    Reflect.deleteProperty(env, n);
  }
  return gone.length;
}
/** Fixture mode's start: refused while the key's name is set; a fake key in its place, a second fake name beside it, then the clean-up. */
export function fixtureStart(
  env: Record<string, string | undefined>,
  allowlist: readonly string[] = ALLOWLIST,
  second = SECOND,
): void {
  if (env[KEY] !== undefined) {
    throw new Error(`fixture mode refuses to start while ${KEY} is set`);
  }
  env[KEY] = contracts.fakeCredential("anthropic-api-key", 61);
  env[second] = contracts.fakeCredential("anthropic-api-key", 62);
  keepAllowed(env, allowlist);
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
function census(
  canaries: readonly string[],
  sinks: readonly object[],
  /** T103 (ADR-432): the fake values whose fingerprints are registered; none given, index 7's. */
  values: readonly string[] = [contracts.fakeCredential("anthropic-api-key", 7)],
): ByteScan {
  const file = join(tempRoot("t101e-census"), "census.json");
  writeFileSync(file, JSON.stringify({ version: 1, sinks }));
  const key = randomBytes(32);
  const prints = values.map((v) => contracts.credentialFingerprint(key, v));
  const fingerprints = prints.flatMap((p) => (p.ok ? [p.value] : []));
  const registered = { key: key.toString("base64"), fingerprints };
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
/** LV-01's runs drawn from GATE-LIVE-0's re-run allowance in `events` (T100c's count, failed attempts included). */
const drawnOf = (events: LegAdmissionDeps["journal"]["events"], cell = "LV-01") =>
  events.reduce(
    (n, e) =>
      e.kind === "admitted" && e.rerun && e.cell === cell && e.gate === G0 ? n + e.runs : n,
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

// T104h's helpers that name no leg (ADR-452), moved here unchanged from `lv05-job.test.ts` by T105i (ADR-468).
/** `collect` with STOP-PAID at `path` lifted (`withLifted`), handed `restored`, which restores it as the job's runs end. */
export function liftedFor<T>(
  path: string,
  log: string[],
  collect: (restored: () => void) => Promise<T>,
) {
  return withLifted(path, log, () =>
    collect(() => {
      restore();
      log.push(`restored ${stamp()} (the job's runs ended, every engine closed)`);
    }),
  );
}
/** A job's root, fresh: a first attempt refuses one already there; a re-run keeps each earlier attempt whole beside it. */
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
    for (const x of ["", ".json"].filter((y) => existsSync(`${root}${y}`))) {
      renameSync(`${root}${x}`, `${root}.attempt-${String(k)}${x}`);
    }
  }
  return root;
}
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
/** Each engine log's control, appended to its scanned copy only. */
export const LOG_CONTROL = "T104H-CONTROL-LOG";
/** Every store copy under a job's root, by the job store's own file name (the job's, each entry's, each kill's and step's). */
export function storesUnder(root: string, db: string): string[] {
  const all = existsSync(root) ? readdirSync(root, { recursive: true, withFileTypes: true }) : [];
  return all
    .filter((x) => x.isFile() && x.name === basename(db))
    .map((x) => join(x.parentPath, x.name))
    .sort();
}
/** Each engine child's log under `dir`: its size and ADR-258's attempts, and a scanned copy with its control appended. */
export function logsOf(dir: string) {
  const to = tempRoot("t104h-logs");
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }) : [];
  return files
    .filter((x) => x.isFile() && x.name.endsWith(".log"))
    .map((x, i) => {
      const from = join(x.parentPath, x.name);
      const text = readFileSync(from, "utf8");
      const copy = join(to, `${String(i)}.log`);
      copyFileSync(from, copy);
      appendFileSync(copy, `\n${LOG_CONTROL}\n`);
      return { name: x.name, bytes: Buffer.byteLength(text), attempts: attemptsOf(text), copy };
    });
}

export {
  BLOB,
  CASE_MS,
  CLEAN,
  G0,
  HAIKU_HOST,
  HOST_PATH,
  KEY,
  ROOT,
  SECOND,
  at,
  buildOf,
  canariesOf,
  census,
  depsOf,
  drawnOf,
  fixtureAt,
  git,
  head,
  jobWorld,
  layoutOf,
  present,
  readingsOf,
  refusing,
  roundAdmission,
  scanOf,
  scansOf,
  stamp,
  unwrap,
  utf8,
};
