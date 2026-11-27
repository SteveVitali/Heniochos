// Swapping the strategy by data (K1 §4.4; REQ-KRN-108; spec §9.5, standalone adoption): a definition
// names its strategy as a `StrategyBinding`, which is data, and this hand-written loop builds its run
// from the binding alone through `selectStrategy`. It drives the same synthetic model steps under two
// bindings, `tool-loop` and `verify-retry`, through one code path. The loop's own executor runs the
// calls and plays the completion gate: it fails the first submitted round and passes the next. Each
// fact the loop records is folded back through `reduce`. No kernel, composer or reference agent is
// loaded, and the strategy never calls anything.
import type { EventEnvelope, JsonObject } from "@heniochos/contracts";
import type { Observation, StrategyBinding, StrategyContext } from "@heniochos/contracts/harness";
import { TOOL_LOOP_ID, VERIFY_RETRY_ID, selectStrategy } from "@heniochos/strategies";

/** The two definitions' bindings, the only difference between the two runs. */
const BINDINGS: readonly StrategyBinding[] = [
  { id: TOOL_LOOP_ID, version: "0.1.0", knobs: {} },
  { id: VERIFY_RETRY_ID, version: "0.1.0", knobs: { maxRounds: 2 } },
];
/** The synthetic model's steps: each step's stop and how many calls it proposed. */
const STEPS = [
  { stop: "tool_use", proposed: 1 },
  { stop: "end_turn", proposed: 0 },
  { stop: "end_turn", proposed: 0 },
] as const;
const FAILED = { kind: "scored", target: { digest: `sha256:${"1".repeat(64)}` }, raw: false };
const EXPECTED = {
  [TOOL_LOOP_ID]: "model_step:main,dispatch,model_step:main,finish:answered",
  [VERIFY_RETRY_ID]:
    "model_step:main,dispatch,model_step:main,finish:submitted,model_step:retry,finish:submitted",
};

/** A recorded fact: its kind, position and payload, which is all a strategy reads. */
const fact = (kind: string, seq: number, payload: JsonObject) =>
  ({ kind, seq, payload, stream: { kind: "run" }, causes: [] }) as unknown as EventEnvelope;
const observation = (o: Partial<Observation>) =>
  ({
    outcomes: [],
    validations: [],
    budget: {},
    turn: { turn: 1, step: 1 },
    inputs: [],
    ...o,
  }) as Observation;

/** One run of the loop under `binding`: the directives its strategy decided, until it ended. */
function drive(binding: StrategyBinding): string {
  const selected = selectStrategy(binding);
  if (!selected.ok) {
    throw new Error(`the binding is refused: ${selected.error.code}`);
  }
  const { strategy, binding: bound } = selected.value;
  let state = strategy.init({ tools: [], knobs: bound.knobs, budget: {} } as StrategyContext);
  let seq = 0;
  const record = (kind: string, payload: JsonObject = {}) => {
    state = strategy.reduce(state, fact(kind, (seq += 1), payload));
  };
  const decided: string[] = [];
  let seen: Partial<Observation> = {};
  let steps = 0;
  let judged = false;
  record("ledger.turn.opened");
  while (decided.length < 16) {
    const d = strategy.decide(state, observation(seen));
    decided.push(
      d.kind === "model_step"
        ? `${d.kind}:${d.purpose}`
        : d.kind === "finish"
          ? `${d.kind}:${d.reason}`
          : d.kind,
    );
    if (d.kind === "model_step") {
      record("ledger.step.opened");
      seen = { last: { ...STEPS[Math.min(steps, STEPS.length - 1)], truncated: false } } as never;
      steps += 1;
    } else if (d.kind === "dispatch") {
      seen = {};
    } else if (d.kind === "finish" && d.reason === "submitted" && !judged) {
      judged = true;
      record("verify.task.verdict", { decision: { kind: "retry", round: 1, rounds: 2 } });
      seen = { ...seen, validations: [FAILED] } as never;
    } else {
      return decided.join();
    }
  }
  throw new Error("the run did not end");
}

/** Runs both bindings through the one loop; each must end with its expected directives. */
export function adopt(): Record<string, never> {
  for (const binding of BINDINGS) {
    const got = drive(binding);
    if (got !== EXPECTED[binding.id as keyof typeof EXPECTED]) {
      throw new Error(`${binding.id} decided ${got}`);
    }
  }
  return {};
}
