# T65 — Kernel loop control

- **Sequence:** 66 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T64
- **Run:** `implement-spec spec=docs/tickets/066_T65__kernel-loop-control.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures

## Goal

Make the kernel loop's control paths true on top of T51's driver and T64's admission and budget path: one injectable, switch-off-able retry policy with a bounded default whose every attempt is a charged ledger event; the execution envelope's deadlines with typed timeouts; the length-truncation guard and bounded output validation; principal steering and follow-up input that can never change the envelope, strategy, tool set or authority; and cancellation propagated from every directive boundary, with an approval wait held as the durable `awaiting_decision` state.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-117](../2_canonical_spec.md#req-req-krn-117), [REQ-KRN-119](../2_canonical_spec.md#req-req-krn-119), [REQ-KRN-120](../2_canonical_spec.md#req-req-krn-120), [REQ-KRN-121](../2_canonical_spec.md#req-req-krn-121), [REQ-KRN-122](../2_canonical_spec.md#req-req-krn-122), [REQ-POS-118](../2_canonical_spec.md#req-req-pos-118), [REQ-POS-202](../2_canonical_spec.md#req-req-pos-202), [REQ-POS-302](../2_canonical_spec.md#req-req-pos-302), [REQ-POS-327](../2_canonical_spec.md#req-req-pos-327), [REQ-POS-400](../2_canonical_spec.md#req-req-pos-400), [REQ-POS-401](../2_canonical_spec.md#req-req-pos-401), [REQ-POS-402](../2_canonical_spec.md#req-req-pos-402)
- **Spec sections:** [§9.6](../2_canonical_spec.md#s9-6) section text above its table (the kernel's C0 slice); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-10g, INJ-10u, HOST-10v, INJ-04i, INJ-09e and the REQ-KRN-119 binding (the conditions AC9 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K1:1423, :1425, :1426, :1427, :1428 (`docs/design/K1_loop_control_envelope.md`)
  - P1:655 (`docs/research/P1_mastra_voltagent.md`)
  - P2:918 (`docs/research/P2_deepseek_harness_cordis.md`)
  - P3:1008, :1033 (`docs/research/P3_pi_openclaw.md`)
  - P4:978, :979, :980 (`docs/research/P4_opencode_kilo_qwen_gemini.md`)
  - K1 Part 3, the execution envelope's retry, timeout, output-validation and steering rules: K1:808–847 (`docs/design/K1_loop_control_envelope.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-401).
- **Earlier tickets:** T13 (SD-042, SD-180, SD-191: outcomes and reasons, the final-output and stop-kind types, the envelope with its `RetryPolicy` and `decideRetry` contract); T51 (SD-126, SD-127: the handling table and `kernel.*` payloads); T61 (the macOS sandbox kill behind `ExecHandle`); T64 (kernel admission and the pre-call budget path).

## In scope — deliverables

1. **The retry policy (SD-129).** The default `RetryPolicy` behind T13's `decideRetry` contract: retryable classes, bounded attempts, jittered backoff from the injected clock and randomness, provider retry-after honoured and capped, timeout retries capped separately; the policy injectable and switchable off by the host; every attempt and decision, including a hook-modified one, a ledger event charged to the budget; no retry of a side effect. (REQ-KRN-117, REQ-POS-202, REQ-POS-402, REQ-POS-327)
2. **Deadlines and typed timeouts.** The envelope deadlines REQ-KRN-119 lists, per-tool overrides included; a timed-out tool call's typed `timeout` result carrying its stop kind (T13's stop-kind type); the decision point's typed default applied when an approval deadline expires. (REQ-KRN-119)
3. **Truncation and output validation.** A length-truncated response executes none of its tool calls, each answered by a typed `truncated-arguments` result; declared final outputs validated against their schema with bounded repair; malformed output returned to the model as a typed, specific error and counted by the consecutive-malformed guard; a step-limit exit recorded as its typed outcome, supplementing the token, cost and wall-clock ceilings. (REQ-KRN-120, REQ-POS-302, REQ-POS-401)
4. **Principal input and the steering queue (SD-130).** `PrincipalInput` with `operationId` and `whenBusy` (`steer` or `follow_up`): steering recorded before the next model request and applied only at the next step boundary; a follow-up opening the next turn; prompt admission a ledger event with an idempotent item id, the first admission winning; execution woken advisorily and continued from recorded history; no input able to change the envelope, strategy, tool set or authority. (REQ-KRN-121, REQ-POS-400)
5. **Cancellation and `awaiting_decision`.** Cancellation observed at each directive boundary, reaching the in-flight model stream, tool calls (cooperative stop, then the sandbox kill) and children bottom-up, with every propagation step on the ledger; an approval wait kept as the durable `awaiting_decision` state that only a `DecisionPoint` answer resolves, with no re-execution of earlier code, and that records decision, approver and scope; a call site that cannot obtain approval denies. (REQ-KRN-122, REQ-POS-118)

## Out of scope

- The driver core, the handling table and the C0 host seams: T51. Admission, the `ExecutionGuard` wiring and the loop-shape guards: T64.
- The tools-side intake and final-output pipelines (SD-136, SD-137) and the concurrency classifier: T68. The built-ins' timeouts, stop-kind derivation from placement and `unknown` on an unacknowledged stop: T69.
- The engine's principal-action router and `operationId` receipts: T77; `runs.send` and the C0 methods: T79. Resume and the re-fold of `KernelState`: T78.
- The approval stages and their contract: T57, T58; the approval mediator: T62.
- Later slices and C1 rows: child budget carves (REQ-KRN-115, C1) and every C1 slice of the kernel rows (hand-off §5.1).
- The live closures: LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T121 at GATE-LIVE-1), LV-04 (T115, 1b) and LV-09 (T118, 1b).

## Acceptance criteria

- [ ] AC1 — Against a fake model client raising each retryable class, the default policy makes bounded attempts with jittered backoff on the injected clock and honours retry-after; switched off by the host, no retry happens; each attempt and each retry decision appears as a ledger event and is charged to the budget; a fixture whose tool call already dispatched an effect shows the kernel never re-dispatches it. (REQ-KRN-117, REQ-POS-202, REQ-POS-327) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The default policy caps a provider retry-after at the row's stated bound, stops timeout retries at their own cap counted apart from other retries, and records a hook-modified retry decision on the ledger. (REQ-POS-402) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — On a fake clock, each envelope deadline fires at its bound, a per-tool override replacing the tool-call default; a timed-out tool call ends with a typed `timeout` result recording a hard or cooperative stop; an expired approval deadline applies the decision point's typed default. (REQ-KRN-119) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A length-truncated response carrying tool calls executes none of them and each gets a typed `truncated-arguments` result; a declared final output failing its schema is repaired within the bound or refused; malformed output reaches the model as a typed error and the consecutive-malformed guard trips at its limit. (REQ-KRN-120, REQ-POS-302) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A step-limit fixture records the step limit's typed outcome from T51's closed set while the token, cost and wall-clock ceilings still bound the run; the PR records the SR-11 superseded clause (REQ-POS-401 against REQ-KRN-120: the forced tools-disabled final step) with both ids. (REQ-POS-401) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A steer input mid-turn is recorded before the next model request and applied only at the next step boundary; a follow-up opens the next turn; an input that asks to change the envelope, strategy, tool set or authority changes none of them; the same prompt item submitted twice is admitted once; a run woken after a restart continues from recorded history with no in-memory tool loop. (REQ-KRN-121, REQ-POS-400) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A cancel at each directive boundary reaches the in-flight model stream, the tool call (cooperative stop, then the sandbox kill through the `ExecHandle` fake) and a fake child bottom-up, with every propagation step on the ledger; the approval wait persists as `awaiting_decision`, survives a restart, resolves only through `DecisionPoint` without re-running earlier code, and records decision, approver and scope; a call site with no decision point denies. (REQ-KRN-122, REQ-POS-118) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-117, -120, -122, REQ-POS-202, -302, -401 and -402 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-119 on LV-10 at GATE-LIVE-1 only (T121, CELL-10a); REQ-KRN-121, REQ-POS-118 and -400 on LV-04 (T115, 1b); REQ-POS-327 on LV-09 (T118, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-120 and REQ-POS-302 on LV-10 by INJ-10g (a tool-use response rewritten at the hop into a length-truncated one); REQ-POS-402 on LV-10 by INJ-10u (an over-long retry-after and a hook-modified decision) and HOST-10v (repeated first-chunk timeouts); REQ-KRN-121 and REQ-POS-400 on LV-04 by INJ-04i (steer, follow-up and a duplicate prompt item); REQ-POS-327 on LV-09 by INJ-09e (a retryable error with the embedded retry off); REQ-KRN-119's approval-deadline clause by its Amendment 1 binding to LV-02's CELL-02a at GATE-LIVE-1. AC2, AC4 and AC6 cover the same branches at fixture layer. The live condition itself is owed to T105, T115, T118 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-119, -120, -121, REQ-POS-302, -327, -400, -402) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: SD-129 and SD-130. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-117
REQ-KRN-119
REQ-KRN-120
REQ-KRN-121
REQ-KRN-122
REQ-POS-118
REQ-POS-202
REQ-POS-302
REQ-POS-327
REQ-POS-400
REQ-POS-401
REQ-POS-402

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (every embedded policy injectable or switchable off), **enforced safety by default** (a cancelled tool ends in the sandbox kill; no approval bypass), **one ledger identity** (attempts and decisions are ledger facts; an approval wait is a durable state), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-129 The default RetryPolicy (decideRetry) and charging of recovery attempts; SD-130 PrincipalInput (operationId, whenBusy) and the steering queue.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-042, SD-180, SD-191 (T13); SD-015 (T16); SD-126, SD-127 (T51).
- **Anchors to re-confirm at build time:** K1:1423–1428 (the row anchors); K1:808–847; P1:655; P2:918; P3:1008, :1033; P4:978–980.
- **Kit:** none of its own; the kernel census is T90's.
- **Open questions and gaps:**
  - SR-11 (design governs): REQ-POS-401 against REQ-KRN-120 (AC5).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-10g, INJ-10u, HOST-10v, INJ-04i, INJ-09e and the REQ-KRN-119 binding (AC9); no residual row in this ticket stays unscorable, and nothing here is withheld.

> Amended 2026-11-18: this ticket also depends on T64a, the run-time insert at chain row 65a of `00_MANIFEST.md` (`065a_T64a__kernel-authority-and-sandbox-wiring.md`; see that manifest's `## Plan extensions` line of 2026-11-18T23:27:36Z). T64a routes every effect through `DecisionPoint` and every command through `ExecHandle` (T64 AC7, moved there), and it never dispatches on an ask. By the coordinator's ruling of 2026-11-18 on that insert, a gitignored work file cited by name and SHA256, `2026-11-18-T64a-ruling-1.txt` (SHA256 `1458017cb21c22de717dab9e5025d98294720ad46a4f917aecabedb972948f07`), deliverable 5's approval wait also closes the kernel half of DEFERRALS row D-T57-5: an ask closes the turn `awaiting_decision`, and the run suspends with the stage's waits, which the composition binds (T94; D-T62-4). The row's dated note of 2026-11-18 names this ticket its owner for that half.
