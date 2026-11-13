# ADR-120: compose's C0 events and the plan artifact by digest, with the producer instance id (SD-052)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T26
- **Requirement ids:** REQ-KRN-207, REQ-KRN-218, REQ-KRN-232, REQ-SEC-335
- **Spec:** §4.2 (responsibility text; REQ-KRN-207, -218, -232; REQ-SEC-335); K7 §3.5, §3.8 and F6 (K7:1293, :1300, :1317); S6:1022; R2 §3.3 and §3.5; ADR-103, ADR-105, ADR-107, ADR-112

## Context

SD-052 is this ticket's: compose's C0 events, the plan stored as an artifact retrievable by digest, and the producer instance id. REQ-KRN-207 records `compose.plan.bound` before the first model call and has a resume rebuild from that digest, never from a newer plan. REQ-KRN-218's C0 slice keeps a run's plan for its lifetime, with new plans applying only to new runs. REQ-KRN-232 gives compose its own namespace with durable audit retention and has every event a component appends carry its instance id as `producer`. T12 owns the `compose.plan.bound` payload and `PlanBinding`, and T23 owns the header order and stated the kind. The kernel writes the header group (T51). No content store exists yet (T33), and `compose` may depend only on `contracts`. The stores limit a record to 64 KiB and a group to 64 events. The `EventSink` seam has no producer argument: the sink a part holds decides the producer.

## Decision

- **The plan artifact.** `createPlanBinder({}, { plans })` takes the host's `PlanStore`: `put({ planDigest, canonical })` returns the artifact's `ContentRef`, and `get(planDigest)` returns the stored canonical text. `bind(run, resolution)` checks that the resolution's digest is its plan's (else `plan_artifact_mismatch`), stores the plan's RFC 8785 text and returns the `BoundPlan`, a frozen copy that never freezes the caller's objects. Its `binding` is T22's binding with `plan` set to that reference, the value `RunHeader.plan` takes, so the ledger's header group records `compose.plan.bound` at seq 2 (T23's order). `planBoundDraft` gives the same draft to a hand-rolled loop writing its own header.
- **One plan per run.** A binder refuses `plan_already_bound` for a second, different plan for a run it bound or resumed. The same plan again returns the binding already made. Across processes the header is the binding of record: the ledger refuses `compose.plan.bound` outside a header group (`header_order`). C0 has no swap.
- **Resume.** `resume(run, recorded)` reads the text stored under the recorded digest. It recomputes the plan digest and refuses `plan_artifact_missing` or `plan_artifact_mismatch`. No API takes a newer plan for a resumed run.
- **The C0 events.** compose states three new kinds in `kind-fields.json` (audit, C0, durable) with bounded bodies, and `pnpm registry` derives their caps:
  - `compose.plan.resolved` (35,081 bytes): the run, the plan digest and artifact, `identified`, `researchOnly`, and the instance ids in plan order, at most `PLAN_INSTANCE_LIMIT` (256, in `contracts/compose`). Each instance's slot, kind, version, digests and placement are in the referenced artifact, and each `compose.component.placed` names its slot and placement, so the body stays well under a store's per-record limit.
  - `compose.component.placed` (954 bytes): the instance, its slot and its placement. A C0 placement has no host or host-protocol version.
  - `compose.component.failed` (1,094 bytes): the instance and slot, the phase (`create`, `start`, `call`, `stop`), the reason (`threw` or `rejected`), the error's type name (never its message), the slot's criticality, and the consequence.
  - `compose.plan.bound` stays T23's statement.
- **Producers.** compose's own events go through `sinks.compose`, under compose's producer. A component that needs `sink` is handed `sinks.component(instance)`, the host's sink for that instance's producer, and never the run's own sink. `componentProducer(instance, part)` gives that producer `{ part, instance, version }`. Without sinks, nothing is recorded, and an assembly whose component needs `sink` is refused. compose appends its events in groups of at most 32.
- **No in-run load.** This is REQ-SEC-335's C0 slice. compose contains no dynamic import, `require`, `eval`, `Function` constructor or `vm`. An assembly reads the host's components once, and only the bound plan's instances are created. A component registered later never reaches a running assembly. A model-authored component never takes effect in its authoring run (T22).

## Consequences

- The plan is retrievable by digest wherever the host's plan store keeps it. The composed run's store is T33's content store, behind an adapter that satisfies `PlanStore`.
- Trace and web consumers read an instance's details from the plan artifact. `compose.plan.resolved` names the instances only by id.
- A plan above 256 instances is refused at assembly (`plan_too_large`, ADR-121). K7 §3.10 expects tens of components.
- The binder's one-plan rule is per process. The ledger's header rule holds across processes.
- `contracts` moves to 0.11.0 (with ADR-121's change), with every peer range, `CONTRACTS_MAJOR` and the reference-part literal (ADR-052).

## Alternatives considered

- **Instance details in `compose.plan.resolved`.** A slot key and a kind each bound only by `maxLength` count six bytes a character. 256 full instances derive a 787 KB cap, over the stores' 64 KiB record limit. Ids by reference keep the event small and the artifact authoritative.
- **compose stamping the producer itself.** An `EventDraft` carries no producer. Only the host, which holds the ledger writer, can append under a producer. The census checks that it did (ADR-123).
- **A content-store seam in `contracts`.** The content store and its keyed digests are T33's. A one-method port in compose avoids a second declaration site before T33 lands.

## Revisit trigger

Reopen when T33's content store lands, if its seam cannot back `PlanStore` without an adapter. Reopen when T51 writes the header group, if it needs the binding in another shape. Reopen when C1's blue/green swap (`compose.swap.*`) or the definition events land. Reopen if a plan needs more than `PLAN_INSTANCE_LIMIT` instances.
