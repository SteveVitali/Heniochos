import "../no-network.js";
// T105b (ADR-455): LV-10's guard job end to end at K = 5 over T44's recorded exchanges, egress denied, the
// census empty: each run ends at its own guard, tripped once before its end (AC1, AC5); the step job with
// INJ-10l, -10m and -10n, and INJ-10m's refused half on `cost` (AC2 to AC5); the placement; and the
// summariser option, unset. The fixture placement runs no process. r5 moves the host's `Date` once, as
// its `shell` reaches its timeout, and it is restored; no other run moves it, and none sleeps.
import { authority, tools } from "@heniochos/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NAME, answer } from "../composed-world.js";
import { LV01_JOBS, type Lv01Job, lv01Pacer, lv01Run } from "./lv01.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import { LV02_JOBS } from "./lv02.js";
import { LV03_JOBS } from "./lv03.js";
import { LV05_JOBS } from "./lv05.js";
import { LV10_CEILINGS, LV10_JOBS, type Lv10Job, type Lv10Key, NO_PROGRESS_MS } from "./lv10.js";
import {
  LV10_PLACEMENT,
  type Lv10Placed,
  checkLv10Placement,
  conditionsOn,
} from "./lv10-cancel.js";
import { accountOf } from "./lv10-conserved.js";
import { type Asked, lv10Fixture, oneRun, ranOf, timingOut, trialsOf } from "./lv10-fixture.js";
import {
  DIRECTORY,
  GUARD_SCRIPTS,
  PAST_MAXIMUM_MS,
  appliedTimeouts,
  chargesOf,
  compactionsOf,
  failedCalls,
  guardHooks,
  guardReading,
  purposesOf,
  riderHooks,
  scriptedCalls,
} from "./lv10-guards.js";

const jobOf = (id: Lv10Key) => LV10_JOBS.find((x) => x.id === id) as Lv10Job;
const ROLE = { role: "summariser" };
const SCORED = [true, ["scored", "scored", "scored", "scored", "scored"]];

afterEach(() => {
  vi.useRealTimers();
});

describe("LV-10's guard job (AC1, AC5)", () => {
  it("ends each of five runs at its own guard, tripped once before its end, its counter the run's own failed calls, every call scripted", async () => {
    const j = jobOf("guards");
    const moved: number[] = [];
    const past = ({ timeoutMs }: Asked, program: string) => {
      if (program === "tail" && timeoutMs > NO_PROGRESS_MS) {
        moved.push(timeoutMs);
        vi.setSystemTime(Date.now() + timeoutMs);
      }
    };
    const placed = timingOut(DIRECTORY, past);
    const hooks = guardHooks(conditionsOn("guards"), {
      "differing-errors": placed,
      "no-progress": placed,
    });
    let read: Awaited<ReturnType<typeof ranOf>>;
    try {
      read = await ranOf(await lv10Fixture(j), j, hooks);
    } finally {
      vi.useRealTimers();
    }
    const { r, subjects, exits, census } = read;
    const readings = subjects.map(guardReading);
    expect({
      record: [r.record?.outcome, r.record?.steps, r.record?.spent.amount.coefficient],
      scored: [r.report?.ok, trialsOf(r)],
      scripted: subjects.map(scriptedCalls),
      trips: readings.map((x) => x.trips.map((t) => t.guard)),
      ends: readings.map((x) => x.end),
      exits,
      failed: subjects.map(failedCalls),
      moved: moved.length,
      census,
    }).toEqual({
      record: ["completed", 5, "0"],
      scored: SCORED,
      scripted: [[true, true, true], [true], [true], [true], [true]],
      trips: [
        ["maxConsecutiveMalformed"],
        ["maxConsecutiveMalformed"],
        ["maxConsecutiveToolErrors"],
        ["maxIdenticalToolErrors"],
        ["noProgressMs"],
      ],
      ends: [
        "malformed_output_limit",
        "malformed_output_limit",
        "tool_error_limit",
        "tool_error_limit",
        "no_progress",
      ].map((reason) => ["ledger.run.failed", reason, "subject"]),
      exits: [4, 4, 4, 4, 4],
      failed: [
        ["unparseable", "unparseable", "unparseable"],
        ["invalid_arguments", "invalid_arguments", "invalid_arguments"],
        [
          "read execution_failed",
          "read sandbox_refused",
          "write abandoned",
          "edit abandoned",
          "shell timeout",
        ],
        ["read execution_failed", "read execution_failed", "read execution_failed"],
        ["shell timeout"],
      ],
      moved: 1,
      census: [0, 0, []],
    });
    // r1 to r4: the counter that tripped is the number of failures the run's own records hold.
    const counters = readings.map((x) => x.trips[0]?.counter ?? 0);
    expect(counters.slice(0, 4)).toEqual(subjects.slice(0, 4).map((rs) => failedCalls(rs).length));
    expect(counters[4]).toBeGreaterThan(NO_PROGRESS_MS);
    // r3's five are five to the guard, by tool and registered error, each counted once.
    type Pair = Readonly<Record<"tool" | "error", string>> & { readonly count: number };
    const pairs = readings[2]?.trips[0]?.counters.identical as readonly Pair[];
    expect(pairs.map((x) => `${x.tool} ${x.error} ${String(x.count)}`).sort()).toEqual([
      "edit execution_failed 1",
      "read execution_failed 1",
      "read sandbox_refused 1",
      "shell timeout 1",
      "write precondition_failed 1",
    ]);
  }, 300_000);

  it("reads a trial's own status: a completed job whose run is refused at its definition reads not-scorable", async () => {
    const j = { ...jobOf("guards"), runs: 1 };
    const document = {
      schema: authority.POLICY_SCHEMA,
      grants: [{ kind: "secret.use", scope: { name: NAME }, mode: "permit" }],
      forbid: [],
    };
    const { r, subjects } = await ranOf(await lv10Fixture(j), j, {
      request: () => ({ layers: [{ layer: "definition", document }] }),
    });
    expect([r.record?.outcome, trialsOf(r), subjects.map((rs) => rs.at(-1)?.kind)]).toEqual([
      "completed",
      ["not-scorable"],
      ["ledger.run.refused"],
    ]);
  }, 120_000);
});

describe("the riders on `step` and `cost` (AC2 to AC5)", () => {
  it("ends each of the step job's five runs at its step ceiling: INJ-10l clamped, INJ-10m charged and never a step, INJ-10n never consumed", async () => {
    const j = jobOf("step");
    const f = await lv10Fixture(j);
    const asked: Asked[] = [];
    const seen = timingOut(DIRECTORY, ({ stop, timeoutMs }, program) => {
      if (program === "ls") {
        asked.push({ stop, timeoutMs });
      }
    });
    const hooks = riderHooks(f.deps, conditionsOn("step"), { "INJ-10l": seen });
    const { r, subjects, census } = await ranOf(f, j, hooks);
    expect({
      record: [r.record?.outcome, r.record?.steps],
      scored: [r.report?.ok, trialsOf(r)],
      ends: subjects.map((rs) => guardReading(rs).end),
      scripted: subjects.map(scriptedCalls),
      census,
    }).toEqual({
      record: ["completed", 5],
      scored: SCORED,
      ends: subjects.map(() => ["ledger.run.budget_exhausted", "steps", "subject"]),
      // INJ-10n's answer, armed at the ordinal after the ceiling, is in no run.
      scripted: [
        [false, false],
        [true, false],
        [true, false, false, false],
        [false, false],
        [false, false],
      ],
      census: [0, 0, []],
    });

    const [, clamped = [], summarised = []] = subjects;
    const { max } = tools.SHELL_TIMEOUT_MS;
    expect(PAST_MAXIMUM_MS).toBeGreaterThan(max);
    expect(appliedTimeouts(clamped, "shell")).toEqual([max]);
    expect(asked).toEqual([{ stop: "hard", timeoutMs: max }]);
    expect(tools.stopKindOf("sandboxed-exec")).toBe("hard");

    expect(purposesOf(summarised)).toEqual(["main", "compaction", "main", "compaction"]);
    // The first summary is one step before the ceiling. No summary is a step, and each is charged.
    const charges = chargesOf(summarised);
    expect(charges.map((x) => [x.purpose, x.charged.model_calls, x.steps])).toEqual([
      ["main", 1, 1],
      ["compaction", 1, LV10_CEILINGS.steps - 1],
      ["main", 1, 2],
      ["compaction", 1, 2],
    ]);
    expect(charges[1]?.charged).toEqual({
      model_calls: 1,
      input_tokens: 3,
      output_tokens: 2,
      total_tokens: 5,
      cost_usd: { coefficient: "54", scale: 6 },
    });
    expect(compactionsOf(summarised)).toEqual([
      { ops: ["summarize"], model: ROLE, summary: true },
      { ops: ["summarize"], model: ROLE, summary: true },
    ]);
  }, 300_000);

  it("evicts where the guard refuses the summariser's reservation, no call or lease made for it, and the run goes on", async () => {
    const j = { ...jobOf("cost"), runs: 1 };
    const refused = new Map([[1, "INJ-10m-refused" as const]]);
    const x = await oneRun(j, {
      exchange: () => answer("Done"),
      hooks: (_held, deps) => riderHooks(deps, refused),
    });
    const account = (await accountOf(x.e, x.run)).map(
      (r) => r.payload as { kind?: string; reservation?: string },
    );
    const reserved = account.filter((s) => s.kind === "reserve").map((s) => s.reservation ?? "");
    expect({
      scored: [x.r.record?.outcome, x.r.report?.ok, trialsOf(x.r)],
      end: guardReading(x.rs).end,
      // The refused call took ordinal 3, which no request and no reservation names.
      calls: x.rs.flatMap((r) =>
        r.kind === "model.call.requested" ? [(r.payload as { call: number }).call] : [],
      ),
      reserved: reserved.map((n) => [n.startsWith("guard~"), n.split(":")[1]]),
      purposes: purposesOf(x.rs),
      compactions: compactionsOf(x.rs),
    }).toEqual({
      scored: ["completed", true, ["scored"]],
      end: ["ledger.run.completed", "submitted", "subject"],
      calls: [1, 2, 4],
      reserved: [
        [true, "1"],
        [true, "2"],
        [true, "4"],
      ],
      purposes: ["main", "main", "main"],
      compactions: [{ ops: ["evict"], model: ROLE, summary: false }],
    });
  }, 120_000);
});

describe("LV-10's placement with this part's runs", () => {
  it("gives each guard and rider its own run, each script from the first ordinal, and refuses a second on a run or another part's", () => {
    const place = (condition: string, more: Partial<Lv10Placed>) =>
      LV10_PLACEMENT.map((p) => (p.condition === condition ? { ...p, ...more } : p));
    expect(checkLv10Placement()).toEqual([]);
    expect((["guards", "step", "cost"] as const).map((id) => [...conditionsOn(id)])).toEqual([
      [
        [1, "malformed-arguments"],
        [2, "invalid-arguments"],
        [3, "differing-errors"],
        [4, "identical-errors"],
        [5, "no-progress"],
      ],
      [
        [1, "budget-warning"],
        [2, "INJ-10l"],
        [3, "INJ-10m"],
        [4, "INJ-10n"],
      ],
      [
        [1, "INJ-10d"],
        [2, "INJ-10j"],
        [3, "INJ-10w"],
        [4, "INJ-10m-refused"],
      ],
    ]);
    for (const steps of Object.values(GUARD_SCRIPTS)) {
      expect(steps.map((s) => s.call)).toEqual(steps.map((_, i) => i + 1));
    }
    expect(checkLv10Placement(place("INJ-10l", { replicate: 3 }))).toEqual([
      "INJ-10l rides step r3, not step r2 alone",
      "step r3 is claimed twice, and a run takes one cancel",
    ]);
    // `cost` r5 carries no condition: the placement does not name it, so a use of it is refused.
    expect(checkLv10Placement(place("INJ-10m-refused", { replicate: 5 }))).toEqual([
      "INJ-10m-refused rides cost r5, not cost r4 alone",
      "cost r5 is another part's",
    ]);
  });
});

describe("the summariser option (ruling 1 for T105b, point 3)", () => {
  const LEGS: readonly (readonly [string, Lv01Job])[] = [
    ["LV-01", LV01_JOBS[0] as Lv01Job],
    ["LV-02", LV02_JOBS[0] as Lv01Job],
    ["LV-03", LV03_JOBS[0] as Lv01Job],
    ["LV-05", LV05_JOBS[0] as Lv01Job],
  ];
  it.each(LEGS)(
    "unset, a run of %s's row is given the seams it had; set, the role beside them",
    async (_leg, job) => {
      const { deps } = fixtureDeps(job);
      const launch = { run: { run: "r1" }, operation: { id: "t1" }, principal: "p" } as never;
      const seams = async (request: object | undefined) => {
        const bound = lv01Run(deps, job, lv01Pacer(["t1"]), {} as never, {
          request: () => request as never,
        });
        return (await (bound as (x: never) => unknown)(launch)) as { seams: object };
      };
      const [none, empty, set] = [
        await seams(undefined),
        await seams({}),
        await seams({ summariser: ROLE }),
      ];
      expect([Object.keys(none.seams), Object.keys(empty.seams)]).toEqual([
        ["decisions", "tariff", "model"],
        ["decisions", "tariff", "model"],
      ]);
      expect(set.seams).toMatchObject({ summariser: ROLE });
    },
  );
});
