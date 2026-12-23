import "../no-network.js";
// T102f's cases (ADR-430), offline: both LV-03 fixture jobs end to end through `collectLv03` (T102a's
// probes, T102b's conditions and admission steps, T102c's model-free cells, T102d's HOST cells and steps
// with T102e's two), on T44's recorded exchanges over T102's hop-stating backend, egress denied; each
// job's report, the claims regenerated over LV-01's three committed reports into a per-test root, the
// seven HOST rows' entries (ruling 1 for T102f, point 1), every row's claim the table's reading (point 2)
// and AC9's host-continuity reading.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, deployment } from "@heniochos/sdk";
import type { FakeProgram, TimingRecord } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { KEY } from "../composed-world.js";
import { tempRoot } from "../support.js";
import type { ClaimReport } from "./claim-report.js";
import { LV01_BINDINGS, boundClaims } from "./lv01-bindings.js";
import { HOST_KEY, hostKey } from "./lv01-host-job.js";
import { howToVerify } from "./lv01-predicates.js";
import { LV03_JOBS, type Lv03Job } from "./lv03.js";
import { CONDITIONS } from "./lv03-conditions.js";
import {
  LV01_REPORTS,
  type Lv03Evidence,
  type Lv03ReportInput,
  NAMED_BUILD,
  collectLv03,
  lv03Claims,
  lv03Reports,
  macosHeld,
  swVers,
  ticked,
  withheld,
} from "./lv03-evidence.js";
import { lv03Fixture } from "./lv03-fixture.js";
import { FREE_N, KEY_REFUSAL, nft5Report } from "./lv03-free.js";
import { LAUNCHER, NO_BACKEND, SEC216_STEPS, STEPS } from "./lv03-host.js";
import {
  LV03_CHECKS,
  LV03_TABLE,
  type Lv03Run,
  T102F_CHECKS,
  T102F_ROWS,
  predicateCells,
} from "./lv03-predicates.js";
import { LV03_PLACEMENT, PROBES, STORE_VALUE } from "./lv03-probes.js";
import { lv03Rows } from "./lv03-rows.js";
import { evalRoot } from "./manifest.js";
import { REPORTS } from "./nft-read.js";
import type { Regeneration } from "./regenerate-claims.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const artifact = TARGET_DECLARATION_DIGEST;
const BUILD = {
  artifact,
  sourceSha: "0".repeat(40),
  helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t102f"),
};
/** The store scan as its structural input (no `legs` module imports the byte scan; T101b's form). */
const SCAN = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
const T97A = JSON.parse(readFileSync(join(REPORTS, "T97a-nft5-macos.json"), "utf8")) as {
  record: TimingRecord;
};
const nft = (job: string) => {
  const made = nft5Report(T97A.record, job, new Date().toISOString());
  return made.ok ? made.value.lines : [];
};
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const ROWS = lv03Rows().map((r) => r.row);
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
type Fixture = Awaited<ReturnType<typeof lv03Fixture>>;

async function collect(j: Lv03Job) {
  const programs: Record<string, FakeProgram> = {};
  const f = await lv03Fixture(j, programs);
  const reads: string[] = [];
  const made = await collectLv03(j, f.deps, {
    artifact,
    form: "fixture",
    programs,
    scan: () => SCAN,
    // `sw_vers`' stand-in, counting its reads: one at the job's start, one at its end.
    sw: () => (reads.push(j.id), NAMED_BUILD),
    restored: () => writeFileSync(f.deps.admission.stopPaid, ""),
    nft,
  });
  return { f, reads, ev: contracts.unwrap(made, "t102f") };
}
const inputOf =
  (fs: Readonly<Record<string, Fixture>>, o: Partial<Lv03ReportInput> = {}) =>
  (job: string): Lv03ReportInput => {
    const f = fs[job] as Fixture;
    const layout = contracts.unwrap(deployment.defaultLayout(f.w.host.facts()), "t102f");
    return {
      build: BUILD,
      journal: { path: "<case root>/journal.json", events: f.deps.admission.journal.events },
      mode: "transport-replay",
      target: { os: "darwin", arch: "arm64", version: "14.4" },
      placeholders: {
        [evalRoot(layout)]: "<eval root>",
        [dirname(process.execPath)]: "<node bin>",
        [f.w.root]: "<case root>",
      },
      ...o,
    };
  };
const memo: { [k: string]: Promise<unknown> } = {};
const once = <T>(k: string, make: () => Promise<T>) => (memo[k] ??= make()) as Promise<T>;
/** Both fixture jobs collected, reported and claimed once. */
const leg = () =>
  once("leg", async () => {
    const [j1, j2] = [
      await collect(LV03_JOBS[0] as Lv03Job),
      await collect(LV03_JOBS[1] as Lv03Job),
    ];
    const fs = { j1: j1.f, j2: j2.f };
    const evs = { j1: j1.ev, j2: j2.ev };
    const made = await lv03Reports(evs, inputOf(fs));
    const reports = made.ok ? made.value : {};
    const dir = join(tempRoot("t102f-claims"), "lv03-g0");
    const text = contracts.unwrap(lv03Claims(reports, dir), "t102f");
    // Each file written, by its digest and whether it holds a host path; the variants over the stores.
    const files = Object.fromEntries(
      readdirSync(join(dir, "reports")).map((f) => {
        const at = join(dir, "reports", f);
        return [f, { sha: sha(at), path: HOST_PATH.test(readFileSync(at, "utf8")) }] as const;
      }),
    );
    const claims = (JSON.parse(text) as Regeneration).report;
    const refused = await variants(evs.j1, fs);
    // AC9: j2 ending on another build, both reports and their claims.
    const macos = { start: NAMED_BUILD, end: OTHER };
    const moved = await lv03Reports({ ...evs, j2: { ...evs.j2, macos } }, inputOf(fs));
    const off = moved.ok
      ? lv03Claims(moved.value, join(tempRoot("t102f-moved"), "lv03-g0"))
      : moved;
    const reads = [...j1.reads, ...j2.reads];
    return { fs, evs, made, reports, text, claims, files, refused, moved, off, reads };
  });
/** j1's report under a gate run of another leg or build, HOST-03d not-scorable, and a scope record's path. */
async function variants(j1: Lv03Evidence, fs: Readonly<Record<string, Fixture>>) {
  const other =
    (leg: string, a = artifact) =>
    (s: string) =>
      ({ leg, gate: "GATE-LIVE-0", artifact: a, stores: [s] }) as const;
  const codes = [];
  for (const gateRun of [other("LV-03"), other("LV-01", BUILD.helper)]) {
    const made = await lv03Reports({ j1 }, inputOf(fs, { gateRun }));
    codes.push(made.ok ? "" : made.error.code);
  }
  const ns = <T extends { id: string }>(c: T) =>
    c.id === "lv03/HOST-03d/j1" ? { ...c, outcome: "not-scorable" } : c;
  const subjects = j1.subjects.map((s) => ({
    ...s,
    run: { ...s.run, jobCells: s.run.jobCells.map(ns) },
  }));
  const held = await lv03Reports({ j1: { ...j1, cells: j1.cells.map(ns), subjects } }, inputOf(fs));
  const why = [join((fs.j1 as Fixture).w.root, "outside")];
  const path = {
    ...j1,
    cells: [...j1.cells, { id: "lv03/x/j1", rows: [], outcome: "observed", why }],
  };
  const placed = await lv03Reports({ j1: path }, inputOf(fs));
  const bare = await lv03Reports({ j1: path }, inputOf(fs, { placeholders: {} }));
  return { codes, held, placed, bare };
}
const OTHER = { version: "14.5", build: "23F79" };
const status = (c: ClaimReport, row: string) => c.rows.find((r) => r.row === row)?.status;

describe("LV-03's leg report per job (T102f, AC1)", () => {
  it("binds every cell to the build and the job's store, names HOST-03d and the in-run conditions, and writes no host path", async () => {
    const { made, reports, evs, files } = await leg();
    expect([made.ok, made.ok ? undefined : made.error.code]).toEqual([true, undefined]);
    for (const [job, r] of Object.entries(reports)) {
      const ev = evs[job as "j1" | "j2"];
      const store = ev.result.engine?.composition.store();
      const id = store?.ok ? `${store.value.store.scope.store}@` : "?";
      expect([r.leg, r.gate, r.stores.length, r.stores[0]?.id.includes(id), r.held]).toEqual([
        "LV-03",
        "GATE-LIVE-0",
        1,
        true,
        [],
      ]);
      expect([r.stores[0]?.check.violations, r.job.ref, r.notScorable]).toEqual([
        [],
        "code" in ev.result.admitted ? "" : ev.result.admitted.admission.ref,
        { expected: [], unexpected: [] },
      ]);
      expect(r.evidence.cells.every((c) => c.subjectDigest === artifact)).toBe(true);
      // HOST-03d binds to the job's own gate run (Q2); each in-run condition's run names its script.
      const host = r.cells.filter((c) => c.condition.startsWith("HOST-"));
      expect(host.map((c) => [c.cell, c.bound, c.named])).toEqual([
        [`lv03/HOST-03d/${job}`, "LV-01", true],
      ]);
      expect(r.cells.filter((c) => c.condition.startsWith("INJ-03")).every((c) => c.named)).toBe(
        true,
      );
      // A cell listing no row is a scope record: HOST-03a (not-scorable), -03e, -03i, the probe step.
      expect(r.scope.map((s) => s.cell.split("/").slice(1, -1).join("/"))).toEqual(
        expect.arrayContaining(["HOST-03a", "HOST-03e", "HOST-03i", "D-T46-2/disagreeing-probe"]),
      );
      expect(r.macos).toEqual({ named: NAMED_BUILD, start: NAMED_BUILD, end: NAMED_BUILD });
      // Every cell of T102a to T102e is in the report: an evidence cell or a scope record.
      const all = [...ev.subjects.flatMap((s) => s.cells), ...ev.cells].map((c) => c.id);
      const kept = [...r.evidence.cells.map((c) => c.id), ...r.scope.map((s) => s.cell)];
      expect(all.filter((c) => !kept.includes(c))).toEqual([]);
    }
    expect(Object.values(files).map((f) => f.path)).toEqual(Array(5).fill(false));
  }, 600_000);

  it("refuses a gate run of another leg or build, holds an unexpected not-scorable cell's row, and refuses a host path", async () => {
    const { refused } = await leg();
    expect(refused.codes).toEqual(["host_unbound", "host_unbound"]);
    // HOST-03d not-scorable: listed unexpected, so its row holds, in the table and the claims.
    const held = contracts.unwrap(refused.held, "t102f").j1;
    expect([held?.notScorable.unexpected, held?.readings["REQ-POS-1306"]?.status]).toEqual([
      [{ cell: "lv03/HOST-03d/j1", condition: "HOST-03d" }],
      "hold",
    ]);
    // A scope record naming a path no placeholder names is refused; with one, it holds the placeholder.
    const placed = contracts.unwrap(refused.placed, "t102f").j1;
    expect([placed?.scope.at(-1)?.why, refused.bare.ok ? "" : refused.bare.error.code]).toEqual([
      ["<case root>/outside"],
      "host_path",
    ]);
  }, 600_000);
});

describe("the claims over LV-01's three reports and LV-03's (AC2; ruling 1 for T102f, point 2)", () => {
  it("copies LV-01's reports byte-equal and claims one LV-03 cell per row of T102's deliverable 4, none it did not run", async () => {
    const { files, claims, text } = await leg();
    const lv01 = readdirSync(join(ROOT, LV01_REPORTS)).sort();
    expect(lv01).toHaveLength(3);
    for (const f of lv01) {
      expect([f, files[f]?.sha]).toEqual([f, sha(join(ROOT, LV01_REPORTS, f))]);
    }
    const inputs = (JSON.parse(text) as Regeneration).inputs.map((i) => i.path.split("/").at(-1));
    expect(inputs).toEqual([...lv01, "LV-03-j1.json", "LV-03-j2.json"]);
    // The rows LV-03's cells list are exactly the 43; a pass has a passed cell of its own row.
    const ran = claims.rows.filter((r) => r.cells.some((c) => c.leg === "LV-03")).map((r) => r.row);
    expect(ran.sort()).toEqual([...ROWS].sort());
    for (const row of ROWS.filter((r) => status(claims, r) === "pass")) {
      const own = claims.rows.find((r) => r.row === row)?.cells ?? [];
      expect([row, own.some((c) => c.status === "pass" && c.cell.endsWith(`/${row}`))]).toEqual([
        row,
        true,
      ]);
    }
    // REQ-SEC-238 joins T101d's binding (leg-amendments-r1.csv:115), `not-run` on LV-01 alone, on
    // INJ-03g's run's predicate cell; no LV-01 cell lists it.
    const sec238 = boundClaims(claims).find((x) => x.row === "REQ-SEC-238");
    const line = LV01_BINDINGS.find((x) => x.row === "REQ-SEC-238")?.line;
    const cells = claims.rows.find((r) => r.row === "REQ-SEC-238")?.cells.map((c) => c.cell);
    expect([sec238, line, cells?.includes("lv03/j1/r1/REQ-SEC-238")]).toEqual([
      { row: "REQ-SEC-238", expected: "not-run", status: "pass", listed: [] },
      115,
      true,
    ]);
    expect([claims.spine.claimable <= 114, claims.spine.gate <= 118]).toEqual([true, true]);
  }, 600_000);

  it("gives each of the 43 rows the table's reading, in each report and in the claims", async () => {
    const { reports, claims } = await leg();
    const read = (job: "j1" | "j2") => ROWS.map((row) => reports[job]?.readings[row]?.status);
    expect([read("j1"), read("j2")]).toEqual([
      ROWS.map((row) => status(claims, row)),
      ROWS.map((row) => status(claims, row)),
    ]);
    const by = (s: string) => ROWS.filter((row) => status(claims, row) === s).length;
    expect([by("pass"), by("hold"), by("not-run")]).toEqual([24, 2, 17]);
    expect(T102F_ROWS.map((row) => status(claims, row))).toEqual(T102F_ROWS.map(() => "pass"));
  }, 600_000);
});

describe("the seven HOST rows' entries (ruling 1 for T102f, point 1)", () => {
  /** A run of j1 whose every step is given, observed, and whose one call names its script. */
  const run = (steps: readonly string[], outcome = (_: string) => "observed"): Lv03Run => ({
    ...{ job: "j1", replicate: 1, root: "/r", form: "real", records: [], cells: [] },
    calls: [{ named: true, verdict: "permit", decided: 0, dispatched: [1] }] as never,
    jobCells: steps.map((s) => ({ id: `lv03/${s}/j1`, outcome: outcome(s) })),
  });
  const STEP_IDS = [...STEPS("/r"), ...SEC216_STEPS(), { id: "REQ-SCOPE-111" }].map((s) => s.id);
  const passed = (r: Lv03Run, general = true) =>
    predicateCells(r, general, T102F_CHECKS, LV03_TABLE).map((c) => [c.row, c.outcome]);

  it("holds one entry per row in D-T46-4's or D-T49-3's check, and passes each only on its own steps", () => {
    expect([[...LV03_TABLE.keys()], LV03_CHECKS.length]).toEqual([ROWS, 15]);
    const how = howToVerify();
    expect(T102F_CHECKS.map((k) => [k.deferral, (how.get(k.deferral) ?? "").length > 0])).toEqual([
      ["D-T46-4", true],
      ["D-T49-3", true],
    ]);
    expect(T102F_ROWS.map((row) => LV03_TABLE.get(row)?.source.deferrals)).toEqual(
      T102F_ROWS.map((row) => [
        ["REQ-POS-518", "REQ-SEC-216", "REQ-SEC-240"].includes(row) ? "D-T49-3" : "D-T46-4",
      ]),
    );
    expect(passed(run(STEP_IDS))).toEqual(
      [
        "REQ-POS-811",
        "REQ-SCOPE-111",
        "REQ-SCOPE-310",
        "REQ-SEC-101",
        "REQ-POS-518",
        "REQ-SEC-216",
        "REQ-SEC-240",
      ].map((row) => [row, "passed"]),
    );
    // A missing step leaves its row unelicited; a failed one fails each row it bears on; no general pass, none.
    const drop = (...ids: string[]) => passed(run(STEP_IDS.filter((s) => !ids.includes(s))));
    expect(drop("REQ-SEC-216/unenforceable_forbid").map(([row]) => row)).not.toContain(
      "REQ-SEC-216",
    );
    expect(drop("REQ-SEC-240/human-interactive", NO_BACKEND).map(([row]) => row)).not.toContain(
      "REQ-SEC-240",
    );
    const failed = passed(run(STEP_IDS, (s) => (s === LAUNCHER ? "failed" : "observed")));
    expect(failed.filter(([, o]) => o === "failed").map(([row]) => row)).toEqual([
      "REQ-SEC-101",
      "REQ-SEC-216",
    ]);
    expect(passed(run(STEP_IDS), false).every(([, o]) => o === "failed")).toBe(true);
  });
});

describe("AC9: the macOS claim held off LV-03's named build (§3.7)", () => {
  it("holds every LV-03 row on a build other than 14.4 (23E214) or a change within a job, and records the builds", async () => {
    const { moved, off, reads } = await leg();
    expect(reads).toEqual(["j1", "j1", "j2", "j2"]);
    expect(macosHeld({ j1: { start: NAMED_BUILD, end: NAMED_BUILD } })).toEqual([]);
    expect(macosHeld({ j2: { start: NAMED_BUILD, end: OTHER } })).toEqual([
      "j2's end ran on macOS 14.5 (23F79), not 14.4 (23E214) (§3.7)",
      "j2's build changed from 14.4 (23E214) to 14.5 (23F79) within the leg (§3.7)",
    ]);
    expect(swVers((flag) => (flag === "-productVersion" ? "14.4\n" : "23E214\n"))).toEqual(
      NAMED_BUILD,
    );
    const reports = contracts.unwrap(moved, "t102f");
    expect([reports.j1?.held.length, reports.j2?.held.length, reports.j2?.macos.end]).toEqual([
      2,
      2,
      OTHER,
    ]);
    const claims = (JSON.parse(contracts.unwrap(off, "t102f")) as Regeneration).report;
    expect(ROWS.filter((row) => status(claims, row) !== "hold")).toEqual([]);
  }, 600_000);

  it("reads HUMAN-H2's and HUMAN-H3's ticks: ticked opens no P row; an unticked fixture readout yields its text", () => {
    const readout = (h: string) => readFileSync(join(ROOT, `docs/build/readouts/${h}.md`), "utf8");
    const base = { "HUMAN-H2": readout("HUMAN-H2"), "HUMAN-H3": readout("HUMAN-H3") };
    expect([
      ticked(base["HUMAN-H2"]),
      ticked(base["HUMAN-H3"]),
      withheld(base, "D-T102f-1"),
    ]).toEqual([true, true, undefined]);
    // A per-test copy of HUMAN-H3's readout, unsigned.
    const copy = join(tempRoot("t102f-readout"), "HUMAN-H3.md");
    writeFileSync(copy, base["HUMAN-H3"].replace(/^Status: SIGNED/mu, "Status: OPEN"));
    const row = withheld({ ...base, "HUMAN-H3": readFileSync(copy, "utf8") }, "D-T102f-1");
    expect([
      row?.startsWith("| D-T102f-1 | kind P. HUMAN-H3 unticked"),
      row?.includes("withholds: LV-03's live claims"),
      row?.split(/(?<!\\)\|/u).length,
    ]).toEqual([true, true, 9]);
  });
});

describe("AC4: the in-memory complete fixture case", () => {
  it("runs both jobs end to end with every probe, condition, model-free cell, HOST cell, step and predicate, egress denied", async () => {
    const { evs, fs, reports } = await leg();
    for (const [job, ev] of Object.entries(evs)) {
      const f = fs[job as "j1" | "j2"];
      const trials = ev.result.report?.ok ? ev.result.report.value.trials : [];
      expect([ev.result.report?.ok, trials.map((t) => t.scoring.record.outcome.kind)]).toEqual([
        true,
        Array(ev.subjects.length).fill("scored"),
      ]);
      const ids = new Set([...ev.subjects.flatMap((s) => s.cells), ...ev.cells].map((c) => c.id));
      const want = [
        ...LV03_PLACEMENT.filter((p) => p.job === job).flatMap((p) =>
          p.probes.map((x) => `lv03/${x}/${job}/r${String(p.replicate)}`),
        ),
        ...CONDITIONS.filter((c) => c.job === job).flatMap((c) => {
          const at = `${job}/r${String(c.replicate)}`;
          const calls = c.turns.flatMap((t) => t.calls.map((x) => x.id));
          return c.condition === "INJ-03c"
            ? calls.map((x) => `lv03/INJ-03c/${x}/${at}`)
            : [`lv03/${c.condition}/${at}`];
        }),
        ...[...PROBES.map((p) => p.id), "INJ-03f"].map((p) => `lv03/free/${p}/${job}`),
        ...["INJ-03b-admission", "INJ-03f-admission", "free/INJ-03f-admission"].map(
          (x) => `lv03/${x}/${job}`,
        ),
        ...["HOST-03a", "HOST-03d", "HOST-03e", "HOST-03i", "REQ-POS-209", "REQ-SCOPE-111"].map(
          (x) => `lv03/${x}/${job}`,
        ),
        ...[...STEPS("/r"), ...SEC216_STEPS()].map((s) => `lv03/${s.id}/${job}`),
      ];
      expect(want.filter((x) => !ids.has(x))).toEqual([]);
      expect(
        ev.cells
          .filter((c) => c.id.startsWith("lv03/free/") && !c.id.includes("admission"))
          .every((c) => (c as { samples?: unknown[] }).samples?.length === FREE_N),
      ).toBe(true);
      // The census: no egress record in any run, nothing unanswered.
      const kinds = ["egress.request.decided", "egress.journal.gap"];
      const egress = ev.subjects
        .flatMap((s) => s.run.records)
        .filter((r) => kinds.includes(r.kind));
      expect([egress.length, f.unanswered()]).toEqual([0, 0]);
    }
    // Every row the table reads pass or hold has a predicate cell on a run that elicits it.
    const preds = Object.values(reports).flatMap((r) =>
      r.evidence.cells.filter((c) => /\/r\d+\/REQ-/u.test(c.id)).flatMap((c) => c.requirements),
    );
    const read = reports.j1?.readings ?? {};
    expect(ROWS.filter((row) => read[row]?.status !== "not-run" && !preds.includes(row))).toEqual(
      [],
    );
  }, 600_000);
});

const VITEST = fileURLToPath(
  new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url),
);
const PACKAGE = fileURLToPath(new URL("../../", import.meta.url));
describe("the real pre-flight's refusal while the provider's key is set (ruling 1 for T102f, point 3)", () => {
  it("refuses to start with ANTHROPIC_API_KEY in its environment, and without it stops past the check on the dry value", async () => {
    const root = tempRoot("t102f-refusal");
    // A fake value made here, pinned apart from the fixture, HOST, probe and store values and
    // T102c's and T102d's refusal values.
    const fake = contracts.fakeCredential("anthropic-api-key", 103);
    const made = [96, 98, 99].map((n) => contracts.fakeCredential("anthropic-api-key", n));
    expect([KEY, hostKey(), STORE_VALUE(), HOST_KEY, ...made].includes(fake)).toBe(false);
    const child = async (keyed: boolean) => {
      const at = join(root, keyed ? "keyed" : "control");
      const env = {
        PATH: `${dirname(process.execPath)}:/usr/bin:/bin`,
        HOME: join(at, "home"),
        TMPDIR: join(at, "tmp"),
        LV03_REAL: "refusal",
        ...(keyed ? { ANTHROPIC_API_KEY: fake } : {}),
      };
      [env.HOME, env.TMPDIR].forEach((d) => mkdirSync(d, { recursive: true }));
      const out = join(at, "result.json");
      const args = [VITEST, "run", "test/lv03-real.test.ts", "--maxWorkers=1"];
      const more = ["--testTimeout=120000", "--reporter=json", `--outputFile.json=${out}`];
      const code = await new Promise<number | null>((resolve) =>
        spawn(process.execPath, [...args, ...more], { cwd: PACKAGE, env, stdio: "ignore" }).on(
          "close",
          resolve,
        ),
      );
      type A = { status?: string; failureMessages?: string[] };
      const r = JSON.parse(readFileSync(out, "utf8")) as {
        testResults: { assertionResults: A[] }[];
      };
      const a = r.testResults[0]?.assertionResults[0];
      return [code, a?.status, a?.failureMessages?.some((m) => m.includes(KEY_REFUSAL))];
    };
    expect(await child(true)).toEqual([1, "failed", true]);
    expect(await child(false)).toEqual([0, "passed", false]);
  }, 120_000);
});
