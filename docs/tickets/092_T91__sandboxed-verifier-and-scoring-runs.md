# T91 — Sandboxed verifier and scoring runs

- **Sequence:** 92 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T89
- **Run:** `implement-spec spec=docs/tickets/092_T91__sandboxed-verifier-and-scoring-runs.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1080 changed lines excl. generated/fixtures

## Goal

Build the C0 scorer and its scoring runs in `evals`: a sandboxed verifier that runs after the subject in its own sandbox placement, receives only declared artifacts and clears stale result files first; the reward-file contract `heniochos/verifier@1` running the case's protected test command; the protected oracle and clean environment with no inherited subject authority; one separate scoring run per scoring attempt; and cause-based missingness in which instrument failures are not-scorable, never a zero. It owns SD-161 (the scoring-run shape) and SD-162 (the verifier contract, its separate placement and the C0 scorer component), which T92, T100 and T101 consume.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-819](../2_canonical_spec.md#req-req-arch-819), [REQ-ARCH-820](../2_canonical_spec.md#req-req-arch-820)
  - [§11.2](../2_canonical_spec.md#s11-2): [REQ-EVAL-117](../2_canonical_spec.md#req-req-eval-117), [REQ-EVAL-304](../2_canonical_spec.md#req-req-eval-304), [REQ-EVAL-306](../2_canonical_spec.md#req-req-eval-306), [REQ-EVAL-527](../2_canonical_spec.md#req-req-eval-527), [REQ-EVAL-532](../2_canonical_spec.md#req-req-eval-532)
- **Spec sections:** [§11.2](../2_canonical_spec.md#s11-2) section text above its table (the `evals` part and its C0 slice); [§3.4.1](../2_canonical_spec.md#s3-4-1), the deterministic-elicitation item (G0-01t makes REQ-EVAL-527 scorable at GATE-LIVE-0) and the LV-01 hold rule.
- **Registry:** `docs/2_canonical_spec_artifacts/reserved-values-amendment-1.csv`, the E3 reward-file reasons of `outcome.not-scorable-reason@1` (A-01).
- **Leg amendment:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`, the LV-01 row for HOST-01s (spec [§3.4.2](../2_canonical_spec.md#s3-4-2)); X4r1 `leg-corrections.csv` line 41 (G0-01t).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - E1:647 (`docs/research/E1_eval_primitives.md`)
  - E3:831, :833 (`docs/design/E3_benchmark_interop.md`)
  - E4:586, :591 (`docs/design/E4_bundles_integrity.md`)
  - X2:911, :912 (`docs/design/X2_scenario_walks.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T86 (SD-159: the measurement records and the not-scorable domain); T87 (SD-140: validator records and the pass rule); T89 (the protected-oracle rule REQ-KRN-628 and finite attempts); T46 (SD-090) and T61: the sandbox provider and the macOS backend with its protected paths; T5 (SD-028: `outcome@1`).

## In scope — deliverables

1. **The sandboxed verifier (SD-162).** The verifier runs after the subject in a sandbox placement separate from the subject's; it sees only its declared artifacts, removes stale result files before it starts, and its output is validated ahead of any recorded score; the C0 scorer is a reward-file verifier running the case's protected test command, inside the graph with no `evals` → `verify` import. (REQ-EVAL-117)
2. **The reward-file verifier contract.** `heniochos/verifier@1` with kind `reward-file`, implemented clause by clause as REQ-EVAL-304 states it: the stale-file clear and its `stale_clear_failed` failure, the reward file's precedence over the exit code, the `reward.json` and `reward.txt` order, `reward_key_missing`, and the timeout as instrument not-scorable, each reason from `outcome.not-scorable-reason@1`. (REQ-EVAL-304)
3. **Protected instruments.** Expected results, instrument closure, result writer and clean environment each protected apart from the subject, by enforcement the backend actually supports, with no subject authority inherited; instruments are validated exact tuples executed outside subject authority, and generated tests stay subject artifacts. C0 slice; no `eval-integrity@1` (C1). (REQ-EVAL-527, REQ-ARCH-819)
4. **Scoring runs (SD-161).** One scoring run per scoring attempt, its header caused by the subject run's terminal event and carrying the trial's correlate keys; no score event appended to a subject run or the system stream; scoring only after the subject is sealed. (REQ-EVAL-306, REQ-EVAL-532)
5. **Cause-based missingness.** Valid subject failures kept distinct from instrument, infrastructure, policy and unknown missingness; missing or malformed rewards, timeouts and zero executed assertions are not-scorable, never a task score of zero; the executed-assertion receipt key fixed with the SETUP benchmark fixture. (REQ-ARCH-820, REQ-EVAL-532)
6. **Evals kit cases** for 1–5, written so T92's `evals` kit runs them. (REQ-EVAL-117, REQ-EVAL-304, REQ-EVAL-306, REQ-EVAL-527, REQ-EVAL-532, REQ-ARCH-819, REQ-ARCH-820)

## Out of scope

- The measurement records and the domain: T86. The validator and pass rule: T87. Finite attempts and the protected-oracle rule in `verify`: T89. The local-task runner, the `evals` kit and docs page: T92.
- The scripted protected-file edit for G0-01t and the case pre-registration: T100, T101.
- Later slices: REQ-EVAL-527's C1 sealed closure and `eval-integrity@1` (REQ-EVAL-526, C1); REQ-EVAL-532's C1 slice (hand-off §5.1; gap MAP-MS R3).
- The live closures: LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — In a fixture trial the verifier starts only after the subject's terminal, in a placement whose profile differs from the subject's; an undeclared workspace file is absent from the verifier's view; a planted stale result file is cleared before the run, and output failing validation records no score. (REQ-EVAL-117) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `heniochos/verifier@1` fixtures: a stale reward file that cannot be cleared reports `stale_clear_failed`; a reward file disagreeing with the exit code wins; with both present `reward.json` is read, and a nested or non-finite `reward.json` is refused with its reason; a missing declared key reports `reward_key_missing`; a timeout reports instrument not-scorable. Every reason is a value of `outcome.not-scorable-reason@1`. (REQ-EVAL-304) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A subject write to the protected test file, the expected results or the result writer is refused by the sandbox and recorded; the verifier runs with no subject grant (its decision basis names no subject authority); a test file generated by the subject is scored as a subject artifact, not as an instrument; an instrument tuple that differs from its validated tuple is refused. (REQ-EVAL-527, REQ-ARCH-819) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Two scoring attempts produce two scoring runs, each header caused by the subject's terminal event with the trial's correlate keys; an attempt to append a score to the subject run or the system stream is refused; no scoring run starts before the subject is sealed. (REQ-EVAL-306, REQ-EVAL-532) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Fixtures for a missing reward, a malformed reward, a timeout and a run with zero executed assertions each record not-scorable with its instrument reason and no score of zero; a subject that fails its tests records a scored failure; aggregates over them follow T86's denominator rule. (REQ-ARCH-820, REQ-EVAL-532) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-819, -820, REQ-EVAL-117, -306 and -532 on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1); REQ-EVAL-304 on LV-01 under its Amendment 1 condition HOST-01s, two extra model-free scoring runs (T101 at GATE-LIVE-0, bound by T100 under SR-03; T121 at GATE-LIVE-1); REQ-EVAL-527 on LV-01 under gate condition G0-01t, the seeded tamper case among the three gate cases with the harness's scripted protected-file edit (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — ADR: SD-161 (the scoring-run shape: `runClass: 'scoring'`, causes, scorer identity, verifier events) and SD-162 (the verifier contract, its separate placement, the C0 scorer component and the executed-assertion receipt key fixed with the SETUP benchmark fixture). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-819
REQ-ARCH-820
REQ-EVAL-117
REQ-EVAL-304
REQ-EVAL-306
REQ-EVAL-527
REQ-EVAL-532

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (the verifier is sandboxed and holds no subject authority), **one ledger identity** (scores live in scoring runs; no fact after a terminal subject), **live-first acceptance** (an instrument failure is not-scorable, counted separately, never a pass or a zero), **reserved strings** (the verifier contract and reason values exactly as registered), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8: no `evals` → `verify` import).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-161 Scoring-run shape (runClass scoring, causes, scorer identity, verifier events); SD-162 Reward-file verifier contract and separate-sandbox placement; C0 scorer component (ADR).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-028 (T5); SD-015 (T16); SD-090 (T46); SD-159 (T86); SD-140 (T87).
- **Anchors to re-confirm at build time:** E1:647, E3:831, :833, E4:586, :591, X2:911, :912 (the row anchors).
- **Kit:** this ticket adds cases to the `evals` kit; the kit is T92's.
- **Open questions and gaps:**
  - Gap MAP-MS G2 (class 2): this ticket owns the C0 scorer, a reward-file verifier running the protected test command (AC1, AC2, AC7).
  - Gap MAP-MS G3 (class 2): the executed-assertion receipt key is fixed here with the SETUP benchmark fixture (AC5, AC7).
  - Gap MAP-MS R3 (class 1): REQ-EVAL-526 is C1; `eval-integrity@1` is not built, and G0-01t makes the tamper cell scorable (AC6).
  - OQ-02 (answered Mixed; A-07): HOST-01s defines REQ-EVAL-304's missing-key and timeout cells; the timed-out instrument is designed missing data (§3.4.1 hold rule).

> Amended 2026-11-27: this ticket also depends on T89a, the run-time insert at chain row 90a of `00_MANIFEST.md` (`090a_T89a__protected-oracle-custody-and-docs-page.md`; see that manifest's `## Plan extensions` line of 2026-11-27T17:47:32Z). By the coordinator's ruling 1 for T89 of 2026-11-27, a gitignored work file cited by name and SHA256, `2026-11-27-T89-ruling-1.txt` (`ca8e41a95422d0b6f8ef5b193261d9caaf9ed0130e4e252597887881f2bbbc09`), the protected-oracle rule in `verify` (REQ-KRN-628) moved from T89 to T89a: the oracle's protected entries in the test command's identity, the check over the subject's and the oracle's admitted profiles, the typed refusal `oracle_unprotected` when protection is unavailable, and `evidence_tampered`, with real `/usr/bin/sandbox-exec` cases in `tooling/test/`. Where Load's Earlier tickets ("T89 (the protected-oracle rule REQ-KRN-628 and finite attempts)") and § Out of scope ("Finite attempts and the protected-oracle rule in `verify`: T89.") name T89 as the source of the protected-oracle rule, read T89a; finite attempts stay T89's (ADR-285). This ticket's protected instruments (deliverable 3, AC3) stay its own, in `evals`, with no `evals` → `verify` import. Nothing else here changes.
