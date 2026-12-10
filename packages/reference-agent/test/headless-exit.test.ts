import "./no-network.js";
// T96 AC3 (deliverable 3; SD-167; REQ-DX-319, REQ-DX-537): the exit table as data and its precedence.
// A table-driven case maps each terminal outcome and each nonterminal, refused, unknown and incomplete
// observation to its code, carrying the failure cause, the verification and the usage with its
// provenance; every row of U2 §5.2's table is reached, and an invocation refusal, a caught signal, a
// broken pipe and uncertainty each take precedence in U2's order. The released examples keep a
// nonzero unknown and incomplete result beside a verified completion.
import type { contractsRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  CLI_RESULT_EXAMPLES,
  EXIT_TABLE,
  type ExitFacts,
  exitCodeOf,
  usageOf,
  verificationOf,
} from "../src/index.js";

type Outcome = contractsRun.TerminalOutcome;
const PASSED = { required: true, status: "passed" } as const;
const completed = (verification: object = PASSED) =>
  ({ kind: "completed", reason: "submitted", cause: "subject", verification }) as Outcome;
const failed = (cause: string, reason = "model_error") =>
  ({ kind: "failed", reason, cause }) as Outcome;
const exhausted = {
  kind: "budget_exhausted",
  dimension: "model_calls",
  limit: 4,
  observed: 5,
  overshoot: { amount: 1, provenance: "measured" },
} as unknown as Outcome;
const accepted = (observed: ExitFacts["observed"], terminal?: Outcome): ExitFacts => ({
  operation: "accepted",
  observed,
  ...(terminal ? { terminal } : {}),
  outputComplete: true,
});

// [case, facts, code, verification (required, status), usage provenance]
const CASES: readonly (readonly [string, ExitFacts, number, string, string])[] = [
  ["a verified completion", accepted("completed", completed()), 0, "true passed", "missing"],
  [
    "a completion that requires none",
    accepted("completed", completed({ required: false, status: "not-run" })),
    0,
    "false not-run",
    "missing",
  ],
  [
    "an invocation refused before admission",
    { operation: "invalid", observed: "not_admitted", outputComplete: true },
    2,
    "false not-run",
    "missing",
  ],
  [
    "a definite admission refusal",
    { operation: "refused", observed: "not_admitted", outputComplete: true },
    3,
    "false not-run",
    "missing",
  ],
  [
    "an observed refusal",
    accepted("refused", {
      kind: "refused",
      reason: "model_refusal",
      cause: "subject",
      by: "model",
    } as unknown as Outcome),
    3,
    "false not-run",
    "missing",
  ],
  [
    "a subject failure",
    accepted("failed", failed("subject", "verification_failed")),
    4,
    "true failed",
    "missing",
  ],
  ["a budget exhausted", accepted("budget_exhausted", exhausted), 5, "false not-run", "actual"],
  [
    "an infrastructure failure",
    accepted("failed", failed("infrastructure")),
    6,
    "false not-run",
    "missing",
  ],
  [
    "an instrument failure",
    accepted("failed", failed("instrument", "verification_unavailable")),
    6,
    "true not-scorable",
    "missing",
  ],
  ["a policy-system failure", accepted("failed", failed("policy")), 6, "false not-run", "missing"],
  ["an unclassified failure", accepted("failed", failed("unknown")), 6, "false not-run", "missing"],
  ["a resumable suspension", accepted("suspended"), 7, "false not-run", "missing"],
  ["a parked run", accepted("parked"), 7, "false not-run", "missing"],
  ["a wait deadline reached on a running run", accepted("running"), 7, "false not-run", "missing"],
  [
    "an unknown start",
    { operation: "unknown", observed: "unknown", outputComplete: true },
    8,
    "false not-run",
    "missing",
  ],
  ["an unknown final state", accepted("unknown"), 8, "false not-run", "missing"],
  [
    "a completion observed without its terminal record",
    accepted("completed"),
    8,
    "false not-run",
    "missing",
  ],
  [
    "a completion whose output was cut short",
    { ...accepted("completed", completed()), outputComplete: false },
    8,
    "true passed",
    "missing",
  ],
  [
    "an observed cancellation",
    accepted("cancelled", { kind: "cancelled", by: "principal" } as unknown as Outcome),
    10,
    "false not-run",
    "missing",
  ],
  [
    "a caught SIGINT",
    { ...accepted("cancelled"), signal: "SIGINT" },
    130,
    "false not-run",
    "missing",
  ],
  [
    "a caught SIGTERM",
    { ...accepted("suspended"), signal: "SIGTERM" },
    143,
    "false not-run",
    "missing",
  ],
  [
    "a broken output pipe",
    { ...accepted("running"), detached: true },
    141,
    "false not-run",
    "missing",
  ],
];

describe("the exit table and its precedence (AC3)", () => {
  it.each(CASES)(
    "maps %s to its code, keeping verification and usage",
    (_name, facts, code, verification, usage) => {
      expect(exitCodeOf(facts)).toBe(code);
      const v = verificationOf(facts.terminal, false);
      expect(`${v.required} ${v.status}`).toBe(verification);
      expect(usageOf(facts.terminal).provenance).toBe(usage);
    },
  );

  it("reaches every row of U2 §5.2's table, and maps to no code outside it", () => {
    expect(EXIT_TABLE.map((r) => r.code)).toEqual([0, 2, 3, 4, 5, 6, 7, 8, 10, 130, 143, 141]);
    expect([...new Set(CASES.map(([, f]) => exitCodeOf(f)))].sort((a, b) => a - b)).toEqual(
      EXIT_TABLE.map((r) => r.code).sort((a, b) => a - b),
    );
    expect(new Set(EXIT_TABLE.map((r) => r.outcome)).size).toBe(EXIT_TABLE.length);
  });

  it("keeps the failure cause and the budget's facts with their provenance as the terminal record holds them", () => {
    expect(usageOf(exhausted)).toEqual({
      provenance: "actual",
      dimension: "model_calls",
      limit: 4,
      observed: 5,
      overshoot: { amount: 1, provenance: "measured" },
    });
    expect(verificationOf(undefined, true)).toEqual({ required: true, status: "not-run" });
  });

  it.each([
    [
      "invocation before a signal",
      {
        operation: "invalid",
        signal: "SIGINT",
        detached: true,
        observed: "unknown",
        outputComplete: false,
      },
      2,
    ],
    [
      "a signal before a broken pipe and uncertainty",
      {
        operation: "unknown",
        signal: "SIGTERM",
        detached: true,
        observed: "unknown",
        outputComplete: false,
      },
      143,
    ],
    [
      "a broken pipe before uncertainty",
      { operation: "unknown", detached: true, observed: "completed", outputComplete: false },
      141,
    ],
    [
      "uncertainty before the observed outcome",
      {
        operation: "accepted",
        observed: "completed",
        terminal: completed(),
        outputComplete: false,
      },
      8,
    ],
    [
      "an unknown operation before a refusal",
      { operation: "unknown", observed: "refused", outputComplete: true },
      8,
    ],
  ] as const)("takes %s", (_name, facts, code) => {
    expect(exitCodeOf(facts as ExitFacts)).toBe(code);
  });

  it("releases examples whose unknown and incomplete results stay nonzero (REQ-DX-537)", () => {
    const [verified, unknown, incomplete] = CLI_RESULT_EXAMPLES;
    for (const example of CLI_RESULT_EXAMPLES) {
      const { operation, observed, terminal, outputComplete } = example;
      const facts = {
        operation: operation.status,
        observed,
        outputComplete,
        ...(terminal ? { terminal } : {}),
      };
      expect(exitCodeOf(facts)).toBe(example.exitCode);
      expect(example.verification).toEqual(verificationOf(terminal, true));
    }
    expect([verified?.exitCode, unknown?.exitCode, incomplete?.exitCode]).toEqual([0, 8, 8]);
    expect([unknown?.observed, incomplete?.outputComplete]).toEqual(["unknown", false]);
  });
});
