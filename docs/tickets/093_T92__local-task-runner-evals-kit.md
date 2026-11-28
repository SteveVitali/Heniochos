# T92 — Local-task runner; evals kit

- **Sequence:** 93 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T91
- **Run:** `implement-spec spec=docs/tickets/093_T92__local-task-runner-evals-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Ship the C0 eval runner in `evals`: the `local-task` runner, which walks one content-addressed dataset version K times, assigns every trial an identity, runs the subject through an injected in-process Engine, seals the subject run, scores it with T91's test-command scorer in a separate scoring run, and aggregates from the score records; the C0 identity manifest; first-write encryption of dataset content in scoped custody; and the `evals` kit (S0–S4, with its S6 binding), docs page and adoption example.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§11.2](../2_canonical_spec.md#s11-2): [REQ-ARCH-1501](../2_canonical_spec.md#req-req-arch-1501), [REQ-EVAL-501](../2_canonical_spec.md#req-req-eval-501), [REQ-EVAL-506](../2_canonical_spec.md#req-req-eval-506)
- **Spec sections:** [§11.2](../2_canonical_spec.md#s11-2) section text above its table (the `evals` part, its kit and its C0 slice).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - E4:560, :565 (`docs/design/E4_bundles_integrity.md`)
  - E4 §3.2, the identity manifest whose C0 subset this ticket binds (`docs/design/E4_bundles_integrity.md`; gap MAP-MS R4)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T2 (SD-150: the trailing `signal` option); T19 (SD-048: `StandaloneKit` and the stage runner); T38 (SD-069: projections); T44 (SD-085: `createModelClient`); T48 (SD-092: the workspace manifest and `workspace.materialize`); T86 (SD-159, SD-160: measurement records with the not-scorable reason domain, and the dataset version); T91 (SD-161, SD-162: the scoring-run shape and the C0 scorer).

## In scope — deliverables

1. **The `local-task` runner (SD-163).** The C0 slice of REQ-EVAL-310 with no imported environments: iteration of one content-addressed dataset version over K replicates; each trial's identity (case, replicate, cell); the subject run through the in-process Engine, injected as the `contracts/engine` type; the subject run sealed before scoring; verification by T91's test-command scorer in a separate scoring run; per-trial scores and not-scorable outcomes recorded on T86's records; the C0 aggregate (scored and not-scorable counts per scorer) computed from those records and not from the C1 P-eval rows. (REQ-ARCH-1501)
2. **The C0 identity manifest (SD-163).** The canonical source, run, experiment, cell, trial, attempt, case and scorer identities and the committed cuts bound with an explicit prefix or terminal status, over E4 §3.2's C0 subset (gap MAP-MS R4). (REQ-EVAL-501)
3. **Dataset content custody.** Captured and protected dataset content encrypted from its first write in scoped custody, keys and credentials excluded from any bundle. (REQ-EVAL-506)
4. **The `evals` kit, docs page and adoption example.** S0–S4 on T19's runner with the S6 binding to LV-01; a standalone adoption example that runs the runner over a hand-rolled engine fake with no kernel import; the part's docs page. (REQ-ARCH-1501, REQ-EVAL-501)

## Out of scope

- Measurement records and the dataset format: T86. The scorer, the reward-file verifier and the separate scoring sandbox: T91.
- The default coding definition the runner's subject uses: T93; the sdk composition: T94. The leg harness and the 12 benchmark cases as SETUP's fixture: T100, T101.
- Later slices: imported environments and the full REQ-EVAL-310 runner, the C1 capsule (REQ-EVAL-501's C1 slice), REQ-EVAL-506's C1 slice, and the P-eval wide rows (hand-off §5.1).
- The live closure: LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1 on all cases).

## Acceptance criteria

- [ ] AC1 — Over a fixture dataset version and K = 3, the runner produces one trial per case and replicate with its identity, each subject run sealed before its scoring run starts (a write to a sealed run is refused), each scoring run separate from its subject run; a case whose verifier cannot score records a typed not-scorable outcome with its source-qualified reason; the aggregate equals the counts recomputed from the score records. (REQ-ARCH-1501) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The identity manifest binds each identity kind and each committed cut with an explicit prefix or terminal status; a manifest missing any C0 identity, or a cut with neither status, fails validation; the PR re-confirms the C0 subset against E4 §3.2. (REQ-EVAL-501) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A byte scan finds no plaintext dataset content in the fixture store from the first write on; a bundle built from a run holds no key or credential (fake-credential canaries absent). (REQ-EVAL-506) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The `evals` kit passes S0–S4 with no kernel import, its S6 stage is bound to LV-01, the adoption example runs in CI, and the docs page's snippets run against the kit's fixtures. (REQ-ARCH-1501, REQ-EVAL-501) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-1501, REQ-EVAL-501 and -506 on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1 on all cases). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — ADR: SD-163, recording the C0 identity-manifest subset (gap MAP-MS R4). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1501
REQ-EVAL-501
REQ-EVAL-506

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (`evals` is standalone-required with its kit and an adoption without the kernel), **enforced safety by default** (encryption from the first write), **one ledger identity** (scores derive from records; a not-scorable cell is missing data, never zero), **live-first acceptance**, **secrets**, **reserved strings** (`outcome.not-scorable-reason@1`), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-163 local-task runner, trial identity, seal rule, C0 identity manifest.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-150 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19); SD-069 (T38); SD-085 (T44); SD-092 (T48); SD-159, SD-160 (T86); SD-161, SD-162 (T91).
- **Anchors to re-confirm at build time:** E4:560, :565 (the row anchors); E4 §3.2.
- **Kit:** the `evals` kit (S0–S4, S6 bound to LV-01), docs page and adoption example are this ticket's.
- **Open questions and gaps:**
  - Gap MAP-MS R4 (class 2): this ticket reads E4 §3.2's C0 identity-manifest subset and records it in SD-163's ADR (AC2, AC6).
  - Gap MAP-MS G2 (class 2): the C0 scorer is T91's (SD-162), consumed here.
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.

> Amended 2026-11-28: split at the producer/consumer seam by the coordinator's ruling 1 for T92 of 2026-11-28 on this ticket's plan check, which sized it at about 2,100 changed lines raw, about 3,360 with its 60% margin, against its 1,100-line budget read at 1.75 times (about 1,925). Both are gitignored work files, cited by name and SHA256: `2026-11-28-T92-ruling-1.txt` (`68b20db111e0ff6eaa57f783fe79a8a49601b5725fc6f414699f578b0000063d`) and `T92-plan-check.md` (`0201c91a4bc6d5184b91bf2a5e30f4f15b76a18e070120133d0336c046afb92b`). The run-time insert T92a, at chain row 93a of `00_MANIFEST.md` (`093a_T92a__evals-kit-docs-and-adoption-example.md`; see that manifest's `## Plan extensions` line of 2026-11-28T02:15:38Z), takes from this contract: deliverable 4's kit stages S2 (the bare-loop adopter), S4 (the knob case of each configuration key) and S6 (bound to LV-01), over this ticket's kit-ready cases; deliverable 4's docs page (`packages/evals/README.md` and its test); deliverable 4's adoption example (`examples/evals/local-task.ts`, run from `examples/evals/score.ts`, whose `examples/index.csv` row stays `contracts;evals`); D-T86-2's close; AC4; and AC5's rows for the parts of REQ-ARCH-1501 and REQ-EVAL-501 that AC4 holds (D-T92-4). Where the Goal ("and the `evals` kit (S0–S4, with its S6 binding), docs page and adoption example"), deliverable 4, § Cross-cutting invariants' **library of parts** ("`evals` is standalone-required with its kit and an adoption without the kernel") and Notes' Kit line ("the `evals` kit (S0–S4, S6 bound to LV-01), docs page and adoption example are this ticket's") name this ticket as the source of those items, read T92a. REQ-ARCH-1501 and REQ-EVAL-501 are stamped as parts by both, each naming the part the other holds: this ticket's parts are the `local-task` runner (deliverable 1) and the identity record (deliverable 2), and T92a's are their standalone adoption, through the full kit, its adopter, the adoption example and the docs page. REQ-EVAL-506 stays this ticket's whole. The generated index keeps all three ids at this ticket. What the Goal, deliverable 2, AC2, AC6 and Notes call the "C0 identity manifest" is the identity record `heniochos/evals/identity-closure@1` (`identityClosure`, `checkIdentityClosure`), named after E4 §3.2's "identity closure" because the glossary lint refuses a bare "manifest" (ruling 1); ADR-291 records the name. This ticket kept deliverables 1 to 3, `RUNNER_CASES` and `IDENTITY_CASES` (kit-ready, run in S3 of T86's partial kit with `EVALS_CASES` and `VERIFIER_CASES`), the AC3 tooling test, AC1, AC2, AC3, AC6, AC5's LV-01 rows for REQ-EVAL-506 and for its own parts of REQ-ARCH-1501 and REQ-EVAL-501 (D-T92-1), and the universal phase-gate AC. By the ruling's seam, ADR-291 decision 10 names the exports T92a builds on (`createLocalTaskRunner` and its types, `trialId`, the identity closure, the kit-ready cases and the fakes of `test/runner-support.ts`) and what T92a supplies; by the coordinator's ruling 2 for T92 of 2026-11-28 (`2026-11-28-T92-ruling-2.txt`, `caf69719ec632cd7f60fc28efddbad5f57db291e873d85ed824fdf2f529eac11`), the runner's factory passes S2's plain-library check. This ticket made no `contracts` change and added no graph edge. After this ticket, krn-221 reads `evals` blocked, `plan-not-kernel-free`, until T92a lands. The size budget stays 1,100.
