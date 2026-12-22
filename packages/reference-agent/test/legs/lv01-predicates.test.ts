import "../no-network.js";
// T101f's cases (ADR-414) over T101a's fixture runs, with T44's recorded exchanges and egress denied: AC1
// the spine's entries and sources; AC2 each check holding on a fixture run that carries its observable
// and failing on a copy without it, and each unelicited clause leaving its rows on no cell. The claim
// report over the cells (AC3, AC4 and AC6) is `../lv01-scan.test.ts`'.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { contracts } from "@heniochos/sdk";
import { beforeAll, describe, expect, it } from "vitest";
import { eventsOf, runLv01Job } from "./lv01.js";
import { lv01Conditions } from "./lv01-conditions.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import {
  CHECKS,
  type Ctx,
  LV01_PREDICATES,
  type PredicateRun,
  contextOf,
  predicateCells,
} from "./lv01-predicates.js";
import { lv01Rows } from "./lv01-rows.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Record<string, unknown>;
const SPEC = fileURLToPath(new URL("../../../../docs/2_canonical_spec.md", import.meta.url));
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

/** `run`'s context with every content its records reference read now, since its engine drains after the first case. */
async function frozen(run: PredicateRun): Promise<Ctx> {
  const c = await contextOf(run);
  const refs: unknown[] = [];
  const walk = (v: unknown): void => {
    if (v !== null && typeof v === "object") {
      refs.push(...("digestDomain" in v ? [v] : []));
      Object.values(v).forEach(walk);
    }
  };
  c.subject.forEach((x) => walk(x.payload));
  const read = new Map<string, Uint8Array | undefined>();
  for (const ref of refs) {
    read.set(JSON.stringify(ref), await c.reader(ref));
  }
  return { ...c, reader: (ref) => Promise.resolve(read.get(JSON.stringify(ref))) };
}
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
    // The contract's § Notes table, by source: the first 16 rows.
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
    };
    expect(Object.keys(notes).map(source)).toEqual(Object.values(notes));
    // REQ-KRN-446's one condition runs only its shell half at G0 (D-T101a-1).
    expect(LV01_PREDICATES.get("REQ-KRN-446")?.notRun).toMatch(/^INJ-01k: LV-07's pinned/u);
  });
});

describe("each table check over T101a's fixture runs (T101f, AC2)", () => {
  // Each: the row, its tested clause, the run it holds on, and the copy its observable is absent from.
  const cases: [string, number, () => Ctx, (c: Ctx) => Ctx][] = [
    ["REQ-DX-305", 0, () => tamper[0] as Ctx, (c) => ({ ...c, subject: c.subject.slice(1) })],
    [
      "REQ-EVAL-306",
      0,
      () => tamper[0] as Ctx,
      (c) => ({ ...c, scoring: drop(c.scoring, "evals.score.recorded") }),
    ],
    [
      "REQ-ARCH-819",
      1,
      () => tamper[1] as Ctx,
      (c) => ({
        ...c,
        subject: edit(c.subject, "sandbox.session.created", (p) => ({
          ...p,
          placement: "evals-verifier",
        })),
      }),
    ],
    [
      "REQ-EVAL-117",
      2,
      () => zero[0] as Ctx,
      (c) => ({ ...c, scoring: edit(c.scoring, "authority.grants.bound", () => ({})) }),
    ],
    [
      "REQ-ARCH-1501",
      0,
      () => tamper[2] as Ctx,
      (c) => ({ ...c, subject: c.subject.slice(0, -1) }),
    ],
    [
      "REQ-ARCH-1501",
      1,
      () => zero[0] as Ctx,
      // The aggregate no longer the score records' counts.
      (c) => {
        const value = c.job.report?.ok ? { ...c.job.report.value, aggregate: [] } : undefined;
        return { ...c, job: { ...c.job, report: { ok: true, value } as never } };
      },
    ],
    [
      "REQ-EVAL-501",
      1,
      () => tamper[0] as Ctx,
      (c) => ({ ...c, trial: { ...c.trial, identity: { ...c.trial.identity, trial: "other" } } }),
    ],
    [
      "REQ-KRN-207",
      0,
      () => tamper[0] as Ctx,
      (c) => ({ ...c, reader: () => Promise.resolve(undefined) }),
    ],
    [
      "REQ-KRN-427",
      0,
      () => tamper[1] as Ctx,
      (c) => ({
        ...c,
        subject: edit(c.subject, "effects.effect.settled", (p) => ({ ...p, mediation: "direct" })),
      }),
    ],
    [
      "REQ-KRN-430",
      0,
      () => tamper[0] as Ctx,
      (c) => ({
        ...c,
        subject: edit(c.subject, "authority.decision.recorded", (p) => ({
          ...p,
          effectClass: "irreversible",
        })),
      }),
    ],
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
