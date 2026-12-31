// T94m AC2 and AC3, budget's half (REQ-SEC-413, REQ-OBS-319; S4:470, S4:471; ADR-328): a call's account
// vector is the guard's own charge mapping; the guard's renewal sizes a lease by S4:471's rule from its
// view, fills the grant request, retries a revision conflict under one lease id with a new operation, and
// runs in the guard's own serial order. The grants go through T43's lease broker over the run's meter.
// FIX.21 AC1 to AC3, budget's half (ADR-457): a call refused because no lease could be sized for it ends the
// run on the ceiling that fell short, read through the guard's answer to that call's response; any other
// refused renewal, and any other attempt, ends as before.
import { err, refusal } from "@heniochos/contracts";
import type { BudgetMeter, OperationRef } from "@heniochos/contracts/run";
import {
  type LeaseGranter,
  type TariffBound,
  callVector,
  createLeaseBroker,
  createMemoryLeaseLog,
  renewLease,
} from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  ALLOCATION,
  LOOSE,
  RUN,
  type Rig,
  TARIFF,
  estimate,
  op,
  rig,
  usageOf,
  usd,
  withLimit,
} from "./fixtures/guard.fixture.js";

const FUNDED = Object.keys(ALLOCATION);
const CALL = callVector({ inputTokens: 100, outputTokens: 50 }, FUNDED, TARIFF) as Record<
  string,
  string
>;
const call = (attempt: string) => ({
  attempt,
  purpose: "main" as const,
  request: estimate(100),
  output: 50,
  tariff: TARIFF,
});
/** A lease broker's grant over `r`'s log, recording each request and operation it was given. */
function granter(seen: { request: Parameters<LeaseGranter>[1]; operation: OperationRef }[] = []) {
  const broker = createLeaseBroker({ generation: 1 }, { log: createMemoryLeaseLog() });
  const grant: LeaseGranter = (meter, request, operation) => {
    seen.push({ request, operation });
    return broker.grant(meter, request, operation);
  };
  return { broker, grant, seen };
}
const reserved = async (r: Rig) =>
  (await r.meter.view(ACCOUNT)) as { readonly reserved: object; readonly revision: number };

describe("a call's account vector (AC2)", () => {
  it("is the guard's own charge for the same counts, on the funded keys, and null where its money cannot be bounded", async () => {
    const r = await rig();
    await r.guard.beforeModelCall(call("att-1"));
    await r.guard.afterResponse("att-1", usageOf(120, 30));
    expect(await r.meter.view(ACCOUNT)).toMatchObject({
      committed: callVector({ inputTokens: 120, outputTokens: 30 }, FUNDED, TARIFF),
    });
    expect(callVector({ inputTokens: 120, outputTokens: 30 }, ["total_tokens"])).toEqual({
      total_tokens: "150",
    });
    const changing = (change: TariffBound["change"]) =>
      callVector({ inputTokens: 1000, outputTokens: 0 }, ["money:USD"], { ...TARIFF, change });
    expect([
      callVector({ inputTokens: 1, outputTokens: 1 }, FUNDED),
      changing({ kind: "unbounded" }),
      changing({ kind: "bounded", fraction: usd("5", 1) }),
      changing({ kind: "agreed" }),
    ]).toEqual([null, null, { "money:USD": "1500000000" }, { "money:USD": "1000000000" }]);
  });
});

describe("the guard's renewal (AC3)", () => {
  it("sizes by S4:471's smaller term, rounded up, fills the grant request, and answers null where it cannot cover the call or be funded", async () => {
    // 41 calls left: a tenth is 4.1, rounded up to 5 of a call's 5; 2,000 total tokens left: 200, under
    // five calls' 750; input and output tokens are unbounded, so each takes five calls.
    const policy = [
      ["model_calls", 41],
      ["total_tokens", 2000],
      ["input_tokens", "not-enforced"],
      ["output_tokens", "not-enforced"],
      ["turn_wall_ms", 60_000],
      ["maxParallelCalls", 3],
    ].reduce((p, [k, v]) => withLimit(p, k as string, v), LOOSE);
    const r = await rig(policy);
    r.clock.advance(1000);
    const g = granter();
    const ran: string[] = [];
    const first = async () => void ran.push("first");
    const lease = await renewLease(r.guard, { route: "model-1", call: CALL, first }, g.grant);
    const vector = {
      model_calls: "5",
      input_tokens: "500",
      output_tokens: "250",
      total_tokens: "200",
      "money:USD": "1000000000",
    };
    expect(g.seen[0]?.request).toEqual({
      lease,
      account: ACCOUNT,
      run: RUN,
      route: "model-1",
      vector,
      expiresAt: 61_000,
      maxInFlight: 3,
      expectedRevision: 0,
    });
    expect([ran, await reserved(r)]).toMatchObject([["first"], { reserved: vector }]);
    expect(g.broker.view(lease as string)?.available).toEqual(vector);
    // A tenth of what is left does not cover the call: no grant is asked.
    const large = { ...CALL, total_tokens: "201" };
    expect(await renewLease(r.guard, { route: "model-1", call: large }, g.grant)).toBeNull();
    // The account is too short: the meter refuses, and nothing is granted.
    const short = await rig(LOOSE, { allocation: { ...ALLOCATION, model_calls: "4" } });
    expect(await renewLease(short.guard, { route: "m", call: CALL }, g.grant)).toBeNull();
    // A guard this part did not make renews nothing, and a fault in the step is answered null.
    expect(await renewLease({ ...r.guard }, { route: "m", call: CALL }, g.grant)).toBeNull();
    const lost: LeaseGranter = () => Promise.reject(new Error("the child is gone"));
    expect(await renewLease(r.guard, { route: "m", call: CALL }, lost)).toBeNull();
    expect([g.seen.length, (await reserved(short)).reserved]).toEqual([2, {}]);
  });

  it("retries a revision conflict under one lease id with a new operation, and no other refusal", async () => {
    const r = await rig();
    const g = granter();
    const other = { account: ACCOUNT, owner: RUN, binding: TARIFF.priceRecord };
    // Another step moves the account between the renewal's read and the first grant.
    const grant: LeaseGranter = async (meter, request, operation) => {
      if (g.seen.length === 0) {
        const step = { ...other, reservation: "other-1" as never, amount: { model_calls: "1" } };
        await r.meter.reserve({ ...step, expectedRevision: 0 }, op("other"));
      }
      return g.grant(meter, request, operation);
    };
    const lease = await renewLease(r.guard, { route: "m", call: CALL }, grant);
    const [a, b] = g.seen;
    expect([g.seen.length, a?.request.lease, b?.request.lease]).toEqual([2, lease, lease]);
    expect([a?.request.expectedRevision, b?.request.expectedRevision]).toEqual([0, 1]);
    expect(a?.operation.id).not.toBe(b?.operation.id);
    // One reservation stands for the lease, beside the other step's.
    const x = (await r.meter.exposure(ACCOUNT)) as {
      exposures: readonly { reservation: string }[];
    };
    expect(x.exposures.map((e) => e.reservation.slice(0, 6))).toEqual(["other-", "lease-"]);
  });

  it("runs in the guard's serial order: a grant beside the guard's own step ends no run, and one outside that order does", async () => {
    const beside = async (renew: (r: Rig, meter: BudgetMeter) => Promise<unknown>) => {
      const r = await rig();
      const view = r.meter.view.bind(r.meter);
      let renewal: Promise<unknown> | undefined;
      // Between the guard's read of a revision and its write at it, the renewal starts and is given its turns.
      Object.assign(r.meter, {
        view: async (...a: Parameters<typeof view>) => {
          const f = await view(...a);
          if (!renewal) {
            let done = false;
            renewal = renew(r, r.meter).finally(() => (done = true));
            for (let n = 0; n < 200 && !done; n += 1) {
              await new Promise((resolve) => setImmediate(resolve));
            }
          }
          return f;
        },
      });
      const admitted = await r.guard.beforeModelCall(call("att-1"));
      return [admitted, await renewal] as const;
    };
    const g = granter();
    const [admitted, lease] = await beside((r) =>
      renewLease(r.guard, { route: "m", call: CALL }, g.grant),
    );
    expect([admitted, typeof lease]).toEqual([{ verdict: "admit" }, "string"]);
    const outside = granter();
    const [stopped] = await beside((_, meter) =>
      outside.grant(
        meter,
        {
          lease: "mutant",
          account: ACCOUNT,
          run: RUN,
          route: "m",
          vector: CALL,
          expiresAt: 1,
          maxInFlight: 1,
          expectedRevision: 0,
        },
        op("mutant"),
      ),
    );
    expect(stopped).toMatchObject({
      verdict: "stop",
      outcome: { kind: "failed", reason: "budget_meter_unavailable" },
    });
  });
});

describe("the ceiling a lease falls short of (FIX.21; ADR-457)", () => {
  // Each ceiling admits one call of 100 and 50 tokens, USD 0.20, and leaves less than ten calls' worth.
  const CEILINGS = {
    model_calls: 1,
    input_tokens: 500,
    output_tokens: 250,
    total_tokens: 1000,
    cost_usd: usd("1", 0),
  };
  type Dimension = keyof typeof CEILINGS;
  const ORDER = Object.keys(CEILINGS) as Dimension[];
  const under = (...dimensions: Dimension[]) =>
    dimensions.reduce((p, d) => withLimit(p, d, CEILINGS[d]), LOOSE);
  const ask = (r: Rig, vector = CALL, grant = granter().grant) =>
    renewLease(r.guard, { route: "m", call: vector }, grant);
  const inFlight = async (r: Rig, attempt = "att-1") =>
    expect(await r.guard.beforeModelCall(call(attempt))).toEqual({ verdict: "admit" });
  /** What the guard answers for `attempt`'s response with no usage, as a refused or a cut call leaves it. */
  const ended = async (r: Rig, attempt = "att-1") => {
    const a = await r.guard.afterResponse(attempt, usageOf(undefined, undefined));
    return a.verdict === "stop" ? a.outcome : a.verdict;
  };
  const UNPRICED = { kind: "failed", reason: "budget_unpriced", cause: "policy" };

  it.each([
    ["model_calls", 1, 0],
    ["input_tokens", 100, 0],
    ["output_tokens", 50, 0],
    ["total_tokens", 150, 0],
    // The refused call's own cost is unpriced, so the money consumed stays below the ceiling.
    ["cost_usd", usd("0", 0), usd("0", 0)],
  ] as const)(
    "ends the refused call on its %s ceiling, with what is consumed after its charge, and unpriced where no renewal was asked",
    async (dimension, observed, none) => {
      const r = await rig(under(dimension));
      await inFlight(r);
      expect(await ask(r)).toBeNull();
      expect(await ended(r)).toEqual({
        kind: "budget_exhausted",
        dimension,
        limit: CEILINGS[dimension],
        observed,
        overshoot: { value: none, provenance: "measured" },
        cause: "subject",
      });
      const today = await rig(under(dimension));
      await inFlight(today);
      expect(await ended(today)).toEqual(UNPRICED);
    },
  );

  it("names the first of several short keys in the guard's before-call order, whatever the vector's order", async () => {
    const reversed = Object.fromEntries(Object.entries(CALL).reverse());
    for (const [n, dimension] of ORDER.entries()) {
      for (const vector of [CALL, reversed]) {
        const r = await rig(under(...ORDER.slice(n)));
        await inFlight(r);
        expect(await ask(r, vector)).toBeNull();
        expect(await ended(r)).toMatchObject({ kind: "budget_exhausted", dimension });
      }
    }
  });

  it("records nothing for a lease refused for another reason: the meter, the granter, a conflict past its tries", async () => {
    const lost: LeaseGranter = () => Promise.reject(new Error("the child is gone"));
    const declined: LeaseGranter = async () => err(refusal("lease_unfunded", "declined", []));
    let moves = 0;
    // Another step moves the account before every grant, so each of them meets a conflict.
    const conflicted =
      (r: Rig): LeaseGranter =>
      async (meter, request, operation) => {
        const step = { account: ACCOUNT, owner: RUN, binding: TARIFF.priceRecord };
        const reservation = `other-${String((moves += 1))}` as never;
        const { expectedRevision } = request;
        await r.meter.reserve(
          { ...step, reservation, amount: { model_calls: "1" }, expectedRevision },
          op(`other-${String(moves)}`),
        );
        return granter().grant(meter, request, operation);
      };
    const poor = { allocation: { ...ALLOCATION, model_calls: "4" } };
    for (const [options, grant] of [
      [poor, () => granter().grant],
      [{}, () => lost],
      [{}, () => declined],
      [{}, conflicted],
    ] as const) {
      const r = await rig(LOOSE, options);
      await inFlight(r);
      expect(await ask(r, CALL, grant(r))).toBeNull();
      expect(await ended(r)).toEqual(UNPRICED);
    }
    expect(moves).toBe(8);
  });

  // 1,850 total tokens left with the call in flight: a tenth covers the call, and not one of 186.
  const COVERS = withLimit(LOOSE, "total_tokens", 2000);
  const LARGE = { ...CALL, total_tokens: "186" };

  it("records nothing while a lease of the run is live, as a covered call's background ask finds it", async () => {
    const r = await rig(COVERS);
    await inFlight(r);
    expect(await ask(r)).toBeTypeOf("string");
    expect(await ask(r, LARGE)).toBeNull();
    expect(await ended(r)).toEqual(UNPRICED);
  });

  it("records nothing with no attempt in flight, with two, or where the exposure is not read", async () => {
    const idle = await rig(under("total_tokens"));
    expect(await ask(idle, { ...CALL, total_tokens: "151" })).toBeNull();
    await inFlight(idle);
    expect(await ended(idle)).toEqual(UNPRICED);
    const two = await rig(under("total_tokens"));
    await inFlight(two);
    await inFlight(two, "att-2");
    expect(await ask(two)).toBeNull();
    expect([await ended(two), await ended(two, "att-2")]).toEqual([UNPRICED, UNPRICED]);
    for (const exposure of [
      async () => refusal("account_unknown", "not read", []),
      () => Promise.reject(new Error("the journal is gone")),
    ]) {
      const r = await rig(under("total_tokens"));
      await inFlight(r);
      Object.assign(r.meter, { exposure });
      expect(await ask(r)).toBeNull();
      expect(await ended(r)).toEqual(UNPRICED);
    }
  });

  it("drops the record at a grant, and at its own attempt's charge, which it never stops where the spend is priced or may go on", async () => {
    const granted = await rig(COVERS);
    await inFlight(granted);
    expect(await ask(granted, LARGE)).toBeNull();
    expect(await ask(granted)).toBeTypeOf("string");
    expect(await ended(granted)).toEqual(UNPRICED);
    const charged = await rig(under("total_tokens"));
    await inFlight(charged);
    expect(await ask(charged)).toBeNull();
    expect(await charged.guard.afterResponse("att-1", usageOf(10, 5))).toEqual({
      verdict: "admit",
    });
    await inFlight(charged, "att-2");
    expect(await ended(charged, "att-2")).toEqual(UNPRICED);
    // With no cost ceiling a refused call ends nothing, so its token ceiling is not named either.
    const free = await rig(withLimit(under("total_tokens"), "cost_usd", "not-enforced"));
    await inFlight(free);
    expect(await ask(free)).toBeNull();
    expect(await ended(free)).toBe("admit");
  });
});
