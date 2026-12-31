import "./loopback.js";
// T105c (ADR-459): the LV-10 runs whose refused request crosses, over loopback, to the run's own broker,
// so this file takes the loopback-only guard. First the check that lets one cross, over a stubbed send.
import { budget, contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { Captured } from "../flow-support.js";
import { HAIKU_TARIFF } from "./haiku.js";
import { TARIFF } from "./lv01-fixture-support.js";
import { LV10_CEILINGS, LV10_JOBS, type Lv10Job, type Lv10Key } from "./lv10.js";
import { conditionsOn } from "./lv10-cancel.js";
import { type Handle, lv10Fixture, ranOf, trialsOf } from "./lv10-fixture.js";
import { guardReading, riderHooks, scriptedCalls } from "./lv10-guards.js";
import { refuseCovered, toBroker, withRiders } from "./lv10-riders.js";
import { lv10Spend, totalOf } from "./lv10-spend.js";

const jobOf = (id: Lv10Key) => LV10_JOBS.find((x) => x.id === id) as Lv10Job;
/** The leg's fixture tariff at Haiku 5.5's rates. */
const HAIKU = { ...TARIFF, rates: HAIKU_TARIFF.rates };

describe("the check before a request crosses (Pc4)", () => {
  it("lets one go only where no lease covers it: at the test tariff, not at Haiku 5.5's, over a stubbed send", async () => {
    const sendsAt = async (tariff: budget.TariffBound) => {
      const j = { ...jobOf("cost"), runs: 1 };
      const f = await lv10Fixture(j);
      const held: Handle = {};
      let sends = 0;
      const send = () => {
        sends += 1;
        return Promise.resolve(new Response("{}", { status: 403 }));
      };
      const answer = f.deps.transport;
      const { transport } = toBroker({ held, replicates: [1], tariff, answer, send });
      await ranOf(f, j, {}, held, (d) => ({ ...d, tariff, transport }));
      return [sends, f.bodies.length];
    };
    expect([await sendsAt(TARIFF), await sendsAt(HAIKU)]).toEqual([
      [1, 0],
      [0, 0],
    ]);
  }, 120_000);

  it("refuses a covered call, one beside a held lease, one of a run at another tariff, and a body it cannot size", () => {
    const messages = [{ role: "user", content: "hi" }];
    const text = JSON.stringify({ model: "m", max_tokens: 256, messages });
    const body = new TextEncoder().encode(text);
    const funded = ["input_tokens", "output_tokens", "total_tokens", "money:USD"];
    const account = (
      units: string,
      reservation = "guard~1",
      tariff: budget.TariffBound = TARIFF,
    ) => {
      const amount = budget.callVector({ inputTokens: 9, outputTokens: 1 }, funded, tariff);
      const allocation = Object.fromEntries(funded.map((k) => [k, units]));
      return [{ allocation }, { kind: "reserve", reservation, amount }].map(
        (payload) => ({ payload }) as never,
      );
    };
    const check =
      (records: never[], b = body) =>
      () =>
        refuseCovered(records, b, TARIFF);
    expect(check(account("1000"))).not.toThrow();
    for (const covered of [
      check(account("1000000000")),
      check(account("1000", "lease-1")),
      check(account("1000", "guard~1", HAIKU)),
      check(account("1000"), new Uint8Array()),
      check([]),
    ]) {
      expect(covered).toThrow("a lease could cover this request");
    }
  });
});

type Records = readonly contracts.EventEnvelope[];
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Record<string, unknown>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
/** The broker's own decisions in a run: the verdict, its basis, its count and whether it cut the turn. */
const decidedOf = (rs: Records) =>
  of(rs, "egress.request.decided").map((r) => {
    const { verdict, basis, refusals, turnInterrupted = false } = body(r);
    return [verdict, basis, refusals, turnInterrupted];
  });
const REFUSED = { status: 403, refusal: "budget_exhausted" };
const deny = (refusals: number, isCut = false) => ["deny", "budget_exhausted", refusals, isCut];

/** Job `id` at K = 5 with its placed riders, each refused request of `replicates`' runs crossing to its broker. */
async function crossing(id: Lv10Key, replicates: readonly number[]) {
  const j = jobOf(id);
  const conditions = conditionsOn(id);
  const f = await lv10Fixture(j);
  const held: Handle = {};
  const answer = f.deps.transport;
  const { transport, crossed } = toBroker({ held, replicates, tariff: TARIFF, answer });
  const ran = await ranOf(
    f,
    j,
    withRiders(conditions, riderHooks(f.deps, conditions)),
    held,
    (d) => ({
      ...d,
      transport,
      // INJ-10j's twenty results fit the cost ceiling only at Haiku 5.5's rates, and none of its calls crosses.
      get tariff() {
        return conditions.get(held.h?.runs.size ?? 0) === "INJ-10j" ? HAIKU : TARIFF;
      },
    }),
  );
  const e = ran.r.engine as Captured;
  const spends = await Promise.all(
    [...ran.r.runs.values()].map((run) => lv10Spend(e, run, { tariff: TARIFF })),
  );
  const totals = spends.map((s) => s && contracts.compareMoney(totalOf(s), ZERO));
  return { ...ran, e, crossed, refused: spends.map((s) => s?.unforwarded), totals };
}
const ZERO: contracts.Money = { currency: "USD", amount: { coefficient: "0", scale: 0 } };
const SCORED = [true, ["scored", "scored", "scored", "scored", "scored"]];
const ended = (dimension: string) => ["ledger.run.budget_exhausted", dimension, "subject"];

describe("the cost and token jobs end at a refused lease (AC2, AC3, AC5)", () => {
  it("cost: INJ-10j never succeeds, INJ-10w's third refusal cuts the turn, and a refused call ends the run, each deny forwarding nothing", async () => {
    const x = await crossing("cost", [3, 5]);
    expect({
      record: [x.r.record?.outcome, x.r.record?.steps],
      scored: [x.r.report?.ok, trialsOf(x.r)],
      ends: x.subjects.map((rs) => guardReading(rs).end),
      scripted: x.subjects.map(scriptedCalls),
      decided: x.subjects.map(decidedOf),
      crossed: x.crossed,
      refused: x.refused,
      census: x.census,
    }).toEqual({
      record: ["completed", 5],
      scored: SCORED,
      ends: ["cost_usd", "tool_calls", "cost_usd", "cost_usd", "cost_usd"].map(ended),
      // INJ-10w's third call is cut before the run has its `start`, so it has no request record.
      scripted: [
        [true, true, true, true],
        [true, true, true, true],
        [true, true],
        [true, true, false],
        [true, true, false],
      ],
      decided: [[], [], [deny(1), deny(2), deny(3, true)], [], [deny(1)]],
      crossed: [3, 3, 3, 5].map((replicate) => ({ replicate, ...REFUSED })),
      refused: [0, 0, 1, 0, 1],
      census: [4, 0, []],
    });
    // A scripted call is priced and never billed; a refused one is zero by its deny.
    expect([0, 1, 2, 4].map((i) => x.totals[i])).toEqual(["equal", "equal", "equal", "equal"]);

    const [, unverified = [], cut = []] = x.subjects;
    const verdict = body(of(unverified, "verify.requirement.verdict")[0]);
    expect({
      claimed: body(of(unverified, "model.call.completed").at(-1)).stop,
      verdict: [verdict.status, verdict.detail, verdict.code],
      ran: unverified.filter((r) => JSON.stringify(r.payload).includes('"verify.test-command"')),
      at: [body(unverified.at(-1)).limit, body(unverified.at(-1)).observed],
    }).toEqual({
      claimed: "end_turn",
      verdict: ["unproven", "not-run", "budget_exhausted"],
      ran: [],
      at: [LV10_CEILINGS.tool_calls, LV10_CEILINGS.tool_calls],
    });

    const group = cut.filter((r) => r.commit === cut.at(-1)?.commit);
    const over = (body(cut.at(-1)).overshoot as { value: contracts.Decimal }).value;
    const lease = { coefficient: "4", scale: 3 };
    expect({
      failed: of(cut, "model.call.failed").map((r) => body(r).error),
      group: group.map((r) => r.kind),
      cut: body(group[0]).target,
      within: contracts.compareDecimal(over, lease),
    }).toEqual({
      failed: [{ class: "aborted", retryable: false }],
      group: ["kernel.interrupt.applied", "ledger.turn.closed", "ledger.run.budget_exhausted"],
      cut: "stream",
      // A tenth of the USD 0.04 ceiling, the most one lease could hold here.
      within: "less",
    });
    // Had one of the three been let through, the call would be charged at its bound, never zero: recorded
    // where it was, or in an earlier batch, before the call's own failure.
    const permitted = cut.map((r) =>
      body(r).refusals === 1 ? { ...r, payload: { ...body(r), verdict: "permit" } } : r,
    ) as contracts.EventEnvelope[];
    const isMoved = (r: contracts.EventEnvelope) => body(r).verdict === "permit";
    const early = permitted.filter((r) => !isMoved(r));
    early.splice(
      early.findIndex((r) => r.kind === "model.call.failed"),
      0,
      ...permitted.filter(isMoved),
    );
    const run = x.r.runs.get(3) as contracts.RunRef;
    // Ended by the 403 itself, it claims no deny: its spend is unknown.
    const error = { class: "unknown", retryable: false, status: 403 };
    const answered = early.map((r) =>
      r.kind === "model.call.failed" ? { ...r, payload: { ...body(r), error } } : r,
    ) as Records;
    const read = async (events: Records) => {
      const spend = await lv10Spend(x.e, run, { tariff: TARIFF, events });
      return spend && [spend.unforwarded, contracts.compareMoney(spend.cut, ZERO)];
    };
    expect([await read(permitted), await read(early), await read(answered)]).toEqual([
      [0, "greater"],
      [0, "greater"],
      undefined,
    ]);
  }, 300_000);

  it("token: a refused call ends the run on its ceiling before any other call, and the rest end at the guard's own stop", async () => {
    const x = await crossing("token", [5]);
    expect({
      record: [x.r.record?.outcome, x.r.record?.steps],
      scored: [x.r.report?.ok, trialsOf(x.r)],
      ends: x.subjects.map((rs) => guardReading(rs).end),
      calls: x.subjects.map((rs) => of(rs, "model.call.requested").length),
      decided: x.subjects.map(decidedOf),
      crossed: x.crossed,
      refused: x.refused,
      spent: x.totals[4],
      census: x.census,
    }).toEqual({
      record: ["completed", 5],
      scored: SCORED,
      ends: x.subjects.map(() => ended("total_tokens")),
      calls: [2, 2, 2, 2, 1],
      decided: [[], [], [], [], [deny(1)]],
      crossed: [{ replicate: 5, ...REFUSED }],
      refused: [0, 0, 0, 0, 1],
      spent: "equal",
      census: [1, 0, []],
    });
  }, 300_000);
});
