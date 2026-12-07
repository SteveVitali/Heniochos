import "./no-network.js";
// T94n.3 deliverable 5, the validator's budget admission (T94e's budget item; ADR-301 decision 10;
// ADR-305 decision 12; REQ-KRN-133; ADR-345). `runBudget`'s validation budget admits each validator
// attempt, purpose `validation`, by the run's own guard, as the guard's `tool` directive for the test
// command: it checks the run's `tool_calls` ceiling and charges nothing. Under a ceiling of two, one
// shell call leaves room and the test command runs; under a ceiling of one, the shell call spends it,
// and the gate's attempt ends `budget_exhausted` with no command. The stand-in mutant (an admission
// that always admits) fails the second. Fake credentials only; the fixture backend.
import { referenceCodingDefinition } from "@heniochos/sdk";
import type { EventEnvelope } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { CHECK, MODEL, composed, install, ofKind, runScripted } from "./composed-support.js";

/** The reference definition with the run's `tool_calls` ceiling at `n`. */
function capped(n: number) {
  const d = referenceCodingDefinition({ model: MODEL });
  const envelope = { profile: "default@1", set: { budget: { tool_calls: n } } };
  return { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } } as typeof d;
}
const tools = (events: readonly EventEnvelope[] = []) =>
  ofKind(events, "effects.effect.intended").map(
    (e) => (e.payload as { tool: { id: string } }).tool.id,
  );
const turn = [{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }];

/** One run with one shell call, under a `tool_calls` ceiling of `n`. */
async function under(label: string, run: number, n: number) {
  const k = await composed(label);
  const definition = capped(n);
  install(
    k.w,
    definition.plan.components.map((c) => c.declaration.kind),
  );
  return runScripted(k, run, [turn], { definition });
}

describe("the validator's budget admission by the run's own guard (T94n.3 deliverable 5)", () => {
  it("admits the validator's attempt while the run's tool_calls ceiling has room, and its test command runs", async () => {
    const r = await under("validation-admitted", 37, 2);
    expect(r.exit?.outcome).toMatchObject({
      kind: "completed",
      verification: { required: true, status: "passed" },
    });
    expect(tools(r.events)).toEqual(["shell", "verify.test-command"]);
  });

  it("ends the gate's attempt budget_exhausted with no command once the run's tool_calls ceiling is spent", async () => {
    const r = await under("validation-exhausted", 38, 1);
    expect(r.exit?.outcome).toMatchObject({ kind: "budget_exhausted", dimension: "tool_calls" });
    expect(tools(r.events)).toEqual(["shell"]);
    expect(r.b.calls.filter((c) => c === "exec")).toHaveLength(1);
  });
});
