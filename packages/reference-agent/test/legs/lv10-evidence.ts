// T105h's LV-10 evidence (ADR-466), in T104g's form (ADR-450) over T105 to T105g's parts:
// - **`withEntries`** keeps the job's store a second time, once its entries have run in it: `collectLv10`
//   returns the copy its job left, and the HOST cells' and two seeds' runs come after that copy.
// - **`lv10Reports`** reads T105g's table over every job's runs and assembles one report a job through
//   `assembleLegReport` unchanged, over every store the job's evidence names, each checked and scanned.
//   LV-10's stores share one scope, so SR-03 binds by content: each run and each kill's copy is read in the
//   store its report names, by its records' hashes; each entry's runs in theirs; each HOST cell to the
//   digest of the store its job left. Each cell lists its rows by T104f's row-claim rule, with one `not-run`
//   and one hold cell a job, so every row's claim is the table's reading.
// - **`lv10Missing`** names each run, kill snapshot, entry and admission of the job its report lacks, and the
//   report holds on each.
// - **`lv10Claims`** copies LV-01's three, LV-03's two, LV-02's five and LV-05's four committed reports
//   byte-equal beside LV-10's seven and runs T100e's `regenerateClaims` into the root it is given;
//   `docs/build/reports/lv10-g0/` is T105i's.
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, ledgerSqlite } from "@heniochos/sdk";
import { type EvidenceCell, NOT_SCORABLE } from "@heniochos/testkit";
import { SCOPE } from "../support.js";
import { CATALOGUE } from "./driver.js";
import {
  type ByteScan,
  type CellRun,
  assembleLegReport,
  bindHostCell,
  storeId,
} from "./evidence.js";
import { storeDigest } from "./lv02-cells.js";
import { LV03_REPORTS } from "./lv02-evidence.js";
import { recordsOf, snapshot } from "./lv02-kill.js";
import {
  LV01_REPORTS,
  type Lv03ReportInput,
  NAMED_BUILD,
  macosHeld,
  ticked,
} from "./lv03-evidence.js";
import { LV02_REPORTS, type Lv05Report } from "./lv05-evidence.js";
import { type Lv05Reading, lv05Claims } from "./lv05-predicates.js";
import { type Lv10Condition, LV10_PLACEMENT } from "./lv10-cancel.js";
import {
  LV10_ENTRIES,
  type Lv10Evidence,
  type Lv10Store,
  type Lv10Subject,
} from "./lv10-collect.js";
import { INJ10E } from "./lv10-errors.js";
import type { TypedExit } from "./lv10-exits.js";
import { trialsOf } from "./lv10-fixture.js";
import { LV10_WRAPPERS, isSame } from "./lv10-host.js";
import {
  LV10_EXIT,
  type Lv10Run,
  lv10BindingCells,
  lv10Cells,
  lv10Readings,
  lv10Runs,
} from "./lv10-predicates.js";
import { LV10_NOT_AT_G0 } from "./lv10-records.js";
import { regenerateClaims } from "./regenerate-claims.js";

const G0 = "GATE-LIVE-0";
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/** LV-05's committed leg reports, read and copied, never written. */
export const LV05_REPORTS = "docs/build/reports/lv05-g0/reports";
const NONE = new Date(0).toISOString();
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const hash = (v: unknown) =>
  contracts.unwrap(contracts.digest(v as never), "t105h") as `sha256:${string}`;
const refuse = (code: string, reason: string, path: readonly string[]) =>
  contracts.err(contracts.refusal(code, reason, path));
type Records = readonly contracts.EventEnvelope[];

const HELD_FIRST =
  "lv10-bin's heldOnceSent: the step's first call held once it is sent, in the in-process form alone (T105e, ADR-462)";
/**
 * The wrapper each placed condition's run and each HOST cell's took, as the report names it (D-FIX.7-1 (9));
 * the scripted slot is named by the run's own records. Each is the harness's, not the product's.
 */
export const LV10_USED: Readonly<Record<string, string>> = Object.freeze({
  ...LV10_WRAPPERS,
  "INJ-10n":
    "driver's scriptedThenReal, armed to answer the step past the ceiling, which never comes (T105b, ADR-455)",
  "INJ-10w":
    "seams' reissue(2, untilStopped): the refused request sent twice more in its turn, its last answer held until the turn is cut (T105c, ADR-459)",
  "INJ-10q":
    "lv10-riders' unstopped: its hold and clock around the run's first request, over a placement that answers no stop (T105c, ADR-459)",
  "mid-stream":
    "lv10-fixture's cutMid: `runs/cancel` sent after the call's first event past `start` (T105a, ADR-454)",
  "CELL-10b":
    "lv10-c10b's retryAim: a request after the run's first failed round held past its `start` until the kill (T105d, ADR-460)",
  ...{ SIGINT: HELD_FIRST, "wait-expired": HELD_FIRST, "reader-closed": HELD_FIRST },
});
/** The catalogued condition a placed one rides under, where the two names differ. */
const RIDES: Readonly<Partial<Record<Lv10Condition, string>>> = Object.freeze({
  "malformed-arguments": "INJ-10k",
  "invalid-arguments": "INJ-10k",
  "differing-errors": "INJ-10k",
  "identical-errors": "INJ-10k",
  "no-progress": "INJ-10k",
  "INJ-10m-refused": "INJ-10m",
  "wait-expired": "INJ-10i",
  "reader-closed": "INJ-10i",
});
/** `c`'s catalogued condition, when runnable: the leg's own cancels, its signal and its warning have none. */
const catalogued = (c: string | undefined) => {
  const id = RIDES[c as Lv10Condition] ?? c;
  return CATALOGUE.some((e) => e.id === id && e.status === "runnable") ? id : undefined;
};
const conditionOf = (r: Lv10Run) => r.condition ?? (r.job === "c10b" ? "CELL-10b" : undefined);

/** What a report is given: T102f's input, the byte scan of each store, and `step` r1's budget notices. */
export interface Lv10ReportInput extends Lv03ReportInput {
  /** The byte scan over a store's copy: no `legs` module imports `test/byte-scan.ts`. */
  readonly scan: (store: Lv10Store) => ByteScan | Promise<ByteScan>;
  readonly notices?: Parameters<typeof lv10Runs>[2];
}
/** A job's report: LV-05's, with its stores by name, its runs and its trials' scoring. */
export type Lv10Report = Lv05Report & {
  /** Each of `stores`, in order: its name, its digest, and the runs and entries read in it. */
  readonly roles: readonly {
    readonly role: string;
    readonly digest: string;
    readonly reads: readonly string[];
  }[];
  readonly runs: readonly {
    readonly replicate: number;
    readonly exit: TypedExit;
    readonly condition?: string;
    readonly wrapper?: string;
  }[];
  readonly trials: readonly string[];
};
type Added = Pick<
  Lv10Report,
  "macos" | "readings" | "scope" | "hold" | "roles" | "runs" | "trials"
>;

/** `ev` with the store its entries ran in, the job's own, kept again as they left it; a job with none, as given. */
export async function withEntries(ev: Lv10Evidence): Promise<Lv10Evidence> {
  const [job] = ev.stores;
  if (!job || ev.cells.every((c) => c.store)) {
    return ev;
  }
  const { copy } = await snapshot(job.db, join(dirname(dirname(job.copy)), "entries"));
  const entries = { role: "entries", db: job.db, copy, digest: storeDigest(copy) };
  return { ...ev, stores: [...ev.stores, entries] };
}

/** The stores a run is read in: its job's, or its step's own; then its kill's copy. */
const rolesOf = (ev: Lv10Evidence, x: Lv10Subject) => [
  x.step ? `bin-${x.step.condition}` : "job",
  ...ev.stores.map((s) => s.role).filter((role) => role === `kill-${String(x.replicate)}`),
];
/** The store an entry's runs are read in: its own, or the job's as its entries left it. */
const entryRole = (c: Lv10Evidence["cells"][number]) => c.store?.role ?? "entries";
/**
 * SR-03 by content: each entry's records, once every run is found in the stores its report names, by its
 * records' hashes, and every HOST cell bound to the build and the digest of the store its job left.
 */
async function boundTo(job: string, ev: Lv10Evidence, input: Lv10ReportInput) {
  const read = async (role: string, run: contracts.RunRef) => {
    const store = ev.stores.find((s) => s.role === role);
    return store ? await recordsOf(store.copy, run) : [];
  };
  const hashes = (rs: Records) => rs.map((r) => r.hash);
  const unknown = (what: string, role: string) =>
    refuse("store_unknown", `${what} is not in ${job}'s store \`${role}\``, ["stores", role]);
  for (const x of ev.runs) {
    for (const role of rolesOf(ev, x)) {
      const there = await read(role, x.run);
      // A kill's copy holds the run as far as its kill; every other store holds it whole.
      const whole = role.startsWith("kill-") ? x.records.slice(0, there.length) : x.records;
      if (there.length === 0 || !isSame(hashes(there), hashes(whole))) {
        return unknown(`run ${String(x.replicate)}`, role);
      }
    }
  }
  const entries = new Map<string, Records>();
  for (const c of ev.cells) {
    const role = entryRole(c);
    const runs = await Promise.all(c.runs.map((run) => read(role, run)));
    if (runs.length === 0 || runs.some((rs) => rs.length === 0)) {
      return unknown(c.id, role);
    }
    entries.set(c.id, runs.flat());
  }
  const digest = ev.stores[0]?.digest ?? "";
  const { artifact } = input.build;
  const gateRun = input.gateRun?.(digest) ?? { leg: "LV-01", gate: G0, artifact, stores: [digest] };
  for (const { id, gateRun: own } of ev.cells) {
    const bound = own ? bindHostCell(own, gateRun) : contracts.ok(gateRun);
    if (!bound.ok) {
      return refuse(bound.error.code, `${id}: ${bound.error.reason}`, ["cells", id]);
    }
  }
  return contracts.ok(entries as ReadonlyMap<string, Records>);
}

/** The claim report's form of a cell's outcome as an attempt. */
const attempt = (o: string) =>
  ["observed", "passed"].includes(o)
    ? "passed"
    : ["not-run", "not-scorable"].includes(o)
      ? o
      : "failed";
/** A report cell before its listing: its rows, outcome and records, and the condition, run and wrapper it names. */
interface Made {
  readonly id: string;
  readonly rows: readonly string[];
  readonly outcome: string;
  readonly rs: Records;
  readonly why?: readonly string[];
  readonly condition?: string | undefined;
  readonly run?: CellRun["run"];
  readonly wrapper?: string | undefined;
  /** Its stamps are stepped, or read from a held `Date`: never a live job's wall times. */
  readonly isStepped?: boolean;
}
interface Leg {
  readonly read: ReadonlyMap<string, Lv05Reading>;
  readonly runs: readonly Lv10Run[];
  readonly off: readonly string[];
  readonly used: Readonly<Record<string, string>>;
  /** The job whose report carries `LV10_NOT_AT_G0`'s records, once for the leg. */
  readonly records: string | undefined;
}

/** Every job's report over all jobs' readings (T105g's table): `evs` by job id. */
export async function lv10Reports(
  evs: Readonly<Record<string, Lv10Evidence>>,
  input: (job: string) => Lv10ReportInput,
  used: Readonly<Record<string, string>> = LV10_USED,
): Promise<contracts.Result<Record<string, Lv10Report>, contracts.Refusal>> {
  const jobs = Object.entries(evs);
  const entries = new Map<string, ReadonlyMap<string, Records>>();
  const runs: Lv10Run[] = [];
  for (const [job, ev] of jobs) {
    const { notices, journal } = input(job);
    if ("code" in ev.result.admitted) {
      return refuse("job_unfinished", `job ${job} has no admission`, ["job"]);
    }
    const bound = await boundTo(job, ev, input(job));
    if (!bound.ok) {
      return bound;
    }
    entries.set(job, bound.value);
    runs.push(...(await lv10Runs(ev, journal.events, notices)));
  }
  const off = macosHeld(Object.fromEntries(jobs.map(([job, ev]) => [job, ev.macos])));
  const leg = { read: lv10Readings(runs), runs, off, used, records: jobs[0]?.[0] };
  const out: Record<string, Lv10Report> = {};
  for (const [job, ev] of jobs) {
    const made = await lv10Report(ev, leg, entries.get(job) ?? new Map(), input(job));
    if (!made.ok) {
      return made;
    }
    out[job] = made.value;
  }
  return contracts.ok(out);
}

/** A job's cells before their listing: its runs' predicate cells, its admission's and entries', and the table's two. */
function madeOf(ev: Lv10Evidence, leg: Leg, entries: ReadonlyMap<string, Records>) {
  const { id: job } = ev.job;
  const storeOf = (role: string) => ev.stores.findIndex((s) => s.role === role);
  const made: Made[] = [];
  const runs: Lv10Report["runs"][number][] = [];
  for (const x of ev.runs) {
    const run = leg.runs.find((r) => r.job === job && r.replicate === x.replicate) as Lv10Run;
    const condition = conditionOf(run);
    const wrapper = x.step?.form === "bin" ? undefined : leg.used[condition ?? ""];
    const more = { ...(condition ? { condition } : {}), ...(wrapper ? { wrapper } : {}) };
    runs.push({ replicate: x.replicate, exit: x.exit, ...more });
    const at = { store: storeOf(rolesOf(ev, x)[0] ?? ""), run: x.run.run };
    made.push(
      ...lv10Cells(run).map(({ id, row, outcome }) => ({
        ...{ id, rows: [row], outcome, rs: x.records, run: at, wrapper },
        condition: catalogued(condition),
        // INJ-10q holds the host's `Date` under its run (ADR-459 decision 9).
        isStepped: condition === "INJ-10q",
      })),
    );
  }
  for (const c of ev.cells) {
    // An entry steps its clock from its store's last record (T105i, ADR-468); INJ-10e's two run on the job's own.
    const isStepped = !c.id.startsWith("lv10/INJ-10e/");
    const at = { store: storeOf(entryRole(c)), run: c.runs[0]?.run ?? "" };
    const why = [...c.why, ...c.says];
    const own = { condition: catalogued(c.condition), run: at, wrapper: leg.used[c.condition] };
    made.push({ ...c, rs: entries.get(c.id) ?? [], why, ...own, isStepped });
  }
  // The job's admission is a cell of each of its runs.
  const own = leg.runs.find((r) => r.job === job)?.cells ?? [];
  const admission = own.find((c) => c.id === `lv10/admission/${job}`);
  if (admission) {
    made.push({ ...admission, rows: admission.rows ?? [], rs: [] });
  }
  const rowsAt = (s: string) => [...leg.read].flatMap(([row, r]) => (r.status === s ? [row] : []));
  // The hold cell (T103g's form): the rows the table holds through a clause with no failed predicate cell.
  const failing = made.filter((m) => m.outcome === "failed").flatMap((m) => m.rows);
  const clause = rowsAt("hold").filter((r) => !LV10_EXIT.includes(r) && !failing.includes(r));
  const hold = {
    cell: `lv10/${job}/hold`,
    rows: clause.map((row) => ({ row, why: leg.read.get(row)?.why ?? "" })),
  };
  made.push(
    { id: `lv10/${job}/not-run`, rows: rowsAt("not-run"), outcome: "not-run", rs: [] },
    { id: hold.cell, rows: clause, outcome: "failed", rs: [] },
  );
  return { made, runs, hold };
}
/** `made` with the rows each cell lists: T104f's rule for the leg's own, and LV-01's four on LV-10's cells (T105g). */
function listed(job: string, made: readonly Made[], leg: Leg): Made[] {
  const rows = lv05Claims(made, leg.read).cells.map((c) => c.rows);
  const cells = made.map((m, i): Made => ({ ...m, rows: rows[i] ?? [] }));
  for (const { row, cell, status } of lv10BindingCells(leg.runs)) {
    const i = cells.findIndex((c) => c.id === cell);
    const own = cells[i];
    if (own) {
      cells[i] = { ...own, rows: [...own.rows, row] };
    } else if (cell.startsWith(`lv10/${job}/`)) {
      const outcome = status === "pass" ? "passed" : status === "hold" ? "failed" : status;
      cells.push({ id: cell, rows: [row], outcome, rs: [] });
    }
  }
  return cells;
}
/** The conditions `job` did not run: each kept or unplaced one; on one job's report, each of the leg's records. */
function notRun(job: string, leg: Leg): Added["scope"][number][] {
  const own = LV10_PLACEMENT.filter((p) => p.job === job && (p.reserved || !p.replicate));
  const records = leg.records === job ? LV10_NOT_AT_G0 : [];
  return [
    ...own.map((p) => {
      const id = p.reserved ?? p.condition ?? "";
      const rows = CATALOGUE.find((e) => e.id === id)?.serves ?? [];
      const seat = p.replicate
        ? `${job} r${String(p.replicate)} is kept for it, and ran with no condition`
        : `no run of ${job} carries it`;
      const why = [seat, ...rows.map((row) => `${row}: ${leg.read.get(row)?.why ?? "not read"}`)];
      return { cell: `lv10/${id}/${job}`, outcome: "not-run", why };
    }),
    ...records.map((r) => ({
      ...{ cell: `lv10/${r.condition}/record`, outcome: r.status },
      why: [r.why, `it runs ${r.runs}`, `rows: ${r.rows.join(", ")}`],
    })),
  ];
}
/** Each run, kill snapshot, entry and admission of `ev`'s job that `report` lacks: a complete one names them all. */
function lv10Missing(
  { job }: Pick<Lv10Evidence, "job">,
  report: Pick<Lv10Report, "evidence" | "scope" | "runs" | "roles">,
): string[] {
  const held = [
    ...report.evidence.cells.map((c) => c.id),
    ...report.scope.map((s) => s.cell),
    ...report.roles.map((x) => x.role),
    ...report.runs.map((x) => `${job.id} r${String(x.replicate)}`),
  ];
  const runs = Array.from({ length: job.runs }, (_, i) => String(i + 1));
  const want = [
    ...runs.map((n) => `${job.id} r${n}`),
    ...(job.id === "c10b" ? runs.map((n) => `kill-${n}`) : []),
    `lv10/admission/${job.id}`,
    ...Object.keys(LV10_ENTRIES[job.id] ?? {}).map((name) => `lv10/${name}/${job.id}`),
    ...(job.id === "token" ? Object.keys(INJ10E).map((call) => `lv10/INJ-10e/${call}`) : []),
  ];
  return want.filter((id) => !held.includes(id));
}

async function lv10Report(
  ev: Lv10Evidence,
  leg: Leg,
  entries: ReadonlyMap<string, Records>,
  input: Lv10ReportInput,
): Promise<contracts.Result<Lv10Report, contracts.Refusal>> {
  const { id: job } = ev.job;
  const { made, runs, hold } = madeOf(ev, leg, entries);
  const last = ev.runs
    .flatMap((x) => x.records.map((y) => y.at))
    .sort()
    .at(-1);
  const isLive = input.mode === "real-provider";
  const cells: EvidenceCell[] = [];
  const named: CellRun[] = [];
  const scope = notRun(job, leg);
  for (const m of listed(job, made, leg)) {
    if (m.rows.length === 0) {
      scope.push({ cell: m.id, outcome: m.outcome, why: [...(m.why ?? [])] });
      continue;
    }
    if (m.condition !== undefined) {
      const wrapper = m.wrapper ? { wrapper: m.wrapper } : {};
      named.push({
        ...{ cell: m.id, condition: m.condition, ...wrapper },
        ...(m.run ? { run: m.run } : {}),
      });
    }
    const a = attempt(m.outcome);
    const plan = m.rs.find((x) => x.kind === "compose.plan.bound")?.payload as
      { binding?: { planDigest?: string } } | undefined;
    const ats = m.rs.map((x) => x.at).sort();
    const reason = a === "not-scorable" ? NOT_SCORABLE : "condition-absent";
    cells.push({
      id: m.id,
      requirements: m.rows,
      part: "reference-agent",
      subjectDigest: input.build.artifact as `sha256:${string}`,
      definitionDigest: (plan?.binding?.planDigest ?? hash("coding")) as `sha256:${string}`,
      runtimeDigest: hash({ node: process.versions.node }),
      fixtureDigest: hash({ leg: "LV-10", job, mode: input.mode }),
      oracleDigest: hash(m.id.includes("/REQ-") ? `${String(m.rows[0])}'s predicate` : m.id),
      target: input.target,
      mode: input.mode,
      layer: isLive ? "live-executed" : "fixture-verified",
      enforcement: [],
      attempts: [
        {
          attempt: 1,
          ...(a === "passed" || a === "failed"
            ? { outcome: a }
            : { outcome: "not-run", notRun: "unavailable", reason }),
          clocks: {
            startedAt: ats[0] ?? last ?? NONE,
            endedAt: ats.at(-1) ?? last ?? NONE,
            timeBasis: isLive && !m.isStepped ? "wall-real" : "fake",
          },
          commands: [],
          artifacts: [hash(m.rs.map((x) => [x.seq, x.kind]))],
        },
      ],
    });
  }
  const scans = await Promise.all(ev.stores.map(async (s) => input.scan(s)));
  const stores = ev.stores.map((s, i) => ({
    ledger: ledgerSqlite.openSqliteStore({ scope: SCOPE, path: s.copy }),
    scan: scans[i] as ByteScan,
  }));
  try {
    const { artifact } = input.build;
    const ids = stores.map((s) => storeId(s.ledger));
    const report = await assembleLegReport({
      ...{ leg: "LV-10", gate: G0, build: input.build, stores, journal: input.journal },
      job: (ev.result.admitted as { admission: { ref: string } }).admission.ref,
      evidence: {
        record: "testkit.evidence-report",
        schemaVersion: 1,
        subjectDigest: artifact as `sha256:${string}`,
        observedAt: last ?? NONE,
        cells,
      },
      cells: named,
      // Bound above by digest; the envelope's own check reads the scope's id, which every store shares.
      gateRun: { leg: "LV-01", gate: G0, artifact, stores: ids },
      placeholders: input.placeholders,
    });
    if (!report.ok) {
      return report;
    }
    const added: Added = {
      macos: { named: NAMED_BUILD, ...ev.macos },
      readings: Object.fromEntries(leg.read),
      ...{ scope, hold, runs, trials: trialsOf(ev.result) },
      roles: ev.stores.map(({ role, digest }) => {
        const read = ev.runs.filter((x) => rolesOf(ev, x).includes(role));
        const entered = ev.cells.filter((c) => entryRole(c) === role).map((c) => c.id);
        return { role, digest, reads: [...read.map((x) => `r${String(x.replicate)}`), ...entered] };
      }),
    };
    // The added fields, in their placeholders, hold no host path either.
    const swaps = Object.entries(input.placeholders).sort(([a], [b]) => b.length - a.length);
    const text = swaps.reduce(
      (t, [from, to]) => t.split(JSON.stringify(from).slice(1, -1)).join(to),
      JSON.stringify(added),
    );
    if (HOST_PATH.test(text)) {
      return refuse("host_path", "the report would hold a host path no placeholder names", [
        "placeholders",
      ]);
    }
    const whole = { ...report.value, ...(JSON.parse(text) as Added) };
    const lacks = lv10Missing(ev, whole).map((id) => `the report lacks ${id}`);
    const held = [...report.value.held, ...leg.off, ...ev.ends, ...lacks];
    return contracts.ok({ ...whole, held });
  } finally {
    stores.forEach((s) => s.ledger.close());
  }
}

/** The committed reports copied beside LV-10's: LV-01's three, LV-03's two, LV-02's five and LV-05's four. */
export const LV10_EARLIER: readonly (readonly [string, string])[] = [
  [join(ROOT, LV01_REPORTS), "LV-01-"],
  [join(ROOT, LV03_REPORTS), "LV-03-"],
  [join(ROOT, LV02_REPORTS), "LV-02-"],
  [join(ROOT, LV05_REPORTS), "LV-05-"],
];
/** Writes each job's report under `dir/reports/` beside the earlier legs' reports, copied byte-equal, and regenerates `dir/claims.json`. */
export function lv10Claims(
  reports: Readonly<Record<string, Lv10Report>>,
  dir: string,
  from = LV10_EARLIER,
): contracts.Result<string, contracts.Refusal> {
  mkdirSync(join(dir, "reports"), { recursive: true });
  for (const [at, prefix] of from) {
    for (const f of readdirSync(at).filter((x) => x.startsWith(prefix) && x.endsWith(".json"))) {
      copyFileSync(join(at, f), join(dir, "reports", f));
    }
  }
  for (const [job, r] of Object.entries(reports)) {
    writeFileSync(join(dir, "reports", `LV-10-${job}.json`), `${JSON.stringify(r, null, 2)}\n`);
  }
  return regenerateClaims({ reports: join(dir, "reports"), out: join(dir, "claims.json") });
}

/** The `P` D-row withholding LV-10's live claims while HUMAN-H2 or -H3 is unticked (gate pending); none when both are. */
export function lv10Withheld(readouts: Readonly<Record<string, string>>, id: string) {
  const open = Object.keys(readouts).filter((h) => !ticked(readouts[h] ?? ""));
  const hs = open.map((h) => h.replace("HUMAN-", "")).join(", ");
  return open.length === 0
    ? undefined
    : `| ${id} | kind P. ${open.join(" and ")} unticked: LV-10's live GATE-LIVE-0 claims withheld, gate pending (T105's AC9, §3.7) | ${hs} pending · withholds: LV-10's live claims | ${hs} · owner: operator · trigger: T105i | Each readout reads \`Status: SIGNED\` with the operator's words in \`docs/build/LEDGER.md § GATE DECISIONS\` before an LV-10 paid job | the fixture reports only, claiming nothing live | OPEN |`;
}
