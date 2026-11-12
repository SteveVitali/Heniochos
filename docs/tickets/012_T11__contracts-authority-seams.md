# T11 — contracts/authority seams

- **Sequence:** 12 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T9
- **Run:** `implement-spec spec=docs/tickets/012_T11__contracts-authority-seams.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1280 changed lines excl. generated/fixtures

## Goal

Declare in `contracts/authority` the seams the Authority plane is reached through, ahead of every compute and authority consumer: `DecisionPoint` with `DecisionContext` and the decision bodies, the `capability@2` vocabulary and the `heniochos/approval-continuation@4` schemas as adopted, the evidence origins with their detection mechanism, the two-argument trust-evaluator and admission-subject types (`admission@1`), the content, erasure-scope, freeze-epoch and alias types, the `Keystore` port, the content-release decision type, and the backend-neutral `SandboxProfile` shape. Types and schemas only; C0 slices only.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-203](../2_canonical_spec.md#req-req-arch-203), [REQ-ARCH-205](../2_canonical_spec.md#req-req-arch-205), [REQ-ARCH-206](../2_canonical_spec.md#req-req-arch-206), [REQ-ARCH-207](../2_canonical_spec.md#req-req-arch-207), [REQ-ARCH-208](../2_canonical_spec.md#req-req-arch-208), [REQ-ARCH-210](../2_canonical_spec.md#req-req-arch-210), [REQ-ARCH-211](../2_canonical_spec.md#req-req-arch-211)
- **Spec sections:** [§0.1](../2_canonical_spec.md#s0-1) items 1 and 2 (the approval contract and the ontology adopted by reference); [§2.5](../2_canonical_spec.md#s2-5) invariants 2 and 3 (current authority; encryption from the first write); [§2.8](../2_canonical_spec.md#s2-8) (complete mediation); [§8.0](../2_canonical_spec.md#s8-0) (threat model); [Appendix D.2](../2_canonical_spec.md#appx-d) (approval and capability vocabulary).
- **Adopted contract files** (read the type definitions only): `docs/design/X1r4_artifacts/approval-contract.md`, `docs/design/X1r4_artifacts/approval-event-overlays.csv`, `docs/design/X1r4_artifacts/qualified-value-overlays.csv`, `docs/design/X1r5_artifacts/precedence.json`.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - X1:877, :879, :880, :881, :882, :884, :885 (`docs/design/X1_ontology_convergence.md`)
  - X1 §4 authority, mediation and trust, X1:171–251 (with §4.1 the one pure trust evaluator); X1 §7 content, copying, disclosure and erasure, X1:424–478; XR-07, X1:656 (`docs/design/X1_ontology_convergence.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` for the OQ-06 answer.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026 including the `ContentRef` base); T6 (SD-158 census); T9 (run seam and receipt types the decision bodies reference).

## In scope — deliverables

1. **Decision seam (SD-035).** `DecisionPoint`, `DecisionContext` and the decision bodies; `capability@2` with its versioned candidate extensions, the rule that unsandboxed execution needs both `exec` and `sandbox.weaken`, and port exposure and selector-fill never inheriting outbound or header grants; the `approval-continuation@4` schemas carrying each C0 clause REQ-ARCH-205 states (the answer port kept private, typed submissions, residency apart from eligibility, revalidation after an answer, the once-retry's exact entitlement). (REQ-ARCH-206, REQ-ARCH-205)
2. **Evidence origins.** The three evidence origins with their detection mechanism, per-rule mechanism, placement grade, evidence layer and caveats retained, and no scalar safety score type. (REQ-ARCH-203)
3. **Trust evaluator and admission subjects (SD-037).** The two-argument evaluator signature, the wrapper that materializes the instant and freshness, held as operational state, and project and extension policy kept separate; discriminated executable and service subjects, superseded admitting pinned resume only, revocation distinct, and import evidence never current local authority (`admission@1`). The evaluator's C0 implementation is private build tooling (OQ-06 A, T14). (REQ-ARCH-207, REQ-ARCH-208)
4. **Content, erasure and keystore types (SD-036, SD-181).** `ContentRef`, erasure scope, the irreversible freeze epoch, the all-holder/effective-key proof shape, partial redaction under a shared key, protected roots marked for backup exclusion; the `Keystore` port; the content-release decision type (recipient-bound `plaintext:true` on an immutable selection); the alias and equality-manifest candidate types, with same-key rewrap confined to one shared erasure domain and no hash-chain rewrite. (REQ-ARCH-210, REQ-ARCH-211)
5. **SandboxProfile shape (SD-193).** The backend-neutral `SandboxProfile` type every sandbox backend and the authority compiler share.

## Out of scope

- The capability containment and exec-decomposition logic: T29. Policy, floor and grants: T30. `createAuthority` and compile: T49. `decide`: T55. Approval stages: T57, T58.
- The `Keystore` implementation and custody: T32, T50. The content store and first-write encryption: T33. The label type and joins: T13 (re-owned from this ticket; gap MAP-AUTH R8 predates that move).
- The trust evaluator's C0 implementation: T14 (OQ-06 A). `ExecHandle` and the accounting types: T10.
- The later slices (C1, C2) of every row here; REQ-ARCH-211 beyond its C0 slice, whose implementation choice stays gated.
- The live closures: LV-01 (T101, three cases; T121, all cases), LV-04 (T115, 1b), LV-08 HOST at GATE-LIVE-1 (T121).

## Acceptance criteria

- [ ] AC1 — `DecisionPoint`, `DecisionContext` and each decision body have one TypeBox source, generated schemas and a place in the `authority` subpath, and pass T6's census. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The `capability@2` schema accepts exactly the registered vocabulary; a fixture granting unsandboxed execution with `exec` but without `sandbox.weaken` is rejected; a port-exposure or selector-fill capability does not validate as inheriting an outbound or header grant. (REQ-ARCH-206) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The approval schemas equal the adopted `approval-continuation@4` body and overlays (a generated-versus-adopted comparison test); the answer port type is not exported publicly; submissions are typed; residency and eligibility are separate fields; a retry fixture that does not carry the exact origin entitlement fails validation. (REQ-ARCH-205) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Evidence-origin fixtures cover the three origins with mechanism, placement grade, layer and caveats; no type in the subpath carries a scalar safety score (API-report check). (REQ-ARCH-203) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — REQ-ARCH-207 and -208 property evidence: the evaluator type takes exactly two arguments and its wrapper type carries the instant and freshness; held is an operational-state value; project and extension policies are distinct types; executable and service subjects are discriminated; a superseded subject validates only for a pinned resume; revocation is its own value; an import-evidence value does not type-check as current local authority. Fixtures plus an API report over the composed build, listed as not live-verified. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Content and erasure fixtures: a freeze epoch cannot move backward (schema and guard); the proof shape requires every holder; a shared-key redaction is typed partial; protected roots carry the backup-exclusion marker; a content-release decision without a bound recipient or an immutable selection fails validation. (REQ-ARCH-210) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — REQ-ARCH-211 at its C0 slice (a refusal or unexercised path): the alias and equality-manifest types exist; a rewrap fixture across two erasure domains is rejected and no type admits a hash-chain rewrite; it closes at fixture-verified in round 1 and goes live in the round that exercises it. (REQ-ARCH-211) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The `SandboxProfile` shape names no backend, and both a macOS-shaped and a Linux-shaped fixture profile validate against it. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — These types join the `contracts` S0 cases. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-203 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1); REQ-ARCH-205 and -206 on LV-04 (T115, 1b); REQ-ARCH-210 on LV-08 HOST at GATE-LIVE-1 (T121), bound to the composed run's build and stores. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-203
REQ-ARCH-205
REQ-ARCH-206
REQ-ARCH-207
REQ-ARCH-208
REQ-ARCH-210
REQ-ARCH-211

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority; encryption from the first write; no bypass by acknowledgement), **reserved strings** (`capability@2`, `approval-continuation@4` exactly), **one ledger identity**, **live-first acceptance**, **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-035 `DecisionPoint`, `capability@2` and `approval-continuation@4` schemas; SD-036 content, erasure and `Keystore` port types; SD-037 admission-subject and evaluator types (`admission@1`); SD-181 the content-release decision type; SD-193 the backend-neutral `SandboxProfile` shape.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-158 (T6).
- **Anchors to re-confirm at build time:** X1:877–885; X1 §4, §7 and XR-07; the adopted approval contract files at the paths §0.1 gives.
- **Open questions and gaps:**
  - OQ-06 (answered, A): `evaluate(evidence, policy)` is private build tooling outside the product graph and census; round-2 `trust` adopts it. This ticket declares the contract type only; no spec change.
  - Gap MAP-MC R6 (settled): the `SandboxProfile` shape and `DecisionPoint` land here before T46–T49, T56, T59 and T61.
  - Gap MAP-AUTH R8 (settled): the label type and joins live in `contracts`; the plan re-owned them to T13.
  - Gap MAP-HAR G-CAP (settled): `capability@2` (XR-07, REQ-ARCH-206) and the registered `effect.class@1` spelling govern.
