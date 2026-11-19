// T35 AC3 and the pricing branches of AC8 (REQ-KRN-306, -307, -308; HOST-01t; SD-082): pricing over
// TEST-ONLY tables. Golden amounts are hand-computed from the fixture rates (per 1,000,000 tokens):
// base 10 uncached × 1 + 20 cache reads × 0.1 + 30 five-minute writes × 1.25 + 5 output × 5 = 74.5,
// so 0.0000745 USD; the tier above 1,000 prompt tokens: 2,000 × 2 + 100 × 10 = 5,000, so 0.005 USD.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  type Decimal,
  type Money,
  check,
  compareDecimal,
  parseDecimal,
} from "@heniochos/contracts";
import { type ModelRef, type UsageRecord, checkCost } from "@heniochos/contracts/model";
import {
  ANTHROPIC_MESSAGES,
  checkPriceTable,
  costDivergence,
  effectiveCost,
  estimate,
  priceCall,
  priceRecordDigest,
  selectPrice,
  usageFromRaw,
} from "@heniochos/model";
import { describe, expect, it } from "vitest";
import {
  ALPHA,
  AT,
  EXPIRED,
  FREE,
  MODEL,
  OTHER,
  PRICES,
  RUN,
  charge,
  d,
  ref,
  request,
  table,
} from "./fixtures/model.fixture.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const costSchema = schema("cost.1.json");
const eq = (a: Decimal, text: string) =>
  compareDecimal(a, (parseDecimal(text) as { value: Decimal }).value) === "equal";
const usd = (text: string): Money =>
  ({ currency: "USD", amount: (parseDecimal(text) as { value: Decimal }).value }) as Money;
const usageOf = (raw: Record<string, unknown> | undefined, over: object = {}): UsageRecord => {
  const r = usageFromRaw(
    ANTHROPIC_MESSAGES,
    {
      dialect: "anthropic-messages",
      stop: "end_turn",
      ...(raw ? { usage: raw as never } : {}),
      produced: { textChars: 1, reasoningBlocks: 0, toolCalls: 0 },
    },
    {
      observation: ref(3),
      charge: charge("1"),
      attempt: { run: RUN, call: 1, attempt: 1 },
      purpose: "main",
      observer: "model.test",
      cache: [{ at: "system", ttl: "5m" }],
      ...over,
    },
  );
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
};
const BASE = {
  input_tokens: 10,
  cache_read_input_tokens: 20,
  cache_creation_input_tokens: 30,
  output_tokens: 5,
};
const price = (u: UsageRecord, model: ModelRef = MODEL, over: object = {}) =>
  priceCall(u, PRICES, model, { at: AT, enforcement: ref(2), ...over });
const amountOf = (c: ReturnType<typeof price>) =>
  (c.estimated.state === "known" ? c.estimated.value.amount : undefined) as Decimal;

describe("priceCall (AC3, REQ-KRN-306, -307)", () => {
  it("prices each component apart, cache reads, writes and their TTL class included, at exact hand-computed amounts", () => {
    const c = price(usageOf(BASE));
    expect(check(costSchema, c).ok).toBe(true);
    expect(checkCost(c).ok).toBe(true);
    expect(c.rateComponents.map((x) => x.name)).toEqual([
      "input",
      "cache_read",
      "cache_write:5m",
      "output",
    ]);
    const amounts = c.rateComponents.map(
      (x) => (x.amount.state === "known" ? x.amount.value.amount : undefined) as Decimal,
    );
    expect([
      eq(amounts[0] as Decimal, "0.00001"),
      eq(amounts[1] as Decimal, "0.000002"),
      eq(amounts[2] as Decimal, "0.0000375"),
      eq(amounts[3] as Decimal, "0.000025"),
    ]).toEqual([true, true, true, true]);
    expect(eq(amountOf(c), "0.0000745")).toBe(true);
    expect(effectiveCost(c)).toMatchObject({ state: "priced", basis: "estimated" });
    expect(c.priceTable?.digest).toBe(PRICES.digest);
    expect(c.attribution).toMatchObject({ kind: "attempt", purpose: "main" });
  });
  it("applies the request-wide tier the prompt reaches, and the modifiers the call ran under", () => {
    expect(
      eq(
        amountOf(
          price(
            usageOf({
              input_tokens: 2000,
              cache_read_input_tokens: 0,
              cache_creation_input_tokens: 0,
              output_tokens: 100,
            }),
          ),
        ),
        "0.005",
      ),
    ).toBe(true);
    expect(
      eq(
        amountOf(price(usageOf(BASE), MODEL, { modifiers: { inferenceGeo: "test-geo" } })),
        "0.00008195",
      ),
    ).toBe(true);
    expect(
      eq(amountOf(price(usageOf(BASE), MODEL, { modifiers: { batch: true } })), "0.00003725"),
    ).toBe(true);
    expect(
      effectiveCost(
        price(usageOf(BASE), MODEL, { modifiers: { serviceTier: "test-unpriced-tier" } }),
      ),
    ).toEqual({ state: "unpriced", reason: "no_price_record" });
  });
  it("keeps a reported cost effective, with the estimate and their exact divergence beside it", () => {
    const c = price(usageOf(BASE), MODEL, { reported: usd("0.00008") });
    expect(effectiveCost(c)).toEqual({
      state: "priced",
      basis: "reported",
      amount: usd("0.00008"),
    });
    expect(eq(amountOf(c), "0.0000745")).toBe(true);
    const div = costDivergence(c);
    expect(
      div.ok && [eq(div.value.difference.amount, "-0.0000055"), eq(div.value.relative, "-0.06875")],
    ).toEqual([true, true]);
    expect(costDivergence(price(usageOf(BASE)))).toMatchObject({
      ok: false,
      error: { code: "divergence_unavailable" },
    });
  });
  it("is unpriced with a reason when no valid record applies, and an expired record is price_expired, never the stale rate", () => {
    const none = price(usageOf(BASE), OTHER);
    expect(effectiveCost(none)).toEqual({ state: "unpriced", reason: "no_price_record" });
    const expired = price(usageOf(BASE), EXPIRED.key);
    expect(effectiveCost(expired)).toEqual({ state: "unpriced", reason: "price_expired" });
    expect([expired.estimated.state, expired.rateComponents]).toEqual(["unknown", []]);
    expect(selectPrice(PRICES, MODEL, AT)).toMatchObject({
      state: "found",
      digest: priceRecordDigest(ALPHA),
    });
    expect(selectPrice(PRICES, MODEL, "1999-06-01T00:00:00.5Z")).toMatchObject({
      state: "found",
      record: { rates: { input: d("9") } },
    });
    expect(effectiveCost(price(usageOf(undefined)))).toEqual({
      state: "unpriced",
      reason: "usage_unknown",
    });
    for (const c of [none, expired]) {
      expect(check(costSchema, c).ok).toBe(true);
    }
  });
  it("is free only when a record declares it, and no path yields a default zero", () => {
    const free = priceCall(usageOf(BASE), PRICES, FREE.key, { at: AT, enforcement: ref(2) });
    expect([effectiveCost(free), "service" in free && free.service, checkCost(free).ok]).toEqual([
      { state: "free" },
      "declared_free",
      true,
    ]);
    const zeros = [
      usageOf(
        {
          input_tokens: 0,
          cache_read_input_tokens: 0,
          cache_creation_input_tokens: 0,
          output_tokens: 0,
        },
        { stop: "end_turn" },
      ),
      usageOf(undefined),
      usageOf(BASE),
    ];
    for (const u of zeros) {
      for (const r of [MODEL, OTHER, EXPIRED.key]) {
        const c = price(u, r);
        const e = effectiveCost(c);
        expect(
          e.state === "priced" && compareDecimal(e.amount.amount, d("0")) === "equal",
          JSON.stringify(e),
        ).toBe(false);
        expect(checkCost(c).ok).toBe(true);
      }
    }
  });
});

describe("price tables (REQ-KRN-307)", () => {
  it("is content-addressed and unambiguous", () => {
    expect(checkPriceTable(PRICES).ok).toBe(true);
    expect(checkPriceTable({ ...PRICES, digest: `sha256:${"0".repeat(64)}` })).toMatchObject({
      ok: false,
      error: { code: "price_table_digest_mismatch" },
    });
    expect(
      checkPriceTable(table([ALPHA, { ...ALPHA, rates: { input: d("3"), output: d("3") } }])),
    ).toMatchObject({ ok: false, error: { code: "price_table_ambiguous" } });
    expect(check(schema("prices.1.json"), PRICES).ok).toBe(true);
  });
});

describe("estimate (AC3, REQ-KRN-308)", () => {
  it("bounds the cost at the highest reachable tier and input-side rate, under every modifier the call could run at, with its method and error bound", () => {
    const e = estimate(request(), PRICES, {
      at: AT,
      inputTokens: { value: "900", method: "provider_count", errorBound: "200" } as never,
    });
    expect(check(schema("call-estimate.1.json"), e).ok).toBe(true);
    expect(e.inputTokens).toEqual({ value: "900", method: "provider_count", errorBound: "200" });
    expect(e.outputCap).toBe("100");
    expect(
      e.cost.state === "bounded" && [eq(e.cost.upperBound.amount, "0.00594"), e.cost.priceRecord],
    ).toEqual([true, priceRecordDigest(ALPHA)]);
    const pinned = estimate(request(), PRICES, {
      at: AT,
      modifiers: { inferenceGeo: "test-geo" },
      inputTokens: { value: "10", method: "provider_count", errorBound: "0" } as never,
    });
    expect(pinned.cost.state === "bounded" && eq(pinned.cost.upperBound.amount, "0.000572")).toBe(
      true,
    );
  });
  it("defaults to the declared heuristic, and states unpriced or free explicitly", () => {
    const h = estimate(request(), PRICES, { at: AT });
    expect(h.inputTokens.method).toBe("heuristic");
    expect(BigInt(h.inputTokens.value) + BigInt(h.inputTokens.errorBound) > 0n).toBe(true);
    expect(estimate(request({ model: OTHER }), PRICES, { at: AT }).cost).toEqual({
      state: "unpriced",
    });
    expect(estimate(request({ model: EXPIRED.key }), PRICES, { at: AT }).cost).toEqual({
      state: "unpriced",
    });
    expect(estimate(request({ model: FREE.key }), PRICES, { at: AT }).cost).toEqual({
      state: "free",
    });
  });
  it("is never below what the same call is priced at, for usage within the estimate's bounds", () => {
    const e = estimate(request(), PRICES, {
      at: AT,
      inputTokens: { value: "60", method: "provider_count", errorBound: "0" } as never,
    });
    const c = price(usageOf(BASE));
    expect(
      e.cost.state === "bounded" && compareDecimal(e.cost.upperBound.amount, amountOf(c)),
    ).toBe("greater");
  });
});
