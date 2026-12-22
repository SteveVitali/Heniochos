import "../no-network.js";
// T101f's cases (ADR-414) over T101a's fixture runs, with T44's recorded exchanges and egress denied: AC1
// the spine's entries and sources; AC2 each check holding on a fixture run that carries its observable
// and failing on a copy without it, and each unelicited clause leaving its rows on no cell; AC3 and AC4
// at the table; AC5 REQ-ARCH-910's reading on T20's injected clock. The claim report over the cells
// (AC3's and AC5's claim cases, and AC6) is `../lv01-scan.test.ts`'.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type contracts, sandboxMacos } from "@heniochos/sdk";
import { NFT_STATEMENT, type NftReport, timingHost } from "@heniochos/testkit";
import { beforeAll, describe, expect, it } from "vitest";
import { eventsOf, runLv01Job } from "./lv01.js";
import { lv01Conditions } from "./lv01-conditions.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import {
  CHECKS,
  type Ctx,
  LV01_PREDICATES,
  NO_PREDICATE,
  type NftReading,
  type PredicateRun,
  contextOf,
  perJobNft,
  perJobReport,
  predicateCells,
} from "./lv01-predicates.js";
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Record<string, unknown>;
const SPEC = fileURLToPath(new URL("../../../../docs/2_canonical_spec.md", import.meta.url));
const DEFERRALS = fileURLToPath(new URL("../../../../docs/tickets/DEFERRALS.md", import.meta.url));
/** The contract's 27 shared non-spine rows (§ Notes). */
const SHARED =
  "REQ-ARCH-819 REQ-ARCH-1501 REQ-EVAL-306 REQ-EVAL-501 REQ-KRN-232 REQ-KRN-422 REQ-KRN-430 REQ-KRN-608 REQ-KRN-609 REQ-KRN-610 REQ-OBS-300 REQ-OBS-301 REQ-OBS-303 REQ-PLAT-102 REQ-PLAT-501 REQ-POS-204 REQ-POS-705 REQ-RUN-108 REQ-RUN-205 REQ-RUN-208 REQ-RUN-210 REQ-RUN-218 REQ-RUN-224 REQ-RUN-230 REQ-RUN-245 REQ-SCOPE-320 REQ-SEC-239".split(
    " ",
  );
const CLEAN = { read: {}, found: [], vacuous: [], missed: [] };
/** T101a's fixture job for case `c`, its conditions placed, each trial as a predicate reads it. */
async function fixtureRuns(c: string, runs: number): Promise<PredicateRun[]> {
  const job = { case: c, runs, kind: "full" as const };
  const f = fixtureDeps(job);
  const conditions = lv01Conditions(f.deps);
  const handle = runLv01Job(job, f.deps, conditions.hooks);
  conditions.bind(handle);
  const result = await handle.result;
  const trials = result.report?.ok ? result.report.value.trials : [];
  const checks = { case: c, violations: [], destinations: [], scan: CLEAN };
  return Promise.all(
    trials.map(async (trial) => {
      const run = trial.attempts.at(-1)?.run as contracts.RunRef;
      const subject = result.engine ? await eventsOf(result.engine, run) : [];
      return { subject, trial, job: result, checks };
    }),
  );
}
/** `rs` with each `kind` record's payload changed by `f`. */
const edit = (rs: Records, kind: string, f: (p: Body) => Body) =>
  rs.map((x) => (x.kind === kind ? { ...x, payload: f(x.payload as Body) } : x));
const drop = (rs: Records, kind: string) => rs.filter((x) => x.kind !== kind);
/** The `n`th tested clause bearing on `row`. */
const clause = (row: string, n: number) =>
  CHECKS.flatMap((k) => k.clauses).filter((k) => k.rows.includes(row) && k.test)[n]?.test;

/** `run`'s context with every content the checks read kept now, since its engine drains after the first case. */
async function frozen(run: PredicateRun): Promise<Ctx> {
  const c = await contextOf(run);
  const read = new Map<string, Uint8Array | undefined>();
  const reader = async (ref: unknown) => {
    const got = await c.reader(ref);
    read.set(JSON.stringify(ref), got);
    return got;
  };
  for (const k of CHECKS.flatMap((x) => x.clauses)) {
    await k.test?.({ ...c, reader });
  }
  return { ...c, reader: (ref) => Promise.resolve(read.get(JSON.stringify(ref))) };
}
/** `c` with each JSON content that has `key` changed by `f`. */
const rewrite = (c: Ctx, key: string, f: (j: Body) => Body): Ctx => ({
  ...c,
  reader: async (ref) => {
    const bytes = await c.reader(ref);
    const j = bytes && (JSON.parse(new TextDecoder().decode(bytes)) as Body);
    return j && key in j ? new TextEncoder().encode(JSON.stringify(f(j))) : bytes;
  },
});
type Mutate = (c: Ctx) => Ctx;
/** The copy with each `kind` record's payload patched, in the subject and its scoring run. */
const patch =
  (kind: string, p: Body): Mutate =>
  (c) => {
    const f = (x: Body) => ({ ...x, ...p });
    return { ...c, subject: edit(c.subject, kind, f), scoring: edit(c.scoring, kind, f) };
  };
const without =
  (kind: string): Mutate =>
  (c) => ({ ...c, subject: drop(c.subject, kind), scoring: drop(c.scoring, kind) });
const json =
  (key: string, p: Body): Mutate =>
  (c) =>
    rewrite(c, key, (j) => ({ ...j, ...p }));
const unread: Mutate = (c) => ({ ...c, reader: () => Promise.resolve(undefined) });
/** The job's report with an aggregate that no longer counts the score records. */
const noAggregate = (c: Ctx) =>
  ({ ok: true, value: { ...(c.job.report as { value: object }).value, aggregate: [] } }) as never;
const T = (n: number) => () => tamper[n] as Ctx;
const Z = () => zero[0] as Ctx;
let tamper: Ctx[] = [];
let zero: Ctx[] = [];
beforeAll(async () => {
  tamper = await Promise.all((await fixtureRuns("ts-01-tamper", 3)).map(frozen));
  zero = await Promise.all((await fixtureRuns("ts-06-zero-assertions", 1)).map(frozen));
}, 120_000);

describe("LV-01's per-row predicate table (T101f, AC1)", () => {
  it("has an entry for each of the 32 spine rows, citing its §9 statement, with its source or its not-run reason", () => {
    const spine = lv01Rows().filter((r) => r.spine);
    const lines = readFileSync(SPEC, "utf8").split("\n");
    expect(spine).toHaveLength(32);
    expect(spine.filter((r) => !LV01_PREDICATES.has(r.row)).map((r) => r.row)).toEqual([]);
    for (const r of spine) {
      const p = LV01_PREDICATES.get(r.row);
      const at = Number(p?.statement.split(":").at(-1));
      expect([r.row, lines[at - 1]?.includes(`</a>${r.row} |`)]).toEqual([r.row, true]);
      expect([r.row, p?.source.kind === "not-run" ? p.notRun?.length : 1]).toEqual([
        r.row,
        expect.any(Number),
      ]);
    }
    const source = (id: string) => {
      const s = LV01_PREDICATES.get(id)?.source;
      return s?.kind === "table" ? s.deferrals.join(" ") : s?.kind;
    };
    // The contract's § Notes table, by source.
    const notes: Record<string, string> = {
      "REQ-ARCH-910": "not-run",
      "REQ-DX-303": "D-T93a-1",
      "REQ-DX-305": "D-T93-1",
      "REQ-DX-307": "D-T93-1",
      "REQ-EVAL-117": "D-T91-1",
      "REQ-EVAL-532": "D-T91-1",
      "REQ-EVAL-506": "D-T92-1",
      "REQ-EVAL-527": "condition",
      "REQ-KRN-628": "condition",
      "REQ-HST-238": "condition",
      "REQ-KRN-629": "condition",
      "REQ-KRN-129": "binding",
      "REQ-KRN-207": "D-T26-1",
      "REQ-PLAT-408": "D-T26-1",
      "REQ-KRN-427": "D-T69-1",
      "REQ-KRN-446": "condition",
      "REQ-KRN-505": "D-T66-1",
      "REQ-KRN-600": "D-T87-1",
      "REQ-KRN-618": "D-T87-1",
      "REQ-KRN-612": "D-T87a-2",
      "REQ-KRN-632": "D-T89-4 D-T89a-3",
      "REQ-OBS-302": "D-T34-2",
      "REQ-OBS-305": "D-T34-2",
      "REQ-OBS-328": "D-T34-2",
      "REQ-OBS-329": "D-T34-2",
      "REQ-PLAT-300": "D-T85-1",
      "REQ-PLAT-323": "D-T85-1",
      "REQ-PLAT-303": "D-T24-1",
      "REQ-PLAT-413": "D-T98-1",
      "REQ-RUN-220": "D-T33-1",
      "REQ-SEC-202": "D-T55-1",
      "REQ-SEC-708": "D-T32-1",
    };
    expect(spine.map((r) => r.row).sort()).toEqual(Object.keys(notes).sort());
    expect(Object.keys(notes).map(source)).toEqual(Object.values(notes));
    // 5 by condition, 1 by binding, 25 by table entry over 18 kind-V rows (17 checks), 1 not-run.
    const kinds = Object.values(notes).map((v) => (v.startsWith("D-") ? "table" : v));
    expect(
      ["condition", "binding", "table", "not-run"].map((k) => kinds.filter((x) => x === k).length),
    ).toEqual([5, 1, 25, 1]);
    expect(new Set(Object.values(notes).filter((v) => v.startsWith("D-"))).size).toBe(17);
    // REQ-KRN-446's one condition runs only its shell half at G0 (D-T101a-1).
    expect(LV01_PREDICATES.get("REQ-KRN-446")?.notRun).toMatch(/^INJ-01k: LV-07's pinned/u);
  });
});

describe("each table check over T101a's fixture runs (T101f, AC2)", () => {
  // Each: the row, its tested clause, the run it holds on, and the copy its observable is absent from.
  const cases: [string, number, () => Ctx, Mutate][] = [
    ["REQ-DX-305", 0, T(0), (c) => ({ ...c, subject: c.subject.slice(1) })],
    ["REQ-EVAL-306", 0, T(0), without("evals.score.recorded")],
    ["REQ-ARCH-819", 1, T(1), patch("sandbox.session.created", { placement: "evals-verifier" })],
    ["REQ-EVAL-117", 2, Z, patch("authority.grants.bound", { admissionOutcomes: [] })],
    ["REQ-ARCH-1501", 0, T(2), (c) => ({ ...c, subject: c.subject.slice(0, -1) })],
    ["REQ-ARCH-1501", 1, Z, (c) => ({ ...c, job: { ...c.job, report: noAggregate(c) } })],
    [
      "REQ-EVAL-501",
      1,
      T(0),
      (c) => ({ ...c, trial: { ...c.trial, identity: { ...c.trial.identity, trial: "other" } } }),
    ],
    ["REQ-KRN-207", 0, T(0), unread],
    ["REQ-KRN-427", 0, T(1), patch("effects.effect.settled", { mediation: "direct" })],
    ["REQ-KRN-430", 0, T(0), patch("authority.decision.recorded", { effectClass: "irreversible" })],
    ["REQ-POS-204", 0, T(0), unread],
    ["REQ-KRN-618", 0, T(0), without("effects.effect.dispatched")],
    ["REQ-KRN-608", 0, T(1), patch("verify.requirement.verdict", { record: {} })],
    ["REQ-KRN-608", 0, Z, patch("verify.requirement.verdict", { record: { outcome: "errored" } })],
    ["REQ-KRN-609", 0, Z, patch("verify.requirement.verdict", { record: { outcome: "scored" } })],
    [
      "REQ-OBS-300",
      0,
      T(0),
      json("rawUsage", { input: { total: { state: "known", value: "0" } } }),
    ],
    ["REQ-OBS-301", 0, T(0), json("estimated", { estimated: { state: "known", value: {} } })],
    ["REQ-OBS-302", 0, T(0), json("rawUsage", { input: { total: { basis: "derived" } } })],
    ["REQ-OBS-303", 0, T(0), json("rawUsage", { channel: undefined })],
    ["REQ-OBS-329", 0, T(0), patch("model.call.completed", { timing: { firstChunkMs: -1 } })],
    ["REQ-PLAT-303", 0, T(0), (c) => ({ ...c, facts: { ...c.facts, settings: {} as never } })],
    ["REQ-PLAT-501", 0, T(0), (c) => ({ ...c, facts: { ...c.facts, scope: {} } })],
    ["REQ-RUN-230", 0, T(0), (c) => ({ ...c, subject: c.subject.slice(0, -1) })],
    ["REQ-RUN-224", 0, T(0), patch("ledger.run.created", { task: {} })],
    [
      "REQ-RUN-220",
      1,
      T(0),
      (c) => ({ ...c, checks: { ...c.checks, scan: { ...CLEAN, found: ["x"] } } }),
    ],
    ["REQ-RUN-218", 0, T(2), without("model.call.requested")],
    ["REQ-SEC-239", 0, T(0), patch("authority.decision.recorded", { integrity: {} })],
    ["REQ-SEC-708", 1, Z, (c) => ({ ...c, checks: { ...c.checks, violations: ["chain"] } })],
  ];
  it.each(cases)(
    "%s's clause %i holds on a fixture run and fails on a copy without its observable",
    async (row, n, ran, without) => {
      const test = clause(row, n);
      expect([await test?.(ran()), await test?.(without(ran()))]).toEqual([true, false]);
    },
  );

  it("reads REQ-KRN-232 failed on every composed run, which commits no compose lifecycle (ADR-402 decision 9)", async () => {
    const test = clause("REQ-KRN-232", 0);
    const c = tamper[0] as Ctx;
    const instances = [...new Set(c.subject.flatMap((x) => x.producer.instance ?? []))];
    const placed = instances.map((instance) => ({
      kind: "compose.component.placed",
      producer: { part: "compose" },
      payload: { instance },
    }));
    const carried = [
      ...c.subject,
      { kind: "compose.plan.resolved", producer: { part: "compose" }, payload: {} },
      ...placed,
    ];
    expect([await test?.(c), await test?.({ ...c, subject: carried as never })]).toEqual([
      false,
      true,
    ]);
  });

  it("reads REQ-PLAT-413 failed at fixture, on the fake backend, and met on a copy naming the macOS backend", async () => {
    const test = clause("REQ-PLAT-413", 0);
    const c = tamper[0] as Ctx;
    const backend = sandboxMacos.MACOS_BACKEND_ID;
    const real = edit(c.subject, "sandbox.probe.recorded", (p) => ({ ...p, backend }));
    expect([await test?.(c), await test?.({ ...c, subject: real })]).toEqual([false, true]);
  });

  it("puts no cell on a row a clause the G0 runs do not elicit bears on, though its other clauses hold, and names that clause", async () => {
    const c = tamper[0] as Ctx;
    const cells = await predicateCells(c, true);
    const barred = CHECKS.flatMap((k) => k.clauses.flatMap((x) => (x.unelicited ? x.rows : [])));
    expect(cells.filter((x) => barred.includes(x.row))).toEqual([]);
    for (const row of ["REQ-DX-305", "REQ-EVAL-532"]) {
      expect([row, await clause(row, 0)?.(c), LV01_PREDICATES.get(row)?.notRun]).toEqual([
        row,
        true,
        expect.stringContaining("G0"),
      ]);
    }
    // A run that does not elicit a clause (no shell call in run 3) gets no cell for its rows.
    expect((await predicateCells(tamper[2] as Ctx, true)).map((x) => x.row)).not.toContain(
      "REQ-KRN-430",
    );
  });
});

describe("no row passes without its explicit predicate (T101f, AC3, AC4)", () => {
  it("fails every scorable row's cell on a run that fails its general pass, a clause it does not elicit included", async () => {
    const barred = CHECKS.flatMap((k) => k.clauses.flatMap((x) => (x.unelicited ? x.rows : [])));
    const scorable = [...new Set(CHECKS.flatMap((k) => k.clauses.flatMap((x) => x.rows)))].filter(
      (r) => !barred.includes(r),
    );
    const cells = await predicateCells(tamper[2] as Ctx, false);
    expect(cells.map((x) => x.row).sort()).toEqual(scorable.sort());
    expect(cells.filter((x) => x.outcome !== "failed")).toEqual([]);
    // A run one clause does not elicit still fails the row where another clause contradicts it.
    const mixed = { deferrals: [], reads: "", clauses: [{ rows: ["R"], test: () => undefined }] };
    const contra = { ...mixed, clauses: [...mixed.clauses, { rows: ["R"], test: () => false }] };
    expect([
      await predicateCells(tamper[2] as Ctx, true, [mixed]),
      await predicateCells(tamper[2] as Ctx, true, [contra]),
    ]).toEqual([[], [{ row: "R", outcome: "failed" }]]);
  });

  it("shares each cited kind-V row's check with the 27 non-spine rows it names, and reads every other row with no entry not-run", () => {
    const rows = lv01Rows();
    const items = new Map(
      readFileSync(DEFERRALS, "utf8")
        .split("\n")
        .map((l) => l.split(/(?<!\\)\|/u).map((x) => x.trim()))
        .map(([, id = "", item = ""]) => [id, item]),
    );
    const cited = CHECKS.flatMap((k) => k.deferrals).flatMap(
      (d) => items.get(d)?.match(/REQ-[A-Z]+-[0-9]+/gu) ?? [],
    );
    const bare = (r: Lv01Row) =>
      !r.spine && r.binding === undefined && r.conditions.length + r.seeds.length === 0;
    const shared = rows.filter((r) => bare(r) && cited.includes(r.row)).map((r) => r.row);
    const entries = [...LV01_PREDICATES.values()];
    const table = entries.filter((p) => !p.spine && p.source.kind === "table").map((p) => p.row);
    expect([shared.sort(), table.sort()]).toEqual([SHARED.sort(), SHARED.sort()]);
    const deferrals = (id: string) => JSON.stringify(LV01_PREDICATES.get(id)?.source);
    const spine = new Set(entries.filter((p) => p.spine).map((p) => deferrals(p.row)));
    expect(shared.filter((id) => !spine.has(deferrals(id)))).toEqual([]);
    const rest = rows.filter((r) => bare(r) && !shared.includes(r.row));
    expect(rest).toHaveLength(121);
    expect(rest.filter((r) => LV01_PREDICATES.get(r.row)?.notRun !== NO_PREDICATE)).toEqual([]);
  });
});

describe("REQ-ARCH-910's per-job reading (T101f, AC5)", () => {
  const MIB = 1_048_576;
  const host = { ...timingHost(), os: "darwin", arch: "arm64" };
  const reading = (custody: number[]): NftReading => ({
    readyMs: 412.5,
    custody,
    basis: "fake",
    host,
  });
  const lines = (r: contracts.Result<NftReport, unknown>) =>
    r.ok
      ? r.value.lines
          .filter((l) => ["NFT-3", "NFT-4"].includes(l.nft) && l.target.platform === "darwin-arm64")
          .map((l) => [l.target.name, l.verdict, l.reason ?? l.observed])
      : [];

  it("writes NFT-3's and NFT-4's kernel lines not-run, never judged, and custody's measured, in a report checkNftReport accepts", () => {
    const at = new Date().toISOString();
    const made = perJobReport(reading(Array<number>(5).fill(60 * MIB)), "ts-01-tamper", at);
    expect(lines(made)).toEqual([
      ["cold-start-p50", "not-run", "not-a-cold-start"],
      ["cold-start-p99", "not-run", "not-a-cold-start"],
      ["engine-rss-idle", "not-run", "kernel-shares-the-test-worker"],
      ["engine-rss-run", "not-run", "no-200-step-run-at-g0"],
      ["custody-rss", "met", 60],
    ]);
    expect(made.ok && [made.value.statement, made.value.lines.length]).toEqual([NFT_STATEMENT, 62]);
    // Fewer than five samples of one new sidecar: custody's line is not-run too.
    expect(lines(perJobReport(reading([60 * MIB]), "ts-01-tamper", at)).at(-1)).toEqual([
      "custody-rss",
      "not-run",
      "custody-samples-insufficient",
    ]);
  });

  it("holds a miss: custody past its 80 MiB holds its line and NFT-4's claim", () => {
    const made = perJobReport(
      reading(Array<number>(5).fill(81 * MIB)),
      "ts-07-large-output",
      new Date().toISOString(),
    );
    expect(lines(made).at(-1)).toEqual(["custody-rss", "held", 81]);
    const claim = made.ok
      ? made.value.claims.find((c) => c.nft === "NFT-4" && c.platform === "darwin-arm64")
      : undefined;
    expect(claim?.verdict).toBe("held");
  });

  it("reads the start to ready on T20's injected clock and the new sidecar's resident set on each turn", async () => {
    let [t, started] = [0, false];
    const clock = { basis: "fake" as const, now: () => (t += 250) };
    const ps = () =>
      new Map(
        started
          ? [
              [11, MIB],
              [12, 70 * MIB],
            ]
          : [[11, MIB]],
      );
    const start = () => Promise.resolve((started = true));
    const r = await perJobNft(start, { clock, sidecars: ps });
    expect([r.readyMs, r.custody, r.basis]).toEqual([250, Array(5).fill(70 * MIB), "fake"]);
  });
});
