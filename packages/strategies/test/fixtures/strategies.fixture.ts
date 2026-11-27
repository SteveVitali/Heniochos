// The published conformance fixtures of the C0 family (K1 §4.5; REQ-KRN-110): for each strategy,
// recorded sequences of ledger facts and observations with the directive it must decide at each
// observation, plus the interpreter checklist, the directive kinds a host must execute to bind each
// strategy (a host that cannot execute one refuses the binding, as kernel admission does). The
// verdict facts are the completion gate's committed `verify.task.verdict` and requirement verdicts
// (T87a), so `verify-retry` is held to the gate's decisions, never to a `validate` directive. Every
// value is synthetic, with no capture date.
import { type JsonObject, digest, unwrap } from "@heniochos/contracts";
import type { Directive, Observation } from "@heniochos/contracts/harness";
import { TOOL_LOOP_ID, VERIFY_RETRY_ID } from "@heniochos/strategies";
import { type FixtureStep, H, type StrategyFixture } from "../support.js";

const step = (purpose: "main" | "retry"): Directive => ({
  kind: "model_step",
  purpose,
  need: { view: "full" },
  toolset: "all",
});
const STEP = step("main");
const REPAIR = step("retry");
const dispatch = (n: number) =>
  ({ kind: "dispatch", calls: Array.from({ length: n }, (_, i) => i + 1) }) as unknown as Directive;
const ANSWERED: Directive = { kind: "finish", reason: "answered" };
const SUBMITTED: Directive = { kind: "finish", reason: "submitted" };
const YIELD: Directive = { kind: "yield_turn" };
const GIVE_UP: Directive = {
  kind: "give_up",
  reason: {
    code: "verification_failed",
    schema: {
      id: "heniochos/strategies/give-up@1",
      digest: unwrap(digest(["verification_failed"]), "strategies"),
    },
  },
};

const last = (stop: string, proposed = 0, truncated = false) =>
  ({ last: { stop, proposed, truncated } }) as Partial<Observation>;
const REF = {
  schema: { id: "heniochos/strategies/fixture-ref@1", digest: H("1") },
  digest: H("2"),
};
const outcome = (value: boolean) => ({
  kind: "scored",
  target: REF,
  scale: REF,
  raw: { kind: "assertion", value },
  evidence: [],
});
const validations = (value: boolean) =>
  ({ validations: [outcome(value)] }) as unknown as Partial<Observation>;
const ok = { outcomes: [{ kind: "ok" }] } as unknown as Partial<Observation>;
const fact = (kind: string) => ({ fact: kind }) as const;
/** One judged round as the gate commits it: the requirement verdict, then the task verdict. */
const verdict = (decision: JsonObject): FixtureStep[] => [
  { fact: "verify.requirement.verdict", payload: { validator: "tests-pass" } },
  { fact: "verify.task.verdict", payload: { task: H("3"), verdicts: [], decision } },
];
const opened = [fact("ledger.turn.opened")];
const stepped = [fact("ledger.step.opened"), fact("ledger.step.closed")];
const binding = (id: typeof TOOL_LOOP_ID | typeof VERIFY_RETRY_ID, knobs = {}) => ({
  id,
  version: "0.1.0",
  knobs,
});

export const FIXTURES: readonly StrategyFixture[] = [
  {
    id: "tool-loop.dispatch-then-answer",
    binding: binding(TOOL_LOOP_ID),
    steps: [
      ...opened,
      { observe: {}, expect: STEP },
      ...stepped,
      { observe: last("tool_use", 2), expect: dispatch(2) },
      { observe: ok, expect: STEP },
      ...stepped,
      { observe: last("end_turn"), expect: ANSWERED },
    ],
  },
  {
    id: "tool-loop.steps-again-after-truncation-and-error",
    binding: binding(TOOL_LOOP_ID),
    steps: [
      ...opened,
      { observe: {}, expect: STEP },
      ...stepped,
      { observe: last("max_tokens", 1, true), expect: STEP },
      ...stepped,
      { observe: last("error"), expect: STEP },
      ...stepped,
      { observe: last("stop_sequence"), expect: ANSWERED },
    ],
  },
  {
    id: "tool-loop.yields-each-turn",
    binding: binding(TOOL_LOOP_ID, { onFinal: "yield" }),
    steps: [
      ...opened,
      { observe: {}, expect: STEP },
      ...stepped,
      { observe: last("end_turn"), expect: YIELD },
      fact("ledger.turn.closed"),
      ...opened,
      // The last step outlives the turn: the fresh turn steps first.
      { observe: last("end_turn"), expect: STEP },
      ...stepped,
      { observe: last("end_turn"), expect: YIELD },
    ],
  },
  {
    id: "verify-retry.repairs-then-submits",
    binding: binding(VERIFY_RETRY_ID),
    steps: [
      ...opened,
      { observe: {}, expect: STEP },
      ...stepped,
      { observe: last("end_turn"), expect: SUBMITTED },
      ...verdict({ kind: "retry", round: 1, rounds: 3 }),
      { observe: { ...last("end_turn"), ...validations(false) }, expect: REPAIR },
      ...stepped,
      { observe: last("tool_use", 1), expect: dispatch(1) },
      { observe: ok, expect: REPAIR },
      ...stepped,
      { observe: last("end_turn"), expect: SUBMITTED },
    ],
  },
  {
    id: "verify-retry.gives-up-after-max-rounds",
    binding: binding(VERIFY_RETRY_ID, { maxRounds: 2 }),
    steps: [
      ...opened,
      { observe: {}, expect: STEP },
      ...stepped,
      { observe: last("end_turn"), expect: SUBMITTED },
      ...verdict({ kind: "retry", round: 1, rounds: 3 }),
      { observe: { ...last("end_turn"), ...validations(false) }, expect: REPAIR },
      ...stepped,
      { observe: last("end_turn"), expect: SUBMITTED },
      ...verdict({ kind: "retry", round: 2, rounds: 3 }),
      { observe: { ...last("end_turn"), ...validations(false) }, expect: GIVE_UP },
    ],
  },
  {
    id: "verify-retry.resubmits-a-refused-admission-and-repairs-after-escalation",
    binding: binding(VERIFY_RETRY_ID),
    steps: [
      ...opened,
      { observe: {}, expect: STEP },
      ...stepped,
      { observe: last("end_turn"), expect: SUBMITTED },
      // An allow whose admission was refused commits first; the run submits again, no round failed.
      ...verdict({ kind: "allow" }),
      { observe: { ...last("end_turn"), ...validations(true) }, expect: SUBMITTED },
      // An escalation closes the turn awaiting input; the next turn repairs.
      ...verdict({ kind: "escalate" }),
      fact("ledger.turn.closed"),
      ...opened,
      { observe: { ...last("end_turn"), ...validations(false) }, expect: REPAIR },
      ...stepped,
      { observe: last("end_turn"), expect: SUBMITTED },
    ],
  },
];

/** The interpreter checklist: the directive kinds a host executes to bind each strategy. */
export const CHECKLIST: Readonly<Record<string, readonly Directive["kind"][]>> = {
  [TOOL_LOOP_ID]: ["model_step", "dispatch", "finish", "yield_turn"],
  [VERIFY_RETRY_ID]: ["model_step", "dispatch", "finish", "yield_turn", "give_up"],
};
