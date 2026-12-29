import "../no-network.js";
// T104g's cases (ADR-450), offline: LV-05's four fixture jobs end to end through `collectLv05`, once
// for the file (AC7 in memory), j1 to j3 with T104a's probes, T104b's conditions (INJ-05k's call
// without its raw requests), the census and memory scans' structural inputs and the per-job entries
// (HOST-05c's children, T104d's steps, the kill run with HOST-05h), j4 through T104c's pause step; each
// job's report, the claims regenerated over LV-01's three, LV-03's two and LV-02's five committed
// reports into a per-test root, every row's claim T104f's reading. The jobs' key is the fixture's
// (seed 95). Every case prints counts, codes and row ids, never a value. No child is left stopped.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { KEY, NAME } from "../composed-world.js";
import { tempRoot } from "../support.js";
import type { ClaimReport } from "./claim-report.js";
import type { LegReport } from "./evidence.js";
import { holdKey } from "./lv02-kill.js";
import { LV03_REPORTS } from "./lv02-evidence.js";
import { LV01_REPORTS, type Lv03ReportInput, NAMED_BUILD } from "./lv03-evidence.js";
import { LV05_JOBS, type Lv05Job } from "./lv05.js";
import { SINK_ROWS } from "./lv05-census.js";
import {
  LV02_REPORTS,
  type Lv05Collect,
  type Lv05Evidence,
  REGISTRY_HELD,
  collectLv05,
  lv05ClaimReport,
  lv05Reports,
} from "./lv05-evidence.js";
import { lv05Fixture, lv05Journal } from "./lv05-fixture.js";
import { continueAll, stillStopped } from "./lv05-pause.js";
import { lv05Rows } from "./lv05-rows.js";
import type { Regeneration } from "./regenerate-claims.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const artifact = TARGET_DECLARATION_DIGEST;
const BUILD = {
  artifact,
  sourceSha: "0".repeat(40),
  helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t104g"),
};
/** The scans as their structural inputs (no `legs` module imports the byte scan; T101b's form). */
const SCAN = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
const CENSUS = { read: { census: SINK_ROWS.length }, found: [], vacuous: [], missed: [] };
const HEAP = {
  bytes: 1,
  windows: 1,
  found: [1, 0, 0, 0, 0],
  patterns: 0,
  control: 0,
  vacuous: false,
};
const ROWS = lv05Rows().map((r) => r.row);
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const BOUND = 1_500_000;
const req = (rows: readonly string[]) => rows.map((r) => `REQ-${r}`).sort();
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const status = (c: ClaimReport, row: string) => c.rows.find((r) => r.row === row)?.status;
const byStatus = (s: (row: string) => string | undefined) => {
  const by: Record<string, string[]> = {};
  for (const row of ROWS) {
    (by[s(row) ?? "none"] ??= []).push(row);
  }
  return by;
};
/** T104f's fixture reading (ADR-449, AC3). */
const PASS = req(["DX-332", "PLAT-310", "SEC-403", "SEC-446"]);
const HELD = req(["KRN-213", "KRN-514", "SEC-105", "SEC-416", "SEC-417", "SEC-421", "SEC-423"]);
const HOLD = [...HELD, "REQ-SEC-712"].sort();

afterEach(() => {
  // j4's child: never left stopped by a case that throws or times out.
  expect(stillStopped()).toEqual([]);
});
afterAll(async () => {
  const end = await continueAll();
  expect([end.continued, end.drained.every(Boolean)]).toEqual([0, true]);
});

type Got = {
  readonly ev: Lv05Evidence;
  readonly root: string;
  readonly events: Lv03ReportInput["journal"]["events"];
};
/** Each job's `collectLv05` order and each scan's phase, kept as they return (AC3 reads them). */
const orders: Record<string, readonly string[]> = {};
const scans: Record<string, string[]> = {};
/** `sw_vers`' stand-in, counting its reads: one at each job's start, one at its end. */
const reads: string[] = [];

/** One job at fixture through `collectLv05`, its STOP-PAID its own journal's. */
async function collect(job: Lv05Job, more: Partial<Lv05Collect> = {}): Promise<Got> {
  const programs = {};
  const seen: string[] = (scans[job.id] = []);
  const o = (stopPaid: string): Lv05Collect => ({
    artifact,
    form: "fixture",
    scan: () => (seen.push("store"), SCAN),
    census: (at) => (seen.push(`census ${at.phase}`), CENSUS),
    memory: (at) => (seen.push(`memory ${at.phase}`), HEAP),
    sw: () => (reads.push(job.id), NAMED_BUILD),
    restored: () => writeFileSync(stopPaid, ""),
    programs,
    raw: false,
    ...more,
  });
  if (job.form === "engine-child") {
    const root = tempRoot("t104g-j4");
    mkdirSync(join(root, "tmp"), { recursive: true });
    const admission = await lv05Journal(tempRoot("t104g-journal"));
    const key = holdKey({ [NAME]: KEY }, NAME);
    const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
    const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: () => 0 };
    const made = await collectLv05(job, { ...deps, ms: 60_000 }, o(admission.stopPaid));
    orders[job.id] = made.ok ? made.value.order : [made.error.code];
    return { ev: contracts.unwrap(made, "t104g"), root, events: admission.journal.events };
  }
  const f = await lv05Fixture(job, programs);
  const made = await collectLv05(job, f.deps, o(f.deps.admission.stopPaid));
  orders[job.id] = made.ok ? made.value.order : [made.error.code];
  const events = f.deps.admission.journal.events;
  return { ev: contracts.unwrap(made, "t104g"), root: f.deps.world.root, events };
}
const inputOf =
  (got: Readonly<Record<string, Got>>, o: Partial<Lv03ReportInput> = {}) =>
  (job: string): Lv03ReportInput => {
    const g = got[job] as Got;
    return {
      build: BUILD,
      journal: { path: "<case root>/journal.json", events: g.events },
      mode: "transport-replay",
      target: { os: "darwin", arch: "arm64", version: "14.4" },
      placeholders: {
        [dirname(process.execPath)]: "<node bin>",
        [g.root]: "<case root>",
        [tmpdir()]: "<tmp>",
      },
      ...o,
    };
  };
const memo: { leg?: ReturnType<typeof run> } = {};
/** The four fixture jobs collected, reported and claimed once for the file. */
const leg = () => (memo.leg ??= run());
async function run() {
  const at = Date.now();
  const got: Record<string, Got> = {};
  for (const job of LV05_JOBS) {
    got[job.id] = await collect(job);
  }
  const evs = Object.fromEntries(Object.entries(got).map(([k, x]) => [k, x.ev]));
  const reports = contracts.unwrap(await lv05Reports(evs, inputOf(got)), "t104g");
  const dir = join(tempRoot("t104g-claims"), "lv05-g0");
  const text = contracts.unwrap(lv05ClaimReport(reports, dir), "t104g");
  const files = Object.fromEntries(
    readdirSync(join(dir, "reports")).map((f) => {
      const file = join(dir, "reports", f);
      return [f, { sha: sha(file), path: HOST_PATH.test(readFileSync(file, "utf8")) }] as const;
    }),
  );
  const claims = (JSON.parse(text) as Regeneration).report;
  return { got, evs, reports, text, claims, files, refused: await variants(evs, got), at };
}
/** Each variant's report alone over its job's evidence: its error code or its report. */
async function variants(evs: Readonly<Record<string, Lv05Evidence>>, got: Record<string, Got>) {
  const alone = async (job: string, e: Lv05Evidence, o: Partial<Lv03ReportInput> = {}) => {
    const made = await lv05Reports({ [job]: e }, inputOf(got, o));
    return made.ok ? made.value[job] : made.error.code;
  };
  const [j1, j2] = [evs.j1, evs.j2] as [Lv05Evidence, Lv05Evidence];
  // SR-03 by content: another job's runs; the HOST cells bound to LV-01's own gate run (its build, its store).
  const lv01 = JSON.parse(
    readFileSync(
      join(ROOT, LV01_REPORTS, readdirSync(join(ROOT, LV01_REPORTS))[0] as string),
      "utf8",
    ),
  ) as LegReport;
  const gateRun = () => ({
    ...{ leg: "LV-01", gate: lv01.gate, artifact: lv01.build.artifact },
    stores: lv01.stores.map((s) => s.id),
  });
  const other = [await alone("j1", { ...j1, runs: j2.runs }), await alone("j1", j1, { gateRun })];
  // The entries' store with a byte-scan hit: every cell it carries holds.
  const hit = j1.stores.map((s, i) => (i === 1 ? { ...s, scan: { ...SCAN, found: ["c1"] } } : s));
  const scanned = await alone("j1", { ...j1, stores: hit });
  return { other, scanned };
}

describe("LV-05's leg report per job (T104g, AC1)", () => {
  it(
    "binds every cell to the build and the job's stores, both checked and scanned, every HOST cell to LV-01's gate run on the job's own store, with no host path",
    async () => {
      const { reports, evs, files } = await leg();
      expect(Object.keys(reports)).toEqual(["j1", "j2", "j3", "j4"]);
      for (const [job, r] of Object.entries(reports)) {
        const e = evs[job] as Lv05Evidence;
        const n = job === "j4" ? 1 : 2;
        console.log(
          `AC1 ${job}: ${String(r.evidence.cells.length)} cells, ${String(r.scope.length)} scope records`,
        );
        expect([r.leg, r.gate, r.stores.length, r.held, r.notScorable.unexpected]).toEqual([
          "LV-05",
          "GATE-LIVE-0",
          n,
          [],
          [],
        ]);
        // T72's checker and the byte scan's three passes over each store: the job's and its entries'.
        expect(r.stores.map((s) => [s.check.violations, Object.keys(s.scan.read).sort()])).toEqual(
          r.stores.map(() => [[], ["blobs", "records", "store"]]),
        );
        expect(e.stores.map((s) => s.role)).toEqual(["job", "entries"].slice(0, n));
        expect(r.evidence.cells.every((c) => c.subjectDigest === artifact)).toBe(true);
        // The HOST cells: each on the job's own store's digest, bound to LV-01 at G0 (C10).
        const host = e.cells.filter((c) => c.gateRun !== undefined);
        expect(
          host.filter(
            (c) =>
              c.gateRun?.leg !== "LV-01" ||
              c.gateRun.artifact !== artifact ||
              c.gateRun.stores.join() !== e.digest,
          ),
        ).toEqual([]);
        const bound = r.cells.filter((c) => c.condition.startsWith("HOST-")).map((c) => c.bound);
        expect([job === "j4" || host.length >= 8, [...new Set(bound)]]).toEqual([
          true,
          job === "j4" ? [] : ["LV-01"],
        ]);
        // Every cell is in the report, as an evidence cell or a scope record.
        const all = [
          ...e.runs.flatMap((x) => x.cells.map((c) => c.id)),
          ...e.cells.map((c) => c.id),
          `lv05/${job}/not-run`,
          ...(job === "j4" ? [] : [`lv05/registry/${job}`]),
        ];
        const kept = [...r.evidence.cells.map((c) => c.id), ...r.scope.map((s) => s.cell)];
        expect(all.filter((c) => !kept.includes(c))).toEqual([]);
      }
      expect(Object.values(files).map((f) => f.path)).toEqual(Array(14).fill(false));
    },
    BOUND,
  );

  it(
    "refuses another job's runs and the HOST cells bound to LV-01's own gate run, and holds a store's byte-scan hit",
    async () => {
      const { other, scanned } = (await leg()).refused;
      expect(other).toEqual(["store_unknown", "host_unbound"]);
      const held = typeof scanned === "string" ? [scanned] : (scanned?.held ?? []);
      expect(held.filter((h) => h.includes(" canary c1"))).toHaveLength(1);
    },
    BOUND,
  );
});

describe("the claims over the ten earlier reports and LV-05's four (T104g, AC2)", () => {
  it(
    "copies LV-01's, LV-03's and LV-02's reports byte-equal and gives every row T104f's reading as its claim",
    async () => {
      const { files, claims, text, reports } = await leg();
      const earlier = [
        [LV01_REPORTS, "LV-01-"],
        [LV03_REPORTS, "LV-03-"],
        [LV02_REPORTS, "LV-02-"],
      ].flatMap(([d, p]) =>
        readdirSync(join(ROOT, d as string))
          .filter((f) => f.startsWith(p as string) && f.endsWith(".json"))
          .map((f) => join(ROOT, d as string, f)),
      );
      expect(earlier).toHaveLength(10);
      for (const f of earlier) {
        const name = f.split("/").at(-1) as string;
        expect([name, files[name]?.sha]).toEqual([name, sha(f)]);
      }
      const inputs = (JSON.parse(text) as Regeneration).inputs.map((i) => i.path.split("/").at(-1));
      const lv05 = ["j1", "j2", "j3", "j4"].map((j) => `LV-05-${j}.json`);
      expect(inputs).toEqual([...earlier.map((f) => f.split("/").at(-1)), ...lv05].sort());
      // Each row's claim is its reading, in each report and in the claims (44 rows).
      for (const [job, r] of Object.entries(reports)) {
        const read = ROWS.map((row) => r.readings[row]?.status);
        expect([job, ROWS.length, read]).toEqual([job, 44, ROWS.map((row) => status(claims, row))]);
      }
      const by = byStatus((row) => status(claims, row));
      console.log(`AC2: ${JSON.stringify(Object.entries(by).map(([k, v]) => [k, v.length]))}`);
      expect([by.pass, by.hold, by["not-run"]?.length, by["not-claimed-at-this-gate"]]).toEqual([
        PASS,
        HOLD,
        31,
        ["REQ-SEC-620"],
      ]);
      // REQ-OBS-319, REQ-SEC-408 and REQ-SEC-415: not run, each with its reason, by the not-run cell only.
      const three = ["REQ-OBS-319", "REQ-SEC-408", "REQ-SEC-415"];
      const cells = Object.values(reports).flatMap((r) => r.evidence.cells);
      const naming = (row: string) =>
        [...new Set(cells.filter((c) => c.requirements.includes(row)).map((c) => c.id))].sort();
      console.log(`AC2 three: ${JSON.stringify(three.map(naming))}`);
      expect(three.map((row) => status(claims, row))).toEqual(three.map(() => "not-run"));
      expect(
        three.map((row) => naming(row).filter((id) => /^lv05\/j\d\/not-run$/u.test(id))),
      ).toEqual(
        three.map(() => [
          "lv05/j1/not-run",
          "lv05/j2/not-run",
          "lv05/j3/not-run",
          "lv05/j4/not-run",
        ]),
      );
      expect(three.every((row) => (reports.j1?.readings[row]?.why ?? "").length > 0)).toBe(true);
      expect([claims.spine.gate, claims.spine.claimable <= 114]).toEqual([118, true]);
      // The registry GET and HEAD: no LV-05 run places them at fixture; each job's scope record names where they are held.
      expect(
        ["j1", "j2", "j3"].map(
          (j) => reports[j]?.scope.find((s) => s.cell === `lv05/registry/${j}`)?.why,
        ),
      ).toEqual(["j1", "j2", "j3"].map(() => [REGISTRY_HELD]));
    },
    BOUND,
  );
});
