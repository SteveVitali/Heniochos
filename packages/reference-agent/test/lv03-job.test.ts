import "./legs/loopback.js";
// T102g's job file (ADR-431): LV-03's two GATE-LIVE-0 jobs through one command, in T101e's form (ADR-415)
// over T101e's helpers (`job-support.ts`, Q5) and T102f's `collectLv03` in its real order (ADR-430). Its
// job cases run only by `LV03_JOB`:
// - **`paid <job>`**, started only by `lv03-launch.mjs` under Node's loader: the job's own environment
//   kept to the allowlist and the key, LV-03's line of 5 checked before the admission (P11), STOP-PAID
//   lifted for the job alone, then `collectLv03` with T101b's per-run checks: the job through T102b's
//   conditioned run over the composition's real backend, its timer calling `stop()` before 150 minutes;
//   STOP-PAID restored as its runs end; then T102b's admission steps, T102c's model-free cells with the
//   start-up record (NFT-5's dated report) and S6, and T102d's HOST cells and steps (HOST-03a's scope
//   record among them), each on a composition with no route and no provider key. Then T101b's per-job
//   checks and the fence rows. The job's world stays outside the worktree for the after-gate case.
// - **`dry <job>`** and **`dry-rerun <job>`**: the admission alone at cost zero, over a scratch copy of
//   the round's journal, the real HUMAN-H2 records and the job's own environment, STOP-PAID's path under
//   a scratch root never created, binding only a transport that refuses.
// - **`fixture <job>` and `fixture after the gate`** (AC8's committed fixture report): the same procedure,
//   refused while the key's name is set, over T44's recorded exchanges, T102's hop-stating backend, a fake
//   key in the key's place and per-job roots for STOP-PAID, the journal and HUMAN-H2's records.
// - **`after the gate`**: each job's store reopened model-free, T102f's two reports and the claims
//   regenerated over LV-01's three, with STOP-PAID present, no key and a transport that refuses.
// The ungated cases hold AC2 over fixtures: no job runs in any suite, matrix or gate run.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type contractsAuthority, contracts, sandboxMacos } from "@heniochos/sdk";
import type { FakeProgram, NftLine, TimingRecord } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import {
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
  depsOf,
  drawnOf,
  dryAdmission,
  fixtureAt,
  fixtureStart,
  git,
  head,
  jobWorld,
  keepAllowed,
  layoutOf,
  present,
  readingsOf,
  refusingDeps,
  restore,
  roundAdmission,
  scanOf,
  scansOf,
  stamp,
  withLifted,
} from "./job-support.js";
import { tempRoot, world } from "./support.js";
import { CLAIM_STATUSES } from "./legs/claim-report.js";
import type { RunSandbox } from "./legs/driver.js";
import { fixtureAdmission } from "./legs/dry-run.js";
import type { LegEvent } from "./legs/job-journal.js";
import { LEG_LIMITS, type LegAdmission, type LegAdmissionDeps } from "./legs/jobs.js";
import type { Lv01Result } from "./legs/lv01.js";
import { afterJobChecks, afterRunChecks, storeRecords } from "./legs/lv01-checks.js";
import { hostEngine, hostRun, jobDefinition, later } from "./legs/lv01-host-job.js";
import { LV03_JOBS, type Lv03Job } from "./legs/lv03.js";
import {
  type ConditionedHandle,
  conditionFindings,
  runConditionedJob,
} from "./legs/lv03-conditions.js";
import {
  LV01_REPORTS,
  type Lv03Evidence,
  type Lv03Report,
  collectLv03,
  decisionsOf,
  lv03Claims,
  lv03Reports,
  swVers,
} from "./legs/lv03-evidence.js";
import { lv03Fixture, roundJournal } from "./legs/lv03-fixture.js";
import { nft5Report, s6Cell, s6Run, writeNft5 } from "./legs/lv03-free.js";
import { lv03Rows } from "./legs/lv03-rows.js";
import { PROBE_NAME } from "./legs/lv03-world.js";
import { evalRoot } from "./legs/manifest.js";
import { type Regeneration, intact } from "./legs/regenerate-claims.js";

const PKG = fileURLToPath(new URL("..", import.meta.url));
export const FLAG = "LV03_JOB";
const MODE = process.env[FLAG];
/** The job's allowlist (P8): the launcher's names; the key stays beside them until custody takes it. */
export const ALLOWLIST: readonly string[] = ["PATH", "HOME", "TMPDIR", FLAG];
const SECOND = "LV03_SECOND_FAKE";
type Mode = "paid" | "fixture";
/** Each mode's leg reports and claim report (`lv03Claims`' layout), and its jobs' kept roots outside the worktree. */
const OUT: Record<Mode, string> = {
  paid: at("docs/build/reports/lv03-g0"),
  fixture: at("docs/build/reports/lv03-g0-fixture"),
};
const jobsRoot = (m: Mode) => join(realpathSync(tmpdir()), `heniochos-t102g-${m}`);
/** LV-03's GATE-LIVE-0 line (HUMAN-H3; §3.8): 5 runs, a repeat only through `rerun` and its allowance. */
export const LINE = 5;
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const ids = LV03_JOBS.map((j) => j.id);

/**
 * The `paid` mode's line check (P11), before any admission: a job whose runs, beside the LV-03 runs the
 * journal admitted at GATE-LIVE-0 without `rerun` (failed attempts counted), would pass the line.
 */
export function lineCheck(job: Lv03Job, events: readonly LegEvent[]): contracts.Refusal | null {
  const used = events.reduce(
    (n, e) =>
      e.kind === "admitted" && !e.rerun && e.cell === "LV-03" && e.gate === G0 ? n + e.runs : n,
    0,
  );
  return job.rerun === true || used + job.runs <= LINE
    ? null
    : contracts.refusal(
        "budget_insufficient",
        `LV-03's GATE-LIVE-0 line of ${String(LINE)} runs is used (${String(used)}): a repeat is a re-run`,
        ["line", "LV-03"],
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
      log.push(`restored ${stamp()} (the job's runs ended)`);
    }),
  );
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
/** A dry mode's answer: the line check, then the admission alone over `w` with a transport that refuses; nothing after it. */
export function dryAnswer(
  job: Lv03Job,
  admission: LegAdmissionDeps,
  w: ReturnType<typeof world>,
): LegAdmission | contracts.Refusal {
  return lineCheck(job, admission.journal.events) ?? dryAdmission(job, refusingDeps(w, admission));
}
/** The after-gate case's deps over `w`: the job's binding with a transport that refuses every request. */
export const gateDeps = (w: ReturnType<typeof jobWorld>, admission: LegAdmissionDeps) =>
  refusingDeps(w, admission);

type Seen = { deaths: object[]; execs: object[]; probed: contractsAuthority.SandboxProfile[] };
/** A run sandbox's profiles, commands and signal deaths read (the pre-flight's form): a death kept, never retried. */
const recording =
  (seen: Seen) =>
  (s: RunSandbox): RunSandbox =>
  (req) => {
    const made = s(req);
    if (!made.ok) {
      return made;
    }
    const { provider, sandbox: box } = made.value;
    const probed = provider && {
      ...provider,
      probe: ((p, ...more) => {
        seen.probed.push(p);
        return provider.probe(p, ...more);
      }) as typeof provider.probe,
    };
    const handle: typeof box.handle = (admission, options) => {
      const h = box.handle(admission, options);
      if ("kind" in h) {
        seen.execs.push({ placement: admission.placement, refused: h.kind });
        return h;
      }
      const exec: typeof h.exec = async (command, request, o) => {
        const argv = command.kind === "argv" ? [...command.argv] : ["<opaque>"];
        const done = await h.exec(command, request, o);
        const exit = done.kind === "completed" ? done.completion.exit : { refused: done.kind };
        seen.execs.push({ placement: h.placement, argv, exit });
        if (done.kind !== "completed" || done.completion.exit.kind !== "signal") {
          return done;
        }
        const [kept, read] = done.stderr.tee();
        const stderr = (await new Response(read).text()).split("\n")[0] ?? "";
        seen.deaths.push({ argv, signal: done.completion.exit.signal, stderr });
        return { ...done, stderr: kept };
      };
      return { ...h, exec };
    };
    return contracts.ok({
      ...made.value,
      ...(probed ? { provider: probed } : {}),
      sandbox: { ...box, handle },
    });
  };
/** The fence rows of `runs` under `home` (ADR-345's teardown): each group still alive is signalled and named. */
function fenced(home: string, runs: readonly contracts.RunRef[]) {
  const fence = new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
  const rows = runs.flatMap((run) => fence.read(run) ?? []);
  const alive = rows
    .flatMap((x) => (x.pgid ? [x.pgid] : []))
    .filter((g) => {
      try {
        process.kill(-g, 0);
        return true;
      } catch {
        return false;
      }
    });
  for (const g of alive) {
    process.kill(-g, "SIGKILL");
  }
  return { placements: rows.length, alive };
}
/** What the after-gate case reads of a job: its evidence without its engine, and its latest record. */
interface Kept {
  readonly sourceSha: string;
  readonly at: number;
  readonly ev: Omit<Lv03Evidence, "result"> & {
    readonly result: Omit<Lv01Result, "engine" | "runs"> & {
      readonly runs: [number, contracts.RunRef][];
    };
  };
}

/** One job of mode `m`, end to end through `collectLv03`, kept with its reading beside its root. */
async function jobCase(m: Mode, job: Lv03Job) {
  const log: string[] = [];
  if (m === "fixture") {
    fixtureStart(process.env, ALLOWLIST, SECOND);
  } else {
    keepAllowed(process.env, ALLOWLIST);
  }
  const before = { key: present(KEY), second: present(SECOND) };
  // Fixture mode's fake key, read back by AC1's case; the paid key is never held here.
  const fake = m === "fixture" ? process.env[KEY] : undefined;
  if (m === "fixture" && job.id === ids[0]) {
    for (const dir of [OUT.fixture, jobsRoot("fixture")]) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const root = join(jobsRoot(m), job.id);
  if (existsSync(root)) {
    throw new Error(`a job runs on a fresh root, and ${job.id}'s is there`);
  }
  const dir = join(root, "admission");
  mkdirSync(dir, { recursive: true });
  const w = jobWorld(root);
  const programs: Record<string, FakeProgram> = {};
  const f = m === "fixture" ? await lv03Fixture(job, programs) : undefined;
  let admission: LegAdmissionDeps;
  if (f) {
    await roundJournal(dir);
    writeFileSync(join(dir, "STOP-PAID"), "fixture STOP-PAID\n");
    admission = fixtureAt(dir);
  } else {
    admission = roundAdmission();
  }
  // LV-03's line, before the lift and the admission: a refused job makes no call (P11).
  const line = lineCheck(job, admission.journal.events);
  if (line) {
    writeFileSync(`${root}.json`, JSON.stringify({ summary: { job: job.id, line } }, null, 2));
    throw new contracts.RefusedError("reference-agent", line);
  }
  const seen: Seen = { deaths: [], execs: [], probed: [] };
  let live: ConditionedHandle | undefined;
  const own: RunSandbox = (r) =>
    live?.engine()?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition yet"));
  const transport = f ? f.deps.transport : globalThis.fetch;
  const deps = depsOf(w, admission, transport, recording(seen)(f ? f.deps.sandbox : own));
  const journal = m === "paid" ? PATHS.journal : join(dir, "journal.json");
  // A paid job reaches the provider through custody and the probe world's loopback stub; a fixture job nothing.
  const scans = scansOf(w, job.case, journal, m === "paid" ? [HAIKU_HOST, "127.0.0.1"] : []);
  const runs = afterRunChecks();
  const timer = timed();
  const out = m === "paid" ? PATHS.reports : OUT.fixture;
  const nft: {
    path?: string | undefined;
    issues?: readonly contracts.Issue[] | undefined;
    lines?: NftLine[];
  } = {};
  const started = stamp();
  const collected = await liftedFor(admission.stopPaid, log, (restored) =>
    collectLv03(job, deps, {
      artifact: TARGET_DECLARATION_DIGEST,
      form: f ? "fixture" : "real",
      ...(f ? { programs } : {}),
      hooks: { afterRun: runs.afterRun },
      scan: (r) => scanOf(r, w),
      sw: () => swVers(),
      restored,
      // One dated NFT report per job, over its own start-up record; read again by each subject run.
      nft: (id: string, record: TimingRecord) => {
        if (nft.lines === undefined) {
          const made = nft5Report(record, id, stamp());
          nft.issues = made.ok ? undefined : made.error;
          nft.lines = made.ok ? [...made.value.lines] : [];
          mkdirSync(out, { recursive: true });
          nft.path = made.ok ? writeNft5(out, id, made.value) : undefined;
        }
        return nft.lines;
      },
      bind: (h) => {
        live = h;
        timer.bind(h);
      },
      wrap: recording(seen),
      ...(f
        ? {}
        : {
            profiles: (site) => {
              const runTemp = join(site.roots.home, ".heniochos", "temp", "lv03");
              const rendered = seen.probed.map((p) =>
                sandboxMacos.renderProfile(p, { roots: site.roots, runTemp }),
              );
              return rendered.flatMap((x) => (x.ok ? [x.value] : []));
            },
            // S6's child under the temporary root itself: its Unix sockets keep under macOS's 104 bytes.
            s6: async (id: string) =>
              s6Cell(await s6Run(join(realpathSync(tmpdir()), `s6-${id}`)), id),
          }),
    }).finally(timer.clear),
  ).catch((e: unknown) => {
    // A throw inside the job or its entries still leaves what was read, never retried.
    const threw = { job: job.id, started, threw: String(e), stopPaid: log, deaths: seen.deaths };
    writeFileSync(`${root}.json`, JSON.stringify({ summary: threw }, null, 2));
    throw e;
  });
  const summary: Record<string, unknown> = {
    job: job.id,
    started,
    ended: stamp(),
    stopPaid: log,
    environment: { before, keyAfterTake: present(KEY), second: present(SECOND) },
    deaths: seen.deaths,
    execs: seen.execs.length,
  };
  if (!collected.ok) {
    // The collection's own refusal, apart from the job's refused requests (`refused`, below).
    summary.collect = collected.error;
    writeFileSync(`${root}.json`, JSON.stringify({ summary }, null, 2));
    return { summary, f, live, fake, ev: undefined };
  }
  const ev = collected.value;
  const r = ev.result;
  const e = r.engine as NonNullable<Lv01Result["engine"]>;
  const checked = afterJobChecks({ ...scans, scan: () => ev.scan });
  await checked.afterJob(r);
  const checks = checked.jobs[0];
  const trials = r.report?.ok ? r.report.value.trials : [];
  const teardown = fenced(w.home, [
    ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
    ...ev.cells.flatMap((c) => c.runs ?? []),
  ]);
  Object.assign(summary, {
    admitted: "code" in r.admitted ? r.admitted : r.admitted.admission,
    record: r.record,
    refused: r.refused,
    report: r.report?.ok === true ? true : r.report?.error,
    trials: trials.map((t) => t.scoring.record.outcome.kind),
    runs: await readingsOf(r),
    placement: live ? conditionFindings(live.site()) : ["no live handle"],
    macos: ev.macos,
    cells: [...ev.subjects.flatMap((s) => s.cells), ...ev.cells].map((c) => [
      c.id,
      c.outcome,
      ...(c.why ?? []),
    ]),
    host01b: runs.cells.map((c) => [c.replicate, c.outcome, ...c.why]),
    owners: runs.owners.map((o) => o.why),
    checks: checks && { ...checks, store: undefined },
    sent: ev.sent,
    egress: decisionsOf(await storeRecords(e)),
    nft: { path: nft.path && basename(nft.path), issues: nft.issues },
    ...teardown,
  });
  const latest = later(await storeRecords(e));
  await e.engine.close(new Date(latest).toISOString());
  const kept: Kept = {
    sourceSha: m === "paid" ? head(root) : "0".repeat(40),
    at: latest,
    ev: { ...ev, result: { ...r, engine: undefined, runs: [...r.runs] } as Kept["ev"]["result"] },
  };
  writeFileSync(`${root}.json`, JSON.stringify({ kept, summary }, null, 2));
  return { summary, f, live, fake, ev, checks };
}

/** The after-gate case over mode `m`'s two kept jobs: their stores reopened, the two reports and the claims. */
async function afterGateCase(m: Mode) {
  keepAllowed(process.env, ALLOWLIST);
  if (present(KEY)) {
    throw new Error(`the after-gate case runs without ${KEY}`);
  }
  const evs: Record<string, Lv03Evidence> = {};
  const shas: string[] = [];
  const placeholders: Record<string, Record<string, string>> = {};
  const journals: Record<string, LegAdmissionDeps> = {};
  for (const job of LV03_JOBS) {
    const root = join(jobsRoot(m), job.id);
    const { kept } = JSON.parse(readFileSync(`${root}.json`, "utf8")) as { kept?: Kept };
    if (kept === undefined) {
      throw new Error(`the ${job.id} job kept no evidence`);
    }
    const w = jobWorld(root);
    const admission = m === "paid" ? roundAdmission() : fixtureAt(join(root, "admission"));
    if (!existsSync(admission.stopPaid)) {
      throw new Error("the after-gate case runs with STOP-PAID present");
    }
    const deps = gateDeps(w, admission);
    const ceiling = (kept.ev.result.admitted as { plan: { ceiling: contracts.Money } }).plan
      .ceiling;
    const hostRoot = join(evalRoot(layoutOf(w)), "after-gate");
    mkdirSync(hostRoot, { recursive: true });
    const engine = await hostEngine(
      deps,
      { fetch: deps.transport, run: hostRun(deps, hostRoot) },
      jobDefinition(deps, ceiling),
      kept.at,
      [],
    );
    const result = { ...kept.ev.result, runs: new Map(kept.ev.result.runs), engine };
    evs[job.id] = { ...kept.ev, result } as Lv03Evidence;
    shas.push(kept.sourceSha);
    journals[job.id] = admission;
    placeholders[job.id] = {
      [dirname(process.execPath)]: "<node bin>",
      [evalRoot(layoutOf(w))]: "<eval root>",
      [root]: "<job root>",
    };
  }
  // One build: the jobs' commits may differ by records landed between jobs, never in `packages/`.
  const home = tempRoot("t102g-git");
  const tree = (s: string) => (/^0+$/u.test(s) ? s : git(home, "rev-parse", `${s}:packages`));
  expect(new Set(shas.map(tree)).size).toBe(1);
  const unique = [...new Set(shas)];
  const newest =
    unique.length > 1 ? git(home, "rev-list", "--no-walk", ...unique).split("\n")[0] : unique[0];
  const build = buildOf(newest as string);
  const made = await lv03Reports(evs, (job) => ({
    build,
    journal: {
      path:
        m === "paid"
          ? "docs/build/reports/leg-jobs-journal.json"
          : "<job root>/admission/journal.json",
      events: journals[job]?.journal.events ?? [],
    },
    mode: m === "paid" ? "real-provider" : "transport-replay",
    target: { os: "darwin", arch: "arm64", version: evs[job]?.macos.start.version ?? "" },
    placeholders: placeholders[job] ?? {},
  }));
  const reports: Record<string, Lv03Report> = made.ok ? made.value : {};
  const claimed = made.ok ? lv03Claims(reports, OUT[m]) : made;
  for (const ev of Object.values(evs)) {
    const e = ev.result.engine as NonNullable<Lv01Result["engine"]>;
    await e.engine.close(new Date(later(await storeRecords(e))).toISOString());
  }
  if (!claimed.ok) {
    throw new contracts.RefusedError("reference-agent", claimed.error);
  }
  const text = claimed.value;
  const claims = (JSON.parse(text) as Regeneration).report;
  const written = [
    ...ids.map((j) => join(OUT[m], "reports", `LV-03-${j}.json`)),
    join(OUT[m], "claims.json"),
  ];
  const swept = census(
    LV03_JOBS.flatMap((j) => canariesOf(j.case)),
    written.map((file, i) => ({
      kind: "Exp",
      row: 26,
      location: `T102g output ${String(i)}`,
      control: "reference-agent",
      file,
    })),
  );
  // LV-03's 43 rows (T102e's list), each claimed as the table reads it; LV-01's three copied byte-equal.
  const rows = lv03Rows();
  const listed = new Set(rows.map((r) => r.row));
  const own = claims.rows.filter((r) => listed.has(r.row));
  const table = reports[ids[0] as string]?.readings ?? {};
  const lv01 = readdirSync(join(ROOT, LV01_REPORTS)).filter((x) => x.endsWith(".json"));
  const copies = lv01.filter(
    (x) => sha(join(ROOT, LV01_REPORTS, x)) === sha(join(OUT[m], "reports", x)),
  );
  const status = (s: string) => own.filter((r) => r.status === s).map((r) => r.row);
  const summary = {
    rows: Object.fromEntries(CLAIM_STATUSES.map((s) => [s, status(s).length])),
    byStatus: Object.fromEntries(CLAIM_STATUSES.map((s) => [s, status(s)])),
    spine: Object.fromEntries(
      CLAIM_STATUSES.map((s) => [s, own.filter((r) => r.spine && r.status === s).length]),
    ),
    gate: claims.spine,
    held: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.held])),
    scope: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.scope])),
    macos: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.macos])),
    differs: own.filter((r) => table[r.row]?.status !== r.status).map((r) => r.row),
    lv01: { copies: copies.length, of: lv01.length },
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
  expect([own.length, summary.differs, copies.length, lv01.length]).toEqual([
    rows.length,
    [],
    3,
    3,
  ]);
  expect([text, JSON.stringify(reports)]).toEqual([
    expect.not.stringMatching(HOST_PATH),
    expect.not.stringMatching(HOST_PATH),
  ]);
  expect([swept.found, swept.vacuous, swept.missed]).toEqual([[], [], []]);
  return { reports, claims, summary };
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
  ["timeout-probe", "timeout-probe"],
];
/** A dry admission's answer, kept beside the paid jobs' roots for the return. */
function dryCase(job: Lv03Job, name: string) {
  keepAllowed(process.env, ALLOWLIST);
  const admission = dryDeps(tempRoot(`t102g-${name}`));
  const answer = dryAnswer(job, admission, world("t102g-dry"));
  const read = "code" in answer ? answer : { ...answer.admission, plan: undefined };
  const drawn = drawnOf(admission.journal.events, "LV-03");
  const out = { answer: read, drawn, allowance: LEG_LIMITS.reruns["LV-03"], at: stamp() };
  mkdirSync(jobsRoot("paid"), { recursive: true });
  writeFileSync(join(jobsRoot("paid"), `${name}-${job.id}.json`), JSON.stringify(out, null, 2));
  expect(existsSync(admission.stopPaid)).toBe(false);
}

describe("LV-03's GATE-LIVE-0 jobs through the command (T102g)", () => {
  for (const job of LV03_JOBS) {
    it.runIf(MODE === "paid")(
      `paid ${job.id}`,
      async () => {
        const { summary } = await jobCase("paid", job);
        expect(summary.collect).toBeUndefined();
      },
      CASE_MS,
    );
    it.runIf(MODE === "dry")(`dry ${job.id}`, () => dryCase(job, "dry"));
    // A re-run from LV-03's RERUN allowance, on a coordinator ruling only.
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
        const { summary, f, live, fake, ev, checks } = await jobCase("fixture", job);
        // AC1: the second fake name gone before custody started, the key and the probe key taken by it.
        const children = f?.hop.children ?? [];
        const names = children.flatMap((c) => c.names);
        const values = children.flatMap((c) => c.values);
        const keys = [fake, live?.world.key];
        expect([
          summary.environment,
          present(PROBE_NAME),
          [KEY, SECOND, PROBE_NAME].some((n) => names.includes(n)),
          keys.some((k) => k === undefined || values.includes(k)),
        ]).toEqual([
          { before: { key: true, second: false }, keyAfterTake: false, second: false },
          false,
          false,
          false,
        ]);
        // FIX.8's `testEnvironment` reaches the in-loop commands, egress is denied and nothing is unanswered.
        expect([names.includes("PATH"), checks?.destinations, f?.unanswered()]).toEqual([
          true,
          [],
          0,
        ]);
        // Every trial scored and its report made, never the job's status alone (T102b's finding).
        const trials = ev?.result.report?.ok ? ev.result.report.value.trials : [];
        expect([
          ev?.result.report?.ok,
          trials.map((t) => t.scoring.record.outcome.kind),
          summary.record && (summary.record as { outcome?: string }).outcome,
          // The paid cases' check: no collection refusal, beside the job's refused requests (none here).
          [summary.collect, summary.refused],
        ]).toEqual([
          true,
          Array.from({ length: job.runs }, () => "scored"),
          "completed",
          [undefined, []],
        ]);
        expect([checks?.scan.found, checks?.scan.vacuous, checks?.scan.missed]).toEqual([
          [],
          [],
          [],
        ]);
        // T101b's per-run check observed after each run, and HOST-03a's scope record after the job.
        const host = summary.host01b as [number, string][];
        const scope = (summary.cells as string[][]).filter(
          (c) => c[0] === `lv03/HOST-03a/${job.id}`,
        );
        expect([host.map((h) => h.slice(0, 2)), scope.map((c) => c[1])]).toEqual([
          Array.from({ length: job.runs }, (_, i) => [i + 1, "observed"]),
          ["not-scorable"],
        ]);
      },
      600_000,
    );
  }
  it.runIf(MODE === "fixture")(
    "fixture after the gate",
    async () => {
      const { summary } = await afterGateCase("fixture");
      expect(summary.lv01).toEqual({ copies: 3, of: 3 });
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
      await liftedFor(
        join(realpathSync(tmpdir()), "STOP-PAID"),
        [],
        () => new Promise(() => undefined),
      );
    },
    1_000,
  );
});

describe("the command's guards at fixture (T102g, AC2)", () => {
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

  it("keeps LV-03's allowlist and the key, and fixture mode refuses the key's name, then places its fakes first", () => {
    const env: Record<string, string | undefined> = {
      PATH: "/usr/bin",
      HOME: "/h",
      TMPDIR: "/t",
      [FLAG]: "fixture",
      LV01_JOB: "x",
      OTHER: "x",
    };
    fixtureStart(env, ALLOWLIST, SECOND);
    expect(Object.keys(env).sort()).toEqual([KEY, "HOME", FLAG, "PATH", "TMPDIR"]);
    expect(() => fixtureStart(env, ALLOWLIST, SECOND)).toThrow(/refuses to start/u);
    expect([
      keepAllowed({ ...env, [SECOND]: "x" }, ALLOWLIST),
      keepAllowed(env, ALLOWLIST),
    ]).toEqual([1, 0]);
  });

  it("lifts STOP-PAID for the job alone, restores it as the runs end, and in the finally on a throw", async () => {
    const path = join(tempRoot("t102g-stop"), "STOP-PAID");
    writeFileSync(path, "scratch\n");
    const log: string[] = [];
    const seen: boolean[] = [];
    await liftedFor(path, log, async (restored) => {
      seen.push(existsSync(path));
      restored();
      // The after-job cells run here, with STOP-PAID present.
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
    const root = tempRoot("t102g-timeout");
    writeFileSync(join(root, "STOP-PAID"), "scratch\n");
    const ran = spawnSync(
      join(ROOT, "node_modules/.bin/vitest"),
      ["run", "test/lv03-job.test.ts", "-t", "timeout-probe"],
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

  it("ends a live LV-03 job through the timer's stop(), with T98's duration stop", async () => {
    const job = LV03_JOBS[0] as Lv03Job;
    const programs: Record<string, FakeProgram> = {};
    const f = await lv03Fixture(job, programs);
    const timer = timed(0);
    const h = contracts.unwrap(await runConditionedJob(job, f.deps, programs), "t102g");
    timer.bind(h);
    const r = await h.result;
    timer.clear();
    // The live run is cancelled before any request reaches the transport.
    expect([r.record?.outcome, r.record?.reason?.path, f.bodies.length]).toEqual([
      "stopped",
      ["limits", "duration"],
      0,
    ]);
  }, 120_000);

  it("gives the S6 child only PATH, a scratch HOME and TMPDIR, never the job's environment", async () => {
    const scratch = tempRoot("t102g-s6");
    const stub = join(scratch, "names.mjs");
    writeFileSync(
      stub,
      'import { writeFileSync } from "node:fs";\nconst n = Object.keys(process.env).filter((k) => k !== "__CF_USER_TEXT_ENCODING").sort();\nwriteFileSync(process.argv[2], JSON.stringify(n));\n',
    );
    const fake = contracts.fakeCredential("anthropic-api-key", 15);
    process.env[KEY] = fake;
    process.env[PROBE_NAME] = fake;
    try {
      const read = await s6Run(scratch, (result) => [process.execPath, [stub, result]] as const);
      expect([read.exit, read.result, read.names]).toEqual([
        0,
        ["HOME", "PATH", "TMPDIR"],
        ["HOME", "PATH", "TMPDIR"],
      ]);
    } finally {
      Reflect.deleteProperty(process.env, KEY);
      Reflect.deleteProperty(process.env, PROBE_NAME);
    }
  });

  it("refuses a job past LV-03's line of 5 without rerun, before its admission, and lets a re-run through", () => {
    const admission = fixtureAdmission(tempRoot("t102g-line"));
    const lv03 = (runs: number, rerun = false): LegEvent =>
      ({ kind: "admitted", leg: "LV-03", cell: "LV-03", gate: G0, runs, rerun }) as LegEvent;
    const [j1, j2] = LV03_JOBS as [Lv03Job, Lv03Job];
    const fresh = admission.journal.events;
    const used = [...fresh, lv03(1), lv03(4)];
    const refused = lineCheck(j1, used);
    expect([
      lineCheck(j1, fresh),
      lineCheck(j2, [...fresh, lv03(1)]),
      refused?.code,
      refused?.path,
      lineCheck({ ...j1, rerun: true }, used),
      lineCheck(j1, [...fresh, lv03(1), lv03(4, true)]),
    ]).toEqual([null, null, "budget_insufficient", ["line", "LV-03"], null, null]);
  });

  it("admits a job dry over a scratch copy of the round's journal, the journal and STOP-PAID untouched", async () => {
    const [journal, stopPaid] = [sha(PATHS.journal), existsSync(PATHS.stopPaid)];
    // The round's journal in its form at T102g's base (LV-01's six ended), so the case holds at every commit.
    const base = tempRoot("t102g-round");
    await roundJournal(base);
    const scratch = tempRoot("t102g-dry");
    const from = join(base, "journal.json");
    const admission = { ...dryDeps(scratch, from), present: (n: string) => n === KEY };
    const before = admission.journal.events.length;
    const w = world("t102g-dry");
    const answer = dryAnswer(LV03_JOBS[0] as Lv03Job, admission, w);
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
      existsSync(layoutOf(w).ledger),
      sha(PATHS.journal),
      existsSync(PATHS.stopPaid),
    ]).toEqual([1, 1, "admitted", false, false, journal, stopPaid]);
  });

  it("reads each broker decision's verdict, basis and host, an unbound one as such (ruling 1 for T102g, point 1a)", () => {
    const origin = "http://127.0.0.1:4100";
    const bound = { id: "binding-1", destination: { origin } };
    const decided = (binding?: string) => ({
      kind: "egress.request.decided",
      payload: {
        mode: binding ? "route" : "tunnel",
        verdict: binding ? "permit" : "deny",
        basis: binding ? "rule" : "default_deny",
        status: binding ? 200 : 403,
        ...(binding ? { binding } : {}),
      },
    });
    const rs = [
      { kind: "secrets.bindings.bound", payload: { bindings: [bound] } },
      decided("binding-1"),
      decided(),
    ];
    expect(decisionsOf(rs)).toEqual([
      { mode: "route", verdict: "permit", basis: "rule", status: 200, host: "127.0.0.1" },
      { mode: "tunnel", verdict: "deny", basis: "default_deny", status: 403, host: "(unbound)" },
    ]);
  });

  it("gives the after-gate case a transport that refuses every request, never the job's", async () => {
    const deps = gateDeps(jobWorld(tempRoot("t102g-gate")), fixtureAdmission(tempRoot("t102g-g")));
    expect(deps.transport).not.toBe(globalThis.fetch);
    await expect(
      deps.transport("http://127.0.0.1:9/v1/messages", { method: "POST" }),
    ).rejects.toThrow(/replay/u);
  });
});
