# ADR-292: The full evals kit, its adopter, the local-task adoption example and the docs page

- **Status:** Accepted
- **Date:** 2026-11-28
- **Ticket:** T92a
- **Requirement ids:** REQ-ARCH-1501 and REQ-EVAL-501, each as a part: this ticket's parts are their standalone adoption (the kit, the adopter, the example and the docs page), at fixture layer; T92's parts are the runner and the identity closure (ADR-291). The LV-01 legs are D-T92-1 and D-T92a-1
- **Spec:** §11.2 ("The round-1 eval path", "Standalone adoption", "Tiers"); §2.3 (the kit rule, the standalone-required set, "Live witnesses"). Anchors re-confirmed at build time: E4 §3.2 is titled "Schema and full identity closure" (E4:128); E4:560 (REQ-EVAL-501, "C0 manifest round 1") and E4:565 (REQ-EVAL-506, "C0 content round 1") read as the rows state.

## Context

T92's contract held these items: deliverable 4's kit stages S2, S4 and S6, its docs page and its adoption example, D-T86-2's close, AC4, and AC5's rows for the parts of REQ-ARCH-1501 and REQ-EVAL-501 that AC4 holds. They land here by the coordinator's ruling 1 for T92 of 2026-11-28 (`docs/planning/work/_coordinator/2026-11-28-T92-ruling-1.txt`, SHA256 68b20db111e0ff6eaa57f783fe79a8a49601b5725fc6f414699f578b0000063d), with the kit's construction set by T92a ruling 0 (`docs/planning/work/_coordinator/2026-11-28-T92a-ruling-0.txt`, SHA256 2404db8cf402bbad67d410ec265505f0e0cd83c69aca27d4a91ff15ff6725485). The coordinator's worker ruling 1 for T92a ruled GO with no cut.

`evals` is standalone-required at C0, and `STAGE_TABLE` names its real backend, "the sandboxed verifier", so the kit owes S0 to S4 and S6. T92 landed the runner, the identity closure, custody, the kit-ready `RUNNER_CASES` and `IDENTITY_CASES`, and the fakes of `packages/evals/test/runner-support.ts` (ADR-291 decision 10), and T92's partial kit already ran all four case lists in S3. This ticket extends them and changes none of them: no line under `packages/evals/src/`, no export, no API report, and nothing in `contracts`, `testkit`, the graph, the lockfile or the kit and R9 tooling.

## Decision

1. **Construction** (`packages/evals/test/kit.ts`). The kit constructs `createLocalTaskRunner`, the part's C0 standalone surface. Its configuration is runner-support's `CONFIG`. `StandaloneKit.deps` is synchronous and `world()` is not, so the kit builds one construction-only world when its module loads (a top-level `await`) and `deps` returns that world's `deps`. S2's plain-library check and S3's refusal cases only construct. Every S4 observation, the policy case and the adopter build their own world.
   - T86's three `createMeasurement` refusals stay checked as the S3 scenario `evals.measurement.construction`: a configuration without `declarations` refuses `config_invalid` at `config`, and deps without `reader` or `sink` refuse `seam_missing` at `deps.reader` and `deps.sink`. A full construction is the positive control.
2. **`required`.** The six required configuration keys (`runner`, `experiment`, `cell`, `replicates`, `definition`, `principal`) and the eight seams (`engine`, `credential`, `reader`, `wake`, `datasets`, `open`, `verifier`, `seams`). The runner refuses each itself, `config_invalid` at `["config", …]` and `seam_missing` at `["deps", <seam>]`, and the kit adds no wrapper, so every refusal S3 sees is T92's. **`policy` is left out:** it is optional, and a configuration without it is valid and runs `DEFAULT_TRIAL_POLICY`, so its absence must not refuse. Whether an embedded policy with a default should count among a part's required keys is marked for REC.2.
3. **S3's lists.** S3 runs, in this order: the runner's refusals; `s3.policy re-run`; `s3.teardown`; `evals.measurement.construction`; then `SCENARIOS`, which is T86's `EVALS_CASES`, T91's `VERIFIER_CASES`, and T92's `RUNNER_CASES` and `IDENTITY_CASES`, all four wired by T92 (re-confirmed at 5c9ab0b, `kit.ts:20`); then `s3.namespace-and-envelope`.
4. **S4.** `knobsFor(make)` holds one case per configuration key, observed through the construction under test over a fresh one-case world at K = 1:
   - `runner`, with values `local-task` and `harbor`: REQ-ARCH-1501 has one C0 runner, so the second value is observed as its refusal code (`config_invalid`), after the keystore kit's `backup` and `provider` cases;
   - `experiment` and `cell`: the trial ids, which derive from both (ADR-291 decision 2);
   - `replicates` (1 and 2): the number of trials;
   - `definition` (a tag and a digest): the `runs/start` requests' definitions;
   - `principal`: the scoring runs' header principal.

   `test/kit.test.ts` runs each case against a construction that pins its key to the kit's value, and each fails `knob-inert`.
   - **The `re-run` policy case** (REQ-KRN-222). The trial policy is an embedded re-run policy, so it is S3's `PolicyCase`: one case whose subject ends `infrastructure` then `answered`, at K = 1. Switched off, every cause allows 0 re-runs; switched on, it is `DEFAULT_TRIAL_POLICY`. Its attempts are the report's re-run attempts, and its observed count is the identity closure's attempts with a `rerunOf`. `policy` stays out of `kit.config` because its value is a per-cause record whose effect shows only through an ending that a re-run cause produces, and REQ-KRN-222's policy case is the stage that proves an embedded policy switches and acts; as a knob it would duplicate that case. This reading is marked for REC.2.
   - **No limit case.** `RUNNER_LIMITS.replicates` (64) is a fixed bound that refuses at construction (`config_invalid` at 65, a `RUNNER_CASES` check), not a configured limit that a load trips. So S4 has no `limits` case. Marked for REC.2.
5. **S6 is bound to LV-01.** The kit names no `backend` of its own, because `STAGE_TABLE` already names the sandboxed verifier for `evals`, which makes S6 required; a kit's `backend` is only for a part outside the table. `live` holds `lv01.score-separately`, which reads only the hook's `KitContext`:
   - it makes one bare-loop run of `ctx.task` under `ctx.config` over `ctx.seams` (its `model`, `sink`, `reader`, `exec`, `decisions` and `meter`), at most 4 steps;
   - it scores that run's terminal through `ctx.seams.scorer`, with T86's `createMeasurement` over `ctx.seams.reader` and a scoring sink of the scenario's own, never `ctx.seams.sink`, the subject run's sink, where a real store would refuse the score `closed`;
   - it declares the scorer under the binary gating declaration named by the scorer's own identity (`declaredFor`);
   - it holds only when the scorer's own result is admitted as one outcome@1 (not replaced by the measurement's `outcome_invalid`), a not-scorable result carries its source-qualified reason, the scoring sink took exactly one `evals.score.recorded`, and every subject-run record reads the same before and after.

   **For T101:** the hook binds `scorer` to T91's reward-file verifier's `scorer(seams)`, under a binary gating declaration, as runner-support's `DECLARATION` is. A scorer on another scale is replaced by `outcome_invalid` and fails the scenario. The `Scorer` port carries no qualifier, so a not-scorable value spelled by two notes fails too; that is marked for REC.2. Without the hook, S6 reads not-run, `blocked`, `live-leg-not-run`. The scenario's logic is tested over a stand-in context in `test/kit.test.ts`, which never runs S6.
   - **No case list is mapped into S6.** `RUNNER_CASES`, `IDENTITY_CASES` and `VERIFIER_CASES` take no context and build their own world over stand-ins, and `KitContext` carries no `engine`, `open`, `datasets` or `verifier`. So the runner's and the identity closure's live evidence is T101's composed run (D-T92-1, D-T92a-1).
6. **The adopter** (`test/adopter.ts`). On the bare loop's `onEnd`, it runs the runner over runner-support's world: two fixture cases at K = 2, with its engine, the custody stand-in that keys each task, the sealing store over testkit's fake ledger, the wake hint, the scoring-run opener and each case's reward-file verifier over testkit's fake exec. It throws, failing the loop, unless all six of these hold:
   - one trial per case and replicate, each with its `trialId` identity;
   - one stored outcome per trial, scored or not-scorable;
   - each subject is its run's head and its scoring run is caused by that terminal;
   - each scoring run is separate from its subject;
   - T86's `aggregate` over the stored records equals the report's;
   - `checkIdentityClosure` passes.

   `adoptWith` takes the adoption's own inputs. An expected K that differs from the runner's K, or a dropped stored score, fails `s2.bare-loop`. **Relative imports kept**, for T118 and T119: `./runner-support.js`, which imports `./fixtures/benchmark.fixture.js` and `@heniochos/testkit` (`createFakeLedger`, `createFakeExec`). The packed tarballs hold no `test/` files, so LV-09 and LV-13 must carry those two modules with the snippet.
7. **The example** (`examples/evals/local-task.ts`, run from the indexed `examples/evals/score.ts`). It imports only `@heniochos/contracts` (with `./engine`, `./measurement`, `./run`) and `@heniochos/evals`, and it binds by hand what D-T92-3 gives T94:
   - **engine:** a `contracts/engine` `Engine` whose `runs/start` opens a subject run with its task keyed in the header, and ends it when the runner wakes on it;
   - **custody stand-in:** keyed `keyed-content@1` references under a non-extractable WebCrypto HMAC key, with the bytes held by custody;
   - **store:** its own reader and per-run sinks, which refuse any write after a terminal `closed`;
   - **`wake`**, **`open`**, and **the verifier's placement and a one-shot gate**, whose test command rewards a solved file;
   - **dataset:** two synthetic cases sealed with `fixtureDataset`.

   It is run from `score.ts` because the index has one example file per part, and R9 reads the packages over the file's relative imports inside its directory. So the row keeps `examples/evals/score.ts` and `contracts;evals`, and only its status changes. `runLocalTask` throws unless all of these hold:
   - each trial has its identity;
   - each trial holds one stored outcome;
   - each subject was sealed before its scoring run opened;
   - a write to a sealed subject is refused `closed`;
   - each scoring run is separate from its subject;
   - T86's `aggregate` over the stored records equals the report's, at a pass rate of 0.5;
   - every subject's task is keyed by custody, and no run holds a task's text;
   - an identity closure rebuilt with `identityClosure` from the records equals the report's and passes `checkIdentityClosure`.

   **What the checks read:**
   - R9 reads `evals` `pass`, and `dx-150.example-index` stays not-run, since 4 C0 rows are planned (D-T8-2);
   - arch-901 reads `evals` `pass`, with no `adopter-loads-*` code;
   - S1 in `runKit` finds nothing in either closure;
   - krn-221 reads `evals` blocked, with S0 to S4 passed and S6 not-run, and a digest-bound plan whose adoption entries are `@heniochos/contracts` and `@heniochos/evals`.
8. **The docs page** (`packages/evals/README.md`) covers the whole part: the measurement records, aggregates, trial causes, dataset versions and fixture format; the reward-file verifier and the scoring runs; the runner, the identity closure and custody; and the kit, the adopter and the example.
   - The identity record is "the identity closure", after E4 §3.2's title, never a bare "manifest".
   - Each `evals` name it gives is an export in the API report.
   - The adoption section shows `test/adopter.ts` as it is and names both example files.
   - Every claim names its BM-STATUS-01 layer, none above `fixture-verified`, and the owed legs: LV-01 (T101, then T121), HOST-01s, G0-01t, the byte scan, LV-09 (T118) and LV-11's CI-11a (T106, then T121). Two claims read `engineered`: S6's live scoring, and adoption from packed tarballs.
   - The page carries the neutral phrase and passes the glossary lint and `scanPublishedText`. `test/docs.test.ts` holds each rule and fails with the adoption section or the claims removed, or with a claim's layer raised.
9. **The split of REQ-ARCH-1501 and REQ-EVAL-501.** T92's parts are the runner and the C0 identity closure. This ticket's are their standalone adoption: the kit, the adopter, the example and the docs page. Each is fixture-verified; the LV-01 legs are D-T92-1 (T92's parts) and D-T92a-1 (this ticket's S6 and the closure on the composed run).
10. **D-T86-2 and D-T92-4.** Both are met by deliverables 1 to 4, and both close on 2026-11-28, a date each row already holds. So each takes a "met, not flipped" note, and the coordinator flips them on a later UTC date.
11. **Times.** Through CI-11a's `runKit`, after the final gate, the `evals` kit child took 1,255 ms on v24.22.2 and 1,258 ms on v26.13.0, at load about 4. In the final gate's matrix, krn-221 took 53,943 and 52,578 ms, and the package's kit test file 1,192 and 1,418 ms. No cap or bound moved, and no ADR-267 or ADR-271 trigger fired.

## Consequences

- `evals` reads blocked in krn-221 only because S6 waits on LV-01; S0 to S4 pass and the plan is sealed. The check stays not-run `kit-not-run` while other parts read blocked.
- T101's hook must supply a `KitContext` whose `scorer` is the sandboxed verifier under a binary gating declaration, and run S6 in a live mode (D-T92a-1).
- T94 and T100 bind for real what the adopter and the example bind by hand (D-T92-3).
- DOC.3 takes this README as its package page.

## Alternatives considered

- **Keeping `createMeasurement` as the construction.** It was rejected by T92a ruling 0: the runner is the part's main C0 construct, and T86's refusals keep their checks in `evals.measurement.construction`.
- **Constructing from a synchronous stub of the seams.** It would pass S2 and S3 without a world, but those stages would then construct over objects nothing else uses. One world built at module load keeps the construction on T92's fakes.
- **Mapping `RUNNER_CASES` or `IDENTITY_CASES` into S6.** The live context carries none of the runner's seams, so a mapped list would build its own stand-ins and claim nothing live.
- **The example inside `score.ts`.** One file would double `score.ts` and mix T86's slice with the runner; a sibling file keeps the row's packages and lets R9 follow it.
- **A `policy` knob.** It would need two policy records whose difference shows only through a re-run ending, which the policy case already proves; see decision 4.

## Revisit trigger

Reopen when T101 lands the LV-01 hook for S6, when T94 or T100 binds the runner (D-T92-3), when T118 or T119 runs the adopter from packed tarballs, when DOC.3 reworks the package README, or when REC.2 rules on the readings marked here (`policy` outside `required` and `kit.config`, no limit case for `RUNNER_LIMITS.replicates`, and a two-note not-scorable value through the `Scorer` port).
