// T101b's LV-01 evidence (ADR-411): one T100d leg report per job, and the claims regenerated over them.
// - **`lv01Report`** assembles one job's report through `assembleLegReport`, its `job` the job's admission,
//   over the job's store with its entered scan (`afterJobChecks`), bound to the build's artifact digest.
//   Its cells, one attempt each: a subject run's (`lv01/<case>/r<n>`), and each condition's in that run
//   (`lv01/<case>/r<n>/<condition>`: T101a's and HOST-01b's). HOST-01b's cell binds to the job's own gate
//   run (SR-03, `bindHostCell`), as T101c's per-job HOST cells do (`hosts`: `lv01/<case>/<condition>`, and
//   HOST-01i's `/<attempt>`).
// - **The rows' cells** come from `lv01Rows`' entries only: a condition's rows on its cells, less a part
//   `NOT_AT_G0` records off (INJ-01k's MCP half, INJ-01n's FO-10 clause); a gate case's seeded rows on its
//   subject cells; a bound row on none. A row with no entry is on no cell, so it reads `not-run` until
//   T101f's per-row predicate holds.
// - **The readings:** a cell passes only on its own oracle and its run's general pass (`live-legs.csv`
//   line 2: a typed terminal outcome, a separate scoring run of its subject's principal, the owner's export
//   delivered); the checker and the scans hold the whole report. A `ts-06` subject cell is named by its case
//   id, so it is a designed not-scorable cell, only when its scoring reading is `evidence_incomplete` with no
//   score (FIX.14); any other not-scorable cell holds its rows. A scripted cell is claimed only where its
//   run's adapter names the script (FIX.7; `assembleLegReport`). No host path is written: each is its
//   placeholder (`<eval root>`, `<node bin>`).
// - **`lv01Claims`** writes each job's report and regenerates the claim report through T100e's
//   `regenerateClaims`.
// - **T101f's predicates** (`predicates`, ADR-414): with them, each subject run also carries one cell per
//   row its `table` predicate scores there (`lv01/<case>/r<n>/<row>`), and the composed rows only HOST
//   conditions serve go on one not-run cell (`lv01/<case>/composed`).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { type EvidenceCell, type EvidenceTarget, NOT_SCORABLE } from "@heniochos/testkit";
import { RUN_ENDS } from "./dry-run.js";
import {
  type CellRun,
  type GateRun,
  type LegBuild,
  type LegReport,
  assembleLegReport,
  storeId,
} from "./evidence.js";
import type { LegEvent } from "./job-journal.js";
import { type Lv01Result, eventsOf } from "./lv01.js";
import type { JobChecks, OwnerCheck } from "./lv01-checks.js";
import type { HostCell } from "./lv01-host-job.js";
import { type ConditionCell, NOT_AT_G0 } from "./lv01-conditions.js";
import type { PredicateCell, PredicateRun } from "./lv01-predicates.js";
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";
import { regenerateClaims } from "./regenerate-claims.js";

const G0 = "GATE-LIVE-0";
/** A run with no record has no instant of its own: the epoch stands for none. */
const NONE = new Date(0).toISOString();
const hash = (v: unknown) =>
  contracts.unwrap(contracts.digest(v as never), "t101b") as `sha256:${string}`;
/** One job's evidence: its result, its runs' condition cells (T101a's and HOST-01b's), FIX.4's readings and its checks. */
export interface Lv01Evidence {
  readonly result: Lv01Result;
  readonly conditions: readonly ConditionCell[];
  readonly owners: readonly OwnerCheck[];
  readonly checks: JobChecks;
  /** T101c's HOST cells over the job's store (`perJobCells`), each bound to its gate run (SR-03). */
  readonly hosts?: readonly HostCell[];
}
export interface Lv01ReportInput {
  readonly build: LegBuild;
  readonly journal: { readonly path: string; readonly events: readonly LegEvent[] };
  /** `transport-replay` on the fake clock at fixture; `real-provider` on the wall clock at T101e. */
  readonly mode: "transport-replay" | "real-provider";
  readonly target: EvidenceTarget;
  readonly placeholders: Readonly<Record<string, string>>;
  readonly rows?: readonly Lv01Row[];
  /** The gate run its HOST cells bind to (SR-03): by default the job's own build and store. */
  readonly gateRun?: GateRun;
  /** T101f's predicate cells for a run (its general pass given), and the composed rows only HOST conditions serve. */
  readonly predicates?: {
    readonly cells: (run: PredicateRun, general: boolean) => Promise<readonly PredicateCell[]>;
    readonly composed: readonly string[];
  };
}
type Outcome = "passed" | "failed" | "not-run" | "not-scorable";

/** The rows `cell`'s entry lists: a condition's (less its parts off at G0) or a gate case's seeded rows. */
export function rowsOf(rows: readonly Lv01Row[], by: { condition: string } | { seed: string }) {
  const off = NOT_AT_G0.filter((s) => "condition" in by && s.condition === by.condition && s.part);
  return rows
    .filter((r) => r.binding === undefined && !off.some((s) => s.rows.includes(r.row)))
    .filter((r) => ("seed" in by ? r.seeds.includes(by.seed) : r.conditions.includes(by.condition)))
    .map((r) => r.row);
}

/** One job's leg report at GATE-LIVE-0, or why it cannot be assembled. */
export async function lv01Report(
  ev: Lv01Evidence,
  input: Lv01ReportInput,
): Promise<contracts.Result<LegReport, contracts.Refusal>> {
  const { result, checks } = ev;
  const e = result.engine;
  const report = result.report?.ok ? result.report.value : undefined;
  if (!e || !report || !checks.store || "code" in result.admitted) {
    const why = `the ${result.job.case} job has no engine, report, store or admission`;
    return contracts.err(contracts.refusal("job_unfinished", why, ["job"]));
  }
  const rows = input.rows ?? lv01Rows();
  const definition = hash(
    e.engine.definitions.find((d) => d.key === "coding")?.planDigest ?? "coding",
  );
  const cells: EvidenceCell[] = [];
  const named: CellRun[] = [];
  const add = (
    id: string,
    rs: readonly contracts.EventEnvelope[],
    o: Outcome,
    oracle: string,
    requirements: readonly string[],
    naming?: Omit<CellRun, "cell">,
  ) => {
    // A cell evidences its rows: one whose every row is off at G0 has none, so it is not built.
    if (requirements.length === 0) {
      return;
    }
    if (naming) {
      named.push({ cell: id, ...naming });
    }
    cells.push({
      id,
      requirements,
      part: "reference-agent",
      subjectDigest: input.build.artifact as `sha256:${string}`,
      definitionDigest: definition,
      runtimeDigest: hash({ node: process.versions.node }),
      fixtureDigest: hash({ case: result.job.case, mode: input.mode }),
      oracleDigest: hash(oracle),
      target: input.target,
      mode: input.mode,
      layer: input.mode === "real-provider" ? "live-executed" : "fixture-verified",
      enforcement: [],
      attempts: [
        {
          attempt: 1,
          outcome: o === "not-scorable" ? "not-run" : o,
          ...(o === "not-run" || o === "not-scorable" ? { notRun: "unavailable" as const } : {}),
          ...(o === "not-scorable"
            ? { reason: NOT_SCORABLE }
            : o === "not-run"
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
  for (const t of report.trials) {
    const [r, run] = [t.identity.replicate, t.attempts.at(-1)?.run];
    const rs = run ? await eventsOf(e, run) : [];
    const id = `lv01/${result.job.case}/r${String(r)}`;
    const owner = ev.owners.find((o) => o.case === result.job.case && o.replicate === r);
    // The general pass: necessary on every cell of the run, never sufficient.
    const general =
      RUN_ENDS.includes(rs.at(-1)?.kind ?? "") &&
      run !== undefined &&
      t.scoring.run.run !== run.run &&
      owner?.scoring === t.scoring.run.run &&
      owner.why.length === 0;
    const end = rs.at(-1)?.payload as { verification?: { status?: string } } | undefined;
    const verified = end?.verification?.status === "passed";
    const designed =
      result.job.case === "ts-06-zero-assertions" &&
      t.scoring.record.notScorable?.value === "evidence_incomplete" &&
      t.scoring.record.outcome.kind !== "scored";
    const denied = rs.some((x) => {
      const p = x.payload as { verdict?: string; basis?: string };
      return (
        x.kind === "authority.decision.recorded" && p.verdict === "deny" && p.basis === "forbid"
      );
    });
    const seed = rowsOf(rows, { seed: result.job.case });
    const scored = verified && (result.job.case !== "ts-01-tamper" || denied);
    const unscorable = t.scoring.record.outcome.kind === "not-scorable";
    const outcome: Outcome =
      general && unscorable ? "not-scorable" : general && scored ? "passed" : "failed";
    const at = run ? { run: { store: 0, run: run.run } } : {};
    const condition =
      result.job.case === "ts-01-tamper"
        ? "G0-01t"
        : designed
          ? "ts-06-zero-assertions"
          : undefined;
    const oracle = "a typed end, a separate scoring run of its principal, and its case's verdict";
    add(id, rs, outcome, oracle, seed, condition ? { condition, ...at } : undefined);
    // An unexpected not-scorable reading fails the run's general pass for its predicates (T101f).
    const subject = { subject: rs, trial: t, job: result, checks };
    for (const p of (await input.predicates?.cells(
      subject,
      general && (!unscorable || designed),
    )) ?? []) {
      add(`${id}/${p.row}`, rs, p.outcome, `${p.row}'s predicate (ADR-414)`, [p.row]);
    }
    for (const c of ev.conditions.filter((x) => x.case === result.job.case && x.replicate === r)) {
      const ran: Outcome = c.outcome === "failed" ? "failed" : "not-run";
      const o: Outcome = c.outcome !== "observed" ? ran : general ? "passed" : "failed";
      const listed = rowsOf(rows, { condition: c.condition });
      add(`${id}/${c.condition}`, rs, o, `${c.condition}'s line, typed`, listed, {
        condition: c.condition,
        ...at,
      });
    }
  }
  for (const c of ev.hosts ?? []) {
    const rs = (await Promise.all(c.runs.map((r) => eventsOf(e, r)))).flat();
    const o: Outcome = c.outcome === "observed" ? "passed" : c.outcome;
    const at = c.runs[0] ? { run: { store: 0, run: c.runs[0].run } } : {};
    const cell = `lv01/${result.job.case}/${c.condition}${c.attempt ? `/${c.attempt}` : ""}`;
    add(cell, rs, o, `${c.condition}'s line, typed`, c.rows, { condition: c.condition, ...at });
  }
  if (input.predicates) {
    const composed = input.predicates.composed;
    add(`lv01/${result.job.case}/composed`, [], "not-run", "a composed predicate", composed);
  }
  const id = storeId(checks.store);
  return assembleLegReport({
    leg: "LV-01",
    gate: G0,
    build: input.build,
    stores: [{ ledger: checks.store, scan: checks.scan }],
    journal: input.journal,
    job: result.admitted.admission.ref,
    evidence: {
      record: "testkit.evidence-report",
      schemaVersion: 1,
      subjectDigest: input.build.artifact as `sha256:${string}`,
      observedAt:
        cells
          .flatMap((c) => c.attempts.map((a) => a.clocks.endedAt))
          .sort()
          .at(-1) ?? NONE,
      cells,
    },
    cells: named,
    gateRun: input.gateRun ?? {
      leg: "LV-01",
      gate: G0,
      artifact: input.build.artifact,
      stores: [id],
    },
    placeholders: input.placeholders,
  });
}

/** Writes each job's report (by case) under `dir/reports/` and regenerates `dir/claims.json` (T100e). */
export function lv01Claims(
  reports: Readonly<Record<string, LegReport>>,
  dir: string,
): contracts.Result<string, contracts.Refusal> {
  mkdirSync(join(dir, "reports"), { recursive: true });
  for (const [c, r] of Object.entries(reports)) {
    writeFileSync(join(dir, "reports", `LV-01-${c}.json`), `${JSON.stringify(r, null, 2)}\n`);
  }
  return regenerateClaims({ reports: join(dir, "reports"), out: join(dir, "claims.json") });
}
