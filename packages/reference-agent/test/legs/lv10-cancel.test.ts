import "../no-network.js";
// T105a (ADR-454): LV-10's two in-process cancels, each alone and on its run of the `cancel` job end to
// end over T44's recorded exchanges, egress denied, the census empty (AC1, AC2); INJ-10p in its own
// one-run job (AC3); the conservation check, which every run read here and in T105's cases also passes
// (AC6); the placement; and the job's spend option. The fixture placement runs no process: a command
// that outlasts the kernel's grace is one whose completion comes only with its kill.
import { budget, contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { LIMITS } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { SCRIPTED } from "./evidence.js";
import { LV01_JOBS, type Lv01Hooks, type Lv01Job, runLv01Job, spendOf } from "./lv01.js";
import { TARIFF, fixtureDeps, usd } from "./lv01-fixture-support.js";
import { LV02_JOBS } from "./lv02.js";
import { LV03_JOBS } from "./lv03.js";
import { LV05_JOBS } from "./lv05.js";
import {
  CANCEL_IN_PROCESS,
  type CancelCondition,
  type CancelForms,
  LV10_PLACEMENT,
  ONE_CANCEL,
  WAVES_PATH,
  binConditions,
  cancelConditions,
  cancelHooks,
  checkLv10Placement,
  effectsOf,
} from "./lv10-cancel.js";
import { accountOf, conserved } from "./lv10-conserved.js";
import {
  type Ended,
  type Handle,
  type Touched,
  cancelRun,
  cutMid,
  heldRead,
  lv10Fixture,
  oneRun,
  outlasting,
  ranOf,
  trialsOf,
} from "./lv10-fixture.js";
import { lv10Spend, totalOf } from "./lv10-spend.js";

type Records = readonly contracts.EventEnvelope[];
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const outcomes = (rs: Records) => rs.map((r) => body(r).outcome);
const endOf = (rs: Records) => {
  const t = body(rs.at(-1));
  return [rs.at(-1)?.kind, t.by ?? t.reason, t.cause];
};
const interrupts = (rs: Records) =>
  of(rs, "kernel.interrupt.applied").map((r) => [body(r).target, body(r).stop]);
const callsOf = (rs: Records) =>
  of(rs, "model.call.requested").map(
    (r) => (body(r).adapter as { kind?: string }).kind === SCRIPTED,
  );
const CANCELLED = ["ledger.run.cancelled", "principal", "operator"];
/** The fixture provider's input tokens, and the guard's bound for an output no count came with. */
const [INPUT, OUTPUT] = [3, LIMITS.maxOutputTokens];
const CUT = { currency: "USD" as const, amount: budget.priceTokens(TARIFF, INPUT, OUTPUT) };
/** The mid-tool effect as T40's rules settle it: killed at the kernel's grace, never acknowledged. */
const KILLED = { kind: "timeout", tool: "shell", stop: "hard", acknowledged: false };
/** One run of the `cancel` job's case under `condition`; `forms` is given the started job. */
const oneCancel = (condition: CancelCondition, forms: (held: Handle) => CancelForms = () => ({})) =>
  oneRun(ONE_CANCEL, {
    hooks: (held) => cancelHooks(new Map([[1, condition]]), forms(held))(held),
  });

describe("LV-10's mid-stream cancel (AC1)", () => {
  it("lands after a sent call's first event: the run ends cancelled, its input count kept, its output charged at the bound, and its job completes", async () => {
    const x = await oneCancel("mid-stream");
    const spend = await lv10Spend(x.e, x.run, { tariff: TARIFF });
    const [used] = of(x.rs, "budget.usage.consumed").map(body);
    expect({
      sent: x.f.sent.length,
      end: endOf(x.rs),
      error: of(x.rs, "model.call.failed").map((r) => body(r).error),
      completed: of(x.rs, "model.call.completed").length,
      charged: used?.charged,
      basis: used?.basis,
      interrupts: interrupts(x.rs),
      cut: spend && contracts.compareMoney(spend.cut, CUT),
      job: x.r.record?.outcome,
      spent: contracts.compareMoney(x.r.record?.spent as contracts.Money, CUT),
    }).toEqual({
      sent: 1,
      end: CANCELLED,
      error: [{ class: "aborted", retryable: false }],
      completed: 0,
      charged: {
        model_calls: 1,
        input_tokens: INPUT,
        output_tokens: OUTPUT,
        total_tokens: INPUT + OUTPUT,
        cost_usd: "unpriced",
      },
      basis: { input_tokens: "derived", output_tokens: "estimated", cost_usd: "unpriced" },
      interrupts: [["stream", "cooperative"]],
      cut: "equal",
      job: "completed",
      spent: "equal",
    });
  }, 120_000);

  it("holds the job where the run's spend stays unknown, as a stream that threw leaves it", async () => {
    const x = await oneCancel("mid-stream", () => ({ how: "throw" }));
    expect([endOf(x.rs), x.r.record?.outcome, x.r.record?.reason?.code]).toEqual([
      ["ledger.run.failed", "budget_unpriced", "policy"],
      "held",
      "reservation_held",
    ]);
  }, 120_000);
});

describe("LV-10's mid-tool cancel (AC2)", () => {
  it("stops a command that outlasts the grace hard through its placement: the kill reaches it, the effect settles unacknowledged, and the run ends cancelled", async () => {
    const ends: Ended[] = [];
    const x = await oneCancel("mid-tool", () => ({ sandbox: { "mid-tool": outlasting(ends) } }));
    const effects = effectsOf(x.rs, "shell");
    expect({
      calls: callsOf(x.rs),
      effects: effects.map((e) => [e.markers.length, outcomes(e.settles)]),
      interrupts: interrupts(x.rs),
      ends,
      end: endOf(x.rs),
      job: x.r.record?.outcome,
    }).toEqual({
      calls: [true],
      effects: [[1, [KILLED]]],
      interrupts: [["tool", "hard"]],
      ends: [{ stop: "hard", exit: { kind: "killed", by: "stop" } }],
      end: CANCELLED,
      job: "completed",
    });
  }, 120_000);
});

describe("LV-10's cancel job in process (AC1, AC2, AC6)", () => {
  it("runs end to end: r4 cancelled mid-stream, r5 mid-tool, the runs kept for the packed bin with no condition, every trial scored, egress denied", async () => {
    const ends: Ended[] = [];
    const held: Handle = {};
    const f = await lv10Fixture(CANCEL_IN_PROCESS);
    const hooks = cancelHooks(cancelConditions(), { sandbox: { "mid-tool": outlasting(ends) } });
    const { r, subjects, exits, census } = await ranOf(f, CANCEL_IN_PROCESS, hooks(held), held);
    const natural = ["ledger.run.completed", "submitted", "subject"];
    const spends = await Promise.all(
      [...r.runs.values()].map((run) => lv10Spend(r.engine as Captured, run, { tariff: TARIFF })),
    );
    const total = spends.map((s) => s && totalOf(s)) as contracts.Money[];
    expect({
      record: [r.record?.outcome, r.record?.steps],
      spent: contracts.compareMoney(
        r.record?.spent as contracts.Money,
        total.reduce(contracts.addMoney),
      ),
      report: [r.report?.ok, trialsOf(r)],
      ends: subjects.map(endOf),
      exits,
      interrupts: subjects.map(interrupts),
      scripted: subjects.map((rs) => callsOf(rs).filter(Boolean).length),
      killed: ends.length,
      census,
    }).toEqual({
      record: ["completed", 5],
      spent: "equal",
      report: [true, ["scored", "scored", "scored", "scored", "scored"]],
      ends: [natural, natural, natural, CANCELLED, CANCELLED],
      exits: [0, 0, 0, 10, 10],
      interrupts: [[], [], [], [["stream", "cooperative"]], [["tool", "hard"]]],
      scripted: [0, 0, 0, 0, 1],
      killed: 1,
      census: [0, 0, []],
    });
  }, 300_000);
});

describe("INJ-10p in its own one-run job (AC3)", () => {
  /** Two scripted writes to `paths`, the run cancelled while the second one's pre-image read waits. */
  const waves = async (paths: readonly string[]) => {
    const touched: Touched = { reads: [], writes: 0 };
    const x = await oneCancel("INJ-10p", (held) => ({
      paths,
      sandbox: { "INJ-10p": heldRead(WAVES_PATH, touched, () => cancelRun(held, 1)) },
    }));
    return { x, touched, effects: effectsOf(x.rs, "write") };
  };

  it("re-reads the cancel before the second write's marker: the first settles ok, the second is abandoned undispatched and writes nothing", async () => {
    const { x, touched, effects } = await waves([WAVES_PATH, WAVES_PATH]);
    const [first, second] = effects;
    const seq = (r: Records[number] | undefined) => r?.seq ?? 0;
    expect({
      calls: callsOf(x.rs),
      effects: effects.map((e) => [e.class, e.markers.length, outcomes(e.settles)]),
      // The second is its own wave: it is recorded only once the first has settled.
      inOrder: seq(second?.intended) > seq(first?.settles[0]),
      writes: touched.writes,
      end: endOf(x.rs),
      job: x.r.record?.outcome,
    }).toMatchObject({
      calls: [true],
      effects: [
        ["idempotent", 1, [{ kind: "ok" }]],
        ["idempotent", 0, [{ kind: "abandoned", reason: "cancelled" }]],
      ],
      inOrder: true,
      writes: 1,
      end: CANCELLED,
      job: "completed",
    });
  }, 120_000);
});

describe("the reservations' conservation (AC6)", () => {
  it("reads each guard reservation settled once by its own record; an open one, a missing, late or second record, another charge and an open lease are each found", async () => {
    const x = await oneRun(ONE_CANCEL);
    const account = await accountOf(x.e, x.run);
    const read = (rs: Records, records: Records = account) => conserved(rs, records);
    const calls = of(x.rs, "model.call.requested").length;
    expect(read(x.rs)).toEqual({ settled: calls, leases: 0, findings: [] });

    // Each copy of the store's records changes the last call's settlement alone.
    const kind = (r: Records[number]) => body(r).kind;
    const release = account.findLast((r) => kind(r) === "release");
    const consumed = x.rs.findLast((r) => r.kind === "budget.usage.consumed") as Records[number];
    const charged = { ...(body(consumed).charged as object), output_tokens: 1 };
    const recharged = { ...consumed, payload: { ...body(consumed), charged } } as typeof consumed;
    const late = { ...consumed, seq: Number(x.rs.at(-1)?.seq) + 1 } as typeof consumed;
    const lease = { ...body(account.find((r) => kind(r) === "reserve")), reservation: "lease-1" };
    const leased = { ...account[0], payload: lease } as unknown as typeof consumed;
    const at = `${String(calls)}:1:`;
    expect({
      open: read(
        x.rs,
        account.filter((r) => r !== release),
      ).findings,
      unsettled: read(x.rs.filter((r) => r !== consumed)).findings,
      late: read([...x.rs.filter((r) => r !== consumed), late]).findings,
      twice: read(x.rs.flatMap((r) => (r === consumed ? [r, r] : [r]))).findings,
      recharged: read(x.rs.map((r) => (r === consumed ? recharged : r))).findings,
      lease: read(x.rs, [...account, leased]).findings,
    }).toEqual({
      open: [expect.stringContaining(`${at} left open on the account`)],
      unsettled: [expect.stringContaining(`${at} not settled once before the run's end`)],
      late: [expect.stringContaining(`${at} not settled once before the run's end`)],
      twice: [expect.stringContaining(`${at} not settled once before the run's end`)],
      recharged: [expect.stringContaining(`${at} the account kept other than its charge`)],
      lease: ["lease-1: left open on the account"],
    });
  }, 120_000);
});

describe("LV-10's cancel placement", () => {
  it("keeps each condition on its own run, INJ-10p on none, and refuses a second cancel on a run or a kept run used", () => {
    const place = (condition: string, more: object) =>
      LV10_PLACEMENT.map((p) => (p.condition === condition ? { ...p, ...more } : p));
    const using = LV10_PLACEMENT.map((p) =>
      p.reserved === "INJ-10o" ? { job: p.job, replicate: 1, condition: "mid-tool" as const } : p,
    );
    expect(checkLv10Placement()).toEqual([]);
    const kept = LV10_PLACEMENT.filter((p) => p.reserved !== undefined);
    expect(kept.map((p) => [p.job, p.replicate, p.reserved])).toEqual([["wall", 1, "INJ-10o"]]);
    expect([...binConditions()]).toEqual([
      [1, "SIGINT"],
      [2, "wait-expired"],
      [3, "reader-closed"],
    ]);
    expect([...cancelConditions()]).toEqual([
      [4, "mid-stream"],
      [5, "mid-tool"],
    ]);
    expect(checkLv10Placement(place("INJ-10p", { replicate: 5 }))).toEqual([
      "INJ-10p rides cancel r5, not no run alone",
      "cancel r5 is claimed twice, and a run takes one cancel",
    ]);
    expect(checkLv10Placement(place("mid-stream", { replicate: 1 }))).toContain(
      "mid-stream rides cancel r1, not cancel r4 alone",
    );
    expect(checkLv10Placement(place("SIGINT", { replicate: 2 }))).toEqual([
      "SIGINT rides cancel r2, not cancel r1 alone",
      "cancel r2 is claimed twice, and a run takes one cancel",
    ]);
    expect(checkLv10Placement(using)).toContain("wall r1 is kept for INJ-10o");
    expect(checkLv10Placement(place("mid-tool", { job: "c10b" }))).toContain(
      "c10b r5 is another part's",
    );
  });
});

describe("the job's spend option (ruling 1 for T105a, point 3)", () => {
  const LEGS: readonly (readonly [string, Lv01Job])[] = [
    ["LV-01", LV01_JOBS[0] as Lv01Job],
    ["LV-02", LV02_JOBS[0] as Lv01Job],
    ["LV-03", LV03_JOBS[0] as Lv01Job],
    ["LV-05", LV05_JOBS[0] as Lv01Job],
  ];
  /** One run of `job` with the option unset: the job's record, and LV-01's reading of the run. */
  const unset = async (job: Lv01Job, hooks?: (held: Handle) => Lv01Hooks) => {
    const held: Handle = {};
    held.h = runLv01Job({ ...job, runs: 1 }, fixtureDeps(job).deps, hooks?.(held));
    const r = await held.h.result;
    const read = await spendOf(r.engine as Captured, r.runs.get(1));
    return { record: r.record, read };
  };

  it.each(LEGS)(
    "unset, a run of %s's row is charged as LV-01 reads it",
    async (_leg, job) => {
      const { record, read } = await unset(job);
      expect([
        record?.outcome,
        contracts.compareMoney(record?.spent as never, usd("0", 0)),
      ]).toEqual(["completed", "greater"]);
      expect(contracts.compareMoney(record?.spent as never, read as contracts.Money)).toBe("equal");
    },
    120_000,
  );

  it("unset, a sent call's unknown spend still holds LV-01's job where a cancel cut it", async () => {
    // The row of LV-10's own case, whose first call is sent; LV-01's first row scripts its own.
    const row = LV01_JOBS.find((j) => j.case === ONE_CANCEL.case) as Lv01Job;
    const { record, read } = await unset(row, cutMid("drain"));
    expect([record?.outcome, record?.reason?.code, read]).toEqual([
      "held",
      "reservation_held",
      undefined,
    ]);
  }, 120_000);
});
