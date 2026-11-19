/**
 * Golden comparison (SD-049; REQ-PLAT-404; L7 §4.2, L7:798).
 *
 * `compareGolden(expected, actual, review)` compares typed facts exactly. A difference passes only
 * when an explicit `ReviewedDifferences` record allows it. That record binds the golden by digest,
 * names its reviewer and gives the explanation of its semantic diff. Each of its rules is one of:
 * - a `change` of one value at one path, from one digest to another;
 * - a `remap` of newly generated ids, one-to-one and consistent through every reference;
 * - a `range` for a monotonic duration in a performance case.
 * There is no accept-all rule. Some differences are protected, and no review can allow them:
 * authority, order (sequence, fence, a reordered list), usage, deadlines, digests, producer identity
 * and error causes. A protected difference fails the comparison even when everything else matches.
 * Differences are reported by path and class, never by value.
 */
import {
  type Digest,
  type Instant,
  type JsonValue,
  canonicalize,
  digest,
  unwrap,
} from "@heniochos/contracts";
import { isDigest, isInstant } from "./evidence.js";

export const PROTECTED_CLASSES = [
  "authority",
  "order",
  "usage",
  "deadline",
  "digest",
  "producer",
  "cause",
] as const;
export type ProtectedClass = (typeof PROTECTED_CLASSES)[number];
/** The member names each protected class covers; a difference anywhere below one is protected. */
const PROTECTED: Readonly<Record<ProtectedClass, RegExp>> = {
  authority: /^(?:authority|authori[sz]ation|grants?|binding|decision|verdict|permit)$/i,
  order: /^(?:seq|sequence|ordinal|order|fence|previous|position)$/i,
  usage: /^(?:usage|cost|tokens|committed|reserved|spent)$/i,
  deadline: /^(?:deadline|expiresAt|expiry|notAfter|timeoutMs)$/i,
  digest: /(?:digest|hash)$/i,
  producer: /^producer$/i,
  cause: /^(?:cause|causes|error)$/i,
};
const DIGEST_VALUE = /^(?:sha256|hmac-sha256):[0-9a-f]{64}$/u;

export type DifferenceRule =
  | {
      readonly kind: "change";
      readonly path: string;
      readonly from: Digest | null;
      readonly to: Digest | null;
    }
  | { readonly kind: "remap"; readonly path: string }
  | { readonly kind: "range"; readonly path: string; readonly min: number; readonly max: number };
/** A reviewed semantic diff of one golden. `path` is a JSON Pointer in which `*` matches any one member. */
export interface ReviewedDifferences {
  readonly record: "testkit.reviewed-differences";
  readonly schemaVersion: 1;
  readonly golden: Digest;
  readonly reviewer: string;
  readonly reviewedAt: Instant;
  readonly explanation: string;
  readonly rules: readonly DifferenceRule[];
}
export interface GoldenDifference {
  readonly path: string;
  readonly status: "reviewed" | "unreviewed" | "protected";
  readonly protected?: ProtectedClass;
  /** The index of the rule that allowed it. */
  readonly rule?: number;
}
export interface GoldenComparison {
  readonly outcome: "passed" | "failed";
  readonly reason?:
    | "golden-difference-protected"
    | "golden-difference-unreviewed"
    | "review-golden-mismatch"
    | "review-incomplete"
    | "review-blanket";
  readonly differences: readonly GoldenDifference[];
}

type Seg = string | number;
type Raw = {
  readonly path: readonly Seg[];
  readonly from?: JsonValue;
  readonly to?: JsonValue;
  readonly order?: true;
};
const ABSENT = Symbol("absent");
const key = (v: unknown): string =>
  v === undefined ? "\u0000" : unwrap(canonicalize(v), "testkit");
const pointer = (path: readonly Seg[]): string =>
  path.map((s) => `/${String(s).replaceAll("~", "~0").replaceAll("/", "~1")}`).join("");
const segments = (p: string): string[] =>
  p === ""
    ? []
    : p
        .slice(1)
        .split("/")
        .map((s) => s.replaceAll("~1", "/").replaceAll("~0", "~"));
const matches = (pattern: string, path: readonly Seg[]): boolean =>
  ((s) => s.length === path.length && s.every((x, i) => x === "*" || x === String(path[i])))(
    segments(pattern),
  );
const isRecord = (v: unknown): v is Readonly<Record<string, JsonValue>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
/** `Array.isArray`, narrowing a JSON value to its array form rather than `any[]`. */
const isList = (v: unknown): v is readonly JsonValue[] => Array.isArray(v);

function diff(a: JsonValue | undefined, b: JsonValue | undefined, path: Seg[], out: Raw[]): void {
  if (key(a) === key(b)) {
    return;
  }
  if (isList(a) && isList(b)) {
    if (a.length === b.length && key(a.map(key).sort()) === key(b.map(key).sort())) {
      return void out.push({ path, order: true });
    }
    for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
      diff(a[i], b[i], [...path, i], out);
    }
  } else if (isRecord(a) && isRecord(b)) {
    for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
      diff(a[k], b[k], [...path, k], out);
    }
  } else {
    out.push({
      path,
      ...(a === undefined ? {} : { from: a }),
      ...(b === undefined ? {} : { to: b }),
    });
  }
}

/** The protected class of a difference: a reorder, a digest-shaped value, or the member nearest the leaf that a class covers. */
function protectedClass(d: Raw): ProtectedClass | undefined {
  if (d.order) {
    return "order";
  }
  if ([d.from, d.to].some((v) => typeof v === "string" && DIGEST_VALUE.test(v))) {
    return "digest";
  }
  for (const s of [...d.path].reverse()) {
    const c =
      typeof s === "string" ? PROTECTED_CLASSES.find((k) => PROTECTED[k].test(s)) : undefined;
    if (c) {
      return c;
    }
  }
  return undefined;
}

function reviewProblem(
  review: ReviewedDifferences,
  expected: JsonValue,
): GoldenComparison["reason"] | undefined {
  if (review.golden !== unwrap(digest(expected), "testkit")) {
    return "review-golden-mismatch";
  }
  const complete =
    review.record === "testkit.reviewed-differences" &&
    review.schemaVersion === 1 &&
    typeof review.reviewer === "string" &&
    review.reviewer.length > 0 &&
    typeof review.explanation === "string" &&
    review.explanation.length > 0 &&
    isInstant(review.reviewedAt) &&
    // Read as `unknown`, so the check does not widen the declared rules to `any[]`.
    Array.isArray(review.rules as unknown);
  if (
    !complete ||
    !review.rules.every(
      (r) =>
        typeof r.path === "string" &&
        (r.path === "" || r.path.startsWith("/")) &&
        (r.kind === "remap" ||
          (r.kind === "range" && r.min <= r.max) ||
          (r.kind === "change" && [r.from, r.to].every((d) => d === null || isDigest(d)))),
    )
  ) {
    return "review-incomplete";
  }
  if (review.rules.some((r) => segments(r.path).every((s) => s === "*"))) {
    return "review-blanket";
  }
  return undefined;
}

/** Every string leaf of `v` with its path. */
function* leaves(v: JsonValue, path: Seg[] = []): Generator<[readonly Seg[], string]> {
  if (typeof v === "string") {
    yield [path, v];
  } else if (isList(v)) {
    for (const [i, x] of v.entries()) {
      yield* leaves(x, [...path, i]);
    }
  } else if (isRecord(v)) {
    for (const [k, x] of Object.entries(v)) {
      yield* leaves(x, [...path, k]);
    }
  }
}
const at = (v: JsonValue, path: readonly Seg[]): JsonValue | typeof ABSENT =>
  path.reduce<JsonValue | typeof ABSENT>(
    (o, s) =>
      isList(o)
        ? (o[s as number] ?? ABSENT)
        : isRecord(o) && Object.hasOwn(o, s)
          ? (o[s] as JsonValue)
          : ABSENT,
    v,
  );

/** Whether a remap rule's differences form one consistent one-to-one id mapping, applied at every reference. */
function remapHolds(raws: readonly Raw[], expected: JsonValue, actual: JsonValue): boolean {
  const there = new Map<unknown, unknown>();
  const back = new Map<unknown, unknown>();
  for (const d of raws) {
    if (
      typeof d.from !== "string" ||
      typeof d.to !== "string" ||
      (there.get(d.from) ?? d.to) !== d.to ||
      (back.get(d.to) ?? d.from) !== d.from
    ) {
      return false;
    }
    there.set(d.from, d.to);
    back.set(d.to, d.from);
  }
  for (const [path, v] of leaves(expected)) {
    if (there.has(v) && at(actual, path) !== there.get(v)) {
      return false;
    }
  }
  return true;
}

/** Compares `actual` with the golden `expected`, allowing only the differences `review` lists and never a protected one. */
export function compareGolden(
  expected: JsonValue,
  actual: JsonValue,
  review?: ReviewedDifferences,
): GoldenComparison {
  const raws: Raw[] = [];
  diff(expected, actual, [], raws);
  const problem = review ? reviewProblem(review, expected) : undefined;
  const rules = review && !problem ? review.rules : [];
  const remapOk = rules.map(
    (r) =>
      r.kind === "remap" &&
      remapHolds(
        raws.filter((d) => !d.order && matches(r.path, d.path)),
        expected,
        actual,
      ),
  );
  const differences = raws.map((d): GoldenDifference => {
    const path = pointer(d.path);
    const cls = protectedClass(d);
    if (cls) {
      return { path, status: "protected", protected: cls };
    }
    const rule = rules.findIndex((r, i) => {
      if (!matches(r.path, d.path)) {
        return false;
      }
      if (r.kind === "remap") {
        return remapOk[i] === true;
      }
      if (r.kind === "range") {
        return typeof d.to === "number" && d.to >= r.min && d.to <= r.max;
      }
      const digestOf = (v: JsonValue | undefined) =>
        v === undefined ? null : unwrap(digest(v), "testkit");
      return digestOf(d.from) === r.from && digestOf(d.to) === r.to;
    });
    return rule >= 0 ? { path, status: "reviewed", rule } : { path, status: "unreviewed" };
  });
  const reason = differences.some((d) => d.status === "protected")
    ? "golden-difference-protected"
    : (problem ??
      (differences.some((d) => d.status === "unreviewed")
        ? "golden-difference-unreviewed"
        : undefined));
  return reason ? { outcome: "failed", reason, differences } : { outcome: "passed", differences };
}
