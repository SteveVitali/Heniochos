# @heniochos/compose

The composer turns a plan built in code into a canonical, identified resolved plan. This is its
first slice, resolution: typed slots, declared ordering, plan identity and placement by trust.
Assembly, the `compose.plan.bound` record and the composition census come next, then knobs and
definition documents. The one dependency is `@heniochos/contracts`, and nothing runs at import.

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

`toPlan(plan)` compiles any expressible plan, reporting every problem at once. It checks no
placement.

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
