# ADR-121: Assembly: `create` returns its disposer, all-or-nothing creation, LIFO teardown and guarded calls

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T26
- **Requirement ids:** REQ-KRN-219, REQ-POS-219, REQ-KRN-232
- **Spec:** §4.2 (REQ-KRN-219 as Amendment 1 re-placed it); §9.6 (REQ-POS-219); K7 §3.3, §3.6, §3.8 (K7:1294); P2:941; K1:337, :1038 (`failed/seam_fault`); ADR-064, ADR-109

## Context

REQ-KRN-219 says that "each `create` returns a disposer". T12 declared `Component<C>.create(config, deps): C` (ADR-064), from K7 §3.3's sketch, which returns the filler alone. K7 §3.6 says the same create "returns its own disposer". A disposer therefore has no typed home. The rest of REQ-KRN-219 also needs settling:
- what all or nothing means;
- how teardown runs;
- how a throw during a call is typed for each slot kind.

REQ-POS-219 adds revertible registration with LIFO undo and a typed refusal on dependency cycles. The `Assembly` interface (`slot`, `chain`, `stop`) is T12's and stays as it is.

## Decision

- **`create` returns its disposer.** `contracts/compose` adds `CreatedComponent<C> { value: C; dispose(): void | Promise<void> }`, and `Component<C>.create` returns it. This is a breaking change to a T12 seam that no component implements yet. `contracts` moves to 0.11.0 (ADR-052). A component with nothing to release returns a no-op disposer.
- **Before anything is created**, `assemble(bound, { components, seams, sinks })` reads the host's components once, by kind, and refuses with a typed reason:
  - `component_duplicate`, for two components of one kind;
  - `component_missing`, for an instance with no component;
  - `component_version_mismatch`, for a component at another version;
  - `component_slot_mismatch`, for a component that does not fill the instance's catalogue slot;
  - `seam_missing`, for a `needs` entry with no bound seam (or `sink` without sinks);
  - `dependency_cycle`, for a cycle in the registered declarations' `requires`;
  - `plan_too_large`, for more than `PLAN_INSTANCE_LIMIT` instances.
- **All or nothing.** Components are created in T22's stable creation order (`requires`, plan order breaking ties). If a `create` throws, returns no disposer, or gives a chain slot a filler that is not a stage function, it is recorded as `compose.component.failed` (phase `create`, consequence `refused`). Every component already created is then disposed, newest first, and the assembly is refused `create_failed` with the instance's path. When every create succeeds, `compose.plan.resolved` and one `compose.component.placed` per instance are appended before the assembly is returned. If that append fails, everything is disposed and the assembly is refused `events_unrecorded`.
- **Teardown.** `stop()` runs each disposer once, sequentially, in reverse creation order. A throw or rejection is recorded (phase `stop`, consequence `continued`) and the rest still run. A second `stop()` returns the first one's promise. A call into a filler after `stop()` throws `ContractViolation` `compose/assembly_stopped`, never reaching a disposed component. This is REQ-POS-219's revertible registration with sequential LIFO undo.
- **Guarded calls.** Every function a filler is, or exposes as a method, is called through the assembly. A proxy over an empty target fronts each object, so a frozen filler wraps without breaking a proxy invariant. A sync throw (`threw`) or a rejected promise (`rejected`) is recorded as `compose.component.failed` (phase `call`) and then handled by slot:
  - **Observer:** the call returns at once and is never awaited. A failure drops the observer (consequence `dropped`), so a hanging observer cannot block either.
  - **Removable slot:** the slot degrades (consequence `degraded`). The filler is dropped, so later calls go nowhere and `slot()` omits it. The failing call returns nothing, and a chain passes its input on to the next stage.
  - **Non-removable slot:** the run ends (consequence `run-ended`). The assembly's `state` becomes `failed`, its `outcome` is `{ kind: "failed", reason: "seam_fault", cause: "subject", seam: <slot key> }` (K1's typed seam fault), and the call throws `compose/component_failed`. The driver ends the run with `outcome`.
- **Chains.** A chain filler is a stage: it takes the input and returns the next one. `chain(key)` runs the slot's stages in their sorted order, outermost first, and with no stage it returns its input.
- **Decision slots** are non-removable. At C0 a throwing decision filler ends the run. Falling back to the owner's shipped default (K7 §3.8) needs that default, which compose does not hold. It is the owning binder's (T90).
- **Observability.** `RunAssembly` adds `run`, `binding`, `state`, `outcome`, `failures`, `creation` (instance ids in creation order) and `calls(instance)`, the guarded calls into each instance, which the census reads (ADR-123).

## Consequences

- REQ-KRN-219's branches hold over the public `assemble` API with fixture components, the seam HOST-09d observes from the packed tarballs at GATE-LIVE-1 (T118).
- Every component part (T52 to T54 and later) returns `{ value, dispose }` from `create`. A hand-rolled loop that calls `create` itself reads `.value`.
- A degraded removable filler's failing call returns `undefined`. A caller must treat a provider's missing contribution as none.
- A non-removable failure surfaces as a thrown `HeniochosError` and as the assembly's `outcome`. The run's terminal event remains the driver's to write.

## Alternatives considered

- **A disposer on the created value**, through `Symbol.asyncDispose` or a `dispose` method. ES2024's library and the portable declarations have no `Disposable` type, and a filler's own `dispose` method would be ambiguous.
- **A sibling `Component.dispose(value)`.** This keeps T12's signature, but the disposer is then not what `create` returns, which is what REQ-KRN-219 says.
- **Rethrowing a removable slot's failure to the caller.** This would make degrading depend on every caller catching, so the run would not reliably continue.

## Revisit trigger

Reopen when an owning part ships a decision default that compose should fall back to, or when a slot needs a degraded value other than none. Reopen when the C1 component host adds a `start` phase. Reopen when C1's hot swap (ADR-124) needs disposal outside teardown.
