# T89 — Verification integrity; verify kit

- **Sequence:** 90 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T87
- **Run:** `implement-spec spec=docs/tickets/090_T89__verification-integrity-verify-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 900 changed lines excl. generated/fixtures

## Goal

Make `verify` hold up under failure and tampering: verification attempts and their resources finite, durable and never replenished by restart or veto; original attempt identity and uncertainty holds kept until authoritative resolution; protected oracle code and expectations isolated from the subject, or strong verification refused (the G0-01t tamper case); verification content encrypted from its first write under separate custody; no critic or validator ever satisfying a principal action; and positive and negative oracle controls. Assemble the `verify` kit, with its `sandboxed-exec` path, and its docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.4](../2_canonical_spec.md#s9-4): [REQ-KRN-616](../2_canonical_spec.md#req-req-krn-616), [REQ-KRN-619](../2_canonical_spec.md#req-req-krn-619), [REQ-KRN-628](../2_canonical_spec.md#req-req-krn-628), [REQ-KRN-629](../2_canonical_spec.md#req-req-krn-629), [REQ-KRN-630](../2_canonical_spec.md#req-req-krn-630), [REQ-KRN-632](../2_canonical_spec.md#req-req-krn-632)
- **Spec sections:** [§9.4](../2_canonical_spec.md#s9-4) section text above its table (the `verify` part and its C0 slice); [§3.4.1](../2_canonical_spec.md#s3-4-1) (gate condition G0-01t and the scripted protected-file edit); [§3.8](../2_canonical_spec.md#s3-8) (GATE-LIVE-0's share as amended for CELL-10b); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-02t and INJ-04j (the conditions AC9 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K6:579, :582, :591, :592, :593, :595 (`docs/design/K6_verification_fabric.md`)
  - K6-A to K6-C, the C0 validator side and its acceptance: K6:93–410 and K6:641 (`docs/design/K6_verification_fabric.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T19 (SD-048: `StandaloneKit` and the stage runner); T87 (SD-140: validator records, the pass rule and the verification summary).

## In scope — deliverables

1. **Finite, durable attempts.** Verification attempts, repairs, retries, replans, deadlines and resource reservations bounded, recorded durably and not replenished by a restart or a repeated veto. (REQ-KRN-616)
2. **Holds until resolution.** A lost response, a cooperative timeout or an unresolved effect keeping its original attempt identity and its uncertainty and resource holds until an authoritative result resolves it, no verdict invented meanwhile. (REQ-KRN-619)
3. **Protected-oracle isolation or refusal.** Protected oracle code, expectations, controller and result authority isolated from subject writes and execution interference through the sandbox's protected paths, or strong verification refused; the protected-file edit of the tamper case detected and recorded. (REQ-KRN-628)
4. **Verification content custody.** Captured verification content encrypted from its first write under its own custody scope, read only with current scoped access, invalidated by erasure, and released as plaintext only by an explicit export decision. (REQ-KRN-629)
5. **No critic satisfying a principal action.** A critic or validator outcome never satisfying a principal or human-interactive authority action, and presence-required exceptions unavailable without an admitted verifier. (REQ-KRN-630)
6. **Oracle controls.** Positive and negative oracle controls, stale and tampered evidence, semantic-output failure, finite recovery and real protected-executor enforcement in the fixture verification, with the controls exported for the leg harness. (REQ-KRN-632)
7. **The `verify` kit and docs page.** S0–S4 on T19's runner plus the `sandboxed-exec` path, and the part's docs page. (REQ-KRN-628, REQ-KRN-632)

## Out of scope

- The task contract, `OutcomeRecord`, the pass rule, the test-command validator and the completion gate: T87. Strategies, `verify-retry` included: T88.
- The sandbox's protected paths: T46, T61. The keystore and content store: T32, T50, T33. The export decision: T70; `content.export`: T79.
- The eval's protected tests and the seeded tamper case as a benchmark fixture: T91, T92, T100.
- Later slices: the verification fabric, controller and result authority isolation (C1), eval integrity (E4, C1) and the public verification layer (the C1 slices of REQ-KRN-628 and -632) (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-10 (T105; T121), LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — Each bounded quantity (attempts, repairs, retries, replans, deadlines, reservations) stops at its limit; its counter survives a restart; a repeated veto does not reset it. (REQ-KRN-616) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A validation killed mid-run and resumed keeps its attempt identity and its holds; a lost response and a cooperative timeout each keep theirs; no verdict is recorded until an authoritative result arrives. (REQ-KRN-619) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — With the protected test file and expectations under the sandbox's protected paths, a subject edit of them is refused and recorded; with protection unavailable, strong verification refuses with a typed reason instead of scoring. (REQ-KRN-628) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A byte scan finds no plaintext verification content in the fixture store; its key is in its own custody scope; a read without current scoped access is refused; after erasure the content reads `erased`; plaintext leaves only under an explicit export decision. (REQ-KRN-629) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A passing validator outcome during a pending approval leaves the approval pending and its call undispatched until the principal answers; a presence-required exception is unavailable with no admitted verifier. (REQ-KRN-630) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The fixture suite runs a positive control (a known-good patch passes) and a negative control (a known-bad patch fails), stale and tampered evidence (both refused), a semantic-output failure, finite recovery, and an attempt to run the oracle outside the protected executor (refused). (REQ-KRN-632) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The `verify` kit passes S0–S4 and its `sandboxed-exec` path with no kernel import; the docs page exists and its snippets run against the kit's fixtures. (REQ-KRN-628, REQ-KRN-632) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-628 on LV-01 under gate condition G0-01t, the seeded tamper case among the three gate cases with the harness's scripted protected-file edit (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-632 on LV-01 (T101; T121); REQ-KRN-629 on LV-01, its encryption clause by the byte scan in every run and its export clause by the HOST-01b step after each run (T101 at GATE-LIVE-0, bound by T100 under SR-03; T121); REQ-KRN-619 on LV-02 (T103; T121); REQ-KRN-616 on LV-10's CELL-10b, whose three GATE-LIVE-0 runs are in GATE-LIVE-0's 90-run share under the OQ-01 answer (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-630 on LV-04 (T115, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-619 on LV-02 by INJ-02t (a SIGKILL while the verify step runs its test command, then resume); REQ-KRN-630 on LV-04 by INJ-04j (a passing validator outcome during a pending approval). AC2 and AC5 cover the same branches at fixture layer. The live condition itself is owed to T103, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-619, -630) *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-616
REQ-KRN-619
REQ-KRN-628
REQ-KRN-629
REQ-KRN-630
REQ-KRN-632

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule), **enforced safety by default** (encryption from the first write; current authority; no approval satisfied by a critic), **one ledger identity** (holds and attempts are durable facts; an unknown is never a verdict), **live-first acceptance** (no false passes), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19); SD-140 (T87).
- **Anchors to re-confirm at build time:** K6:579, :582, :591–595 (the row anchors); K6:93–410; K6:641.
- **Kit:** the `verify` kit (S0–S4 and the `sandboxed-exec` path) and docs page are this ticket's.
- **Open questions and gaps:**
  - Gap MAP-LEGS item 1 (class 3, OQ-01, answered): GATE-LIVE-0's release is 90 run-equivalents, which funds CELL-10b's three gate runs (AC8).
  - Gap MAP-HAR R-HOST01b (class 1): the HOST-01b export step at GATE-LIVE-0 uses T79's `content.export`, which is in the pre-G0 set (AC8).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-02t and INJ-04j for this ticket's residual rows (AC9); nothing here is withheld.

> Amended 2026-11-27: this ticket also depends on T87a, the run-time insert at chain row 88a of `00_MANIFEST.md` (`088a_T87a__verdict-records-and-kernel-binding.md`; see that manifest's `## Plan extensions` line of 2026-11-27T08:53:23Z). By the coordinator's ruling 1 for T87 of 2026-11-27, a gitignored work file cited by name and SHA256, `2026-11-27-T87-ruling-1.txt` (`6d14714d425528fc89cad9e0518162e494f006e0ee587d51e95e425f4466a9a7`), T87's recording of verdicts moved to T87a: the two kinds `verify.requirement.verdict` and `verify.task.verdict`, `verify`'s builders, which fill `createCompletionGate`'s decision `drafts`, the commit-first rule and the refusal of a verification append to a terminal subject run. T87a also makes the gate's token bind the head after its own validation records (T87a ruling 2, 2026-11-27). Where this contract records or reads a verdict (AC2's "no verdict is recorded until an authoritative result arrives"), read T87a's kinds and builders. The `verify` kit (deliverable 7) runs `VERIFY_CASES` with T87a's cases among them. SD-140, the task contract, `OutcomeRecord`, the pass rule, the test-command validator and the completion gate stay T87's (ADR-282), as § Out of scope and Load's Earlier tickets say. Nothing else here changes.

> Amended 2026-11-27: split at the isolation-and-custody seam by the coordinator's ruling 1 for T89 of 2026-11-27 on this ticket's plan check, which sized it at about 2,410 changed lines raw, about 3,860 with its 60% margin, against its 900-line budget read at 1.75 times (about 1,575). Both are gitignored work files, cited by name and SHA256: `2026-11-27-T89-ruling-1.txt` (`ca8e41a95422d0b6f8ef5b193261d9caaf9ed0130e4e252597887881f2bbbc09`) and `T89-plan-check.md` (`05209876fab04d1d7243c8681507c304603003a5deb1887767bc0c6a4b804902`). The run-time insert T89a, at chain row 90a of `00_MANIFEST.md` (`090a_T89a__protected-oracle-custody-and-docs-page.md`; see that manifest's `## Plan extensions` line of 2026-11-27T17:47:32Z), takes from this contract: deliverable 3, protected-oracle isolation or refusal and the tamper case; deliverable 4, verification content custody; deliverable 6's tampered-evidence and outside-the-executor controls, which join `ORACLE_CONTROLS`; deliverable 7's docs page (the README and its test) and the kit's protected cases; AC3; AC4; AC6's two controls (the tampered half of "stale and tampered evidence (both refused)", and "an attempt to run the oracle outside the protected executor (refused)"); AC7's docs half ("the docs page exists and its snippets run against the kit's fixtures"); and AC8's rows for REQ-KRN-628, REQ-KRN-629 and REQ-KRN-632's moved part (D-T89-8). Where the Goal ("protected oracle code and expectations isolated from the subject, or strong verification refused (the G0-01t tamper case); verification content encrypted from its first write under separate custody" and "and its docs page"), § Cross-cutting invariants' **enforced safety by default** ("encryption from the first write"), Notes' Kit line ("and docs page are this ticket's") and Notes' gap MAP-HAR R-HOST01b line name this ticket as the source of those items, read T89a. REQ-KRN-629 goes with AC4: T89a stamps it whole, and this ticket does not, although its `## Requirement IDs` section still lists it. REQ-KRN-628 and REQ-KRN-632 are stamped as parts by both, each naming the part the other holds: for REQ-KRN-628, this ticket's part is the kit's `sandboxed-exec` path (`sandbox_unavailable`), and T89a's the oracle's isolation or refusal and the tamper case; for REQ-KRN-632, this ticket's part is `ORACLE_CONTROLS` with `checkControl` (the positive, negative, stale and semantic-output controls and finite recovery), and T89a's the tampered-evidence and outside-the-executor controls with actual protected-executor enforcement. T89a opens REQ-KRN-628's LV-01 row naming both parts, REQ-KRN-629's row, and REQ-KRN-632's row for its own part only, beside this ticket's D-T89-4. The generated index keeps all six ids at this ticket. This ticket kept deliverables 1, 2 and 5, deliverable 6's other controls with `ORACLE_CONTROLS` and `checkControl` exported for the leg harness, deliverable 7's kit (`construct` and `kit`, S0–S4 on T19's runner, S3 running `VERIFY_CASES` with `INTEGRITY_CASES`, the `sandboxed-exec` path over a stand-in placement, and the bare-loop adopter), AC1, AC2, AC5, AC6's other controls, AC7's kit half, AC8's rows for REQ-KRN-616, -619 and -630 and REQ-KRN-632's part (D-T89-1 to -4), AC9 and the universal phase-gate AC, and stamped REQ-KRN-616, -619 and -630 whole and REQ-KRN-628 and -632 as parts (ADR-285). ADR-285 decision 8 names the exports T89a extends and what it supplies. The size budget stays 900.
