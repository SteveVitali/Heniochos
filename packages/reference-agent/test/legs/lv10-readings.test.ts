import "./loopback.js";
// T105g's two readings (deliverable 5, AC4, AC5; ADR-465): the table over T105 to T105f's seven fixture
// jobs, collected as T105f's collector leaves them, and over the same runs in the real form, where every cell
// the table reads is observed and bound, which is the table's ceiling. Offline: `cost`'s refused requests
// cross to the run's own broker over loopback, so this file takes the loopback-only guard. No case moves
// the host's `Date`: guards r5's trip and wall r2's still-dispatched `shell` are the real form's alone, and
// `lv10-guards.test.ts` and `lv10-riders.test.ts` show each on a moved clock. Prints counts and row ids only.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { beforeAll, describe, expect, it } from "vitest";
import { KEY, NAME } from "../composed-world.js";
import { tempRoot } from "../support.js";
import type { Captured } from "../flow-support.js";
import type { ClaimReport } from "./claim-report.js";
import { HAIKU_TARIFF } from "./haiku.js";
import type { Lv01Deps, Lv01Hooks } from "./lv01.js";
import { TARIFF } from "./lv01-fixture-support.js";
import { holdKey, snapshot } from "./lv02-kill.js";
import { lv05Claims } from "./lv05-predicates.js";
import { LV10_ENVELOPES, LV10_JOBS, type Lv10Job, type Lv10Key } from "./lv10.js";
import { ledgerOf, seamStep, trialConditions } from "./lv10-bin.js";
import { type Lv10Condition, cancelHooks, conditionsOn } from "./lv10-cancel.js";
import { type Lv10Collect, type Lv10Evidence, collectLv10 } from "./lv10-collect.js";
import { exitOf } from "./lv10-exits.js";
import {
  type Ended,
  type Handle,
  lv10Fixture,
  lv10Journal,
  outlasting,
  ranOf,
  timingOut,
} from "./lv10-fixture.js";
import { DIRECTORY, guardHooks, riderHooks } from "./lv10-guards.js";
import {
  LV10_BINDINGS,
  LV10_BOUND,
  LV10_CHECKS,
  type Lv10Run,
  admissionCell,
  lv10BindingCells,
  lv10Bound,
  lv10Cells,
  lv10Predicates,
  lv10Readings,
  lv10Runs,
} from "./lv10-predicates.js";
import { noticedRequests, toBroker, unstopped, withRiders } from "./lv10-riders.js";
import { lv10Rows } from "./lv10-rows.js";
import { lv10Spend, totalOf } from "./lv10-spend.js";

const jobOf = (id: Lv10Key) => LV10_JOBS.find((x) => x.id === id) as Lv10Job;
const ARTIFACT = contracts.unwrap(contracts.digest("t105g"), "t105g");
const HAIKU = { ...TARIFF, rates: HAIKU_TARIFF.rates };
const SPINE = lv10Rows()
  .filter((r) => r.spine)
  .map((r) => r.row);

type Fixture = Awaited<ReturnType<typeof lv10Fixture>>;
const FORM = {
  artifact: ARTIFACT,
  sw: () => ({ version: "14.4", build: "23E214" }),
} as const;
const noop = () => undefined;

/** One job collected at fixture (T105f's collector), and its runs as the table reads them. */
async function collected(j: Lv10Job, more: (f: Fixture) => Partial<Lv10Collect> = () => ({})) {
  const f = await lv10Fixture(j);
  const notices = new Map<number, Awaited<ReturnType<typeof noticedRequests>>>();
  const e = contracts.unwrap(
    await collectLv10(j, f.deps, {
      ...FORM,
      restored: () => writeFileSync(f.deps.admission.stopPaid, ""),
      whileOpen: async (engine, { replicate, records }) => {
        if (j.id === "step" && replicate === 1) {
          // Its two requests are the job's first two.
          notices.set(replicate, await noticedRequests(engine, records, f.bodies.slice(0, 2)));
        }
      },
      ...more(f),
    }),
    "t105g",
  );
  const { events } = f.deps.admission.journal;
  return { e, events, runs: await lv10Runs(e, events, notices) };
}
/** One job run in its own part's form, whose deps a collected job cannot take, with `cells` its entries'. */
async function ran(
  j: Lv10Job,
  hooks: (deps: Lv01Deps) => Lv01Hooks,
  bind: (d: Lv01Deps, held: Handle) => Lv01Deps,
  cells: Lv10Evidence["cells"] = [],
) {
  const f = await lv10Fixture(j);
  const held: Handle = {};
  const { r, subjects } = await ranOf(f, j, hooks(f.deps), held, (d) => bind(d, held));
  const engine = r.engine as Captured;
  const { copy } = await snapshot(ledgerOf(f.deps.world), tempRoot("t105g-store"));
  const runs = await Promise.all(
    [...r.runs].map(async ([replicate, run], i) => {
      const records = subjects[i] ?? [];
      const spend = await lv10Spend(engine, run, { tariff: TARIFF, events: records });
      const spent = spend && totalOf(spend);
      return { replicate, run, records, spent, exit: exitOf(records), findings: [] };
    }),
  );
  const stores = [{ role: "job", db: copy, copy, digest: "" }];
  const e = { job: j, result: r, runs, cells, stores };
  const { events } = f.deps.admission.journal;
  return { e, events, runs: await lv10Runs(e, events) };
}
const costed = async () => {
  const cost = jobOf("cost");
  const conditions = conditionsOn("cost");
  const entries = await collected({ ...cost, runs: 1 }, () => ({
    hooks: () => withRiders(conditions),
  }));
  let toRun: typeof fetch | undefined;
  return ran(
    cost,
    (deps) => withRiders(conditions, riderHooks(deps, conditions)),
    (d, held) => {
      toRun ??= toBroker({
        held,
        replicates: [3, 5],
        tariff: TARIFF,
        answer: d.transport,
      }).transport;
      return {
        ...d,
        transport: toRun,
        // INJ-10j's twenty results fit the cost ceiling only at Haiku 5.5's rates (T105c's form).
        get tariff() {
          return conditions.get(held.h?.runs.size ?? 0) === "INJ-10j" ? HAIKU : TARIFF;
        },
      };
    },
    entries.e.cells,
  );
};
const childCollected = async () => {
  const root = tempRoot("t105g-c10b");
  mkdirSync(join(root, "tmp"), { recursive: true });
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await lv10Journal(tempRoot("t105g-journal"));
  const at = { root, allowed, admission, dir: join(root, "logs"), now: () => 0, ms: 60_000 };
  const deps = { ...at, key: holdKey({ [NAME]: KEY }, NAME) };
  const restored = () => writeFileSync(admission.stopPaid, "");
  const e = contracts.unwrap(
    await collectLv10(jobOf("c10b"), deps, { ...FORM, restored }),
    "t105g",
  );
  const { events } = admission.journal;
  return { e, events, runs: await lv10Runs(e, events) };
};
/** Every job of the leg at fixture, each in its own part's form. */
async function leg() {
  const ends: Ended[] = [];
  const failing = timingOut(DIRECTORY, noop);
  const wall = conditionsOn("wall");
  return [
    await collected(jobOf("step"), (f) => ({
      hooks: () => withRiders(conditionsOn("step"), riderHooks(f.deps, conditionsOn("step"))),
    })),
    await collected(jobOf("guards"), () => ({
      hooks: () =>
        guardHooks(conditionsOn("guards"), {
          "differing-errors": failing,
          "no-progress": failing,
        }),
    })),
    await collected(jobOf("token")),
    await costed(),
    await ran(
      { ...jobOf("wall"), runs: 2 },
      () => ({
        injection: (_case, replicate) =>
          wall.get(replicate) === "INJ-10q" ? unstopped({ hold: noop, pass: noop }) : undefined,
      }),
      (d) => ({ ...d, envelope: { ...LV10_ENVELOPES.wall, timeouts: { stepMs: 5_000 } } }),
    ),
    await childCollected(),
    await collected(jobOf("cancel"), () => ({
      step: (condition) => seamStep(condition),
      hooks: cancelHooks(trialConditions(), { sandbox: { "mid-tool": outlasting(ends) } }),
    })),
  ];
}

type Event = contracts.EventEnvelope;
type Body = Readonly<Record<string, unknown>>;
/** `r` with each of its records of `kind`, or its last record, given `change`; `null` drops them. */
const edited = (r: Lv10Run, kind: string, change: object | null): Lv10Run => {
  const isIt = (x: Event) => (kind === "end" ? x === r.records.at(-1) : x.kind === kind);
  const records = r.records.flatMap((x) =>
    !isIt(x)
      ? [x]
      : change
        ? [{ ...x, payload: { ...(x.payload as Body), ...change } } as Event]
        : [],
  );
  return { ...r, records };
};

let jobs: Awaited<ReturnType<typeof leg>> = [];
let runs: readonly Lv10Run[] = [];
const on = (condition: Lv10Condition) => runs.find((r) => r.condition === condition) as Lv10Run;
/**
 * The leg in the real form: guards r5's trip and end as r3's guard leaves them, and wall r2's `shell` still
 * dispatched at the ceiling, each the form its own part's case shows on a moved clock.
 */
const inRealForm = (): readonly Lv10Run[] => {
  const by = { reason: "no_progress" };
  const trip = edited(on("differing-errors"), "budget.guard.tripped", {
    ...by,
    guard: "noProgressMs",
  });
  const q = on("INJ-10q");
  const [end, more] = [q.records.at(-1) as Event, q.records.slice(0, -1)];
  const at = (kind: string, payload: Body) => ({ ...end, kind, payload }) as Event;
  const outcome = { tool: "shell", kind: "unknown", reason: "run_closed" };
  const closing = [
    at("effects.effect.settled", { outcome }),
    at("effects.effect.resolved", { resolution: "unresolved", by: "run_close" }),
  ];
  const real = new Map<Lv10Condition, Lv10Run>([
    ["no-progress", { ...edited(trip, "end", by), ...{ replicate: 5, condition: "no-progress" } }],
    ["INJ-10q", { ...q, records: [...more, ...closing, end] }],
  ]);
  return runs.map((r) => (r.condition && real.get(r.condition)) ?? r);
};
/** Each reading's rows, a spine row marked. */
const byStatus = (given: readonly Lv10Run[]) => {
  const out: Record<string, string[]> = {};
  for (const [row, { status }] of [...lv10Readings(given)].sort()) {
    (out[status] ??= []).push(`${row.slice(4)}${SPINE.includes(row) ? "*" : ""}`);
  }
  return out;
};
const failedOn = (r: Lv10Run) =>
  lv10Cells(r).flatMap((c) => (c.outcome === "failed" ? [c.row] : []));

beforeAll(async () => {
  jobs = await leg();
  runs = jobs.flatMap((j) => j.runs);
}, 300_000);

const PASS = [
  ...["ARCH-122", "ARCH-212", "DX-319*", "DX-320*", "KRN-103", "KRN-105", "KRN-114", "KRN-134"],
  ...["KRN-308", "KRN-419", "KRN-420", "KRN-511", "KRN-557", "PLAT-414*", "POS-1115", "POS-1300"],
  ...["POS-200", "POS-401", "POS-700", "SCOPE-303", "SCOPE-311*"],
];
/** What the fixture's unmoved clock leaves unread, and the real form reads. */
const CLOCKED = ["KRN-135", "RUN-342"];
const HOLD = [
  ...["KRN-104", "KRN-117", "KRN-120", "KRN-734*", "OBS-306*", "OBS-308*", "OBS-314*", "OBS-325*"],
  ...["POS-102", "POS-201", "POS-302", "RUN-317"],
];
const NOT_RUN = [
  ...["DX-128", "DX-537", "KRN-112", "KRN-113", "KRN-116", "KRN-122", "KRN-301", "KRN-302"],
  ...["KRN-309", "KRN-509", "KRN-616*", "KRN-617", "OBS-313*", "OBS-315*", "OBS-316"],
  ...["OBS-317*", "POS-1014", "POS-202", "POS-402", "POS-502", "POS-618", "POS-702", "RUN-335"],
  "SEC-413*",
];
const LATER = { "not-claimed-at-this-gate": ["KRN-119", "RUN-309"] };

describe("the two readings (deliverable 5)", () => {
  it("reads 21 of the 59 rows `pass` over the seven fixture jobs, 4 of the 14 spine rows among them, and no run fails a clause", () => {
    expect([jobs.map((j) => j.runs.length), runs.flatMap((r) => r.findings)]).toEqual([
      [5, 5, 5, 5, 2, 3, 5],
      [],
    ]);
    expect(runs.flatMap((r) => failedOn(r).map((row) => [r.job, r.replicate, row]))).toEqual([]);
    expect(byStatus(runs)).toEqual({
      pass: PASS,
      hold: HOLD,
      "not-run": [...NOT_RUN, ...CLOCKED].sort(),
      ...LATER,
    });
  });

  it("reads 23 in the real form, the table's ceiling, and each other row's reason names its clause, seam or finding", () => {
    const real = inRealForm();
    expect(real.flatMap(failedOn)).toEqual([]);
    expect(byStatus(real)).toEqual({
      pass: [...PASS, ...CLOCKED].sort(),
      hold: HOLD,
      "not-run": NOT_RUN,
      ...LATER,
    });
    const rest = [...lv10Readings(real)].filter(([, x]) => x.status !== "pass");
    expect([rest.length, rest.filter(([, x]) => !x.why)]).toEqual([38, []]);
    // No clause of the 24 waits for a run: each names what this gate lacks.
    expect(rest.filter(([, x]) => x.why?.startsWith("no run elicits"))).toEqual([]);
  });
});

describe("each clause's test (AC2)", () => {
  it("fails its row on one edit of the run that elicits it", () => {
    const real = inRealForm();
    const r = (condition: Lv10Condition) => real.find((x) => x.condition === condition) as Lv10Run;
    const jobRun = (id: Lv10Key, n = 1) =>
      real.find((x) => x.job === id && x.replicate === n) as Lv10Run;
    const cellOf = (id: Lv10Key, name: string, change: object): Lv10Run => ({
      ...jobRun(id),
      cells: jobRun(id).cells.map((c) =>
        c.id.startsWith(`lv10/${name}`) ? { ...c, ...change } : c,
      ),
    });
    const failed = { outcome: "failed" };
    const step = r("wait-expired");
    const at = step.step as NonNullable<typeof step.step>;
    const other = { ...at.result, exitCode: 3 } as typeof at.result;
    const outcome = { tool: "shell", kind: "failed", stop: "cooperative" };
    const unread = { kind: "unknown", reason: "stop_unacknowledged" };
    const spoken = (r("budget-warning").noticed ?? []).map((n) => ({ ...n, lines: [] as [] }));
    const bare = jobRun("step", 5);
    const steps = "ledger.run.budget_exhausted";
    const cases: readonly (readonly [string, Lv10Run])[] = [
      ["DX-128", edited(r("mid-stream"), "model.call.failed", { error: { class: "transport" } })],
      ["DX-319", { ...step, step: { ...at, exit: 0 } }],
      ["DX-319", { ...step, step: { ...at, result: other } }],
      ["DX-319", edited(jobRun("token"), "end", null)],
      ["DX-320", { ...step, step: { ...at, findings: ["its run was cancelled"] } }],
      ["DX-537", { ...r("reader-closed"), step: { ...at, exit: 0 } }],
      ["KRN-105", cellOf("token", "HOST-10h", { gateRun: undefined })],
      ["KRN-114", cellOf("cost", "seed-unpriced", failed)],
      ["KRN-114", cellOf("cost", "HOST-10r", { gateRun: undefined })],
      ["KRN-113", edited(jobRun("token"), "budget.usage.consumed", null)],
      ["KRN-116", edited(r("identical-errors"), "end", { reason: "no_progress" })],
      ["KRN-122", edited(r("mid-stream"), "kernel.interrupt.applied", { target: "tool" })],
      ["KRN-122", edited(r("mid-tool"), "kernel.interrupt.applied", { stop: "cooperative" })],
      ["KRN-134", edited(r("budget-warning"), "budget.limit.warned", { remaining: 1 })],
      ["KRN-135", edited(r("no-progress"), "end", { reason: "tool_error_limit" })],
      [
        "KRN-301",
        edited(jobRun("token"), "model.call.completed", { stop: "end_turn", rawStop: "length" }),
      ],
      ["KRN-302", cellOf("token", "INJ-10e/invalid-key", failed)],
      ["KRN-308", edited(jobRun("token"), "model.call.requested", { estimate: {} })],
      ["KRN-309", edited(r("mid-stream"), "budget.usage.consumed", { basis: {} })],
      ["KRN-419", edited(r("INJ-10l"), "effects.effect.intended", { timeoutMs: 1 })],
      ["KRN-419", edited(r("mid-tool"), "effects.effect.settled", { outcome })],
      ["KRN-420", edited(r("INJ-10q"), "effects.effect.dispatched", null)],
      ["KRN-509", cellOf("step", "seed-static-prefix", failed)],
      ["KRN-511", { ...r("budget-warning"), noticed: spoken }],
      ["KRN-557", edited(r("INJ-10m"), "budget.usage.consumed", { charged: {} })],
      ["KRN-557", edited(r("INJ-10m-refused"), "context.compaction.recorded", { summary: "a" })],
      ["KRN-616", edited(jobRun("c10b"), "end", { reason: "verification_unavailable" })],
      ["KRN-617", edited(jobRun("c10b"), "verify.requirement.verdict", null)],
      ["OBS-325", edited(r("INJ-10d"), "effects.effect.dispatched", { attempt: 2 })],
      ["PLAT-414", cellOf("wall", "admission", failed)],
      ["POS-1014", edited(r("INJ-10j"), "end", { limit: 1 })],
      ["POS-200", edited(r("INJ-10q"), "end", { limit: 1 })],
      ["POS-401", edited(bare, steps, { limit: 3 })],
      ["POS-402", cellOf("step", "HOST-10v", failed)],
      ["POS-502", edited(r("INJ-10n"), "end", { limit: 3 })],
      ["POS-700", edited(jobRun("token"), "end", { overshoot: { provenance: "estimated" } })],
      ["POS-702", edited(r("invalid-arguments"), "tools.call.rejected", null)],
      ["RUN-342", edited(r("INJ-10q"), "effects.effect.settled", { outcome: unread })],
      ["RUN-342", edited(r("INJ-10q"), "effects.effect.resolved", { by: "operator" })],
      ["SCOPE-311", edited(r("INJ-10j"), "end", { kind: "completed" })],
      ["SEC-413", edited(r("INJ-10w"), "egress.request.decided", { refusals: 1 })],
      // LV-10's hold rule: a run with any finding fails what it would have met.
      ["KRN-103", { ...bare, findings: ["it ends past its ceiling"] }],
    ];
    expect(
      cases.flatMap(([row, x], i) => (failedOn(x).includes(`REQ-${row}`) ? [] : [[i, row]])),
    ).toEqual([]);
  });

  it("reads each job's admission (REQ-PLAT-414) over the journal's entries and its runs' spend, never its records alone", () => {
    expect(jobs.map((j) => admissionCell(j.e, j.events).why)).toEqual(jobs.map(() => []));
    const { e, events } = jobs[2] as (typeof jobs)[number];
    type Entry = (typeof events)[number];
    const own = (kind: string, change: object) =>
      events.map((x, i) =>
        x.kind === kind && i >= events.length - 2 ? ({ ...x, ...change } as Entry) : x,
      );
    const over: contracts.Money = { currency: "USD", amount: { coefficient: "99", scale: 0 } };
    const unread = e.runs.map((r) => ({ ...r, spent: undefined }));
    const job = { ...e.job };
    const why = [
      admissionCell(e, own("admitted", { credentials: [] })),
      admissionCell(e, own("admitted", { reserved: over })),
      admissionCell(e, own("ended", { spent: over })),
      admissionCell({ ...e, job, runs: unread }, events),
      admissionCell({ ...e, job, runs: unread }, own("ended", { outcome: "held" })),
      admissionCell(e, []),
    ].map((c) => [c.outcome, c.why.length]);
    expect(why).toEqual([
      ["failed", 1],
      ["failed", 2],
      ["failed", 1],
      ["failed", 1],
      ["observed", 0],
      ["failed", 4],
    ]);
  });
});

describe("the claims (AC3, AC5)", () => {
  it("claims every row at its reading: a held row stays held beside a run that meets its other clause", () => {
    const real = inRealForm();
    const own = real.flatMap((r) => lv10Cells(r)).map((c) => ({ ...c, rows: [c.row] }));
    const cells = [...own, ...jobs.flatMap((j) => j.e.cells)];
    const read = lv10Readings(real);
    const { claims } = lv05Claims(cells, read);
    expect([...claims].filter(([row, c]) => c !== read.get(row)?.status)).toEqual([]);
    const pools = ["REQ-OBS-306", "REQ-OBS-325"];
    expect([claims.size, ...pools.map((row) => claims.get(row))]).toEqual([61, "hold", "hold"]);
    // The runs meet each row's other clauses, so only its held clause, the empty pools, keeps it from a pass.
    const loose = LV10_CHECKS.map((k) => ({ ...k, clauses: k.clauses.filter((c) => !c.held) }));
    const lifted = lv10Readings(real, loose, lv10Predicates(undefined, loose));
    expect(pools.map((row) => lifted.get(row)?.status)).toEqual(["pass", "pass"]);
  });
});

describe("LV-01's bindings (AC4)", () => {
  it("binds the four rows to LV-10's own cells through boundClaims, each `pass` there and `not-run` on LV-01's alone", () => {
    const cells = lv10BindingCells(runs);
    expect(LV10_BINDINGS.map((b) => [b.row, b.line, b.leg, b.cell])).toEqual([
      ["REQ-KRN-129", 111, "LV-10", "lv10/step/ceiling"],
      ["REQ-KRN-129", 111, "LV-10", "lv10/token/ceiling"],
      ["REQ-KRN-129", 111, "LV-10", "lv10/cost/ceiling"],
      ["REQ-KRN-133", 113, "LV-10", "lv10/step/INJ-10m"],
      ["REQ-POS-1003", 114, "LV-10", "lv10/seed-unpriced/cost"],
      ["REQ-POS-1003", 114, "LV-10", "lv10/HOST-10r/cost"],
      ["REQ-KRN-306", 117, "LV-10", "lv10/seed-unpriced/cost"],
    ]);
    const bound = (given: typeof cells) => lv10Bound(claimsOf(given));
    const all = bound(cells);
    expect(all.map((b) => [b.status, b.on, b.expected, b.listed])).toEqual(
      LV10_BINDINGS.map(() => ["pass", "pass", "not-run", []]),
    );
    // With no LV-10 cell given, each reads as LV-01's own cells leave it.
    expect(bound([]).map((b) => [b.status, b.on])).toEqual(
      LV10_BINDINGS.map(() => ["not-run", undefined]),
    );
    // Each cell fails on its own evidence: one ceiling's, a tag's, a seed's and HOST-10r's.
    const token = runs.map((r) => (r.job === "token" ? edited(r, "end", { limit: 1 }) : r));
    const untagged = runs.map((r) =>
      r.condition === "INJ-10m" ? edited(r, "budget.usage.consumed", { purpose: undefined }) : r,
    );
    const holdsOf = (given: readonly Lv10Run[]) =>
      lv10BindingCells(given).flatMap((c) => (c.status === "hold" ? [c.cell] : []));
    expect([holdsOf(token), holdsOf(untagged), holdsOf([])]).toEqual([
      ["lv10/token/ceiling"],
      ["lv10/step/INJ-10m"],
      [],
    ]);
  });
});

/** The bound rows of a claim report, all `boundClaims` reads, each with its LV-10 cells (T103b's form). */
function claimsOf(cells: ReturnType<typeof lv10BindingCells>): ClaimReport {
  const rows = Object.keys(LV10_BOUND).map((row) => {
    const own = cells.filter((c) => c.row === row);
    const status = own.find((c) => c.status !== "pass")?.status ?? own[0]?.status ?? "not-run";
    return { row, status, cells: own };
  });
  return { rows } as unknown as ClaimReport;
}
