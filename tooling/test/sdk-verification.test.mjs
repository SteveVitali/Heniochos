// T93a deliverable 3 (T93 AC2 (moved), its third clause; REQ-DX-303; ADR-294), over the built packages:
// the reference definitions' two labels on a run's record, through T90a's `commandWorld` and T90b's
// `codingWorld`, every kernel built by `createKernelFromAssembly`. The verified run binds the task
// contract `sdk`'s `bindCodingTask` gives over the world's test-command configuration (carrying U2:154's
// policies), and its `deps.completion` is `sdk`'s `pairCompletionGate`, paired once at compile over the
// assembly's validator, verify's real test command, whose binding is answered before any run opens. The
// conversation run's pairing gives no gate. The rounds run shows the agreement by construction: the
// task's rounds are the strategy's, so the gate's block ends it; one round more, and the strategy gives
// up first. Every outcome is read back from the store. Synthetic values only.
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { CHECK, codingWorld } from "./coding-run.mjs";
import { TASK } from "./kernel-run.mjs";
import { H } from "./verify-run.mjs";

const sdk = await import(join(REPO_ROOT, "packages/sdk/dist/index.js"));
const MODEL = { endpoint: "fixture-endpoint", model: "fixture-model" };
const VERIFIED = sdk.referenceCodingDefinition({ model: MODEL });
const CONVERSATION = sdk.referenceConversationDefinition({ model: MODEL });
const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u;
/** The task's own fields, taken from the harness's task: everything the definition does not fix. */
const { requirements, binding, acceptance: _acceptance, maxRounds: _maxRounds, ...own } = TASK;
const [{ id, statement, predicate, evidence, coverage }] = requirements;
const FIELDS = {
  ...own,
  aggregation: binding.aggregation,
  requirement: { id, statement, predicate, evidence, coverage },
};
/** The world's fixed configuration with U2:154's policies. */
const withPolicies = (c) => ({
  ...c,
  onFail: sdk.VERIFICATION_POLICIES.onFail,
  validator: { ...c.validator, onNotScorable: sdk.VERIFICATION_POLICIES.onNotScorable },
});
/** `definition`'s pairing at compile, over the task bound from the world's configuration (`change`d by a mutant). */
const pairing =
  (definition, change = (task) => task) =>
  ({ run, assembly, history, clock, config }) =>
    sdk.pairCompletionGate(
      definition,
      { run, assembly },
      {
        ...(definition.verify.stopOn.length > 0
          ? { task: change(sdk.bindCodingTask(definition, config, FIELDS)) }
          : {}),
        snapshot: async () => H("1"),
        history,
        clock,
      },
    );
const FIX = {
  toolCalls: [
    {
      name: "edit",
      args: { path: "src/answer.txt", edits: [{ old_text: "4\n", new_text: "42\n" }] },
    },
  ],
};
const worlds = [];
afterEach(async () => {
  for (const w of worlds.splice(0)) {
    await w.close();
  }
});
/** Run `n` of `definition` over `steps`, its completion `paired`, read back from the store. */
async function runOf(n, definition, steps, paired = pairing(definition)) {
  const w = await codingWorld({
    binding: definition.strategy,
    steps,
    config: withPolicies,
    earlyBinding: true,
    completion: paired,
  });
  worlds.push(w);
  const r = await w.run(n);
  const events = await w.events(r.run);
  const kinds = events.map((e) => e.kind);
  const verdicts = events.filter((e) => e.kind === "verify.task.verdict");
  return { w, r, events, kinds, verdicts, decisions: verdicts.map((e) => e.payload.decision.kind) };
}

describe("the reference definitions' labels on a run's record (T93a AC3)", () => {
  it("the verified run completes only on a demonstrated pass, required passed with reason submitted, its verdicts committed before the terminal", async () => {
    const { w, r, kinds, decisions } = await runOf(71, VERIFIED, [
      { text: "done" },
      FIX,
      { text: "fixed" },
    ]);
    expect(w.binding).toMatchObject({
      id: VERIFIED.strategy.id,
      version: VERIFIED.strategy.version,
    });
    expect(r.exit).toMatchObject({
      kind: "ended",
      outcome: {
        kind: "completed",
        reason: "submitted",
        verification: { required: true, status: "passed" },
      },
    });
    // The test fails, the file is edited, the test passes: one task verdict per round, the last an allow.
    expect(w.log.filter((l) => l.program === CHECK).map((l) => l.exit)).toEqual([1, 0]);
    expect(decisions).toEqual(["retry", "allow"]);
    const terminals = kinds.filter((k) => TERMINAL.test(k));
    expect(terminals).toEqual(["ledger.run.completed"]);
    const last = kinds.lastIndexOf("verify.task.verdict");
    expect(last).toBeGreaterThan(-1);
    expect(last).toBeLessThan(kinds.indexOf("ledger.run.completed"));
    expect(kinds.filter((k) => k === "verify.requirement.verdict")).toHaveLength(2);
  });

  it("the conversation run, whose pairing gives no gate, completes not-run with reason answered and no verify record", async () => {
    expect(sdk.pairCompletionGate(CONVERSATION, {}, { snapshot: async () => H("1") })).toBe(
      undefined,
    );
    const { w, r, kinds } = await runOf(72, CONVERSATION, [{ text: "hello" }]);
    expect(w.binding).toMatchObject({ id: CONVERSATION.strategy.id });
    expect(r.exit).toMatchObject({
      kind: "ended",
      outcome: {
        kind: "completed",
        reason: "answered",
        verification: { required: false, status: "not-run" },
      },
    });
    expect(kinds.filter((k) => TERMINAL.test(k))).toEqual(["ledger.run.completed"]);
    expect(kinds.filter((k) => k.startsWith("verify."))).toEqual([]);
    expect(w.log.filter((l) => l.program === CHECK)).toEqual([]);
  });

  it("the rounds run ends failed/verification_failed after the strategy's maxRounds task verdicts; one contract round more and the strategy gives up first", async () => {
    const never = Array.from({ length: 6 }, () => ({ text: "done" }));
    const rounds = sdk.CODING_VALUES.repair.maxRounds;
    const equal = await runOf(73, VERIFIED, never);
    expect(equal.r.exit.outcome).toMatchObject({ kind: "failed", reason: "verification_failed" });
    expect(equal.decisions).toEqual([...Array(rounds - 1).fill("retry"), "block"]);
    const more = (task) => ({ ...task, maxRounds: task.maxRounds + 1 });
    const mutant = await runOf(74, VERIFIED, never, pairing(VERIFIED, more));
    expect(mutant.r.exit.outcome).toMatchObject({ kind: "failed", reason: "strategy_gave_up" });
    expect(mutant.decisions).toEqual(Array(rounds).fill("retry"));
  });
});
