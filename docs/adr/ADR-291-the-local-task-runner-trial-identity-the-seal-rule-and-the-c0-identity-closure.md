# ADR-291: The local-task runner, trial identity, the seal rule and the C0 identity closure

- **Status:** Accepted
- **Date:** 2026-11-28
- **Ticket:** T92
- **Requirement ids:** REQ-ARCH-1501 (the runner part), REQ-EVAL-501 (the C0 closure part), REQ-EVAL-506 (whole), each at fixture layer; the LV-01 legs are D-T92-1
- **Spec:** §11.2 (the `evals` part and its round-1 eval path). Anchors re-confirmed at build time: E4:560 (REQ-EVAL-501, "C0 manifest round 1; C1 capsule round 2"), E4:565 (REQ-EVAL-506, "C0 content round 1; C1 export round 2"), and E4 §3.2 (E4:128–194), the identity closure whose C0 subset this ADR records (gap MAP-MS R4).

## Context

T92 owns SD-163: the local-task runner, trial identity, the seal rule and the C0 identity manifest. It consumes T86's records, dataset versions and trial policy (SD-159, SD-160; ADR-281) and T91's verifier and scoring runs (SD-161, SD-162; ADR-290). `evals` depends on `contracts` only (graph row 43), so the engine, the store, the keystore and the ledger's run creation reach it only through injected `contracts` seams.

Three facts shaped the decisions.
1. **The plan check.** The raw estimate was about 2,100 changed lines against a read budget of about 1,925. Coordinator ruling 1 (`docs/planning/work/_coordinator/2026-11-28-T92-ruling-1.txt`, SHA256 68b20db1…063d) cut at the producer/consumer seam. T92 keeps the runner, the identity closure, dataset custody, the kit-ready cases and the custody tooling test. The kit's S2, S4 and S6 stages, the docs page, the full adoption example and D-T86-2 move to the T92a insert.
2. **The glossary.** A bare "manifest" is a banned form (`tooling/glossary/lint.mjs`, `bare-manifest`); only workspace, package and request manifests pass. E4 §3.2's own heading is "Schema and full identity closure".
3. **The engine has no completion wait.** The `contracts/engine` `Engine` answers `runs/start` once the run's header group commits, with the run in its receipt. Stream frames come through the engine's own streams object, not the `Engine` interface. So the runner reads each subject's end from the store.

## Decision

1. **The runner** (`packages/evals/src/runner.ts`). `createLocalTaskRunner(config, deps)` with `runner: "local-task"` (`LOCAL_TASK_RUNNER`), the C0 slice of REQ-EVAL-310 with no imported environments.
   - **Configuration:** `runner`, `experiment`, `cell`, `replicates` (K, 1 to 64, `RUNNER_LIMITS`), `definition` (as `runs/start` names one), `principal` (the scoring runs' principal, never the subject's), and an optional `policy` (T86's trial policy, checked by `checkTrialPolicy`; default `DEFAULT_TRIAL_POLICY`). An invalid one refuses `config_invalid`, and a policy that re-runs subject endings `retry_selects`.
   - **Seams** (`seam_missing` when absent): `engine` (`contracts/engine` `Engine`), `credential` (a function that yields the evaluation's credential), `reader` (`LedgerReader`), `wake`, `datasets` (`DatasetStore.get`), `open` (T91's `OpenScoringRun`), `verifier(case)` and `seams(trial, subject)`. The engine is bound once, through `engine.bind(credential())`, at the first subject start and never while the factory runs (coordinator ruling 2, `docs/planning/work/_coordinator/2026-11-28-T92-ruling-2.txt`, SHA256 caf69719…ac11).
   - **The walk.** One stored version (`version_unknown` otherwise), case by case in version order, replicates 1 to K, one trial at a time.
2. **Trial identity.** A trial is (experiment, cell, case, replicate). Its id is `trial-` plus the first 32 hex digits of the T3 digest of those four (`trialId`), so a trial keeps its id across runs and stores, and another cell gives every trial another id. Each attempt's `runs/start` operation id is `<trial>.<attempt>`, its idempotency key.
3. **The subject.** Each attempt starts through `engineClient(engine.bind(credential)).runs.start` with the configured definition and the case's `instruction` as its only text part, never its protected tests (`case_invalid` without one). A start the engine refuses, or a receipt naming no run of the store, is `subject_not_started`. The runner then reads the run's terminal from the committed records. It reads up to the head, and when no terminal is there it awaits `wake(run, after)`, the kernel's `RecordWatch` hint shape. The hint is never an answer, and the caller's `signal` cancels.
4. **Re-runs by cause.** Each attempt's cause is its terminal's `cause` (`unknown` when absent). While `retryAllowed(policy, cause, attempt)` holds, a new attempt starts a new subject run. Only the final attempt is scored. Every final attempt is scored whatever its cause, and the policy grades it in the aggregate (excluded, not-scorable or scored).
5. **The seal rule.** A trial is scored only once its final subject is sealed: its terminal is a `ledger.run.<outcome>` event and the run's head. `createScoringRuns` refuses `subject_unsealed` otherwise and opens nothing. The stores refuse any later write to the subject (`closed`). Each trial gets one scoring run, separate from its subject, whose header events are caused by the subject's terminal (ADR-290).
6. **Scores and the aggregate.** Each trial's score is read back from its scoring run (`score_unreadable` otherwise) and taken as T86's `ScoreRecord`, targeting the case by its digest under the benchmark-fixture format. The aggregate is T86's `aggregate` over those records with the configured policy: scored and not-scorable counts per scorer, not-scorable outside the denominator. It is never computed from the C1 P-eval rows.
7. **Dataset custody at C0** (REQ-EVAL-506).
   - Dataset content reaches the store only as each subject's task, captured into the subject's erasure scope at its first write (the ledger's `createRun` content, sealed through the keystore and passed through the capture-time credential redactor), and as the verifier's own captures in the scoring run's scope.
   - The runner refuses `task_not_in_custody` when the subject's `ledger.run.created` does not carry its task as a keyed `ContentRef` of the store (`keyed-content@1`, `hmac-sha256:`). Nothing is scored then.
   - The protected tests and expected results go only to the verifier's instrument seam.
   - The report and the closure carry identities, digests and positions, never content, a key or a credential.
   - The C0 bundle is the ledger's `exportRuns` (T71), which carries no key and, after the redactor, no credential. Copies into a `dataset:` erasure scope (`data.copy.published`) are REQ-EVAL-506's C1 export slice.
8. **The identity closure** (`packages/evals/src/identity.ts`; `heniochos/evals/identity-closure@1`, a local schema checked by `contracts`' one validator, after T86's benchmark-fixture precedent). It is named after E4 §3.2's heading because a bare "manifest" is banned. `identityClosure(input, reader)` builds it, reading each source run's cut now, and refuses with its check's code if it would not pass. `checkIdentityClosure(value)` refuses `closure_invalid` (the schema: a missing identity, a cut with neither status, a repeated source), `cut_status_invalid` (a closed cut not ending at its terminal, or a prefix declaring one), `closure_incomplete` (an unbound case, attempt chain, run, scorer or cause) and `trial_repeated`.
9. **E4 §3.2's C0 subset** (gap MAP-MS R4; re-confirmed against E4:128–194).

   | E4 §3.2 member | C0 closure field | or |
   |---|---|---|
   | tenant / store | `scope` (deployment, tenant, store, store epoch) | |
   | run | `trials[].attempts[].run`, `trials[].scoring[].run` | |
   | conversation | | bound through each cut's head hash, which commits the run's header; not repeated |
   | subject / scoring classes | `cuts[].class` | controller class: C1 |
   | experiment, cell, trial, attempt, rerunOf | `experiment`, `cell`, `trials[].trial`, `attempts[].attempt`, `attempts[].rerunOf` | comparison and family: C1 |
   | case / revision, dataset version | `trials[].case`, `dataset.cases[]` (id and digest), `dataset.version` | split and gate: C1 |
   | scorer / result identity | `scorers[]` (ref and declaration digest), `scoring[].scorer`, `scoring[].score` | |
   | causal EventRefs | `scoring[].causedBy` | |
   | per-source cursor, head and terminal, or declared prefix (`SourceCut`) | `cuts[]`: `source`, `through`, `head`, `state` (`closed` or `prefix`), `terminal` (closed only) | `ledgerSchema`, `chainStart`, `prunedPrefix` and the head `statement`: C1 |
   | the runner | `runner` (REQ-ARCH-1501) | |

   The other §3.2 sections (resolved execution, supply and environment, the actual model path, experiment, dataset and holdout, scoring integrity, accounting, promotion, maturity and loss) and the bundle itself (§3.3–§3.5) are the C1 capsule.
10. **The seam T92a builds on** (ruling 1, item 1; ruling 2). The factory passes T19's S2 plain-library adoption check (`checkPlainLibrary`, run by `evals.runner.plain-library`). Its `config` is I-JSON data and every `deps` member an object or a function. It resolves no collaborator by calling an injected object, reads none from an injected object's members, binds the engine only at the first subject start, and reads no `process.env`, non-built-in global or `Symbol.for` registry. These are the public exports `createLocalTaskRunner`, `LocalTaskConfig`, `LocalTaskDeps`, `LocalTaskReport`, `trialId`, `identityClosure` and `checkIdentityClosure`, and the kit-ready modules `packages/evals/test/runner-cases.ts` (`RUNNER_CASES`), `identity-cases.ts` (`IDENTITY_CASES`) and `runner-support.ts`'s fakes (`world`, `CONFIG`, `DECLARATION`, `PASS`, `FAIL`, `KEY_MISSING`, `SCOPE`, `H`). T92a supplies S2's adopter, S4's knob case for each configuration key (`runner`, `experiment`, `cell`, `replicates`, `definition`, `principal`), S6's live scenarios bound to LV-01, `packages/evals/README.md` with its test, and `examples/evals/local-task.ts` run from `score.ts`.
11. **Versions.** `evals` 0.2.1: the semver gate sized the change minor (22 `export-added`), the patch position in 0.x, and `evals` has no dependent. No `contracts` change, no graph edge and no kind.

## Consequences

- REQ-ARCH-1501's runner and REQ-EVAL-501's C0 closure are met at fixture layer over stand-ins (`RUNNER_CASES`, `IDENTITY_CASES`, run in the partial kit's S3). REQ-EVAL-506 is met at fixture layer over the SQLite store and the real keystore (`tooling/test/evals-custody.test.mjs`). Their LV-01 legs are D-T92-1.
- krn-221 still reads `evals` blocked (S0, S1 and S3 passed; S2, S4 and S6 not-run), with plan `plan-not-kernel-free`, until T92a lands S2's adopter. arch-901 and R9 read `evals` pass.
- A composition binds every seam (D-T92-3). Its `wake` must resolve only once the run's head may have moved (the ledger's `onCommit`) or the caller's signal fires. A `wake` that resolves at once on a run that never ends keeps the runner reading.
- The subject's header `correlate` cannot carry the trial's keys through `runs/start`, which takes no correlate parameter. So the closure binds each subject's trial instead, and the scoring run's correlate carries the trial (ADR-290). This reading goes to REC.2 (D-T92-2).

## Alternatives considered

- **Waiting by polling with a sleep, or through `runs/subscribe`.** A sleep is a wall-clock wait, and a subscription's frames reach a client through the engine's streams object, which the `Engine` interface does not expose. The record read with an injected hint reads only committed facts.
- **A `contracts` source for the closure.** No part but `evals` consumes it at C0, and a new source would move `contracts`. A local schema checked by the one validator keeps the change in `evals`, as T86's fixture format did.
- **Scoring every attempt.** An attempt the policy re-runs is not the trial's result: only the last attempt counts (T86's `aggregate`). Scoring it would add scoring runs that nothing aggregates.
- **Capturing dataset content into a `dataset:` scope first.** The ledger reaches a dataset scope only by copy (`governance.copy`, `data.copy.published`), which is the C1 export slice. The C0 first write is the subject's own task capture.
- **The name "identity manifest".** Banned by the glossary lint.

## Revisit trigger

Reopen when T94 binds the runner on the composed run, if `runs/start` gains a correlate or a completion parameter, when the C1 capsule (REQ-EVAL-501's C1 slice) or REQ-EVAL-506's export slice lands, or when REC.2 rules on D-T92-2's readings.
