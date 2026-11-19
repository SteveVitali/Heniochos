// T43 AC3 and AC5 beyond the kit's cases (REQ-OBS-317, REQ-POS-618, REQ-KRN-124, REQ-POS-1003): the
// observed overshoot never exceeds the documented maximum over seeded sequences of simultaneous attempts
// (and does when an estimator is not conservative, so the check can fail); the meter is accounted with no
// false overrun across simultaneous attempts; meter refusals and outages are typed; the remaining
// methods' rules; the guard's kind and its committed body; the hand-rolled loop's imports.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type Decimal, compareDecimal, digest, kindTable } from "@heniochos/contracts";
import type { CallOutcome } from "@heniochos/contracts/harness";
import { GUARD_EVENT_SCHEMAS } from "@heniochos/budget";
import { seededRandom } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  LOOSE,
  RUN,
  TARIFF,
  estimate,
  records,
  rig,
  usageOf,
  usd,
  withLimit,
} from "./fixtures/guard.fixture.js";

const atMost = (a: Decimal, b: Decimal) => compareDecimal(a, b) !== "greater";
const stopOf = (a: { verdict: string; outcome?: unknown }) =>
  a.verdict === "stop" ? (a.outcome as Record<string, unknown>) : a.verdict;

describe("the USD ceiling's documented maximum overshoot (REQ-POS-618, REQ-OBS-317)", () => {
  it("holds over seeded sequences of up to four simultaneous attempts with conservative bounds", async () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const rnd = seededRandom(seed);
      const r = await rig(
        withLimit(LOOSE, "cost_usd", usd(String(50 + Math.floor(rnd.next() * 100)), 2)),
      );
      let n = 0;
      for (let round = 0; round < 6; round += 1) {
        const width = 1 + Math.floor(rnd.next() * 4);
        const admitted: string[] = [];
        for (let i = 0; i < width; i += 1) {
          const attempt = `s${seed}-${(n += 1)}`;
          if (
            (
              await r.guard.beforeModelCall({
                attempt,
                purpose: "main",
                request: estimate(50 + Math.floor(rnd.next() * 100)),
                output: 40,
                tariff: TARIFF,
              })
            ).verdict === "admit"
          ) {
            admitted.push(attempt);
          }
        }
        for (const attempt of admitted) {
          await r.guard.afterResponse(
            attempt,
            usageOf(Math.floor(rnd.next() * 50), Math.floor(rnd.next() * 40)),
          );
          const v = await r.guard.view();
          expect(atMost(v.overshoot, v.maxOvershoot), `seed ${seed}`).toBe(true);
        }
      }
    }
  }, 60_000);

  it("is exceeded when an estimator's bound is not conservative, so the property is falsifiable", async () => {
    const r = await rig(withLimit(LOOSE, "cost_usd", usd("30", 2)));
    await r.guard.beforeModelCall({
      attempt: "bad-1",
      purpose: "main",
      request: estimate(100),
      output: 50,
      tariff: TARIFF,
    });
    const after = stopOf(await r.guard.afterResponse("bad-1", usageOf(300, 50)));
    const v = await r.guard.view();
    expect(atMost(v.overshoot, v.maxOvershoot)).toBe(false);
    expect(after).toMatchObject({
      kind: "budget_exhausted",
      dimension: "cost_usd",
      overshoot: { provenance: "measured" },
    });
  });
});

describe("token ceilings under simultaneous attempts (REQ-OBS-317)", () => {
  it("counts every attempt in flight: a second call that fits alone is refused beside the first", async () => {
    const r = await rig(withLimit(LOOSE, "total_tokens", 250));
    const call = (attempt: string) =>
      r.guard.beforeModelCall({
        attempt,
        purpose: "main",
        request: estimate(100),
        output: 50,
        tariff: TARIFF,
      });
    expect(stopOf(await call("t-1"))).toBe("admit");
    expect(stopOf(await call("t-2"))).toMatchObject({
      kind: "budget_exhausted",
      dimension: "total_tokens",
      limit: 250,
      observed: 0,
    });
    await r.guard.afterResponse("t-1", usageOf(40, 10));
    expect(stopOf(await call("t-3"))).toBe("admit");
  });
});

describe("the meter under simultaneous attempts", () => {
  it("is accounted once none is in flight, drawing each consumption from its own reservations, with no false overrun", async () => {
    const r = await rig();
    for (const a of ["m-1", "m-2"]) {
      expect(
        (
          await r.guard.beforeModelCall({
            attempt: a,
            purpose: "main",
            request: estimate(100),
            output: 50,
            tariff: TARIFF,
          })
        ).verdict,
      ).toBe("admit");
    }
    await r.guard.afterResponse("m-1", usageOf(80, 20));
    const during = (await r.meter.view(ACCOUNT)) as { reserved: Record<string, string> };
    await r.guard.afterResponse("m-2", usageOf(100, 50));
    const end = (await r.meter.view(ACCOUNT)) as {
      reserved: Record<string, string>;
      committed: Record<string, string>;
      observedOverrun: Record<string, string>;
    };
    expect(during.reserved.input_tokens).toBe("200");
    expect([
      end.reserved,
      end.observedOverrun,
      end.committed.input_tokens,
      end.committed.model_calls,
      end.committed["money:USD"],
    ]).toEqual([{}, {}, "180", "2", "320000000"]);
  });

  it("stops typed when the account cannot fund a call, and fails closed when the meter is unavailable", async () => {
    const small = await rig(LOOSE, { allocation: { model_calls: "10", input_tokens: "120" } });
    const call = (g: typeof small.guard, attempt: string) =>
      g.beforeModelCall({
        attempt,
        purpose: "main",
        request: estimate(100),
        output: 50,
        tariff: TARIFF,
      });
    expect(stopOf(await call(small.guard, "f-1"))).toBe("admit");
    expect(stopOf(await call(small.guard, "f-2"))).toMatchObject({
      kind: "budget_exhausted",
      dimension: "input_tokens",
      limit: 120,
    });
    const down = await rig(LOOSE, { wrap: (g) => g });
    (down.meter as { view: unknown }).view = async () => {
      throw new Error("the meter is unreachable");
    };
    expect(stopOf(await call(down.guard, "f-3"))).toEqual({
      kind: "failed",
      reason: "budget_meter_unavailable",
      cause: "infrastructure",
    });
  });
});

describe("the remaining guard rules", () => {
  it("refuses a response with no admitted call (INV-3), and counts no progress without a settled outcome", async () => {
    const r = await rig(withLimit(LOOSE, "noProgressMs", 5000));
    expect(stopOf(await r.guard.afterResponse("never-admitted", usageOf(1, 1)))).toEqual({
      kind: "failed",
      reason: "invariant_violated",
      cause: "subject",
      invariant: "INV-3",
    });
    r.clock.advance(4000);
    await r.guard.onToolOutcome({ kind: "ok", tool: "exec", result: {} } as unknown as CallOutcome);
    r.clock.advance(5000);
    expect(stopOf(await r.guard.tick())).toBe("admit");
    expect(stopOf(await r.guard.tick(r.clock.now() + 1))).toEqual({
      kind: "failed",
      reason: "no_progress",
      cause: "subject",
    });
  });

  it("carves a child no larger than the remainder, and charges a child's spend to this run when appended", async () => {
    const r = await rig(
      withLimit(withLimit(LOOSE, "total_tokens", 1000), "cost_usd", usd("100", 2)),
    );
    expect(await r.guard.onSpawn({ total_tokens: 400 })).toEqual({ carve: { total_tokens: 400 } });
    expect(await r.guard.onSpawn({ total_tokens: 1001 })).toMatchObject({
      kind: "refused",
      code: "budget_insufficient",
      path: ["total_tokens"],
    });
    const child = { ...RUN, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a45" } as typeof RUN;
    expect(
      stopOf(
        await r.guard.onChildUsage(child, {
          input_tokens: 600,
          output_tokens: 300,
          cost_usd: usd("50", 2),
        }),
      ),
    ).toBe("admit");
    const [rec] = (await records(r.ledger)) as {
      child?: unknown;
      purpose: string;
      charged: { total_tokens: number };
    }[];
    expect([
      rec?.child,
      rec?.purpose,
      rec?.charged.total_tokens,
      (await r.guard.view()).consumed.total_tokens,
    ]).toEqual([child, "subcall", 900, 900]);
    expect(stopOf(await r.guard.onChildUsage(child, { input_tokens: 200 }))).toMatchObject({
      kind: "failed",
      reason: "budget_unpriced",
    });
  });
});

describe("the guard's record and the hand-rolled loop", () => {
  it("names the committed body schema by id and digest, and its kind is stated, budget-owned and on the run stream", () => {
    const s = GUARD_EVENT_SCHEMAS["budget.usage.consumed"];
    const committed = JSON.parse(
      readFileSync(
        fileURLToPath(
          new URL("../../contracts/schemas/budget-usage-consumed.1.json", import.meta.url),
        ),
        "utf8",
      ),
    ) as { $id: string };
    expect([committed.$id, (digest(committed) as { value: string }).value]).toEqual([
      s.id,
      s.digest,
    ]);
    const spec = kindTable.find((k) => k.kind === "budget.usage.consumed");
    expect([
      spec?.owner,
      spec?.tier,
      spec?.streams,
      spec?.retention,
      typeof spec?.maxBodyBytes,
    ]).toEqual(["budget", "C0", ["run"], "audit", "number"]);
    expect(spec?.maxBodyBytes as number).toBeLessThan(65_536);
  });

  it("imports no kernel, compose or composition: only contracts and budget, in about 100 lines", () => {
    const text = readFileSync(fileURLToPath(new URL("./hand-loop.ts", import.meta.url)), "utf8");
    const imports = [...text.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
    expect(
      imports.every((s) => s === "@heniochos/budget" || s?.startsWith("@heniochos/contracts")),
    ).toBe(true);
    // "About 100 lines" is measured on formatted, linted code, at 280 or fewer (ADR-227).
    expect(text.split("\n").length).toBeLessThanOrEqual(280);
  });
});
