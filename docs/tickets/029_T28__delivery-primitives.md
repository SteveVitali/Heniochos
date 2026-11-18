# T28 — Delivery primitives

- **Sequence:** 29 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T21
- **Run:** `implement-spec spec=docs/tickets/029_T28__delivery-primitives.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 670 changed lines excl. generated/fixtures

## Goal

Start the `effects` part with its delivery primitives, the vocabulary every effect is recorded and recovered under: `heniochos/effect-class@1` recorded per run, the idempotency modes with `none` refused for idempotent tools, the per-class delivery table with no exactly-once claim, the deterministic `RecoveryPlan` recorded with every intent, the default idempotency key and what may never enter it, and the failure classes with an attempt cap enforced from a durable attempt count. The EffectGate that uses them is T37; recovery that acts on them is T39–T41.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-803](../2_canonical_spec.md#req-req-pos-803), [REQ-RUN-304](../2_canonical_spec.md#req-req-run-304), [REQ-RUN-310](../2_canonical_spec.md#req-req-run-310), [REQ-RUN-311](../2_canonical_spec.md#req-req-run-311), [REQ-RUN-312](../2_canonical_spec.md#req-req-run-312), [REQ-RUN-320](../2_canonical_spec.md#req-req-run-320), [REQ-RUN-321](../2_canonical_spec.md#req-req-run-321)
- **Spec sections:** [§5.2](../2_canonical_spec.md#s5-2) section text above its table (responsibility, standalone adoption, tiers); [§2.7](../2_canonical_spec.md#s2-7) (the effect flow); [Appendix D.2](../2_canonical_spec.md#appx-d) (the `effect.class@1` domain).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P7:676 (`docs/research/P7_ts_durable_runtimes.md`)
  - R3:1087, :1095, :1096, :1097, :1106, :1107 (`docs/design/R3_effect_transaction_model.md`)
  - R3 the effect transaction model, classes, modes, delivery and keys around R3:1087–1107 (`docs/design/R3_effect_transaction_model.md`; read the part sections those rows cite)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-SCOPE-307's key clause, which this ticket's key rule governs).
- **Earlier tickets:** T3 (SD-025 `canonicalize` and `digest` for the key); T9 (SD-032 effect lifecycle types and the pure idempotency-key derivation); T16 (SD-015); T21 (the kind registry the intent and attempt events go through); T23 (commit groups, through which attempts become durable).

## In scope — deliverables

1. **Classes and modes (over T9's SD-032 class and mode types; no second type here).** The `effects` package (from T1's template); `heniochos/effect-class@1` adopted unchanged and recorded per run, `observe` kept distinct from `pure`; an `idempotent` tool declaring `natural`, `precondition` or `key`, with `none` refused by the registry; `compensable` and `irreversible` tools allowed to forward the key while recovery never relies on it. (REQ-RUN-310, REQ-RUN-311)
2. **Delivery table.** Delivery per class as REQ-RUN-312 fixes it, and no part claiming exactly-once execution of an external action; failures classified as fatal, retryable-after-delay or transient; the attempt-cap rule enforced from a durable attempt count, so a killed attempt still counts (SD-197; settling an effect on the cap is T40's). (REQ-RUN-312, REQ-POS-803)
3. **`RecoveryPlan` (SD-067).** For every intent, a recovery plan with the four fields REQ-RUN-304 lists, computed deterministically from the five inputs it names and recorded with the intent; a pure merge that makes the recorded plan more cautious when the current definition's class rose; a resume-side rule that a tool the registry no longer has is never re-executed. (REQ-RUN-304)
4. **Keys (SD-067).** REQ-RUN-320/-321's key input and exclusion rule over T9's pure derivation function, with no second derivation: the default idempotency key over `{ runId, effect }`, stable over every attempt, writer, takeover and recovery of one effect, tied to the intent's argument digest and forwarded by `key`-mode tools; provider call ids, attempt numbers and fences excluded from every key. (REQ-RUN-320, REQ-RUN-321)
5. **Effects kit cases** for the above, for T73's effects kit.

## Out of scope

- The EffectGate (begin, dispatch with marker, settle, resolve): T37. In-doubt recovery, recovery guards and the resumer: T39, T40, T41.
- Settling an effect on the attempt cap over the dispatch markers (REQ-RUN-341): T40, which consumes this ticket's cap rule and durable count (SD-197).
- Tools forwarding keys and declaring modes: T54, T69. The run lease: T25.
- Fork key behaviour (REQ-RUN-321's C1 slice: forks are C1).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The class vocabulary equals the registered `effect.class@1` domain; a run records its class set; `observe` and `pure` are distinct values with distinct delivery. (REQ-RUN-310) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Registering an `idempotent` tool with mode `none` is refused; each of `natural`, `precondition` and `key` is accepted; a `compensable` tool forwarding a key passes, and a recovery-plan fixture for it never depends on the key. (REQ-RUN-311) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A table test of the delivery rule over all five classes; no API or record carries an exactly-once claim (API-report check). (REQ-RUN-312, REQ-POS-803) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Each failure is classified as one of the three classes; with the attempt count durable in the ledger, an attempt killed before it records an outcome still counts against the cap, and the cap refuses the next attempt. (REQ-POS-803) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `RecoveryPlan` derivation is pure and total over the input grid (property test); the plan is recorded with the intent; the merge with a higher current class is never less cautious than either input; a tool absent from the registry yields a plan that does not re-execute. (REQ-RUN-304) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The key is equal across two attempts, a takeover and a recovery of the same effect, and differs when the argument digest differs; an injected provider call id, attempt number or fence in the key input fails a test. (REQ-RUN-320, REQ-RUN-321) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-RUN-304 and -310 on LV-01 (T101, three cases; T121, all cases); REQ-POS-803, REQ-RUN-312, -320 and -321 on LV-02 (T103; T121); REQ-RUN-311 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 leg conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the LV-02 cells first written as unscorable: REQ-RUN-321 by INJ-02g (COMPOSED, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T103, T121): inside the leg's B4-edit kill runs, a 529 overload with retry-after so the kernel's bounded retry re-sends the model call, expecting no provider call id, attempt number or fence in the key and the same key before the kill and after the takeover raises the fence (the fork clause stays C1); REQ-POS-803 by INJ-02j (COMPOSED, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T103, T121): the same effect cut off at B3 three times, expecting the attempt cap (default 3) to count the durable markers so a killed attempt counts, and the effect to settle `tool_error{resource_limit, crash_loop}` (the settle is T40's; this ticket's cap rule and count feed it). AC4 and AC6 cover the same branches at fixture layer. The live condition itself is owed to T103 and T121 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADRs: SD-067 (REQ-RUN-320/-321's key input and exclusion rule over T9's derivation function, with no second derivation; `RecoveryPlan`); SD-197 (the attempt-cap rule and the durable attempt count, consumed by T40). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-803
REQ-RUN-304
REQ-RUN-310
REQ-RUN-311
REQ-RUN-312
REQ-RUN-320
REQ-RUN-321

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (accepted, performed and stopped are separate durable facts; state durable before visible), **reserved strings** (`effect.class@1` exactly), **live-first acceptance**, **library of parts**, **precedence and the settled-wording table** (SR-11: the design key rule governs REQ-SCOPE-307's call-id clause); and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-067 REQ-RUN-320/-321's key input and exclusion rule over T9's derivation function and class and mode types (no second derivation), and `RecoveryPlan`; SD-197 the attempt-cap rule and the durable attempt count (REQ-POS-803), which T40 consumes when it settles an effect on the cap over the dispatch markers (REQ-RUN-341).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-025, SD-026 (T3); SD-032 (T9: the class and mode types and the pure key derivation); SD-015 (T16).
- **Anchors to re-confirm at build time:** R3:1087–1107; P7:676.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): INJ-02g and INJ-02j define the LV-02 cells first written as unscorable (AC8; gap MAP-RUN G-8); none stays undefined.
  - SR-11: REQ-SCOPE-307 (T25) derives a key from the call id; REQ-RUN-320/-321 here govern, and the call id never enters the key.
