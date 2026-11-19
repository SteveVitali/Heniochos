/**
 * The typed value states and the unknown-propagating fold (SD-065; ADR-146; REQ-OBS-300; T3 §3.2),
 * over T10's `Value<T>` and `Quantity` (SD-033; ADR-053), with the runtime half of T10's operand rule:
 * quantities combine only within one dimension and money only within one currency. Pure and I/O-free.
 * An absent count is `missing` and a suspect or malformed one `unknown`, each with its evidence;
 * neither is ever `0`, and any fold that meets one is not a number.
 */
import {
  type QuantityBinary,
  type QuantityComparison,
  type QuantityOf,
  RESOURCE_DIMENSIONS,
  type Value,
} from "./accounting.js";
import { addMoney, checkMoney, compareMoney, subtractMoney } from "./arithmetic.js";
import { canonicalize } from "./canonical.js";
import { ContractViolation, type Refusal, refusal } from "./errors.js";
import type { Money, Quantity, RecordRef, UInt } from "./generated/types.js";
import { type Result, err, ok } from "./result.js";

type Basis = Extract<Value<unknown>, { readonly state: "known" }>["basis"];
type MissingReason = Extract<Value<unknown>, { readonly state: "missing" }>["reason"];
type UnknownReason = Extract<Value<unknown>, { readonly state: "unknown" }>["reason"];
const BASES: readonly Basis[] = ["measured", "reported", "derived", "estimated"];
/** Reasons in the order a fold prefers them, so its result does not depend on operand order. */
const MISSING: readonly MissingReason[] = ["not_reported", "not_captured", "scope_gap"];
const UNKNOWN: readonly UnknownReason[] = [
  "suspect_zero",
  "inconsistent",
  "aborted",
  "unresolved",
  "unsupported",
];
const UINT = /^(?:0|[1-9][0-9]{0,127})$/u;
const DIMENSIONS = new Set<string>(Object.keys(RESOURCE_DIMENSIONS));

const malformed = (what: string): ContractViolation =>
  new ContractViolation(
    "contracts/value_malformed",
    "value-states-closed",
    `${what} is outside its closed vocabulary`,
  );
const evidenceOf = (evidence: readonly RecordRef[]): readonly RecordRef[] => {
  // A guard on untyped input; `as unknown` keeps the declared type rather than `any[]`.
  if (!Array.isArray(evidence as unknown)) {
    throw malformed("an evidence list");
  }
  return evidence;
};

/** A known value with its basis and the records it rests on. */
export function knownValue<T>(
  basis: "measured" | "reported" | "derived" | "estimated",
  value: T,
  evidence: readonly RecordRef[],
): Extract<Value<T>, { readonly state: "known" }> {
  if (!BASES.includes(basis)) {
    throw malformed("a basis");
  }
  return { state: "known", value, basis, evidence: evidenceOf(evidence) };
}

/** A value never reported or captured: not a number, and never written as `0`. */
export function missingValue(
  reason: "not_reported" | "not_captured" | "scope_gap",
  evidence: readonly RecordRef[],
): Extract<Value<never>, { readonly state: "missing" }> {
  if (!MISSING.includes(reason)) {
    throw malformed("a missing reason");
  }
  return { state: "missing", reason, evidence: evidenceOf(evidence) };
}

/** A value reported but not trustworthy: not a number, and never written as `0`. */
export function unknownValue(
  reason: "suspect_zero" | "inconsistent" | "aborted" | "unresolved" | "unsupported",
  evidence: readonly RecordRef[],
): Extract<Value<never>, { readonly state: "unknown" }> {
  if (!UNKNOWN.includes(reason)) {
    throw malformed("an unknown reason");
  }
  return { state: "unknown", reason, evidence: evidenceOf(evidence) };
}

/**
 * One raw usage count as a typed value. Absent (`undefined` or `null`) is `missing` with `absent`'s
 * reason, unless the dialect's verified contract says absence means zero (`absentMeansZero` names
 * it). A count that is not a canonical non-negative integer is `unknown/inconsistent`; a zero that
 * another field contradicts (`suspectZero`) is `unknown/suspect_zero`.
 */
export function observeCount(
  raw: unknown,
  evidence: readonly RecordRef[],
  options: {
    readonly basis?: "measured" | "reported";
    readonly absent?: "not_reported" | "not_captured" | "scope_gap";
    readonly suspectZero?: boolean;
    readonly absentMeansZero?: readonly RecordRef[];
  } = {},
): Value<UInt> {
  if (raw === undefined || raw === null) {
    return options.absentMeansZero?.length
      ? knownValue("derived", "0", [...evidence, ...options.absentMeansZero])
      : missingValue(options.absent ?? "not_reported", evidence);
  }
  const text =
    typeof raw === "number" && Number.isSafeInteger(raw) && raw >= 0
      ? String(raw)
      : typeof raw === "string" && UINT.test(raw)
        ? raw
        : undefined;
  if (text === undefined) {
    return unknownValue("inconsistent", evidence);
  }
  if (text === "0" && options.suspectZero === true) {
    return unknownValue("suspect_zero", evidence);
  }
  return knownValue(options.basis ?? "reported", text, evidence);
}

/** Each evidence record once, in first-seen order (module-internal: not on the export map). */
export function mergeEvidence(lists: readonly (readonly RecordRef[])[]): readonly RecordRef[] {
  const seen = new Set<string>();
  const out: RecordRef[] = [];
  for (const [i, ref] of lists.flat().entries()) {
    const c = canonicalize(ref);
    // A reference that is not JSON data has no canonical form; it is kept, as itself.
    const key = c.ok ? c.value : `\u0000${i}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(ref);
  }
  return out;
}

const firstOf = <R extends string>(order: readonly R[], reasons: readonly R[]): R =>
  order.find((r) => reasons.includes(r)) as R;

/**
 * The unknown-propagating fold: `unknown` if any value is unknown, else `missing` if any is missing,
 * else the known values combined. The state and reason do not depend on the order of `values`; the
 * evidence lists every input's records once. A known result keeps a basis the inputs share, is
 * `estimated` if any input is, and is otherwise `derived`.
 */
export function foldValues<T>(
  values: readonly [Value<T>, ...Value<T>[]],
  combine: (a: T, b: T) => T,
): Value<T> {
  // A guard on untyped input; `as unknown` keeps the declared type rather than `any[]`.
  if (!Array.isArray(values as unknown) || values.length === 0) {
    throw new ContractViolation(
      "contracts/value_malformed",
      "fold-non-empty",
      "a fold takes at least one value",
    );
  }
  for (const v of values) {
    if (!["known", "missing", "unknown"].includes(v?.state) || !Array.isArray(v.evidence)) {
      throw malformed("a value state or its evidence");
    }
  }
  if (values.length === 1) {
    return values[0];
  }
  const evidence = mergeEvidence(values.map((v) => v.evidence));
  const unknowns = values.flatMap((v) => (v.state === "unknown" ? [v.reason] : []));
  if (unknowns.length) {
    return { state: "unknown", reason: firstOf(UNKNOWN, unknowns), evidence };
  }
  const missing = values.flatMap((v) => (v.state === "missing" ? [v.reason] : []));
  if (missing.length) {
    return { state: "missing", reason: firstOf(MISSING, missing), evidence };
  }
  const known = values as readonly Extract<Value<T>, { readonly state: "known" }>[];
  const bases = new Set(known.map((v) => v.basis));
  const basis =
    bases.size === 1
      ? (known[0] as (typeof known)[number]).basis
      : bases.has("estimated")
        ? "estimated"
        : "derived";
  return { state: "known", value: known.map((v) => v.value).reduce(combine), basis, evidence };
}

const count = (u: unknown): bigint => {
  if (typeof u !== "string" || !UINT.test(u)) {
    throw new ContractViolation(
      "contracts/count_malformed",
      "counts-are-uint",
      "a count is a canonical non-negative integer string of at most 128 digits",
    );
  }
  return BigInt(u);
};
const uint = (n: bigint): UInt => {
  if (n < 0n) {
    throw new ContractViolation(
      "contracts/count_negative",
      "counts-are-uint",
      "a count never goes below zero",
    );
  }
  if (n.toString().length > 128) {
    throw new ContractViolation(
      "contracts/decimal_out_of_range",
      "counts-are-uint",
      "a count has at most 128 digits",
    );
  }
  return n.toString();
};
const addCounts = (a: UInt, b: UInt): UInt => uint(count(a) + count(b));

/** The exact sum of counts, unknown-propagating. */
export const sumCounts = (values: readonly [Value<UInt>, ...Value<UInt>[]]): Value<UInt> =>
  foldValues(values, addCounts);

/** `a − b` over counts, unknown-propagating; a negative difference is `unknown/inconsistent`, never clipped to zero. */
export function differenceCounts(a: Value<UInt>, b: Value<UInt>): Value<UInt> {
  const r = foldValues<UInt>([a, b], (x, y) => (count(x) - count(y)).toString());
  return r.state === "known" && r.value.startsWith("-")
    ? unknownValue("inconsistent", r.evidence)
    : r;
}

/** The exact sum of money values of one currency, unknown-propagating; known amounts in two currencies are refused, never summed. */
export function sumMoney(
  values: readonly [Value<Money>, ...Value<Money>[]],
): Result<Value<Money>, Refusal> {
  const currencies = new Set<string>();
  for (const v of values) {
    if (v.state !== "known") {
      continue;
    }
    const m = checkMoney(v.value);
    if (!m.ok) {
      return m;
    }
    currencies.add(m.value.currency);
  }
  if (currencies.size > 1) {
    return err(
      refusal(
        "currency_mismatch",
        "money in different currencies stays separate; it is never summed or converted",
      ),
    );
  }
  return ok(foldValues(values, addMoney as (a: Money, b: Money) => Money));
}

/** The quantity's value state without its dimension, after the runtime dimension guard. */
function operands(a: Quantity, b: Quantity): readonly [Value<UInt | Money>, Value<UInt | Money>] {
  for (const q of [a, b]) {
    if (typeof q !== "object" || q === null || !DIMENSIONS.has(q.dimension)) {
      throw new ContractViolation(
        "contracts/quantity_malformed",
        "quantity-has-a-dimension",
        "a quantity names one of the T3 dimensions",
      );
    }
  }
  if (a.dimension !== b.dimension) {
    throw new ContractViolation(
      "contracts/dimension_mismatch",
      "quantity-in-one-dimension",
      "quantities combine and compare only within one T3 dimension",
    );
  }
  const strip = ({ dimension: _, ...v }: Quantity): Value<UInt | Money> => v as Value<UInt | Money>;
  return [strip(a), strip(b)];
}

function combineQuantities<D extends Quantity["dimension"]>(
  a: QuantityOf<D>,
  b: QuantityOf<NoInfer<D>>,
  money: (x: Money, y: Money) => Money,
  counts: (x: UInt, y: UInt) => UInt,
): QuantityOf<D> {
  const [x, y] = operands(a, b);
  const combine =
    a.dimension === "money"
      ? (p: UInt | Money, q: UInt | Money) => money(p as Money, q as Money)
      : (p: UInt | Money, q: UInt | Money) => counts(p as UInt, q as UInt);
  return { ...foldValues([x, y], combine), dimension: a.dimension } as unknown as QuantityOf<D>;
}

/** `QuantityBinary`: the exact sum within one dimension, unknown-propagating; another dimension throws `ContractViolation` (`contracts/dimension_mismatch`). */
export const addQuantity: QuantityBinary = (a, b) =>
  combineQuantities(a, b, addMoney as (x: Money, y: Money) => Money, addCounts);

/** `QuantityBinary`: the exact difference within one dimension; a count below zero throws (`contracts/count_negative`), money stays signed. */
export const subtractQuantity: QuantityBinary = (a, b) =>
  combineQuantities(a, b, subtractMoney as (x: Money, y: Money) => Money, (x, y) =>
    uint(count(x) - count(y)),
  );

/** `QuantityComparison`: the exact order within one dimension, or `unknown` when either side is missing or unknown. */
export const compareQuantity: QuantityComparison = (a, b) => {
  const [x, y] = operands(a, b);
  if (x.state !== "known" || y.state !== "known") {
    return "unknown";
  }
  if (a.dimension === "money") {
    return compareMoney(x.value as Money, y.value as Money);
  }
  const [p, q] = [count(x.value), count(y.value)];
  return p < q ? "less" : p > q ? "greater" : "equal";
};
