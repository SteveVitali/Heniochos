# ADR-290: The reward-file verifier, its separate placement and protected instruments, and the scoring-run shape

- **Status:** Accepted
- **Date:** 2026-11-28
- **Ticket:** T91
- **Requirement ids:** REQ-EVAL-117, REQ-EVAL-304, REQ-EVAL-306, REQ-EVAL-527, REQ-EVAL-532, REQ-ARCH-819, REQ-ARCH-820 (each fixture layer; the LV-01 legs are D-T91-1 to D-T91-3)
- **Spec:** §11.2 (the `evals` part, the round-1 eval path), §4.1 (REQ-ARCH-819, -820), §3.4.1 (the deterministic-elicitation item, G0-01t, and the LV-01 hold rule), §3.4.2 with `leg-amendments-r1.csv` line 13 (HOST-01s); `reserved-values-amendment-1.csv` (A-01's E3 reward-file reasons); X4r1 `leg-corrections.csv` line 41 (G0-01t). Anchors re-confirmed at build time: E1:647, E3:831, E3:833, E4:586, E4:591, X2:911, X2:912; the design sources E3:452–464 (the verifier contract and its rules) and E3:484 (the scoring run).

## Context

T91 owns two shared decisions: SD-161, the scoring-run shape (`runClass: 'scoring'`, causes, scorer identity, verifier events), and SD-162, the reward-file verifier contract, its separate placement and the C0 scorer component. The executed-assertion receipt key is also T91's to fix with the SETUP benchmark fixture (ADR-282 decision 10; D-T87-4). T86 landed the measurement records, the not-scorable domain and the benchmark fixture's format (ADR-281). T87 to T89a landed `verify`'s test-command validator and its protected oracle (ADR-282 to ADR-286). `evals` may import no `verify` (graph row 43, `contracts` only), so the two meet only through `contracts`.

Two facts found at build time shaped D4.
1. **No scoring-run header could be caused by the subject's terminal.** `RunHeader` (contracts sources/run.ts:450) has `correlate` but no `causes`, `runClass` or scorer. `ledger.run.created`'s body (sources/bodies.ts:110) is closed. `headerGroup` (packages/ledger/src/header.ts) put no `causes` on a header draft, and `Ledger.createRun` takes only a `RunHeader`. T64 sized an optional `RunHeader` member as breaking.
2. **The ledger's C0 taxonomy refused the scoring run's first event.** `packages/ledger/src/taxonomy.ts` (T21) admits only `evals.score.*` from R1's measurement family 14 at C0, and `registry.ts:217` refuses any kind stated at tier C0 whose family the taxonomy puts at C1, whatever the ledger's tier. So `evals.verifier.started` could not be produced.

The coordinator's ruling 1 for T91 (`2026-11-27-T91-ruling-1.txt`, SHA256 0698422e…eca1) set the order of the header-cause forms and fenced `ledger` changes to the header cause. Ruling 2 (`2026-11-28-T91-ruling-2.txt`, SHA256 260a933d…8a96) extended the fence to one exact-name taxonomy entry.

## Decision

1. **The C0 scorer is `evals`' reward-file verifier** (`packages/evals/src/verifier.ts`, `createRewardFileVerifier`; component kind `@heniochos/evals#rewardFile`). It implements the `contracts` `Scorer` port (`scorer(seams)`), and its two-step form (`prepare`, then `execute`) is what a scoring run drives. It holds no `verify` import.
2. **`heniochos/verifier@1`, kind `reward-file`** (`RewardFileSpec`). The contract id and its one C0 kind are `contracts` vocabulary (`VERIFIER_CONTRACT`, `VERIFIER_KINDS` in `./measurement`), because the schema pipeline reads any `heniochos/…@n` literal in a TypeBox source as a schema id. The spec states the protected command (`argv`, an absolute program), the verifier workspace's `cwd`, the result writer's two files (`outputs.json`, `outputs.txt`), the declared reward `keys`, the optional `receiptKey`, the declared subject `artifacts`, the protected `instrument` files with their digests, the clean `environment`, and `timeoutMs` (at most E3's 600 s). REQ-EVAL-304, clause by clause:
   - **Stale clear** (E3:463 rule 1). Before the command, the verifier runs `/bin/rm -f --` over both result files (`CLEAR_PROGRAM`, by absolute path, no shell) and reads both back. Any byte still readable, or a clear that does not complete, is not-scorable `stale_clear_failed` (E3, instrument), and the command never runs. The old file is never read.
   - **The reward file over the exit code** (rule 2). The exit code and output are drained, never read as the reward.
   - **`reward.json` over `reward.txt`** (rule 3). `readRewards` reads `reward.json` when present: a flat object whose values are all numbers, else `reward_invalid` (nested, a string, an array, not JSON or not UTF-8), and finite, else `reward_non_finite` (JSON's `1e999`). Without it, `reward.txt` is one finite number for a spec with one key and no receipt key. Neither file is `reward_missing`; an over-cap file is `reward_invalid`.
   - **Declared keys** (rule 4). A declared key, or the receipt key, absent from the file is `reward_key_missing`. Extra numeric keys are ignored. Each key's value is mapped through the declaration's scale (`rewardValue`): a binary scale takes 0 or 1 as an assertion, a numeric scale a number, one key as a scalar and several as a mapping. A value that fits no scale is `reward_invalid`.
   - **Timeout** (rule 5). A command killed by its time bound settles `timeout` (hard, acknowledged) and is not-scorable `verifier_timeout` with E3's note and cause `instrument`, never 0. An unacknowledged stop or an `unknown` outcome is not-scorable `oracle_unavailable` (K6) with cause `unknown`.
   - Every reason is a value of `outcome.not-scorable-reason@1` with its declaring note, taken by value from `NOT_SCORABLE_REASONS`, never redeclared. An E3 reason takes the cause its note declares.
3. **The separate placement** (REQ-EVAL-117, SD-162). The verifier runs only after the subject's terminal: `sealed` holds when the terminal is a `ledger.run.<outcome>` event and the run's head. The verifier's own `ExecHandle` must have isolation above `none`. It must be the placement the composition names as the verifier's, distinct from the subject's, with an admitted profile whose digest differs from the subject's. Otherwise it is not-scorable `sandbox_unavailable` (E3, infrastructure) and nothing runs. Mode is `separate`, network `none`.
4. **Protected instruments** (REQ-EVAL-527, REQ-ARCH-819; C0 slice, no `eval-integrity@1`).
   - **The exact tuple.** The instrument is the validated exact tuple: `instrumentDigest(spec)`, the digest of every spec member, must equal the configuration's validated `instrument` digest. Each instrument file's bytes, from the case through the `instrument` seam and never from the subject's workspace, must match its declared digest. A differing tuple or file runs nothing, opens no effect, and is not-scorable `evidence_tampered` (K6) with cause `instrument`, T89a's reading for tampered evidence.
   - **What the verifier sees.** Only the declared artifacts are read from the subject's frozen workspace (an absent one is not staged). The case's instrument files are written after them, so the verifier never runs a subject copy. A spec whose instrument file is also an artifact refuses `protected_file_shared` (T86's fixture rule), and a result file that is an artifact or an instrument refuses `output_shared`.
   - **Generated tests.** A test the subject generated is staged as a declared subject artifact, recorded by index and digest in `evals.verifier.started`, never as an instrument file.
   - **Authority.** The verifier's one effect per attempt (`evals.verifier`, class `irreversible`, purpose `judge`) goes through the injected `EffectGate.run` under the verifier's own `DecisionContext`, on its own `ExecHandle`, with an `exec` requirement naming exactly its two commands. The subject's grants are never asked. The command's environment is the spec's allowlist only.
   - **Enforcement.** The subject's writes to the protected test, expected results and result writer are refused by its sandbox, which the composition compiles with an `fs.write` forbid over them, and are recorded by their effects' settles.
5. **Scoring runs, SD-161** (`packages/evals/src/scoring.ts`, `createScoringRuns`). One scoring run per scoring attempt (the attempt is the trial's `scoring` count plus one, at most 64).
   - **Seal first.** A subject that is not sealed is refused `subject_unsealed` before anything is prepared or opened.
   - **The header.** It is opened through the injected `OpenScoringRun(header, producers, causes)`, with the subject's conversation and principal `config.principal`. Its `correlate` is the subject's correlate keys with the trial's `trial`, and the writer stamps those on every event. Its causes are the subject's terminal `RecordRef`.
   - **Producers.** `SCORING_PRODUCERS` are `ledger`, `evals`, `effects` and `authority`.
   - **Its events, in order:**
     - the header group, every header event caused by the terminal;
     - `evals.verifier.started`, caused by the terminal too;
     - the verifier's effect records;
     - one group holding exactly one `evals.score.recorded` (target: the subject's terminal) and the run's terminal `ledger.run.completed` (`submitted`, `verification: {required: false, status: "not-run"}`).
   - **A verifier settled before it starts** (tuple, placement or instrument bytes) records its not-scorable score with no `evals.verifier.started` and no effect.
   - **The run class and scorer identity.** These are carried in `evals.verifier.started`'s body: `runClass: "scoring"`, `scorer`, `declaration`, and `verifier { contract, kind, instrument }`. The header carries the causes and the correlate keys.
   - **No score on the subject run or the system stream.** `evals` appends only through the scoring run's writer, and adds no refusal. The stores already refuse the rest: an append to the sealed subject is `closed`, and the system stream's writer is the ledger's own, so an `evals` draft there is `owner_mismatch`.
6. **The header cause, form 1** (ruling 1). The event envelope already carries `causes` and `EventDraft.causes` is optional, so the cause rides the header drafts' envelopes with no `contracts` change.
   - The ledger's own `RunLedger.createRun` gains an optional fifth argument, `CreateRunOptions { causes? }`. `headerGroup` puts `causes` on every header draft, and `ledger.run.created`'s body is unchanged.
   - A non-list is refused `causes_invalid`, and a cause in the store's scope that names no committed record keeps the existing `cause_unresolved`.
   - The `contracts` `Ledger` seam is unchanged: a composition binds `OpenScoringRun` to the ledger's own call.
7. **The taxonomy entry** (ruling 2). `taxonomy.ts` admits exactly `evals.verifier.started` at C0, with the exact-name pattern `^evals\.verifier\.started$`, before family 14's other-kinds row. No other `evals.*` kind moves. The kind's source body contract in `canonical-event-registry.csv` (E3:484) names it as the C0 scoring run's first event, so it is SD-161's. T21 admitted the score kinds the same way. For REC.2: R1's family 14 put the other measurement kinds at C1 before the C0 scorer's scoring-run shape existed.
8. **`evals.verifier.started`** is stated over `heniochos/evals/verifier-started@1` (contracts sources/measurement.ts): retention `eval`, tier C0, no content slot, `maxBodyBytes` 6,121, producer `evals`. Staged artifacts are listed by index and digest, at most 32, because a path is content (T53's targets by index).
9. **The executed-assertion receipt key** (D-T87-4; ADR-282 item 10) is `assertions_executed`, `heniochos/evals/benchmark-fixture@1`'s `tests.receiptKey` for the SETUP benchmark fixture's 12 synthetic cases. For the reward-file verifier it is a key of `reward.json`, read beside the rewards and never mapped through the scale. It is a non-negative integer, else `reward_invalid`, and absent is `reward_key_missing`. Zero is not-scorable `evidence_incomplete` (K6) with cause `instrument` (REQ-ARCH-820: zero executed assertions is an instrument failure). T87's test command's receipt (its output's last JSON line) is unchanged.
10. **Versions.**
    - `contracts` 0.33.1, additive: the semver gate sized three `export-added`, one `vocabulary-value-added` and one `schema-added` as minor, so no peer range moves.
    - `ledger` 0.15.0, breaking-sized: `createRun`'s signature changed, and the change adds an export.
    - `evals` 0.2.0, breaking-sized: its report's `internal` section was empty and now lists declarations.
    - None of the three has a ranged dependent. The lockfile and the graph are unchanged.

## Consequences

- The C0 scorer and its scoring runs exist at fixture layer.
  - **Over stand-ins:** the five kit-ready scenarios in `packages/evals/test/verifier-cases.ts` (`VERIFIER_CASES`), for T92's kit (D-T86-2).
  - **Over the real ledger:** `tooling/test/scoring-runs.test.mjs`, on the memory and SQLite stores, with a real effect gate.
  - **Through real `/usr/bin/sandbox-exec`:** `tooling/test/verifier-sandbox.test.mjs`, over the macOS backend.
- A composition (T94) binds `OpenScoringRun` to `RunLedger.createRun(…, { causes })`, admits the verifier's placement with a profile of its own and the subject's with the instrument forbid, supplies the case's instrument bytes and the subject's frozen workspace, and builds the verifier's effect gate over the scoring run's writer. T100's fixture declares each case's spec and validated tuple. The verifier's workspace skeleton (its result and test directories) is the composition's, because `writeFile` creates no directory.
- **For REC.2** (D-T91-4):
  - `runClass` and the scorer ride `evals.verifier.started`, not the header (E3:484 proposed them for the header via X1);
  - `runClass` is the literal `scoring`, not X1's `heniochos/run-class@1` with its participant;
  - a verifier refused before it starts records no `evals.verifier.started`;
  - zero executed assertions takes cause `instrument` here, where T87's test command records `task` (D-T87-4);
  - a denied or pending verifier is policy missingness (`oracle_unavailable`, cause `policy`), and a refused gate run is `verifier_infrastructure`;
  - the scoring run's terminal is `completed`/`submitted` with cause `subject`, the schema's only completed cause;
  - the system-stream refusal is `owner_mismatch`, met before `system_kind_required`;
  - budget admission of the verifier's attempt is not built at C0;
  - the taxonomy reading of decision 7.

## Alternatives considered

- **Header-cause forms** (ruling 1's order, each recorded with the semver gate's verdict).
  1. **Form 1, taken.** The envelope's own `causes` on the header drafts, through a `ledger`-side option, with no `contracts` change for the cause. The gate sized `contracts` minor (for the `evals.verifier.started` body only) and `ledger` major (`signature-changed` ×2, `export-added`).
  2. **An additive `contracts` form.** For example, a new exported `ScoringRunHeader` beside an unchanged `RunHeader` and `Ledger`. It was not tried, because form 1 carries what SD-161 needs: the cause and correlate keys on the header, and the run class and scorer in the scoring run's first event.
  3. **The breaking move.** An optional `RunHeader.causes` or `runClass` member: `contracts` 0.34.0, every peer range, `CONTRACTS_MAJOR` and the reference literal. It was not taken, because form 1 held. T64 had sized such a member as breaking.
- **The taxonomy** (ruling 2). Option B was a score-body revision carrying the run class and placement, with no `evals.verifier.started`. Option C was stating the kind at C1. The coordinator rejected both: each drops a kind the registry's C0 scoring-run contract names. An `evals.verifier.*` prefix was narrowed to the exact name.
- **Several effects per attempt.** One effect each for the staging, the clear and the command was rejected. Each would be a separate decision, and the clear and the command are one verifier run whose stale-file state must not change between them.
- **Reading the receipt from the command's output,** as T87's test command does, was rejected. REQ-EVAL-304 makes the reward file authoritative and the output uninterpreted.

## Revisit trigger

Reopen when any of these happens:
- REC.2 rules on any reading in D-T91-4;
- T94's composition cannot bind `OpenScoringRun`, the verifier's placement or its instrument source as stated;
- T100's benchmark fixture needs more than one reward key per case or a receipt outside `reward.json`;
- a C1 slice needs `runClass` on the run header itself;
- a `contracts` change to `RunHeader` lands for another reason, in which case the header's `causes` should move there.
