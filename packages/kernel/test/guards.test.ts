import "./no-network.js";
// The loop-shape guards (T64 AC6; REQ-KRN-116, REQ-POS-702; INJ-10k; D-T43-9's kernel half): each trips
// at default@1's threshold and ends the run `failed` with its reason and cause `subject`; the counters
// are the guard's fold over its own ledger records, so a retry never resets them and a fresh guard over
// the run (a resume) reads the same counters.
import type { CallOutcome } from "@heniochos/contracts/harness";
import { describe, expect, it } from "vitest";
import {
  DEFINITION,
  POLICY,
  RUN,
  type Turn,
  kinds,
  payloadsOf,
  plane,
  rig,
  runKernel,
} from "./support.js";

type Outcome = (tool: string, n: number) => CallOutcome;
const CLASSES = [
  "execution_failed",
  "output_invalid",
  "precondition_failed",
  "provider_unavailable",
  "remote_protocol_error",
  "sandbox_refused",
  "resource_limit",
];
const rotating = (n: number) => CLASSES[(n - 1) % CLASSES.length] as string;
const toolError =
  (errorClass: (n: number) => string): Outcome =>
  (tool, n) =>
    ({ kind: "tool_error", tool, errorClass: errorClass(n) }) as unknown as CallOutcome;
const invalidArguments: Outcome = (tool) =>
  ({
    kind: "rejected",
    tool,
    rejection: "invalid_arguments",
    errors: [],
  }) as unknown as CallOutcome;
/** A model that proposes one call each step, and a dispatch answering the n-th call with `outcome`. */
const looping = (
  outcome: Outcome,
  turns: readonly Turn[] = Array.from({ length: 12 }, () => ({ calls: ["edit"] })),
) => {
  let n = 0;
  return { turns, tools: plane((tool) => outcome(tool, (n += 1))) };
};
const failedBy = (reason: string, guard?: string) => ({
  kind: "ended",
  outcome: { kind: "failed", reason, cause: "subject", ...(guard ? { guard } : {}) },
});

describe("each loop-shape guard trips at its finite default (AC6; REQ-KRN-116)", () => {
  it.each([
    [
      "maxConsecutiveToolErrors",
      toolError(rotating),
      "tool_error_limit",
      POLICY.guards.maxConsecutiveToolErrors,
    ],
    [
      "maxIdenticalToolErrors",
      toolError(() => "execution_failed"),
      "tool_error_limit",
      POLICY.guards.maxIdenticalToolErrors,
    ],
    [
      "maxConsecutiveMalformed",
      invalidArguments,
      "malformed_output_limit",
      POLICY.guards.maxConsecutiveMalformed,
    ],
  ] as const)(
    "%s ends the run failed with its reason and cause subject",
    async (guard, outcome, reason, threshold) => {
      const { turns, tools } = looping(outcome);
      const r = await rig(turns, { tools });
      const { exit } = await runKernel(r);
      expect(exit).toMatchObject(failedBy(reason, guard));
      expect(r.model.requests).toHaveLength(threshold);
      expect(kinds(r).at(-1)).toBe("ledger.run.failed");
    },
  );

  it("consecutive invalid-argument failures end the run failed, never a step-level exit (INJ-10k; REQ-POS-702 superseded clause)", async () => {
    const { turns, tools } = looping(invalidArguments);
    const r = await rig(turns, { tools });
    await runKernel(r);
    const closed = payloadsOf(r, "ledger.turn.closed");
    expect(closed).toHaveLength(1);
    expect(closed[0]).toMatchObject({ outcome: { kind: "run_ended" } });
    expect(payloadsOf(r, "ledger.step.closed").every((s) => s.stop === "tool_use")).toBe(true);
    expect(payloadsOf(r, "ledger.run.failed")).toEqual([
      expect.objectContaining({
        reason: "malformed_output_limit",
        guard: "maxConsecutiveMalformed",
      }),
    ]);
  });

  it("the no-progress window ends the run failed/no_progress, checked after the batch", async () => {
    let now = 0;
    const { turns } = looping(toolError(() => "resource_limit"));
    const r = await rig(turns, {
      tools: plane(
        (tool) => (
          (now += POLICY.guards.noProgressMs + 1),
          toolError(() => "resource_limit")(tool, 1)
        ),
      ),
    });
    r.subject.clock = { now: () => now };
    const { exit } = await runKernel(r);
    expect(exit).toMatchObject(failedBy("no_progress"));
    expect(r.model.requests).toHaveLength(1);
  });
});

describe("the counters are ledger-derived (AC6; D-T43-9)", () => {
  it("a model retry leaves the consecutive tool-error count unchanged", async () => {
    const turns: Turn[] = [
      { calls: ["edit"] },
      { calls: ["edit"] },
      { error: "overloaded" },
      ...Array.from({ length: 6 }, () => ({ calls: ["edit"] })),
    ];
    const { tools } = looping(toolError(rotating), turns);
    const r = await rig(turns, { tools });
    const { exit } = await runKernel(r);
    expect(r.model.requests.map((q) => q.purpose)).toEqual([
      "main",
      "main",
      "main",
      "retry",
      "main",
      "main",
    ]);
    expect(exit).toMatchObject(failedBy("tool_error_limit", "maxConsecutiveToolErrors"));
  });

  it("a fresh guard over the run reads the counters the live guard holds at each of its records (a resume)", async () => {
    const seen: [unknown, unknown][] = [];
    const { turns } = looping(toolError(() => "execution_failed"));
    let n = 0;
    const r = await rig(turns, {
      tools: plane(async (tool) => {
        // Each batch runs after its step's response was charged, so the guard's last record holds every earlier outcome.
        if ((n += 1) > 1) {
          const live = await r.subject.made[0]!.view();
          const fresh = await r.subject
            .factory(RUN, { sink: r.ledger.reader.sink(RUN), policy: POLICY })
            .view();
          seen.push([
            { ...fresh.counters, steps: fresh.consumed.steps },
            { ...live.counters, steps: live.consumed.steps },
          ]);
        }
        return toolError(() => "execution_failed")(tool, n);
      }),
    });
    await runKernel(r, DEFINITION);
    expect(seen.length).toBeGreaterThan(0);
    for (const [fresh, live] of seen) {
      expect(fresh).toEqual(live);
    }
    expect(seen.at(-1)?.[1]).toMatchObject({
      toolErrors: POLICY.guards.maxIdenticalToolErrors - 1,
    });
  });
});
