# T58 — Approval stages B and C

- **Sequence:** 59 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T57
- **Run:** `implement-spec spec=docs/tickets/059_T58__approval-stages-b-and-c.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1240 changed lines excl. generated/fixtures

## Goal

Build approval stages B and C for C0. `Selection` and `Issued` turn a valid answer into an authorization that commits atomically in the scope's one transactional store. A `run` or `standing` answer mints a grant carved out of the matched `ask` grant and never widened. Stage C commits inside the dispatch marker's transaction through T37's hook, and the grants, floor, forbids, arguments, fidelity, budgets and enforcement are re-validated after approval and at dispatch. Effect arguments are sealed, and a prepared permit is invalidated on any change. Under OQ-09, standing grants are minted and recorded in the minting run, and cross-run import is refused with `standing-import-unavailable`.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-1008](../2_canonical_spec.md#req-req-arch-1008)
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-HST-219](../2_canonical_spec.md#req-req-hst-219), [REQ-POS-519](../2_canonical_spec.md#req-req-pos-519), [REQ-RUN-623](../2_canonical_spec.md#req-req-run-623), [REQ-SEC-220](../2_canonical_spec.md#req-req-sec-220), [REQ-SEC-613](../2_canonical_spec.md#req-req-sec-613), [REQ-SEC-618](../2_canonical_spec.md#req-req-sec-618), [REQ-SEC-714](../2_canonical_spec.md#req-req-sec-714)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (selection, issuance, the grant mint and stage C); [§2.10](../2_canonical_spec.md#s2-10) ADR-06 (stage C in the marker transaction); [§2.6](../2_canonical_spec.md#s2-6) (one transactional store per scope, Q22-5 A).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - H2:556 (`docs/design/H2_being_hosted.md`)
  - P5:722 (`docs/research/P5_batteries_harness_libraries.md`)
  - R5:790 (`docs/design/R5_scheduling_triggers.md`)
  - S3:1484 (`docs/design/S3_authority_capabilities.md`)
  - S5:463 (`docs/design/S5_injection_ifc.md`)
  - S7:671, :676 (`docs/design/S7_approvals_policy.md`)
  - X3r1:1229 (`docs/design/X3r1_readout_repair.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T29 (SD-104: `contains` and normal forms); T30 (SD-108, SD-109: the grant table, the authority kinds); T37 (SD-068, SD-196: the EffectGate and the marker-transaction hook); T55 (SD-114: `decide` and `Authorization`); T57 (SD-117: the approval record, `bindingDigest`, eligibility, operation dedupe).

## In scope — deliverables

1. **Selection and issuance (SD-118).** `Selection` and `Issued`; answer-to-authorization issuance committing atomically in the scope's one transactional store, the durable-continuation alternative not built; answers binding the original request and the current eligible principal, never deriving permission from an inbox message or wake signal. (REQ-HST-219, REQ-RUN-623)
2. **The grant mint with its carve.** The mint for a `run` or `standing` answer, with the scope bounds and the carve REQ-SEC-220 fixes; once, run and finite expiring standing grants distinguished and never silently widened; standing approvals narrower than a bare tool name (tool identity with version or digest, plus an argument pattern) and recorded with that scope. (REQ-SEC-220, REQ-SEC-618, REQ-POS-519)
3. **Standing grants at C0 (OQ-09).** Standing grants minted and recorded in the minting run's authority stream; a receiving run's `authority.grants.bound` header group committing once, atomically, before its first intent and any C, with digests authenticated by `authority`; cross-run import refused with `standing-import-unavailable`. (REQ-ARCH-1008, REQ-SEC-220)
4. **Stage C in the marker transaction (SD-078).** C committed through T37's SD-196 hook in the same transaction as the dispatch marker (ADR-06).
5. **Re-validation and sealing.** After approval and at dispatch, re-validation of the current grants, floor, forbids, arguments, fidelity, budgets and enforcement (the revalidation set, SD-118); normalized effect arguments sealed, and a prepared permit invalidated when arguments, source selection, destination or policy generation change. (REQ-SEC-613, REQ-SEC-714, REQ-RUN-623)
6. Authority kit cases for T74's kit.

## Out of scope

- Stage A (the pending request, classes, answers, races, dedupe): T57. The privileged answer handle, `ApprovalView` and policy authoring: T62. Resume-time revalidation and rehydration: T63.
- The EffectGate and the hook itself: T37. `decide`: T55. The grant table and floor: T30.
- Later slices: cross-run standing-grant import (round 2; OQ-09), and the C1 slices of REQ-RUN-623, REQ-SEC-220 and -618 (hand-off §5.1).
- The live closures: LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — Issuance writes `Selection` and `Issued` in one transaction (a kill between them leaves neither); an answer cannot be issued against a principal no longer eligible; a wake signal or inbox message with no answer issues nothing. (REQ-HST-219, REQ-RUN-623) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A `run` answer's minted grant lies between the request scope and the `ask` grant's scope (property test over generated scopes) and is carved out of the `ask` grant; a `once` answer mints no reusable grant; a standing grant without a version or digest and an argument pattern is refused; no answer yields a scope wider than the one selected. (REQ-SEC-220, REQ-SEC-618, REQ-POS-519) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A standing grant is recorded in the minting run's authority stream; a new run on the same store that would reload it is refused with `standing-import-unavailable`; a receiving run's `authority.grants.bound` commits once, before its first intent and any C, and a tampered digest is refused. (REQ-ARCH-1008, REQ-SEC-220) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Stage C commits in the marker's transaction through the SD-196 hook; a forced failure leaves neither C nor the marker. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — After approval and again at dispatch, changing each element of the revalidation set in turn (grant, floor, forbid, argument, fidelity, budget, enforcement) denies the dispatch; a prepared permit is invalidated when arguments, source selection, destination or policy generation change. (REQ-SEC-613, REQ-SEC-714) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-1008, REQ-POS-519, REQ-SEC-220 and -618 on LV-04 (T115, 1b); REQ-HST-219 and REQ-RUN-623 on LV-04 at GATE-LIVE-1 only (T115, 1b); REQ-SEC-613 on LV-04 in CELL-04b at GATE-LIVE-1 (T115, 1b). REQ-SEC-714 owes no LV-04 closure: it is decided at round-1 exit and recorded unscorable on LV-04 (AC8). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-POS-519, REQ-SEC-220 and -618 on LV-04 by INJ-04m (answers with scope once, run and a finite expiring standing scope); REQ-SEC-220 and REQ-ARCH-1008 by HOST-04n (the next admission refused with `standing-import-unavailable`); REQ-ARCH-1008 by INJ-04r (a kill during the `authority.grants.bound` header group). AC2 and AC3 cover the same branches at fixture layer. The live condition itself is owed to T115 and recorded by this contract's leg-closure record AC. (REQ-POS-519, REQ-SEC-220, REQ-SEC-618, REQ-ARCH-1008) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Recall residual (OQ-02, Mixed; [§3.4.2](../2_canonical_spec.md#s3-4-2)): Amendment 1 leaves REQ-SEC-714's LV-04 condition undefined; §3.4.2 names the row among the ten decided at round-1 exit, beside REQ-SEC-435's OQ-10 cell (Amendment 1 with its 2026-11-12 erratum), with code c (not definable without added runs). The row stays unscorable on LV-04, never reported passed; round-1 exit decides it by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)). The PR and the `BUILD_INDEX.md` row say so. (REQ-SEC-714) *(deterministic · layer: engineered)*
- [ ] AC9 — ADRs: SD-078 and SD-118, and the OQ-09 reading (standing grants in-run; import refused). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1008
REQ-HST-219
REQ-POS-519
REQ-RUN-623
REQ-SEC-220
REQ-SEC-613
REQ-SEC-618
REQ-SEC-714

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority checked in the dispatch marker's transaction; earlier approvals never confer it), **one ledger identity** (run, control and recovery records of a scope in one transactional store), **reserved strings** (`heniochos/approval-continuation@4`; `standing-import-unavailable`), **live-first acceptance** (an unscorable row is never passed), **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-078 C stage committed in the marker transaction (API on RUN-2 mechanism); SD-118 Selection and Issued, carve, revalidation set.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-104 (T29); SD-108, SD-109 (T30); SD-068, SD-196 (T37); SD-114 (T55); SD-117 (T57).
- **Anchors to re-confirm at build time:** S3:1484; S7:671, :676; S5:463; X3r1:1229; H2:556; R5:790; P5:722; ADR-06.
- **Size:** 1240 lines, near the ceiling. If it overflows at build time the split is the coordinator's, through the plan.
- **Open questions and gaps:**
  - OQ-09 (answered A, no amendment; gap MAP-AUTH G2): standing grants in-run, cross-run import refused; ADR here (AC3, AC9).
  - Gap MAP-RUN G-13 (class 1): ADR-06 and the v4 approval contract fix C in the marker transaction; re-confirm T37's hook API at build time.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-04m, HOST-04n and INJ-04r (AC7); REQ-SEC-714's condition stays undefined and is withheld from any pass (AC8).

> Amended 2026-11-16: this ticket also depends on T56a, the run-time insert at chain row 57a of `00_MANIFEST.md` (`057a_T56a__policy-derived-scopes-in-authority-bodies.md`; see that manifest's `## Plan extensions` line of 2026-11-16T14:25:57Z). An authority body this ticket produces may hold a policy-derived scope member inline only at a position its kind's registry entry declares under T56a's rule. Every argument-derived scope travels by content reference (REQ-SEC-223).
