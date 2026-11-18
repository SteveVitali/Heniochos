# T57 — Approval stage A

- **Sequence:** 58 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T42, T55
- **Run:** `implement-spec spec=docs/tickets/058_T57__approval-stage-a.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1290 changed lines excl. generated/fixtures

## Goal

Build approval stage A for C0. An `ask` decision becomes a durable pending request bound to everything it approves, through its `bindingDigest`, and the run enters `awaiting_decision`. The ticket defines the approval classes and approver eligibility. It serializes the first valid committed answer against expiry and cancellation, returning `AnswerCallResult` and `SubmissionRefusal` per SR-08, with a mismatch refusing only that submission and leaving the approval pending. Operation retries are deduplicated by operation id, a passed deadline is a recorded typed deny, and the ask is recorded through approval events.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-119](../2_canonical_spec.md#req-req-arch-119)
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-ARCH-1403](../2_canonical_spec.md#req-req-arch-1403), [REQ-HST-218](../2_canonical_spec.md#req-req-hst-218), [REQ-RUN-625](../2_canonical_spec.md#req-req-run-625), [REQ-SEC-217](../2_canonical_spec.md#req-req-sec-217), [REQ-SEC-218](../2_canonical_spec.md#req-req-sec-218), [REQ-SEC-219](../2_canonical_spec.md#req-req-sec-219), [REQ-SEC-610](../2_canonical_spec.md#req-req-sec-610), [REQ-SEC-611](../2_canonical_spec.md#req-req-sec-611), [REQ-SEC-612](../2_canonical_spec.md#req-req-sec-612)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (asks, approval classes and the continuation contract); [§0.3](../2_canonical_spec.md#s0-3) SR-08 (the submission-refusal spelling); [Appendix D.2](../2_canonical_spec.md#appx-d) (`heniochos/approval-continuation@4`).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:765 (`docs/design/A3_ontology_seed.md`)
  - H2:555 (`docs/design/H2_being_hosted.md`)
  - R5:792 (`docs/design/R5_scheduling_triggers.md`)
  - S3:1481, :1482, :1483 (`docs/design/S3_authority_capabilities.md`)
  - S7:668, :669, :670 (`docs/design/S7_approvals_policy.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T30 (SD-109: authority kinds and body convention); T31 (SD-110, SD-111: local principals and the principal-method registry; no presence verifier); T42 (SD-074: wait records and deadlines as instants); T55 (SD-114: `decide`, `Decision` and `Authorization`).

## In scope — deliverables

1. **The recorded ask.** An `ask` decision recorded, the run entering `awaiting_decision`, surfaced through approval events; a durable pending-approval state carrying the fields REQ-SEC-217 lists, with a preview that is never a truncation of what executes. (REQ-ARCH-119, REQ-SEC-217)
2. **`bindingDigest` (SD-117).** Each approval bound, through one digest, to every recorded field REQ-SEC-610 lists. (REQ-SEC-610)
3. **Classes and eligibility.** The three approval classes and which approver kinds may approve; any kind may deny; `sandbox.weaken` requires `human-interactive` with scope `once`, which is unavailable at C0 (no presence verifier), so it is refused with a typed reason; automated reviewers approve only `routine`; the decider kind recorded. (REQ-SEC-218)
4. **Answers.** An answer accepted only if it carries the approval's id and a matching binding digest; a mismatch refused and recorded as `SubmissionRefusal` with the answer-stage digest-mismatch value distinct from the use-stage `binding-mismatch`, the approval left pending; an approved request is checked once more against the grant set current at that moment, and only then permitted. (REQ-SEC-219, REQ-ARCH-1403)
5. **Serialization and races.** The first valid committed answer, expiry and cancellation serialized so one pending wait resolves once; invalid submissions consume nothing; positive answers at or after expiry rejected; processing time recorded apart from the original due time; dispatch authority and receipt re-access checked independently; an expired deadline a recorded typed deny. (REQ-SEC-611, REQ-RUN-625, REQ-HST-218)
6. **Operation dedupe (SD-117).** Identical operation retries deduplicated and answered with the original result, a changed payload under the same operation id refused, historic receipts readable only under current rights; the `AnswerCallResult` shape. (REQ-SEC-612)
7. Authority kit cases for T74's kit.

## Out of scope

- Selection, issuance, the grant mint and stage C in the marker transaction: T58. The privileged answer handle, `ApprovalView` and policy authoring: T62. Resume-time re-validation of pending approvals: T63.
- Wait records and the start-up sweep: T42. Approval UI and reconnect: T110 (1b).
- Later slices: hosting adapters routing foreign permission requests (C1 hosting), and the C1 slices of REQ-ARCH-119, REQ-RUN-625 and REQ-SEC-612 (hand-off §5.1).
- The live closures: LV-04 (T115, 1b); LV-11 (T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — An `ask` writes its approval events and moves the run to `awaiting_decision`; the pending state carries every REQ-SEC-217 field; a preview shorter than the executed payload is refused at creation. (REQ-ARCH-119, REQ-SEC-217) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Changing any one of the bound fields of REQ-SEC-610 changes the `bindingDigest` (table-driven over every field). (REQ-SEC-610) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Eligibility: for each class, each approver kind's `approve` is accepted or refused per the rule, every kind's `deny` is accepted, an automated reviewer approving a non-`routine` ask is refused, a `sandbox.weaken` ask is refused as unavailable at C0, and the decider kind is recorded. (REQ-SEC-218) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — An answer with a wrong approval id or digest returns the answer-stage `SubmissionRefusal`, distinct from `binding-mismatch`, and the approval stays pending and answerable; an approved answer is followed by a re-validation against a changed grant set, which can still deny. (REQ-SEC-219, REQ-ARCH-1403) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Races between two answers, an answer and expiry, and an answer and cancel each resolve the wait exactly once (repeated randomized interleavings); an invalid submission leaves it pending; a positive answer at expiry is rejected; processing and due times are recorded separately; dispatch authority and receipt re-access are checked by separate calls. (REQ-SEC-611, REQ-RUN-625, REQ-HST-218) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Resending an answer with the same operation id returns the original result; the same id with a changed payload is refused; a historic receipt read with rights since revoked is refused. (REQ-SEC-612) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-119, REQ-SEC-217, -219, -610, -611 and -612 on LV-04 (T115, 1b); REQ-HST-218 and REQ-RUN-625 on LV-04 at GATE-LIVE-1 only (T115, 1b); the CI row REQ-ARCH-1403 on LV-11 at GATE-LIVE-1 only (T121), bound to the composed run's build and stores (SR-03). REQ-SEC-218 owes no LV-04 closure: it is decided at round-1 exit and recorded unscorable on LV-04 (AC9). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-612 on LV-04 by INJ-04p (an identical retry and a changed retry through the Engine approvals API); AC6 covers the same branches at fixture layer. The live condition itself is owed to T115 and recorded by this contract's leg-closure record AC. (REQ-SEC-612) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Recall residual (OQ-02, Mixed; [§3.4.2](../2_canonical_spec.md#s3-4-2)): Amendment 1 leaves REQ-SEC-218's LV-04 condition undefined; §3.4.2 names the row among the ten decided at round-1 exit, beside REQ-SEC-435's OQ-10 cell (Amendment 1 with its 2026-11-12 erratum), with code d (not definable at C0). The row stays unscorable on LV-04, never reported passed; round-1 exit decides it by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)). The PR and the `BUILD_INDEX.md` row say so. (REQ-SEC-218) *(deterministic · layer: engineered)*
- [ ] AC10 — ADR: SD-117. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-119
REQ-ARCH-1403
REQ-HST-218
REQ-RUN-625
REQ-SEC-217
REQ-SEC-218
REQ-SEC-219
REQ-SEC-610
REQ-SEC-611
REQ-SEC-612

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (earlier approvals never confer current authority; no bypass by acknowledgement), **one ledger identity** (accepted and performed are separate facts; state durable before visible), **reserved strings** (`heniochos/approval-continuation@4` and its feature; the SR-08 spelling), **live-first acceptance** (an unscorable row is never passed), **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-117 Approval record, bindingDigest, eligibility, AnswerCallResult, SubmissionRefusal spelling, operation dedupe.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-109 (T30); SD-110, SD-111 (T31); SD-074 (T42); SD-114 (T55).
- **Anchors to re-confirm at build time:** S3:1481–1483; S7:668–670; A3:765; H2:555; R5:792; SR-08 (Appendix B.4).
- **Size:** at 1290 lines this ticket is the plan's largest budget, within the 1,300 split threshold. If it overflows at build time the split is the coordinator's, through the plan.
- **Open questions and gaps:**
  - Gap MAP-AUTH R3 (class 1): SR-08 and REQ-ARCH-1403 fix `submission-refused`, and the approval stays pending.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-04p for REQ-SEC-612 (AC8); REQ-SEC-218's LV-04 condition stays undefined and is withheld from any pass (AC9).

> Amended 2026-11-16: this ticket also depends on T56a, the run-time insert at chain row 57a of `00_MANIFEST.md` (`057a_T56a__policy-derived-scopes-in-authority-bodies.md`; see that manifest's `## Plan extensions` line of 2026-11-16T14:25:57Z). An authority body this ticket produces may hold a policy-derived scope member inline only at a position its kind's registry entry declares under T56a's rule. Every argument-derived scope travels by content reference (REQ-SEC-223).
