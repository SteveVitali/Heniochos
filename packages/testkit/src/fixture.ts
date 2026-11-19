/**
 * The standard bare-loop fixture (SD-047): the six fakes wired for one run over one synthetic store
 * scope, with a deterministic clock, ids and randomness. Its default script is a two-step task: the
 * model calls `exec` with `echo hello`, the decision point permits `exec`, the meter allows eight model
 * calls, and the scorer has a verdict for the run's case. A kit, an example runner or a test
 * overrides any part of it. The clock starts at the Unix epoch, so no fixture instant is a real date.
 */
import type { AmbientDeps, StoreScope } from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import {
  type FakeDecisionPoint,
  type FakeExec,
  type FakeLedger,
  type FakeModel,
  type FakeTurn,
  createFakeBudget,
  createFakeDecisionPoint,
  createFakeExec,
  createFakeLedger,
  createFakeModel,
  createFakeScorer,
  seededRandom,
  sequentialIds,
  steppedClock,
} from "./fakes.js";
import type { BareLoopConfig, LoopSeams } from "./loop.js";

export interface LoopFixtureOptions {
  readonly turns?: readonly FakeTurn[];
  readonly permit?: readonly CapabilityRequirement["kind"][];
  /** The run account's allocation (default eight model calls). */
  readonly allocation?: Readonly<Record<string, string>>;
  readonly seed?: number;
  /** Other ambient sources, for every fake and the loop alike (default: the epoch clock in 1 s steps, ids `fx-<n>`, `seed`). */
  readonly deps?: AmbientDeps;
}
export interface LoopFixture {
  readonly task: string;
  readonly config: BareLoopConfig;
  readonly seams: LoopSeams & {
    readonly model: FakeModel;
    readonly exec: FakeExec;
    readonly decisions: FakeDecisionPoint;
  };
  readonly ledger: FakeLedger;
  readonly deps: Required<AmbientDeps>;
}

export const DEFAULT_TURNS: readonly FakeTurn[] = [
  {
    text: "Greeting through the shell.",
    toolCalls: [{ name: "exec", args: { argv: ["echo", "hello"] } }],
  },
  { text: "It printed hello." },
];

export function createLoopFixture(options: LoopFixtureOptions = {}): LoopFixture {
  const deps = {
    clock: steppedClock(0, 1000),
    ids: sequentialIds("fx"),
    random: seededRandom(options.seed ?? 1),
    ...options.deps,
  };
  const scope: StoreScope = {
    deployment: "fixture",
    tenant: "fixture",
    store: "fixture",
    storeEpoch: 0,
  } as StoreScope;
  const run = { scope, run: "run-1" } as BareLoopConfig["run"];
  const account = { scope, id: "account-1" } as BareLoopConfig["account"];
  const ref = (schemaId: string, d: string) => ({
    schema: { id: schemaId, digest: `sha256:${d.repeat(64)}` as const },
    digest: `sha256:${d.repeat(64)}` as const,
  });
  const config: BareLoopConfig = {
    model: { endpoint: "fixture", model: "fake-model" },
    maxTokens: 256,
    run,
    account,
    principal: "principal-1",
    generation: {
      storeEpoch: 0,
      session: 1,
      placement: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1 as BareLoopConfig["generation"]["writer"],
      scopeFreeze: 0,
    },
    policy: ref("heniochos/testkit/fixture-policy@1", "a"),
    fence: { holder: "holder-1" as BareLoopConfig["fence"]["holder"], generation: 1 },
    case: ref("heniochos/testkit/fixture-case@1", "c"),
  };
  const ledger = createFakeLedger({ scope }, deps);
  const seams = {
    model: createFakeModel({ scope, turns: options.turns ?? DEFAULT_TURNS }, deps),
    sink: ledger.sink(run),
    reader: ledger,
    exec: createFakeExec({ placement: "placement-1", fence: config.fence }, deps),
    decisions: createFakeDecisionPoint({ permit: options.permit ?? ["exec"] }, deps),
    meter: createFakeBudget(
      { accounts: [{ account, allocation: options.allocation ?? { model_calls: "8" } }] },
      deps,
    ),
    scorer: createFakeScorer(
      {
        verdicts: { [config.case.digest]: { greeted: true } },
        scale: ref("heniochos/testkit/fixture-scale@1", "e"),
      },
      { ...deps, reader: ledger },
    ),
  };
  return { task: "Say hello through the shell.", config, seams, ledger, deps };
}
