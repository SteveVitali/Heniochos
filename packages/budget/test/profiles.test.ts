// T43 AC6 (REQ-DX-142; SD-076; ADR-166): `default@1` equals the published table, a frozen snapshot of
// U2 §3.2's adoption of K1 §5.11 (the design notes are frozen, so the snapshot is an invariant, not a
// living record); the C0-required dimensions are finite in it; the resolver applies overrides per field
// and refuses typed. Its parity with compose's injected binding is `tooling/test/execution-envelope.test.mjs`.
import { BUDGET_DIMENSIONS } from "@heniochos/contracts/run";
import {
  C0_FINITE_DIMENSIONS,
  DEFAULT_EXECUTION_ENVELOPE,
  EXECUTION_ENVELOPE_PROFILES,
  resolveExecutionEnvelope,
} from "@heniochos/budget";
import { describe, expect, it } from "vitest";

/** U2 §3.2's table (U2_reference_agent_cli.md:160–165) with K1 §5.11 (K1:848–862): the published values. */
const PUBLISHED = {
  profile: "default@1",
  budget: {
    steps: 100,
    model_calls: 150,
    input_tokens: "not-enforced",
    output_tokens: "not-enforced",
    total_tokens: 3_000_000,
    cost_usd: { coefficient: "200", scale: 2 },
    turn_wall_ms: 1_800_000,
    run_wall_ms: "not-enforced",
    sandbox_ms: 1_200_000,
    tool_calls: 300,
    spawns: 0,
    recursion_depth: 0,
    ledger_events: "not-enforced",
  },
  onExhausted: "end",
  guards: {
    maxConsecutiveMalformed: 3,
    maxConsecutiveToolErrors: 5,
    maxIdenticalToolErrors: 3,
    noProgressMs: 600_000,
    maxParallelCalls: 4,
  },
  timeouts: {
    modelFirstChunkMs: 60_000,
    modelCallMs: 600_000,
    toolCallMs: 120_000,
    stepMs: 900_000,
    approvalDeadlineMs: 900_000,
  },
  retry: {
    retryable: ["rate_limited", "overloaded", "transport", "timeout"],
    maxAttempts: 3,
    backoff: { initialMs: 1000, factor: 2, capMs: 60_000, jitter: true, honorRetryAfter: true },
  },
  validation: { maxRepairAttempts: 1 },
  steering: { maxQueued: 16, followUpWhenIdle: true },
  streamRecovery: "retry_step",
};

describe("the execution envelope profiles", () => {
  it("publishes default@1 with the published table's values, every dimension a value or not-enforced", () => {
    expect(DEFAULT_EXECUTION_ENVELOPE).toEqual(PUBLISHED);
    expect(Object.keys(EXECUTION_ENVELOPE_PROFILES)).toEqual(["default@1"]);
    expect(Object.keys(DEFAULT_EXECUTION_ENVELOPE.budget).sort()).toEqual(
      [...BUDGET_DIMENSIONS].sort(),
    );
    for (const d of C0_FINITE_DIMENSIONS) {
      expect(DEFAULT_EXECUTION_ENVELOPE.budget[d], d).not.toBe("not-enforced");
    }
    expect(
      Object.isFrozen(DEFAULT_EXECUTION_ENVELOPE) &&
        Object.isFrozen(DEFAULT_EXECUTION_ENVELOPE.budget),
    ).toBe(true);
  });

  it("resolves a profile to a fresh copy, and applies each override per field", () => {
    const a = resolveExecutionEnvelope("default@1");
    expect(a).toEqual(PUBLISHED);
    expect(a).not.toBe(DEFAULT_EXECUTION_ENVELOPE);
    const b = resolveExecutionEnvelope("default@1", {
      budget: { cost_usd: { coefficient: "50", scale: 2 }, input_tokens: 1000 },
      timeouts: { toolCallMs: 5000 },
      retry: { maxAttempts: 1 },
      onExhausted: "end",
    });
    expect([
      b.budget.cost_usd,
      b.budget.input_tokens,
      b.budget.steps,
      b.timeouts.toolCallMs,
      b.timeouts.stepMs,
      b.retry.maxAttempts,
      b.retry.backoff.capMs,
    ]).toEqual([{ coefficient: "50", scale: 2 }, 1000, 100, 5000, 900_000, 1, 60_000]);
    expect(DEFAULT_EXECUTION_ENVELOPE.timeouts.toolCallMs).toBe(120_000);
  });

  it("refuses an unknown profile, member, field or bound with a typed code", () => {
    const code = (f: () => unknown) => {
      try {
        f();
        return "none";
      } catch (e) {
        return (e as { refusal?: { code: string } }).refusal?.code;
      }
    };
    expect(code(() => resolveExecutionEnvelope("default@2"))).toBe("profile_unknown");
    expect(
      code(() => resolveExecutionEnvelope("default@1", { budget: { cost_usd: 2 as never } })),
    ).toBe("override_invalid");
    expect(
      code(() => resolveExecutionEnvelope("default@1", { guards: { maxRetries: 2 } as never })),
    ).toBe("override_invalid");
    expect(code(() => resolveExecutionEnvelope("default@1", { other: {} } as never))).toBe(
      "override_invalid",
    );
  });
});
