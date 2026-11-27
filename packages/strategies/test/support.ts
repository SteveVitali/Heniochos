// What the strategies kit, its fixtures and the package tests share: a fixture step is a ledger fact
// (its kind and payload; every other envelope member fixed and synthetic) or an observation with the
// directive the strategy must decide on it; `replay` is the interpreter a host runs a fixture with:
// `init` once, `reduce` over each fact, `decide` at each observation. It calls nothing else.
import type { EventEnvelope, JsonObject, JsonValue } from "@heniochos/contracts";
import type {
  ControlStrategy,
  Directive,
  Observation,
  StrategyBinding,
  StrategyContext,
} from "@heniochos/contracts/harness";

export type FixtureStep =
  | { readonly fact: string; readonly payload?: JsonValue }
  | { readonly observe: Partial<Observation>; readonly expect?: Directive };
/** A published conformance fixture: a binding, then recorded facts and observations with the expected directives. */
export interface StrategyFixture {
  readonly id: string;
  readonly binding: StrategyBinding;
  readonly steps: readonly FixtureStep[];
}

export const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const RUN = {
  scope: { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 },
  run: "run-1",
};

/** A fixture fact of `kind` at `seq`: the kind and payload a strategy reads, every other member synthetic. */
export function envelope(kind: string, payload: JsonValue = {}, seq = 1): EventEnvelope {
  return {
    schema: { id: "heniochos/strategies/fixture-fact@1", digest: H("f") },
    kind,
    stream: { kind: "run", ref: RUN },
    seq,
    previous: H("0"),
    hash: H(String(seq % 10)),
    commit: `commit-${seq}`,
    at: "1970-01-01T00:00:00.000Z",
    producer: { part: kind.slice(0, kind.indexOf(".")) },
    scope: { conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b" },
    causes: [],
    evidence: { origin: "reported", placement: "offline", missing: [], coverage: [] },
    attrs: {},
    payload,
  } as unknown as EventEnvelope;
}
/** An observation: no last step, no outcomes, validations or inputs, and `partial` over it. */
export const observation = (partial: Partial<Observation> = {}): Observation =>
  ({
    outcomes: [],
    validations: [],
    budget: {},
    turn: { turn: 1, step: 1 },
    inputs: [],
    ...partial,
  }) as Observation;
/** What `init` sees: no task or tools, the knob values, an empty budget. */
export const context = (knobs: JsonObject = {}): StrategyContext =>
  ({ tools: [], knobs, budget: {} }) as unknown as StrategyContext;

/** The directives `strategy` decides over `steps`, from `init` with `knobs`. */
export function replay(
  strategy: ControlStrategy<unknown>,
  steps: readonly FixtureStep[],
  knobs: JsonObject = {},
): Directive[] {
  let state = strategy.init(context(knobs));
  let seq = 0;
  const out: Directive[] = [];
  for (const s of steps) {
    if ("fact" in s) {
      seq += 1;
      state = strategy.reduce(state, envelope(s.fact, s.payload, seq));
    } else {
      out.push(strategy.decide(state, observation(s.observe)));
    }
  }
  return out;
}
