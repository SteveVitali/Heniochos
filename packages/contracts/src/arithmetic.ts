/**
 * Exact decimal and money arithmetic (SD-065; ADR-146; REQ-OBS-301 and REQ-ARCH-212's exact-arithmetic
 * clause; T3 §3.2, "Exact arithmetic"), over T10's `Decimal` and `Money` (SD-033; ADR-053). Pure and
 * I/O-free. Every operation is exact over `bigint` coefficients and keeps its operands' source
 * precision: a sum or difference takes the larger scale, a product the sum of the scales, and nothing
 * is rounded unless the caller names the scale and the mode. A result outside T10's bound (more than
 * 128 coefficient digits, or a scale outside 0–18) is refused, never clipped. Money is summed, compared
 * and subtracted within one currency only, and C0 converts no currency.
 */
import type { MoneyBinary, MoneyIn } from "./accounting.js";
import { ContractViolation, type Refusal, refusal } from "./errors.js";
import type { Decimal, Money } from "./generated/types.js";
import { type Result, err, ok } from "./result.js";

/** The closed refusal codes of the accounting functions; a thrown `ContractViolation` carries one as `contracts/<code>`. */
export const ACCOUNTING_REFUSAL_CODES = [
  "decimal_malformed",
  "decimal_out_of_range",
  "decimal_inexact",
  "division_by_zero",
  "rounding_mode_unknown",
  "money_malformed",
  "currency_malformed",
  "currency_unsupported",
  "currency_mismatch",
  "conversion_unsupported",
  "count_malformed",
  "count_negative",
  "quantity_malformed",
  "dimension_mismatch",
  "value_malformed",
  "purpose_missing",
  "purpose_unknown",
  "usage_not_chargeable",
  "zero_spend_unproven",
  "metadata_out_of_bound",
] as const;

/** The explicit rounding modes: toward or away from zero, toward ±infinity, and the two ties-at-half rules. */
export const ROUNDING_MODES = ["down", "up", "floor", "ceiling", "half-up", "half-even"] as const;
export type RoundingMode = (typeof ROUNDING_MODES)[number];

const MAX_SCALE = 18;
const MAX_DIGITS = 128;
const COEFFICIENT = /^(?:0|-?[1-9][0-9]{0,127})$/u;
const LONG_COEFFICIENT = /^-?[1-9][0-9]{128,}$/u;
const TEXT = /^(-?)(0|[1-9][0-9]*)(?:\.([0-9]+))?$/u;
const CURRENCY = /^[A-Z]{3}$/u;

/** A decimal's exact value: coefficient × 10^-scale. */
interface Exact {
  readonly c: bigint;
  readonly s: number;
}
const pow10 = (n: number): bigint => 10n ** BigInt(n);
const isRefusal = (x: Exact | Refusal): x is Refusal => "kind" in x;
const plainObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

/** The exact value of a well-formed decimal, or why it is not one. */
function read(x: unknown): Exact | Refusal {
  if (
    !plainObject(x) ||
    Object.keys(x).length !== 2 ||
    typeof x.coefficient !== "string" ||
    typeof x.scale !== "number"
  ) {
    return refusal(
      "decimal_malformed",
      "a decimal is exactly a coefficient string and an integer scale, never a number",
    );
  }
  if (!Number.isInteger(x.scale) || x.scale < 0 || x.scale > MAX_SCALE) {
    return refusal("decimal_out_of_range", "a decimal's scale is an integer from 0 to 18");
  }
  if (COEFFICIENT.test(x.coefficient)) {
    return { c: BigInt(x.coefficient), s: x.scale };
  }
  return LONG_COEFFICIENT.test(x.coefficient)
    ? refusal("decimal_out_of_range", "a decimal's coefficient has at most 128 digits")
    : refusal(
        "decimal_malformed",
        "a coefficient is base-10 digits with an optional '-', no leading zero and no negative zero",
      );
}

/** A result within the bound, or its refusal: an exact value is never clipped or rounded to fit. */
function make(c: bigint, s: number): Result<Decimal, Refusal> {
  if ((c < 0n ? -c : c).toString().length > MAX_DIGITS || s > MAX_SCALE) {
    return err(
      refusal(
        "decimal_out_of_range",
        "the exact result needs more than 128 digits or a scale above 18, so it is refused rather than rounded",
      ),
    );
  }
  return ok({ coefficient: c.toString(), scale: s });
}

const violation = (r: Refusal): ContractViolation =>
  new ContractViolation(`contracts/${r.code}`, "accounting-operands-well-formed", r.reason);
/** The exact value of an operand whose well-formedness is the caller's precondition. */
function exact(d: Decimal): Exact {
  const x = read(d);
  if (isRefusal(x)) {
    throw violation(x);
  }
  return x;
}
const value = (r: Result<Decimal, Refusal>): Decimal => {
  if (!r.ok) {
    throw violation(r.error);
  }
  return r.value;
};

/** Two operands at their common (larger) scale. */
function aligned(x: Exact, y: Exact): readonly [bigint, bigint, number] {
  const s = Math.max(x.s, y.s);
  return [x.c * pow10(s - x.s), y.c * pow10(s - y.s), s];
}

function binary(
  a: Decimal,
  b: Decimal,
  f: (x: Exact, y: Exact) => Result<Decimal, Refusal>,
): Result<Decimal, Refusal> {
  const x = read(a);
  const y = read(b);
  return isRefusal(x) ? err(x) : isRefusal(y) ? err(y) : f(x, y);
}

/** num/den to an integer under `mode`; exact when den divides num. */
function roundRational(num: bigint, den: bigint, mode: RoundingMode): bigint {
  const [n, d] = den < 0n ? [-num, -den] : [num, den];
  const q = n / d;
  const r = n % d;
  if (r === 0n) {
    return q;
  }
  const away = n < 0n ? q - 1n : q + 1n;
  if (mode === "down") {
    return q;
  }
  if (mode === "up") {
    return away;
  }
  if (mode === "ceiling") {
    return n > 0n ? away : q;
  }
  if (mode === "floor") {
    return n < 0n ? away : q;
  }
  const twice = 2n * (r < 0n ? -r : r);
  if (twice !== d) {
    return twice > d ? away : q;
  }
  return mode === "half-up" || q % 2n !== 0n ? away : q;
}

function roundingRefusal(scale: unknown, mode: unknown): Refusal | undefined {
  if (typeof scale !== "number" || !Number.isInteger(scale) || scale < 0 || scale > MAX_SCALE) {
    return refusal("decimal_out_of_range", "a rounding scale is an integer from 0 to 18");
  }
  return (ROUNDING_MODES as readonly unknown[]).includes(mode)
    ? undefined
    : refusal("rounding_mode_unknown", "a rounding mode is one of ROUNDING_MODES");
}

/**
 * Reads decimal text exactly, keeping its precision: `"12.340"` is coefficient 12340 at scale 3. Refuses
 * an exponent, a `+` sign, NaN, infinity, a leading zero, a bare or trailing point and a negative zero.
 */
export function parseDecimal(text: string): Result<Decimal, Refusal> {
  const m = typeof text === "string" ? TEXT.exec(text) : null;
  const [, sign = "", int = "", frac = ""] = m ?? [];
  if (!m) {
    return err(
      refusal(
        "decimal_malformed",
        "decimal text is an optional '-', integer digits without a leading zero and optional fraction digits",
      ),
    );
  }
  if (int.length > MAX_DIGITS || frac.length > MAX_SCALE) {
    return err(
      refusal("decimal_out_of_range", "decimal text has at most 128 digits and 18 fraction digits"),
    );
  }
  const c = BigInt(`${int}${frac}`);
  if (sign && c === 0n) {
    return err(refusal("decimal_malformed", "a negative zero is not a decimal"));
  }
  return make(sign ? -c : c, frac.length);
}

/** The decimal's exact text at its own scale (coefficient 5 at scale 2 is `"0.05"`); a malformed decimal throws `ContractViolation`. */
export function formatDecimal(d: Decimal): string {
  const x = exact(d);
  const digits = (x.c < 0n ? -x.c : x.c).toString().padStart(x.s + 1, "0");
  const point = digits.length - x.s;
  return `${x.c < 0n ? "-" : ""}${digits.slice(0, point)}${x.s ? `.${digits.slice(point)}` : ""}`;
}

/** A value checked as T10's `Decimal`; a number, an exponent spelling or an out-of-bound value is refused. */
export function checkDecimal(x: unknown): Result<Decimal, Refusal> {
  const r = read(x);
  return isRefusal(r) ? err(r) : ok(x as Decimal);
}

export const addDecimal = (a: Decimal, b: Decimal): Result<Decimal, Refusal> =>
  binary(a, b, (x, y) => {
    const [p, q, s] = aligned(x, y);
    return make(p + q, s);
  });

export const subtractDecimal = (a: Decimal, b: Decimal): Result<Decimal, Refusal> =>
  binary(a, b, (x, y) => {
    const [p, q, s] = aligned(x, y);
    return make(p - q, s);
  });

/** The exact product, at the sum of the scales; a product needing a scale above 18 is refused, never rounded. */
export const multiplyDecimal = (a: Decimal, b: Decimal): Result<Decimal, Refusal> =>
  binary(a, b, (x, y) => make(x.c * y.c, x.s + y.s));

/**
 * The quotient. Without `rounding` it is exact at the smallest scale, from the dividend's scale less the
 * divisor's, that holds it, or `decimal_inexact` (1/3 has none); with `rounding` it is rounded once to
 * that scale under that mode.
 */
export function divideDecimal(
  a: Decimal,
  b: Decimal,
  rounding?: { readonly scale: number; readonly mode: RoundingMode },
): Result<Decimal, Refusal> {
  return binary(a, b, (x, y) => {
    if (y.c === 0n) {
      return err(refusal("division_by_zero", "a decimal is never divided by zero"));
    }
    if (rounding !== undefined) {
      const bad = roundingRefusal(rounding.scale, rounding.mode);
      if (bad) {
        return err(bad);
      }
      const e = rounding.scale - x.s + y.s;
      return make(
        roundRational(x.c * pow10(Math.max(0, e)), y.c * pow10(Math.max(0, -e)), rounding.mode),
        rounding.scale,
      );
    }
    for (let s = Math.max(x.s - y.s, 0); s <= MAX_SCALE; s += 1) {
      const n = x.c * pow10(s - x.s + y.s);
      if (n % y.c === 0n) {
        return make(n / y.c, s);
      }
    }
    return err(
      refusal(
        "decimal_inexact",
        "the quotient has no exact decimal within a scale of 18; name a scale and a rounding mode",
      ),
    );
  });
}

/** Rounds once, only when asked: to `scale` under `mode`. A larger scale pads exactly. */
export function roundDecimal(
  d: Decimal,
  scale: number,
  mode: RoundingMode,
): Result<Decimal, Refusal> {
  const x = read(d);
  if (isRefusal(x)) {
    return err(x);
  }
  const bad = roundingRefusal(scale, mode);
  if (bad) {
    return err(bad);
  }
  return scale >= x.s
    ? make(x.c * pow10(scale - x.s), scale)
    : make(roundRational(x.c, pow10(x.s - scale), mode), scale);
}

/** The exact order of two decimals across scales (`1.50` equals `1.5`). A malformed operand throws `ContractViolation`. */
export function compareDecimal(a: Decimal, b: Decimal): "less" | "equal" | "greater" {
  const [p, q] = aligned(exact(a), exact(b));
  return p < q ? "less" : p > q ? "greater" : "equal";
}

/** A value checked as T10's `Money`: an ISO 4217 alphabetic code and a well-formed decimal; `accepted` limits the codes an account admits. */
export function checkMoney(x: unknown, accepted?: readonly string[]): Result<Money, Refusal> {
  if (!plainObject(x) || Object.keys(x).length !== 2 || !("amount" in x) || !("currency" in x)) {
    return err(refusal("money_malformed", "money is exactly a currency and an amount"));
  }
  if (typeof x.currency !== "string" || !CURRENCY.test(x.currency)) {
    return err(
      refusal(
        "currency_malformed",
        "a currency is an ISO 4217 alphabetic code of three capital letters",
      ),
    );
  }
  if (accepted !== undefined && !accepted.includes(x.currency)) {
    return err(refusal("currency_unsupported", "the account does not admit this currency"));
  }
  const amount = checkDecimal(x.amount);
  return amount.ok ? ok(x as Money) : amount;
}

/** Both operands' exact amounts, after the runtime half of the operand rule: one currency. */
function inOneCurrency(a: Money, b: Money): readonly [Decimal, Decimal] {
  for (const m of [a, b]) {
    const r = checkMoney(m);
    if (!r.ok) {
      throw violation(r.error);
    }
  }
  if (a.currency !== b.currency) {
    throw new ContractViolation(
      "contracts/currency_mismatch",
      "money-in-one-currency",
      "money is summed, subtracted and compared within one currency only, and never converted silently",
    );
  }
  return [a.amount, b.amount];
}

/** `MoneyBinary`: the exact sum in the first operand's currency; another currency throws `ContractViolation` (`contracts/currency_mismatch`). */
export const addMoney: MoneyBinary = (a, b) => ({
  currency: a.currency,
  amount: value(addDecimal(...inOneCurrency(a, b))),
});

/** `MoneyBinary`: the exact signed difference in the first operand's currency. */
export const subtractMoney: MoneyBinary = (a, b) => ({
  currency: a.currency,
  amount: value(subtractDecimal(...inOneCurrency(a, b))),
});

/** The exact order of two amounts of one currency. */
export function compareMoney<C extends string>(
  a: MoneyIn<C>,
  b: MoneyIn<NoInfer<C>>,
): "less" | "equal" | "greater" {
  return compareDecimal(...inOneCurrency(a, b));
}

/**
 * C0 converts no currency: the same currency is returned as it is, and any other is refused with
 * `conversion_unsupported`. A later conversion is a dated, sourced valuation with its rate identity and
 * rounding rule, never a rewrite of the amount (T3 §3.2).
 */
export function convertMoney(m: Money, to: string): Result<Money, Refusal> {
  const checked = checkMoney(m);
  if (!checked.ok) {
    return checked;
  }
  if (typeof to !== "string" || !CURRENCY.test(to)) {
    return err(
      refusal(
        "currency_malformed",
        "a currency is an ISO 4217 alphabetic code of three capital letters",
      ),
    );
  }
  return to === m.currency
    ? ok(m)
    : err(
        refusal(
          "conversion_unsupported",
          "C0 has no currency conversion; amounts in different currencies stay separate",
        ),
      );
}
