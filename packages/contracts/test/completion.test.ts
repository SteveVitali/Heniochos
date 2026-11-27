// T87 (SD-140; ADR-282; REQ-KRN-612, -613, -617, REQ-SCOPE-311): the completion gate is a harness
// seam homed in contracts, its decisions are values, and every terminal it can lead to is one the
// run-outcome types already hold: `allow` carries the `completed` terminal's verification member,
// `block` one of K1's two verification failures, and `exhausted` the budget ceiling's own exit.
import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  CompletionDecision,
  CompletionGate,
  CompletionToken,
  Directive,
  FinishCandidate,
} from "../src/harness/index.js";
import { seamTypeHomes } from "../src/index.js";
import type { RunFailedReason, TerminalOutcome } from "../src/run/index.js";
import { PACKAGE_DIR } from "./support/node.js";

type Of<K extends CompletionDecision["kind"]> = Extract<CompletionDecision, { readonly kind: K }>;

describe("the completion gate seam (T87)", () => {
  it("is homed at ./harness and exported there with its candidate, decision and token", () => {
    expect(seamTypeHomes.CompletionGate).toBe("./harness");
    const report = JSON.parse(readFileSync(`${PACKAGE_DIR}api/harness.api.json`, "utf8")) as {
      exports: Record<string, unknown>;
    };
    for (const name of [
      "CompletionGate",
      "CompletionDecision",
      "CompletionToken",
      "FinishCandidate",
    ]) {
      expect(Object.keys(report.exports), name).toContain(name);
    }
  });

  it("types: decisions are values whose terminals the run-outcome types already hold", () => {
    expectTypeOf<CompletionDecision["kind"]>().toEqualTypeOf<
      "allow" | "retry" | "escalate" | "block" | "exhausted"
    >();
    expectTypeOf<Of<"allow">["verification"]>().toEqualTypeOf<
      Extract<TerminalOutcome, { readonly kind: "completed" }>["verification"]
    >();
    expectTypeOf<Of<"block">["reason"]>().toMatchTypeOf<RunFailedReason>();
    expectTypeOf<Of<"exhausted">["outcome"]>().toEqualTypeOf<
      Extract<TerminalOutcome, { readonly kind: "budget_exhausted" }>
    >();
    expectTypeOf<FinishCandidate["reason"]>().toEqualTypeOf<
      Extract<Directive, { readonly kind: "finish" }>["reason"]
    >();
    expectTypeOf<
      Awaited<ReturnType<CompletionGate["beforeFinish"]>>
    >().toEqualTypeOf<CompletionDecision>();
    expectTypeOf<keyof CompletionToken>().toEqualTypeOf<
      "run" | "task" | "head" | "snapshot" | "digest"
    >();
  });
});
