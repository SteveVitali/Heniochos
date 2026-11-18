# T83 — Erase coordinator

- **Sequence:** 84 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T71, T78
- **Run:** `implement-spec spec=docs/tickets/084_T83__erase-coordinator.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures

## Goal

Build the erase coordinator in the `ledger` package's governance module: an authorized, idempotent erase operation that plans, freezes the selected scope generations, quiesces holders and compute, destroys keys, propagates to copies and reports each destination's outcome separately. Copy, derivation and export reservations serialize against erasure generations, a durable copy manifest tracks every copy, and the `data.erase.*` and `data.copy.*` facts have one writer.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.5](../2_canonical_spec.md#s8-5): [REQ-PLAT-527](../2_canonical_spec.md#req-req-plat-527), [REQ-PLAT-528](../2_canonical_spec.md#req-req-plat-528), [REQ-PLAT-529](../2_canonical_spec.md#req-req-plat-529), [REQ-PLAT-531](../2_canonical_spec.md#req-req-plat-531), [REQ-PLAT-533](../2_canonical_spec.md#req-req-plat-533)
- **Spec sections:** [§8.5](../2_canonical_spec.md#s8-5) section text above its table (identity and data governance; the rows' code in `ledger`).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L6:673, :674, :675, :677, :679 (`docs/design/L6_identity_auth.md`)
  - L6-D §6.3, the authoritative erase phases and copy races: L6:473–503; §6.5, copies, redaction and metadata: L6:514 onward (`docs/design/L6_identity_auth.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T31 (SD-110: the local principal and session ports); T50 (SD-123: `destroy`, the destruction receipt and the `ledger.erasure.applied` fields); T61 (SD-097: the local `ComputeFence` with `StopEvidence`); T63 (SD-120: `revalidate` and `resume-invalidated`); T71 (SD-071: the system stream, `erase(scope)` and the scope freeze/quiesce primitive of REQ-ARCH-929); T78 (driver stops and resume).

## In scope — deliverables

1. **The erase operation and freeze (SD-124).** An authorized erase operation persisted and idempotent; the selected scope generations frozen atomically, through T71's freeze/quiesce primitive (SD-071), before any further content or effect work is admitted; the append-time generation guard every writer checks, extending T23's run writer on the stated fallbacks (gap MAP-AUTH R7). (REQ-PLAT-527)
2. **Quiesce, destroy and propagate.** A parked run on the scope cancelled by a cancel this ticket records before it calls T71's primitive (SD-124; a parked run moves on only by a recorded unpark or a cancel, REQ-RUN-406); live and suspended runs then cancelled through T71's primitive (SD-071; REQ-ARCH-929), and each holder's and compute's stop observed (T61's `StopEvidence`) before any key is destroyed, a durable cancellation hold blocking resume as the stated fallback, and a narrow fenced bookkeeping lane kept open; destruction through T71's `erase(scope)` and T50's `destroy`; propagation to every copy the manifest lists. (REQ-PLAT-529)
3. **Reservations and the copy manifest (SD-124).** Copy, derivation and export reservations and destination visibility serialized against the source's erasure generations, with provenance membership atomic; an authorized durable copy manifest tracking inherited and own-child scopes, datasets, summaries and exports, its collateral-deletion scope explicit. (REQ-PLAT-528, REQ-PLAT-531)
4. **The report and receipt states (SD-124).** Each destination, raw batch, backup, cache and recipient copy reported with its own outcome in the `ErasureReceipt` states, and the metadata duties that still apply kept after content deletion. (REQ-PLAT-533)
5. **One writer for `data.*`.** The `data.erase.*` and `data.copy.*` facts written only by the ledger package's governance module (gap MAP-AUTH R6), as registered. (REQ-PLAT-527, REQ-PLAT-531)
6. **Ledger kit erasure scenarios.** The fixtures of deliverables 1–4 added as `ledger` kit S3 scenarios, with the ledger docs-page section for erasure. (REQ-PLAT-529, REQ-PLAT-533)

## Out of scope

- `erase(scope)`, the scope freeze/quiesce primitive (REQ-ARCH-929; SD-071), redaction, export profiles and restore: T71; this ticket consumes the primitive and owns the erase-coordinator sequence (SD-124). `destroy` and the ratchet: T50. The ledger kit itself: T72.
- Retention defaults, the start-up and resume generation gate, restore under recovery hold and summary suppression: T84.
- The kernel's driver stops and resume: T78. The compute fence: T61.
- Later slices: the C1 slices of REQ-PLAT-528, -531 and -533 (remote destinations and C1 copy kinds) (hand-off §5.1).
- The live closure: LV-08 (T107 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — An erase request without authority is refused; an authorized one is persisted, and repeating it returns the same operation; the coordinator freezes the selected scope generations through T71's freeze/quiesce primitive (SD-071), with no second freeze of its own (a call spy), the freeze commits atomically, and a content or effect append to a frozen generation is refused by the writer's guard, while the fenced bookkeeping lane still appends. (REQ-PLAT-527) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — With a live, a suspended and a parked run on the scope, erase records the parked run's cancel itself before it calls T71's primitive, quiesces the live and suspended runs through that primitive (SD-071), cancelling each, and waits for the stop evidence of every holder and compute before calling `destroy` (a call-order spy over the coordinator's plan, freeze, parked-run cancel, quiesce, destroy, propagate and report sequence, SD-124); a missing stop blocks destruction; a resume attempt during the cancellation hold is refused. (REQ-PLAT-529) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A copy, a derivation and an export each reserved against the source generation either complete before the freeze or are refused after it, never both visible and unerased; provenance membership is never half-written (a crash fixture); the manifest lists every inherited and own-child scope, dataset, summary and export, with its collateral-deletion scope, and propagation erases each listed copy. (REQ-PLAT-528, REQ-PLAT-531) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The report gives each destination kind its own outcome and receipt state, a failing backup leaving the others reported; metadata duties stay after content deletion; `data.erase.*` and `data.copy.*` facts come only from the governance module (a writer check refuses any other producer). (REQ-PLAT-533, REQ-PLAT-527, REQ-PLAT-531) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The erasure scenarios pass as `ledger` kit S3 cases on memory and SQLite, and the docs-page section exists. (REQ-PLAT-529, REQ-PLAT-533) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence), each HOST row bound to the composed run's build and stores (SR-03): REQ-PLAT-529 on LV-08 (T107 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-PLAT-527, -528, -531 and -533 on LV-08 at GATE-LIVE-1 (T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — ADRs: SD-124, the `data.*` sole writer (gap MAP-AUTH R6) and the append-guard fallbacks taken (gap MAP-AUTH R7). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-PLAT-527
REQ-PLAT-528
REQ-PLAT-529
REQ-PLAT-531
REQ-PLAT-533

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (one stream per record; the keystore separate; a terminal subject receives no later facts), **enforced safety by default** (current authority for erasure; keys destroyed only after observed stops), **live-first acceptance**, **reserved strings** (`data.*` as registered), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-124 Erase-coordinator sequence (plan, freeze, a recorded cancel of parked runs before calling T71's quiesce primitive, which covers live and suspended runs, destroy, propagate, report), copy reservation and manifest, ErasureReceipt states, append-time generation guard.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-110 (T31); SD-123 (T50); SD-097 (T61); SD-120 (T63); SD-071 (T71).
- **Anchors to re-confirm at build time:** L6:673–679 (the row anchors); L6:473–503; L6 §6.5.
- **Kit:** this ticket adds `ledger` kit S3 erasure scenarios and a docs-page section; the kit is T72's.
- **Open questions and gaps:**
  - Gap MAP-AUTH R6 (class 2): the ledger package's governance module is the sole `data.*` writer (§8.5); ADR (AC4, AC7).
  - Gap MAP-AUTH R7 (class 2): this ticket owns the append-time generation guard and extends T23's writer on the stated fallbacks; ADR (AC1, AC2, AC7).
  - Parked runs (the coordinator's ruling on the contract confirmation reviews; plan revision 5, SD-124): REQ-PLAT-529 gives this ticket the parked-run cancel, [REQ-ARCH-929](../2_canonical_spec.md#req-req-arch-929) names only live and suspended runs for T71's primitive, and [REQ-RUN-406](../2_canonical_spec.md#req-req-run-406) moves a parked run on only by a recorded unpark or a cancel; so this ticket records the parked-run cancel before it calls the primitive (deliverable 2, AC2), and T71's SD-071 is unchanged.
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.
