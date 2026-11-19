/**
 * The attempt cap and the durable attempt count (REQ-POS-803; SD-197; ADR-128; R3 §3.4 `Attempt`,
 * §6.2 step 6). An effect's attempt count is the number of its committed dispatch markers, read from
 * the ledger, never held in memory: a marker is durable before its attempt's external action, so an
 * attempt killed before it records an outcome still counts. Settling an effect on the cap is T40's.
 */
import {
  type CallOptions,
  type JsonSchema,
  type RunRef,
  requireSeams,
  validateConfig,
} from "@heniochos/contracts";
import type { LedgerReader, RecoveryPlan } from "@heniochos/contracts/run";

/** The dispatch marker's kind: one per attempt, durable before that attempt's external action (REQ-RUN-301). */
export const DISPATCHED_KIND = "effects.effect.dispatched";

/**
 * The durable attempt count of effect `effect` in `run`: the distinct attempts among its committed
 * `effects.effect.dispatched` markers. A marker without a valid attempt number counts on its own, so
 * a malformed record can only bring the cap closer.
 */
export async function attemptCount(
  reader: LedgerReader,
  run: RunRef,
  effect: number,
  options: CallOptions = {},
): Promise<number> {
  const seen = new Set<number | string>();
  for await (const e of reader.events(run, { ...options, kinds: [DISPATCHED_KIND] })) {
    if (e.kind !== DISPATCHED_KIND || e.scope.effect !== effect) {
      continue;
    }
    const attempt = (e.payload as { readonly attempt?: unknown } | null)?.attempt;
    seen.add(
      typeof attempt === "number" && Number.isSafeInteger(attempt) && attempt >= 1
        ? attempt
        : `seq:${e.seq}`,
    );
  }
  return seen.size;
}

/** The next attempt an effect may make, or the cap that refuses it. */
export type AttemptVerdict =
  | { readonly kind: "attempt"; readonly attempt: number }
  | { readonly kind: "capped"; readonly attempts: number; readonly maxAttempts: number };

/** The cap rule over a durable count: attempt `count + 1` while fewer than `maxAttempts` attempts have been made, else `capped`. */
export function nextAttempt(
  count: number,
  plan: Pick<RecoveryPlan, "maxAttempts">,
): AttemptVerdict {
  return count < plan.maxAttempts
    ? Object.freeze({ kind: "attempt", attempt: count + 1 })
    : Object.freeze({ kind: "capped", attempts: count, maxAttempts: plan.maxAttempts });
}

/** The cap rule over the effect's durable count, read through the injected `LedgerReader`. */
export async function admitAttempt(
  reader: LedgerReader,
  run: RunRef,
  effect: number,
  plan: Pick<RecoveryPlan, "maxAttempts">,
  options: CallOptions = {},
): Promise<AttemptVerdict> {
  return nextAttempt(await attemptCount(reader, run, effect, options), plan);
}

export interface AttemptCapConfig {
  /** The run's attempt cap (R3's default is 3). */
  readonly maxAttempts: number;
}
export interface AttemptCapDeps {
  /** The run's ledger reads; the count is never held in memory. */
  readonly reader: LedgerReader;
}
/** The attempt cap of one run, over its injected `LedgerReader`. */
export interface AttemptCap {
  readonly maxAttempts: number;
  count(run: RunRef, effect: number, options?: CallOptions): Promise<number>;
  admit(run: RunRef, effect: number, options?: CallOptions): Promise<AttemptVerdict>;
}
const CAP_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["maxAttempts"],
  properties: { maxAttempts: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER } },
} as const satisfies JsonSchema;

/** The cap bound to a run's reader: refused `seam_missing` without one, and `config_invalid` without a cap of at least 1 (REQ-DX-131). */
export function createAttemptCap(config: AttemptCapConfig, deps: AttemptCapDeps): AttemptCap {
  requireSeams("effects", deps, ["reader"]);
  const { maxAttempts } = validateConfig<AttemptCapConfig>("effects", CAP_SCHEMA, config);
  const cap: AttemptCap = {
    maxAttempts,
    count: (run, effect, options) => attemptCount(deps.reader, run, effect, options),
    admit: (run, effect, options) =>
      admitAttempt(deps.reader, run, effect, { maxAttempts }, options),
  };
  return Object.freeze(cap);
}
