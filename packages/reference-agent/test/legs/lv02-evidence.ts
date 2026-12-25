// T103g's LV-02 evidence (ADR-440), in T102f's form (ADR-430) over T103's engine children:
// - **`collectLv02`** runs one job through T103a's step with every placed condition (`c02c`: T103e's
//   restart), reads each subject run from the job's store while its last engine child is open and from
//   its kills' copies, as T103f's fixture reading does (`lv02-predicates.test.ts:370`), then closes every
//   child, snapshots the final store and scans each store copy, restores STOP-PAID and runs T103e's
//   per-job entries (`hostEntries`), each closing its engine before the next opens. `sw_vers` at both ends.
// - **`lv02Reports`** reads T103f's table over every job's runs, then assembles each job's report through
//   `assembleLegReport` unchanged over the job's final store and each kill's snapshot (a HOST-02f patched
//   copy is never one). Each condition, entry and predicate cell lists its rows less any its status would
//   outrank (`rowClaims`), and one `not-run` and one hold cell per job list the rows the table reads so,
//   so every row's claim is the table's reading. LV-02's stores share one scope (`storeId` cannot tell
//   them apart), so SR-03 binds by content: each run is read in the store it binds to, and each entry's
//   source is the job's store's digest (`bindHostCell`). The `mid` report carries REQ-RUN-100's and
//   REQ-RUN-318's cells (`lv02BindingCells`). Off LV-02's named build, or on a change, every report holds.
// - **`lv02Claims`** copies LV-01's three and LV-03's two committed reports byte-equal beside LV-02's five
//   and runs T100e's `regenerateClaims` into the root it is given; `lv02-g0/` is T103h's.
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, ledgerSqlite } from "@heniochos/sdk";
import { type EvidenceCell, NOT_SCORABLE } from "@heniochos/testkit";
import { NAME } from "../composed-world.js";
import { SCOPE, tempRoot } from "../support.js";
import { CATALOGUE } from "./driver.js";
import {
  type ByteScan,
  type CellRun,
  assembleLegReport,
  bindHostCell,
  storeId,
} from "./evidence.js";
import { type LegAdmission, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { usd } from "./lv01-fixture-support.js";
import type { Lv02Deps, Lv02Job, Lv02Result } from "./lv02.js";
import { runLv02Job } from "./lv02.js";
import {
  type CellResult,
  type EntriesJob,
  type EntryCell,
  hostEntries,
  runCellJob,
  storeDigest,
} from "./lv02-cells.js";
import {
  LV02_PLACEMENT,
  attemptHolds,
  codeHolds,
  fenceHolds,
  repeatHolds,
} from "./lv02-conditions.js";
import { holdKey, recordsOf, snapshot, stopGroup } from "./lv02-kill.js";
import {
  LV02_ORACLE,
  killReading,
  lv02BindingCells,
  resumeHolds,
  runChecks,
} from "./lv02-matrix.js";
import {
  LV02_PROCESSES,
  envelopeHolds,
  lossHolds,
  loopHolds,
  processDeps,
  storeOf,
  writersHold,
} from "./lv02-processes.js";
import {
  LV02_EXIT,
  type Lv02Cell,
  type Lv02Run,
  type PredicateCell,
  predicateCells,
  readings,
  rowClaims,
} from "./lv02-predicates.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import {
  LV01_REPORTS,
  type Lv03Report,
  type Lv03ReportInput,
  type MacosBuild,
  NAMED_BUILD,
  macosHeld,
  ticked,
} from "./lv03-evidence.js";
import { roundJournal } from "./lv03-fixture.js";
import type { Reading } from "./lv03-predicates.js";
import { regenerateClaims } from "./regenerate-claims.js";

const G0 = "GATE-LIVE-0";
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/** LV-03's committed leg reports, read and copied, never written. */
export const LV03_REPORTS = "docs/build/reports/lv03-g0/reports";
const NONE = new Date(0).toISOString();
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const hash = (v: unknown) =>
  contracts.unwrap(contracts.digest(v as never), "t103g") as `sha256:${string}`;
const refuse = (code: string, reason: string, path: readonly string[]) =>
  contracts.err(contracts.refusal(code, reason, path));
const body = (x: contracts.EventEnvelope | undefined) =>
  (x?.payload ?? {}) as { binding?: { planDigest?: string } };

/** One store a report binds: the job's final store or a kill's snapshot, by its copy, digest and scan. */
export interface Lv02Store {
  readonly role: string;
  readonly copy: string;
  readonly digest: string;
  readonly scan: ByteScan;
}
/** One job's evidence: its result, its runs as the table reads them, its stores, entries and builds. */
export interface Lv02Evidence {
  readonly job: Lv02Job;
  readonly result: Lv02Result | CellResult;
  readonly runs: readonly Lv02Run[];
  readonly stores: readonly Lv02Store[];
  /** T103h (ADR-441; worker ruling 2): the conditions' own snapshots (INJ-02k's), scanned as each kill's is. */
  readonly snapshots?: readonly Lv02Store[];
  /** The job's store's digest at its entries: each entry's source. */
  readonly digest: string;
  readonly entries: readonly EntryCell[];
  readonly macos: { readonly start: MacosBuild; readonly end: MacosBuild };
  /** The job's order: its read, every child closed, STOP-PAID restored, each entry opened and closed. */
  readonly order: readonly string[];
  readonly sent: number;
  /** T103h (ADR-441): what each multi-process condition read (`processDeps`' `read`), kept for the job's reading. */
  readonly conditions?: unknown;
}
export interface Lv02Collect {
  readonly artifact: string;
  /** Each store copy's scan (the byte scan is composed outside `test/legs/`). */
  readonly scan: (copy: string) => ByteScan | Promise<ByteScan>;
  readonly sw: () => MacosBuild;
  /** Run once every engine child has exited, before the entries: STOP-PAID restored. */
  readonly restored: () => void | Promise<void>;
  /** INJ-02l's independent home's root, a per-test root. */
  readonly own: string;
  /** T103h (ADR-441; worker ruling 1): the hosts the job may reach, carried to the entries' T101b check. */
  readonly hosts?: readonly string[];
  /** T103h (ADR-441): the live job's handle as it starts, for the job's timer. */
  readonly bind?: (h: { readonly stop: () => void }) => void;
}
/** A job's report; `hold` names its hold cell's rows, each with the table's clause or record (ADR-440). */
export type Lv02Report = Lv03Report & {
  readonly hold: {
    readonly cell: string;
    readonly rows: readonly { readonly row: string; readonly why: string }[];
  };
};
/** Each placed condition that enters by a model wrapper, and the wrapper its run used (`claim-report.ts`' rule). */
export const WRAPPERS: Readonly<Record<string, string>> = Object.freeze({
  "INJ-02i":
    "lv02-engine.child's heldNext: the next request held over the slot after its first event (T103d, ADR-437)",
});

/** A kill job's runs as T103f's reading reads them: each placed condition's cell, the run checks and holds. */
async function killRuns(
  j: Lv02Job,
  r: Lv02Result,
  db: string,
  x: ReturnType<typeof processDeps>,
): Promise<Lv02Run[]> {
  const id = j.id as keyof typeof LV02_ORACLE;
  const runs: Lv02Run[] = [];
  for (const [n, ref] of r.runs) {
    const rs = await recordsOf(db, ref);
    const copies = await Promise.all(
      r.kills.filter((k) => k.replicate === n).map((k) => recordsOf(k.copy, ref)),
    );
    const copy = copies[0] ?? [];
    const aimed = Number(killReading(copy).correlation?.slice(1));
    const placed = [...LV02_PLACEMENT, ...LV02_PROCESSES].filter(
      (p) => p.job === id && p.replicate === n,
    );
    const w = x.read.writers;
    const holdsOf: Record<string, () => Promise<string[]> | string[]> = {
      "INJ-02e": () => fenceHolds(rs, aimed),
      "INJ-02s": () => repeatHolds(rs, aimed),
      "INJ-02t": () => attemptHolds(rs, copies[1] ?? []),
      "INJ-02n": () => codeHolds(x.changed ?? { answers: [], heads: [] }),
      "INJ-02i": () => [
        ...loopHolds(rs, x.read.loop ?? { unparks: [] }),
        ...envelopeHolds(rs).holds,
      ],
      "INJ-02k": () => lossHolds(x.read.loss ?? { fence: [] }, rs, copy),
      "INJ-02l": async () => {
        const second = await Promise.all((w?.second.runs ?? []).map((q) => recordsOf(db, q)));
        const own = (w?.own.runs ?? []).map((q) => recordsOf(storeOf(w?.root ?? ""), q));
        return w ? writersHold(w, second, await Promise.all(own)) : ["unread"];
      },
    };
    const cells: Lv02Cell[] = [];
    for (const p of placed) {
      const failed = await (holdsOf[p.condition]?.() ?? ["unread"]);
      const outcome = failed.length === 0 ? "observed" : "failed";
      cells.push({ id: `lv02/${p.condition}/${id}/r${String(n)}`, outcome });
    }
    // INJ-02i's r2: its first kill's call is released at the first of six resumes, read by its own reading.
    const checks = runChecks(ref, rs, copy, LV02_ORACLE[id]).filter(
      (c) => c !== "released-once" || !placed.some((p) => p.condition === "INJ-02i"),
    );
    const holds = [...checks, ...(resumeHolds(r.stopped()) ? ["refused"] : [])];
    runs.push({ job: id, replicate: n, records: rs, copy, holds, cells, jobCells: [] });
  }
  return runs;
}
/** CELL-02c's restart as T103e's cases read it: one cell on trial 1's run. */
async function cellRuns(r: CellResult, db: string): Promise<Lv02Run[]> {
  const at = async (n: number, store: string) => {
    const ref = r.runs.get(n);
    return ref ? recordsOf(store, ref) : [];
  };
  const records = await Promise.all([1, 2, 3].map((n) => at(n, db)));
  const before = await Promise.all([1, 2, 3].map((n) => at(n, r.read.copies.parked ?? "")));
  const asked = (before[2] ?? []).find((x) => x.kind === "authority.approval.requested");
  const [wait] = (r.read.standing?.waits ?? []) as {
    state?: string;
    record?: { ttl?: { at?: string } };
  }[];
  // The sweep advances the two suspended runs once each and skips the third at its ask, its wait intact.
  const resumes = (i: number) =>
    (records[i] ?? []).slice(before[i]?.length).filter((x) => x.kind === "ledger.run.resumed");
  const failed = [
    [0, 1].map((i) => resumes(i).length).join() !== "1,1",
    r.read.standing?.standing !== "waiting" ||
      (r.read.standing?.head as unknown[] | undefined)?.[0] !== before[2]?.at(-1)?.seq,
    wait?.state !== "pending" ||
      wait?.record?.ttl?.at !== (asked?.payload as { deadline?: string })?.deadline,
  ];
  const cells = [
    { id: "lv02/CELL-02c/c02c/r1", outcome: failed.includes(true) ? "failed" : "observed" },
  ];
  const run = { job: "c02c", replicate: 1, holds: [], cells, jobCells: [] };
  return [{ ...run, records: records[0] ?? [], copy: before[0] ?? [] }];
}

/** One LV-02 job end to end (ADR-430 decision 1's order over engine children), its stores kept for its report. */
export async function collectLv02(
  job: Lv02Job,
  deps: Lv02Deps,
  o: Lv02Collect,
): Promise<contracts.Result<Lv02Evidence, contracts.Refusal>> {
  const start = o.sw();
  const order: string[] = [];
  type Handle = {
    result: Promise<Lv02Result | CellResult>;
    close: () => Promise<unknown>;
    db: string;
    stop: () => void;
  };
  let h: Handle;
  let conditions: unknown;
  let snapshots = (): readonly string[] => [];
  let read: (r: Lv02Result | CellResult) => Promise<Lv02Run[]>;
  if (job.id === "c02c") {
    h = runCellJob(job, deps);
    read = (r) => cellRuns(r as CellResult, h.db);
  } else {
    const ctx = { job, root: deps.root, key: deps.key, allowed: deps.allowed, dir: deps.dir };
    // T103h (ADR-441): the job's binding reaches each condition's engine child too.
    const haiku = deps.input?.haiku ? { haiku: deps.input.haiku } : {};
    const x = processDeps(
      { ...ctx, ...haiku, db: () => h.db, ms: deps.ms ?? 60_000 },
      Date.now(),
      o,
    );
    h = runLv02Job(job, { ...deps, ...x.deps });
    read = (r) => killRuns(job, r as Lv02Result, h.db, x);
    conditions = x.read;
    snapshots = x.snapshots;
  }
  o.bind?.(h);
  let closed = false;
  try {
    const r = await h.result;
    // Each subject run read while the job's last engine child is open, then every child closed.
    const runs = await read(r);
    order.push("read");
    await h.close();
    closed = true;
    order.push("closed");
    const final = await snapshot(h.db, join(deps.dir, "final"));
    const kills =
      "kills" in r
        ? r.kills.map((k) => k.copy)
        : [r.read.copies.kill, r.read.copies.parked].flatMap((c) => (c ? [c] : []));
    const stores: Lv02Store[] = [];
    for (const copy of [final.copy, ...kills]) {
      const role = copy === final.copy ? "final" : basename(dirname(copy));
      stores.push({ role, copy, digest: storeDigest(copy), scan: await o.scan(copy) });
    }
    const snaps: Lv02Store[] = [];
    for (const copy of snapshots()) {
      const role = basename(dirname(copy));
      snaps.push({ role, copy, digest: storeDigest(copy), scan: await o.scan(copy) });
    }
    const digest = storeDigest(h.db);
    await o.restored();
    order.push("restored");
    const kill =
      "kills" in r && job.id === "b4" ? r.kills.find((k) => k.replicate === 1) : undefined;
    const entry: EntriesJob = {
      job,
      db: h.db,
      children: r.children,
      ceiling: (r.admitted as LegAdmission).plan.ceiling as contracts.Money,
      ...(kill ? { kill: { copy: kill.copy, run: r.runs.get(1) as contracts.RunRef } } : {}),
    };
    const e = await hostEntries({
      jobs: [entry],
      artifact: o.artifact,
      stopPaid: deps.admission.stopPaid,
      ...(o.hosts ? { hosts: o.hosts } : {}),
    });
    if (!e.ok) {
      return e;
    }
    order.push(...e.value.opened);
    const entries = e.value.cells;
    return contracts.ok({
      ...{ job, result: r, runs: runs.map((x) => ({ ...x, jobCells: entries })), stores, digest },
      snapshots: snaps,
      ...{ entries, macos: { start, end: o.sw() }, order, sent: e.value.sent(), conditions },
    });
  } finally {
    if (!closed) {
      void h.result.then(
        (r) => r.children.forEach((c) => stopGroup(c)),
        () => undefined,
      );
    }
  }
}

/** The claim report's form of a cell's outcome as an attempt. */
const attempt = (o: string) =>
  ["observed", "passed"].includes(o)
    ? "passed"
    : ["not-run", "not-scorable"].includes(o)
      ? o
      : "failed";
/** A report cell before its listing: its rows, outcome, records, and the condition and run it names. */
type Made = {
  readonly id: string;
  readonly rows: readonly string[];
  readonly outcome: string;
  readonly rs: readonly contracts.EventEnvelope[];
  readonly why?: readonly string[];
  readonly condition?: string;
  readonly run?: contracts.RunRef;
  readonly at?: string;
};
type Leg = {
  readonly read: ReadonlyMap<string, Reading>;
  readonly runs: readonly { readonly run: Lv02Run; readonly cells: readonly PredicateCell[] }[];
  readonly off: readonly string[];
  readonly wrappers: Readonly<Record<string, string>>;
};

/** Every job's report over all jobs' readings (T103f's table): `evs` by job id. */
export async function lv02Reports(
  evs: Readonly<Record<string, Lv02Evidence>>,
  input: (job: string) => Lv03ReportInput,
  wrappers: Readonly<Record<string, string>> = WRAPPERS,
): Promise<contracts.Result<Record<string, Lv02Report>, contracts.Refusal>> {
  const runs = Object.values(evs).flatMap((ev) =>
    ev.runs.map((run) => ({ run, cells: predicateCells(run) })),
  );
  const read = readings(runs);
  const off = macosHeld(Object.fromEntries(Object.entries(evs).map(([j, ev]) => [j, ev.macos])));
  const out: Record<string, Lv02Report> = {};
  for (const [job, ev] of Object.entries(evs)) {
    const made = await lv02Report(job, ev, { read, runs, off, wrappers }, input(job));
    if (!made.ok) {
      return made;
    }
    out[job] = made.value;
  }
  return contracts.ok(out);
}

/** SR-03 by content: each run read in the job's final store, and each entry's source the job's store. */
async function unbound(job: string, ev: Lv02Evidence, artifact: string) {
  const final = ev.stores[0];
  for (const run of ev.runs) {
    const ref = ev.result.runs.get(run.replicate);
    const there = ref && final ? await recordsOf(final.copy, ref) : [];
    if (
      there.length === 0 ||
      hash(there.map((x) => x.hash)) !== hash(run.records.map((x) => x.hash))
    ) {
      const why = `${job}'s run ${String(run.replicate)} is in none of its job's stores`;
      return refuse("store_unknown", why, ["runs", String(run.replicate)]);
    }
  }
  const gateRun = { leg: "LV-01", gate: G0, artifact, stores: [ev.digest] } as const;
  for (const c of ev.entries) {
    const bound = bindHostCell({ gate: G0, artifact, stores: [c.source] }, gateRun);
    if (!bound.ok) {
      return refuse(bound.error.code, `${c.id}: ${bound.error.reason}`, ["entries", c.id]);
    }
  }
  return undefined;
}

async function lv02Report(
  job: string,
  ev: Lv02Evidence,
  leg: Leg,
  input: Lv03ReportInput,
): Promise<contracts.Result<Lv02Report, contracts.Refusal>> {
  const admitted = ev.result.admitted;
  if ("code" in admitted || ev.stores.length === 0) {
    return refuse("job_unfinished", `job ${job} has no admission or store`, ["job"]);
  }
  const failed = await unbound(job, ev, input.build.artifact);
  if (failed) {
    return failed;
  }
  const made: Made[] = [];
  for (const run of ev.runs) {
    const ref = ev.result.runs.get(run.replicate);
    const rs = run.records;
    for (const c of run.cells) {
      const condition = c.id.split("/")[1] ?? "";
      const rows = CATALOGUE.find((e) => e.id === condition)?.serves ?? [];
      made.push({ ...c, rows, rs, condition, ...(ref ? { run: ref } : {}) });
    }
    const own = leg.runs.find((x) => x.run === run)?.cells ?? [];
    made.push(...own.map((p) => ({ id: p.id, rows: [p.row], outcome: p.outcome, rs })));
  }
  for (const c of ev.entries) {
    const condition = CATALOGUE.some((e) => e.id === c.condition) ? { condition: c.condition } : {};
    made.push({
      id: c.id,
      rows: c.rows,
      outcome: c.outcome,
      rs: [],
      why: c.why,
      at: c.at,
      ...condition,
    });
  }
  const status = (s: string) => [...leg.read].filter(([, r]) => r.status === s).map(([row]) => row);
  // The hold cell: the rows the table reads hold through a clause with no predicate cell (worker
  // ruling 1 for T103g, point 3); a failed predicate cell lists its own row, and AC6's rows hold as exits.
  const failing = leg.runs.flatMap((x) => x.cells).filter((c) => c.outcome === "failed");
  const clause = [...leg.read].filter(
    ([row, r]) =>
      r.status === "hold" && !LV02_EXIT.includes(row) && !failing.some((c) => c.row === row),
  );
  const hold = {
    cell: `lv02/${job}/hold`,
    rows: clause.map(([row, r]) => ({ row, why: r.why ?? "" })),
  };
  made.push(
    { id: `lv02/${job}/not-run`, rows: status("not-run"), outcome: "not-run", rs: [] },
    { id: hold.cell, rows: hold.rows.map((x) => x.row), outcome: "failed", rs: [] },
  );
  const listing = rowClaims(made, leg.read).cells;
  const listed = made.map((m, i) => ({ ...m, rows: listing[i]?.rows ?? [] }));
  // REQ-RUN-100's and REQ-RUN-318's cells (T103b's bindings), on the `mid` report alone.
  if (job === "mid") {
    const mid = leg.runs.filter((x) => x.run.job === "mid").map((x) => x.run.holds);
    for (const c of lv02BindingCells(mid)) {
      const rows = c.cell === "lv02/mid/kill" ? ["REQ-RUN-318"] : ["REQ-RUN-100"];
      listed.push({ id: c.cell, rows, outcome: c.status === "pass" ? "passed" : "failed", rs: [] });
    }
  }
  const cells: EvidenceCell[] = [];
  const named: CellRun[] = [];
  const scope: Lv02Report["scope"][number][] = [];
  for (const c of listed) {
    if (c.rows.length === 0) {
      scope.push({ cell: c.id, outcome: c.outcome, why: [...(c.why ?? [])] });
      continue;
    }
    if (c.condition !== undefined) {
      const wrapper = leg.wrappers[c.condition];
      named.push({
        ...{ cell: c.id, condition: c.condition, ...(wrapper ? { wrapper } : {}) },
        ...(c.run ? { run: { store: 0, run: c.run.run } } : {}),
      });
    }
    const a = attempt(c.outcome);
    const plan = body(c.rs.find((x) => x.kind === "compose.plan.bound")).binding?.planDigest;
    // Each child's composition clock starts afresh, so a resumed run's records are not in clock order.
    const ats = c.rs.map((x) => x.at).sort();
    cells.push({
      id: c.id,
      requirements: c.rows,
      part: "reference-agent",
      subjectDigest: input.build.artifact as `sha256:${string}`,
      definitionDigest: (plan ?? hash("coding")) as `sha256:${string}`,
      runtimeDigest: hash({ node: process.versions.node }),
      fixtureDigest: hash({ leg: "LV-02", job, mode: input.mode }),
      oracleDigest: hash(c.id.includes("/REQ-") ? `${String(c.rows[0])}'s predicate` : c.id),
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
            startedAt: ats[0] ?? c.at ?? NONE,
            endedAt: ats.at(-1) ?? c.at ?? NONE,
            timeBasis: input.mode === "real-provider" ? "wall-real" : "fake",
          },
          commands: [],
          artifacts: [hash(c.rs.map((x) => [x.seq, x.kind]))],
        },
      ],
    });
  }
  const stores = ev.stores.map((s) => ({
    ledger: ledgerSqlite.openSqliteStore({ scope: SCOPE, path: s.copy }),
    scan: s.scan,
  }));
  try {
    const id = storeId(stores[0]?.ledger as (typeof stores)[number]["ledger"]);
    const report = await assembleLegReport({
      leg: "LV-02",
      gate: G0,
      build: input.build,
      stores,
      journal: input.journal,
      job: admitted.admission.ref,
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
    if (!report.ok) {
      return report;
    }
    // The added fields, in their placeholders, hold no host path either.
    let text = JSON.stringify({
      macos: { named: NAMED_BUILD, ...ev.macos },
      readings: Object.fromEntries(leg.read),
      scope,
      hold,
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
    const more = JSON.parse(text) as Pick<Lv02Report, "macos" | "readings" | "scope" | "hold">;
    return contracts.ok({ ...report.value, held: [...report.value.held, ...leg.off], ...more });
  } finally {
    stores.forEach((s) => s.ledger.close());
  }
}

/** The committed reports copied beside LV-02's: LV-01's three and LV-03's two, by directory and prefix. */
const EARLIER = [
  [LV01_REPORTS, "LV-01-"],
  [LV03_REPORTS, "LV-03-"],
] as const;
/** Writes each job's report under `dir/reports/` beside the earlier legs' reports, copied byte-equal, and regenerates `dir/claims.json`. */
export function lv02Claims(
  reports: Readonly<Record<string, Lv02Report>>,
  dir: string,
  from: readonly (readonly [string, string])[] = EARLIER.map(([d, p]) => [join(ROOT, d), p]),
): contracts.Result<string, contracts.Refusal> {
  mkdirSync(join(dir, "reports"), { recursive: true });
  for (const [at, prefix] of from) {
    for (const f of readdirSync(at).filter((x) => x.startsWith(prefix) && x.endsWith(".json"))) {
      copyFileSync(join(at, f), join(dir, "reports", f));
    }
  }
  for (const [job, r] of Object.entries(reports)) {
    writeFileSync(join(dir, "reports", `LV-02-${job}.json`), `${JSON.stringify(r, null, 2)}\n`);
  }
  return regenerateClaims({ reports: join(dir, "reports"), out: join(dir, "claims.json") });
}

/** The `P` D-row withholding LV-02's live claims while HUMAN-H2 or -H3 is unticked (gate pending); none when both are. */
export function lv02Withheld(readouts: Readonly<Record<string, string>>, id: string) {
  const open = Object.keys(readouts).filter((h) => !ticked(readouts[h] ?? ""));
  const hs = open.map((h) => h.replace("HUMAN-", "")).join(", ");
  return open.length === 0
    ? undefined
    : `| ${id} | kind P. ${open.join(" and ")} unticked: LV-02's live GATE-LIVE-0 claims withheld, gate pending (T103's AC9, §3.7) | ${hs} pending · withholds: LV-02's live claims | ${hs} · owner: operator · trigger: T103h | Each readout reads \`Status: SIGNED\` with the operator's words in \`docs/build/LEDGER.md § GATE DECISIONS\` before an LV-02 paid job | the fixture reports only, claiming nothing live | OPEN |`;
}

/** One job's fixture world in T103a's form (T103f's): its root, the key held from this process, deps and journal. */
export async function lv02World(id: string, value: string) {
  const root = tempRoot(`lv02g-${id}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = value;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  // The round journal's form at the tip, in a per-test root: LV-01's six and LV-03's two admissions ended.
  const admission = await roundJournal(tempRoot(`lv02g-${id}-journal`));
  for (const j of LV03_JOBS) {
    const plan = planLegJob(lv03Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    const step = async () => ({ cost: usd("0", 0) });
    await runLegJob(admitted, { ...admission, clock: () => 0, step });
  }
  const deps: Lv02Deps = {
    root,
    key,
    allowed,
    admission,
    dir: join(root, "logs"),
    now: () => 0,
    ms: 60_000,
  };
  return { root, admission, deps };
}
