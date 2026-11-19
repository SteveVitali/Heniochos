// T34 AC1 (REQ-OBS-300; SD-065; ADR-146): each value state is constructed and distinguished by type;
// an absent or suspect usage field is `missing` or `unknown` with its evidence, never 0; a fold over
// values containing an unknown is unknown, never a number (a seeded property test).
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  ContractViolation,
  type Money,
  type QuantityOf,
  type RecordRef,
  type UInt,
  type Value,
  addQuantity,
  check,
  compareQuantity,
  differenceCounts,
  foldValues,
  knownValue,
  missingValue,
  observeCount,
  sumCounts,
  sumMoney,
  unknownValue,
} from "../src/index.js";
import { uint, valueOf } from "../src/sources/accounting.js";
import { H, prng, runRef } from "./support/values.js";

const ref = (seq: number): RecordRef =>
  ({ stream: { kind: "run", ref: runRef }, seq, hash: H("b") }) as RecordRef;
const usd = (coefficient: string): Money => ({
  currency: "USD",
  amount: { coefficient, scale: 2 },
});
const tokens = valueOf(uint());

describe("typed value states (AC1)", () => {
  it("constructs each state, distinguished by type: no unknown or missing state has a value", () => {
    const k = knownValue("measured", "12", [ref(1)]);
    const m = missingValue("not_reported", [ref(2)]);
    const u = unknownValue("suspect_zero", [ref(3)]);
    expectTypeOf(k.value).toEqualTypeOf<string>();
    expectTypeOf(m).not.toHaveProperty("value");
    expectTypeOf(u).not.toHaveProperty("value");
    expectTypeOf(u).not.toMatchTypeOf<number>();
    expect([k.state, m.state, u.state]).toEqual(["known", "missing", "unknown"]);
    for (const basis of ["measured", "reported", "derived", "estimated"] as const) {
      expect(knownValue(basis, "1", []).basis).toBe(basis);
    }
    for (const v of [k, m, u]) {
      expect(check(tokens, JSON.parse(JSON.stringify(v))).ok).toBe(true);
    }
    expect(() => knownValue("guessed" as "measured", "1", [])).toThrow(ContractViolation);
    expect(() => unknownValue("zero" as "suspect_zero", [])).toThrow(ContractViolation);
  });

  it("an absent usage field is missing and a suspect or malformed one unknown, each with its evidence, never 0", () => {
    const ev = [ref(7)];
    expect(observeCount(undefined, ev)).toEqual({
      state: "missing",
      reason: "not_reported",
      evidence: ev,
    });
    expect(observeCount(null, ev, { absent: "not_captured" })).toEqual({
      state: "missing",
      reason: "not_captured",
      evidence: ev,
    });
    expect(observeCount(0, ev, { suspectZero: true })).toEqual({
      state: "unknown",
      reason: "suspect_zero",
      evidence: ev,
    });
    for (const bad of [
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      "01",
      "1e3",
      "-0",
      "",
      true,
      {},
      2 ** 53,
    ]) {
      expect(observeCount(bad, ev)).toEqual({
        state: "unknown",
        reason: "inconsistent",
        evidence: ev,
      });
    }
    expect(observeCount(0, ev)).toEqual({
      state: "known",
      value: "0",
      basis: "reported",
      evidence: ev,
    });
    expect(observeCount("123", ev, { basis: "measured" })).toEqual({
      state: "known",
      value: "123",
      basis: "measured",
      evidence: ev,
    });
    // Absence means zero only where a verified dialect contract says so, and that contract is the evidence.
    const contract = ref(9);
    expect(observeCount(undefined, ev, { absentMeansZero: [contract] })).toEqual({
      state: "known",
      value: "0",
      basis: "derived",
      evidence: [...ev, contract],
    });
  });

  it("summing a known and an unknown value is unknown; a known and a missing value is missing", () => {
    expect(
      sumCounts([knownValue("reported", "5", [ref(1)]), unknownValue("aborted", [ref(2)])]),
    ).toEqual({ state: "unknown", reason: "aborted", evidence: [ref(1), ref(2)] });
    expect(
      sumCounts([knownValue("reported", "5", [ref(1)]), missingValue("scope_gap", [])]),
    ).toEqual({ state: "missing", reason: "scope_gap", evidence: [ref(1)] });
    expect(
      differenceCounts(knownValue("reported", "5", []), knownValue("reported", "7", [])),
    ).toMatchObject({ state: "unknown", reason: "inconsistent" });
    expect(
      differenceCounts(knownValue("reported", "7", []), knownValue("measured", "5", [])),
    ).toEqual({ state: "known", value: "2", basis: "derived", evidence: [] });
  });

  it("a known result keeps a shared basis, becomes estimated with any estimate, and is otherwise derived", () => {
    expect(
      sumCounts([knownValue("measured", "1", []), knownValue("measured", "2", [])]),
    ).toMatchObject({ value: "3", basis: "measured" });
    expect(
      sumCounts([knownValue("measured", "1", []), knownValue("reported", "2", [])]),
    ).toMatchObject({ basis: "derived" });
    expect(
      sumCounts([knownValue("reported", "1", []), knownValue("estimated", "2", [])]),
    ).toMatchObject({ basis: "estimated" });
  });

  it("sums counts beyond 2^53 exactly", () => {
    expect(
      sumCounts([
        knownValue("reported", "9007199254740993", []),
        knownValue("reported", "9007199254740993", []),
      ]),
    ).toMatchObject({ value: "18014398509481986" });
    expect(() =>
      sumCounts([knownValue("reported", "1.5", []), knownValue("reported", "1", [])]),
    ).toThrow(ContractViolation);
    expect(() => foldValues([] as unknown as [Value<UInt>], (a) => a)).toThrow(ContractViolation);
  });
});

describe("the unknown-propagating fold, as a property (AC1)", () => {
  const random = prng(34);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(random() * xs.length)] as T;
  const value = (k: number): Value<UInt> => {
    const r = random();
    if (r < 0.2) {
      return unknownValue(
        pick(["suspect_zero", "inconsistent", "aborted", "unresolved", "unsupported"] as const),
        [ref(k)],
      );
    }
    if (r < 0.4) {
      return missingValue(pick(["not_reported", "not_captured", "scope_gap"] as const), [ref(k)]);
    }
    return knownValue(
      pick(["measured", "reported", "derived", "estimated"] as const),
      String(Math.floor(random() * 1e9)),
      [ref(k)],
    );
  };
  it("over 600 seeded lists: any unknown gives unknown, else any missing gives missing, else the exact sum; never a number otherwise", () => {
    for (let n = 0; n < 600; n += 1) {
      const xs = Array.from({ length: 1 + Math.floor(random() * 6) }, (_, k) => value(k)) as [
        Value<UInt>,
        ...Value<UInt>[],
      ];
      const out = sumCounts(xs);
      const shuffled = [...xs].reverse() as [Value<UInt>, ...Value<UInt>[]];
      const again = sumCounts(shuffled);
      if (xs.some((v) => v.state === "unknown")) {
        expect(out.state).toBe("unknown");
      } else if (xs.some((v) => v.state === "missing")) {
        expect(out.state).toBe("missing");
      } else {
        expect(out).toMatchObject({
          state: "known",
          value: xs.reduce((s, v) => s + BigInt((v as { value: string }).value), 0n).toString(),
        });
      }
      expect("value" in out).toBe(out.state === "known");
      expect({ state: again.state, reason: "reason" in again ? again.reason : undefined }).toEqual({
        state: out.state,
        reason: "reason" in out ? out.reason : undefined,
      });
      expect(out.evidence.length).toBe(xs.length);
    }
  });
});

describe("money and quantity folds propagate unknown, and money stays in one currency (AC1, AC2)", () => {
  it("sums money in one currency, refuses two known currencies, and keeps an unknown amount unknown", () => {
    expect(
      sumMoney([knownValue("reported", usd("10"), []), knownValue("estimated", usd("5"), [])]),
    ).toEqual({
      ok: true,
      value: { state: "known", value: usd("15"), basis: "estimated", evidence: [] },
    });
    expect(
      sumMoney([knownValue("reported", usd("10"), []), unknownValue("unresolved", [])]),
    ).toMatchObject({ ok: true, value: { state: "unknown" } });
    expect(
      sumMoney([
        knownValue("reported", usd("10"), []),
        knownValue("reported", { currency: "EUR", amount: { coefficient: "1", scale: 0 } }, []),
      ]),
    ).toMatchObject({ ok: false, error: { code: "currency_mismatch" } });
  });
  it("adds a known and an unknown quantity to an unknown one; compares to unknown, never an order", () => {
    const k = {
      dimension: "input_tokens",
      state: "known",
      value: "40",
      basis: "reported",
      evidence: [],
    } as QuantityOf<"input_tokens">;
    const u = {
      dimension: "input_tokens",
      state: "unknown",
      reason: "suspect_zero",
      evidence: [ref(1)],
    } as QuantityOf<"input_tokens">;
    expect(addQuantity(k, u)).toEqual({
      dimension: "input_tokens",
      state: "unknown",
      reason: "suspect_zero",
      evidence: [ref(1)],
    });
    expect(compareQuantity(k, u)).toBe("unknown");
  });
});
