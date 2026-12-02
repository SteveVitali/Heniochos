/**
 * Pricing and the pre-call estimate (SD-082; ADR-148; REQ-KRN-306, -307, -308; K4 §3.5 rule 5, §3.6),
 * pure functions over T10's records and T34's exact arithmetic. A price is content-addressed data:
 * the table's digest is its entries', and a record's digest is the record's. Nothing here defaults
 * to zero: no valid record is `unpriced` with its reason, `free` comes only from a record that
 * declares it, and an expired record is `unpriced/price_expired`, never its stale rate.
 */
import {
  type Decimal,
  type Digest,
  type ImmutableRef,
  type Instant,
  type Money,
  type RecordRef,
  type Refusal,
  type Result,
  type Value,
  compareDecimal,
  digest,
  divideDecimal,
  err,
  knownValue,
  missingValue,
  multiplyDecimal,
  ok,
  refusal,
  subtractDecimal,
  sumMoney,
  unknownValue,
  unwrap,
} from "@heniochos/contracts";
import type {
  CallEstimate,
  CostRecord,
  ModelRef,
  ModelRequest,
  PriceRecord,
  PriceTable,
  UsageRecord,
} from "@heniochos/contracts/model";

export type UnpricedReason = "no_price_record" | "usage_unknown" | "price_expired";
/** The modifiers a call ran under; each one given must be priced by the record. */
export interface PriceModifiers {
  readonly inferenceGeo?: string;
  readonly serviceTier?: string;
  readonly speed?: string;
  readonly batch?: boolean;
}

const schemaRef = (id: string) => ({ id, digest: unwrap(digest(id), "model") });
const ROUNDING = { scale: 18, mode: "half-even" } as const;
const ROUNDING_REF: ImmutableRef = {
  schema: schemaRef("heniochos/model/price-rounding@1"),
  digest: unwrap(digest(ROUNDING), "model"),
} as ImmutableRef;
const ZERO: Decimal = { coefficient: "0", scale: 0 } as Decimal;
const ONE: Decimal = { coefficient: "1", scale: 0 } as Decimal;
const dec = (n: string): Decimal => ({ coefficient: n, scale: 0 }) as Decimal;

/** An instant as comparable text: seconds, then the fraction padded to nine digits. */
const instantKey = (i: string): string => {
  const dot = i.indexOf(".");
  return dot < 0
    ? `${i.slice(0, 19)}.000000000`
    : `${i.slice(0, 19)}.${i.slice(dot + 1, -1).padEnd(9, "0")}`;
};
const before = (a: string, b: string) => instantKey(a) < instantKey(b);

/** The content address of a price table: the digest of its entries. */
export const priceTableDigest = (entries: readonly PriceRecord[]): Digest =>
  unwrap(digest(entries), "model");
/** The content address of one price record. */
export const priceRecordDigest = (record: PriceRecord): Digest => unwrap(digest(record), "model");

/** A table whose digest is its entries' and whose keys are unambiguous: no two records share a key and a `validFrom`. */
export function checkPriceTable(table: PriceTable): Result<PriceTable, Refusal> {
  const own = digest(table.entries);
  if (!own.ok) {
    return own;
  }
  if (own.value !== table.digest) {
    return err(
      refusal(
        "price_table_digest_mismatch",
        "a price table's digest is the digest of its entries",
        ["digest"],
      ),
    );
  }
  const seen = new Set<string>();
  for (const [i, e] of table.entries.entries()) {
    const k = unwrap(
      digest([e.key.endpoint, e.key.model, e.key.upstream ?? null, instantKey(e.validFrom)]),
      "model",
    );
    if (seen.has(k)) {
      return err(
        refusal("price_table_ambiguous", "two records share a key and a validFrom", ["entries", i]),
      );
    }
    seen.add(k);
    if (e.validUntil !== undefined && !before(e.validFrom, e.validUntil)) {
      return err(
        refusal("price_record_invalid", "a record's validity ends after it starts", ["entries", i]),
      );
    }
  }
  return ok(table);
}

/** The price record that applies at `at` for a model and its routed upstream, or why none does. */
export function selectPrice(
  table: PriceTable,
  ref: ModelRef,
  at: Instant,
  upstream?: string,
):
  | { readonly state: "found"; readonly record: PriceRecord; readonly digest: Digest }
  | { readonly state: "unpriced"; readonly reason: UnpricedReason } {
  const keyed = table.entries.filter(
    (e) =>
      e.key.endpoint === ref.endpoint && e.key.model === ref.model && e.key.upstream === upstream,
  );
  const valid = keyed.filter(
    (e) => !before(at, e.validFrom) && (e.validUntil === undefined || before(at, e.validUntil)),
  );
  const record = valid.sort((a, b) => (before(a.validFrom, b.validFrom) ? 1 : -1))[0];
  if (record) {
    return { state: "found", record, digest: priceRecordDigest(record) };
  }
  return {
    state: "unpriced",
    reason: keyed.some((e) => e.validUntil !== undefined && !before(at, e.validUntil))
      ? "price_expired"
      : "no_price_record",
  };
}

type Rates = PriceRecord["rates"];
/** The request-wide tier for a prompt size: the highest threshold it exceeds, else the base rates. */
const ratesFor = (record: PriceRecord, promptTokens: bigint): Rates =>
  [...(record.tiers ?? [])]
    .sort((a, b) => (BigInt(a.when.promptTokensAbove) < BigInt(b.when.promptTokensAbove) ? 1 : -1))
    .find((t) => promptTokens > BigInt(t.when.promptTokensAbove))?.rates ?? record.rates;

/** The product of the record's factors for the given modifiers, or `undefined` when the record does not price one of them (or the product leaves the decimal bound). */
function modifierFactor(
  record: PriceRecord,
  m: PriceModifiers,
  upperBound = false,
): Decimal | undefined {
  const maps = [
    [m.inferenceGeo, record.modifiers?.inferenceGeo],
    [m.serviceTier, record.modifiers?.serviceTier],
    [m.speed, record.modifiers?.speed],
  ] as const;
  const factors: Decimal[] = [];
  for (const [given, map] of maps) {
    if (given !== undefined) {
      const v = map && Object.hasOwn(map, given) ? map[given] : undefined;
      if (!v) {
        return undefined;
      }
      factors.push(v);
    } else if (upperBound && map) {
      factors.push(
        Object.values(map).reduce((x, y) => (compareDecimal(x, y) === "less" ? y : x), ONE),
      );
    }
  }
  const batch = record.modifiers?.batch;
  if (m.batch === true) {
    if (!batch) {
      return undefined;
    }
    factors.push(batch);
  } else if (
    upperBound &&
    m.batch === undefined &&
    batch &&
    compareDecimal(batch, ONE) === "greater"
  ) {
    factors.push(batch);
  }
  let f: Decimal | undefined = ONE;
  for (const x of factors) {
    const r = multiplyDecimal(f, x);
    f = r.ok ? r.value : undefined;
    if (!f) {
      return undefined;
    }
  }
  return f;
}

/** tokens × rate × factor / denominator, exact when it can be, else rounded as the component's rounding rule states. */
function amount(
  tokens: Decimal,
  rate: Decimal,
  factor: Decimal,
  denominator: string,
  mode: "half-even" | "ceiling" = "half-even",
): Result<Decimal, Refusal> {
  const product = multiplyDecimal(tokens, rate);
  if (!product.ok) {
    return product;
  }
  const scaled = multiplyDecimal(product.value, factor);
  if (!scaled.ok) {
    return scaled;
  }
  const exact = divideDecimal(scaled.value, dec(denominator));
  return exact.ok
    ? exact
    : divideDecimal(scaled.value, dec(denominator), { scale: ROUNDING.scale, mode });
}

const unpricedCoverage = (reason: UnpricedReason) => ({
  complete: false,
  missing: [`unpriced:${reason}`],
});

/**
 * One call's `CostRecord` (REQ-KRN-306, -307): the reported cost when the response carried one, and
 * the price-table estimate beside it, priced per component (uncached input, cache reads, cache writes
 * per TTL class, output) at the record's request-wide tier and modifiers. An expired or missing record
 * leaves the estimate `unknown/unsupported` with the reason in `coverage.missing`; usage that is not
 * known leaves it `unknown/unresolved`; a component the record cannot price is `no_price_record`; a
 * record of kind `free` makes the call `declared_free`. A zero estimate is never produced for a new call.
 */
export function priceCall(
  usage: UsageRecord,
  table: PriceTable,
  ref: ModelRef,
  options: {
    readonly at: Instant;
    readonly upstream?: string;
    readonly enforcement: RecordRef;
    readonly reported?: Money;
    readonly modifiers?: PriceModifiers;
  },
): CostRecord {
  const ev = [usage.observationId];
  const base = {
    usage: [usage.observationId],
    reported: options.reported
      ? knownValue("reported", options.reported, ev)
      : missingValue("not_reported", ev),
    priceTable: { schema: schemaRef("heniochos/prices@1"), digest: table.digest } as ImmutableRef,
  };
  const attributed =
    usage.attribution.kind === "attempt"
      ? {
          attribution: usage.attribution,
          enforcementRef: options.enforcement,
          posting: "same-charge-only" as const,
        }
      : {
          attribution: usage.attribution,
          service: "unattributed" as const,
          posting: "evidence-only" as const,
        };
  const record = (
    estimated: Value<Money>,
    rateComponents: CostRecord["rateComponents"],
    coverage: CostRecord["coverage"],
    service: "new_call" | "declared_free" = "new_call",
  ): CostRecord =>
    ({
      ...base,
      estimated,
      rateComponents,
      coverage,
      ...(usage.attribution.kind === "attempt" ? { service } : {}),
      ...attributed,
    }) as unknown as CostRecord;
  const found = selectPrice(table, ref, options.at, options.upstream);
  if (found.state === "unpriced") {
    return record(unknownValue("unsupported", ev), [], unpricedCoverage(found.reason));
  }
  const price = found.record;
  const currency = price.currency;
  if (price.kind === "free") {
    return record(
      knownValue("derived", { currency, amount: ZERO } as Money, ev),
      [],
      { complete: true, missing: [] },
      "declared_free",
    );
  }
  const unpriced = (
    reason: UnpricedReason,
    why: "unsupported" | "unresolved" | "inconsistent" = reason === "usage_unknown"
      ? "unresolved"
      : "unsupported",
  ) => record(unknownValue(why, ev), [], unpricedCoverage(reason));
  const total = usage.input.total;
  if (total.state !== "known" && (price.tiers ?? []).length > 0) {
    return unpriced("usage_unknown");
  }
  const rates = ratesFor(price, BigInt(total.state === "known" ? total.value : "0"));
  const factor = modifierFactor(price, options.modifiers ?? {});
  if (!factor) {
    return unpriced("no_price_record");
  }
  const parts: {
    name: string;
    dimension: "input_tokens" | "output_tokens";
    tokens: Value<string>;
    rate: Decimal | undefined;
  }[] = [
    { name: "input", dimension: "input_tokens", tokens: usage.input.uncached, rate: rates.input },
    {
      name: "cache_read",
      dimension: "input_tokens",
      tokens: usage.input.cacheRead,
      rate: rates.cacheRead,
    },
    ...usage.input.writesByTTL.map((w) => ({
      name: `cache_write:${w.ttl}`,
      dimension: "input_tokens" as const,
      tokens: w.tokens,
      rate:
        rates.cacheWrite && Object.hasOwn(rates.cacheWrite, w.ttl)
          ? rates.cacheWrite[w.ttl]
          : undefined,
    })),
    { name: "output", dimension: "output_tokens", tokens: usage.output.total, rate: rates.output },
  ];
  if (
    usage.input.writesByTTL.length === 0 &&
    !(usage.input.cacheWrite.state === "known" && usage.input.cacheWrite.value === "0")
  ) {
    parts.push({
      name: "cache_write:unknown",
      dimension: "input_tokens",
      tokens: usage.input.cacheWrite,
      rate: undefined,
    });
  }
  const components: CostRecord["rateComponents"][number][] = [];
  for (const p of parts) {
    if (p.tokens.state === "known" && p.tokens.value === "0" && p.rate === undefined) {
      continue;
    }
    if (p.rate === undefined) {
      return p.tokens.state === "known" ? unpriced("no_price_record") : unpriced("usage_unknown");
    }
    let value: Value<Money>;
    if (p.tokens.state !== "known") {
      value = unknownValue("unresolved", ev);
    } else {
      const a = amount(dec(p.tokens.value), p.rate, factor, price.denominator);
      value = a.ok
        ? knownValue("estimated", { currency, amount: a.value } as Money, ev)
        : unknownValue("inconsistent", ev);
    }
    components.push({
      name: p.name,
      quantity: { ...p.tokens, dimension: p.dimension },
      rate: p.rate,
      denominator: price.denominator,
      currency,
      rounding: ROUNDING_REF,
      amount: value,
      evidence: ev,
    } as unknown as CostRecord["rateComponents"][number]);
  }
  const sum = components.length
    ? sumMoney(components.map((c) => c.amount) as [Value<Money>, ...Value<Money>[]])
    : ok(unknownValue("unresolved", ev));
  if (!sum.ok) {
    return unpriced("no_price_record", "inconsistent");
  }
  const estimated =
    sum.value.state === "known" && compareDecimal(sum.value.value.amount, ZERO) === "equal"
      ? unknownValue("suspect_zero", ev)
      : sum.value;
  if (estimated.state !== "known") {
    return record(estimated, components, unpricedCoverage("usage_unknown"));
  }
  return record(knownValue("estimated", estimated.value, ev), components, {
    complete: true,
    missing: [],
  });
}

/** What a call's cost is (K4 §3.5 rule 5): reported wins when present, free only when declared, otherwise the estimate or `unpriced` with its reason. */
export function effectiveCost(
  cost: CostRecord,
):
  | { readonly state: "priced"; readonly basis: "reported" | "estimated"; readonly amount: Money }
  | { readonly state: "free" }
  | { readonly state: "unpriced"; readonly reason: UnpricedReason } {
  if (cost.reported.state === "known") {
    return { state: "priced", basis: "reported", amount: cost.reported.value };
  }
  if ("service" in cost && cost.service === "declared_free") {
    return { state: "free" };
  }
  if (cost.estimated.state === "known") {
    return { state: "priced", basis: "estimated", amount: cost.estimated.value };
  }
  const label = cost.coverage.missing
    .find((m) => m.startsWith("unpriced:"))
    ?.slice("unpriced:".length);
  return {
    state: "unpriced",
    reason: label === "price_expired" || label === "no_price_record" ? label : "usage_unknown",
  };
}

/** The divergence of the estimate from the reported cost: the exact difference and (estimated − reported) / reported, rounded as requested. */
export function costDivergence(
  cost: CostRecord,
  rounding: {
    readonly scale: number;
    readonly mode: "half-even" | "half-up" | "down" | "up" | "floor" | "ceiling";
  } = { scale: 6, mode: "half-even" },
): Result<{ readonly difference: Money; readonly relative: Decimal }, Refusal> {
  const r = cost.reported;
  const e = cost.estimated;
  if (r.state !== "known" || e.state !== "known") {
    return err(
      refusal(
        "divergence_unavailable",
        "a divergence needs both a known reported and a known estimated cost",
      ),
    );
  }
  if (r.value.currency !== e.value.currency) {
    return err(refusal("conversion_unsupported", "C0 converts no currency"));
  }
  const difference = subtractDecimal(e.value.amount, r.value.amount);
  if (!difference.ok) {
    return difference;
  }
  const relative = divideDecimal(difference.value, r.value.amount, rounding);
  return relative.ok
    ? ok({
        difference: { currency: r.value.currency, amount: difference.value } as Money,
        relative: relative.value,
      })
    : relative;
}

/** The default input-token estimate: UTF-8 bytes / 4, with the bound that no token is shorter than one byte (an assumption, ADR-148). */
export function heuristicTokens(
  request: Pick<ModelRequest, "system" | "messages" | "tools">,
): CallEstimate["inputTokens"] {
  const bytes = new TextEncoder().encode(
    JSON.stringify({
      system: request.system,
      messages: request.messages,
      tools: request.tools ?? [],
    }),
  ).length;
  const value = Math.ceil(bytes / 4);
  return {
    value: String(value),
    method: "heuristic",
    errorBound: String(bytes - value),
  } as CallEstimate["inputTokens"];
}

/**
 * `estimate(req)` (REQ-KRN-308): input tokens with their method and declared error bound (the
 * caller's counter, or the default heuristic), the output cap, and a cost upper bound: the largest
 * reachable input count at the highest input-side rate of the highest reachable tier, plus the output
 * cap at the output rate, under every modifier the call could run at, rounded up. No valid record is
 * `unpriced`, a declared-free record `free`.
 */
export function estimate(
  request: ModelRequest,
  table: PriceTable,
  options: {
    readonly at: Instant;
    readonly upstream?: string;
    readonly modifiers?: PriceModifiers;
    readonly inputTokens?: CallEstimate["inputTokens"];
  },
): CallEstimate {
  const inputTokens = options.inputTokens ?? heuristicTokens(request);
  const outputCap = String(request.output.maxTokens) as CallEstimate["outputCap"];
  const found = selectPrice(table, request.model, options.at, options.upstream);
  if (found.state === "unpriced") {
    return { inputTokens, outputCap, cost: { state: "unpriced" } };
  }
  const price = found.record;
  if (price.kind === "free") {
    return { inputTokens, outputCap, cost: { state: "free" } };
  }
  const maxInput = BigInt(inputTokens.value) + BigInt(inputTokens.errorBound);
  const rates = ratesFor(price, maxInput);
  const inputSide = [
    rates.input,
    ...(rates.cacheRead ? [rates.cacheRead] : []),
    ...Object.values(rates.cacheWrite ?? {}),
  ].reduce((x, y) => (compareDecimal(x, y) === "less" ? y : x));
  const factor = modifierFactor(price, options.modifiers ?? {}, true);
  if (!factor) {
    return { inputTokens, outputCap, cost: { state: "unpriced" } };
  }
  const a = amount(dec(maxInput.toString()), inputSide, factor, price.denominator, "ceiling");
  const b = amount(dec(outputCap), rates.output, factor, price.denominator, "ceiling");
  if (!a.ok || !b.ok) {
    return { inputTokens, outputCap, cost: { state: "unpriced" } };
  }
  const sum = unwrap(
    sumMoney([
      knownValue("estimated", { currency: price.currency, amount: a.value } as Money, []),
      knownValue("estimated", { currency: price.currency, amount: b.value } as Money, []),
    ]),
    "model",
  );
  return {
    inputTokens,
    outputCap,
    cost: {
      state: "bounded",
      upperBound: (sum as { value: Money }).value,
      priceRecord: found.digest,
    },
  };
}
