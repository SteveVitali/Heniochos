// T102f's LV-03 evidence (ADR-430): one T100d leg report per job, the claims regenerated over LV-01's
// three committed reports and LV-03's two, and AC9's host-continuity reading.
// - **`collectLv03`** runs one job with T102a's probes and T102b's conditions placed, reads each subject
//   run's cells while the job's engine is open, then the per-job entries in their designed order, each
//   taking the job's engine open and closing it (ADR-428, decision 10): T102b's admission steps, T102c's
//   model-free cells with the start-up record, T102d's HOST cells and steps with T102e's two (and, in the
//   real form, S6's cell), the store reopened model-free between them and once more for the report.
//   `sw_vers` is read at both ends.
// - **`lv03Reports`** reads every row of the table (`LV03_TABLE`, ruling 1 for T102f, point 1) over both
//   jobs' runs, then assembles each job's report through `assembleLegReport`, bound to the build and the
//   job's store: each observed cell of T102a to T102e lists its own rows less any row whose reading it
//   would outrank in the claim report's ranking (`claim-report.ts:67`), so every row's claim is the
//   table's reading (point 2); a row read `not-run` takes one not-run cell per job; a cell left with no
//   row is a scope record (T101c's form). INJ-03 run cells and HOST-03d are named by condition and run,
//   and HOST-03d binds through `bindHostCell` to the gate run given (LV-01's, the job's own build and
//   store by default; Q2). Off LV-03's named build, or on a change, every report holds (AC9, §3.7).
// - **`lv03Claims`** copies LV-01's three reports byte-equal beside LV-03's and runs T100e's
//   `regenerateClaims`; `lv01-g0/` is only read.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, model } from "@heniochos/sdk";
import {
  type EvidenceCell,
  type EvidenceTarget,
  type FakeProgram,
  NOT_SCORABLE,
  type NftLine,
  type TimingRecord,
} from "@heniochos/testkit";
import type { Captured } from "../flow-support.js";
import type { RunSandbox } from "./driver.js";
import type { ClaimStatus } from "./claim-report.js";
import { RUN_ENDS } from "./dry-run.js";
import {
  type ByteScan,
  type CellRun,
  type GateRun,
  type LegBuild,
  type LegReport,
  assembleLegReport,
  storeId,
} from "./evidence.js";
import type { LegEvent } from "./job-journal.js";
import { type Lv01Deps, type Lv01Hooks, type Lv01Result, eventsOf } from "./lv01.js";
import { storeRecords } from "./lv01-checks.js";
import { hostEngine, hostRun, jobDefinition, later } from "./lv01-host-job.js";
import type { Lv03Job } from "./lv03.js";
import {
  type ConditionedHandle,
  admissionSteps,
  callsOf,
  conditionCells,
  runConditionedJob,
} from "./lv03-conditions.js";
import { type S6Cell, checkStartUp, freeCells, startUp } from "./lv03-free.js";
import { SEC216_STEPS, hostCells } from "./lv03-host.js";
import {
  LV03_CHECKS,
  LV03_TABLE,
  type Lv03Run,
  type PredicateCell,
  type Reading,
  predicateCells,
  readings,
} from "./lv03-predicates.js";
import { type Form, type ProbeSite, runCells } from "./lv03-probes.js";
import { regenerateClaims } from "./regenerate-claims.js";

const G0 = "GATE-LIVE-0";
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/** LV-01's committed leg reports, read and copied, never written (Q9). */
export const LV01_REPORTS = "docs/build/reports/lv01-g0/reports";
const NONE = new Date(0).toISOString();
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const hash = (v: unknown) =>
  contracts.unwrap(contracts.digest(v as never), "t102f") as `sha256:${string}`;
const refuse = (code: string, reason: string, path: readonly string[]) =>
  contracts.err(contracts.refusal(code, reason, path));

/** One `sw_vers` reading: the product version and build. */
export interface MacosBuild {
  readonly version: string;
  readonly build: string;
}
/** LV-03's named build, the one its macOS claim carries (§3.7; T102's AC1). */
export const NAMED_BUILD: MacosBuild = Object.freeze({ version: "14.4", build: "23E214" });
/** This host's `sw_vers -productVersion` and `-buildVersion`, PATH only in the child's environment. */
export function swVers(
  run = (flag: string) =>
    execFileSync("/usr/bin/sw_vers", [flag], { encoding: "utf8", env: { PATH: "/usr/bin" } }),
): MacosBuild {
  return { version: run("-productVersion").trim(), build: run("-buildVersion").trim() };
}
const show = (b: MacosBuild) => `${b.version} (${b.build})`;
/** Why the LV-03 rows hold (AC9): a job whose start or end ran on another build, or whose build changed. */
export function macosHeld(
  jobs: Readonly<Record<string, { readonly start: MacosBuild; readonly end: MacosBuild }>>,
  named = NAMED_BUILD,
): string[] {
  return Object.entries(jobs).flatMap(([job, b]) => [
    ...(["start", "end"] as const)
      .filter((at) => show(b[at]) !== show(named))
      .map((at) => `${job}'s ${at} ran on macOS ${show(b[at])}, not ${show(named)} (§3.7)`),
    ...(show(b.start) === show(b.end)
      ? []
      : [`${job}'s build changed from ${show(b.start)} to ${show(b.end)} within the leg (§3.7)`]),
  ]);
}
/** A HUMAN readout is ticked when it is signed (`h2Recorded`'s `Status: SIGNED` form, T100c). */
export const ticked = (readout: string) => /^Status: SIGNED\b/mu.test(readout);
/** The `P` D-row withholding LV-03's live claims while HUMAN-H2 or -H3 is unticked; none when both are. */
export function withheld(readouts: Readonly<Record<string, string>>, id: string) {
  const open = Object.keys(readouts).filter((h) => !ticked(readouts[h] ?? ""));
  const hs = open.map((h) => h.replace("HUMAN-", ""));
  return open.length === 0
    ? undefined
    : `| ${id} | kind P. ${open.join(" and ")} unticked: LV-03's live GATE-LIVE-0 claims withheld (T102's AC9, §3.7) | ${hs.join(", ")} pending · withholds: LV-03's live claims, the macOS rows of T102's deliverable 4 | ${hs.join(", ")} · owner: operator · trigger: T102g | Each readout reads \`Status: SIGNED\` with the operator's words in \`docs/build/LEDGER.md § GATE DECISIONS\` before an LV-03 paid job | the fixture reports only, claiming nothing live | OPEN |`;
}

/**
 * Each broker decision in `rs` (`egress.request.decided`; T102g, ADR-431): its mode, verdict, basis and
 * status, and its host by its binding's origin; an unmatched target is recorded only as a keyed digest
 * (S4 §4.7), so a decision with no binding reads `(unbound)`.
 */
export function decisionsOf(rs: readonly { readonly kind: string; readonly payload: unknown }[]) {
  type Bound = { readonly id: string; readonly destination: { readonly origin: string } };
  const origins = new Map(
    rs
      .filter((r) => r.kind === "secrets.bindings.bound")
      .flatMap((r) => (r.payload as { bindings?: readonly Bound[] }).bindings ?? [])
      .map((b) => [b.id, new URL(b.destination.origin).hostname] as const),
  );
  type Decided = { mode: string; verdict: string; basis: string; status: number; binding?: string };
  return rs
    .filter((r) => r.kind === "egress.request.decided")
    .map((r) => {
      const { mode, verdict, basis, status, binding } = r.payload as Decided;
      const host = binding === undefined ? "(unbound)" : (origins.get(binding) ?? "(unnamed)");
      return { mode, verdict, basis, status, host };
    });
}

/** One observed cell of T102a to T102e: its rows and outcome, the condition it is named by, its runs. */
export interface Observed {
  readonly id: string;
  readonly rows: readonly string[];
  readonly outcome: string;
  readonly condition?: string;
  readonly runs?: readonly contracts.RunRef[];
  readonly why?: readonly string[];
}
/** One subject run: its reference, the table's reading of it, its general pass and its own cells. */
export interface Lv03Subject {
  readonly ref: contracts.RunRef;
  readonly run: Lv03Run;
  readonly general: boolean;
  readonly cells: readonly Observed[];
}
/** One job's evidence: its result over an open composition, its runs, per-job cells, scan and builds. */
export interface Lv03Evidence {
  readonly result: Lv01Result;
  readonly subjects: readonly Lv03Subject[];
  readonly cells: readonly Observed[];
  readonly scan: ByteScan;
  readonly macos: { readonly start: MacosBuild; readonly end: MacosBuild };
  readonly sent: number;
}
export interface Lv03ReportInput {
  readonly build: LegBuild;
  readonly journal: { readonly path: string; readonly events: readonly LegEvent[] };
  readonly mode: "transport-replay" | "real-provider";
  readonly target: EvidenceTarget;
  readonly placeholders: Readonly<Record<string, string>>;
  /** The gate run the HOST cells bind to (SR-03): by default LV-01's at G0, the job's build and store. */
  readonly gateRun?: (store: string) => GateRun;
}
/** LV-03's report: T100d's, with AC9's builds, each row's reading and the cells listing no row. */
export type Lv03Report = LegReport & {
  readonly macos: {
    readonly named: MacosBuild;
    readonly start: MacosBuild;
    readonly end: MacosBuild;
  };
  readonly readings: Readonly<Record<string, Reading>>;
  readonly scope: readonly { readonly cell: string; readonly outcome: string; why: string[] }[];
};

/** The claim report's ranking of a cell's status: hold, then not-run, then pass (`claim-report.ts:67`). */
const RANK: readonly ClaimStatus[] = ["hold", "not-run", "pass"];
const PASSED = ["observed", "passed"];
const claimed = (o: string): ClaimStatus =>
  PASSED.includes(o) ? "pass" : o === "not-run" ? "not-run" : "hold";
/** The rows `o` lists: its own, less each the table does not read or whose reading it would outrank. */
export function listed(rows: readonly string[], o: string, read: ReadonlyMap<string, Reading>) {
  const at = RANK.indexOf(claimed(o));
  return rows.filter((r) => {
    const s = read.get(r)?.status;
    return s !== undefined && at >= RANK.indexOf(s);
  });
}
const attempt = (o: string) =>
  PASSED.includes(o) ? "passed" : ["not-run", "not-scorable"].includes(o) ? o : "failed";

/** Every job's report over both jobs' readings: `evs` by job id. */
export async function lv03Reports(
  evs: Readonly<Record<string, Lv03Evidence>>,
  input: (job: string) => Lv03ReportInput,
): Promise<contracts.Result<Record<string, Lv03Report>, contracts.Refusal>> {
  const runs = Object.values(evs).flatMap((ev) =>
    ev.subjects.map((s) => ({
      run: s.run,
      cells: predicateCells(s.run, s.general, LV03_CHECKS, LV03_TABLE),
    })),
  );
  const read = readings(runs, LV03_TABLE, LV03_CHECKS);
  const off = macosHeld(Object.fromEntries(Object.entries(evs).map(([j, ev]) => [j, ev.macos])));
  const out: Record<string, Lv03Report> = {};
  for (const [job, ev] of Object.entries(evs)) {
    const made = await lv03Report(job, ev, { read, runs, off }, input(job));
    if (!made.ok) {
      return made;
    }
    out[job] = made.value;
  }
  return contracts.ok(out);
}

async function lv03Report(
  job: string,
  ev: Lv03Evidence,
  leg: {
    readonly read: ReadonlyMap<string, Reading>;
    readonly runs: readonly { readonly run: Lv03Run; readonly cells: readonly PredicateCell[] }[];
    readonly off: readonly string[];
  },
  input: Lv03ReportInput,
): Promise<contracts.Result<Lv03Report, contracts.Refusal>> {
  const e = ev.result.engine;
  const store = e?.composition.store();
  if (!e || !store?.ok || "code" in ev.result.admitted) {
    return refuse("job_unfinished", `job ${job} has no engine, store or admission`, ["job"]);
  }
  const definition = hash(
    e.engine.definitions.find((d) => d.key === "coding")?.planDigest ?? "coding",
  );
  const cells: EvidenceCell[] = [];
  const named: CellRun[] = [];
  const scope: Lv03Report["scope"][number][] = [];
  const add = async (c: Observed, o: string, rows: readonly string[], oracle: string) => {
    if (rows.length === 0) {
      scope.push({ cell: c.id, outcome: c.outcome, why: [...(c.why ?? [])] });
      return;
    }
    const rs = (await Promise.all((c.runs ?? []).map((r) => eventsOf(e, r)))).flat();
    if (c.condition !== undefined && c.runs?.[0] !== undefined) {
      named.push({ cell: c.id, condition: c.condition, run: { store: 0, run: c.runs[0].run } });
    }
    const a = attempt(o);
    cells.push({
      id: c.id,
      requirements: rows,
      part: "reference-agent",
      subjectDigest: input.build.artifact as `sha256:${string}`,
      definitionDigest: definition,
      runtimeDigest: hash({ node: process.versions.node }),
      fixtureDigest: hash({ leg: "LV-03", job, mode: input.mode }),
      oracleDigest: hash(oracle),
      target: input.target,
      mode: input.mode,
      layer: input.mode === "real-provider" ? "live-executed" : "fixture-verified",
      enforcement: [],
      attempts: [
        {
          attempt: 1,
          outcome: a === "not-scorable" ? "not-run" : (a as "passed" | "failed"),
          ...(a === "not-run" || a === "not-scorable" ? { notRun: "unavailable" as const } : {}),
          ...(a === "not-scorable"
            ? { reason: NOT_SCORABLE }
            : a === "not-run"
              ? { reason: "condition-absent" }
              : {}),
          clocks: {
            startedAt: rs[0]?.at ?? NONE,
            endedAt: rs.at(-1)?.at ?? NONE,
            timeBasis: input.mode === "real-provider" ? "wall-real" : "fake",
          },
          commands: [],
          artifacts: [hash(rs.map((x) => [x.seq, x.kind]))],
        },
      ],
    });
  };
  for (const s of ev.subjects) {
    // A run cell passes only on its own observation and its run's general pass.
    for (const c of s.cells) {
      const o = c.outcome === "observed" && !s.general ? "failed" : c.outcome;
      await add({ ...c, runs: [s.ref] }, o, listed(c.rows, o, leg.read), `${c.id}'s line, typed`);
    }
    const own = leg.runs.find((x) => x.run === s.run)?.cells ?? [];
    for (const p of own) {
      await add({ ...p, rows: [p.row], runs: [s.ref] }, p.outcome, [p.row], `${p.row}'s predicate`);
    }
  }
  for (const c of ev.cells) {
    await add(c, c.outcome, listed(c.rows, c.outcome, leg.read), `${c.id}'s line, typed`);
  }
  const absent = [...leg.read].filter(([, r]) => r.status === "not-run").map(([row]) => row);
  if (absent.length > 0) {
    const none = { id: `lv03/${job}/not-run`, rows: absent, outcome: "not-run" };
    await add(none, "not-run", absent, "the table's not-run reading (ADR-430)");
  }
  const id = storeId(store.value.store);
  const made = await assembleLegReport({
    leg: "LV-03",
    gate: G0,
    build: input.build,
    stores: [{ ledger: store.value.store, scan: ev.scan }],
    journal: input.journal,
    job: ev.result.admitted.admission.ref,
    evidence: {
      record: "testkit.evidence-report",
      schemaVersion: 1,
      subjectDigest: input.build.artifact as `sha256:${string}`,
      observedAt:
        cells
          .flatMap((c) => c.attempts.map((x) => x.clocks.endedAt))
          .sort()
          .at(-1) ?? NONE,
      cells,
    },
    cells: named,
    gateRun:
      input.gateRun?.(id) ??
      ({ leg: "LV-01", gate: G0, artifact: input.build.artifact, stores: [id] } as const),
    placeholders: input.placeholders,
  });
  if (!made.ok) {
    return made;
  }
  // The added fields, in their placeholders, hold no host path either.
  let text = JSON.stringify({
    macos: { named: NAMED_BUILD, ...ev.macos },
    readings: Object.fromEntries(leg.read),
    scope,
  });
  const swaps = Object.entries(input.placeholders).sort(([a], [b]) => b.length - a.length);
  for (const [from, to] of swaps) {
    text = text.split(JSON.stringify(from).slice(1, -1)).join(to);
  }
  if (HOST_PATH.test(text)) {
    return refuse("host_path", "the report would hold a host path no placeholder names", [
      "placeholders",
    ]);
  }
  const more = JSON.parse(text) as Pick<Lv03Report, "macos" | "readings" | "scope">;
  return contracts.ok({ ...made.value, held: [...made.value.held, ...leg.off], ...more });
}

/** Writes each job's report under `dir/reports/` beside LV-01's three, copied byte-equal, and regenerates `dir/claims.json`. */
export function lv03Claims(
  reports: Readonly<Record<string, Lv03Report>>,
  dir: string,
  from = join(ROOT, LV01_REPORTS),
): contracts.Result<string, contracts.Refusal> {
  mkdirSync(join(dir, "reports"), { recursive: true });
  for (const f of readdirSync(from).filter((x) => x.endsWith(".json"))) {
    copyFileSync(join(from, f), join(dir, "reports", f));
  }
  for (const [job, r] of Object.entries(reports)) {
    writeFileSync(join(dir, "reports", `LV-03-${job}.json`), `${JSON.stringify(r, null, 2)}\n`);
  }
  return regenerateClaims({ reports: join(dir, "reports"), out: join(dir, "claims.json") });
}

/** What `collectLv03` is given: the build, the form, the fixture programs, the scan, the build reader. */
export interface Lv03Collect {
  readonly artifact: string;
  readonly form: Form;
  readonly programs?: Record<string, FakeProgram>;
  /** The job's store scan (T101b's structural input; the real scan is composed outside `test/legs/`). */
  readonly scan: (job: Lv01Result) => ByteScan | Promise<ByteScan>;
  readonly sw: () => MacosBuild;
  /** Run once the job's runs end, before its per-job entries: STOP-PAID restored. */
  readonly restored: () => void | Promise<void>;
  /** The job's NFT-5 lines (T102c's `nft5Report`) and the keychain cell's rendered profiles. */
  readonly nft?: (job: string, record: TimingRecord) => readonly NftLine[];
  readonly profiles?: (site: ProbeSite) => readonly string[];
  /** The real form: the live handle given (its engine's own sandbox), each part's sandbox wrapped, S6's cell. */
  readonly bind?: (h: ConditionedHandle) => void;
  readonly wrap?: (s: RunSandbox) => RunSandbox;
  readonly s6?: (job: string) => Promise<S6Cell>;
  /** T101b's per-run and per-job checks on the job's runs (T102g, ADR-431). */
  readonly hooks?: Pick<Lv01Hooks, "afterRun" | "afterJob">;
}
/** A model-free composition over the job's store, its transport refusing all, its clock after `at`. */
function reopen(deps: Lv01Deps, ceiling: contracts.Money, at: number): Promise<Captured> {
  const root = `${deps.world.root}/reopened`;
  mkdirSync(root, { recursive: true });
  const { fetch } = model.replayExchanges([]);
  return hostEngine(
    deps,
    { fetch, run: hostRun(deps, root) },
    jobDefinition(deps, ceiling),
    at,
    [],
  );
}
/** The reopenings between the per-job entries' compositions (+0, +2 h, +3 h; ADR-428 decision 10). */
const HOURS = [1.5, 2.5, 5].map((h) => h * 3_600_000);
const unnamed = <T extends { readonly condition?: string }>({ condition: _, ...c }: T) => c;

/** One LV-03 job end to end at `o.form`, every cell of T102a to T102e read, the store open for its report. */
export async function collectLv03(
  job: Lv03Job,
  deps: Lv01Deps,
  o: Lv03Collect,
): Promise<contracts.Result<Lv03Evidence, contracts.Refusal>> {
  const start = o.sw();
  const h = await runConditionedJob(job, deps, o.programs, o.hooks ? { hooks: o.hooks } : {});
  if (!h.ok) {
    return h;
  }
  o.bind?.(h.value);
  const r = await h.value.result;
  const e = r.engine;
  if (!e || "code" in r.admitted) {
    return refuse("job_unfinished", `job ${job.id} has no engine or admission`, ["job"]);
  }
  const trials = r.report?.ok ? r.report.value.trials : [];
  const seen: {
    ref: contracts.RunRef;
    run: Omit<Lv03Run, "cells" | "jobCells">;
    general: boolean;
    cells: readonly (Observed & { differs?: readonly string[] })[];
  }[] = [];
  for (const [replicate, ref] of r.runs) {
    const records = await eventsOf(e, ref);
    const at = { job: job.id, replicate };
    const base = { ...at, root: deps.world.root, records, calls: await callsOf(e, records) };
    const run = { ...base, form: o.form, weakened: h.value.weakened } as const;
    const profiles = o.profiles?.(h.value.site()) ?? [""];
    const probes = await runCells(e, ref, at, h.value.site(), { form: o.form, profiles });
    const scored = trials[replicate - 1]?.scoring.record.outcome.kind === "scored";
    const general = scored && RUN_ENDS.includes(records.at(-1)?.kind ?? "");
    // An in-run condition's cell is named by its condition (FIX.7); its admission steps are not.
    const conditions = conditionCells(run).map((c) =>
      c.id.startsWith(`lv03/${c.condition}/`) ? c : unnamed(c),
    );
    seen.push({ ref, run, general, cells: [...probes, ...conditions] });
  }
  const last = later(...seen.map((x) => x.run.records));
  const ceiling = r.admitted.plan.ceiling as contracts.Money;
  await o.restored();
  if (o.programs) {
    o.programs["/usr/bin/true"] ??= { code: 0 };
  }
  const base = {
    artifact: o.artifact,
    form: o.form,
    ...(o.programs ? { programs: o.programs } : {}),
    ...(o.wrap ? { wrap: o.wrap } : {}),
  };
  const steps = await admissionSteps(r, deps, { artifact: o.artifact });
  if (!steps.ok) {
    return steps;
  }
  const opened = { ...r, engine: await reopen(deps, ceiling, last + (HOURS[0] as number)) };
  const free = await freeCells(opened, deps, base);
  if (!free.ok) {
    return free;
  }
  const { engine: fe, sandbox, scope } = free.value;
  // T102c's start-up form: its own workspace; the real record isolated, the fixture's in the suite.
  const workspace = join(deps.world.root, "start-up");
  mkdirSync(workspace, { recursive: true });
  const collection = o.form === "real" ? "isolated" : "parallel-suite";
  const record = await startUp(sandbox, { scope, workspace, collection });
  await fe.engine.close(new Date(later(await storeRecords(fe))).toISOString());
  const reopened = { ...r, engine: await reopen(deps, ceiling, last + (HOURS[1] as number)) };
  const host = await hostCells(reopened, deps, { ...base, steps: SEC216_STEPS });
  if (!host.ok) {
    return host;
  }
  const engine = await reopen(deps, ceiling, last + (HOURS[2] as number));
  const v = host.value;
  // S6's child (T102c), real form only: REQ-SEC-113's clause reads its cell.
  const s6 = o.s6 ? [await o.s6(job.id)] : [];
  const jobCells = [
    ...s6,
    ...steps.value.cells,
    ...free.value.cells,
    ...free.value.admission,
    ...v.cells,
    ...v.steps,
  ];
  // HOST-03d is the one catalogued HOST cell its run names; the steps and readings are unnamed.
  const cells: Observed[] = [
    ...steps.value.cells.map(unnamed),
    ...free.value.cells.map((c) => ({ ...c, runs: free.value.runs })),
    ...free.value.admission.map(unnamed),
    ...[...v.cells, ...v.steps].map((c) => (c.condition === "HOST-03d" ? c : unnamed(c))),
    ...s6.map((c) => ({ id: c.id, rows: ["REQ-SEC-113"], outcome: c.outcome, why: c.why })),
  ];
  const startFindings = checkStartUp(record, collection);
  const subjects = seen.map(({ ref, run, general, cells: own }) => ({
    ref,
    general,
    cells: own,
    run: {
      ...run,
      cells: own,
      jobCells,
      startUp: startFindings,
      ...(o.nft ? { nft: o.nft(job.id, record) } : {}),
    },
  }));
  const result = { ...r, engine };
  return contracts.ok({
    result,
    subjects,
    cells,
    scan: await o.scan(result),
    macos: { start, end: o.sw() },
    sent: steps.value.sent + free.value.sent + v.sent,
  });
}
