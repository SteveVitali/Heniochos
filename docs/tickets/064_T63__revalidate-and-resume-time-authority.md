# T63 — revalidate and resume-time authority

- **Sequence:** 64 of 148 · **Phase:** 1a · authority · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T58
- **Run:** `implement-spec spec=docs/tickets/064_T63__revalidate-and-resume-time-authority.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Implement `revalidate` behind T13's seam type, the one path by which re-dispatch, resume and compensation regain current authority. At resume it applies REQ-SEC-221 to pending approvals and permits not yet dispatched, so an unanswered request either stays pending or becomes the typed deny `resume-invalidated`. Approval state is rehydrated from durable records without re-running effects, and clocks and budgets are preserved. Cancel, compensation, undo, unknown attestation, unpark and `repeatOf` each require current authority, with no hidden retry.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§8.1](../2_canonical_spec.md#s8-1): [REQ-POS-520](../2_canonical_spec.md#req-req-pos-520), [REQ-SEC-221](../2_canonical_spec.md#req-req-sec-221), [REQ-SEC-621](../2_canonical_spec.md#req-req-sec-621), [REQ-SEC-622](../2_canonical_spec.md#req-req-sec-622), [REQ-SEC-634](../2_canonical_spec.md#req-req-sec-634), [REQ-SEC-635](../2_canonical_spec.md#req-req-sec-635)
- **Spec sections:** [§8.1](../2_canonical_spec.md#s8-1) section text above its table (resume-time authority); [§5.2](../2_canonical_spec.md#s5-2) section text (the resume procedure that calls revalidation, and `repeatOf`); [§2.5](../2_canonical_spec.md#s2-5) invariant 2 (current authority).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P5:723 (`docs/research/P5_batteries_harness_libraries.md`)
  - S3:1485 (`docs/design/S3_authority_capabilities.md`)
  - S7:679, :680, :692, :693 (`docs/design/S7_approvals_policy.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T13 (SD-194: the revalidate seam type); T30 (SD-108: the grant table); T55 (SD-114: `decide` and `Authorization`); T57 (SD-117: the approval record and `bindingDigest`); T58 (SD-078, SD-118: stage C in the marker transaction, the revalidation set); T39 (the recovery procedure that calls this seam).

## In scope — deliverables

1. **`revalidate` (SD-120).** The implementation of the T13 seam for re-dispatch, resume and compensation, applying T58's revalidation set against the current grant set and floor through `decide`.
2. **Resume-time approvals.** On resume, pending approvals and recorded-but-undispatched permits re-validated; an answer recorded before the crash honoured only if re-validation passes; an unanswered request kept pending under REQ-SEC-221's two conditions (deadline still ahead; a channel bound) and otherwise turned into the typed deny `resume-invalidated`; an approval response accepted only when it cites the request id the ledger recorded for that same call. (REQ-SEC-221, REQ-POS-520)
3. **Rehydration.** Approval state restored from durable records without re-running the original effect to rebuild a prompt; original approval expiry and every consumed or reserved execution clock and budget preserved across suspend, resume and reconnect. (REQ-SEC-621, REQ-SEC-622)
4. **Operations under current authority.** Cancel, compensation, undo, unknown attestation and unpark distinguished, each requiring current authority and none retrying an effect behind the caller; a `repeatOf` proposal after an `unknown` needing fresh authority and fencing; unattended continuation past an external unknown failing by default. (REQ-SEC-634, REQ-SEC-635)
5. Authority kit cases for T74's kit.

## Out of scope

- The recovery procedure and the `unknown` policy: T39. The Resumer and its refusals: T41. The start-up sweep and the resume gate: T42, T84. Kernel resume: T78.
- Approval stages A, B and C: T57, T58. The erase coordinator that consumes `resume-invalidated`: T83.
- Later slices: unknown attestation by `ask` (C1) and REQ-SEC-634's C1 slice (hand-off §5.1).
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — Re-dispatch, resume and compensation each call `revalidate`; a grant revoked between record and resume makes it deny; a fake `decide` that is never called blocks all three (call-count assertion). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — After a crash with an answer recorded, resume honours it only when re-validation passes; an unanswered request stays pending when attended with a channel and before its deadline, and becomes `resume-invalidated` on an unattended or channel-less resume; an answer citing a request id not recorded for that call is refused. (REQ-SEC-221, REQ-POS-520) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Rehydrating approval state performs zero effect executions (fake world counter) and produces the recorded prompt; expiry, clocks and budget balances are equal before suspend and after resume and reconnect. (REQ-SEC-621, REQ-SEC-622) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Each of the five operations of REQ-SEC-634 has its own typed request and record, is refused without current authority, and triggers no effect retry; a repeated unpark with the same operation id is deduplicated; a `repeatOf` proposal without fresh authority and fencing is refused; an unattended run holding an external unknown fails rather than continues. (REQ-SEC-634, REQ-SEC-635) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-221, -621, -622, -634 and -635 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-POS-520 on LV-04 (T115, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-SEC-221 on LV-02 by INJ-02o (a second kill while the request is unanswered, then an unattended resume); REQ-SEC-634 by INJ-02i (repeated boot-sweep restarts, an unpark repeated with one operation id, a cancel and a resume on the closed run); REQ-SEC-635 by INJ-02s (a same-digest proposal after an `unknown`, and CELL-02c's unattended sweep); REQ-POS-520 on LV-04 by INJ-04s (an answer citing an unrecorded request id, then an unattended resume). AC2 and AC4 cover the same branches at fixture layer. The live condition itself is owed to T103, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-SEC-221, REQ-SEC-634, REQ-SEC-635, REQ-POS-520) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR: SD-120. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-520
REQ-SEC-221
REQ-SEC-621
REQ-SEC-622
REQ-SEC-634
REQ-SEC-635

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (every new action needs current authority; history, receipts and earlier approvals never confer it), **one ledger identity** (state rebuilt from durable records; accepted, performed and stopped are separate facts), **reserved strings** (`resume-invalidated`), **live-first acceptance**, **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-120 revalidate implementation and resume-invalidated (seam: F-6b).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-194 (T13); SD-015 (T16); SD-108 (T30); SD-114 (T55); SD-117 (T57); SD-078, SD-118 (T58).
- **Anchors to re-confirm at build time:** S3:1485; S7:679, :680, :692, :693; P5:723.
- **Open questions and gaps:** OQ-02 (answered, Mixed): Amendment 1 defines INJ-02o, INJ-02i, INJ-02s and INJ-04s (AC6); nothing in this ticket is withheld. No gap in `gaps.md` names this ticket.
