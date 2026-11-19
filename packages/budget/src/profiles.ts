/**
 * Execution envelope profiles and their resolver (SD-076; ADR-166; REQ-DX-142; K1 §5.11, U1 §5.1, U2
 * §3.2). A profile is a complete `ExecutionEnvelopePolicy` under a versioned name; resolving applies
 * per-field overrides to it, so a loop without the kernel resolves the same execution envelope the
 * kernel does. `resolveExecutionEnvelope` has the shape of `compose`'s injected
 * `ExecutionEnvelopeResolver`, and `compose` never imports it (spec §2.4 invariant 2). Recording the
 * effective execution envelope is the kernel's (T64). Pure.
 */
import { type Decimal, RefusedError, refusal } from "@heniochos/contracts";
import {
  BUDGET_DIMENSIONS,
  type ExecutionEnvelopeOverrides,
  type ExecutionEnvelopePolicy,
} from "@heniochos/contracts/run";

const PART = "budget";
const MINUTE = 60_000;
const usd = (coefficient: string, scale: number): Decimal => ({ coefficient, scale });

/**
 * `default@1`, uncalibrated (K1 §5.11, K1:848–862, as U2 §3.2 adopts it for the reference agent, U2:160–165; E2 calibrates).
 * The dimensions K1 permits unbounded at C0 are `not-enforced` explicitly, never absent.
 */
export const DEFAULT_EXECUTION_ENVELOPE: ExecutionEnvelopePolicy = Object.freeze({
  profile: "default@1",
  budget: Object.freeze({
    steps: 100,
    model_calls: 150,
    input_tokens: "not-enforced",
    output_tokens: "not-enforced",
    total_tokens: 3_000_000,
    cost_usd: usd("200", 2),
    turn_wall_ms: 30 * MINUTE,
    run_wall_ms: "not-enforced",
    sandbox_ms: 20 * MINUTE,
    tool_calls: 300,
    spawns: 0,
    recursion_depth: 0,
    ledger_events: "not-enforced",
  }),
  onExhausted: "end",
  guards: Object.freeze({
    maxConsecutiveMalformed: 3,
    maxConsecutiveToolErrors: 5,
    maxIdenticalToolErrors: 3,
    noProgressMs: 10 * MINUTE,
    maxParallelCalls: 4,
  }),
  timeouts: Object.freeze({
    modelFirstChunkMs: MINUTE,
    modelCallMs: 10 * MINUTE,
    toolCallMs: 2 * MINUTE,
    stepMs: 15 * MINUTE,
    approvalDeadlineMs: 15 * MINUTE,
  }),
  retry: Object.freeze({
    retryable: Object.freeze(["rate_limited", "overloaded", "transport", "timeout"] as const),
    maxAttempts: 3,
    backoff: Object.freeze({
      initialMs: 1000,
      factor: 2,
      capMs: MINUTE,
      jitter: true,
      honorRetryAfter: true,
    }),
  }),
  validation: Object.freeze({ maxRepairAttempts: 1 }),
  steering: Object.freeze({ maxQueued: 16, followUpWhenIdle: true }),
  streamRecovery: "retry_step",
}) as ExecutionEnvelopePolicy;

/** The published profiles, by name. */
export const EXECUTION_ENVELOPE_PROFILES: Readonly<Record<string, ExecutionEnvelopePolicy>> =
  Object.freeze({ "default@1": DEFAULT_EXECUTION_ENVELOPE });

const MEMBERS = ["guards", "timeouts", "retry", "validation", "steering"] as const;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isDecimal = (v: unknown): boolean =>
  isRecord(v) &&
  typeof v.coefficient === "string" &&
  /^(?:0|[1-9][0-9]{0,127})$/u.test(v.coefficient) &&
  Number.isInteger(v.scale) &&
  (v.scale as number) >= 0 &&
  (v.scale as number) <= 18;
const isBound = (dimension: string, v: unknown): boolean =>
  v === "not-enforced" ||
  (dimension === "cost_usd" ? isDecimal(v) : Number.isSafeInteger(v) && (v as number) >= 0);
const refuse = (code: string, reason: string, path: readonly (string | number)[]): never => {
  throw new RefusedError(PART, refusal(code, reason, [...path]));
};

/**
 * The profile `profile` with `set` applied (U1 §5.1 rule 1): each budget dimension and each member of
 * `guards`, `timeouts`, `retry`, `validation` and `steering` that `set` names replaces the profile's,
 * and `onExhausted` and `streamRecovery` replace it whole. Every budget dimension stays a value or
 * `not-enforced`. An unknown profile, an unknown member or a malformed bound throws a typed
 * `RefusedError` (`profile_unknown`, `override_invalid`), which a compiling `compose` reports as
 * `envelope_unresolved`.
 */
export function resolveExecutionEnvelope(
  profile: string,
  set?: ExecutionEnvelopeOverrides,
): ExecutionEnvelopePolicy {
  const base = Object.hasOwn(EXECUTION_ENVELOPE_PROFILES, profile)
    ? EXECUTION_ENVELOPE_PROFILES[profile]
    : undefined;
  if (!base) {
    return refuse("profile_unknown", "the execution envelope profile is not a published profile", [
      "profile",
    ]);
  }
  if (set === undefined) {
    return structuredClone(base);
  }
  if (!isRecord(set)) {
    return refuse("override_invalid", "the overrides are an object", ["set"]);
  }
  const known = new Set<string>(["budget", "onExhausted", "streamRecovery", ...MEMBERS]);
  for (const k of Object.keys(set)) {
    if (!known.has(k)) {
      refuse("override_invalid", "an override names a member of the execution envelope", [
        "set",
        k,
      ]);
    }
  }
  const budget = { ...base.budget } as Record<string, unknown>;
  for (const [d, v] of Object.entries((set.budget ?? {}) as Record<string, unknown>)) {
    if (!(BUDGET_DIMENSIONS as readonly string[]).includes(d) || !isBound(d, v)) {
      refuse(
        "override_invalid",
        "a budget override is a known dimension's number, exact decimal or not-enforced",
        ["set", "budget", d],
      );
    }
    budget[d] = v;
  }
  const merged: Record<string, unknown> = { ...structuredClone(base), budget };
  for (const m of MEMBERS) {
    const over = set[m];
    if (over === undefined) {
      continue;
    }
    if (!isRecord(over)) {
      refuse("override_invalid", "a member override is an object", ["set", m]);
    }
    const current = merged[m] as Record<string, unknown>;
    for (const k of Object.keys(over)) {
      if (!Object.hasOwn(current, k) && !(m === "validation" && k === "finalOutput")) {
        refuse("override_invalid", "an override names a field of its member", ["set", m, k]);
      }
    }
    merged[m] = { ...current, ...structuredClone(over) };
  }
  if (set.onExhausted !== undefined) {
    merged.onExhausted = set.onExhausted;
  }
  if (set.streamRecovery !== undefined) {
    merged.streamRecovery = set.streamRecovery;
  }
  return merged as unknown as ExecutionEnvelopePolicy;
}
