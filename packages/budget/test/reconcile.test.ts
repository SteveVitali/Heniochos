// T77a AC5 (REQ-KRN-136; REQ-OBS-322; Amendment 2 choices 10–11; K1:911): the resume reconciliation.
// A guard reserves a call and is dropped before its response; a guard built again over the same meter
// and ledger refuses a model call until it reconciles, then charges the reservation's bound, basis
// `estimated` and priced, with one `budget.reservation.released`, and the meter commits the bound with
// none of it free (`account` then `settle`). Supplied usage is charged instead, with nothing released.
// A reservation a record already names is settled from it, with no new record. A second rebuild, a
// fresh run and another run's guard find nothing; a token dimension the account does not fund fails
// closed, writing nothing.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type RunRef, check, compareDecimal } from "@heniochos/contracts";
import { type CallBound, createExecutionGuard, hardAdmissionBound } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  LOOSE,
  RUN,
  TARIFF,
  estimate,
  rig,
  stream,
  usageOf,
  usd,
} from "./fixtures/guard.fixture.js";

const SCHEMA = JSON.parse(
  readFileSync(
    fileURLToPath(
      new URL("../../contracts/schemas/budget-reservation-released.1.json", import.meta.url),
    ),
    "utf8",
  ),
) as object;
const bound = (attempt: string): CallBound => ({
  attempt,
  purpose: "main",
  request: estimate(100),
  output: 50,
  tariff: TARIFF,
});
const ADMIT = { verdict: "admit" };
const UNAVAILABLE = {
  verdict: "stop",
  outcome: { kind: "failed", reason: "budget_meter_unavailable", cause: "infrastructure" },
};
/** The bound's price: 100 input tokens at 0.001 and 50 output at 0.002 USD, in the account's nano-dollar quanta. */
const PRICE = usd("200000000", 9);
const funding = async (r: Awaited<ReturnType<typeof rig>>) =>
  (await r.meter.view(ACCOUNT)) as {
    reserved: Record<string, string>;
    committed: Record<string, string>;
  };
const kinds = async (r: Awaited<ReturnType<typeof rig>>) =>
  (await stream(r.ledger)).map((e) => e.kind);
/** Makes the meter's next `account` steps throw, as a process lost between a record and its settle would leave them; returns the restore. */
const loseAccounting = (r: Awaited<ReturnType<typeof rig>>) => {
  const m = r.meter as { account: typeof r.meter.account };
  const real = m.account;
  m.account = async () => {
    throw new Error("the process was lost");
  };
  return () => void (m.account = real);
};

describe("the resume reconciliation (REQ-KRN-136)", () => {
  it("charges an unconsumed reservation at its bound, estimated and priced, with one release, and commits it with none of it free", async () => {
    const r = await rig();
    expect(await r.guard.beforeModelCall(bound("r-1"))).toEqual(ADMIT);
    const resumed = r.reopen();
    expect(await resumed.beforeModelCall(bound("r-2"))).toEqual({
      verdict: "stop",
      outcome: {
        kind: "failed",
        reason: "invariant_violated",
        cause: "subject",
        invariant: "REQ-KRN-136",
      },
    });
    expect(await resumed.reconcile()).toEqual(ADMIT);
    const released = (await stream(r.ledger)).filter(
      (e) => e.kind === "budget.reservation.released",
    );
    expect(released.map((e) => e.payload)).toMatchObject([
      {
        reservation: expect.stringMatching(/^guard~[0-9a-f]{16}~r-1$/u) as unknown,
        attempt: "r-1",
        charged: {
          model_calls: 1,
          input_tokens: 100,
          output_tokens: 50,
          total_tokens: 150,
          cost_usd: PRICE,
        },
        basis: { input_tokens: "estimated", output_tokens: "estimated", cost_usd: "priced" },
        reason: "no_recorded_consumption",
      },
    ]);
    expect(check(SCHEMA, released[0]?.payload).ok).toBe(true);
    expect(await funding(r)).toMatchObject({
      reserved: {},
      committed: {
        model_calls: "1",
        input_tokens: "100",
        output_tokens: "50",
        total_tokens: "150",
        "money:USD": "200000000",
      },
    });
    // The same counts as a run whose response is charged at its bound; the cost is the bound's price, not unpriced.
    const atBound = await rig();
    await atBound.guard.beforeModelCall(bound("b-1"));
    await atBound.guard.afterResponse("b-1", undefined);
    const [mine, theirs] = [(await resumed.view()).consumed, (await atBound.guard.view()).consumed];
    const counts = (v: typeof mine) => [
      v.model_calls,
      v.input_tokens,
      v.output_tokens,
      v.total_tokens,
    ];
    expect(counts(mine)).toEqual(counts(theirs));
    const priced = hardAdmissionBound({
      request: estimate(100),
      output: 50,
      tariff: TARIFF,
      required: ["cost_usd"],
      supported: ["cost_usd"],
    });
    expect(
      priced.ok && priced.value.cost !== "unpriced"
        ? compareDecimal(mine.cost_usd as never, priced.value.cost)
        : "unpriced",
    ).toBe("equal");
    expect((await resumed.view()).unpriced).toBe(false);
    // New spend is admitted after the reconciliation, and a second rebuild reconciles nothing and keeps the charge.
    expect(await resumed.beforeModelCall(bound("r-2"))).toEqual(ADMIT);
    expect(await resumed.afterResponse("r-2", usageOf(10, 5))).toEqual(ADMIT);
    const before = (await stream(r.ledger)).length;
    const again = r.reopen();
    expect(await again.reconcile()).toEqual(ADMIT);
    expect((await stream(r.ledger)).length).toBe(before);
    expect((await again.view()).consumed).toMatchObject({ model_calls: 2, input_tokens: 110 });
  });

  it("charges a recorded completion's usage instead, releasing nothing", async () => {
    const r = await rig();
    await r.guard.beforeModelCall(bound("a-1"));
    const resumed = r.reopen();
    expect(
      await resumed.reconcile([
        { attempt: "a-1", purpose: "main", usage: usageOf(80, 20), tariff: TARIFF },
      ]),
    ).toEqual(ADMIT);
    const all = await stream(r.ledger);
    expect(all.map((e) => e.kind)).toEqual(["budget.usage.consumed"]);
    expect(all[0]?.payload).toMatchObject({
      attempt: "a-1",
      charged: { model_calls: 1, input_tokens: 80, output_tokens: 20, total_tokens: 100 },
      basis: { input_tokens: "reported", cost_usd: "priced" },
    });
    expect(await funding(r)).toMatchObject({
      reserved: {},
      committed: { input_tokens: "80", "money:USD": "120000000" },
    });
  });

  it("settles a reservation its committed record already names, with no new record, after a loss before the settle", async () => {
    const r = await rig();
    await r.guard.beforeModelCall(bound("c-1"));
    const restore = loseAccounting(r);
    expect(await r.guard.afterResponse("c-1", usageOf(70, 30))).toEqual(UNAVAILABLE);
    restore();
    expect((await funding(r)).reserved).toMatchObject({ input_tokens: "100" });
    const n = (await stream(r.ledger)).length;
    expect(await r.reopen().reconcile()).toEqual(ADMIT);
    expect((await stream(r.ledger)).length).toBe(n);
    expect(await funding(r)).toMatchObject({ reserved: {}, committed: { input_tokens: "70" } });
    // A release lost before its settle is settled from its own record the same way.
    const d = await rig();
    await d.guard.beforeModelCall(bound("d-1"));
    const lose = loseAccounting(d);
    expect(await d.reopen().reconcile()).toEqual(UNAVAILABLE);
    lose();
    expect(await d.reopen().reconcile()).toEqual(ADMIT);
    expect(await kinds(d)).toEqual(["budget.reservation.released"]);
    expect((await funding(d)).reserved).toEqual({});
  });

  it("finds nothing for a fresh run or another run's guard, and fails closed on a token dimension the account does not fund", async () => {
    const fresh = await rig();
    expect(await fresh.guard.reconcile()).toEqual(ADMIT);
    expect(await kinds(fresh)).toEqual([]);
    await fresh.guard.beforeModelCall(bound("o-1"));
    const other = { ...RUN, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a77" } as RunRef;
    const theirs = createExecutionGuard(
      { policy: LOOSE, run: other, account: ACCOUNT, principal: "principal-1", startedAt: 0 },
      { meter: fresh.meter, sink: fresh.ledger.sink(other), reader: fresh.ledger },
    );
    expect(await theirs.reconcile()).toEqual(ADMIT);
    expect((await funding(fresh)).reserved).toMatchObject({ input_tokens: "100" });
    // A live guard's own call in flight is not a crashed one: reconciling leaves it to its response.
    expect(await fresh.guard.reconcile()).toEqual(ADMIT);
    expect(await fresh.guard.afterResponse("o-1", usageOf(10, 5))).toEqual(ADMIT);
    expect([await kinds(fresh), (await funding(fresh)).reserved]).toEqual([
      ["budget.usage.consumed"],
      {},
    ]);
    const unfunded = await rig(LOOSE, {
      allocation: {
        model_calls: "1000",
        input_tokens: "1000000",
        output_tokens: "1000000",
        "money:USD": "100000000000",
      },
    });
    await unfunded.guard.beforeModelCall(bound("u-1"));
    expect(await unfunded.reopen().reconcile()).toEqual(UNAVAILABLE);
    expect(await kinds(unfunded)).toEqual([]);
  });
});
