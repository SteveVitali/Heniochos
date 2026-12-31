import "../no-network.js";
// T105c (ADR-459): LV-10's riders whose requests all stay in the replay, egress denied, the census empty;
// and `reissue`'s option, unset and set. The runs whose refused request crosses are in `lv10-broker.test.ts`.
import { budget, type contracts, type contractsModel } from "@heniochos/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LIMITS } from "../composed-world.js";
import { HAIKU_TARIFF } from "./haiku.js";
import { TARIFF } from "./lv01-fixture-support.js";
import {
  LV10_CEILINGS,
  LV10_ENVELOPES,
  LV10_JOBS,
  LV10_LIVE_CEILINGS,
  type Lv10Job,
  type Lv10Key,
} from "./lv10.js";
import {
  LV10_PLACEMENT,
  type Lv10Placed,
  checkLv10Placement,
  conditionsOn,
  effectsOf,
} from "./lv10-cancel.js";
import { accountOf } from "./lv10-conserved.js";
import { type Handle, lv10Fixture, oneRun, ranOf, trialsOf } from "./lv10-fixture.js";
import { guardReading, scriptedCalls } from "./lv10-guards.js";
import { isShort, noticedRequests, openOn, unstopped, withRiders } from "./lv10-riders.js";
import { reissue } from "./seams.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const jobOf = (id: Lv10Key) => ({ ...(LV10_JOBS.find((x) => x.id === id) as Lv10Job), runs: 1 });
const ended = (dimension: string) => ["ledger.run.budget_exhausted", dimension, "subject"];
const SCORED = ["completed", true, ["scored"]];

afterEach(() => {
  vi.useRealTimers();
});

describe("INJ-10d on the `cost` job (AC1)", () => {
  it("holds each model attempt in flight once at its bound and nothing while the reads run, and settles the last failing call off the account", async () => {
    const x = await oneRun(jobOf("cost"), {
      hooks: () => withRiders(conditionsOn("cost")),
    });
    const account = await accountOf(x.e, x.run);
    const [opened, ...open] = openOn(account);
    const keys = Object.keys(body(account[0]).allocation as object);
    // Each call's own bound, from its request's estimate, in the account's keys.
    const bounds = of(x.rs, "model.call.requested").map((r) => {
      const { call, attempt, estimate } = body(r);
      const e = (estimate as { inputTokens: { value: string; errorBound: string } }).inputTokens;
      const inputTokens = Number(e.value) + Number(e.errorBound);
      const outputTokens = LIMITS.maxOutputTokens;
      const amount = budget.callVector({ inputTokens, outputTokens }, keys, TARIFF);
      return { call: `${String(call)}:${String(attempt)}`, amount };
    });
    const held = open.map((s) =>
      s.open.map((o) => ({ call: o.reservation.split(":").slice(1).join(":"), amount: o.amount })),
    );
    // Reserved, charged, released: one attempt at a time, each at its whole bound.
    expect({ opened: opened?.open, held }).toEqual({
      opened: [],
      held: bounds.flatMap((b) => [[b], [b], []]),
    });
    expect(bounds.map((b) => b.call)).toEqual(["1:1", "2:1", "3:1", "4:1"]);

    const effects = effectsOf(x.rs, "read");
    const [first, second, failing] = effects;
    const during = (from = "", to = "") => account.filter((r) => r.at >= from && r.at <= to);
    const before = openOn(account.filter((r) => r.at < String(first?.markers[0]?.at))).at(-1);
    const last = failing?.settles[0];
    const { kind, errorClass } = body(last).outcome as Body;
    expect({
      scored: [x.r.record?.outcome, x.r.report?.ok, trialsOf(x.r)],
      scripted: scriptedCalls(x.rs),
      settled: effects.map((f) => (body(f.settles[0]).outcome as Body).kind),
      whileReading: [before?.open, during(first?.intended.at, second?.settles[0]?.at)],
      failure: [kind, errorClass],
      afterFailing: during(failing?.intended.at, "9999"),
      end: guardReading(x.rs).end,
      over: (body(x.rs.at(-1)).overshoot as Body).value,
      // REQ-OBS-325's protected capacity: no pool is sized on a composed run, so none is read as met.
      closure: body(account[0]).closure,
    }).toEqual({
      scored: SCORED,
      scripted: [true, true, true, true],
      settled: ["ok", "ok", "tool_error"],
      whileReading: [[], []],
      failure: ["tool_error", "execution_failed"],
      afterFailing: [],
      end: ended("cost_usd"),
      over: { coefficient: "0", scale: 0 },
      closure: { failure: {}, skip: {}, hold: {}, release: {} },
    });
    // The failing call's result is closed before the run's end, and no model call follows it.
    const after = x.rs.slice(x.rs.indexOf(last as contracts.EventEnvelope) + 1).map((r) => r.kind);
    expect(after).toEqual([
      "secrets.placement.revoked",
      "ledger.step.opened",
      "ledger.turn.closed",
      "ledger.run.budget_exhausted",
    ]);
  }, 120_000);
});

describe("the budget warning on `step` r1 (AC4; REQ-KRN-134, REQ-KRN-511)", () => {
  it("is recorded before the request that carries its notice, in the volatile tier, the only envelope fact there, and none in the request before", async () => {
    const x = await oneRun(jobOf("step"), {
      hooks: () => withRiders(conditionsOn("step")),
    });
    const warned = of(x.rs, "budget.limit.warned");
    const [before, noticed, ...more] = await noticedRequests(x.e, x.rs, x.f.bodies);
    const seq = Number(warned[0]?.seq);
    const seqs = [before?.seq, noticed?.seq];
    expect({
      scored: [x.r.record?.outcome, x.r.report?.ok, trialsOf(x.r)],
      end: guardReading(x.rs).end,
      warned: warned.map((r) => [body(r).dimension, body(r).ceiling, body(r).consumed]),
      before,
      noticed,
      more,
    }).toEqual({
      scored: SCORED,
      end: ended("steps"),
      warned: [["steps", LV10_CEILINGS.steps, LV10_CEILINGS.steps]],
      before: { seq: seqs[0], keys: [], tiers: [], lines: [], others: [] },
      noticed: {
        seq: seqs[1],
        keys: [`budget-steps-${String(seq)}`],
        tiers: ["volatile"],
        lines: ["Budget: 2 steps used, 0 steps remaining."],
        others: [],
      },
      more: [],
    });
    expect([Number(seqs[0]) < seq, seq < Number(seqs[1])]).toEqual([true, true]);
  }, 120_000);
});

describe("INJ-10q on the `wall` job (AC6)", () => {
  it("settles the `edit` unknown and goes on, then closes the dispatched `shell` and resolves both in the terminal's group, in ordinal order", async () => {
    // r1, INJ-10o's, runs here with no condition and stands for nothing.
    const j = { ...jobOf("wall"), runs: 2 };
    const hold = () => vi.setSystemTime(Date.now());
    const pass = () => vi.setSystemTime(Date.now() + LV10_CEILINGS.run_wall_ms + 1_000);
    const placed = conditionsOn("wall");
    const injection = (_case: unknown, replicate: number) =>
      placed.get(replicate) === "INJ-10q" ? unstopped({ hold, pass }) : undefined;
    const envelope = { ...LV10_ENVELOPES.wall, timeouts: { stepMs: 5_000 } };
    const held: Handle = {};
    let read: Awaited<ReturnType<typeof ranOf>>;
    try {
      read = await ranOf(await lv10Fixture(j), j, { injection }, held, (d) => ({ ...d, envelope }));
    } finally {
      vi.useRealTimers();
    }
    const [, rs = []] = read.subjects;
    const group = rs.filter((r) => r.commit === rs.at(-1)?.commit);
    const lineOf = (r: contracts.EventEnvelope) => {
      const { outcome, by, cause, dimension } = body(r);
      const { tool, reason } = (outcome ?? {}) as Body;
      const what = [(r.scope as Body).effect, tool, reason, by ?? dimension ?? cause];
      return [r.kind, ...what.filter((w) => w !== undefined)];
    };
    expect({
      scored: [read.r.record?.outcome, read.r.report?.ok, trialsOf(read.r)],
      scripted: scriptedCalls(rs),
      group: group.map(lineOf),
      census: read.census,
    }).toEqual({
      scored: ["completed", true, ["scored", "scored"]],
      scripted: [true, true, true, true],
      group: [
        ["effects.effect.resolved", 3, "run_close"],
        ["effects.effect.settled", 4, "shell", "run_closed"],
        ["effects.effect.resolved", 4, "run_close"],
        ["ledger.turn.closed"],
        ["ledger.run.budget_exhausted", "run_wall_ms"],
      ],
      census: [0, 0, []],
    });
    const at = (kind: string, effect: number) =>
      rs.findIndex((r) => r.kind === kind && (r.scope as Body).effect === effect);
    const settled = rs[at("effects.effect.settled", 3)];
    expect((body(settled).outcome as Body).reason).toBe("stop_unacknowledged");
    const revoked = at("secrets.placement.revoked", 4);
    expect(lineOf(rs[revoked] as never)).toEqual(["secrets.placement.revoked", 4, "run-closed"]);
    const order = [
      at("effects.effect.settled", 3),
      rs.indexOf(of(rs, "model.call.requested")[3] as never),
      at("effects.effect.dispatched", 4),
      revoked,
      rs.indexOf(group[0] as never),
    ];
    expect(order).toEqual([...order].sort((a, b) => a - b));
  }, 120_000);
});

describe("the placement with this part's runs (deliverable 7)", () => {
  it("gives each rider its own run, keeps `wall` r1 for INJ-10o, names no `token` run, and refuses a second condition or another's run", () => {
    const place = (is: (p: Lv10Placed) => boolean, more: Partial<Lv10Placed>) =>
      checkLv10Placement(LV10_PLACEMENT.map((p) => (is(p) ? { ...p, ...more } : p)));
    expect((["wall", "token"] as const).map((id) => [...conditionsOn(id)])).toEqual([
      [[2, "INJ-10q"]],
      [],
    ]);
    expect(place((p) => p.condition === "INJ-10w", { replicate: 1 })).toEqual([
      "INJ-10w rides cost r1, not cost r3 alone",
      "cost r1 is claimed twice, and a run takes one cancel",
    ]);
    expect(place((p) => p.condition === "INJ-10d", { job: "token" })).toEqual([
      "INJ-10d rides token r1, not cost r1 alone",
      "token r1 is another part's",
    ]);
    expect(place((p) => p.condition === "INJ-10q", { replicate: 1 })).toEqual([
      "INJ-10o rides wall r1, not wall r1 alone",
      "INJ-10q rides wall r1, not wall r2 alone",
      "wall r1 is claimed twice, and a run takes one cancel",
    ]);
  });
});

describe("the live ceilings, by rule (ruling 1 for T105c, point 8)", () => {
  it("serve T101e's first recorded call, refuse its second, and stay under INJ-10m's summary bound", () => {
    // Attempt 3's run 3 (E29): each call's body bytes, the guard's estimate, and the tokens charged.
    const calls = [
      { bytes: 4_946, guard: 5_337, charged: [2_284, 421] },
      { bytes: 5_883, guard: 6_330, charged: [2_667, 722] },
    ] as const;
    const keys = ["total_tokens", "money:USD"];
    const CAP = 4_096;
    const vector = (inputTokens: number, outputTokens: number) =>
      budget.callVector({ inputTokens, outputTokens }, keys, HAIKU_TARIFF) as Record<
        string,
        string
      >;
    const { total_tokens: tokens, cost_usd: cost } = LV10_LIVE_CEILINGS;
    const nano = BigInt(cost.coefficient) * 10n ** BigInt(9 - cost.scale);
    const refused = keys.map((key) => {
      let left = key === "total_tokens" ? BigInt(tokens) : nano;
      return calls.map(({ bytes, guard, charged }) => {
        const reserved = BigInt(vector(guard, CAP)[key] ?? 0);
        const call = { [key]: vector(bytes + 250, CAP)[key] ?? "0" };
        const short = isShort({ [key]: left - reserved }, call);
        left -= BigInt(vector(charged[0], charged[1])[key] ?? 0);
        return short;
      });
    });
    expect(refused).toEqual([
      [false, true],
      [false, true],
    ]);
    // INJ-10m's summary asks for 128,000 output tokens: its bound alone passes the ceiling (ADR-455, 8).
    expect(BigInt(vector(0, 128_000)["money:USD"] ?? 0) > nano).toBe(true);
  });
});

describe("`reissue`'s one option (ruling 1 for T105c, point 5)", () => {
  /** A client whose every answer is a refusal; the call's types, how often it asked, and whether it ended by itself. */
  async function refusedCall(o: { readonly untilStopped?: true } | undefined, isStopped: boolean) {
    let asked = 0;
    const error = { type: "error", error: { class: "unknown", retryable: false } } as const;
    const client = {
      async *stream() {
        asked += 1;
        yield { type: "start" };
        yield error;
      },
    } as unknown as contractsModel.ModelClient;
    const stop = new AbortController();
    const wrapped = o ? reissue(2, o)(client) : reissue(2)(client);
    const types: string[] = [];
    const read = (async () => {
      for await (const e of wrapped.stream({} as never, {} as never, { signal: stop.signal })) {
        types.push(e.type);
      }
    })();
    let isEnded = false;
    void read.then(() => (isEnded = true));
    await new Promise((resolve) => setImmediate(resolve));
    const early = isEnded;
    if (isStopped) {
      stop.abort();
    }
    await read;
    return { asked, early, types };
  }

  it("unset, hands the run its last answer at once; set, holds it to the call's stop, which ends the call without it, or to the broker's bound", async () => {
    const answered = ["start", "error"];
    expect([
      await refusedCall(undefined, false),
      await refusedCall({ untilStopped: true }, true),
      await refusedCall({ untilStopped: true }, false),
    ]).toEqual([
      { asked: 3, early: true, types: answered },
      { asked: 3, early: false, types: [] },
      { asked: 3, early: false, types: answered },
    ]);
  });
});
