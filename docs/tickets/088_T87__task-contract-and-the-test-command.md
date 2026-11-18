# T87 — Task contract and the test-command validator

- **Sequence:** 88 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T51, T61, T68, T86
- **Run:** `implement-spec spec=docs/tickets/088_T87__task-contract-and-the-test-command.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1090 changed lines excl. generated/fixtures

## Goal

Give `verify` its C0 task contract and validator machinery: the C0 slice of the task contract, the shared `OutcomeRecord` over T86's measurement records, the declared pass rule and block, retry or escalate policy, the test-command validator run with its own authority through the existing decision, effect and sandbox gates, the completion gate and the finish candidate, verdicts that act only after durable commit, and the kernel's `completed` verification summary. It owns SD-140 (validator records, pass rule and the verification summary), which T88, T89 and T91 consume.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.4](../2_canonical_spec.md#s9-4): [REQ-KRN-600](../2_canonical_spec.md#req-req-krn-600), [REQ-KRN-608](../2_canonical_spec.md#req-req-krn-608), [REQ-KRN-609](../2_canonical_spec.md#req-req-krn-609), [REQ-KRN-610](../2_canonical_spec.md#req-req-krn-610), [REQ-KRN-612](../2_canonical_spec.md#req-req-krn-612), [REQ-KRN-613](../2_canonical_spec.md#req-req-krn-613), [REQ-KRN-617](../2_canonical_spec.md#req-req-krn-617), [REQ-KRN-618](../2_canonical_spec.md#req-req-krn-618), [REQ-KRN-621](../2_canonical_spec.md#req-req-krn-621)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-132](../2_canonical_spec.md#req-req-krn-132), [REQ-POS-110](../2_canonical_spec.md#req-req-pos-110)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-311](../2_canonical_spec.md#req-req-scope-311)
- **Spec sections:** [§9.4](../2_canonical_spec.md#s9-4) section text above its table (the `verify` part and its C0 slice); [§9.6](../2_canonical_spec.md#s9-6) (the kernel's terminal outcomes).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R33b and R33a (A-10, REQ-SCOPE-311's preflight and floor clause moved to a later slice; operator answer OQ-03 item 5).
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-01 row for INJ-01n and the LV-10 row for INJ-10j (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:578 (`docs/research/A4_prior_program_lessons.md`)
  - K1:1438 (`docs/design/K1_loop_control_envelope.md`)
  - K6:563, :571, :572, :573, :575, :576, :580, :581, :584 (`docs/design/K6_verification_fabric.md`)
  - P1:647 (`docs/research/P1_mastra_voltagent.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T5 (SD-028: `outcome@1`); T86 (SD-159: the measurement records and the not-scorable domain); T13 (SD-042, SD-178: terminal outcomes and `CallOutcome`); T51 (the kernel loop whose terminal this ticket gates); T55 (SD-114: `decide`); T37 (SD-068: `EffectGate`); T46 (SD-090) and T61: the sandbox and the macOS backend; T68 (SD-136, SD-137: intake and the final-output pipeline); T10 (SD-034: `ExecHandle`); T12 (SD-040: the component model types).

## In scope — deliverables

1. **Task contract and shared records (SD-140).** The C0 slice of the task contract, binding every field REQ-KRN-600 lists (predicates, oracle identities, evidence, scope, freshness, coverage, adequacy limits) immutably and by version; validators and scorers sharing T86's scored, not-scorable and errored records and declared scales while keeping distinct control contracts. (REQ-KRN-600, REQ-KRN-608)
2. **Pass rule and policy.** Every validator declares its pass rule and its block, retry and escalate policies, with unsupported, inconclusive, not-run and instrument-error reasons kept distinct from behavioural failure; each signal (exit status, model assertions, marker presence, test count, shape validity) demonstrates only its explicitly tested predicate within admitted coverage. (REQ-KRN-609, REQ-KRN-610)
3. **The test-command validator under the gates.** Validation effects take their own explicit authority through `decide`, `EffectGate` and the sandbox, with no hidden shell cleanup and no duplicate irreversible retry. (REQ-KRN-618)
4. **Completion gate and finish candidate.** Successful terminal admission requires each accepted required predicate to be demonstrated on the current fenced snapshot with its completion token; a valid final submission stays a finish candidate until semantic acceptance passes, with no shape repair; retry or veto exhaustion ends failed or unavailable and never overrides an unmet required predicate; a run whose required tools were removed by budget exhaustion cannot end as success. C0 slices only. (REQ-KRN-612, REQ-KRN-613, REQ-KRN-617, REQ-SCOPE-311)
5. **Verdicts after commit and the kernel summary.** Verdicts and feedback act only after durable commit, and no verification event appends to a terminal subject run; a `completed` outcome carries the verification summary, a required validator must have passed, and a not-scorable verdict follows the declared policy; scores at C0 are offline ledger records keyed by the judged run and step, written in separate scoring runs. (REQ-KRN-621, REQ-KRN-132, REQ-POS-110)
6. **Verify kit cases** for 1–5, written so T89's `verify` kit runs them. (REQ-KRN-600, REQ-KRN-608, REQ-KRN-609, REQ-KRN-610, REQ-KRN-612, REQ-KRN-613, REQ-KRN-617, REQ-KRN-618, REQ-KRN-621, REQ-KRN-132, REQ-POS-110, REQ-SCOPE-311)

## Out of scope

- The measurement records and the not-scorable domain: T86. `tool-loop` and `verify-retry`: T88. Finite durable attempts, the protected oracle (G0-01t) and the `verify` kit and docs page: T89. The binder and kernel census: T90. The sandboxed verifier and scoring runs: T91.
- The kernel loop, deadlines and cancellation: T51, T65; the final-output pipeline itself: T68.
- Later slices: the C1 fabric task-contract binding (REQ-KRN-600) and multi-predicate admission (REQ-KRN-612); REQ-SCOPE-311's required-tool preflight and reserved verification-budget floor (A-10); live score sampling (REQ-POS-110, C2) (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1); LV-10 (T105; T121).

## Acceptance criteria

- [ ] AC1 — A task contract missing a predicate version, an oracle identity or any bound field is refused with a typed issue naming the field; a changed predicate yields a new contract identity; a validator and a scorer emit T86's shared record with their distinct control contracts. (REQ-KRN-600, REQ-KRN-608) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A validator without a declared pass rule or policy is refused; fixtures for unsupported, inconclusive, not-run and instrument error each record their own reason and none records a behavioural failure; a test-command run with exit status 0 and zero assertions does not demonstrate the predicate (it reports not demonstrated within coverage). (REQ-KRN-609, REQ-KRN-610) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The test-command validator's effect is decided and gated with its own authority (its decision record is distinct from the subject's grants), runs in the sandbox, and leaves no cleanup command outside the recorded effects; an irreversible validation step is not retried after an unknown outcome. (REQ-KRN-618) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Terminal success is refused when a required predicate was not demonstrated against the current fenced snapshot and completion token (a stale snapshot fixture is refused); a valid submission before the tests pass stays a finish candidate and the run does not finish on it; retry exhaustion ends `failed` or unavailable, never `completed`; a required verifier removed by a budget ceiling ends the run with the ceiling's typed exit, never success, even when the final message claims success. (REQ-KRN-612, REQ-KRN-613, REQ-KRN-617, REQ-SCOPE-311) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A verdict is not delivered to the loop before its commit (a crash between verdict and commit yields no action); an append of a verification event to a terminal run is refused; a `completed` outcome carries the summary with each validator's status and required flag; a required validator that did not pass prevents `completed`; a not-scorable verdict blocks, retries or escalates as declared; C0 scores are offline records in a separate scoring run keyed by run and step, with no live sampling path. (REQ-KRN-621, REQ-KRN-132, REQ-POS-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-600, -608, -609, -610, -612, -618, -621, REQ-KRN-132 and REQ-POS-110 on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1); REQ-KRN-613 on LV-01 under its Amendment 1 condition INJ-01n (T121 at GATE-LIVE-1, and T101 at GATE-LIVE-0 only if a verify-retry case is among the three gate cases); REQ-KRN-617 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-SCOPE-311 on LV-10 under its Amendment 1 condition INJ-10j, the removal-by-budget branch (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — ADR: SD-140, the validator records, pass rule and verification summary, with the C0 slice of the task contract and the A-10 boundary of REQ-SCOPE-311 noted (no preflight or reserved floor is built at C0). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-132
REQ-KRN-600
REQ-KRN-608
REQ-KRN-609
REQ-KRN-610
REQ-KRN-612
REQ-KRN-613
REQ-KRN-617
REQ-KRN-618
REQ-KRN-621
REQ-POS-110
REQ-SCOPE-311

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (validation has its own current authority; nothing runs unsandboxed), **one ledger identity** (no fact after a terminal; state durable before visible), **live-first acceptance** (no held row passed; a not-scorable verdict is never a pass), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-140 Validator records, pass rule and the verification summary.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-028 (T5); SD-034 (T10); SD-040 (T12); SD-042, SD-178 (T13); SD-015 (T16); SD-068 (T37); SD-090 (T46); SD-114 (T55); SD-136, SD-137 (T68); SD-159 (T86).
- **Anchors to re-confirm at build time:** K6:563, :571–573, :575, :576, :580, :581, :584, K1:1438, P1:647, A4:578 (the row anchors); K3 FO-10 (REQ-KRN-613's shape-repair rule).
- **Kit:** this ticket adds cases to the `verify` kit; the kit and docs page are T89's.
- **Open questions and gaps:**
  - OQ-03 item 5 (answered; A-10) settles gap MAP-PLAT G4 (class 3): REQ-SCOPE-311 stays C0 and closes on its other clauses; its preflight and floor are a later slice (AC4, AC7).
  - OQ-02 (answered Mixed; A-07): INJ-01n and INJ-10j define REQ-KRN-613's and REQ-SCOPE-311's conditions (AC6).
