// T36 AC2 (REQ-OBS-316): every T3 dimension is declared with one of the four kinds, and a seeded property
// test per kind checks its combination and narrowing law.
import { RESOURCE_DIMENSIONS } from "@heniochos/contracts";
import {
  DIMENSION_KINDS,
  DIMENSION_LAWS,
  type DimensionKind,
  type ResourceDimensionName,
  combine,
  dimensionOf,
  isAdditive,
  narrows,
} from "@heniochos/budget";
import { seededRandom } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";

const random = seededRandom(36);
const big = (): bigint =>
  BigInt(Math.floor(random.next() * 2 ** 40)) * 2n ** 30n +
  BigInt(Math.floor(random.next() * 2 ** 30));
const of = (kind: DimensionKind) =>
  (Object.keys(DIMENSION_LAWS) as ResourceDimensionName[]).filter(
    (d) => DIMENSION_LAWS[d] === kind,
  );
const N = 200;

describe("the dimension laws (AC2)", () => {
  it("declares every T3 dimension with exactly one of the four kinds, each kind used", () => {
    expect(Object.keys(DIMENSION_LAWS).sort()).toEqual(Object.keys(RESOURCE_DIMENSIONS).sort());
    for (const k of Object.values(DIMENSION_LAWS)) {
      expect(DIMENSION_KINDS).toContain(k);
    }
    for (const k of DIMENSION_KINDS) {
      expect(of(k).length, k).toBeGreaterThan(0);
    }
    expect([
      DIMENSION_LAWS.depth,
      DIMENSION_LAWS.wall_ms,
      DIMENSION_LAWS.live_sandboxes,
      DIMENSION_LAWS.money,
    ]).toEqual(["path", "deadline", "gauge", "counter"]);
  });

  it("a counter adds, exactly beyond 2^53, associatively and commutatively, and narrows to at most its parent", () => {
    for (const d of of("counter")) {
      for (let i = 0; i < N; i += 1) {
        const [a, b, c] = [big(), big(), big()];
        expect(combine(d, a, b)).toBe(a + b);
        expect(combine(d, combine(d, a, b), c)).toBe(combine(d, a, combine(d, b, c)));
        expect(combine(d, a, b)).toBe(combine(d, b, a));
        expect(narrows(d, a, b)).toBe(b <= a);
      }
    }
  });

  it("a gauge combines samples by their high-water mark, never their sum, and narrows to at most its parent", () => {
    for (const d of of("gauge")) {
      for (let i = 0; i < N; i += 1) {
        const [a, b] = [big(), big()];
        const m = combine(d, a, b);
        expect(m).toBe(a > b ? a : b);
        expect(combine(d, m, m)).toBe(m);
        expect(narrows(d, a, b)).toBe(b <= a);
      }
    }
  });

  it("a path depth narrows strictly (a child's remaining depth is its parent's less one) and siblings share no additive pool", () => {
    for (const d of of("path")) {
      for (let i = 0; i < N; i += 1) {
        const [parent, x, y] = [big() + 1n, big(), big()];
        expect(narrows(d, parent, parent - 1n)).toBe(true);
        expect(narrows(d, parent, parent)).toBe(false);
        expect(combine(d, x, y)).toBe(x > y ? x : y);
      }
    }
  });

  it("a deadline combines to the earlier, the enclosing one, and a child's never passes its parent's", () => {
    for (const d of of("deadline")) {
      for (let i = 0; i < N; i += 1) {
        const [a, b] = [big(), big()];
        expect(combine(d, a, b)).toBe(a < b ? a : b);
        expect(narrows(d, a, b)).toBe(b <= a);
        expect(narrows(d, a, a + 1n)).toBe(false);
      }
    }
  });

  it("only counters are additive account keys; money is metered per currency", () => {
    expect(dimensionOf("money:USD")).toBe("money");
    expect(dimensionOf("dollars")).toBeUndefined();
    expect([
      isAdditive("money:USD"),
      isAdditive("input_tokens"),
      isAdditive("depth"),
      isAdditive("live_sandboxes"),
      isAdditive("wall_ms"),
    ]).toEqual([true, true, false, false, false]);
  });
});
