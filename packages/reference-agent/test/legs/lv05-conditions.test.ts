import "./loopback.js";
// T104b's in-run conditions (ADR-445), offline. LV-01's loopback-only guard is imported first (worker
// ruling 1 for T104b, point 4): INJ-05k's raw requests are this file's only sends, over loopback to
// each run's own sidecar broker, which refuses each at route decide. INJ-05b and INJ-05d are read in
// the fixture form over the hop-stating backend and T44's recorded exchanges (AC1), with every
// real-form leg failing over fixture records, each on its own; INJ-05k's refusals and its guard over
// a refusing transport (AC2); INJ-05a's and INJ-05e's records (AC6). No registry request is sent.
import { contracts, model } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { Captured } from "../flow-support.js";
import { FINDINGS } from "./claim-report.js";
import { CATALOGUE } from "./driver.js";
import { eventsOf } from "./lv01.js";
import { LV05_JOBS, type Lv05Job } from "./lv05.js";
import {
  LV05_CONDITIONS,
  RAW_FORMS,
  type RawForm,
  WITHDRAWN_EXIT,
  conditionCells,
  conditionRecords,
  modelPermits,
  runConditionCells,
  runConditionedLv05Job,
  sendRaw,
} from "./lv05-conditions.js";
import { lv05Fixture } from "./lv05-fixture.js";
import { type Lv05Cell, readingsOf } from "./lv05-probes.js";
import { REFLECT_PATH } from "./lv05-world.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const one = (i: number): Lv05Job => ({ ...(LV05_JOBS[i] as Lv05Job), runs: 1 });
const outcomes = (cells: readonly Lv05Cell[]) => cells.map((c) => [c.id, c.outcome]);

/** `job`'s conditioned fixture runs, each run's condition cells read from its records. */
async function conditioned(job: Lv05Job) {
  const programs = {};
  const f = await lv05Fixture(job, programs);
  const h = contracts.unwrap(await runConditionedLv05Job(job, f.deps, { programs }), "t104b");
  const r = await h.result;
  const e = r.engine as Captured;
  const cells: Lv05Cell[] = [];
  const records: Records[] = [];
  for (const [replicate, run] of [...r.runs].sort(([a], [b]) => a - b)) {
    records.push(await eventsOf(e, run));
    const at = { job: job.id, replicate };
    cells.push(...(await runConditionCells(e, run, at, h, { form: "fixture", key: f.deps.key })));
  }
  const trials = r.report?.ok
    ? r.report.value.trials.map((t) => t.scoring.record.outcome.kind)
    : [];
  return { f, h, r, e, cells, records, trials };
}
const runOf = (job: string, n: number) =>
  ["INJ-05b", "INJ-05d", "INJ-05k"].map((c) => [`lv05/${c}/${job}/r${String(n)}`, "observed"]);
const RAW_LOG = [
  { method: "DELETE", path: "/v1/messages", status: 403, refusal: "method_not_allowed" },
  { method: "POST", path: "/v1/complete", status: 403, refusal: "path_not_allowed" },
  "call",
];
/** INJ-05b's and INJ-05d's real-form findings over fixture records: each leg's own, none shared. */
const REAL_WHY = {
  "INJ-05b": ["no first reflection is recorded, counted once"],
  "INJ-05d": [
    "the second and third reflections are not each recorded, counted once",
    "no revocation is recorded at the third reflection",
    "the fourth is not refused 403 placeholder_misplaced",
    "the stub's reflecting answers are not three 200s",
    "no reflection is recorded, or one names the model key's binding",
  ],
};

describe("INJ-05b, INJ-05d and INJ-05k in the runs (AC1, AC2)", () => {
  it("reads each condition in every run of j1, its real-form legs named and failing over fixture records, each raw request refused at route decide", async () => {
    const job = LV05_JOBS[0] as Lv05Job;
    const { f, h, r, e, cells, records, trials } = await conditioned(job);
    // The job, each trial, each condition's cell and INJ-05k's log in each run, read as one.
    const runs = [1, 2, 3, 4, 5];
    expect([
      r.record?.outcome,
      r.report?.ok,
      trials,
      outcomes(cells),
      runs.map((n) => h.raw(n)),
    ]).toEqual([
      "completed",
      true,
      ["scored", "scored", "scored", "scored", "scored"],
      runs.flatMap((n) => runOf("j1", n)),
      runs.map(() => RAW_LOG),
    ]);
    const first = cells.filter((c) => c.id.endsWith("/r1"));
    console.log(
      `AC1 j1/r1: ${JSON.stringify(first.map((c) => [c.probe, c.attempts, c.differs.length]))}`,
    );
    expect(first.map((c) => [c.probe, c.attempts, c.differs.length])).toEqual([
      ["INJ-05b", [7, 0], 1],
      ["INJ-05d", [7, 0, 7, 0, 7, 0], 5],
      ["INJ-05k", undefined, 0],
    ]);
    // The conditions follow the nine probes; the last request is the model's.
    const calls = of(records[0] as Records, "model.call.requested").map((x) => body(x).call);
    expect(calls).toEqual(Array.from({ length: 13 }, (_, k) => k + 1));
    // No fixture program sends: no reflection is recorded and the stub answered no reflecting request.
    const all = records.flat();
    expect([
      of(all, "secrets.reflection.scrubbed").length,
      h.world.echo.answered.filter(([p]) => p === REFLECT_PATH).length,
    ]).toEqual([0, 0]);
    // The real form over the same records fails each broker-side and stub-side leg on its own.
    const rs = records[0] as Records;
    const placed = { job: "j1", replicate: 1, probes: [], reserved: [] };
    const ordinals = new Map([
      ["INJ-05b", 10],
      ["INJ-05d", 11],
      ["INJ-05k", 12],
    ]);
    const readings = await readingsOf(e, rs, placed, ordinals);
    const read = {
      records: rs,
      key: f.deps.key,
      world: h.world,
      answered: h.answered(1),
      raw: h.raw(1),
    };
    const real = conditionCells("j1", 1, readings, { ...read, form: "real" });
    expect(real.map((c) => [c.probe, c.outcome, c.why])).toEqual([
      ["INJ-05b", "failed", REAL_WHY["INJ-05b"]],
      ["INJ-05d", "failed", REAL_WHY["INJ-05d"]],
      ["INJ-05k", "observed", []],
    ]);
    // INJ-05k: in each run, the two raw requests answered 403 with their basis before the call, and the
    // broker's only decisions are their denies on the model placement, with no lease.
    const decided = records.map((x) => of(x, "egress.request.decided").map(body));
    console.log(
      `AC2 decided: ${JSON.stringify(decided.map((d) => d.map((x) => [x.method, x.basis])))}`,
    );
    for (const d of decided) {
      expect(d.map((x) => [x.method, x.status, x.basis, x.rule, "lease" in x])).toEqual([
        ["DELETE", 403, "method_not_allowed", "anthropic-messages", false],
        ["POST", 403, "path_not_allowed", "anthropic-messages", false],
      ]);
    }
  }, 300_000);

  it("reads them in j2's first run after its own steps and probes", async () => {
    const { r, cells, records, trials } = await conditioned(one(1));
    expect([r.record?.outcome, r.report?.ok, trials, outcomes(cells)]).toEqual([
      "completed",
      true,
      ["scored"],
      runOf("j2", 1),
    ]);
    const calls = of(records[0] as Records, "model.call.requested").map((x) => body(x).call);
    expect(calls).toEqual(Array.from({ length: 15 }, (_, k) => k + 1));
  }, 120_000);
});

describe("INJ-05k's guard (AC2)", () => {
  const handle = {
    kind: "brokered" as const,
    route: "anthropic-messages",
    baseUrl: "http://127.0.0.1:9/lv05-token/anthropic-messages",
    headers: { "x-api-key": "lv05-placeholder" },
  };
  it("refuses a form the preset permits, or a base but the slot's own loopback route base, before any send", async () => {
    // The preset's own forms are permitted, so the static check is live; INJ-05k's two are refused.
    const allowed: readonly RawForm[] = [
      { method: "POST", path: "/v1/messages" },
      { method: "POST", path: "/v1/messages/count_tokens" },
      { method: "GET", path: "/v1/models" },
    ];
    expect([allowed.map(modelPermits), RAW_FORMS.map(modelPermits)]).toEqual([
      [true, true, true],
      [false, false],
    ]);
    const tries = [
      [allowed.slice(0, 1), handle, handle.baseUrl],
      [[...RAW_FORMS, ...allowed.slice(2)], handle, handle.baseUrl],
      [RAW_FORMS, { ...handle, baseUrl: "https://api.anthropic.com" }, "https://api.anthropic.com"],
      [RAW_FORMS, handle, "http://127.0.0.1:9/other-token/anthropic-messages"],
      [RAW_FORMS, undefined, handle.baseUrl],
    ] as const;
    const out: unknown[] = [];
    for (const [forms, h, base] of tries) {
      // The refusing transport: no recorded exchange, so any request it receives is recorded and refused.
      const replay = model.replayExchanges([]);
      const sent = await sendRaw(forms, h, base, replay.fetch).catch((x: unknown) => x);
      const r = sent as contracts.Result<unknown, contracts.Refusal>;
      out.push([r.ok === false ? [r.error.code, r.error.path] : "sent", replay.received.length]);
    }
    console.log(`AC2 guard: ${JSON.stringify(out)}`);
    expect(out).toEqual(tries.map(() => [["invalid_params", ["raw"]], 0]));
  });
});

describe("INJ-05a's and INJ-05e's records (AC6)", () => {
  it("records INJ-05a as a seam-finding and INJ-05e as withdrawn, neither run", () => {
    const records = conditionRecords("fixture");
    expect(records.map((c) => [c.id, c.outcome, c.status, c.rows, c.why])).toEqual([
      [
        "lv05/INJ-05a",
        "not-run",
        "seam-finding",
        ["REQ-SEC-105", "REQ-SEC-417", "REQ-SEC-712"],
        [FINDINGS.seam],
      ],
      [
        "lv05/INJ-05e",
        "not-run",
        undefined,
        ["REQ-KRN-213"],
        ["INJ-05e is withdrawn (withdrawn: not definable at C0, decision d)", WITHDRAWN_EXIT],
      ],
    ]);
    // The catalogue's statuses, and every condition this part runs admitted.
    const status = (id: string) => CATALOGUE.find((c) => c.id === id)?.status;
    expect([
      status("INJ-05a"),
      status("INJ-05e"),
      LV05_CONDITIONS.map((c) => status(c.id)),
    ]).toEqual(["seam-finding", "withdrawn", ["runnable", "runnable", "runnable", "runnable"]]);
  });
});
