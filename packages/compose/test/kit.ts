// compose's conformance kit (SD-048; T27 deliverable 5; ADR-101, ADR-125). Its construction is the plan
// binder over a plan store with compose's own configuration, its `production` knob; its adoption
// resolves a plan built in code, binds and assembles it, and runs the plan's model-request chain in
// testkit's bare loop. S3 runs T22's resolution cases, T26's assembly cases and T27's knob,
// data-only and credential cases, and checks that every compose knob is registered with its reader
// and effect test. S4 flips `production` and observes a research-only plan compiled, then refused.
// CI-11a runs it from a transpiled copy, so it imports only public entry points (S1).
import type { JsonObject } from "@heniochos/contracts";
import {
  type Component,
  type ComponentDeclaration,
  SLOT_KEYS,
  knobParity,
} from "@heniochos/contracts/compose";
import type { ModelRequest } from "@heniochos/contracts/model";
import {
  COMPOSE_KNOBS,
  type CodePlan,
  type CompileOptions,
  type PlanBinderDeps,
  assemble,
  createPlanBinder,
  toPlan,
} from "@heniochos/compose";
import type { KitAdoption, KnobCase, Scenario, StandaloneKit } from "@heniochos/testkit";
import { ASSEMBLY_CASES, COMPOSE_CASES } from "./cases.js";
import { component, planStore, runLog } from "./fixtures/assembly.fixture.js";
import {
  ASSEMBLE,
  COMPACT,
  FIVE_KINDS,
  OUTPUT,
  RUN,
  declare,
  plan,
  use,
} from "./fixtures/plans.fixture.js";
import { KNOB_CASES } from "./knob-cases.js";

/** compose's configuration: its declared knobs, at their defaults. */
export type ComposeKitConfig = Required<Pick<CompileOptions, "production">>;
const CONFIG: ComposeKitConfig = { production: false };

/** An application stage for the model-request chain, configured by its `style` knob. */
const STYLE: ComponentDeclaration = declare("@example/app#style", SLOT_KEYS.modelRequest, {
  knobs: [
    {
      name: "style",
      schema: { type: "string", maxLength: 256 },
      default: "Be brief.",
      effect: [{ observable: "model-request" }],
      effectTest: "app.style.style",
    },
  ],
});
const styled: Component<(r: ModelRequest) => ModelRequest> = {
  declaration: STYLE,
  create: (config: JsonObject) => ({
    value: (r) => ({
      ...r,
      system: [...r.system, { type: "text", text: String(config.style as string) }],
    }),
    dispose: () => undefined,
  }),
};
const ADOPTED: CodePlan = plan([
  use(ASSEMBLE),
  use(OUTPUT),
  use(STYLE, { config: { style: "Answer in one line." }, origin: { kind: "application" } }),
]);

/** A hand-rolled loop adopts compose: the plan compiled, stored, bound and assembled, its chain run before every model call. */
async function adopt(): Promise<KitAdoption> {
  const compiled = toPlan(ADOPTED);
  if (!compiled.ok) {
    throw new Error("the kit's plan compiles");
  }
  const bound = await createPlanBinder({}, { plans: planStore() }).bind(RUN, compiled.value);
  if (!bound.ok) {
    throw new Error("the kit's plan binds");
  }
  const assembled = await assemble(bound.value, {
    components: [component(ASSEMBLE, []), component(OUTPUT, []), styled as Component<unknown>],
    seams: {},
    sinks: runLog().sinks,
  });
  if (!assembled.ok) {
    throw new Error("the kit's plan assembles");
  }
  const chain = assembled.value.chain<ModelRequest, ModelRequest>(SLOT_KEYS.modelRequest);
  return {
    attach: { beforeModel: (request) => chain(request) },
    dispose: () => assembled.value.stop(),
  };
}

/** Every compose knob is registered: parity holds, and each is the kit's configuration with its S4 case. */
const REGISTERED: Scenario = {
  id: "registers-its-knobs",
  run: async () => [
    {
      name: "every compose knob has a registered reader and an effect test",
      holds: knobParity(COMPOSE_KNOBS).length === 0,
    },
    {
      name: "the kit configures exactly the declared knobs, at their defaults",
      holds:
        COMPOSE_KNOBS.knobs.every((k) => (CONFIG as unknown as JsonObject)[k.name] === k.default) &&
        Object.keys(CONFIG).length === COMPOSE_KNOBS.knobs.length,
    },
    {
      name: "each knob's effect test is an S4 case of this kit",
      holds: COMPOSE_KNOBS.knobs.every(
        (k) =>
          COMPOSE_KNOBS.effectTests.includes(k.effectTest) && KNOBS.some((c) => c.name === k.name),
      ),
    },
  ],
};

/** S4: `production` flips a research-only plan from compiled to refused. */
const KNOBS: readonly KnobCase[] = [
  {
    name: "production",
    values: [false, true],
    observe: async (_ctx, value) =>
      ((r) => (r.ok ? "compiled" : r.error.map((i) => i.code).join()))(
        toPlan(plan([...FIVE_KINDS, use(COMPACT, { config: { aggressive: true } })]), {
          production: value === true,
        }),
      ),
  },
];

export const kit: StandaloneKit<ComposeKitConfig, PlanBinderDeps> = {
  part: "compose",
  tier: "C0",
  config: CONFIG,
  deps: () => ({ plans: planStore() }),
  construct: (config, deps) => ({
    binder: createPlanBinder({}, deps),
    compile: (source: CodePlan) => toPlan(source, config),
  }),
  required: { config: [], seams: ["plans"] },
  adopt,
  scenarios: [...COMPOSE_CASES, ...ASSEMBLY_CASES, ...KNOB_CASES, REGISTERED],
  knobs: KNOBS,
};
