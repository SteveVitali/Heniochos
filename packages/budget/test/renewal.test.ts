// T94m AC2 and AC3, budget's half (REQ-SEC-413, REQ-OBS-319; S4:470, S4:471; ADR-328): a call's account
// vector is the guard's own charge mapping; the guard's renewal sizes a lease by S4:471's rule from its
// view, fills the grant request, retries a revision conflict under one lease id with a new operation, and
// runs in the guard's own serial order. The grants go through T43's lease broker over the run's meter.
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
