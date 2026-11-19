// REQ-POS-1014 (T43 deliverable 6): one generated fires test per limit the guard enforces, each a
// testkit `LimitCase` for the kit's S4. Every case runs one fixed load (through the hand-rolled loop,
// or the guard's own method for the spawn limits and the parallel-call permit) under the loose policy
// with only its limit set, and fires when the run stops on that limit. `boundary` is the least value at
// which the load does not trip it, so S4 checks it trips below and holds at and above. A guard that
// ignores a limit never fires: S4 reports it `limit-never-fires`, which is the inert report.
import type { CallOutcome } from "@heniochos/contracts/harness";
import {
  BUDGET_DIMENSIONS,
  type ExecutionEnvelopePolicy,
  type TerminalOutcome,
} from "@heniochos/contracts/run";
import type { ExecutionGuard } from "@heniochos/budget";
import type { LimitCase } from "@heniochos/testkit";
import { LOOSE, TARIFF, estimate, rig, usageOf, usd, withLimit } from "./fixtures/guard.fixture.js";
import { type LoopScript, type ScriptedTool, runHandLoop } from "./hand-loop.js";

const ok = (tool = "exec"): CallOutcome =>
  ({ kind: "ok", tool, result: { label: "fixture" } }) as unknown as CallOutcome;
const toolError = (tool: string, errorClass: string): CallOutcome =>
  ({ kind: "tool_error", tool, errorClass, message: {} }) as unknown as CallOutcome;
const rejected = (): CallOutcome =>
  ({
    kind: "rejected",
    tool: "exec",
    rejection: "unparseable",
    errors: [],
  }) as unknown as CallOutcome;

/** The budget load: three calls of 100 input and 50 output tokens at 0.20 USD and one second each, two tool calls of 500 sandbox ms. */
const budgetTurns = (
  tools: readonly ScriptedTool[][] = [
    [{ outcome: ok(), sandboxMs: 500 }],
    [{ outcome: ok(), sandboxMs: 500 }],
    [],
  ],
) => tools.map((t) => ({ usage: usageOf(100, 50), ms: 1000, tools: t }));
const script = (clock: LoopScript["clock"], tools?: readonly ScriptedTool[][]): LoopScript => ({
  turns: budgetTurns(tools),
  request: () => estimate(100),
  output: 50,
  tariff: TARIFF,
  clock,
});

/** Makes the guard under test; a mutant factory wraps the real one. */
export type GuardWrap = (g: ExecutionGuard) => ExecutionGuard;
const stoppedOn = (o: TerminalOutcome | undefined, name: string): boolean =>
  o !== undefined &&
  ((o.kind === "budget_exhausted" && o.dimension === name) ||
    (o.kind === "failed" &&
      (o.guard === name || (name === "noProgressMs" && o.reason === "no_progress"))));

/** How each limit's load runs: through the loop, with optional tool scripts, or by a direct drive. */
type Load = {
  readonly boundary: number;
  readonly value?: (n: number) => unknown;
  readonly tools?: readonly ScriptedTool[][];
  drive?(g: ExecutionGuard): Promise<boolean>;
};
const LOADS: Readonly<Record<string, Load>> = {
  steps: { boundary: 3 },
  model_calls: { boundary: 3 },
  input_tokens: { boundary: 300 },
  output_tokens: { boundary: 150 },
  total_tokens: { boundary: 450 },
  cost_usd: { boundary: 60, value: (n) => usd(String(n), 2) },
  turn_wall_ms: { boundary: 3000 },
  run_wall_ms: { boundary: 3000 },
  sandbox_ms: { boundary: 1000 },
  tool_calls: { boundary: 2 },
  spawns: {
    boundary: 2,
    drive: async (g) =>
      [await g.onSpawn({}), await g.onSpawn({})].some(
        (r) => "code" in r && r.path?.[0] === "spawns",
      ),
  },
  recursion_depth: {
    boundary: 1,
    drive: async (g) =>
      ((r) => "code" in r && r.path?.[0] === "recursion_depth")(await g.onSpawn({})),
  },
  maxConsecutiveMalformed: {
    boundary: 3,
    tools: [[{ outcome: rejected() }, { outcome: rejected() }], []],
  },
  maxConsecutiveToolErrors: {
    boundary: 3,
    tools: [
      [
        { outcome: toolError("a", "execution_failed") },
        { outcome: toolError("b", "output_invalid") },
      ],
      [],
    ],
  },
  maxIdenticalToolErrors: {
    boundary: 3,
    tools: [
      [
        { outcome: toolError("a", "execution_failed") },
        { outcome: ok() },
        { outcome: toolError("a", "execution_failed") },
      ],
      [],
    ],
  },
  noProgressMs: {
    boundary: 3000,
    tools: [
      [{ outcome: toolError("a", "execution_failed") }],
      [{ outcome: toolError("b", "execution_failed") }],
      [],
    ],
  },
  maxParallelCalls: {
    boundary: 2,
    drive: async (g) => {
      const call = (attempt: string) =>
        g.beforeModelCall({
          attempt,
          purpose: "main",
          request: estimate(10),
          output: 10,
          tariff: TARIFF,
        });
      return (await call("p-1")).verdict === "admit" && (await call("p-2")).verdict === "wait";
    },
  },
};

/** The limits the guard enforces at C0: every budget dimension but the C1 `ledger_events`, and every guard of the policy. */
export const CONFIGURED_LIMITS: readonly string[] = [
  ...BUDGET_DIMENSIONS.filter((d) => d !== "ledger_events"),
  ...Object.keys(LOOSE.guards),
];

/** Whether `name` set to `value` fires on its load, under the guard `wrap` makes. */
async function fires(name: string, value: number, wrap?: GuardWrap): Promise<boolean> {
  const load = LOADS[name] as Load;
  const policy: ExecutionEnvelopePolicy = withLimit(
    LOOSE,
    name,
    load.value ? load.value(value) : value,
  );
  const r = await rig(policy, wrap ? { wrap } : {});
  if (load.drive) {
    return load.drive(r.guard);
  }
  const exit = await runHandLoop(r.guard, script(r.clock, load.tools));
  return exit.kind === "stopped" && stoppedOn(exit.outcome, name);
}

/** One generated `LimitCase` per configured limit. */
export const limitCases = (wrap?: GuardWrap): readonly LimitCase[] =>
  CONFIGURED_LIMITS.map((name) => ({
    name,
    boundary: (LOADS[name] as Load).boundary,
    fires: (_ctx, value) => fires(name, value, wrap),
  }));
export const LIMIT_CASES = limitCases();
/** The loads, by limit, for the test that each configured limit has one. */
export const LIMIT_LOADS: readonly string[] = Object.keys(LOADS);
