// AC5 (REQ-DX-158; SD-025; ADR-025): `canonicalize` is RFC 8785 over I-JSON, independent of key
// order and stable (golden vectors, computed outside Node; seeded properties); `digest` and
// `keyedDigest` are pure; integers past 2^53 − 1 and non-finite numbers are refused at their
// path, never rounded. Property evidence: REQ-DX-158 is a NONE (property) row, not live-verified.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type JsonValue, MIN_KEY_BYTES, canonicalize, digest, keyedDigest } from "../src/index.js";
import { DIST, fixture, runNode } from "./support/node.js";

interface Vector {
  readonly name: string;
  readonly input: JsonValue;
  readonly canonical: string;
  readonly digest: string;
  readonly keyedDigest: string;
}
const VECTORS = JSON.parse(readFileSync(fixture("canonical-vectors.json"), "utf8")) as {
  readonly keyHex: string;
  readonly vectors: readonly Vector[];
};
const KEY = Uint8Array.from(Buffer.from(VECTORS.keyHex, "hex"));

/** A seeded PRNG (mulberry32), so every property run is reproducible. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CODE_POINTS = [
  0x0, 0x1f, 0x22, 0x5c, 0x2f, 0x41, 0x7f, 0x80, 0xe9, 0x20ac, 0xfb33, 0x1f600, 0x10ffff,
];
function arbitrary(rand: () => number, depth = 0): JsonValue {
  const pick = Math.floor(rand() * (depth > 3 ? 4 : 6));
  const str = () =>
    String.fromCodePoint(
      ...Array.from(
        { length: Math.floor(rand() * 6) },
        () => CODE_POINTS[Math.floor(rand() * CODE_POINTS.length)] as number,
      ),
    );
  switch (pick) {
    case 0:
      return rand() < 0.5 ? null : rand() < 0.5;
    case 1:
      return rand() < 0.5
        ? Math.floor((rand() - 0.5) * 2 * Number.MAX_SAFE_INTEGER) || 1
        : (rand() - 0.5) * 10 ** Math.floor(rand() * 30 - 15);
    case 2:
    case 3:
      return str();
    case 4:
      return Array.from({ length: Math.floor(rand() * 4) }, () => arbitrary(rand, depth + 1));
    default:
      return Object.fromEntries(
        Array.from({ length: Math.floor(rand() * 5) }, () => [str(), arbitrary(rand, depth + 1)]),
      );
  }
}

/** The same value with every object's members inserted in a shuffled order. */
function shuffled(v: JsonValue, rand: () => number): JsonValue {
  if (Array.isArray(v)) {
    return v.map((x: JsonValue) => shuffled(x, rand));
  }
  if (v === null || typeof v !== "object") {
    return v;
  }
  const entries = Object.entries(v).map(([k, x]) => [k, shuffled(x, rand)] as const);
  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [entries[i], entries[j]] = [
      entries[j] as (typeof entries)[number],
      entries[i] as (typeof entries)[number],
    ];
  }
  return Object.fromEntries(entries);
}

/** `v` with `bad` placed at a seeded path, and that path. */
function plant(
  v: JsonValue,
  bad: number,
  rand: () => number,
): { value: unknown; path: (string | number)[] } {
  const path: (string | number)[] = [];
  const at = (x: unknown): unknown => {
    if (rand() < 0.4) {
      return bad;
    }
    if (rand() < 0.5) {
      const key = `k${Math.floor(rand() * 3)}`;
      path.push(key);
      return {
        ...(x !== null && typeof x === "object" && !Array.isArray(x) ? x : {}),
        [key]: at(null),
      };
    }
    path.push(0);
    return [at(null)];
  };
  return { value: at(v), path };
}

describe("canonicalize, digest and keyedDigest (REQ-DX-158)", () => {
  it("reproduce the golden vectors (RFC 8785 samples; digests computed outside Node)", () => {
    expect(VECTORS.vectors.length).toBeGreaterThan(0);
    for (const v of VECTORS.vectors) {
      expect(canonicalize(v.input), v.name).toEqual({ ok: true, value: v.canonical });
      expect(digest(v.input), v.name).toEqual({ ok: true, value: v.digest });
      expect(keyedDigest(KEY, v.input), v.name).toEqual({ ok: true, value: v.keyedDigest });
    }
  });

  it("are independent of member order, stable on re-parse and lossless for I-JSON (seeded property, 500 values)", () => {
    const rand = prng(0x5eed);
    for (let n = 0; n < 500; n++) {
      const v = arbitrary(rand);
      const c = canonicalize(v);
      if (!c.ok) {
        throw new Error(`refused an I-JSON value: ${c.error.code}`);
      }
      expect(canonicalize(shuffled(v, rand))).toEqual(c);
      expect(canonicalize(JSON.parse(c.value))).toEqual(c);
      expect(JSON.parse(c.value)).toEqual(v);
      expect(digest(shuffled(v, rand))).toEqual(digest(v));
    }
  });

  it("refuse integers past 2^53 − 1 and non-finite numbers at their path, never rounding (seeded property)", () => {
    const rand = prng(0xbad);
    const unsafe = [2 ** 53, -(2 ** 53), 2 ** 53 + 2, 1e16, 1e21, 1e300, -1e300, Number.MAX_VALUE];
    const nonFinite = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (let n = 0; n < 200; n++) {
      const bad = [...unsafe, ...nonFinite][n % (unsafe.length + nonFinite.length)] as number;
      const { value, path } = plant(arbitrary(rand), bad, rand);
      const code = Number.isFinite(bad) ? "unsafe_integer" : "non_finite_number";
      for (const r of [canonicalize(value), digest(value), keyedDigest(KEY, value)]) {
        expect(r).toEqual({
          ok: false,
          error: expect.objectContaining({ kind: "refused", code, path }) as unknown,
        });
      }
    }
    // The boundary itself is kept exactly.
    expect(canonicalize([Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER])).toEqual({
      ok: true,
      value: "[9007199254740991,-9007199254740991]",
    });
  });

  it("refuse every other non-I-JSON value, and a value too deep to walk, as values", () => {
    for (const [v, code] of [
      [{ a: 1n }, "bigint"],
      [{ a: undefined }, "implicit_absence"],
      [[() => 1], "non_json_value"],
      [new Date(0), "date"],
      ["\ud800", "ill_formed_string"],
    ] as const) {
      expect(canonicalize(v)).toEqual({
        ok: false,
        error: expect.objectContaining({ code }) as unknown,
      });
    }
    let deep: unknown = [];
    for (let i = 0; i < 100_000; i++) {
      deep = [deep];
    }
    expect(canonicalize(deep)).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "too_deep" }) as unknown,
    });
  });

  it("keyedDigest takes a key of at least 32 bytes and depends on it; digest is sha256 over the canonical text", () => {
    expect(keyedDigest(new Uint8Array(MIN_KEY_BYTES - 1), 1)).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "key_too_short" }) as unknown,
    });
    expect(keyedDigest("k".repeat(40) as unknown as Uint8Array, 1).ok).toBe(false);
    const other = Uint8Array.from(KEY, (b) => b ^ 0xff);
    expect(keyedDigest(other, { a: 1 })).not.toEqual(keyedDigest(KEY, { a: 1 }));
    expect(digest({ a: 1 })).toEqual({
      ok: true,
      value: expect.stringMatching(/^sha256:[0-9a-f]{64}$/) as unknown,
    });
  });

  it("are pure: the input is not mutated, and no file, environment, clock, randomness or stdio is touched", () => {
    const input = Object.freeze({ b: Object.freeze([1, "x"]), a: null });
    const before = JSON.stringify(input);
    expect(digest(input)).toEqual(digest(input));
    expect(JSON.stringify(input)).toBe(before);
    const r = runNode(
      `const C = await import(${JSON.stringify(DIST)}); const k = new Uint8Array(32).fill(7);
       const out = [C.canonicalize({ b: [1], a: "é" }), C.digest({ b: [1], a: "é" }), C.keyedDigest(k, { b: [1], a: "é" }), C.digest({ a: 2 ** 53 })].map((x) => x.ok);
       console.log(JSON.stringify({ out, ...globalThis.__ambient.restore() }));`,
      { preload: fixture("deny-ambient.mjs") },
    );
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      out: [true, true, true, false],
      touched: [],
      added: [],
      listeners: [],
    });
  });
});
