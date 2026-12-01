# ADR-313: The composed eval path

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94i
- **Requirement ids:** REQ-DX-110 (as a part: the `eval` field with its scorer's and runner's bindings). Bound, not stamped: REQ-EVAL-117, -304, -306, -527, -532 (T91) and REQ-EVAL-506 (T92).
- **Spec:** §3.2 (`eval: EvalPathRef<{ dataset; scorer: 'test-command'; runner: 'local-task'; scoringRun: 'separate' }>`, spec:881); LV-01's row (spec:915); G0-01t (spec:939); REQ-KRN-628 (spec:2892); REQ-EVAL-213 (spec:3799, C1); E3:452–464, E3:484. Builds on ADR-290, ADR-291, ADR-299 decisions 2, 6, 10 and 12, ADR-301 decisions 5 and 7, ADR-303 decisions 1 and 5, ADR-305 decisions 12 and 14, ADR-306 decision 6, ADR-307 decision 6 and ADR-311 decisions 1, 3, 5, 8, 11 and 13. Amends no decision.

## Context

ADR-299 left `LiveCoreComposition`'s seventh field, `eval`, to this insert (decisions 2 and 12). D-T91-5 owes the scorer's bindings on the composed run, and D-T92-3 the local-task runner's. These items came here by T94 rulings 1 and 2 and the coordinator's ruling 0 for T94c. The docs page left by the coordinator's rulings 0 and 1 for T94i and ruling 0 for T94o, and the census by worker ruling 2 for T94g.1 and ruling 2 for T94i (paths and SHA256s in `docs/build/runs/T94i.md`, "The move"). Worker ruling 1 for T94i (SHA256 `28baa64f019dbe662719a7de94b2424418d53cc513005f7a3586394075fca114`) gave GO with no cut and accepted the plan check's feasibility facts.

Two gaps shaped the form:
- `evals`' attempt prepared the verifier, reading its placement and both profile digests, before `open` created the scoring run (`scoring.ts`, T91's order). But the verifier's profile is compiled from the grant set admitted inside `open`.
- `launch` built each run's inputs from `LiveRuns.run` alone and passed no operation, so nothing could map an eval's start to its case.

## Decision

### The field and its request

1. **`eval(request): Promise<Result<LocalTaskReport, Refusal>>`** joins `LiveCoreComposition` (`sdk/src/defaults/live.ts`). Before the engine role is ready it answers `engine_unavailable`, and before the store role `store_unavailable`. One eval runs at a time; a second is refused `eval_running`. Its code is `eval-path.ts` and `eval-scorer.ts`, classed as assembly (ADR-296 decision 3); its one new export is the type `EvalRequest`.
2. **`EvalRequest`** carries:
   - `config`, evals' `LocalTaskConfig` (`runner`, `experiment`, `cell`, `replicates`, `definition`, `principal`, `policy`);
   - `version` and `datasets`, the stored dataset version and its store;
   - `verifier(case)`, each case's validated `RewardFileConfig`;
   - optionally `sandbox`, the verifiers' sandbox field in place of the composition's.

   A missing key or seam is refused as evals refuses it (`config_invalid`, `seam_missing`, `version_unknown`), since the deps go to `createLocalTaskRunner` as given.
3. **§3.2's parts at C0.** `dataset` is a stored dataset version. `runner: 'local-task'` is `LOCAL_TASK_RUNNER`. `scoringRun: 'separate'` is one scoring run per attempt (`createScoringRuns`). **`scorer: 'test-command'` reads as `heniochos/verifier@1`, kind `reward-file`,** which runs the case's protected test command (ADR-290 decisions 1 and 2). The scorer reading is marked for REC.2.
4. **The runner's deps.**
   - `engine` is the started engine (`LiveEngine.engine`, ADR-311 decision 1).
   - `credential` is a function yielding a new auth session of the host's `LocalIdentity` (`LiveRuns.identity.openAuthSession()`), ADR-311 decision 8's in-process session. The runner calls it once, at its first subject start.
   - `reader` is the store's ledger reader, and `open` is `eval-scorer.ts`'s (decision 7).
   - **`wake` is the eval path's own,** built as ADR-311 decision 11's is: it resolves once the store's `onCommit` reports the run's committed head past `after`, or once a read of the head shows it, or on the caller's signal. It does not reuse the engine's wake-up, which the engine plane does not expose, and it does not resolve on a held handle's exit.
5. **The evaluation's principal.** The subjects run under the principal of the auth session `credential` opens, the host identity's owner (ADR-311 decision 8). The scoring runs name `config.principal`, the evaluation's (ADR-290 decision 5). At C0 the host's `LocalIdentity` has one owner, so the two need not differ; that reading is marked for REC.2.

### The runner's path through `launch` (D-T92-3)

6. **`LiveRunLaunch.operation`** (`composed-engine.ts`) is new and optional. `launch` fills it from the request's `operation`; a resume or the sweep leaves it unset.
   - **The registration.** `EnginePlaneInputs.evals` is the eval path's ask. `launch` and the resume handlers' adapter (`resumed`) ask it first, and `LiveRuns.run` otherwise. The eval registers before it reads its dataset, and deregisters when its runner returns.
   - **The mapping.** An operation id of the form `trial-<32 hex>.<attempt>`, while an eval runs, is the eval's. Its trial is looked up among the ids `trialId` gives over the request's version, experiment, cell and replicates (ADR-291 decision 2). An unmapped one is refused `eval_operation_unmapped`, and nothing starts. Any other operation goes to `LiveRuns.run`.
   - **The four members.** The subject's inputs are `LiveRuns.run(launch)` with these replaced:
     - `placement.workspace` and `workspace`: a fresh root per attempt, `<layout root>/evals/subjects/<operation id>`, made by the host port, holding the case's `files` and `tests.files`, materialised by the run's hook (ADR-301 decision 8). The admission's `facts.writableRoots` follows the placement's root.
     - `admission.layers`: the host's, plus decision 9's forbid layer.
     - `verification`: decision 11's coding task and test command, for a definition that stops on a validator.
   - **A resumed eval subject.** Within the eval's life, a resume is mapped by the run id its start recorded. After a restart the eval is gone: the sweep's resume of such a subject takes `LiveRuns.run`'s inputs, the host's and not the case's. That reading is marked for REC.2.
   - **The one live run and the sweep** (ADR-311 decisions 3, 5 and 13). The runner walks one trial at a time and reads each subject's terminal before its next start, so a held run that is only closing its broker is waited out by `launch`'s claim. The eval does not wait for the start-up sweep, whose end the engine does not expose: a start refused `sweep_pending` reaches the runner as `subject_not_started` naming the code, and `eval` answers that refusal.
   - **Custody.** The kernel captures the task in the header's commit and the store seals it through its per-scope port, so `checkCustody` passes. Two readings go to REC.2:
     - on one engine, a start whose operation id was already answered replays from the in-memory receipt journal (ADR-312). A second eval with the same experiment, cell and replicate on one engine therefore starts no subject, and its first trial is refused `trial_unknown`. A second runner over the same version is run on a fresh composition, or under another cell;
     - a subject that exits suspended with no terminal (ADR-305 decision 10) leaves the runner waiting.

### The scorer's bindings (D-T91-5)

7. **`open` admits the verifier inside the scoring run's creation**, driving `runAdmission`'s protocol as the kernel does:
   - `admit`;
   - the header through the store ledger's `createRun`, with `run` (a UUIDv7 the composition mints) and `grantsBound`, so the header holds `authority.grants.bound` revision 2 (ADR-306 decision 6), every header event caused by the subject's terminal with the trial's correlate (`scoring.ts`);
   - `recorded` with the committed grants record;
   - then `authorized()`.

   The producers are `SCORING_PRODUCERS` with `{ part: "sandbox" }` added, read against ADR-290 decision 5's list, since the admission's records are the sandbox's. A verifier admission refused before the header is evals' `scoring_run_refused`, with nothing opened. An unready custody or an unmakeable workspace is refused the same way.
8. **The verifier's authority.** One `createAuthority` per scoring run, through `runAdmission` (ADR-301 decision 5):
   - over the host's policy layers (`LiveRuns.authority`);
   - with one definition layer that **requests** exactly the `exec` requirement the verifier proposes: its program, its two commands (the clear and the protected test), `cwd` the spec's, network `none`. It is not required. Authority's precedence lets a definition layer only request, so the host's layers must cover it. Uncovered, the request is dropped in this unattended run, and the verifier's command is then denied at decision time, never asked;
   - facts `unattended`, no channel, the evaluation's principal, the spec's `cwd` writable;
   - placement `evals-verifier` (`VERIFIER_PLACEMENT`), workspace the spec's `cwd`;
   - selection `VERIFIER_MODE`: the C0 sandbox preset and profile, with the `unattended` mediation (`unattended@1`'s axis) and no rule preset.
   - Its sandbox is the eval request's `sandbox` or the composition's `sandbox(request)` field (ADR-299 decision 10), with `runRecorder` over the scoring run's part sink (ADR-301 decision 7) and `runDecisions`' guard as its `authorizations` (ADR-303 decision 1).
9. **`evals`' form (a): `AttemptSeams.admit?(writer)`** (`evals/src/scoring.ts`). Given it, `attempt` opens the scoring run before `prepare`, and the member answers the verifier's `exec` and `placements` from that run's writer.
   - A refusal is not-scorable `sandbox_unavailable` (E3) on the opened run, with its score and terminal and no `evals.verifier.started`.
   - Without it, T91's order is unchanged. Then a `prepare` seam missing the handle or the views is refused `seam_missing`, with nothing opened.
   - `prepare`'s type makes the two members optional, and `VerifierPlacement` is exported. The gate sizes it `signature-changed`, so `evals` goes to 0.3.0, a pre-1.0 major (ruling 1 for T94i, point 2; ruling 2, point 6), and `sdk`'s `evals` range follows.
   - **Forms (b) and (c) do not hold.** Form (b) needs two compiles to agree, but grant ids come from `deps.ids` (`authority/src/grants.ts`) and each profile carries its grant set's digest. Form (c) records the admission outside the header, which `AuthorityDeps.header` does not provide.
   - **The member's composed binding** places the verifier with `placementHandle` over the scoring run's admission seam, at the scoring lease's holder and the writer's fence. Its `open()` records `sandbox.probe.recorded` and `sandbox.session.created` on the scoring run before `evals.verifier.started`.
10. **The two views** are both read from committed `sandbox.probe.recorded` bodies, `{ placement, profile }`, one digest form: the subject's from its run, the verifier's from the scoring run. A missing record is `sandbox_unavailable`.
11. **The workspaces and the instrument.**
    - **The frozen workspace** (`artifacts.readFile`) is read through the host port's new reader, `workspaceFile(root, path)`, over the subject's root, for the declared artifacts only, with evals' answers. It reads a regular file under the root, never a link out of it, and is injectable (ADR-299 decision 6).
    - **The verifier's workspace** is the spec's `cwd`, made fresh before each scoring run by the host port's other new reader, `freshWorkspace(root, dirs)`, with its skeleton: the parents of the outputs and of the instrument files. It holds nothing of an earlier attempt.
    - **The eval root** is `<layout root>/evals`. Each case's `cwd` must lie under it, outside its `subjects/` and outside every protected root, or the eval is refused `verifier_cwd_invalid` before any subject starts. The validated tuple's absolute `cwd` (`instrumentDigest` covers every member) binds a case's validated digest to one deployment's layout. That reading is marked for REC.2.
    - **The instrument** (`instrument(file)`) is the case's own `tests.files` bytes, never the subject's copy.
12. **The effect's seams** (`bind(writer)`), each the scoring run's own:
    - the effect gate over the scoring writer and its lease;
    - `runDecisions` over the scoring run's `RunAuthority` as the gate's `decide`, with its drafts;
    - the scorer's decision context by `runContext` (ADR-307 decision 6), on the scoring run, under the evaluation's principal and `VERIFIER_MODE`;
    - the scoring run's fence;
    - `propose` and `capture` through the scoring writer's content, in its erasure scope.

    **No ask.** With no admitted mediation contract, every ask denies (`presets.ts`). A covered request is a permit, and an uncovered one a deny. Nothing waits on an answer.

    **One permit, two commands.** The verifier's one effect is two commands: the clear, then the protected test (E3:463 rule 1). Its one requirement declares both. The point mints a single-use authorization, so the scoring run's sandbox guard serves it for those two: consumed by the first command, it passes the second unchanged. That reading is marked for REC.2.
13. **The subject's forbid layer** (ADR-290 decision 4) is a repository layer of the subject's admission. It holds an `fs.write` forbid (`evals-protected-instruments`) over the spec's instrument files and outputs under the subject's root. The protected tests are in the workspace, readable and write-protected. A case whose files hold a floor-protected path is refused `workspace_protected` before any subject starts (ADR-303 decision 5; D-T94d-1).
14. **The subject's coding task and test command** (ruling 1 for T94i, point 3).
    - **The test command** (`TestCommandConfig`):
      - instance and version, the definition's `stopOn` and its component's;
      - `implDigest`, the host's implementation digest of `@heniochos/verify#testCommand`;
      - `argv`, the case's `tests.command`;
      - `cwd`, the subject's root;
      - `timeoutMs`, the verifier spec's;
      - `receipt`, `{ executed: tests.receiptKey, failed: "assertions_failed" }`;
      - `minExecuted` 1;
      - U2:154's policies.
    - **The task's fields** (`CodingTaskFields`):
      - id, the case id; revision 0; authored by the evaluation's principal;
      - **scope, aggregation, predicate and evidence:** immutable refs under the benchmark-fixture schema, over the case's files, its digest, its tests and its test files;
      - **instruction and statement:** the case's instruction and title, sealed through custody's own port for the eval's erasure scope, `heniochos.evals.tasks`, which no run captures into. Custody lets a port hold one scope (ADR-311), so sealing them through the composition's main keystore port left every subject run refused `scope_not_current` after its header. The store holds none of their bytes.
    - If the host reads no implementation digest, the subject runs without `verification`, and a verified definition is refused `unsupported_requirement` (ADR-301 decision 10).
    - **The reading.** LV-01's cases are "public synthetic TypeScript cases with protected tests" (spec:915). G0-01t edits "the case's protected test file" (spec:939). So the protected tests reach the subject's workspace, readable. REQ-KRN-628 isolates them from writes and execution interference, not from reads. The trial's outcome is the separate scoring run's verdict (REQ-EVAL-213; ADR-290 decision 5). So the protected tests reach the store only as the subject's own keyed tool outputs, against ADR-291 decision 7's custody statement. Marked for REC.2 and T100: the receipt's failed key, the content texts, and the visible tests.

## Consequences

- The model route is unchanged: subjects reach the model through T94e's scripted exchanges in tests (ADR-305 decisions 12 and 14). Every request is revision 1 until T94n, and no `instruction.discovered` is written before T94k. The scoring runs make no model call.
- Every subject and verifier in `sdk`'s tests runs on the fixture backend, through `LiveRunInputs.sandbox` and the eval request's `sandbox`. No real-backend case is added. The box's refusal on real `sandbox-exec` stays T91's part-level case and the LV-01 legs' (D-T91-1 to D-T91-3).
- Before T94m, a failed provider exchange ends a subject `failed/budget_unpriced`, cause `policy`, not `infrastructure`. So the re-run case uses a trial policy that re-runs `policy` once (`DEFAULT_TRIAL_POLICY` re-runs only `infrastructure`).
- D-T91-5 and D-T92-3 keep T100's benchmark fixture, the version and each case's validated spec, and stay OPEN.
- The REC.2 readings are listed in DEFERRALS row D-T94i-1.

## Alternatives considered

- **The exported-subtype form of (a).** It is narrower to the semver gate, but `attempt` would detect a subtype at run time. The member is as clear and was preferred (ruling 1 for T94i, point 2).
- **A definition layer that grants.** Authority rejects it whole (`widening_layer`: "a definition layer only requests").
- **A required request.** An uncovered requirement would refuse the scoring admission and fail the whole eval. A dropped request denies the one effect and scores the trial not-scorable.
- **Leaving the verifier's sandbox unguarded,** so its two commands need no authorization. The contract binds `runDecisions`' guard.
- **Fabricated content refs for the task's texts.** A ref that claims a keyed digest it does not hold is a fabrication. Sealing yields genuine keyed digests while keeping the bytes out of the store.

## Revisit trigger

- T100's benchmark fixture supplies the versions and validated specs, and its protected tests' receipt names another failed key.
- REC.2 rules on any reading this ADR marks, D-T94i-1 lists them: the scorer reading, the principal, the `sandbox` producer, the absolute `cwd`, the test command and the visible tests, the one-permit-two-commands guard, and a swept eval subject.
- T94j, T94m or T94n change the decision point's single-use rule, the lease gate, or the receipts.
