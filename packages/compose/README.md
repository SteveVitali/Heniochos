# @heniochos/compose

The composer turns a plan built in code into a canonical, identified resolved plan, binds it to a
run by digest, and assembles its components for the run. Its first slices are resolution (typed
slots, declared ordering, plan identity and placement by trust) and assembly (the plan bound before
the first model call, all-or-nothing assembly with guarded calls and reverse teardown, compose's own
events, the execution envelope resolved through an injected resolver, and the composition census).
Knobs and definition documents come next. The one dependency is `@heniochos/contracts`, and nothing
runs at import.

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
plan's canonical text as an artifact and returns the binding the run header records as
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
