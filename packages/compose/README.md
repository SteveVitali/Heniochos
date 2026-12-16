# @heniochos/compose

The composer turns a plan built in code into a canonical, identified resolved plan, binds it to a
run by digest, and assembles its components for the run. Its first slices are resolution (typed
slots, declared ordering, plan identity and placement by trust) and assembly (the plan bound before
the first model call, all-or-nothing assembly with guarded calls and reverse teardown, compose's own
events, the execution envelope resolved through an injected resolver, and the composition census).
Its third slice makes plans data only: every knob is declared and set within its schema, executables
are argv data, and a credential value anywhere in a plan is refused at compile. Definition documents
come at C1. The one dependency is `@heniochos/contracts`, and nothing runs at import.

This package contains no third-party proprietary material.

## A plan built in code

A `CodePlan` lists its base components in document order, then an ordered stack of overlays, the
records of its bound seams (`bindings`) and the facts recorded beside its digest. A component is its
declaration from `@heniochos/contracts/compose`, its code digest when the host knows it, the slot it
fills and the knob values set. Resolving runs no component code.

- **Slots.** A component fills one slot of the catalogue in `contracts`, named by a key of the form
  `<part>/<name>@<major>`. A bare string, an unknown slot or another major of the slot's contract is
  refused. A slot takes at most its cardinality, and a native plan fills every slot that has no
  default. An observer takes no run seam, fills only observer slots and never sits on a call path.
- **Run seams.** The event sink, decision point, budget meter and execution envelope, effect gate,
  exec handle and model client are bound in `bindings`, never slots. A slot key, component kind or
  instance name that names one where a slot filler, an ordering target or an exclusion belongs is
  refused.
- **Ordering.** A component declares `position`, `wraps`, `wrappedBy` and `requires`. Chains sort
  outermost first, and creation order puts a component after every kind it requires. Document
  order only breaks ties. A cycle, a missing `requires` target and a duplicate instance name are
  refused, each with its path.
- **Overlays.** An overlay's components replace the same-named component in place, in the same
  slot, or join the plan; its exclusions then remove components by name. A name is the component's
  kind unless the plan gives it one.
- **The loop's bound.** A native plan whose only enforced budget dimension is a recursion count is
  refused.

## Identity

Each instance id is the digest of the component's kind, code digest, slot key with its major,
configuration digest (every declared knob, its default applied) and ordinal in its slot. The plan
digest is the canonical digest of the plan's behaviour projection. It covers component code and
configuration, the slots and chain order, the model reference and adapter identity, the whole
resolved execution envelope, the effect policy, the authority policy, the sandbox configuration,
the workspace and the profile, and the overlay stack. Annotations, descriptions and task input are
not in the plan. Price tables, capability snapshots and a hosted participant's reported version are
recorded beside the digest and never move it. A plan with a component that has no code digest
compiles with `identified: false`; it still runs and is recorded.

`toPlan(plan, options)` compiles any expressible plan, reporting every problem at once. It checks no
placement.

## The execution envelope

`bindings.envelope` is either a resolved execution envelope or, as `RunSettings` carries it, a
profile with per-field overrides. Compiling resolves the second form through the resolver the host
injects as `resolveEnvelope` (the `budget` part's, which `compose` never imports), and every budget
dimension must then be a number or `not-enforced`. `checkEffectiveExecutionEnvelope` is admission's
check: a top-level run's recorded effective execution envelope equals its plan's, and a child's equals
`childExecutionEnvelope(plan, carve)`, the per-dimension minimum of the plan's bound and the carve.
Anything else is refused `definition_invalid`.

## Placement

`resolvePlan(plan, context)` compiles the plan for one run, then checks every placement against the
context's trust facts. A placement is refused, never moved:
- first-party code (its digest listed by an installed Heniochos release) and the host's own code may
  run in process;
- any other package needs an active `heniochos/admission@1` record whose installed digest equals the
  code's and whose store scope is the run's. `in-process` also needs the admission's `tcb`
  statement. A failure is `trust/not_admitted`, `trust/digest_mismatch`, `trust/revoked` or
  `trust/scope`;
- with `resume: true` the placements of a recorded plan are revalidated, and a superseded admission
  still serves;
- a model-authored component is never placed in process and never takes effect in the run that
  authored it;
- C0 has no component host and no hosted participant, so a placement needing one is refused.

There is no compartment or other language-level placement class. A `vm` realm, a proxy or a
compartment never counts as a sandbox.

The admissions a resolution relied on are returned beside the plan, outside its digest.

## Binding a run's plan

`createPlanBinder({}, { plans })` takes the host's plan store. `bind(run, resolution)` stores the
plan's canonical text as a structural artifact, and the store returns the plan's structural ref: plain
`sha256:` over the text's UTF-8 bytes. It returns the binding the run header records as
`compose.plan.bound`, the first event after `ledger.run.created`. A run keeps its plan for its whole
lifetime: another plan for a bound run is refused `plan_already_bound`, and a changed plan applies
only to a new run. `resume(run, recorded)` reads the plan back by the digest the header recorded,
never a newer one, and refuses an absent artifact or one whose digest differs. `compose` loads no
code: a component reaches a run only as one the host passed to `assemble`.

## Assembly

`assemble(bound, { components, seams, sinks })` creates the plan's components from the host's
components, read once:
- before creating anything it refuses an instance with no component, another version, an unbound
  seam it needs, or a dependency cycle among the registrations;
- it creates in dependency order, all or nothing: when a `create` throws, every component already
  created is disposed, newest first, and the assembly is refused;
- each `create` returns its filler and its disposer, and `stop()` runs the disposers once,
  sequentially, in reverse creation order, recording one that throws and running the rest.

Every call into a filler is guarded. A throw or a rejected promise is recorded as
`compose.component.failed`: an observer is dropped and its calls return at once; a removable slot
degrades (its filler is dropped, and a chain passes its input on); a non-removable slot ends the run
with `failed/seam_fault` naming the slot, which the assembly's `outcome` holds. A component that
needs `sink` gets the host's sink for its own instance, so every event it appends names its instance
id as `producer`. `compose` appends `compose.plan.resolved` and one `compose.component.placed` per
instance before the assembly is returned, all with audit retention.

## The composition census

`runCensus(subject)` runs one fixture run of a composition and checks it: every bound run seam
received a call; every instance received a call and appended an event under its instance id, or
declares `silent` (which excuses the event, never an unused binding); its semantic oracle holds;
every registered part, tool, hook or surface entry has a production call site; and on the same run
each model call follows a budget call and the first exec call follows a decision and a durable
append. It then re-runs the composition once per bound slot and per bound seam with that binder
missing, and each mutant must fail. The LV-11 check `krn-224.composition-census` runs the census of
every published composition.

## Knobs

Every configurable field of a component is a `KnobSpec` in its declaration: a field name, a JSON
Schema 2020-12 document holding its bounds, a default that schema accepts, at least one observable
effect, the id of the effect test that flips it, an optional precondition and the optional
research-only mark. Compiling refuses `knob_undeclared` for a value set under no declared knob,
`knob_value_invalid` for a value outside its knob's schema, and `knob_spec_invalid` (or
`knob_duplicate`) for a knob declared other than as one `KnobSpec`. The only digest of a component's
knobs is its instance's `configDigest`, taken over every knob with its default applied.

A precondition is `slot:<slot key>` or `component:<kind>`. A knob the plan sets where its
precondition cannot hold is reported in the resolution's `dormant` list, never refused at C0. A plan
that sets a research-only knob away from its default is marked `researchOnly`; compiled with
`production: true`, which a production composition sets, it is refused `research_only_refused` at
that knob. `production` is compose's own knob, registered in `COMPOSE_KNOBS` and read only through
its reader.

A part registers each knob's reader (how its code reads the knob) and effect test beside its
declarations, as a `KnobRegistration` from `@heniochos/contracts/compose`, and reads its
configuration only through `readKnobs`. `knobParity` checks that the declarations and the readers
agree: it fails `knob_reader_missing`,
`knob_effect_test_missing` or `knob_reader_undeclared`, and each part's kit runs it beside its S4
effect tests.

## Plans are data

A plan holds no code: a function or other non-data value anywhere in it is refused `plan_not_data`.
An executable a component references (a validator's test command, a tool command, a hook or skill
script) is a knob whose effect is `exec-arguments`, and its value is argv data, a non-empty array of
non-empty strings. A shell string is refused `exec_not_argv`, in a set value or a default. The
resolution's `exec` list hands each one on as a `SandboxedExecRequest`, data for a `sandboxed-exec`
effect the run's `DecisionPoint` decides. `compose` has no exec path: it imports nothing that can
start a process.

Secrets appear only as reference names: the names in `bindings.secrets`, and any `secretRef` a knob
holds. Before anything is resolved, digested or stored, compiling matches every string in the plan,
member names included, against the credential-pattern set of `@heniochos/contracts`, and refuses a
match `credential_value` at its path. The issue names the pattern, never the value, so no plan
artifact, digest or `compose.*` event ever carries it. `credentialChecks`, a member of `CompileOptions`, plugs further
checks into the same scan, such as keyed fingerprints of registered secrets, and `credentialIssues`
runs the scan over any other data. A run resumed against a stored plan that was altered fails its
digest, `plan_artifact_mismatch`, before anything reads it.

## Conformance kit

`test/kit.ts` is compose's kit, run by testkit's `runStandalone` and by the LV-11 check
`krn-221.conformance-kits`. Its construction is the plan binder over a plan store, which refuses a
missing store. Its adoption compiles, binds and assembles a plan built in code and runs the plan's
model-request chain in the bare loop. S3 runs the resolution, assembly, knob, data-only and
credential cases, and S4 flips `production` and observes a research-only plan compiled, then refused.

## Example

[`examples/compose/plan.ts`](../../examples/compose/plan.ts) imports only public entry points. A
hand-rolled loop builds a plan in code from two declared components and an inline closure of its
own, resolves it for the run with its placements checked, and applies the plan's model-request
chain, in its sorted order, to every request:

```ts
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
```
