# T40 — Recovery guards and run-close settlement

- **Sequence:** 41 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T39
- **Run:** `implement-spec spec=docs/tickets/041_T40__recovery-guards-and-run-close-settlement.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 970 changed lines excl. generated/fixtures

## Goal

Complete the effects recovery guards on top of T39's procedure. Each recovery or retry dispatch carries the recorded arguments and the recorded precondition. An unacknowledged cooperative stop of an `idempotent` effect is resolved by re-execution. The durable attempt cap ends in a typed `crash_loop` or `unknown`. A never-dispatched effect settles `abandoned` with its reason, and a cancel re-read before each dispatch wave keeps that wave from acting. Run close settles everything still open in the closing group. Facts after a subject's terminal event go to its recovery stream, and any new external probe or compensation goes to a separately admitted recovery-work run.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-802](../2_canonical_spec.md#req-req-arch-802)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-RUN-308](../2_canonical_spec.md#req-req-run-308), [REQ-RUN-309](../2_canonical_spec.md#req-req-run-309), [REQ-RUN-317](../2_canonical_spec.md#req-req-run-317), [REQ-RUN-335](../2_canonical_spec.md#req-req-run-335), [REQ-RUN-341](../2_canonical_spec.md#req-req-run-341), [REQ-RUN-342](../2_canonical_spec.md#req-req-run-342)
- **Spec sections:** [§5.2](../2_canonical_spec.md#s5-2) section text above its table; [§2.6](../2_canonical_spec.md#s2-6) (the recovery stream and terminal subjects); [§3.4.2](../2_canonical_spec.md#s3-4-2) (the Amendment 1 leg conditions).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - R3:1091, :1092, :1102, :1122, :1128, :1129 (`docs/design/R3_effect_transaction_model.md`)
  - X2:894 (`docs/design/X2_scenario_walks.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T13 (SD-194: the revalidate seam type); T39 (SD-072: `RecoveryReport`, the action table, the stop-evidence requirement); T37 (the EffectGate, its markers and `abandoned`); T36 (the protected account a recovery-work run receives); T28 (SD-197: the attempt-cap rule and the durable attempt count this ticket settles on).

## In scope — deliverables

1. **Recorded arguments and preconditions.** A recovery or retry dispatch carries the arguments recorded on the intent, with a digest mismatch refused; a precondition-idempotent re-execution uses the precondition on the first marker. (REQ-RUN-308)
2. **Unacknowledged stops.** The resolution REQ-RUN-317 fixes for an `idempotent` effect whose cooperative stop went unacknowledged (re-execution, keyed or under the recorded precondition), with no hand-off to the model. (REQ-RUN-317)
3. **Settle on the attempt cap.** Settle-on-cap over the durable dispatch markers, typed per REQ-RUN-341 by class, applying T28's attempt-cap rule and durable attempt count (SD-197, consumed; no second cap rule here). (REQ-RUN-341)
4. **Never-dispatched and cancelled waves.** An effect never dispatched settles `abandoned` with its reason, with the model-facing wording of `abandoned` and `unknown` as REQ-RUN-309 gives it; cancel and interrupt state re-read before each wave of markers, a pending cancel settling the wave `abandoned{cancelled}` with no external action. (REQ-RUN-309, REQ-RUN-335)
5. **Run-close settlement.** In the closing group before the terminal event: every still-dispatched effect settles `unknown` with `run_closed`, and every unresolved `unknown` resolves `unresolved` with `by: 'run_close'`. (REQ-RUN-342)
6. **After terminality.** Reconciliation facts go to the subject's recovery stream; a new external probe or compensation runs only in a separately admitted recovery-work run with a transferred protected account. (REQ-ARCH-802)
7. Effects kit cases for T73's kit.

## Out of scope

- The resume procedure, per-class order, fencing and `unknown` policy: T39. The Resumer: T41.
- The attempt-cap rule and the durable attempt count (REQ-POS-803): T28 (SD-197), consumed here.
- The ExecHandle crash and timeout seam (SD-189) the leg conditions use: T46. Scripted model calls (SD-188): T44.
- Kernel cancellation and the model-facing rendering of `abandoned` and `unknown` outside the settle body: T65, T68.
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-10 (T105; T121).

## Acceptance criteria

- [ ] AC1 — A retry or recovery dispatch with arguments whose digest differs from the intent's is refused; a precondition-idempotent re-execution reads the first marker's precondition (a fixture changes the current state and the recorded one is still used). (REQ-RUN-308) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — An `idempotent` effect whose stop is not acknowledged is re-executed under its key and settles; the model-facing transcript shows no unresolved handoff. (REQ-RUN-317) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The same effect cut off three times settles `tool_error{resource_limit, crash_loop}` for a re-executable class and `unknown` or `unresolved` otherwise; the count reads durable markers (a crash before the marker does not count), through T28's cap rule and durable count (SD-197), with no second cap implementation here. (REQ-RUN-341) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Each of the four never-dispatched causes settles `abandoned` with its reason; a cancel recorded during the first wave settles the second wave `abandoned{cancelled}` with no marker and no external action. (REQ-RUN-309, REQ-RUN-335) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Closing a run with one dispatched effect and one unresolved `unknown` writes both settlements in the closing group, before the terminal event; nothing follows the terminal event. (REQ-RUN-342) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — After a subject is terminal, reconciliation writes go only to its recovery stream; a probe or compensation request outside an admitted recovery-work run is refused; the admitted run receives a transferred protected account. (REQ-ARCH-802) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-RUN-341 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-RUN-317, -335 and -342 on LV-10 (T105; T121); REQ-RUN-309 on LV-10 at GATE-LIVE-1 only, in CELL-10c (T121); the HOST row REQ-RUN-308 on LV-02 by HOST-02f, bound to the composed run's build and stores (SR-03; T103, T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-RUN-341 on LV-02 by INJ-02j (one effect cut off at B3 three times); REQ-RUN-317 on LV-10 by INJ-10o (an unacknowledged stop at the per-tool timeout); REQ-RUN-335 by INJ-10p (a cancel recorded during the first wave); REQ-RUN-342 by INJ-10q (the wall-clock ceiling closes the run with an effect still dispatched). AC2–AC5 cover the same branches at fixture layer. The live condition itself is owed to T103, T105 and T121 and recorded by this contract's leg-closure record AC. (REQ-RUN-317, REQ-RUN-335, REQ-RUN-341, REQ-RUN-342) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Recall residual (OQ-02, Mixed; [§3.4.2](../2_canonical_spec.md#s3-4-2)): Amendment 1 leaves REQ-ARCH-802's LV-02 condition undefined; §3.4.2 names the row among the ten decided at round-1 exit, beside REQ-SEC-435's OQ-10 cell (Amendment 1 with its 2026-11-12 erratum), with code c (not definable without added runs). The row stays unscorable on LV-02, never reported passed; round-1 exit decides it by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)). The PR and the `BUILD_INDEX.md` row say so. (REQ-ARCH-802) *(deterministic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-802
REQ-RUN-308
REQ-RUN-309
REQ-RUN-317
REQ-RUN-335
REQ-RUN-341
REQ-RUN-342

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (a terminal subject receives no later facts; unknown is typed), **enforced safety by default** (current authority for any new probe or compensation), **live-first acceptance** (an unscorable row is never passed), **reserved strings**, **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-194 (T13); SD-015 (T16); SD-197 (T28: the attempt-cap rule and durable count); SD-072 (T39).
- **Anchors to re-confirm at build time:** R3:1091–1129 (the row anchors); X2:894.
- **Open questions and gaps:**
  - Gap MAP-RUN G-14 (class 2): REQ-RUN-309 and -335 moved here from T37 at the named seam.
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-02j, INJ-10o, INJ-10p and INJ-10q (AC8); REQ-ARCH-802 stays undefined on LV-02 and is withheld from any pass (AC9).
