// The strategies part's conformance kit (SD-048; ADR-101; T88; REQ-DX-111, REQ-KRN-110), for part
// `strategies`, which owes S0–S4 (STAGE_TABLE).
// - Construction is `selectStrategy`, the part's one way from a binding to a strategy. The kit's
//   configuration is the binding flattened: `strategy` (its id) and the knob values. A configuration
//   without `strategy` is the selection's own typed refusal. A strategy needs no seam.
// - S2 adopts `tool-loop` on testkit's bare loop (adopter.ts).
// - S3 replays each published conformance fixture and checks every directive, and holds every
//   fixture's directives to the interpreter checklist. `strategies` states no kind.
// - S4 shows each configuration key taking effect on the directives: `strategy` (the swap by data),
//   `onFinal` and `maxRounds`. The values are bounded by their schemas; no limit trips a load.
// The part has no real backend, so S6 is not applicable. CI-11a runs the kit from a transpiled copy,
// so it imports only public entry points (S1), and nothing outside `contracts`, `testkit` and the part.
import { type JsonObject, RefusedError } from "@heniochos/contracts";
import {
  PART,
  type SelectedStrategy,
  TOOL_LOOP_ID,
  VERIFY_RETRY_ID,
  selectStrategy,
} from "@heniochos/strategies";
import type { KnobCase, Scenario, StandaloneKit } from "@heniochos/testkit";
import { adopt } from "./adopter.js";
import { CHECKLIST, FIXTURES } from "./fixtures/strategies.fixture.js";
import { type FixtureStep, type StrategyFixture, replay } from "./support.js";

export interface StrategiesConfig {
  readonly strategy: string;
  readonly onFinal?: "finish" | "yield";
  readonly maxRounds?: number;
}
const CONFIG: StrategiesConfig = { strategy: VERIFY_RETRY_ID, onFinal: "finish", maxRounds: 3 };
const VERSION = "0.1.0";

/** The construction under test: the strategy `config` binds, selected by data; a refusal throws typed. */
export function construct(config: StrategiesConfig, _deps: object): SelectedStrategy {
  const { strategy, ...knobs } = config;
  const id = strategy as typeof TOOL_LOOP_ID;
  const selected = selectStrategy({ id, version: VERSION, knobs });
  if (!selected.ok) {
    throw new RefusedError(PART, selected.error);
  }
  return selected.value;
}

/** A published fixture's steps, which S4 replays under each knob value. */
const script = (id: string): readonly FixtureStep[] =>
  FIXTURES.find((f) => f.id === id)?.steps ?? [];
const ANSWER = script("tool-loop.dispatch-then-answer");
const RETRY = script("verify-retry.repairs-then-submits");
/** The directives `make(config)` decides over `steps`, as text. */
function directives(
  make: typeof construct,
  config: StrategiesConfig,
  steps: readonly FixtureStep[],
) {
  const { strategy, binding } = make(config, {});
  return replay(strategy, steps, binding.knobs as JsonObject).map((d) => JSON.stringify(d));
}

/** S4: each configuration key takes effect on the directives, observed through `make`, the construction under test. */
export function knobsFor(make: typeof construct): readonly KnobCase[] {
  return [
    {
      // The swap by data: the binding's id alone selects the strategy.
      name: "strategy",
      values: [TOOL_LOOP_ID, VERIFY_RETRY_ID],
      observe: async (_ctx, value) => directives(make, { strategy: value as string }, ANSWER),
    },
    {
      name: "onFinal",
      values: ["finish", "yield"],
      observe: async (_ctx, value) =>
        directives(make, { ...CONFIG, onFinal: value as "finish" }, ANSWER),
    },
    {
      name: "maxRounds",
      values: [1, 2],
      observe: async (_ctx, value) =>
        directives(make, { ...CONFIG, maxRounds: value as number }, RETRY),
    },
  ];
}

/** S3: each published fixture replayed through its own binding, every directive checked, and the checklist. */
export const scenariosFor = (fixtures: readonly StrategyFixture[]): readonly Scenario[] => [
  ...fixtures.map((f): Scenario => ({
    id: `strategies.fixture ${f.id}`,
    run: async () => {
      const selected = selectStrategy(f.binding);
      if (!selected.ok) {
        return [{ name: `${f.id} selected`, holds: false }];
      }
      const { strategy, binding } = selected.value;
      const got = replay(strategy, f.steps, binding.knobs as JsonObject);
      const observed = f.steps.filter((s) => "observe" in s);
      return observed.map((s, i) => ({
        name: `${f.id} directive ${i + 1}`,
        holds: "expect" in s && JSON.stringify(got[i]) === JSON.stringify(s.expect),
      }));
    },
  })),
  {
    id: "strategies.interpreter-checklist",
    run: async () =>
      fixtures.map((f) => ({
        name: `${f.id} within the checklist`,
        holds: f.steps.every(
          (s) =>
            !("observe" in s) ||
            (s.expect !== undefined && CHECKLIST[f.binding.id]?.includes(s.expect.kind) === true),
        ),
      })),
  },
];

export const kit: StandaloneKit<StrategiesConfig, object> = {
  part: "strategies",
  tier: "C0",
  config: CONFIG,
  deps: () => ({}),
  construct,
  required: { config: ["strategy"], seams: [] },
  adopt,
  scenarios: scenariosFor(FIXTURES),
  knobs: knobsFor(construct),
};
