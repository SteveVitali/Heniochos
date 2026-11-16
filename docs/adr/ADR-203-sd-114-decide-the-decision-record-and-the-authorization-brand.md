# ADR-203: SD-114 — `decide`, the decision record and the `Authorization` brand

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T55
- **Requirement ids:** REQ-SEC-202, REQ-SEC-203, REQ-SEC-204, REQ-SEC-210, REQ-SEC-239, REQ-SEC-620, REQ-SEC-710, REQ-SCOPE-323 (shared decision SD-114; hand-offs D-T37-1, D-T29-4, D-T31-4, D-T30-4, D-T11-5)
- **Spec:** §8.1 (the reference monitor); §2.8; §2.5 invariant 2; S3 §4.1–§4.5, §4.7, §4.9–§4.12 (S3:771–1046); S3:1466–1468, :1475, :1494; S5:459; S7:678; A4:590; ADR-129, ADR-130, ADR-133, ADR-134, ADR-137, ADR-153, ADR-186

## Context

S3 §4.4 sketches `decide` as steps 0–9 and S3 §4.9 sketches `DecisionPoint`, `Authorization` and the enforcement points' refusals. Building them over the landed seams forces these choices:
- T11's `DecisionPoint` is async, and its `DecisionContext` has no budget, integrity, advisory, compensation or command member.
- A permit's `Authorization.decision` and a deny's `record` are `RecordRef`s. The decision's own record commits in CG-1 with its intent, and ADR-153 shows that no producer can name a record of its own group: its hash covers the store's commit id and time.
- The adopted v4 `DecisionBody` names its intent by `EventRef` (`target.intent`), for the same group. So the v4 body cannot be written for a CG-1 decision either.
- The registry's row for `authority.decision.recorded` (canonical-event-registry.csv:22) gives S3 §3.9's source body (S3:685) as its payload contract.

## Decision

1. **`decideEffect(input)`** is pure and total over four inputs: the `ProposedEffect`, the `DecisionContext`, the run's `GrantSetView` (with the floor it was bound over), and `DecideFacts`. The facts are the guard's exhausted dimension, the tool-result exposure history, an advisory risk input, a compensation's requirements and an exec command as given. The composition supplies them, and every decision records them.
   - **Steps.**
     - 0, the guard: any fault is a deny `monitor-fault`.
     - 1: requirements outside `capability@2` deny `unknown-kind` with the normaliser's code. An unknown class is `irreversible`.
     - 2: an empty list permits only a `pure` call (`no-requirement`, no lookup). Any other class with none denies `default-deny`, because K3 §3.5 rule 2 gives only pure tools an empty list.
     - 3, the floor; 4, an exhausted budget for anything but `budget.extend`; 5, a `reported` mediation, as `fidelity`.
     - 6: forbids, including exec forbids read through an opaque command. Then grants: the most restrictive mode of the matching grants. An unmatched requirement asks only when the bound set's default is `ask`, `approverEligibility` is not `unattended-deny` and `residency` is `attached`. Otherwise it is `default-deny`. A matched ask without both is `no-approver`.
     - 7: deny over ask over permit, with basis, rule and class from the first deciding requirement in canonical order.
     - 8, the class rules: a `compensable` call without a permitted compensation is decided as `irreversible`, an irreversible ask needs at least `principal`, and a `sandbox.weaken` ask needs `human-interactive`. That class is refused `presence_verifier_not_admitted` at C0 (SD-111). A `routine-reviewer` approves only `routine`.
     - 9: an irreversible or weakening permit is single-use, and one use of each finite matched grant is recorded as consumed.
   - **Advisory input.** REQ-SCOPE-323's advisory risk maps low to nothing, medium to `routine` and high to `principal`. It turns a permit into an ask of that class and raises an ask's class. It never lowers either, and a deny stays a deny.
   - **Offered scopes.** An ask offers `once`, `run` and `standing`. REQ-SEC-620's C0 branch withholds `once` from an egress ask, because round 1 has no durable single-use retry and origin binding (INJ-04t). A `once` selection mints no grant: the table refuses it `mint_scope_invalid`, and nothing is issued in its place.
   - **Integrity facts.** REQ-SEC-239's facts are `untrustedSinceTrustedInput` (T13's) and a label summary: the join and the count per level. Each decision records them, and no C0 rule reads them.
2. **`createDecisionPoint(config, deps)`** serves one run.
   - **Config:** `approvalDeadlineMs` (the bound envelope's) and `permitTtlMs`.
   - **Deps:** `grants` (`RunAuthority.view`), `bound` (`RunAuthority.bound`), and optionally `facts`, `requirements` (an ask's captured requirements) and `current` (the decision context a re-validation decides under).
   - **What it returns:** the `DecisionPoint`, the `AuthorizationGuard` (a new `contracts/authority` seam, with `AUTHORIZATION_REFUSALS`) and the gate's `DecisionDrafts`.
   - **The ask.** Its id, binding digest (S3 §4.7 rule 2) and deadline are derived from the recorded facts.
   - **Re-validation.** `revalidate` permits, with basis `revalidated`, only under a genuine authorization with the same digests and a permit from the current grant set. Otherwise it denies `revalidation-failed`, and without `current` it fails closed.
3. **The brand** is the point's minted record, keyed by effect.
   - **`verify`** is pure. It holds only for the minted facts and this effect's digests and generations.
   - **The guard's `use(ref, call)`.** It answers `absent` for no authorization and `forged` for none minted for that effect. It answers `mismatched` when the facts differ from the minted record, or from the call's run, effect or argument digest. A single-use authorization is consumed by its first use, and a second use is `reused`.
   - **Copies.** A structural copy of the minted facts is genuine, because it confers nothing more than what was minted.
4. **ADR-153's rule, settled.** `Authorization.decision` and a deny's `record` name the run's committed `authority.grants.bound` record, the admission whose grant set the decision rests on. The decision's own record is found by its effect ordinal in its group, which is what the census joins on.
5. **`authority.decision.recorded`** takes `authority`'s own bounded C0 body, `heniochos/authority/decision-recorded@1` (`DecisionRecorded`).
   - **Members.** It is S3 §3.9's source body: effect ordinal, origin, verdict, basis, decided class, requirement kinds, requirement and argument digests, grant-set version and digest, floor digest, grant ids, consumed ids, the deciding rule, the ask's approval, the deny's code and the advisory input. To these it adds the integrity facts, `monitorVersion`, `evaluatedAt` and `inputDigest`.
   - **Bounds.** Grant ids and consumed ids are each at most `DECISION_GRANT_LIMIT` = 128. It is a C0 cap sized so the body's derived bound, 43,336 bytes, fits one 65,536-byte store record; S7:273 allows 256 entries per set. `decide` refuses more as a recorded monitor fault, never a truncation. The rule ids are at most 1: S3 §4.4 step 7 takes the rule from the deciding requirement only.
   - **No requirements slot.** The requirements are re-derived from the intent's recorded tool and arguments by T54's pure `requirementsFor`, so the body holds only their digest and has no content slot.
   - **The weakening subject.** A weakening refusal is a second subject of the same body: a deny with its request kind, mode and the refusal's code (D-T31-4, ADR-137).
6. **`monitorVersion`** is `monitorVersionRecord()`: `MONITOR_VERSION_PARTS` (T29's vocabulary, containment and parser) plus `DECIDE_VERSION`, with their digest (D-T29-4).

## Consequences

- **Deviations for REC.2.**
  - `authority.decision.recorded`'s body is not the v4 `DecisionBody`, which approval-event-overlays.csv:7 makes its sole full body and ADR-134 kept. The v4 body's `target.intent` and `Authorization.decision` cannot be written in the intent's own group under this build's hash-bearing `RecordRef`.
  - The approval stages' v4 phase bodies face the same rule wherever they name a record of their own group (stage C's `marker`, stage A's self-reference). T57 and T58 settle them.
  - The requirement digest is the sha256 of the canonical requirement list, as the committed `requirementDigest` members type it, not S3 §4.4's keyed digest.
  - A non-pure call with no requirements is denied, where S3 §4.4 step 2 permits any empty list.
- **Consumption.** `decide` records the consumed ids. It does not decrement the table's use counts: C0 holds no finite grant until an approval stage mints one (T58), which then applies the consumption when the decision commits.
- **Wiring.** `decide` is not wired into the kernel here (T64). The point's `facts`, `requirements` and `current` deps are the composition's (T64, T94). An ask without its captured requirements records nothing, so the gate refuses it `decision_drafts_invalid`.
- **Versions.** `contracts` 0.26.6 is additive: new sources and exports, registered last, and two schemas edited under their ids. No peer range moves. `authority` 0.3.0 is breaking-sized, because `AUTHORITY_KINDS`' literal and `ADMISSION_SCHEMAS`' digest changed.
- AC4's `ExecHandle` and `EffectGate` halves are held without a new edge, by ADR-205's shared vectors.

## Alternatives considered

- **The v4 `DecisionBody`, bounded, for CG-1 decisions.** Its `target.intent` would have to name a record of its own group, which ADR-153 shows is impossible; a placeholder reference would be a fabricated fact.
- **Committing the intent in a group of its own before the decision.** This breaks CG-1's atomicity (R3 §3.3; S3 §4.10) and the overlay's "initial ask shares intent/request CG-1".
- **Making `Authorization.decision` optional.** It changes an existing declaration, which is a breaking `contracts` move for every peer range, and it would leave the permit naming nothing.
- **An object-identity brand** (a `WeakSet`). A structural copy, or any crossing of a process boundary, would read as forged, and `verify` could not tell a tampered copy from a forgery.

## Revisit trigger

- T64 wires `decide` into the kernel and supplies the facts.
- T57 or T58 needs a v4 phase body under this kind, or a store that can name a record of its own group.
- A C0 grant set needs more than 128 matched grants in one decision.
- T63's resume-time authority changes re-validation.
- S5 adds a rule over the integrity facts (C2).
