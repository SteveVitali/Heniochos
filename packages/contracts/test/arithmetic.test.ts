// T34 AC2 (REQ-OBS-301; REQ-ARCH-212's exact-arithmetic clause, D-T10-1; SD-065; ADR-146): golden
// decimal and money vectors that binary floating point would round are exact at their stated precision;
// a runtime guard refuses arithmetic across different T10 dimensions; rounding happens only on
// request; a currency mismatch or an unsupported conversion is refused; a malformed decimal is
// refused with a typed error. The vectors' oracle is exact hand computation (fixtures/decimal-vectors.json).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ACCOUNTING_REFUSAL_CODES,
  ContractViolation,
  type Decimal,
  type Money,
  type MoneyIn,
  type Quantity,
  type QuantityOf,
  RESOURCE_DIMENSIONS,
  ROUNDING_MODES,
  type Result,
  type RoundingMode,
  addDecimal,
  addMoney,
  addQuantity,
  check,
  checkDecimal,
  checkMoney,
  compareDecimal,
  compareMoney,
  compareQuantity,
  convertMoney,
  divideDecimal,
  formatDecimal,
  multiplyDecimal,
  parseDecimal,
  roundDecimal,
  subtractDecimal,
  subtractMoney,
  subtractQuantity,
} from "../src/index.js";
import { DecimalSchema, MoneySchema } from "../src/sources/accounting.js";
import { QuantitySchema } from "../src/sources/pairs.js";
import { PACKAGE_DIR } from "./support/node.js";
import { recordRef } from "./support/values.js";
/** Validating against the large usage, cost and quantity schemas takes seconds under the parallel suite (chain notes: heavy suites). */
const HEAVY = 60_000;

interface Row {
  readonly a?: string;
  readonly b?: string;
  readonly d?: string;
  readonly is?: string;
  readonly refused?: string;
  readonly scale?: number;
  readonly mode?: RoundingMode;
  readonly float?: string;
}
const VECTORS = JSON.parse(
  readFileSync(`${PACKAGE_DIR}test/fixtures/decimal-vectors.json`, "utf8"),
) as Record<"add" | "subtract" | "multiply" | "divide" | "round", Row[]>;
/** Witnesses only: each says whether binary64 misses the exact result. None is an oracle. */
const FLOAT_MISSES: Record<string, (exact: string) => boolean> = {
  "0.1 + 0.2": (e) => 0.1 + 0.2 !== Number(e),
  "0.3 - 0.1": (e) => 0.3 - 0.1 !== Number(e),
  "1.1 * 3": (e) => 1.1 * 3 !== Number(e),
  "0.07 * 100": (e) => 0.07 * 100 !== Number(e),
  "1.15 * 3": (e) => 1.15 * 3 !== Number(e),
  "9007199254740992 + 1": (e) => BigInt(9007199254740992 + 1) !== BigInt(e),
  "(2.675).toFixed(2)": (e) => (2.675).toFixed(2) !== e,
};
const D = (text: string): Decimal => {
  const r = parseDecimal(text);
  if (!r.ok) {
    throw new Error(`fixture decimal ${text}`);
  }
  return r.value;
};
const text = (r: Result<Decimal, { code: string }>): string =>
  r.ok ? formatDecimal(r.value) : `refused:${r.error.code}`;
const code = (r: Result<unknown, { code: string }>): string | undefined =>
  r.ok ? undefined : r.error.code;
const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const usd = (t: string): MoneyIn<"USD"> => ({ currency: "USD", amount: D(t) });
const thrown = (f: () => unknown): string | undefined => {
  try {
    f();
    return undefined;
  } catch (e) {
    return e instanceof ContractViolation ? e.code : `untyped:${String(e)}`;
  }
};

describe("golden decimal vectors, exact at their precision (AC2; D-T10-1)", () => {
  const OPS = { add: addDecimal, subtract: subtractDecimal, multiply: multiplyDecimal } as const;
  for (const op of ["add", "subtract", "multiply"] as const) {
    for (const row of VECTORS[op]) {
      it(`${op} ${row.a} ${row.b} = ${row.is}`, () => {
        const r = OPS[op](D(row.a as string), D(row.b as string));
        expect(text(r)).toBe(row.is);
        if (r.ok) {
          expect(valid(DecimalSchema, r.value)).toBe(true);
        }
        if (row.float) {
          expect(FLOAT_MISSES[row.float]?.(row.is as string), `${row.float} would round`).toBe(
            true,
          );
        }
      });
    }
  }
  for (const row of VECTORS.divide) {
    it(`divide ${row.a} / ${row.b}${row.mode ? ` at ${row.scale} ${row.mode}` : ""}`, () => {
      const rounding = row.mode ? { scale: row.scale as number, mode: row.mode } : undefined;
      expect(text(divideDecimal(D(row.a as string), D(row.b as string), rounding))).toBe(
        row.is ?? `refused:${row.refused}`,
      );
    });
  }
  for (const row of VECTORS.round) {
    it(`round ${row.d} to ${row.scale} ${row.mode}`, () => {
      expect(
        text(roundDecimal(D(row.d as string), row.scale as number, row.mode as RoundingMode)),
      ).toBe(row.is);
      if (row.float) {
        expect(FLOAT_MISSES[row.float]?.(row.is as string)).toBe(true);
      }
    });
  }
  it("every rounding mode is covered by a vector", () => {
    expect(new Set(VECTORS.round.map((r) => r.mode))).toEqual(new Set(ROUNDING_MODES));
  });
});

describe("source precision is immutable and rounding happens only on request (AC2)", () => {
  it("parsing keeps the written scale, and no operation rescales or rounds on its own", () => {
    expect(D("12.340")).toEqual({ coefficient: "12340", scale: 3 });
    expect(text(addDecimal(D("12.340"), D("0")))).toBe("12.340");
    expect(text(multiplyDecimal(D("2.50"), D("2.0")))).toBe("5.000");
    expect(compareDecimal(D("1.50"), D("1.5"))).toBe("equal");
    expect(compareDecimal(D("-0.01"), D("0"))).toBe("less");
    expect(compareDecimal(D("100"), D("99.999"))).toBe("greater");
  });
  it("an inexact quotient is refused without a rounding request, and a rounded one is rounded once to the named scale", () => {
    expect(code(divideDecimal(D("2"), D("3")))).toBe("decimal_inexact");
    expect(text(divideDecimal(D("2"), D("3"), { scale: 4, mode: "half-even" }))).toBe("0.6667");
  });
  it("a result beyond 128 digits or scale 18 is refused, never clipped or rounded to fit", () => {
    const nines = { coefficient: "9".repeat(128), scale: 0 };
    expect(checkDecimal(nines).ok).toBe(true);
    expect(code(addDecimal(nines, D("1")))).toBe("decimal_out_of_range");
    expect(code(multiplyDecimal(D("0.000000001"), D("0.0000000001")))).toBe("decimal_out_of_range");
    expect(code(roundDecimal(D("1"), 19, "down"))).toBe("decimal_out_of_range");
    expect(code(roundDecimal(D("1"), 2, "bankers" as RoundingMode))).toBe("rounding_mode_unknown");
  });
});

describe("malformed decimals are refused with a typed error (AC2)", () => {
  it("decimal text: no exponent, sign, NaN, infinity, leading zero, bare point, negative zero or separator", () => {
    for (const t of [
      "1e3",
      "1E-2",
      "NaN",
      "Infinity",
      "-Infinity",
      "+1",
      "01",
      "1.",
      ".5",
      "-0",
      "-0.00",
      "1,5",
      " 1",
      "1 ",
      "",
      "0x10",
      "١",
    ]) {
      expect(code(parseDecimal(t)), t).toBe("decimal_malformed");
    }
    expect(code(parseDecimal(`1.${"0".repeat(19)}`))).toBe("decimal_out_of_range");
    expect(code(parseDecimal("1".repeat(129)))).toBe("decimal_out_of_range");
    expect(code(parseDecimal(0.1 as unknown as string))).toBe("decimal_malformed");
  });
  it("decimal records: a number, a float or exponent coefficient, a leading or negative zero, a bad scale or an extra member", () => {
    const bad: [unknown, string][] = [
      [0.1, "decimal_malformed"],
      [{ coefficient: 1, scale: 0 }, "decimal_malformed"],
      [{ coefficient: "1.5", scale: 0 }, "decimal_malformed"],
      [{ coefficient: "1e3", scale: 0 }, "decimal_malformed"],
      [{ coefficient: "007", scale: 0 }, "decimal_malformed"],
      [{ coefficient: "-0", scale: 0 }, "decimal_malformed"],
      [{ coefficient: "1", scale: 0, unit: "usd" }, "decimal_malformed"],
      [{ coefficient: "1", scale: 1.5 }, "decimal_out_of_range"],
      [{ coefficient: "1", scale: 19 }, "decimal_out_of_range"],
      [{ coefficient: "1".repeat(129), scale: 0 }, "decimal_out_of_range"],
    ];
    for (const [x, c] of bad) {
      expect(code(checkDecimal(x)), JSON.stringify(x)).toBe(c);
      expect(valid(DecimalSchema, x)).toBe(false);
      expect(code(addDecimal(x as Decimal, D("1")))).toBe(c);
      expect(thrown(() => compareDecimal(x as Decimal, D("1")))).toBe(`contracts/${c}`);
    }
    expect(thrown(() => formatDecimal({ coefficient: "01", scale: 0 }))).toBe(
      "contracts/decimal_malformed",
    );
  });
  it("every refusal and violation code is in the closed accounting set", () => {
    for (const c of [
      "decimal_malformed",
      "decimal_out_of_range",
      "decimal_inexact",
      "division_by_zero",
      "rounding_mode_unknown",
      "currency_mismatch",
      "conversion_unsupported",
      "dimension_mismatch",
    ]) {
      expect(ACCOUNTING_REFUSAL_CODES).toContain(c);
    }
  });
});

describe("money: one currency, no silent conversion (AC2)", () => {
  it("adds and subtracts exactly within a currency, and the result is a valid Money", () => {
    const sum = addMoney(usd("0.10"), usd("0.20"));
    expect(sum).toEqual({ currency: "USD", amount: { coefficient: "30", scale: 2 } });
    expect(valid(MoneySchema, sum)).toBe(true);
    expect(subtractMoney(usd("1.00"), usd("1.01"))).toEqual({
      currency: "USD",
      amount: { coefficient: "-1", scale: 2 },
    });
    expect(compareMoney(usd("3.00"), usd("3"))).toBe("equal");
  });
  it("a currency mismatch throws a typed ContractViolation at run time, as it fails to type-check", () => {
    const eur = { currency: "EUR", amount: D("1") } as Money;
    expect(thrown(() => addMoney(usd("1"), eur as MoneyIn<"USD">))).toBe(
      "contracts/currency_mismatch",
    );
    expect(thrown(() => subtractMoney(usd("1"), eur as MoneyIn<"USD">))).toBe(
      "contracts/currency_mismatch",
    );
    expect(thrown(() => compareMoney(usd("1"), eur as MoneyIn<"USD">))).toBe(
      "contracts/currency_mismatch",
    );
    expect(
      thrown(() => addMoney(usd("1"), { currency: "usd", amount: D("1") } as MoneyIn<"USD">)),
    ).toBe("contracts/currency_malformed");
    expect(
      thrown(() => addMoney(usd("1"), { currency: "USD", amount: 1 } as unknown as MoneyIn<"USD">)),
    ).toBe("contracts/decimal_malformed");
    // @ts-expect-error: dollars plus euros does not type-check (T10's MoneyBinary)
    expect(() => addMoney(usd("1"), { currency: "EUR", amount: D("1") } as MoneyIn<"EUR">)).toThrow(
      ContractViolation,
    );
  });
  it("C0 converts no currency: the same currency is the identity, any other is refused", () => {
    expect(convertMoney(usd("2.50"), "USD")).toEqual({ ok: true, value: usd("2.50") });
    expect(code(convertMoney(usd("2.50"), "EUR"))).toBe("conversion_unsupported");
    expect(code(convertMoney(usd("2.50"), "euro"))).toBe("currency_malformed");
    expect(code(checkMoney({ currency: "USD", amount: D("1") }, ["EUR"]))).toBe(
      "currency_unsupported",
    );
    expect(code(checkMoney({ currency: "US", amount: D("1") }))).toBe("currency_malformed");
    expect(code(checkMoney({ amount: D("1") }))).toBe("money_malformed");
  });
});

const DIMENSIONS = Object.keys(RESOURCE_DIMENSIONS) as Quantity["dimension"][];
const sample = (dimension: Quantity["dimension"], n = "1"): Quantity =>
  (dimension === "money"
    ? { dimension, state: "known", value: usd(n), basis: "reported", evidence: [recordRef] }
    : {
        dimension,
        state: "known",
        value: n,
        basis: "measured",
        evidence: [recordRef],
      }) as unknown as Quantity;

describe("the runtime guard across T10's dimensions (AC2; D-T10-1)", () => {
  it(
    "refuses add, subtract and compare across every ordered pair of different dimensions, with a typed error",
    () => {
      expect(DIMENSIONS).toHaveLength(24);
      let pairs = 0;
      for (const a of DIMENSIONS) {
        for (const b of DIMENSIONS) {
          if (a === b) {
            continue;
          }
          pairs += 1;
          const [x, y] = [sample(a), sample(b)] as [QuantityOf<typeof a>, QuantityOf<typeof a>];
          for (const op of [
            () => addQuantity(x, y),
            () => subtractQuantity(x, y),
            () => compareQuantity(x, y),
          ]) {
            expect(thrown(op), `${a} with ${b}`).toBe("contracts/dimension_mismatch");
          }
        }
      }
      expect(pairs).toBe(24 * 23);
    },
    HEAVY,
  );
  it(
    "combines exactly within each dimension, and the result is a valid Quantity of that dimension",
    () => {
      for (const d of DIMENSIONS) {
        const [x, y] = [sample(d, "2"), sample(d, "3")] as [
          QuantityOf<typeof d>,
          QuantityOf<typeof d>,
        ];
        const sum = addQuantity(x, y);
        expect(sum.dimension).toBe(d);
        expect(
          sum.state === "known" && (d === "money" ? sum.value : { amount: sum.value }),
        ).toEqual(d === "money" ? usd("5") : { amount: "5" });
        expect(valid(QuantitySchema, sum)).toBe(true);
        expect(compareQuantity(x, y)).toBe("less");
      }
    },
    HEAVY,
  );
  it("refuses a quantity with no T3 dimension, and a count driven below zero", () => {
    const bogus = { ...sample("steps"), dimension: "parsecs" } as unknown as QuantityOf<"steps">;
    expect(thrown(() => addQuantity(bogus, bogus))).toBe("contracts/quantity_malformed");
    expect(
      thrown(() =>
        subtractQuantity(
          sample("steps", "1") as QuantityOf<"steps">,
          sample("steps", "2") as QuantityOf<"steps">,
        ),
      ),
    ).toBe("contracts/count_negative");
    expect(
      subtractQuantity(
        sample("money", "1") as QuantityOf<"money">,
        sample("money", "2") as QuantityOf<"money">,
      ),
    ).toMatchObject({ value: usd("-1") });
    const tokens = sample("input_tokens") as QuantityOf<"input_tokens">;
    const calls = sample("model_calls") as QuantityOf<"model_calls">;
    // @ts-expect-error: tokens plus calls does not type-check (T10's QuantityBinary)
    expect(() => addQuantity(tokens, calls)).toThrow(ContractViolation);
  });
});
