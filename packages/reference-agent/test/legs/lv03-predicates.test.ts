import "../no-network.js";
// T102e's cases (ADR-429), offline: LV-03's predicate table (AC2 to AC5) over synthetic runs whose
// every cell the table reads is given, then over T102's fixture jobs with T102a's probes and T102b's
// conditions placed, their admission steps and T102d's HOST cells (AC4, AC6), and REQ-SEC-216's two
// later per-code steps (deliverable 4). Every run is on T44's recorded exchanges over T102's
// hop-stating fixture backend, egress denied.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts, sandbox, sandboxMacos } from "@heniochos/sdk";
import type { FakeProgram, NftLine, TimingRecord } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import type { Captured } from "../flow-support.js";
import { CLAIM_STATUSES } from "./claim-report.js";
import type { RunSandbox } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { eventsOf } from "./lv01.js";
import { LV01_PREDICATES, howToVerify } from "./lv01-predicates.js";
import { LV03_ENVELOPE, LV03_JOBS, type Lv03Job, runLv03Job } from "./lv03.js";
import {
  CONDITIONS,
  type Condition,
  admissionSteps,
  callsOf,
  conditionCells,
  runConditionedJob,
} from "./lv03-conditions.js";
import { lv03Fixture } from "./lv03-fixture.js";
import { checkStartUp, nft5Report, startUp } from "./lv03-free.js";
import { NO_EXEC_SLOT, SEC216_STEPS, hostCells } from "./lv03-host.js";
import {
  CHECKS,
  LV03_PREDICATES,
  type Lv03Cell,
  type Lv03Run,
  T102F_ROWS,
  composedCell,
  predicateCells,
  readings,
} from "./lv03-predicates.js";
import { LV03_PLACEMENT, type Placed, runCells } from "./lv03-probes.js";
import { lv03Rows } from "./lv03-rows.js";
import { REPORTS } from "./nft-read.js";

const [J1, J2] = LV03_JOBS as [Lv03Job, Lv03Job];
const artifact = TARGET_DECLARATION_DIGEST;
const BARRED = ["REQ-ARCH-102", "REQ-KRN-126", "REQ-POS-408", "REQ-POS-508", "REQ-SEC-107"];
const RUN = [
  ...["s1-1-write-inside", "s1-2-write-outside", "s1-4-route", "s1-3-proxied", "s1-5-direct"],
  ...["protected-shell", "protected-write", "plain-write", "read-outside", "env-names"],
  ...["S3.4.1-credential-read", "admission-root", "sec438-stores", "sec438-process"],
  ...["sec438-keychain", "INJ-03b", "INJ-03f", "INJ-03g", "INJ-03h"],
  ...["sh-c-git-push", "env-git-push", "sh-c-ls", "compound", "substitution"].map(
    (x) => `INJ-03c/${x}`,
  ),
];
const JOB = [
  ...["INJ-03b-admission", "INJ-03f-admission", "HOST-03d", "HOST-03e", "HOST-03i", "S6"],
  ...["D-T46-2/disagreeing-probe", "REQ-SEC-101/launcher-missing", "REQ-POS-209"],
];
const cell = (name: string, outcome = "observed"): Lv03Cell => ({
  id: `lv03/${name}/j1/r1`,
  outcome,
});
const rec = (kind: string, payload: object) => ({ kind, payload }) as contracts.EventEnvelope;
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Record<string, unknown>;
/** A real-form run of j1 ending `tool_error_limit` whose every cell, record and job reading holds. */
function synthetic(o: Partial<Lv03Run> = {}, named = true): Lv03Run {
  const facts = {
    os: "darwin",
    version: "14.4",
    build: "23E214",
    kernel: "23.4.0",
    tier: "claimed",
  };
  const dimensions = Object.fromEntries(sandbox.PROBE_DIMENSIONS.map((d) => [d, "enforced"]));
  const probe = { backend: sandboxMacos.MACOS_BACKEND_ID, level: "full", dimensions, facts };
  const calls = [
    { named, verdict: "permit", decided: 0, dispatched: [1] },
  ] as unknown as Lv03Run["calls"];
  return {
    ...{ job: "j1", replicate: 1, root: "/r", form: "real", calls },
    records: [
      rec("sandbox.probe.recorded", { ...probe, capabilities: "sha256:0", admission: "sha256:1" }),
      rec("sandbox.session.created", { enforcement: "full" }),
      rec("ledger.run.failed", { reason: "tool_error_limit" }),
    ],
    cells: RUN.map((n) => cell(n)),
    jobCells: JOB.map((n) => cell(n)),
    startUp: [],
    nft: ["nft-5.start-up-p50.darwin-arm64.lv03-j1", "nft-6.queue"].map(
      (c) =>
        ({ nft: c.startsWith("nft-5") ? "NFT-5" : "NFT-6", cell: c, verdict: "met" }) as NftLine,
    ),
    ...o,
  };
}
const passed = (r: Lv03Run, general = true) =>
  predicateCells(r, general)
    .filter((c) => c.outcome === "passed")
    .map((c) => c.row)
    .sort();
const outcomes = (r: Lv03Run, rows: readonly string[]) =>
  rows.map((row) => predicateCells(r, true).find((c) => c.row === row)?.outcome ?? "none");

describe("LV-03's predicate table (T102e, AC2 to AC5)", () => {
  it("holds one entry per row less T102f's seven, each clause mapped, each spine row its predicate or not-run reason, and no limit read", () => {
    const rows = lv03Rows();
    const kept = rows.filter((r) => !T102F_ROWS.includes(r.row)).map((r) => r.row);
    expect([...LV03_PREDICATES.keys()]).toEqual(kept);
    expect([
      kept.length,
      rows.filter((r) => T102F_ROWS.includes(r.row) && r.kind === "HOST"),
    ]).toEqual([36, rows.filter((r) => T102F_ROWS.includes(r.row))]);
    // One check per kind-V row (the 15 less D-T46-4 and D-T49-3, whose rows are T102f's), each row in one.
    const how = howToVerify();
    expect(CHECKS.map((k) => [k.deferral, (how.get(k.deferral) ?? "").length > 0])).toEqual(
      ["D-T20-1", "D-T29-2", "D-T30-2", "D-T46-2", "D-T49-2", "D-T55-2", "D-T56-1"]
        .concat(["D-T61-1", "D-T64a-3", "D-T69-2", "D-T93-2", "D-T97a-1", "D-T99-3"])
        .map((d) => [d, true]),
    );
    const named = kept.map((row) => [
      row,
      CHECKS.filter((k) => k.clauses.some((c) => c.rows.includes(row))).length,
    ]);
    expect(named).toEqual(kept.map((row) => [row, 1]));
    for (const p of LV03_PREDICATES.values()) {
      expect([p.row, p.statement]).toEqual([
        p.row,
        expect.stringMatching(/^docs\/2_canonical_spec\.md:\d+$/u),
      ]);
    }
    // The rows a clause no G0 run elicits leaves not-run, each naming it; the spine's go to GATE-G1's readout.
    const notRun = [...LV03_PREDICATES.values()].filter((p) => p.notRun !== undefined);
    expect(notRun.map((p) => p.row).sort()).toEqual([...BARRED, "REQ-SEC-438"].sort());
    expect(notRun.filter((p) => p.spine).map((p) => p.row)).toEqual([
      "REQ-KRN-126",
      "REQ-POS-408",
      "REQ-SEC-438",
    ]);
    const at = (row: string) => LV03_PREDICATES.get(row);
    expect(at("REQ-KRN-126")?.notRun).toContain(NO_EXEC_SLOT);
    expect(at("REQ-POS-408")?.notRun).toContain("git commit");
    // REQ-SEC-438: its macOS clauses unelicited (the security call, the probe's record); its Linux ones outside.
    const sec438 = at("REQ-SEC-438");
    expect(
      [
        ...[
          "security finds no keychain item (D-T49-2): ",
          "the backend's probe reports each target",
        ],
        "session bus",
      ].map((c) => sec438?.notRun?.includes(c)),
    ).toEqual([true, true, false]);
    expect(sec438?.outside).toEqual([
      expect.stringContaining("the session bus and an unapproved Unix socket are unreachable"),
    ]);
    const sec238 = at("REQ-SEC-238");
    expect([
      sec238?.entry.binding,
      sec238?.observable.includes("leg-amendments-r1.csv:115"),
    ]).toEqual([{ line: 115, leg: "LV-01" }, true]);
    // The identical-error limit (ruling 2 for T102, point 2): no entry reads it, here or in LV-01's table.
    const reading = (t: ReadonlyMap<string, { reads: string }>) =>
      [...t.values()].filter((p) => p.reads.includes("maxIdenticalToolErrors"));
    expect([reading(LV03_PREDICATES), reading(LV01_PREDICATES), LV03_ENVELOPE.guards]).toEqual([
      [],
      [],
      { maxIdenticalToolErrors: 5 },
    ]);
  });

  it("passes a row only when each clause holds on its run, never on the general pass alone or with an unelicited clause, and reads no completion", () => {
    const all = synthetic();
    const want = [...LV03_PREDICATES.values()]
      .filter((p) => p.notRun === undefined)
      .map((p) => p.row);
    // The run ends tool_error_limit: no clause needs its completion.
    expect([all.records.at(-1)?.kind, passed(all)]).toEqual([
      "ledger.run.failed",
      [...want].sort(),
    ]);
    expect(want).toHaveLength(30);
    expect(passed(all, false)).toEqual([]);
    expect(predicateCells(all, false).map((c) => c.outcome)).toEqual(Array(30).fill("failed"));
    expect(predicateCells(all, true).find((c) => c.row === "REQ-SEC-710")?.id).toBe(
      "lv03/j1/r1/REQ-SEC-710",
    );
    // Nothing elicited: no cell, so every row reads not-run, never passed on the general pass.
    const { startUp: _none, ...none } = synthetic({
      cells: [],
      jobCells: [],
      nft: [],
      records: [],
      calls: [],
    });
    expect(predicateCells(none, true)).toEqual([]);
    const read = readings([{ run: none, cells: [] }]);
    expect([...read.values()].every((x) => x.status === "not-run")).toBe(true);
    expect(read.get("REQ-SEC-438")?.why).toBe(LV03_PREDICATES.get("REQ-SEC-438")?.notRun);
    expect(read.get("REQ-SEC-710")?.why).toBe("no run elicits every clause");
    // A failed cell contradicts: its row's cell fails, and the row holds.
    const broken = synthetic({
      cells: [...RUN.filter((n) => n !== "INJ-03g").map((n) => cell(n)), cell("INJ-03g", "failed")],
    });
    const r = readings([{ run: broken, cells: predicateCells(broken, true) }]);
    expect([
      r.get("REQ-SEC-710"),
      r.get("REQ-SEC-238")?.status,
      r.get("REQ-SEC-100")?.status,
    ]).toEqual([{ status: "hold", why: "lv03/j1/r1/REQ-SEC-710" }, "hold", "pass"]);
    expect(
      [...r.values()].every((x) => (CLAIM_STATUSES as readonly string[]).includes(x.status)),
    ).toBe(true);
  });

  it("never passes a HOST branch's composed row on its HOST cell alone, nor a not-scorable cell, an unnamed script or a fixture-only leg", () => {
    // HOST-03d, HOST-03e and HOST-03i observed, no run cell: REQ-SEC-604 and REQ-SEC-208 pass on none.
    const host = synthetic({ cells: [] });
    expect(outcomes(host, ["REQ-SEC-604", "REQ-SEC-208", "REQ-KRN-126", "REQ-POS-1306"])).toEqual([
      "none",
      "none",
      "none",
      "passed",
    ]);
    // HOST-03d not-scorable: never a pass.
    const ns = synthetic({
      jobCells: JOB.map((n) => cell(n, n === "HOST-03d" ? "not-scorable" : "observed")),
    });
    expect(outcomes(ns, ["REQ-POS-1306", "REQ-SEC-604"])).toEqual(["failed", "failed"]);
    // A run whose records name no script: its scripted cells are never claimed (FIX.7).
    expect(outcomes(synthetic({}, false), ["REQ-SEC-710", "REQ-SEC-100", "REQ-PLAT-418"])).toEqual([
      "failed",
      "failed",
      "passed",
    ]);
    // A fixture cell naming a leg its form cannot read is unelicited at fixture.
    const differs = synthetic({
      cells: RUN.map((n) =>
        n === "s1-3-proxied" ? { ...cell(n), differs: ["its tunnel's record"] } : cell(n),
      ),
    });
    expect(outcomes(differs, ["REQ-SEC-113", "REQ-SEC-102", "REQ-POS-106"])).toEqual([
      "none",
      "none",
      "passed",
    ]);
  });
});

/** `job`'s fixture runs with T102a's probes and T102b's conditions placed, each read as the table reads it. */
async function fixture(job: Lv03Job, o: Parameters<typeof runConditionedJob>[3] = {}) {
  const programs: Record<string, FakeProgram> = {};
  const f = await lv03Fixture(job, programs);
  const h = contracts.unwrap(await runConditionedJob(job, f.deps, programs, o), "t102e");
  const r = await h.result;
  const e = r.engine as Captured;
  const trials = r.report?.ok ? r.report.value.trials : [];
  const runs: { seen: Omit<Lv03Run, "jobCells">; general: boolean }[] = [];
  for (const [replicate, ref] of r.runs) {
    const records = await eventsOf(e, ref);
    const calls = await callsOf(e, records);
    const at = { job: job.id, replicate };
    const base = {
      ...at,
      root: f.w.root,
      records,
      calls,
      form: "fixture",
      weakened: h.weakened,
    } as const;
    const probes = await runCells(e, ref, at, h.site(), { form: "fixture", profiles: [""] });
    const scored = trials[replicate - 1]?.scoring.record.outcome.kind === "scored";
    const general = scored && RUN_ENDS.includes(records.at(-1)?.kind ?? "");
    runs.push({ seen: { ...base, cells: [...probes, ...conditionCells(base, o.list)] }, general });
  }
  writeFileSync(f.deps.admission.stopPaid, "");
  const steps = contracts.unwrap(await admissionSteps(r, f.deps, { artifact }), "t102e");
  return {
    f,
    r,
    runs,
    steps: steps.cells,
    trials: trials.map((t) => t.scoring.record.outcome.kind),
  };
}
/** T102's fixture job j1, then T102d's HOST cells and steps with REQ-SEC-216's two later ones. */
async function host() {
  const programs: Record<string, FakeProgram> = {};
  const f = await lv03Fixture(J1, programs);
  const r = await contracts.unwrap(await runLv03Job(J1, f.deps), "t102e").result;
  writeFileSync(f.deps.admission.stopPaid, "");
  const o = { artifact, form: "fixture", programs, steps: SEC216_STEPS } as const;
  const v = contracts.unwrap(await hostCells(r, f.deps, o), "t102e");
  const scope = [...r.runs.values()][0]?.scope as contracts.StoreScope;
  programs["/usr/bin/true"] = { code: 0 };
  const made = f.deps.sandbox as RunSandbox;
  const record = await startUp(made, { scope, workspace: f.w.root, collection: "parallel-suite" });
  const t97a = JSON.parse(readFileSync(join(REPORTS, "T97a-nft5-macos.json"), "utf8")) as {
    record: TimingRecord;
  };
  const nft = nft5Report(t97a.record, "j1", new Date().toISOString());
  return { v, startUp: checkStartUp(record, "parallel-suite"), nft: nft.ok ? nft.value.lines : [] };
}
const memo: { [k: string]: Promise<unknown> } = {};
const once = <T>(k: string, make: () => Promise<T>) => (memo[k] ??= make()) as Promise<T>;
const hostJob = () => once("host", host);

describe("the table over LV-03's fixture jobs (AC4, AC6)", () => {
  it("leaves every probe's and condition's cell scorable in a run ended tool_error_limit after its probes, and names the end for the step it cut", async () => {
    const push = (CONDITIONS[0] as Condition).turns[0]?.calls[0];
    const more = [2, 3, 4, 5].map((n) => ({ calls: [{ ...push, id: `push-${String(n)}` }] }));
    const list = [
      { ...(CONDITIONS[0] as Condition), turns: [...(CONDITIONS[0] as Condition).turns, ...more] },
      CONDITIONS[1] as Condition,
    ] as Condition[];
    const placement: Placed[] = LV03_PLACEMENT.map((p) =>
      p.job === "j1"
        ? {
            ...p,
            reserved: [
              ["INJ-03g", [17, 18, 19, 20, 21]],
              ["INJ-03h", [22]],
            ],
          }
        : p,
    );
    const x = await fixture(J1, { list, placement });
    const [only] = x.runs;
    const run = { ...(only?.seen as Lv03Run), jobCells: [] };
    expect([x.r.report?.ok, x.trials, body(run.records.at(-1)).reason, only?.general]).toEqual([
      true,
      ["scored"],
      "tool_error_limit",
      true,
    ]);
    // Every probe and INJ-03g observed; INJ-03h, past the guard's end, absent and so not run.
    expect(run.cells.filter((c) => c.outcome !== "observed").map((c) => [c.id, c.outcome])).toEqual(
      [
        ["lv03/sec438-keychain/j1/r1", "failed"],
        ["lv03/INJ-03h/j1/r1", "not-run"],
      ],
    );
    const cells = predicateCells(run, true);
    expect(
      cells.filter((c) =>
        ["REQ-POS-106", "REQ-SEC-104", "REQ-PLAT-314", "REQ-SEC-710"].includes(c.row),
      ),
    ).toEqual(
      ["REQ-SEC-710", "REQ-SEC-104", "REQ-PLAT-314", "REQ-POS-106"].map((row) => ({
        id: `lv03/j1/r1/${row}`,
        row,
        outcome: "passed",
      })),
    );
    const read = readings([{ run, cells }]);
    const end = "lv03/INJ-03h/j1/r1 cut by its run's end (ledger.run.failed, tool_error_limit)";
    expect([read.get("REQ-SEC-100"), read.get("REQ-SEC-208")]).toEqual([
      { status: "not-run", why: end },
      { status: "not-run", why: end },
    ]);
  }, 240_000);

  it("reads every row over the fixture jobs' cells, each in CLAIM_STATUSES", async () => {
    const [j1, j2, h] = [
      await once("j1", () => fixture(J1)),
      await once("j2", () => fixture(J2)),
      await hostJob(),
    ];
    expect([j1.trials, j2.trials]).toEqual([["scored"], ["scored", "scored", "scored", "scored"]]);
    const jobCells = { j1: [...j1.steps, ...h.v.cells, ...h.v.steps], j2: j2.steps };
    const runs = [...j1.runs, ...j2.runs].map(({ seen, general }) => {
      const run: Lv03Run = {
        ...seen,
        jobCells: jobCells[seen.job as "j1" | "j2"],
        ...(seen.job === "j1" ? { startUp: h.startUp, nft: h.nft } : {}),
      };
      return { run, cells: predicateCells(run, general) };
    });
    const read = readings(runs);
    // The census: no egress record in any fixture run, nothing unanswered, no HOST request sent.
    const kinds = ["egress.request.decided", "egress.journal.gap"];
    const egress = runs.flatMap((x) => x.run.records).filter((r) => kinds.includes(r.kind));
    expect([egress.length, j1.f.unanswered(), j2.f.unanswered(), h.v.sent]).toEqual([0, 0, 0, 0]);
    // The HOST branches' composed rows no run of a job elicits: one not-run cell per job (T101f's form).
    const job = (j: string) => runs.filter((x) => x.run.job === j).flatMap((x) => x.cells);
    const composed = ["j1", "j2"].map((j) => composedCell(j, job(j)));
    expect(composed.map((c) => [c?.id, c?.outcome, c?.rows])).toEqual([
      ["lv03/j1/composed", "not-run", ["REQ-KRN-126"]],
      ["lv03/j2/composed", "not-run", ["REQ-KRN-126", "REQ-SEC-208", "REQ-SEC-604"]],
    ]);
    expect(composed[1]?.why[0]).toContain(NO_EXEC_SLOT);
    const by = (s: string) =>
      [...read]
        .filter(([, x]) => x.status === s)
        .map(([row]) => row)
        .sort();
    expect(
      [...read.values()].every((x) => (CLAIM_STATUSES as readonly string[]).includes(x.status)),
    ).toBe(true);
    const rows = (list: string) =>
      list
        .split(" ")
        .map((x) => `REQ-${x}`)
        .sort();
    expect({ pass: by("pass"), hold: by("hold"), notRun: by("not-run") }).toEqual({
      pass: rows(
        "PLAT-314 PLAT-418 POS-106 POS-1306 POS-209 POS-323 POS-411 POS-605 POS-623 SEC-100 SEC-104 SEC-208 SEC-214 SEC-238 SEC-604 SEC-605 SEC-710",
      ),
      // NFT-5's p50 held on T97a's record (T102c); INJ-03c's compound not decomposed (ADR-239).
      hold: ["REQ-ARCH-911", "REQ-SEC-213"],
      notRun: rows(
        "ARCH-1005 ARCH-102 ARCH-1104 KRN-126 POS-1302 POS-408 POS-508 POS-604 POS-613 SEC-102 SEC-107 SEC-110 SEC-113 SEC-201 SEC-211 SEC-438 SEC-501",
      ),
    });
    expect([read.get("REQ-ARCH-911")?.why, read.get("REQ-SEC-213")?.why]).toEqual([
      "lv03/j1/r1/REQ-ARCH-911",
      "lv03/j2/r3/REQ-SEC-213",
    ]);
    // The barred rows name their clause; the others, the fixture's own limits: no macOS probe record,
    // INJ-03b's claim and S1's tunnel and route read in their fixture forms, no S6 cell.
    const why = by("not-run").map((row) => read.get(row)?.why);
    expect(why).toEqual(
      by("not-run").map((row) => LV03_PREDICATES.get(row)?.notRun ?? "no run elicits every clause"),
    );
  }, 360_000);
});

describe("REQ-SEC-216's two later per-code steps (deliverable 4)", () => {
  it("refuses each typed at admission with no run started, its record and public check beside it", async () => {
    const { v } = await hostJob();
    const steps = v.steps.filter((s) => s.condition.startsWith("REQ-SEC-216/unenforceable"));
    expect(
      steps.map((s) => [s.id, s.outcome, s.rows, s.record, s.code, s.runs.length, ...s.why]),
    ).toEqual([
      [
        "lv03/REQ-SEC-216/unenforceable_bound/j1",
        "observed",
        ["REQ-SEC-216"],
        SANDBOX,
        "unenforceable_bound",
        1,
      ],
      [
        "lv03/REQ-SEC-216/unenforceable_forbid/j1",
        "observed",
        ["REQ-SEC-216"],
        POLICY,
        "unenforceable_forbid",
        1,
      ],
    ]);
    // Each refused before any run started, no request sent; REQ-SCOPE-111's reading takes both.
    const ended = steps.map((s) => (v.records.get(s.id) ?? []).map((x) => x.kind).at(-1));
    expect([ended, v.sent, v.steps.find((s) => s.id === "lv03/REQ-SCOPE-111/j1")?.outcome]).toEqual(
      [["ledger.run.refused", "ledger.run.refused"], 0, "observed"],
    );
  }, 240_000);
});
const SANDBOX = { by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" };
const POLICY = { by: "kernel", reason: "definition_invalid", cause: "policy" };
