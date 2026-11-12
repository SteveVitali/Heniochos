# T42 — Persisted waits and the start-up sweep

- **Sequence:** 43 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T41
- **Run:** `implement-spec spec=docs/tickets/043_T42__persisted-waits-and-the-start-up.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 930 changed lines excl. generated/fixtures

## Goal

Build the C0 slice of scheduling: a persisted run-local timer and HITL wait record that outlives its process, the C0 trigger schema with later kinds refused, the lease and fence taken on every advance, sweeps that skip parked runs and their ancestors, the engine's bounded start-up sweep and the listing of parked and actionable runs, approval and trigger content encrypted from the first write, and the long-HITL C0 slice as a typed refusal that shows the earliest bound while counters survive restart (OQ-12 A). Public typed seams come with a kernel-free example. Under Amendment 1 (A-17), REQ-ARCH-220's C0 slice is run-local waits only: the target acceptance TTL is the approval deadline (REQ-RUN-336), and otherwise the wait is held.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-ARCH-220](../2_canonical_spec.md#req-req-arch-220), [REQ-RUN-601](../2_canonical_spec.md#req-req-run-601), [REQ-RUN-603](../2_canonical_spec.md#req-req-run-603), [REQ-RUN-606](../2_canonical_spec.md#req-req-run-606), [REQ-RUN-615](../2_canonical_spec.md#req-req-run-615), [REQ-RUN-624](../2_canonical_spec.md#req-req-run-624), [REQ-RUN-633](../2_canonical_spec.md#req-req-run-633)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-805](../2_canonical_spec.md#req-req-pos-805), [REQ-RUN-610](../2_canonical_spec.md#req-req-run-610)
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-315](../2_canonical_spec.md#req-req-plat-315), [REQ-PLAT-316](../2_canonical_spec.md#req-req-plat-316)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) section text above its table (the scheduler's C0 slice); [§3.8](../2_canonical_spec.md#s3-8) GATE-LIVE-0's share as amended (CELL-02c's three GATE-LIVE-0 runs); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv`'s OQ-01 rows.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R39b/R39a (REQ-ARCH-220), item A-17 (OQ-19 item 1); E015 (GATE-LIVE-0's share, A-06).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - R5:768, :770, :773, :777, :782, :791, :800 (`docs/design/R5_scheduling_triggers.md`)
  - X1:894 (`docs/design/X1_ontology_convergence.md`)
  - L5:493, :494 (`docs/design/L5_deployment_topologies.md`)
  - P7:678 (`docs/research/P7_ts_durable_runtimes.md`)
  - R5 Part R5-C, restart-safe waits and the long-running run lifecycle (R5:414), including §4.3 the explicit clock contract and the long-HITL profile (R5:458)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the OQ-12 and OQ-19 answers).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T16 (SD-015); T21 (SD-055); T23 (SD-057 streams and one-transaction commit); T25 (SD-061 the run lease and fence); T33 (SD-062 the content model, for encrypted content references); T36 (SD-066 the budget meter, whose accumulated counters the wait preserves); T41 (SD-073 the resumer, park and unpark).

## In scope — deliverables

1. **The wait record (SD-074).** Timer and HITL wait state persisting original identities, bindings, encrypted content references, deadlines as instants and accumulated counters independently of process lifetime; a tool call awaiting approval held as the durable `pending-approval` effect state inside its run with its authoritative arguments, resolvable from any surface through `DecisionPoint`. (REQ-RUN-601, REQ-POS-805)
2. **The C0 trigger schema and wait tiers.** The trigger schema with explicit target and tier contracts, the C0 kinds admitted and the later kinds (cron and interval, source triggers) refused with a typed reason; the wait and manual tiers with no private queue; under Amendment 1 (A-17) the target acceptance TTL taken as the approval deadline and otherwise the wait held; notifications never authorizing. (REQ-RUN-603, REQ-ARCH-220)
3. **Advances under the lease.** Every advance acquiring the run's lease and fence (T25) and refusing unavailable or unfenced ownership, independent of queued scheduling. (REQ-RUN-606)
4. **Sweeps and the start-up sweep.** Automatic wakes and sweeps skipping parked runs and their ancestors, with only an authorized unpark or cancel moving them, and skipping live and engine-bound runs as REQ-ARCH-220 requires; the engine's bounded, roots-before-children start-up sweep of eligible suspended runs under pinned bindings and exclusive fences, never treating lease expiry as proof of stopped compute; parked and actionable suspended runs listable without a client. (REQ-RUN-610, REQ-PLAT-315, REQ-PLAT-316, REQ-ARCH-220)
5. **Captured content in waits.** Trigger, inbox, approval and goal content encrypted from its first write under an explicit erasure scope (T33), never in wake payloads or raw ingress logs. (REQ-RUN-615)
6. **The long-HITL C0 slice (OQ-12 A; SD-199).** No long-HITL profile at C0: a request for one refused with the long-HITL typed refusal value this ticket owns (SD-199, consumed by T56), showing the earliest bound; accumulated budgets surviving restart; uncertain crash intervals recorded; no ordinary default relaxed. (REQ-RUN-624)
7. **Public seams and a kernel-free example.** Typed public seams for the wait part and a kernel-free adoption example with no reference UI, hosted engine or channel adapter, staged to kit S2 for LV-11. Ledger and effects kit cases for the above. (REQ-RUN-633)

## Out of scope

- The resumer, park and unpark: T41. In-doubt recovery: T39. The run lease: T25. The approval stages and the `DecisionPoint` implementation: T57, T58 (consume SD-074). Kernel durability: T78. The reference agent's listing surface: T95. The presets' use of the long-HITL refusal: T56, which consumes SD-199.
- Later slices: the C1 deadline waker and C2 full scheduler (REQ-ARCH-220); C2 cron, interval and source triggers (REQ-RUN-603); C1–C2 waker advances and wake sweeps (REQ-RUN-606, -610); C2 trigger, inbox and goal content (REQ-RUN-615); the C1 long-HITL profile surface (REQ-RUN-624); C1 notifications (REQ-PLAT-316); REQ-PLAT-315's C1 slice; complete trigger and inbox parts (REQ-RUN-633, C2).
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-04 (T115, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — A timer wait and a HITL wait written by one process are read back intact by a fresh process: identities, bindings, encrypted content references, deadlines as instants and accumulated counters. A pending-approval tool call stores its authoritative arguments in the run and resolves through `DecisionPoint` after the creating process is killed, with no client-carried history. (REQ-RUN-601, REQ-POS-805) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The C0 trigger kinds are admitted; a cron, interval or source trigger is refused with a typed reason. No private queue exists (a static check finds no in-memory wait queue outside the record), and a notification fixture never changes an authorization. (REQ-RUN-603, REQ-ARCH-220) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Amendment 1 (A-17): a wait with a target acceptance TTL takes the approval deadline (REQ-RUN-336, T41) as that TTL; a wait without one stays held and is never expired by a clock; with an injected clock past the deadline, resume applies the typed default deny. (REQ-ARCH-220) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — An advance attempted while another holder owns the lease, or without the fence, is refused and appends nothing; an advance with both proceeds; lease renewal is unaffected by a queued advance. (REQ-RUN-606) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Sweeps: a parked run and its ancestors are skipped by every automatic wake and sweep; an authorized unpark or cancel moves it; a live run (its lease held) and an engine-bound run are each skipped by a sweep, with nothing appended (REQ-ARCH-220). The start-up sweep visits roots before children, stops at its bound, takes each fence exclusively under the pinned bindings, skips parked runs, and never resumes a run whose lease merely expired without stop evidence. A listing call with no client attached returns every parked and actionable suspended run. (REQ-RUN-610, REQ-PLAT-315, REQ-PLAT-316, REQ-ARCH-220) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A byte scan of the store after a fixture approval and trigger finds no plaintext of their content; no wake payload or ingress log line carries it. (REQ-RUN-615) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — OQ-12 A: a long-HITL profile request is refused with SD-199's typed refusal value, which reports the earliest bound and is exported for T56; across a restart the accumulated budget counters are unchanged and an uncertain crash interval is recorded; every ordinary default is unchanged. (REQ-RUN-624) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The kernel-free example adopts the wait seams with no kernel, reference UI, hosted engine or channel adapter import (graph check), and the example and its kit cases are registered in the kit's S2 stage (a kit-manifest test lists them); running that stage on LV-11's CI-11a is T106's and T121's evidence (AC9). (REQ-RUN-633) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-220 and REQ-PLAT-315 on LV-02's CELL-02c (T103 at GATE-LIVE-0, whose three runs are in GATE-LIVE-0's 90-run share under Amendment 1, A-06; T121 at GATE-LIVE-1); REQ-PLAT-316 and REQ-RUN-601, -606, -610 and -624 on LV-02 (T103; T121); REQ-POS-805 and REQ-RUN-615 on LV-04 at GATE-LIVE-1 only (T115, 1b); REQ-RUN-603 on LV-11 (T106; T121) and REQ-RUN-633 on LV-11 at GATE-LIVE-1 (T121). REQ-PLAT-315, -316, REQ-POS-805 and REQ-RUN-615 are spine rows. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — ADRs: SD-074; SD-199, the long-HITL typed refusal value and the OQ-12 A ADR (owned here; T56 consumes both and writes no second one); the PR notes Amendment 1's A-17 slice of REQ-ARCH-220. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-220
REQ-PLAT-315
REQ-PLAT-316
REQ-POS-805
REQ-RUN-601
REQ-RUN-603
REQ-RUN-606
REQ-RUN-610
REQ-RUN-615
REQ-RUN-624
REQ-RUN-633

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority on every advance; notifications and history never authorize; encryption from the first write), **one ledger identity** (state durable before visible), **library of parts** (a kernel-free adoption path), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-074 Wait-record events, deadlines as instants, C0 trigger kinds (consumers T57, T78, T95); SD-199 the long-HITL typed refusal value and the OQ-12 ADR (REQ-RUN-624, REQ-SEC-623; consumer T56).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-055 (T21); SD-057 (T23); SD-061 (T25); SD-062 (T33); SD-066 (T36); SD-073 (T41).
- **Anchors to re-confirm at build time:** R5:768–800 (the row anchors); R5 Part R5-C and §4.3; X1:894; L5:493–494; P7:678.
- **Open questions and gaps:**
  - Gap MAP-RUN G-4 (class 3): answered by OQ-19 item 1 and written as Amendment 1 item A-17 (R39). AC3 builds the stated slice; nothing is withheld.
  - Gap MAP-RUN G-5 (class 3): answered by OQ-12 A (no amendment); AC7 and the SD-199 ADR record the reading, which T56 consumes.
  - Gap MAP-LEGS 1 (class 3): answered by OQ-01 and written as A-06: CELL-02c's GATE-LIVE-0 runs are funded in the 90-run share (HUMAN-H3); nothing is withheld here.
