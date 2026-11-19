/**
 * Timing intervals (SD-065; ADR-146; REQ-OBS-328; T3 §3.5, `TimingRecord`). Pure and I/O-free: the
 * functions read readings already taken and never a clock. Each interval kind is its own value, a
 * missing interval stays `missing` (never `0`), and intervals are summed only when they share one
 * monotonic clock domain and do not overlap; otherwise the total is `unknown/unsupported`, because an
 * exclusive partition needs a precedence rule that C0 does not state.
 */
import type { Value } from "./accounting.js";
import type { RecordRef, UInt } from "./generated/types.js";
import { foldValues, knownValue, missingValue, unknownValue } from "./values.js";

/**
 * REQ-OBS-328's intervals: queue admission to dispatch, dispatch to the first protocol chunk, dispatch
 * to the first text (a different instant), dispatch to the terminal response, approval opened to
 * decided, and an executor's active-resource interval.
 */
export const TIMING_INTERVALS = [
  "queue",
  "first_chunk",
  "first_text",
  "terminal",
  "approval",
  "active_resource",
] as const;
export type TimingIntervalKind = (typeof TIMING_INTERVALS)[number];

/** One observed interval: two readings, in milliseconds, of one monotonic clock domain. */
export interface TimingInterval {
  readonly kind: TimingIntervalKind;
  /** The monotonic clock both readings come from (one process's clock); two domains are never subtracted or summed. */
  readonly clock: string;
  readonly fromMs: UInt;
  readonly toMs: UInt;
  readonly evidence: readonly RecordRef[];
}

const UINT = /^(?:0|[1-9][0-9]{0,127})$/u;
const wellFormed = (i: TimingInterval): boolean =>
  typeof i === "object" &&
  i !== null &&
  (TIMING_INTERVALS as readonly string[]).includes(i.kind) &&
  typeof i.clock === "string" &&
  i.clock.length > 0 &&
  UINT.test(i.fromMs) &&
  UINT.test(i.toMs);

/** The interval's length, `measured`; an absent interval is `missing/not_captured`, a malformed or reversed one `unknown/inconsistent`. */
export function intervalDuration(interval: TimingInterval | undefined): Value<UInt> {
  if (interval === undefined) {
    return missingValue("not_captured", []);
  }
  if (!wellFormed(interval)) {
    return unknownValue("inconsistent", Array.isArray(interval?.evidence) ? interval.evidence : []);
  }
  const d = BigInt(interval.toMs) - BigInt(interval.fromMs);
  return d < 0n
    ? unknownValue("inconsistent", interval.evidence)
    : knownValue("measured", d.toString(), interval.evidence);
}

/** One call's or one step's intervals by kind: each kind is its own value; an absent kind is `missing`, a repeated one `unknown/inconsistent`. */
export function timingOf(
  intervals: readonly TimingInterval[],
): Readonly<Record<TimingIntervalKind, Value<UInt>>> {
  const out = {} as Record<TimingIntervalKind, Value<UInt>>;
  for (const kind of TIMING_INTERVALS) {
    const of = intervals.filter((i) => i?.kind === kind);
    // A guard on untyped input; `as unknown` keeps the declared type rather than `any[]`.
    out[kind] =
      of.length > 1
        ? unknownValue(
            "inconsistent",
            of.flatMap((i) => (Array.isArray(i.evidence as unknown) ? i.evidence : [])),
          )
        : intervalDuration(of[0]);
  }
  return out;
}

/**
 * The total of intervals that partition a span: their durations summed when every interval is present,
 * on one clock domain and disjoint from the others. An absent member keeps the total `missing`;
 * overlapping intervals, or two clock domains, make it `unknown/unsupported` rather than a sum.
 */
export function elapsedTotal(
  intervals: readonly [TimingInterval | undefined, ...(TimingInterval | undefined)[]],
): Value<UInt> {
  const present = intervals.filter((i): i is TimingInterval => i !== undefined);
  // A guard on untyped input; `as unknown` keeps the declared type rather than `any[]`.
  const evidence = present.flatMap((i) => (Array.isArray(i.evidence as unknown) ? i.evidence : []));
  if (present.some((i) => !wellFormed(i) || BigInt(i.toMs) < BigInt(i.fromMs))) {
    return unknownValue("inconsistent", evidence);
  }
  if (new Set(present.map((i) => i.clock)).size > 1) {
    return unknownValue("unsupported", evidence);
  }
  const sorted = [...present].sort((a, b) =>
    BigInt(a.fromMs) < BigInt(b.fromMs) ? -1 : BigInt(a.fromMs) > BigInt(b.fromMs) ? 1 : 0,
  );
  for (let k = 1; k < sorted.length; k += 1) {
    if (
      BigInt((sorted[k] as TimingInterval).fromMs) < BigInt((sorted[k - 1] as TimingInterval).toMs)
    ) {
      return unknownValue("unsupported", evidence);
    }
  }
  const [first, ...rest] = intervals.map(intervalDuration);
  return foldValues([first as Value<UInt>, ...rest], (a, b) => (BigInt(a) + BigInt(b)).toString());
}
