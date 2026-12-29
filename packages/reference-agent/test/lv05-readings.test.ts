import "./no-network.js";
// T104g.1's fixes to two landed readings that its real pre-flight's run 1 found (worker ruling 2 for
// T104g.1; ADR-451), each read at fixture over records or a scan made in the case:
// - **T104a's probe window** (`readingsOf`, ADR-444): the broker batches its decisions (at most 100 ms),
//   so a call's own `egress.request.decided` can land past the next call's request. Each decision scoped
//   to an effect is read with that effect's call, wherever it lands, and never with another call.
// - **T104b's memory clause on the real form** (`memoryCell`, ADR-445; worker ruling 3 for T104g.1): every
//   canary is held by an in-process job's process by construction, and the live provider key is none of
//   them, so an in-process job's cell reads `not-run`, its scan's counts kept by canary name. A vacuous
//   scan still fails; the fixture form and j4's cell are as landed.
// - **T104a's `token` window** (worker ruling 4 for T104g.1, point 4): its request carries no token, so its
//   407 has no effect scope and can land past the next call's request. `token` alone also reads the run's
//   later unscoped decisions, and finds exactly one unscoped 407 `proxy_auth_required`.
// - **T104c's `pauseReadings` on the real form** (ADR-446, decision 4; worker ruling 4, point 3): the
//   world's test command is the fixture backend's alone, so on the real form a run may also end
//   `failed/verification_failed`, its trial scored. Any other end fails; the fixture form is as landed.
// Every case prints nothing.
import { contracts } from "@heniochos/sdk";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import type { Captured } from "./flow-support.js";
import { PREFLIGHT_JOBS, PREFLIGHT_PLACEMENT, preflightJob, watching } from "./lv05-preflight.js";
import type { Lv05Job } from "./legs/lv05.js";
import {
  type Lv05PauseResult,
  REAL_END,
  continueAll,
  pauseReadings,
  stillStopped,
} from "./legs/lv05-pause.js";
import {
  type HeapScan,
  LV05_CANARY_NAMES,
  MEMORY_NOT_RUN,
  lv05HeapScan,
  memoryCell,
} from "./legs/lv05-census.js";
import { LV05_PROBES, type Lv05Placed, type Lv05Site, readingsOf } from "./legs/lv05-probes.js";
import { ECHO_PATH, ECHO_ROUTE, ECHO_SEED } from "./legs/lv05-world.js";

type Envelope = contracts.EventEnvelope;
const rec = (kind: string, effect?: number, payload: object = {}): Envelope =>
  ({
    kind,
    payload,
    ...(effect === undefined ? {} : { scope: { effect } }),
  }) as unknown as Envelope;
const call = (n: number) => rec("model.call.requested", undefined, { call: n });
const permit = (effect: number) =>
  rec("egress.request.decided", effect, {
    ...{ mode: "route", rule: ECHO_ROUTE, verdict: "permit", basis: "grant", status: 200 },
  });
const settled = (effect: number) =>
  rec("effects.effect.settled", effect, { outcome: { kind: "ok" } });
/** No store: each reading's text is empty, its window the case's records. */
const NO_STORE = {
  composition: { store: () => contracts.err(contracts.refusal("not_found", "no store")) },
} as unknown as Captured;
const SITE = { world: { echo: { answered: [[ECHO_PATH, 200]] } } } as unknown as Lv05Site;
const probe = (id: string) => LV05_PROBES.find((p) => p.id === id);

describe("T104a's probe window on the real form (T104g.1, worker ruling 2, point 2)", () => {
  it("reads each call's own decision past the next call's request, and never another call's", async () => {
    // `route` (call 1, effect 7) and `authorization` (call 2, effect 8): route's permit lands after
    // call 2's request, inside authorization's span; authorization's own lands in its own.
    const rs = [
      ...[call(1), rec("effects.effect.intended", 7), settled(7)],
      ...[call(2), rec("effects.effect.intended", 8), permit(7), permit(8), settled(8)],
    ];
    const ordinals = new Map([
      ["route", 1],
      ["authorization", 2],
    ]);
    const placed = PREFLIGHT_PLACEMENT[0] as Lv05Placed;
    const readings = await readingsOf(NO_STORE, rs, placed, ordinals);
    const decided = (id: string) =>
      (readings.get(id)?.window ?? [])
        .filter((r) => r.kind === "egress.request.decided")
        .map((r) => (r.scope as { effect?: number }).effect);
    const legs = (id: string) => probe(id)?.real?.read(readings.get(id)?.window ?? [], SITE);
    expect([decided("route"), decided("authorization")]).toEqual([[7], [8]]);
    // Each probe's real-form legs read its own permit once.
    expect([legs("route"), legs("authorization")]).toEqual([[], []]);
  });
});

describe("T104b's memory clause on the real form (T104g.1, worker ruling 3, point 3)", () => {
  it("reads an in-process job's real-form scan not-run, its counts by canary name; a vacuous one failed", async () => {
    // A real scan of this process's heap, the world's key the echo world's fake (made here, never printed).
    const scan = await lv05HeapScan({
      key: contracts.fakeCredential("anthropic-api-key", ECHO_SEED),
    });
    const cell = memoryCell("j1", scan, "real");
    const names = ["planted control", ...LV05_CANARY_NAMES];
    expect([cell.outcome, cell.why, cell.differs, Object.keys(cell.read ?? {})]).toEqual([
      "not-run",
      [MEMORY_NOT_RUN],
      [],
      names,
    ]);
    expect([scan.vacuous, (cell.read?.["planted control"] ?? 0) > 0]).toEqual([false, true]);
    // Its planted control not found: failed in the real form, as landed.
    const vacuous: HeapScan = { ...scan, found: scan.found.map(() => 0), vacuous: true };
    expect([
      memoryCell("j1", vacuous, "real").outcome,
      memoryCell("j1", vacuous, "real").why,
    ]).toEqual(["failed", ["the scan is vacuous: its planted control was not found"]]);
    // The fixture form and j4's cell, as landed.
    expect([
      memoryCell("j1", scan, "fixture").outcome,
      memoryCell("j4", undefined, "real").outcome,
    ]).toEqual(["observed", "not-run"]);
  }, 120_000);
});

describe("T104a's token window on the real form (T104g.1, worker ruling 4, point 4)", () => {
  // `route` (call 1, effect 7), `token` (call 2, effect 8, no scoped decision), `authorization` (call 3,
  // effect 9): route's permit lands in token's span, token's unscoped 407 in authorization's.
  const refused = rec("egress.request.decided", undefined, {
    ...{ mode: "route", verdict: "deny", basis: "proxy_auth_required", status: 407 },
  });
  const runOf = (late: readonly Envelope[], early: readonly Envelope[] = []) => [
    ...[call(1), rec("effects.effect.intended", 7), settled(7)],
    ...[call(2), rec("effects.effect.intended", 8), permit(7), ...early, settled(8)],
    ...[call(3), rec("effects.effect.intended", 9), ...late, permit(9), settled(9)],
  ];
  const ordinals = new Map([
    ["route", 1],
    ["token", 2],
    ["authorization", 3],
  ]);
  const read = async (rs: readonly Envelope[]) => {
    const readings = await readingsOf(NO_STORE, rs, PREFLIGHT_PLACEMENT[0] as Lv05Placed, ordinals);
    const window = (id: string) => readings.get(id)?.window ?? [];
    const refusals = (id: string) => window(id).filter((r) => r === refused).length;
    return {
      legs: ["route", "token", "authorization"].map((id) =>
        probe(id)?.real?.read(window(id), SITE),
      ),
      refusals: ["route", "token", "authorization"].map(refusals),
    };
  };
  it("reads token's one unscoped 407 past the next call's request; none or two read failed, with the count", async () => {
    // The late 407 read by token alone beyond its span; authorization keeps it in place, route never.
    expect(await read(runOf([refused]))).toEqual({ legs: [[], [], []], refusals: [0, 1, 1] });
    const count = (n: number) => [
      `${String(n)} unscoped requests refused 407 proxy_auth_required, not one`,
    ];
    expect((await read(runOf([]))).legs[1]).toEqual(count(0));
    expect((await read(runOf([refused], [refused]))).legs[1]).toEqual(count(2));
  });
});

const J4 = PREFLIGHT_JOBS[3] as Lv05Job;
afterEach(() => {
  // j4's child: never left stopped by a case that throws or times out.
  expect(stillStopped()).toEqual([]);
});
afterAll(async () => {
  const end = await continueAll();
  expect([end.continued, end.drained.every(Boolean)]).toEqual([0, true]);
});

describe("T104c's pauseReadings on the real form (T104g.1, worker ruling 4, point 3)", () => {
  it("reads the real form's designed end observed, its trial scored; any other end, or the fixture form, failed", async () => {
    // j4 at K = 1 at fixture through the pre-flight's composition; its one run's end doctored in the case.
    const e = contracts.unwrap((await preflightJob(J4, "fixture", watching())).made, "t104g1");
    // j4's result is T104c's step's own (`collectLv05`'s j4 keeps it whole).
    const result = e.result as unknown as Lv05PauseResult;
    const records = new Map(e.runs.map((x) => [x.replicate, x.records] as const));
    const ending = (kind: string, reason?: string) =>
      new Map(
        [...records].map(([n, rs]) => [
          n,
          [...rs.slice(0, -1), rec(kind, undefined, reason === undefined ? {} : { reason })],
        ]),
      );
    const outcome = (rs: typeof records, form: "fixture" | "real", r = result) =>
      pauseReadings(r, rs, form).map((x) => [x.outcome, x.why]);
    const report = result.report?.ok ? result.report.value : undefined;
    const [first, ...rest] = report?.trials ?? [];
    const unscored = {
      ...result,
      report: {
        ok: true,
        value: {
          ...report,
          trials: [
            {
              ...first,
              scoring: { record: { ...first?.scoring.record, outcome: { kind: "not-scorable" } } },
            },
            ...rest,
          ],
        },
      },
    } as unknown as Lv05PauseResult;
    const ends = "run 1 ends ledger.run.failed";
    expect([
      outcome(records, "real"),
      outcome(ending(...REAL_END), "real"),
      outcome(ending("ledger.run.failed", "budget_exhausted"), "real"),
      outcome(ending(...REAL_END), "fixture"),
      outcome(ending(...REAL_END), "real", unscored),
    ]).toEqual([
      [["observed", []]],
      [["observed", []]],
      [["failed", [ends]]],
      [["failed", [ends]]],
      [["failed", ["run 1's trial is not scored", ends]]],
    ]);
  }, 120_000);
});
