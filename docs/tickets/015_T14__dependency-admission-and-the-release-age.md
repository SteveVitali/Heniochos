# T14 — Dependency admission and the release-age floor

- **Sequence:** 15 of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T8, T11
- **Run:** `implement-spec spec=docs/tickets/015_T14__dependency-admission-and-the-release-age.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Build dependency admission as private build tooling, so that every third-party artifact the build adopts clears the release-age floor on authenticated evidence before it is used: exact pins and the complete target-specific closure with digests; release age computed from the authenticated publish instant (failing closed on missing, future or conflicting dates), with the floor-clear instant recorded and a newer in-floor version reported but not adopted; the pinned package manager with its floor and an independent evaluation of the frozen lock; Q-47 floor-exception and provenance-absence decision records; bounded read-only collectors kept apart from the offline wrapper over `evaluate(evidence, policy)`; and supply-chain decisions persisted as committed, content-addressed audit files, with confidential attachments refused at C0.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§13.2](../2_canonical_spec.md#s13-2): [REQ-DX-510](../2_canonical_spec.md#req-req-dx-510), [REQ-DX-511](../2_canonical_spec.md#req-req-dx-511), [REQ-PLAT-206](../2_canonical_spec.md#req-req-plat-206), [REQ-PLAT-207](../2_canonical_spec.md#req-req-plat-207), [REQ-PLAT-208](../2_canonical_spec.md#req-req-plat-208), [REQ-PLAT-210](../2_canonical_spec.md#req-req-plat-210), [REQ-PLAT-218](../2_canonical_spec.md#req-req-plat-218), [REQ-PLAT-219](../2_canonical_spec.md#req-req-plat-219), [REQ-PLAT-233](../2_canonical_spec.md#req-req-plat-233)
  - [§13.3](../2_canonical_spec.md#s13-3): [REQ-PLAT-615](../2_canonical_spec.md#req-req-plat-615)
  - [§15.2](../2_canonical_spec.md#s15-2): [REQ-ARCH-1105](../2_canonical_spec.md#req-req-arch-1105)
- **Spec sections:** [§13.2](../2_canonical_spec.md#s13-2) section text above its table (Q-6, Q-47, Q-35, Q22-2 A); [§15.2](../2_canonical_spec.md#s15-2) REQ-ARCH-1105's row and its risk line; [§13.3](../2_canonical_spec.md#s13-3) REQ-PLAT-615's row only.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L3:478, :479, :480, :482, :490, :491, :505 (`docs/design/L3_dependency_policy.md`)
  - L4:451 (`docs/research/L4_licence_governance_naming.md`)
  - U5:671, :672 (`docs/design/U5_distribution.md`)
  - X5:1207 (`docs/research/X5_risks_landscape_delta.md`)
  - L3 §4 Part B dependency admission, from L3:234 (`docs/design/L3_dependency_policy.md`)
  - S6 `VerificationEvidence`, `TrustPolicy` and `evaluate` (`docs/design/S6_supply_chain_trust.md`; read the evaluator contract section only)
- **Hand-off:** `docs/decomposition-prompt.md` [§7.7](../decomposition-prompt.md#standing-limits) (installs only under the floor; no network outside LV-11).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` for the OQ-06 and OQ-07 answers.
- **Earlier tickets:** T1 (SD-001; SD-002 the LV-11 check registry and check-result record; SD-004; the committed floor setting of REQ-PLAT-105); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026, `canonicalize`/`digest` for content addressing); T8 (SD-045 graph rules, which tell admission what the closure is); T11 (SD-037 the admission-subject and two-argument evaluator types).

## In scope — deliverables

1. **Closure and pins (SD-010).** `CandidateClosure` and `DependencyAdmission` schemas; exact direct pins and the complete target-specific runtime, build, dev, optional, peer, native and config closure with identities and digests. (REQ-PLAT-206, REQ-DX-510)
2. **Authenticated release age.** The floor of 604800 seconds applied to each artifact's authenticated publication or upload instant at admission time, failing closed on missing, future, unknown or contradictory evidence; the floor-clear instant recorded; a newer version still inside the floor reported and not adopted; the pinned package manager with its explicit 10080-minute floor and an independent evaluation of the frozen lock contents before any dependency executes and before release; every dependency artifact keeping these gates. (REQ-ARCH-1105, REQ-DX-510, REQ-PLAT-207, REQ-PLAT-208, REQ-PLAT-615)
3. **Q-47 and provenance-absence records (SD-012).** `SecurityFloorReview` and the floor-exception record, limited to an exact reviewed security-fix artifact bound to its version and digest, an independent advisory, release notes, integrity or signature checks, human review and unchanged provenance expectations; a provenance-absence decision kept distinct from it. (REQ-DX-511, REQ-PLAT-210, REQ-PLAT-615)
4. **Collectors and the offline wrapper (SD-011).** Bounded read-only collectors (registry and feed reads, run only on LV-11) separated from a deterministic offline wrapper that calls `evaluate(evidence, policy)` over an explicit instant, immutable evidence and a trusted policy digest, with distribution and user-extension policies kept separate; the wrapper and evaluator are private build tooling outside the product graph and census (OQ-06 A). (REQ-PLAT-218, REQ-PLAT-219)
5. **Audit persistence.** Supply-chain decisions and `DistributionEvidenceBundle` entries written as committed, immutable, content-addressed audit files by the build tooling; a confidential captured attachment is refused at C0 with a typed reason (OQ-07 #1). (REQ-PLAT-233)

## Out of scope

- The release-age setting itself and the toolchain archive verification: T1.
- Provenance expectations, registry signatures, malware and vulnerability feeds, install-execution policy: T15. Licence classification and notices: T16.
- Release collection, the release manifest and per-target SPDX: T112 (1b).
- The product `trust` part and its adoption of the evaluator: round 2. Ledger-recorded `supply_chain.*` events: not at C0 (OQ-07 #1).
- REQ-DX-510's and -511's C1 slices; REQ-PLAT-615's later-tier slice.
- Any network fetch in a test: tests use recorded fixtures; the live collectors run only in LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — For a fixture workspace, admission emits a `CandidateClosure` with exact pins and every closure category REQ-PLAT-206 and REQ-DX-510 name, each with identity and digest; dropping a transitive optional or config dependency from the fixture closure fails a completeness check. (REQ-PLAT-206, REQ-DX-510) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Against recorded registry fixtures, an artifact published 604799 s before the admission instant is refused, one at 604800 s is admitted with its floor-clear instant recorded, and a missing, future-dated or conflicting publish instant fails closed. (REQ-PLAT-207, REQ-ARCH-1105, REQ-DX-510) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — When a newer version is still inside the floor, the admission record reports it and keeps the admitted version. (REQ-ARCH-1105) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The package manager version is pinned and its floor is explicit; an independent evaluator over the frozen lock refuses a lock entry that fails the floor even when the package manager would install it, and runs before any dependency executes. (REQ-PLAT-208) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A Q-47 exception without any one of its required bindings (exact version and digest, independent advisory, release notes, integrity or signature check, human review, unchanged provenance expectations) is refused; a complete one admits exactly that artifact and nothing else; a provenance-absence decision is a distinct record type. (REQ-DX-511, REQ-PLAT-210, REQ-PLAT-615) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The offline wrapper is deterministic (same evidence, policy digest and instant give the same decision), performs no network or clock access (asserted), and keeps distribution and user-extension policies separate; collectors are bounded (a fixture over the bound is refused) and read-only. (REQ-PLAT-218, REQ-PLAT-219) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The wrapper, evaluator and collectors are outside the product package graph and composition census (T8's gate and T1's ADR); a check fails if a product package imports them. (REQ-PLAT-218) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Admission writes each decision as a committed audit file whose name is its content digest; rewriting one fails a check; a confidential attachment is refused with a typed reason and never written. (REQ-PLAT-233) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): every row here (REQ-ARCH-1105, REQ-DX-510, REQ-DX-511, REQ-PLAT-206, REQ-PLAT-207, REQ-PLAT-208, REQ-PLAT-210, REQ-PLAT-218, REQ-PLAT-219, REQ-PLAT-233, REQ-PLAT-615) is a CI row, closed on LV-11 over the composed build's real closure, with live registry reads, on the operator's runner (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — ADRs: OQ-06 A placement of the evaluator wrapper; OQ-07 #1 audit persistence and the C0 attachment refusal; one ADR per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1105
REQ-DX-510
REQ-DX-511
REQ-PLAT-206
REQ-PLAT-207
REQ-PLAT-208
REQ-PLAT-210
REQ-PLAT-218
REQ-PLAT-219
REQ-PLAT-233
REQ-PLAT-615

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (build tooling outside the graph and census), **live-first acceptance**, **secrets**, **confidentiality**, **out of scope** (no publication; installs only under the floor), **precedence and the settled-wording table** (Q-47 settles REQ-PLAT-112's exception wording); and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-010 `CandidateClosure`, `DependencyAdmission`, `SecurityFloorReview`, `DistributionEvidenceBundle` schemas and the `supply_chain.*` payload shapes; SD-011 bounded collectors versus the offline wrapper over `evaluate`; SD-012 the Q-47 floor-exception and provenance-absence records.
- **Shared decisions consumed:** SD-001, SD-002, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-045 (T8); SD-037 (T11).
- **Anchors to re-confirm at build time:** L3:478–505 and Part B; U5:671–672; X5:1207; L4:451; the S6 evaluator contract.
- **Open questions and gaps:**
  - OQ-06 (answered, A): the evaluator is private build tooling; round-2 `trust` adopts it as the one verifier. Settles gap MAP-PLAT G3. No spec change.
  - OQ-07 #1 (answered): decisions are committed, content-addressed audit files; confidential attachments are refused at C0. Settles gap MAP-PLAT G2.
  - Gap MAP-PLAT G11 (settled): REQ-PLAT-615 carries a G0 hook in Appendix A and closes on LV-11 here, not at the release gate.
  - Gap MAP-PLAT K3 (class 2): at 1,150 lines this is near the ceiling; if it overflows, the fallback seam is closure, age and Q-47 records (ARCH-1105, DX-510, -511, PLAT-207, -208, -210, -615) first, then collectors, wrapper and audit (PLAT-206, -218, -219, -233). Splitting is the coordinator's, through the plan.
  - Gap MAP-PLAT K6 (class 2, ordering): T14–T16 land before the first satellite (T27 `documents-yaml`, T45 `model-aisdk`).
