# ADR-109: The code-built plan, its slots and ordering, and the bound run seams

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T22
- **Requirement ids:** REQ-KRN-202, REQ-KRN-203, REQ-KRN-220, REQ-POS-500, REQ-POS-512
- **Spec:** §4.2; §2.4 invariants 2, 3 and 5; K7 §3.3, §3.4, §3.6, §5.5 and §5.7, F5 (K7:1290, :1291, :1295), P5:703, :715; ADR-064

## Context

At C0, definitions are built in code: the document loader is C1. `compose` needs a code-built input that a hand-rolled host, the `sdk` compositions (T94) and T26's assembly can all write. It must carry typed slots, declared ordering, overlays (REQ-KRN-205 digests the overlay stack, and REQ-KRN-220 refuses an overlay that touches a run seam), and REQ-POS-512's named stack. K7 sketches `ComponentRegistry` and document overlays, both C1.

## Decision

- **`CodePlan`.** Base `components` in document order, then ordered `overlays`, then `bindings` (the bound seams' records, exactly as `plan@1` holds them), an optional `hosted` record, `beside` (price-table and capability digests) and editor `description` and `annotations`. A `PlanComponent` is a declaration from `contracts/compose` plus the host's facts: its code digest, instance name (its kind by default), slot, set knob values, requested placement and origin. It carries no factory, so resolving runs no component code and imports nothing.
- **Overlays.** An overlay's components replace the same-named component in place, in the same slot (`replace_slot_mismatch` otherwise), or join at the end. Its exclusions then remove components by name. An exclusion naming nothing is `exclude_unknown`, and one naming a component of a non-removable slot is `exclude_non_removable`. K7's `set`, `add` with `before` and `after`, and `when` selectors are C1 document overlays (REQ-KRN-214).
- **Slots.** A component fills one catalogue slot (`SLOT_CATALOGUE`), by its `slot` or its declaration's only `fills` entry. The codes are:
  - `slot_key_bare`: a key outside `<part>/<name>@<major>`;
  - `slot_unknown`: a key the catalogue lacks;
  - `slot_major_mismatch`: another major of a catalogue slot;
  - `slot_ambiguous` and `slot_not_declared`: the slot is not named or not declared;
  - `slot_cardinality`: past a slot's maximum;
  - `slot_unfilled`: a native plan leaving empty a slot with neither filler nor default (`context/assemble@1`, `tools/output@1`). A decision slot's `owner-default` and the control strategy's default kind need no filler. A hosted plan's harness is foreign, so the native minimums do not apply.
- **Observers.** An observer takes no run seam and fills only observer slots (`observer_alters_control_flow`). It declares no `position`, `wraps` or `wrappedBy`, so it never sits on a call path the run would wait on (`observer_blocks`). It may declare `requires`. Dropping a hanging or throwing observer at run time is T26's assembly.
- **Run seams.** A run seam is named by its `RunEnv` member (`RUN_SEAM_NAMES`), `envelope`, or its seam's own name in kebab case (`event-sink`, `decision-point`, `budget-meter`, `execution-envelope`, `effect-gate`, `checkpoint`, `exec-handle`, `model-client`, `spawner`). The name is read from a slot key's name segment, a component kind's export or an instance name. Where a slot filler belongs, it is `run_seam_slotted`; in an exclusion, `run_seam_removed`; in `wraps`, `run_seam_wrapped`; in `wrappedBy` or `requires`, `run_seam_reordered`.
- **Ordering.** A chain runs outermost first: `outermost` precedes every other member, `innermost` follows every other, `wraps` puts a component outside each named kind and `wrappedBy` inside it. Creation order puts a component after every kind it `requires`. Both sorts are Kahn's, taking the earliest ready component in document order, or plan order for creation, so order only breaks ties. A cycle names each member's `ordering` path (`ordering_cycle`), and a `requires` target absent from the plan is `requires_missing`. Two components with one instance name are `duplicate_instance`: the instance id REQ-KRN-203 means is the definition's name, since derived ids differ by ordinal. The plan lists slots in catalogue order, with chains sorted and other slots in document order, and `PlanResolution.creation` gives creation order.
- **The loop's bound.** A native plan whose only enforced budget dimension is `recursion_depth` is refused `recursion_only_bound` (REQ-POS-512's second clause).
- **Issues** are `contracts`' `Issue` with a closed code list (`COMPOSE_ISSUE_CODES`), a path into the `CodePlan`, and a message that names the rule, never a value. Every problem in a phase is reported together.

## Consequences

- T26 assembles from a `PlanResolution` and the host's factories, keyed by kind; T94's default compositions are base components that a user's overlay replaces by name.
- A component kind whose export is named after a run seam (for example `#model`) is refused. That keeps the seam names unambiguous, at the cost of those export names.

## Alternatives considered

- **K7's `ComponentRegistry` and `compile(doc, reg)` at C0.** The registry and documents are C1. The code-built source carries what the registry would resolve.
- **No seam names, only unknown slots.** A run seam named as a slot would be a generic `slot_unknown`, and an exclusion or ordering target naming one would pass silently.
- **Sorting providers canonically.** The order of tool groups and instruction sources reaches the model, so it is behaviour, and it stays in document order.

## Revisit trigger

The C1 document loader and `ComponentRegistry` land; a C1 slot joins the catalogue; the kernel (T51) needs a placement-time or ordering rule this lacks; or a seam name collides with a needed export name.
