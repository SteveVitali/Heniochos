# T84 — Retention defaults and the generation gate

- **Sequence:** 85 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T76, T83
- **Run:** `implement-spec spec=docs/tickets/085_T84__retention-defaults-and-the-generation-gate.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1050 changed lines excl. generated/fixtures

## Goal

Add retention governance to the `ledger` package's governance module: finite, purpose-linked retention defaults with their rationale and authorized, versioned overrides; the retention and erasure generation gate behind T13's start-up and resume-gate seam; restore into fresh installation and credential generations under recovery hold; suppression of derived summaries on a covered item's redaction with refusal of a granular backup-wide erasure claim; and the linkable-identifier review.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.5](../2_canonical_spec.md#s8-5): [REQ-PLAT-514](../2_canonical_spec.md#req-req-plat-514), [REQ-PLAT-523](../2_canonical_spec.md#req-req-plat-523), [REQ-PLAT-524](../2_canonical_spec.md#req-req-plat-524), [REQ-PLAT-525](../2_canonical_spec.md#req-req-plat-525), [REQ-PLAT-526](../2_canonical_spec.md#req-req-plat-526), [REQ-PLAT-532](../2_canonical_spec.md#req-req-plat-532)
- **Spec sections:** [§8.5](../2_canonical_spec.md#s8-5) section text above its table (identity and data governance; the rows' code in `ledger`); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` row HOST-06c (the condition AC7 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L6:660, :669, :670, :671, :672, :678 (`docs/design/L6_identity_auth.md`)
  - L6-D §6.2, bounded policy defaults: L6:425–472; §6.4, custody, escrow and residual copies: L6:504–513 (`docs/design/L6_identity_auth.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T13 (SD-038, SD-195: the label type and the start-up and resume-gate seam type); T31 (SD-110: the local principal ports); T50 (SD-123: `destroy` and the destruction receipt); T76 (the summariser and the state block); T83 (SD-124: the erase operation, scope generations and the append guard).

## In scope — deliverables

1. **Retention defaults and overrides (SD-125).** A `GovernancePolicy` whose retention defaults are finite and tied to a purpose for each data class REQ-PLAT-524 lists, each default carrying its rationale; an override admitted only as an authorized, finite, versioned decision under the deployment ceilings, with restrictions reviewed separately. (REQ-PLAT-524, REQ-PLAT-525)
2. **The generation gate (SD-125).** The gate behind T13's injected seam, checking retention and erasure generations before start-up access and before resume; neither a read nor a suspension extending an expiry. (REQ-PLAT-526)
3. **Restore under recovery hold.** A restore that mints new installation and credential generations and holds them for recovery, fences the source, checks the deletion journal, inferring no historical authority and no absent effect. (REQ-PLAT-514)
4. **Summaries and backup claims.** A derived summary suppressed when an item it covers is redacted; a granular backup-wide cryptographic-erasure claim refused while retained shared keys can still decrypt old item copies. (REQ-PLAT-532)
5. **The identifier review.** An engineered review record that assesses potentially linkable identifiers and metadata on the facts, never declaring them anonymous by class or by encryption. (REQ-PLAT-523)
6. **Docs.** The retention part of the ledger docs page's erasure section. (REQ-PLAT-524)

## Out of scope

- The erase coordinator and its append guard: T83. `erase(scope)`, redaction and restore into a new `StoreId`: T71. `destroy` and the ratchet: T50.
- The summariser and state block: T76. The resumer: T41; the kernel's resume path: T78.
- Later slices: the C1 slices of REQ-PLAT-514, -524, -525 and -532 (hand-off §5.1).
- The live closures: LV-08 (T107 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T121 at GATE-LIVE-1), LV-06 (T116, 1b).

## Acceptance criteria

- [ ] AC1 — Each data class has a finite default with a recorded rationale and no unbounded default; an override without authority, without a version, unbounded or above the deployment ceiling is refused, and a valid one is recorded as a versioned decision. (REQ-PLAT-524, REQ-PLAT-525) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — With a generation expired or erased, start-up access and resume are refused through the gate; reading content or suspending a run leaves every expiry unchanged. (REQ-PLAT-526) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A restore lands in fresh installation and credential generations under recovery hold; the source store is fenced; a deletion-journal entry for erased content keeps it erased; no restored record confers authority and no missing effect is inferred as absent. (REQ-PLAT-514) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Redacting an item a summary covers suppresses the summary; asking for a backup-wide cryptographic-erasure claim while a retained shared key can decrypt an old copy is refused with a typed reason. (REQ-PLAT-532) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — NONE (review) row: the identifier review record exists in the PR, lists each identifier and metadata field the C0 ledger stores with its factual linkability assessment, and declares none anonymous by class or encryption; it is reviewed at the first release gate and listed as not live-verified. (REQ-PLAT-523) *(agentic · layer: engineered)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence), each HOST row bound to the composed run's build and stores (SR-03): REQ-PLAT-514 and REQ-PLAT-525 (HOST-08a) on LV-08 (T107 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-PLAT-524 on LV-08 at GATE-LIVE-1 (T121); REQ-PLAT-526 on LV-02's CELL-02b at GATE-LIVE-1 only (T121); REQ-PLAT-532 (HOST-06c) on LV-06 at GATE-LIVE-1 only (T116, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-PLAT-532, re-placed from COMPOSED to HOST, on LV-06 by HOST-06c at GATE-LIVE-1 only (T116, 1b): a model-free redaction of a covered item on an LV-06 store whose run compacted, bound to that run's build and stores (SR-03); AC4 covers it at fixture layer. The live condition itself is owed to T116 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — ADR: SD-125. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-PLAT-514
REQ-PLAT-523
REQ-PLAT-524
REQ-PLAT-525
REQ-PLAT-526
REQ-PLAT-532

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (an unknown is typed, never inferred), **enforced safety by default** (current authority; restored records confer none), **live-first acceptance** (a NONE row is listed as not live-verified), **confidentiality** (published docs use the neutral phrase), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-125 GovernancePolicy retention defaults and the gate implementation behind the F-6b resume-gate seam.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-038, SD-195 (T13); SD-015 (T16); SD-110 (T31); SD-123 (T50); SD-124 (T83).
- **Anchors to re-confirm at build time:** L6:660, :669–672, :678 (the row anchors); L6:425–472; L6:504–513.
- **Kit:** none of its own; it adds the retention part of the ledger docs page's erasure section.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed): Amendment 1 defines HOST-06c and re-places REQ-PLAT-532 as a HOST row (AC7); nothing here is withheld.

> Amended 2026-11-20: this ticket also depends on T76a, the run-time insert at chain row 77a of `00_MANIFEST.md` (`077a_T76a__summariser-role-and-compaction-charging.md`; see that manifest's `## Plan extensions` line of 2026-11-20T22:02:25Z). By the coordinator's ruling of 2026-11-20 on T76's plan check, a gitignored work file cited by name and SHA256, `2026-11-20-T76-ruling-1.txt` (`97f28406bf01a8208e5dce1a58218b2d0c2828dc6e2fbf43dfb49e1bbeddc541`), T76's summariser role moved to T76a. Where this contract names T76 as the source of the summariser (its Load's earlier tickets and its Out of scope), read T76a; the state block stays T76's. The compaction summaries that deliverable 4 and AC4 suppress come from T76a's summariser mode.
