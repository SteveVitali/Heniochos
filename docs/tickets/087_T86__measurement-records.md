# T86 — Measurement records

- **Sequence:** 87 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T35
- **Run:** `implement-spec spec=docs/tickets/087_T86__measurement-records.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 880 changed lines excl. generated/fixtures

## Goal

Give the `evals` part its measurement records, which `verify`, the sandboxed verifier, the local-task runner and the LV-01 leg all share: the scorer declaration, the score-value union, the one-outcome rule over T5's `heniochos/outcome@1`, the closed and versioned not-scorable reason vocabulary that Amendment 1 registers as `outcome.not-scorable-reason@1` (A-01), the per-trial failure cause with its retry and grade policy, scored and not-scorable aggregate counts, the content-addressed dataset version with stable case ids and the benchmark-fixture format (SD-159, SD-160), and the read-only rule for measurement over run events.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-116](../2_canonical_spec.md#req-req-arch-116)
  - [§11.2](../2_canonical_spec.md#s11-2): [REQ-EVAL-100](../2_canonical_spec.md#req-req-eval-100), [REQ-EVAL-101](../2_canonical_spec.md#req-req-eval-101), [REQ-EVAL-102](../2_canonical_spec.md#req-req-eval-102), [REQ-EVAL-103](../2_canonical_spec.md#req-req-eval-103), [REQ-EVAL-104](../2_canonical_spec.md#req-req-eval-104), [REQ-EVAL-106](../2_canonical_spec.md#req-req-eval-106), [REQ-EVAL-118](../2_canonical_spec.md#req-req-eval-118)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-308](../2_canonical_spec.md#req-req-scope-308)
- **Spec sections:** [§11.2](../2_canonical_spec.md#s11-2) section text above its table (the `evals` part and its C0 slice); [Appendix D](../2_canonical_spec.md#appx-d), D.2's closed value domains and the Amendment 1 item that adopts `reserved-values-amendment-1.csv`.
- **Registry:** `docs/2_canonical_spec_artifacts/reserved-values-amendment-1.csv` (the 18 values of `outcome.not-scorable-reason@1`, source-qualified to K6:257 and E3:463–464).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries E022 and N01 (A-01; operator answer OQ-07 item 2 and the name confirmation, "Confirm both (Recommended)"), and its section "Artifacts the amendment list names that are not edited, and why", item A-01.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:762 (`docs/design/A3_ontology_seed.md`)
  - A4:575 (`docs/research/A4_prior_program_lessons.md`)
  - E1:630, :631, :632, :633, :634, :636, :648 (`docs/research/E1_eval_primitives.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T5 (SD-028: `heniochos/outcome@1` and its not-scorable value; the reason domains are this ticket's); T12 (SD-041: the `Scorer` port); T13 (SD-042: terminal reasons and `run.cause@1`, which deliverable 4 consumes); T21 (SD-055: the kind registry runtime); T3 (SD-025: canonicalize and digest); T34 (SD-065) and T35 (SD-082, SD-084): the accounting values and model-call records a trial references.

## In scope — deliverables

1. **Scorer declaration and score values (SD-159).** The declaration (scale kind, direction, gating threshold, scorer id and version) that every score record references, and the discriminated score-value union with optional reasons and named mappings. (REQ-EVAL-100, REQ-EVAL-101)
2. **One outcome per result.** Every scorer-level and trial-level result records exactly one of scored, not-scorable or errored over T5's `outcome@1`; a grader error is never a pass or a fail; `verify` validators and `evals` scorers share the one outcome type and result record, a validator declaring its pass rule and its not-scorable handling, never treating not-scorable as a pass. (REQ-EVAL-102, REQ-EVAL-106)
3. **The not-scorable vocabulary (A-01).** The not-scorable reason drawn only from `outcome.not-scorable-reason@1`, its values kept source-qualified and the two `verifier_timeout` entries kept distinct, with subject, instrument and infrastructure causes separated; every aggregate reports scored and not-scorable counts per scorer, excludes not-scorable trials from denominators instead of zero-filling them, and counts no-answer explicitly. C0 slice of REQ-SCOPE-308. (REQ-EVAL-103, REQ-SCOPE-308)
4. **Trial failure cause.** Each trial records a failure cause from the closed vocabulary `run.cause@1`, consumed from T13 (SD-042) and not redeclared here, with a retry and grade policy per cause. (REQ-EVAL-118)
5. **Dataset version and benchmark-fixture format (SD-160).** Immutable, content-addressed dataset versions whose cases keep stable ids (the row's durable-source-id rule, with the canonical-data hash as fallback), and the benchmark-fixture format SETUP uses for the 12 public synthetic TypeScript cases. (REQ-EVAL-104)
6. **Read-only measurement.** The measurement plane reads run events and never modifies one; it appends its own record kinds only, enforced through T21's kind registry. (REQ-ARCH-116)
7. **Evals kit cases** for 1–6, written so T92's `evals` kit runs them. (REQ-EVAL-100, REQ-EVAL-101, REQ-EVAL-102, REQ-EVAL-103, REQ-EVAL-104, REQ-EVAL-106, REQ-EVAL-118)

## Out of scope

- `heniochos/outcome@1` itself and the typed run outcomes: T5. `run.cause@1` and the terminal reasons: T13 (SD-042). The validator, pass rule and block, retry or escalate policy: T87. The sandboxed verifier, `heniochos/verifier@1` and scoring runs: T91. The local-task runner, the `evals` kit and its docs page: T92.
- REQ-SCOPE-308's promotion clauses (concurrent cells, replicate count, paired test, INCONCLUSIVE, holdout): its later slice; no C0 surface decides a promotion (hand-off §4.10, §8.4).
- Registering any further value or domain: none is added (hand-off §4.8).
- The live closures: LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — A score record without a resolvable scorer declaration is refused; each scale kind validates its values (an ordinal value outside its labelled levels and a numeric value outside min and max are refused) and a gating declaration without a threshold is refused; each score-value variant and a named mapping round-trip through the generated schema with their reasons. (REQ-EVAL-100, REQ-EVAL-101) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A result with zero or two outcomes is refused; a grader that throws yields `errored`, never pass or fail; a validator fixture and a scorer fixture emit the same result record type; a validator without a pass rule or not-scorable handling is refused, and no handling value maps not-scorable to pass. (REQ-EVAL-102, REQ-EVAL-106) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Every value of `outcome.not-scorable-reason@1` is accepted with its source qualifier and a reason outside the domain is refused; the K6 and E3 `verifier_timeout` entries stay distinct records; an aggregate over a fixture with scored, not-scorable and no-answer trials reports per-scorer scored and not-scorable counts, a denominator of scored trials only and an explicit no-answer count, and never a zero-filled score. (REQ-EVAL-103, REQ-SCOPE-308) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Each trial carries exactly one `run.cause@1` cause, the vocabulary imported from T13's declaration (SD-042; a test finds no cause value declared in `evals`), and the retry and grade policy declared for its cause is applied as declared (one fixture per cause class shows its retry count and grading). (REQ-EVAL-118) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A dataset version's address changes with one changed byte of canonical data and not with key order; a mutation attempt on a stored version is refused; a case with a durable source id keeps it across content edits, and one without takes its content hash; the 12-case benchmark fixture validates against the fixture format. (REQ-EVAL-104) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Scoring over a fixture run store leaves every run-stream record byte-identical (hash before and after) and appends only kinds whose registered owner is `evals`; an append of a run-owned kind from the measurement plane is refused by T21's kind registry. (REQ-ARCH-116) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-116, REQ-EVAL-100, -101, -102, -103, -104, -106, -118 and REQ-SCOPE-308 on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1 on all cases). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — ADR: SD-159 and SD-160, and Amendment 1 item A-01's use: the domain id `outcome.not-scorable-reason@1` (operator-confirmed spelling), its 18 source-qualified values, the reason recorded beside T5's shared outcome record, and the benchmark-fixture format. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-116
REQ-EVAL-100
REQ-EVAL-101
REQ-EVAL-102
REQ-EVAL-103
REQ-EVAL-104
REQ-EVAL-106
REQ-EVAL-118
REQ-SCOPE-308

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (measurement is a projection; it never rewrites a run record), **live-first acceptance** (a not-scorable cell is missing data, counted separately), **reserved strings** (the domain and its values exactly as registered; no sibling), **out of scope** (no confirmatory or value claim), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-159 Measurement records: scale declaration, ScoreValue, the source-qualified not-scorable reason domains (registered per OQ-07 #2), aggregate (`run.cause@1` is consumed from T13); SD-160 Dataset version: content-addressed, stable case id; benchmark-fixture format.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-154 (T2); SD-024, SD-025, SD-026 (T3); SD-028 (T5); SD-041 (T12); SD-042, SD-179 (T13); SD-015 (T16); SD-055 (T21); SD-065 (T34); SD-082, SD-084 (T35).
- **Anchors to re-confirm at build time:** E1:630–634, :636, :648, A3:762, A4:575 (the row anchors); K6:257 and E3:463–464 (the domain's sources).
- **Kit:** this ticket adds cases to the `evals` kit; the kit, docs page and adoption example are T92's.
- **Open questions and gaps:**
  - OQ-07 item 2 (answered; A-01) settles gap MAP-MS G4 (class 3): the vocabulary is the registered domain (AC3, AC8). Items 1 and 3 add nothing here.
  - No Amendment 1 leg condition serves these rows, and no open question withholds an AC.
