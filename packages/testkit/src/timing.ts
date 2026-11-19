/**
 * The time basis and the timing sample record (SD-049; spec §4.4 and §13.5; L7 §4.1, L7:812–813).
 *
 * Fixture time and observed time are different kinds (REQ-PLAT-419):
 * - A `FakeClockObservation` is read from an injected fake clock, such as T18's `steppedClock`. It
 *   orders a fixture and proves nothing about how long anything took.
 * - An `ObservedElapsedWait` is a wait measured on a real monotonic clock, with its wall-clock ends.
 * The two differ in `basis`, so one never type-checks where the other is required, and
 * `checkElapsedClaim` refuses fixture time at run time too. A timeout or a lease expiry is never
 * evidence that a target stopped: `acceptStopEvidence` admits only a confirmed `StopResult`.
 *
 * A timing claim is a `TimingRecord` (REQ-PLAT-418). It keeps the raw iterations of each condition,
 * with warm-ups apart from samples and at least five samples, all on a real monotonic clock and taken
 * the same way. It names the exact host, durability and workload. Its comparisons are between its own
 * conditions, matched raw samples, never with an old figure (§13.5).
 */
import { arch, availableParallelism, cpus, platform, release, totalmem } from "node:os";
import {
  type Clock,
  type Digest,
  type Instant,
  type Issue,
  type JsonObject,
  type Refusal,
  type Result,
  RefusedError,
  err,
  ok,
  refusal,
  systemClock,
} from "@heniochos/contracts";
import type { StopEvidence, StopResult } from "@heniochos/contracts/run";
import { type TimeBasis, instantMs, isDigest, isInstant } from "./evidence.js";

/** Time read from an injected fake clock: fixture order, never an elapsed wait. */
export interface FakeClockObservation {
  readonly basis: "fake";
  readonly startMs: number;
  readonly endMs: number;
}
/** A wait actually observed: real monotonic readings and the wall-clock instants around them. */
export interface ObservedElapsedWait {
  readonly basis: "monotonic-real";
  readonly monotonicStartMs: number;
  readonly monotonicEndMs: number;
  readonly startedAt: Instant;
  readonly endedAt: Instant;
}
/** A claim that at least `claimedMs` elapsed, such as an expiry being passed. Only an observed wait supports it. */
export interface ElapsedClaim {
  readonly claimedMs: number;
  readonly wait: ObservedElapsedWait;
}
/** A clock read for timing, with the basis its readings have. */
export interface TimingClock {
  readonly basis: TimeBasis;
  now(): number;
}

/** The real monotonic clock, `performance.now()`. */
export const monotonicClock: TimingClock = {
  basis: "monotonic-real",
  now: () => performance.now(),
};

/** Runs `wait` and observes it on a real monotonic clock. A fake-basis clock is refused: it observes nothing. */
export async function observeElapsedWait(
  wait: () => Promise<unknown>,
  clocks: { readonly monotonic?: TimingClock; readonly wall?: Clock } = {},
): Promise<ObservedElapsedWait> {
  const monotonic = clocks.monotonic ?? monotonicClock;
  const wall = clocks.wall ?? systemClock;
  if (monotonic.basis !== "monotonic-real") {
    throw new RefusedError(
      "testkit",
      refusal(
        "fake_clock_not_elapsed_wait",
        "only a real monotonic clock observes an elapsed wait",
        ["monotonic"],
      ),
    );
  }
  const [startedAt, monotonicStartMs] = [
    new Date(wall.now()).toISOString() as Instant,
    monotonic.now(),
  ];
  await wait();
  const monotonicEndMs = monotonic.now();
  return {
    basis: "monotonic-real",
    monotonicStartMs,
    monotonicEndMs,
    startedAt,
    endedAt: new Date(wall.now()).toISOString() as Instant,
  };
}

/** Admits a claim only on an observed wait at least as long as the claim; fixture time is refused (REQ-PLAT-419). */
export function checkElapsedClaim(claim: ElapsedClaim): Result<ElapsedClaim, Refusal> {
  const w = claim.wait as ObservedElapsedWait | FakeClockObservation | undefined;
  if (w?.basis !== "monotonic-real") {
    return err(
      refusal("fake_clock_not_elapsed_wait", "fixture time is never evidence of an elapsed wait", [
        "wait",
        "basis",
      ]),
    );
  }
  const span = w.monotonicEndMs - w.monotonicStartMs;
  if (!(
    Number.isFinite(span) &&
    span >= 0 &&
    isInstant(w.startedAt) &&
    isInstant(w.endedAt) &&
    instantMs(w.endedAt) >= instantMs(w.startedAt)
  )) {
    return err(
      refusal(
        "elapsed_wait_invalid",
        "an observed wait has ordered monotonic readings and wall-clock instants",
        ["wait"],
      ),
    );
  }
  if (!(Number.isFinite(claim.claimedMs) && claim.claimedMs >= 0) || span < claim.claimedMs) {
    return err(
      refusal("elapsed_wait_short", "the observed wait is shorter than the claim", ["claimedMs"]),
    );
  }
  return ok(claim);
}

/** A local timeout fired: the caller stopped waiting, and the target may still be running. */
export interface TimeoutRecord {
  readonly kind: "timeout";
  readonly afterMs: number;
}
/** A lease the target does not enforce lapsed: the old holder may still be running. */
export interface LeaseExpiryRecord {
  readonly kind: "lease-expiry";
  readonly lease: string;
}
export type StopClaim = StopResult | TimeoutRecord | LeaseExpiryRecord;
/** The observed stop mechanisms of `StopEvidence`. `target-expiry` is an expiry the target enforced, never a local one. */
const MECHANISMS = {
  "process-tree": true,
  "provider-stop": true,
  "target-expiry": true,
  "target-generation": true,
} satisfies Record<StopEvidence["mechanism"], true>;

/** Admits target stop evidence: a confirmed `StopResult` whose evidence names an observed mechanism and its proof. */
export function acceptStopEvidence(claim: StopClaim): Result<StopEvidence, Refusal> {
  switch (claim.kind) {
    case "timeout":
      return err(
        refusal(
          "timeout_not_stop_evidence",
          "a timeout ends the wait, not the target's execution",
          ["kind"],
        ),
      );
    case "lease-expiry":
      return err(
        refusal(
          "lease_expiry_not_stop_evidence",
          "a lapsed lease the target does not enforce stops nothing",
          ["kind"],
        ),
      );
    case "held":
      return err(refusal("stop_held", "a held stop is not a confirmed stop", ["kind"]));
    case "unsupported":
      return err(
        refusal("stop_unsupported", "the target cannot be stopped through this fence", ["kind"]),
      );
    case "confirmed": {
      const e = claim.evidence;
      if (!(
        Object.hasOwn(MECHANISMS, e?.mechanism) &&
        Array.isArray(e.proof) &&
        e.proof.length > 0 &&
        isInstant(e.observedAt)
      )) {
        return err(
          refusal(
            "stop_evidence_invalid",
            "a confirmed stop names its observed mechanism, its proof and when it was observed",
            ["evidence"],
          ),
        );
      }
      return ok(e);
    }
    default:
      return err(refusal("stop_claim_unknown", "stop evidence is a StopResult", ["kind"]));
  }
}

/** How a condition's samples were taken: alone on the host, or inside the parallel test suite (noisy). */
export const TIMING_COLLECTIONS = ["isolated", "parallel-suite"] as const;
export type TimingCollection = (typeof TIMING_COLLECTIONS)[number];
/** The fewest samples a condition keeps (REQ-PLAT-418). */
export const TIMING_MIN_SAMPLES = 5;

/** One raw iteration: numbered from 1 over the warm-ups and then the samples. */
export interface TimingIteration {
  readonly iteration: number;
  readonly phase: "warmup" | "sample";
  readonly ms: number;
}
export interface TimingCondition {
  readonly name: string;
  readonly collection: TimingCollection;
  readonly warmups: readonly TimingIteration[];
  readonly samples: readonly TimingIteration[];
}
export interface TimingHost {
  readonly os: string;
  readonly osVersion: string;
  readonly arch: string;
  readonly cpu: string;
  readonly cores: number;
  readonly memoryBytes: number;
  readonly node: string;
}
export interface TimingQualification {
  readonly host: TimingHost;
  /** The store and sync mode the measured path ran with; `none` for work that writes nothing durable. */
  readonly durability: { readonly store: string; readonly mode: string };
  readonly workload: { readonly name: string; readonly parameters: JsonObject };
}
export interface TimingRecord {
  readonly record: "testkit.timing-record";
  readonly schemaVersion: 1;
  readonly claim: string;
  readonly subjectDigest: Digest;
  readonly basis: TimeBasis;
  readonly qualification: TimingQualification;
  readonly conditions: readonly TimingCondition[];
}
/** One condition's raw samples and the basis of the clock that took them. */
export interface SampledCondition {
  readonly basis: TimeBasis;
  readonly condition: TimingCondition;
}

/** The host this process runs on. */
export function timingHost(): TimingHost {
  return {
    os: platform(),
    osVersion: release(),
    arch: arch(),
    cpu: cpus()[0]?.model ?? "unknown",
    cores: availableParallelism(),
    memoryBytes: totalmem(),
    node: process.versions.node,
  };
}

/** Times `run`: `warmups` iterations kept apart, then `samples` iterations, each kept raw. */
export async function sampleTiming(
  name: string,
  run: () => unknown,
  options: {
    readonly warmups: number;
    readonly samples: number;
    readonly collection: TimingCollection;
    readonly clock?: TimingClock;
  },
): Promise<SampledCondition> {
  const clock = options.clock ?? monotonicClock;
  const warmups: TimingIteration[] = [];
  const samples: TimingIteration[] = [];
  for (let i = 1; i <= options.warmups + options.samples; i += 1) {
    const start = clock.now();
    await run();
    (i <= options.warmups ? warmups : samples).push({
      iteration: i,
      phase: i <= options.warmups ? "warmup" : "sample",
      ms: clock.now() - start,
    });
  }
  return {
    basis: clock.basis,
    condition: { name, collection: options.collection, warmups, samples },
  };
}

/** Builds the record over conditions sampled on one basis; mixed bases are refused, so fake time never joins real samples. */
export function timingRecord(
  head: Pick<TimingRecord, "claim" | "subjectDigest" | "qualification">,
  sampled: readonly SampledCondition[],
): TimingRecord {
  const bases = new Set(sampled.map((s) => s.basis));
  if (bases.size === 0) {
    throw new RefusedError(
      "testkit",
      refusal("timing_conditions_missing", "a timing record has at least one condition", [
        "conditions",
      ]),
    );
  }
  if (bases.size !== 1) {
    throw new RefusedError(
      "testkit",
      refusal("timing_basis_mixed", "one record's conditions are sampled on one clock basis", [
        "conditions",
      ]),
    );
  }
  return {
    record: "testkit.timing-record",
    schemaVersion: 1,
    ...head,
    basis: [...bases][0] as TimeBasis,
    conditions: sampled.map((s) => s.condition),
  };
}

type Obj = Readonly<Record<string, unknown>>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const RECORD_KEYS = [
  "record",
  "schemaVersion",
  "claim",
  "subjectDigest",
  "basis",
  "qualification",
  "conditions",
];
const CONDITION_KEYS = ["name", "collection", "warmups", "samples"];

/** Checks one condition's raw iterations: warm-ups first and apart, then at least five samples, numbered without a gap. */
function checkCondition(
  c: Obj,
  path: (string | number)[],
  add: (code: string, path: (string | number)[], message: string) => void,
): void {
  for (const k of Object.keys(c)) {
    if (!CONDITION_KEYS.includes(k)) {
      add("unknown_field", [...path, k], "a condition keeps raw iterations, not a summary");
    }
  }
  if (!TIMING_COLLECTIONS.includes(c.collection as TimingCollection)) {
    add(
      "timing_collection_missing",
      [...path, "collection"],
      "a condition says how its samples were taken",
    );
  }
  const raw = (v: unknown): v is Obj[] =>
    Array.isArray(v) &&
    v.every(
      (i) =>
        isObj(i) &&
        Number.isSafeInteger(i.iteration) &&
        typeof i.ms === "number" &&
        Number.isFinite(i.ms) &&
        i.ms >= 0,
    );
  if (!raw(c.samples)) {
    return add("timing_raw_missing", [...path, "samples"], "a condition keeps each raw iteration");
  }
  if (!raw(c.warmups)) {
    return add(
      "timing_warmups_missing",
      [...path, "warmups"],
      "a condition keeps its warm-ups apart from its samples",
    );
  }
  const [warmups, samples] = [c.warmups, c.samples] as [Obj[], Obj[]];
  if (samples.length < TIMING_MIN_SAMPLES) {
    add(
      "timing_samples_insufficient",
      [...path, "samples"],
      `a condition keeps at least ${TIMING_MIN_SAMPLES} samples`,
    );
  }
  const ordered = [...warmups, ...samples].every(
    (i, n) => i.iteration === n + 1 && i.phase === (n < warmups.length ? "warmup" : "sample"),
  );
  if (!ordered) {
    add(
      "timing_warmups_mixed",
      path,
      "warm-ups come first and stay out of the samples, numbered without a gap",
    );
  }
}

/**
 * Checks a timing claim (REQ-PLAT-418): a real monotonic basis, the exact host, durability and
 * workload, and for every condition its raw iterations, warm-ups apart, at least five samples, and
 * one way of taking them across the record. Each issue names its rule and path, never a value.
 */
export function checkTimingClaim(record: unknown): Result<TimingRecord, readonly Issue[]> {
  const issues: Issue[] = [];
  const add = (code: string, path: (string | number)[], message: string): void =>
    void issues.push({ code, path, message });
  if (!isObj(record)) {
    return err([{ code: "binding_invalid", path: [], message: "a timing claim is a record" }]);
  }
  for (const k of Object.keys(record)) {
    if (!RECORD_KEYS.includes(k)) {
      add(
        "unknown_field",
        [k],
        "a timing record carries only its declared fields; an old figure has no place in it",
      );
    }
  }
  if (record.record !== "testkit.timing-record" || record.schemaVersion !== 1) {
    add(
      "timing_record_unknown",
      ["record"],
      "the record is testkit.timing-record, schema version 1",
    );
  }
  if (!text(record.claim) || !isDigest(record.subjectDigest)) {
    add("binding_missing", ["claim"], "a timing record names its claim and binds its subject");
  }
  if (record.basis !== "monotonic-real") {
    add(
      "timing_basis_not_real",
      ["basis"],
      "timing is measured on a real monotonic clock, never on fixture time",
    );
  }
  const q = isObj(record.qualification) ? record.qualification : {};
  const h = isObj(q.host) ? q.host : {};
  if (!(
    ["os", "osVersion", "arch", "cpu", "node"].every((k) => text(h[k])) &&
    count(h.cores) &&
    count(h.memoryBytes)
  )) {
    add("timing_host_missing", ["qualification", "host"], "a timing record names its exact host");
  }
  const d = q.durability;
  if (!(isObj(d) && text(d.store) && text(d.mode))) {
    add(
      "timing_durability_missing",
      ["qualification", "durability"],
      "a timing record names the durability it ran with",
    );
  }
  const w = q.workload;
  if (!(isObj(w) && text(w.name) && isObj(w.parameters))) {
    add(
      "timing_workload_missing",
      ["qualification", "workload"],
      "a timing record names its workload and parameters",
    );
  }
  const conditions = Array.isArray(record.conditions) ? (record.conditions as unknown[]) : [];
  if (conditions.length === 0) {
    add("timing_conditions_missing", ["conditions"], "a timing record has at least one condition");
  }
  const names = new Set<unknown>();
  conditions.forEach((c, i) => {
    if (!isObj(c) || !text(c.name)) {
      return add("binding_invalid", ["conditions", i], "a condition is named");
    }
    if (names.has(c.name)) {
      add("timing_condition_duplicate", ["conditions", i, "name"], "condition names are unique");
    }
    names.add(c.name);
    checkCondition(c, ["conditions", i], add);
  });
  if (new Set(conditions.map((c) => (isObj(c) ? c.collection : undefined))).size > 1) {
    add(
      "timing_collection_mismatch",
      ["conditions"],
      "matched samples are taken the same way in every condition",
    );
  }
  return issues.length ? err(issues) : ok(record as unknown as TimingRecord);
}
