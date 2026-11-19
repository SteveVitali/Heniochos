// Adopting `@heniochos/compose` in a hand-rolled loop: a plan built in code from two declared
// components and an inline closure of the host's own, resolved for the run with its placements
// checked, then applied as the loop's model-request chain in the plan's sorted order. The inline
// closure has no code digest, so the plan is `identified: false`: it still resolves and runs.
import type { Digest, JsonObject, RunRef } from "@heniochos/contracts";
import {
  type ComponentDeclaration,
  type ResolvedPlan,
  SLOT_KEYS,
} from "@heniochos/contracts/compose";
import type { ModelRequest } from "@heniochos/contracts/model";
import { type CodePlan, type PlanComponent, resolvePlan } from "@heniochos/compose";

type Interceptor = (request: ModelRequest) => ModelRequest;
const H = (c: string): Digest => `sha256:${c.repeat(64)}`;
const declare = (
  kind: ComponentDeclaration["kind"],
  slot: string,
  extra: Partial<ComponentDeclaration> = {},
): ComponentDeclaration => ({
  kind,
  version: "1.0.0",
  fills: [slot as ComponentDeclaration["fills"][number]],
  knobs: [],
  needs: [],
  emits: [],
  placement: "in-process",
  ...extra,
});
const text =
  (s: string): Interceptor =>
  (r) => ({ ...r, system: [...r.system, { type: "text", text: s }] });

/** The host's components: each declaration, and the factory the loop calls with the plan's resolved knobs. */
const COMPONENTS: readonly {
  readonly use: PlanComponent;
  readonly create: (knobs: JsonObject) => Interceptor;
}[] = [
  {
    use: {
      declaration: declare("@example/app#assemble", SLOT_KEYS.contextAssemble),
      origin: { kind: "application" },
    },
    create: () => (r) => r,
  },
  {
    use: {
      declaration: declare("@example/app#output", SLOT_KEYS.toolsOutput),
      origin: { kind: "application" },
    },
    create: () => (r) => r,
  },
  {
    use: {
      declaration: declare("@example/app#house", SLOT_KEYS.modelRequest, {
        ordering: { position: "innermost" },
      }),
      origin: { kind: "application" },
    },
    create: () => text("House rules apply."),
  },
  {
    use: {
      declaration: declare("@example/app#brevity", SLOT_KEYS.modelRequest, {
        knobs: [
          {
            name: "style",
            schema: { type: "string" },
            default: "Be brief.",
            effect: [{ observable: "model-request" }],
            effectTest: "app.brevity.style",
          },
        ],
      }),
      origin: { kind: "application" },
    },
    create: (knobs) => text(String(knobs["style"])),
  },
];

const BUDGET = {
  steps: 4,
  model_calls: 8,
  input_tokens: 100000,
  output_tokens: 10000,
  total_tokens: 110000,
  cost_usd: "not-enforced",
  turn_wall_ms: 60000,
  run_wall_ms: 300000,
  sandbox_ms: 60000,
  tool_calls: 8,
  spawns: 0,
  recursion_depth: 1,
  ledger_events: "not-enforced",
} as const;
const PLAN: CodePlan = {
  components: COMPONENTS.map((c) => c.use),
  bindings: {
    model: {
      ref: { endpoint: "fixture", model: "fake-model" },
      adapter: { kind: "@example/app#modelAdapter", version: "1.0.0", implDigest: H("1") },
    },
    authority: { policyDigest: H("2"), vocabulary: "heniochos/capability@2" },
    sandbox: { backend: "local", configDigest: H("3") },
    envelope: {
      profile: "example@1",
      budget: BUDGET,
      onExhausted: "end",
      guards: {
        maxConsecutiveMalformed: 3,
        maxConsecutiveToolErrors: 3,
        maxIdenticalToolErrors: 3,
        noProgressMs: 60000,
        maxParallelCalls: 1,
      },
      timeouts: {
        modelFirstChunkMs: 30000,
        modelCallMs: 60000,
        toolCallMs: 30000,
        stepMs: 120000,
        approvalDeadlineMs: 60000,
      },
      retry: {
        retryable: ["timeout"],
        maxAttempts: 1,
        backoff: { initialMs: 1000, factor: 2, capMs: 1000, jitter: false, honorRetryAfter: true },
      },
      validation: { maxRepairAttempts: 0 },
      steering: { maxQueued: 1, followUpWhenIdle: false },
      streamRecovery: "retry_step",
    },
    effects: { policyDigest: H("4") },
    secrets: [],
  },
};

/** The plan's model-request chain, outermost first, each interceptor created from its instance's resolved knobs. */
const chainOf = (plan: ResolvedPlan): Interceptor[] =>
  plan.instances
    .filter((i) => i.slot === SLOT_KEYS.modelRequest)
    .map((i) =>
      (
        COMPONENTS.find(
          (c) => c.use.declaration.kind === i.identity.kind,
        ) as (typeof COMPONENTS)[number]
      ).create(i.knobs as JsonObject),
    );

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop): every request passes through the resolved chain. */
export function adopt(): {
  readonly attach: {
    beforeModel(request: ModelRequest): Promise<ModelRequest>;
    onEnd(): Promise<void>;
  };
} {
  const run = {
    scope: { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 },
    run: "run-1",
  } as RunRef;
  const resolved = resolvePlan(PLAN, { run });
  if (!resolved.ok) {
    throw new Error("the example plan resolves");
  }
  const chain = chainOf(resolved.value.plan);
  let requests = 0;
  return {
    attach: {
      async beforeModel(request) {
        requests += 1;
        return chain.reduce((r, step) => step(r), request);
      },
      async onEnd() {
        if (resolved.value.plan.identified || requests === 0) {
          throw new Error("the unidentified plan resolved and ran its chain");
        }
      },
    },
  };
}
