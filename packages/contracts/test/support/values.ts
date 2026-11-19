// Shared fixture values for the T5 suites: a seeded PRNG and well-formed identity values.

/** A seeded PRNG (mulberry32), so every property run is reproducible. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const H = (c: string) => `sha256:${c.repeat(64)}` as const;
export const scope = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
export const runRef = { scope, run: "run-1" };
export const recordRef = { stream: { kind: "run", ref: runRef }, seq: 3, hash: H("b") };
export const immutableRef = { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") };
/** A resolved execution-envelope fixture in the shape of K1 §5.11's `default@1`; its values are illustrative and uncalibrated. */
export const envelope = {
  profile: "default@1",
  budget: {
    steps: 60,
    model_calls: 80,
    input_tokens: 400000,
    output_tokens: 40000,
    total_tokens: 440000,
    cost_usd: { coefficient: "200", scale: 2 },
    turn_wall_ms: 1800000,
    run_wall_ms: 3600000,
    sandbox_ms: 1800000,
    tool_calls: 200,
    spawns: 0,
    recursion_depth: 1,
    ledger_events: "not-enforced",
  },
  onExhausted: "end",
  guards: {
    maxConsecutiveMalformed: 3,
    maxConsecutiveToolErrors: 5,
    maxIdenticalToolErrors: 3,
    noProgressMs: 600000,
    maxParallelCalls: 4,
  },
  timeouts: {
    modelFirstChunkMs: 60000,
    modelCallMs: 600000,
    toolCallMs: 120000,
    stepMs: 900000,
    approvalDeadlineMs: 3600000,
  },
  retry: {
    retryable: ["rate_limited", "overloaded", "provider_error", "timeout", "transport"],
    maxAttempts: 4,
    backoff: { initialMs: 1000, factor: 2, capMs: 30000, jitter: true, honorRetryAfter: true },
  },
  validation: { maxRepairAttempts: 2 },
  steering: { maxQueued: 8, followUpWhenIdle: true },
  streamRecovery: "retry_step",
};
