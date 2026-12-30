import "../no-network.js";
// T105b (ADR-455): LV-10's guard job end to end at K = 5 over T44's recorded exchanges, egress denied, the
// census empty: each run ends at its own guard, tripped once before its end (AC1, AC5); the placement; and
// the summariser option, unset. The fixture placement runs no process. r5 moves the host's `Date` once, as
// its `shell` reaches its timeout, and it is restored; no other run moves it, and none sleeps.
import { authority } from "@heniochos/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NAME } from "../composed-world.js";
import { LV01_JOBS, type Lv01Job, lv01Pacer, lv01Run } from "./lv01.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import { LV02_JOBS } from "./lv02.js";
import { LV03_JOBS } from "./lv03.js";
import { LV05_JOBS } from "./lv05.js";
import { LV10_JOBS, type Lv10Job, type Lv10Key, NO_PROGRESS_MS } from "./lv10.js";
import {
  LV10_PLACEMENT,
  type Lv10Placed,
  checkLv10Placement,
  conditionsOn,
} from "./lv10-cancel.js";
import { type Asked, lv10Fixture, ranOf, timingOut, trialsOf } from "./lv10-fixture.js";
import {
  DIRECTORY,
  GUARD_SCRIPTS,
  failedCalls,
  guardHooks,
  guardReading,
  scriptedCalls,
} from "./lv10-guards.js";

const jobOf = (id: Lv10Key) => LV10_JOBS.find((x) => x.id === id) as Lv10Job;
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
    const { r, subjects, census } = read;
    const readings = subjects.map(guardReading);
    expect({
      record: [r.record?.outcome, r.record?.steps, r.record?.spent.amount.coefficient],
      scored: [r.report?.ok, trialsOf(r)],
      scripted: subjects.map(scriptedCalls),
      trips: readings.map((x) => x.trips.map((t) => t.guard)),
      ends: readings.map((x) => x.end),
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
    // r3's five are five to the guard: no pair of tool and error twice.
    const pairs = readings[2]?.trips[0]?.counters.identical as { count: number }[];
    expect(pairs.map((x) => x.count)).toEqual([1, 1, 1, 1, 1]);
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
        [2, "INJ-10l"],
        [3, "INJ-10m"],
        [4, "INJ-10n"],
      ],
      [[4, "INJ-10m-refused"]],
    ]);
    for (const steps of Object.values(GUARD_SCRIPTS)) {
      expect(steps.map((s) => s.call)).toEqual(steps.map((_, i) => i + 1));
    }
    expect(checkLv10Placement(place("INJ-10l", { replicate: 3 }))).toEqual([
      "INJ-10l rides step r3, not step r2 alone",
      "step r3 is claimed twice, and a run takes one cancel",
    ]);
    // `cost` r1 to r3 are T105c's: the placement names none of them, so a use of one is refused.
    expect(checkLv10Placement(place("INJ-10m-refused", { replicate: 1 }))).toEqual([
      "INJ-10m-refused rides cost r1, not cost r4 alone",
      "cost r1 is another part's",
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
      const role = { role: "summariser" };
      const [none, empty, set] = [
        await seams(undefined),
        await seams({}),
        await seams({ summariser: role }),
      ];
      expect([Object.keys(none.seams), Object.keys(empty.seams)]).toEqual([
        ["decisions", "tariff", "model"],
        ["decisions", "tariff", "model"],
      ]);
      expect(set.seams).toMatchObject({ summariser: role });
    },
  );
});
