# ADR-198: The instruction set record, the five instruction kinds it states, and the source configuration

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T53
- **Requirement ids:** REQ-KRN-701, REQ-KRN-713, REQ-KRN-719, REQ-POS-1406, REQ-SCOPE-206
- **Spec:** §9.2; K5 §3.2–§3.3 (K5:130–170) and the row anchors K5:565, :577, :583; X1r1 canonical-event-registry.csv:3222–3267; SD-134 (T12), ADR-043, ADR-056, ADR-105

## Context

T53 binds an ordered instruction manifest into the source configuration and every run (REQ-KRN-701), and records which `AGENTS.md` files a run loaded (REQ-SCOPE-206) and each change pending the next run (REQ-KRN-705). The coordinator's START said the registry has no `instructions.*` kind, which is true of the plural prefix. The registry does hold six kinds with the singular prefix `instruction` and owner `instructions`: `instruction.discovered`, `.selected`, `.revealed`, `.change_observed`, `.suppressed` and `.refused` (X1r1 canonical-event-registry.csv:3222–3267, from K5 §3.3). Every field was `unknown`, so a real store refused all six.

T12's `InstructionItem` (`heniochos/instruction-item@1`) is K5's `InstructionSource`, but it has no trust member. K5 makes the content a labelled reference, and T13's `FlowLabel` is stored only encrypted. The glossary bans a bare "manifest", so K5's own name for the record, `InstructionSet`, is the one used here. `memory.*` kinds are owned by `memory`, and `skill.*` kinds by `skills`. Neither owner names a package in package-graph.csv, so at C0 there is no memory owner.

## Decision

1. **The record.** `contracts` 0.26.4 registers `heniochos/instruction-set@1` (`InstructionSet`), an additive change. Each entry is T12's `InstructionItem` with its `origin` (`repository` or `principal`), its trust (the label's `integrity`) and the label itself as captured content. The record also carries the profile, the workspace decision seen at compile and every compile-time version binding (`subject`, `channel`, `version`). `InstructionItemSchema` became a factory with no schema change, so the set composes it.
2. **Identities.** A source's id is `src-` plus 32 hex digits of its captured path's keyed digest. Its version is the sha256 of its path and content commitments, with schema `heniochos/instruction-item@1`. Neither is a fingerprint of plaintext. Explicit principal guidance has root `principal`, which no workspace root may use.
3. **The kinds T53 states.** Five kinds are stated through `tooling/registry/kind-fields.json`, each with a bounded body:
   - `instruction.discovered` (`heniochos/instruction/discovered@1`, replay, 59,062 bytes) carries the set digest, the stored set as content, every loaded or excluded file by id, version and state, and the version bindings. It is the record of the files loaded (REQ-SCOPE-206) and the run's half of AC1.
   - `instruction.change_observed` (audit, 1,116 bytes) is the pending-next-run record (REQ-KRN-705).
   - `instruction.suppressed` (replay, 337 bytes) records a revocation, expiry or erasure.
   - `instruction.selected` (audit, 24,526 bytes) is one action's applicability receipt, with targets by index because paths are content.
   - `instruction.revealed` (replay, 1,180 bytes) has the same members as T13's `InstructionReveal`, bounded.

   `instruction.refused` stays unstated. Refusals are returned typed, and no C0 consumer reads a recorded one.
4. **The source configuration.** `sourceConfiguration(bound)` is `{ set: <digest> }`, the knob value of the `instructions/source@1` instance (`INSTRUCTIONS_SLOT`). The set digest is therefore in the component's configuration digest and the plan identity (REQ-KRN-719), and the same digest is `instruction.discovered.set`. T53 declares no component: the composition places the instance (T94).
5. **Owners.** Working context (`context`), procedural skills (`skills`) and instructions (`instructions`) are distinct owners. They share only `contracts` references (content references, digests and labels), and none of them is a memory owner at C0 (REQ-KRN-713's C0 slice). A surface test holds this.

## Consequences

- A real store admits all five drafts. `ledger`'s append test now accepts a conforming draft of each one under producer `instructions`. That test reads each kind's owner from the registry instead of its prefix, which is the same owner for every kind that landed before.
- The stored set is captured content. A resume reads it back and checks it against the recorded digest (ADR-199).
- The deviations from K5's sketch, for REC.2:
  - `VersionRef` is an immutable reference over keyed commitments.
  - The label travels as content, with `integrity` beside it.
  - Readers are `unknown` until `authority` binds labels (T70).
  - The native profile is an inert pinned record (`heniochos/instructions/profile@1`).

## Alternatives considered

- **Adding a `trust` member to `InstructionItem`.** It changes a landed schema's printed members. A new record that composes the item is additive.
- **Carrying the whole set inline in `instruction.discovered`.** At the K5 caps (64 files, 4 content references each) it exceeds the 65,536-byte record limit. The set is stored as content and named by digest, as `compose.plan.bound` stores its plan.
- **Recording the loaded files in `compose.plan.bound`'s bindings.** That body is `compose`'s. A registered `instructions`-owned kind exists for exactly this.

## Revisit trigger

T81 adds the skills index to the set, or T80's trust admission needs `instruction.refused` recorded, or a composition places the `instructions/source@1` instance with knobs other than the set digest.
