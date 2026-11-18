# T41 — Resumer

- **Sequence:** 42 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T35, T38, T39
- **Run:** `implement-spec spec=docs/tickets/042_T41__resumer.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1140 changed lines excl. generated/fixtures

## Goal

Build the resumer in `effects/replay`: the one ordered procedure that rebuilds a run from the ledger alone, the typed `ResumeRefusal` set that appends nothing, the `ledger.run.resumed` record, code-identity pinning, the crash-loop park and the recorded unpark, the reconstructed `model.call.failed` for a call cut off by the crash (written through `model`'s injected builder), the effect-ceiling rule for provider-executed tools, approvals and permits re-validated at resume, and deadlines enforced as recorded instants. A SIGKILL mid-step resumes to exactly one terminal outcome.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-918](../2_canonical_spec.md#req-req-arch-918)
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-RUN-114](../2_canonical_spec.md#req-req-run-114)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-800](../2_canonical_spec.md#req-req-pos-800), [REQ-POS-817](../2_canonical_spec.md#req-req-pos-817), [REQ-RUN-307](../2_canonical_spec.md#req-req-run-307), [REQ-RUN-318](../2_canonical_spec.md#req-req-run-318), [REQ-RUN-336](../2_canonical_spec.md#req-req-run-336), [REQ-RUN-400](../2_canonical_spec.md#req-req-run-400), [REQ-RUN-401](../2_canonical_spec.md#req-req-run-401), [REQ-RUN-402](../2_canonical_spec.md#req-req-run-402), [REQ-RUN-403](../2_canonical_spec.md#req-req-run-403), [REQ-RUN-404](../2_canonical_spec.md#req-req-run-404), [REQ-RUN-406](../2_canonical_spec.md#req-req-run-406), [REQ-RUN-415](../2_canonical_spec.md#req-req-run-415)
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-POS-603](../2_canonical_spec.md#req-req-pos-603)
- **Spec sections:** [§5.2](../2_canonical_spec.md#s5-2) section text above its table (the `effects` part, its replay subpath); [§2.5](../2_canonical_spec.md#s2-5) invariant 2 (history never confers authority); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` conditions INJ-02i, INJ-02l, INJ-02n, HOST-01v (as re-targeted by the 2026-11-12 erratum, record entry X04, to REQ-RUN-114's and REQ-RUN-200's outcomes) and the REQ-RUN-318 binding; the design row of AC4's SR-11 record, [REQ-RUN-200](../2_canonical_spec.md#req-req-run-200) (§5.1, T21's row, read only); REQ-ARCH-220's row in [§5.1](../2_canonical_spec.md#s5-1) as amended (A-17: the approval deadline is the TTL its C0 slice uses).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - R4:1101, :1102, :1103, :1104, :1105, :1107, :1116 (`docs/design/R4_recovery_fork_replay.md`)
  - R3:1090, :1103, :1123 (`docs/design/R3_effect_transaction_model.md`)
  - R1:853 (`docs/research/R1_ledger_prior_art.md`)
  - X3:1664 (`docs/design/X3_architecture_and_g2_readout.md`)
  - P6:766 (`docs/research/P6_vendor_harness_sdks.md`)
  - P7:673, :690 (`docs/research/P7_ts_durable_runtimes.md`)
  - R4 Part R4-A §3.3 the resume procedure and §3.4 resume on different code (R4:261–290); §3.8 interfaces (R4:326)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 records for REQ-POS-800 and REQ-POS-817).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T13 (SD-194 the revalidate seam type, SD-195 the start-up and resume-gate seam type); T16 (SD-015); T21 (SD-055, with `KindSpec.owner` enforcement); T25 (SD-061 run row, lease, takeover and the reason on `ledger.run.resumed`); T28 (SD-067 REQ-RUN-320/-321's key input and exclusion rule over T9's derivation, and `RecoveryPlan`); T33 (SD-063 the request manifest); T35 (SD-084 the `model.call.*` builders); T37 (SD-068 the `EffectGate`); T38 (SD-069 projections, SD-070 replay modes and `inspect`); T39 (SD-072 the `RecoveryReport` and action table).

## In scope — deliverables

1. **The ordered procedure (SD-073).** The resume steps in REQ-RUN-400's order, over T38's fold and T24's chain from a valid snapshot or position 1, T25's fence takeover, T39's recovery plans and T13's injected revalidate and resume-gate seams, with nothing visible before the resumed run's first new commit. (REQ-RUN-400)
2. **Refusals and the resumed record.** The typed `ResumeRefusal` values REQ-RUN-401 lists, each appending nothing, and `onRefusal: 'close'` taking the fence and ending the run with the refusal; `ledger.run.resumed` with the snapshot used, the code check and its result, and the resume count since the last progress fact. (REQ-RUN-401, REQ-RUN-402)
3. **Code identity and replay checks.** A run resuming only on its recorded code (plan digest and strategy binding, a hand-rolled loop's declared identity, or a hosted participant's declared version); the schema and code versions recorded at start, a reader refusing runs stamped above its maximum; replayed intents matched by kind and name, a mismatch stopping with a typed nondeterminism error and nothing re-executed; settled effects served from the journal by their run-local ordinals (REQ-RUN-200), so one tool name recorded for two effects at different ordinals replays without error (REQ-POS-800's "stable name" clause superseded under SR-11). (REQ-RUN-404, REQ-POS-817, REQ-RUN-114, REQ-POS-800)
4. **Park and unpark.** The resume counter persisted before each attempt; a run parked with `ledger.run.parked` after `maxResumesWithoutProgress` (default 5) resumes without a progress fact; automatic resumers skipping it; only a recorded unpark or a cancel moving it on. (REQ-RUN-406)
5. **Model calls at resume (SD-079).** A requested call left without a terminal record is first closed by a reconstructed `model.call.failed` (`aborted`, `driver_stop`), written through T35's injected builder so `model` stays the sole writer under T21's owner enforcement; re-sent only by the retry policy and only at an effect ceiling of at most `observe`, otherwise reaching the strategy as a typed `may_have_run` observation; model calls recorded only in the `model` family and recovering as `observe`; a request enabling provider-executed tools above `observe` recording that ceiling and never re-sent after a mid-stream crash. (REQ-RUN-403, REQ-RUN-318, REQ-ARCH-918)
6. **Approvals, permits and deadlines at resume.** Pending approvals and unmarked permitted effects counted as never started; an expired approval taking the decision point's typed default deny; a permitted effect re-checked against its recorded argument digest, then dispatched as attempt 1 or settled `abandoned`; a stored approval decision applied only after policy is re-evaluated against the current input, with no normalised comparison evidence persisted; attempt and approval deadlines recorded as instants and compared at resume, with heartbeats resetting only the tool's own inactivity timeout. (REQ-RUN-307, REQ-RUN-336, REQ-POS-603)
7. **The recovery acceptance fixture.** After a SIGKILL mid-step, the run resumes from the ledger to exactly one terminal outcome. (REQ-RUN-415)
8. **Effects kit cases** for the above, for T73's effects kit.

## Out of scope

- In-doubt recovery of effects (`EffectGate.recover`): T39. Recovery guards and run-close settlement: T40. Projections, replay modes and `inspect`: T38. The run lease and takeover: T25. The `EffectGate`: T37.
- Persisted waits and the start-up sweep: T42 (consumes SD-073). The revalidate implementation and resume-time authority: T63. The resume gate behind T13's seam: T84. The approval stages: T57, T58. Kernel durability and its fold: T78 (consumes SD-073 and SD-079). The CLI's resume and unpark operations: T95, T96. The effects kit and crash matrix: T73.
- Resume on different code by declared migration, replay check or re-plan: not at C0 (the SR-11 record for REQ-POS-817).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), LV-02 (T103; T121).

## Acceptance criteria

- [ ] AC1 — An instrumented resume over a fixture store performs the REQ-RUN-400 steps in order; a snapshot whose anchor fails verification is not used; no projection or read model shows resumed state before the first new commit. (REQ-RUN-400) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Each `ResumeRefusal` value is produced by its own fixture and leaves the store head unchanged; `onRefusal: 'close'` takes the fence and ends the run with the refusal as its terminal outcome; `ledger.run.resumed` carries the snapshot, the code check with its result and the resume count. (REQ-RUN-401, REQ-RUN-402) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A resume after a changed plan digest or strategy binding returns `resume_code_mismatch` and appends nothing; a run stamped above the reader's maximum schema version returns `schema_version_unsupported`. No migration path exists at C0; the PR records the SR-11 superseded clause (REQ-POS-817 against REQ-RUN-404, "unless an explicit migration is declared") with both ids. (REQ-RUN-404, REQ-POS-817) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Over fixture-patched store copies, as HOST-01v now expects: a replay whose next intent differs in kind, or in tool name at its ordinal, stops with a typed nondeterminism error and nothing is re-executed (REQ-RUN-114); on the unaltered control, one tool name recorded for two effects at different ordinals replays from the journal without error, effect ids being run-local ordinals (REQ-RUN-200); settled effects are served from the journal. The PR records the SR-11 superseded clause (REQ-POS-800's "stable name" and reused-name divergence, against REQ-RUN-114 and REQ-RUN-200) with both ids. (REQ-RUN-114, REQ-POS-800) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Five resumes without a progress fact park the run with `ledger.run.parked`, never `failed`; the counter is persisted before each attempt; the automatic resumer skips the parked run; a resume returns `parked` and appends nothing; a recorded unpark, and separately a cancel, move it on. (REQ-RUN-406) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A call requested without a terminal record receives the reconstructed `model.call.failed` (`aborted`, `driver_stop`) before any new request, written with `model` as owner (an append of that kind by another producer is refused by T21's check); it is re-sent only by the retry policy at a ceiling of at most `observe`, and otherwise reaches the strategy as a typed `may_have_run` observation. A request enabling provider-executed tools above `observe` records the ceiling and is not re-sent after a mid-stream crash. (REQ-RUN-403, REQ-RUN-318, REQ-ARCH-918) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — NONE · later row: REQ-ARCH-918 closes at fixture layer in round 1, is listed as not live-verified (no round-1 leg enables provider-executed tools) and goes live in the round that exercises them. (REQ-ARCH-918) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — With an injected clock: an approval past its deadline at resume takes the typed default deny; an unmarked permitted effect is re-checked against its argument digest and then dispatched as attempt 1, or settled `abandoned` on a mismatch; a stored decision is applied only after policy re-evaluates the current input, and no normalised comparison evidence is persisted; a heartbeat resets only the tool's own inactivity timeout. The approval deadline is the instant REQ-ARCH-220's Amendment 1 slice (A-17) uses as the acceptance TTL, which T42 consumes. (REQ-RUN-307, REQ-RUN-336, REQ-POS-603) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — A child process running a fixture loop is killed with SIGKILL mid-step; resume from the ledger ends with exactly one terminal outcome and no duplicate dispatch marker. (REQ-RUN-415) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-RUN-318 and REQ-POS-800 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases); REQ-RUN-400, -401, -402, -403, -404, -406 and -415 and REQ-POS-603 on LV-02 (T103; T121), REQ-RUN-415 a spine row; REQ-RUN-307 and -336 on LV-02 at GATE-LIVE-1 only, in CELL-02a (T121); the HOST rows REQ-RUN-114 and REQ-POS-817 on LV-02 by HOST-02f at both gates (T103; T121), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-RUN-406 and REQ-RUN-401 on LV-02 by INJ-02i (five restarts without progress, the park, a refused resume, a recorded unpark repeated with the same operation id, a cancel, and a refused resume of the closed run); REQ-RUN-401 also by INJ-02l (resume of a live run refused `held`) and INJ-02n; REQ-RUN-404 by INJ-02n (resume from a changed strategy binding refused `resume_code_mismatch` with nothing appended, then the recorded composition proceeds); REQ-POS-800 on LV-01 by HOST-01v as re-targeted (patched store copies: an altered kind or name stops the replay with a typed nondeterminism error, never re-executing, and a name reused at another ordinal replays without error on the control); REQ-RUN-318 by its Amendment 1 binding to LV-02's mid-step kill. AC2–AC6 cover the same branches at fixture layer, and this ticket's public resume, unpark and replay operations are the seams. The live condition itself is owed to T101, T103 and T121 and recorded by this contract's leg-closure record AC. (REQ-RUN-401, REQ-RUN-404, REQ-RUN-406, REQ-POS-800, REQ-RUN-318) *(deterministic · layer: fixture-verified)*
- [ ] AC12 — ADRs: SD-073 and SD-079. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-918
REQ-POS-603
REQ-POS-800
REQ-POS-817
REQ-RUN-114
REQ-RUN-307
REQ-RUN-318
REQ-RUN-336
REQ-RUN-400
REQ-RUN-401
REQ-RUN-402
REQ-RUN-403
REQ-RUN-404
REQ-RUN-406
REQ-RUN-415

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (state rebuilt only from the ledger; durable before visible; separate facts), **enforced safety by default** (current authority at resume; history and earlier approvals confer none), **live-first acceptance**, **reserved strings** (the `ResumeRefusal` values and registered kinds exactly), **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-073 Resumer API: options, refusals, report, `CodeIdentity`, park and unpark (consumers T42, T73, T78, T95); SD-079 Writer of a reconstructed `model.call.failed`: the injected builder from model (`KindSpec.owner` enforcement: RUN-1) (consumer T78).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-194, SD-195 (T13); SD-015 (T16); SD-055 (T21); SD-061 (T25); SD-067 (T28); SD-063 (T33); SD-084 (T35); SD-068 (T37); SD-069, SD-070 (T38); SD-072 (T39).
- **Anchors to re-confirm at build time:** R4:1101–1116 (the row anchors); R4 §3.3, §3.4 and §3.8; R3:1090, :1103, :1123; R1:853; X3:1664; P6:766; P7:673, :690.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed): the residual cells of REQ-RUN-401, -404 and -406 (LV-02) and REQ-POS-800 (LV-01) are now defined by INJ-02i, INJ-02l, INJ-02n and HOST-01v (AC11); none stays unscorable.
  - OQ-19 item 1 (answered, Amendment 1 item A-17): REQ-RUN-336's approval deadline is the TTL REQ-ARCH-220's C0 slice uses; T42 implements that row (AC8).
  - Gap MAP-RUN G-2 (class 2): the reconstructed `model.call.failed` goes through T35's injected builder; `KindSpec.owner` enforcement is T21's (AC6).
  - SR-11 (design governs): REQ-POS-800 against REQ-RUN-114 and -200 (AC4); REQ-POS-817 against REQ-RUN-404 (AC3).
