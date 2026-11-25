# T78 — Kernel durability and resume

- **Sequence:** 79 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T63, T77
- **Run:** `implement-spec spec=docs/tickets/079_T78__kernel-durability-and-resume.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 990 changed lines excl. generated/fixtures

## Goal

Make the kernel durable: every driver stop (fence loss, eviction, shutdown, an unavailable ledger, a crash, `recording-degraded`) leaves the run `suspended`, never terminal; `KernelState` is re-folded from the ledger on resume; an interrupted model stream recovers by a declared mode without re-dispatching settled effects; fork lineage is bound; in-doubt effects settle through the recovery procedure by class; and the in-process `runs.resume` and `runs.unpark` methods expose it, with parking after repeated resumes without progress.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-101](../2_canonical_spec.md#req-req-arch-101)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-118](../2_canonical_spec.md#req-req-krn-118), [REQ-KRN-131](../2_canonical_spec.md#req-req-krn-131), [REQ-POS-107](../2_canonical_spec.md#req-req-pos-107), [REQ-POS-108](../2_canonical_spec.md#req-req-pos-108), [REQ-POS-206](../2_canonical_spec.md#req-req-pos-206), [REQ-POS-207](../2_canonical_spec.md#req-req-pos-207), [REQ-POS-208](../2_canonical_spec.md#req-req-pos-208), [REQ-POS-305](../2_canonical_spec.md#req-req-pos-305), [REQ-POS-403](../2_canonical_spec.md#req-req-pos-403), [REQ-POS-405](../2_canonical_spec.md#req-req-pos-405), [REQ-POS-406](../2_canonical_spec.md#req-req-pos-406), [REQ-POS-706](../2_canonical_spec.md#req-req-pos-706)
- **Spec sections:** [§9.6](../2_canonical_spec.md#s9-6) section text above its table (the kernel's C0 slice); [§4.1](../2_canonical_spec.md#s4-1) (harness state rebuilt from Run-plane facts); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-02p, INJ-02i and HOST-01v (the conditions AC8 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:747 (`docs/design/A3_ontology_seed.md`)
  - K1:1424, :1437 (`docs/design/K1_loop_control_envelope.md`)
  - P1:644, :645 (`docs/research/P1_mastra_voltagent.md`)
  - P2:922, :923, :924 (`docs/research/P2_deepseek_harness_cordis.md`)
  - P3:1011 (`docs/research/P3_pi_openclaw.md`)
  - P4:981, :983, :991 (`docs/research/P4_opencode_kilo_qwen_gemini.md`)
  - P4r1:966 (`docs/research/P4r1_gemini_kilo_completion.md`)
  - K1 Part 1 failure and recovery, and §6.2 driver stops: K1:431–438 and K1:998–1003 (`docs/design/K1_loop_control_envelope.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-207).
- **Earlier tickets:** T13 (SD-042, SD-191, SD-194, SD-195: outcomes, the envelope, the revalidate and resume-gate seam types); T21 (SD-056: the `AppendError` union); T22 (SD-050: plan identity); T25 (SD-061: the run lease, takeover and `ledger.run.resumed`); T38 (SD-069: projections); T39 (SD-072: the recovery report and action table); T41 (SD-073, SD-079: the resumer API and the reconstructed `model.call.failed` writer); T42 (SD-074: wait records); T51 (SD-126, SD-127); T63 (SD-120: `revalidate` and `resume-invalidated`); T65 (SD-129: retry charging); T77 (SD-141: the engine registry, router and receipts).

## In scope — deliverables

1. **Driver stops.** Losing the writer fence, eviction, host shutdown, an unavailable ledger and a process crash each a driver stop that leaves the run `suspended`, never terminal; a failed ledger append the typed `recording-degraded` stop, surfaced to the caller at once and recorded as a run event once the ledger accepts appends again; Harness-plane parts keeping no durable state, everything that must survive recorded through Run-plane contracts. (REQ-KRN-131, REQ-POS-706, REQ-ARCH-101)
2. **Re-fold and resume.** `KernelState` re-folded from the ledger (the P-replay reducer on T38's projection contract, gap MAP-RUN G-11); a resume taking the fenced single-writer claim through T25's lease; resume refusing to cross unresolved effects without the effect policy; projections derived from committed events, a replay that must match exactly or fail with a typed divergence, the event log never optional; restart recovery's five parts, with a run parked (never failed) after `maxResumesWithoutProgress` resumes since its last progress fact; fork and replay minting a fresh run id, with `forkOf` and the fork binding recorded on that run's `ledger.run.created`. (REQ-KRN-131, REQ-POS-107, REQ-POS-405, REQ-POS-406)
3. **Stream recovery.** An interrupted model stream recovered by the declared `retry_step` or `continue_from_partial`, never by re-dispatching a settled effect, each recovery attempt charged to the execution envelope (T65's charging). (REQ-KRN-118)
4. **In-doubt effects through recovery.** An intent recorded before every side-effecting tool call, carrying the call's `effect.class@1` class; checkpoint-before-side-effect enforced by the effect seam, with a conformance test over every shipped composition; on recovery a call re-executed only where REQ-RUN-313's in-doubt plan allows it for its class, else settled with the registry's outcome (`unknown` when it may have run); an interrupted step closed with typed synthetic results; the durable run record retained after completion; the store's append durability, partial-write truncation and one exclusive writer per run asserted against T24. (REQ-POS-108, REQ-POS-206, REQ-POS-207, REQ-POS-208, REQ-POS-305, REQ-POS-403)
5. **`runs.resume` and `runs.unpark` in process.** Both methods on T77's registry over T41's resumer, `runs.unpark` idempotent by `operationId`, a resume on a closed run refused with its typed reason. (REQ-POS-405, REQ-KRN-131)

## Out of scope

- The recovery procedure, its guards and run-close settlement: T39, T40. The resumer and persisted waits: T41, T42. Retention of the run record as policy: T84; the start-up and resume generation gate behind SD-195: T84.
- The engine registry and router: T77; the other C0 methods: T79. `revalidate`: T63.
- The SQLite store's durability settings themselves: T24.
- Later slices: C1 fork reuse and the C1 slices of REQ-KRN-118, REQ-POS-107 and -207; replay nondeterminism stop (REQ-KRN-109) (hand-off §5.1).
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1) and LV-01 (T101; T121).

## Acceptance criteria

- [ ] AC1 — Each driver stop, injected in turn, leaves the run `suspended` with its typed reason and no terminal outcome; a failed append surfaces `recording-degraded` to the caller at once and appears as a run event after the store recovers; a restart of the harness process loses no state that the ledger does not hold (a graph and static check finds no Harness-plane durable store). (REQ-KRN-131, REQ-POS-706, REQ-ARCH-101) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A resumed run's `KernelState` equals the state folded from its ledger; resume takes the fenced claim and a second resumer is refused; resume over an unresolved effect without its policy refuses; a replay over an altered committed event fails with a typed divergence; after `maxResumesWithoutProgress` resumes with no progress fact the run is parked, not failed; a fork's `ledger.run.created` carries `forkOf` and its binding. (REQ-KRN-131, REQ-POS-107, REQ-POS-405, REQ-POS-406) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A stream cut mid-response recovers under each declared mode, no settled effect is dispatched again, and each recovery attempt is charged to the envelope. (REQ-KRN-118) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Every side-effecting call fixture has its intent with its class recorded before dispatch, and a composition fixture without the effect seam fails the checkpoint conformance test; killed at each boundary, a call re-runs only where the in-doubt plan allows for its class and otherwise settles with the registry outcome, `unknown` when it may have run; the interrupted step closes with typed synthetic results; the run record survives completion. The PR records the SR-11 superseded clause (REQ-POS-207's `not-started`, against REQ-RUN-309's registered `abandoned`) with both ids. (REQ-POS-108, REQ-POS-207, REQ-POS-208, REQ-POS-305, REQ-POS-403) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A SIGKILL with a commit group partly written leaves a reopened store with the partial write truncated and the chain verifying; a second writer on the same run is refused; the PR re-confirms T24's durability setting against the row (gap MAP-HAR R-POS206). (REQ-POS-206) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `runs.resume` and `runs.unpark` run in process through the router; `runs.unpark` repeated with the same `operationId` returns the original receipt; a resume request on a closed run is refused with a typed reason. (REQ-POS-405, REQ-KRN-131) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-101, REQ-KRN-118, -131, REQ-POS-107, -108, -206, -207, -208, -305, -403, -405 and -706 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-POS-406 on LV-01 (T101; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-POS-206 on LV-02 by INJ-02p (a SIGKILL with a commit group held open); REQ-POS-405 on LV-02 by INJ-02i (five restarts without progress, then resume, unpark, cancel and a resume on the closed run); REQ-POS-406 on LV-01 by HOST-01v (model-free replays over patched store copies). AC2, AC5 and AC6 cover the same branches at fixture layer. The live condition itself is owed to T101, T103 and T121 and recorded by this contract's leg-closure record AC. (REQ-POS-206, -405, -406) *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-101
REQ-KRN-118
REQ-KRN-131
REQ-POS-107
REQ-POS-108
REQ-POS-206
REQ-POS-207
REQ-POS-208
REQ-POS-305
REQ-POS-403
REQ-POS-405
REQ-POS-406
REQ-POS-706

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (the runtime/harness seam; harness state rebuilt from Run-plane facts; accepted, performed and stopped as separate facts; state durable before visible), **enforced safety by default** (current authority on resume), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-042, SD-191, SD-194, SD-195 (T13); SD-015 (T16); SD-056 (T21); SD-050 (T22); SD-061 (T25); SD-069 (T38); SD-072 (T39); SD-073, SD-079 (T41); SD-074 (T42); SD-126, SD-127 (T51); SD-120 (T63); SD-129 (T65); SD-141 (T77).
- **Anchors to re-confirm at build time:** K1:1424, :1437 (the row anchors); K1:431–438, :998–1003; A3:747; P1:644, :645; P2:922–924; P3:1011; P4:981, :991; P4r1:966.
- **Kit:** none of its own; the kernel census is T90's.
- **Open questions and gaps:**
  - Gap MAP-RUN G-11 (class 1): the P-replay reducer is the harness's, on T38's projection contract (deliverable 2).
  - Gap MAP-HAR R-POS206 (class 1): no conflict; T24's settings meet fsync per batch, and this PR re-confirms them (AC5).
  - SR-11 (design governs): REQ-POS-207 against REQ-RUN-309 (AC4).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-02p, INJ-02i and HOST-01v for this ticket's residual rows (AC8); nothing here is withheld.

> Amended 2026-11-21: this ticket also depends on T77a, the run-time insert at chain row 78a of `00_MANIFEST.md` (`078a_T77a__budget-warned-tripped-and-released-kinds.md`; see that manifest's `## Plan extensions` line of 2026-11-21T01:49:35Z). Spec Amendment 2 (`a2-amendment-record.md`, item A2-01; operator, answer 3 of 2026-11-20) adds REQ-KRN-136 (§5.3), owned by T77a. T77a's guard gains a resume reconciliation; this ticket's resume path calls it before the resumed run's next model call (D-T77a-1). For an attempt whose `model.call.completed` is recorded with no `budget.usage.consumed`, the path passes that call's recorded usage. Deliverable 2 and AC2 gain the case, at fixture layer: a run killed between a reservation and its response resumes with that reservation charged at its bound (provenance `estimated`) and one `budget.reservation.released` before the next model call; a run killed after `model.call.completed` and before its consumption resumes with the recorded usage charged and no released record. Load adds REQ-KRN-136's row and T77a's ADR. The requirement stays T77a's, so this ticket stamps no new id. A resumed run never reuses the attempt id of a reconciled reservation, since the meter refuses a reused reservation id (budget meter.ts:709) and T77a derives the reservation id from the run and the attempt id. It closes D-T77a-1's kernel half with a dated note. The size budget stays 990; the addition is about 60 lines.

> Amended 2026-11-25: by the coordinator's rulings 1 and 2 for T78 of 2026-11-25 (`2026-11-25-T78-ruling-1.txt` and `2026-11-25-T78-ruling-2.txt`, gitignored work files, SHA256 `2c1bf2bc32579cc5adfe164702f8fd193dc452dc0a60810b37ab435a5b208b2b` and `aeff0949e25d871f813088147f50b0bff1503d7eecee7e5aa4c756036f5e34d1`), these items moved to T78a, the run-time insert at chain row 79a of `00_MANIFEST.md` (`079a_T78a__resume-unpark-methods-and-store-kill.md`; see that manifest's `## Plan extensions` line of 2026-11-25T13:27:51Z): deliverable 5; deliverable 4's last clause (the store's append durability, partial-write truncation and one exclusive writer per run, asserted against T24), with AC5; AC6; AC1's clause "a graph and static check finds no Harness-plane durable store"; AC8's INJ-02p and INJ-02i branches; and AC7's legs for REQ-POS-206 and REQ-POS-405. This ticket kept the rest of deliverables 1 to 4, AC1's other clauses, AC2 to AC4, AC7's legs for the rows whose ACs it meets, AC8's HOST-01v branch and the universal phase-gate AC. It exported `Kernel.resume`, `Kernel.unpark` and `Kernel.replay`, with the closed-run refusal `resume_refused { code: "closed" }` (ADR-260 decision 2), and built no engine handler, receipt, `operationId` idempotency or ledger store change. T78a wraps those exports in the engine's `runs/resume` and `runs/unpark` handlers. This ticket's PR stamped REQ-KRN-131 and REQ-ARCH-101 as parts, naming the parts that moved (the engine's resume and unpark, and the whole-tree check), and did not stamp REQ-POS-206 or REQ-POS-405, which T78a stamps. The manifest's index keeps all four at this ticket. AC2's park is REQ-POS-405's park clause at fixture layer, which T78a's PR records with the evidence by part in this ticket's PR body. D-T78-1 keeps REQ-KRN-131's and REQ-ARCH-101's legs, and T78a adds a dated note to it. The size budget stayed 990.
