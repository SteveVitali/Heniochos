# T82b insert: drafter's notes

Drafted 2026-11-26 (started 15:45:14Z; these notes stamped 16:13:41Z) by the T82b insert drafter: Claude Code, claude-opus-5-5, xhigh. This is Phase 3 only of a scoped decompose-spec mode=extend; Phase 4 is the reviewers'.

**What was read.** Every repository file came from the fixed commit 3afea01 (T81a's close) through `git -C /Users/stevenvitali/Heniochos show 3afea01:<path>`, `ls-tree` or `grep`. The gitignored work files were read in place, read-only, from the main checkout:
- the START;
- addendum 15;
- T82's ruling 3;
- T82's blocked-2 return;
- the chain notes;
- T82a's draft and its ledger lines and notes;
- `tools/accepted-warnings.txt`.

The three hashed inputs matched before reading: the START (`84111b18…6db22`), the decisions file (`b3bc7ab4…5f71`) and ruling 3 (`d5b8e068…7a4c`). So did T82a's draft (`e1718ca1…1fd2`). The build worktree was never read, and no git command ran in it.

## 1. Choices

- **ID, file and slug.** `T82b`, chain sequence `83b`, file `083b_T82b__context-kit-s3-shards.md`, slug `context-kit-s3-shards`. The validator's grammar accepts it with T82a's file in place: the scratch run raised no filename, chain or manifest violation (section 7).
- **Phase label** `1a · run`, as the other test-harness inserts carry it: T34a (35a), T37a (38a) and T60a (61a). The neighbours T82 and T82a are `1a · harness`. The coordinator may prefer that; nothing checks it.
- **Depends on** T82a, by chain order. Nothing in T82a is needed, but T82a changes `conformanceKitsCheck`'s loop (every member kit of a part), and T82b edits the same file after it.
- **Budget** 650 (section 4).
- **Requirement ids:** none (section 3).
- **One ADR**, expected ADR-273: ADR-270 is T82's, ADR-271 is ruling 3's raise, and ADR-272 is expected for T82a.

## 2. The five scope questions

### Q1. What is slow

**S3's owner scenarios, and among them the summarising grid case.**

- **The case.** `state-pres.grid summarize-oldest/summarise` runs `runBattery` over `SUMMARISING` with K2's four stubs: 2 triggers × 4 stubs × 3 crash points × 5 repetitions, 120 `runOnce` runs over 24 cells.
  - Source: `state-pres.ts:669–699`, `:741–789`, the check `cells.length === 2 * 3 * stubs.length` (:755).
  - Each `runOnce` drives the 30-step script (`state.fixture.ts:56`). Each step folds and renders the whole lineage again (`observe` and `assembler`, :317–335, :203–242). Each run then goes through `evaluate`, the recorded-run oracle and the fork renders (:632–661).
- **The eviction grid** is 30 runs (2 × 1 × 3 × 5).
- **The rest of S3.** S3 runs every owner scenario one after another in one process (`testkit/src/kit.ts:316–353`). Roughly 60 scenarios come from seven case modules (`kit.ts:121–129`). Besides the two grids, the battery-heavy ones are:
  - `state-pres.the-seeded-variants-pass`: 2 variants × 2 triggers × 2 repetitions, 8 runs (:991–998);
  - the `summarise.*` cases: about 15 runs, 10 of them `the-stub-cells-apply-nudge-and-resume`'s `before-nudge` battery (`summariser.ts:300–348`);
  - `state-pres.the-recorded-run-oracle` and the `state.*` cases: a few runs, sharing the `blockTrace` memo (:790–792).
- **S2 and S4.** S2 is one adoption and one bare-loop run. S4 is 3 knobs × 2 observations, each a history and one compaction (`context/test/kit.ts:66–103`).

**The measurements.**

- **T76a's probe** (`runs/T76a.md`, "The kit's cases with the stub grid", one vitest process, load 40.10 → 37.88). The kit's cases took 35,083 ms: the eviction grid 9,109 ms, the other cases 25,974 ms. The summarising grid then added 36,509 ms, 51% of 71,592 ms.
  - By phase: `runOnce` 27,996 ms (render 15,293, of which `assemble` 12,429; send 2,986; …), and `evaluate` 7,757 ms.
  - This predates T76a's own `summarise.*` cases.
- **The matrices since.** `state.test.ts` runs each `STATE_PRES_CASES` entry as its own vitest case (`state.test.ts:66–79`). So its lone grid case is a second reading of the same cell work, in another fork of the same run. Against `kit.test.ts` in the same matrix run:

  | Run | Line | grid case (ms) | `kit.test.ts` (ms) | share |
  |---|---|---|---|---|
  | T81 gate 4 | v24 | 109,268 | 238,184 | 45.9% |
  | T81 gate 4 | v26 | 114,275 | 262,799 | 43.5% |
  | T81 gate 3 | v24 | 7,268 | 17,354 | 41.9% |
  | T81 gate 3 | v26 | 24,942 | 65,551 | 38.0% |
  | T79 gate 3 | v26 | 40,191 | 83,998 | 47.8% |
  | T79 gate 3 | v24 | 50,170 | 210,811 | 23.8% (outlier) |

**Where it is thin.**
- No per-case profile exists after T76a's cases landed (2026-11-20).
- Nothing gives the shares of S2, S4 or the obligatory cases.
- Every figure is one run, with the 1-minute load at its start and end.
- Load predicts poorly. The same `runKit` of the context kit took 203,298 ms at load 70.17 → 62.22 (after T81's gate 3, 05:24:15Z), and 25,264 ms at load 112.88 → 110.59 (after gate 4, 06:48:47Z). The host has 6 performance and 6 efficiency cores (ADR-155).

So deliverable 0 measures per case first, on both lines, and AC6 compares in interleaved pairs rather than against an old reading.

**What follows for the gain.** With case ids fixed, the summarising grid case is the floor, at about 40–50% of the kit's S3. The best critical path is that case plus the main child's share (S2, the obligatory cases, the cases left in no shard, S4), about 50–55%, so about 2×. Shard 2 and shard 3 split the remaining half, so three shards reach the floor and a fourth buys nothing. Splitting the grid case itself would change case ids (Q5, section 6).

### Q2. Where it runs

Both places, and the contract covers both (deliverables 3 and 4).
- **The package suite.** `packages/context/test/kit.test.ts:16–52` is one vitest case, `runStandalone(kit, …)` in-process, so the whole kit sits in one fork for its full duration. Its bound is 300,000 at 3afea01, and 600,000 once ruling 3 lands. Vitest 5.1's pool is `forks`, with `VITEST_MAX_WORKERS` from T37a's wrapper, 3 per task on this host (ADR-155; `turbo.mjs:62–71`).
- **CI-11a.**
  - `runKit` (`standalone.mjs:270–323`) builds one TS program and calls `runInChild` (`example-run.mjs:104–163`). That transpiles the kit's directory into a temporary directory and runs one `spawnSync` child under `KIT_CHILD_TIMEOUT_MS` (300,000, ADR-267), whose `KIT_BODY` (:245–261) calls `runStandalone` with S0, S1 and the probe.
  - `conformanceKitsCheck` (:402–453) runs the kits one after another. Other callers are `parser-admission.mjs:41` and the tooling tests.
  - The child is `spawnSync`, so concurrency needs an async spawn, or a pool process (section 6, Q3).

### Q3. The form, and why

**Recommended:**
1. **The kit declares its shards by case id**, as literals in `test/kit.ts`, from deliverable 0's profile, with the summarising grid case alone.
2. **T19's runner owns running a shard and merging its result.** It gains an optional declaration on `StandaloneKit`, an async shard function, and a `RunOptions` member for shard results run elsewhere.
3. **`runKit` runs the declared shards in concurrent children**, at most w, then the main child with their results, all under one kit deadline.
4. **The package suite splits `kit.test.ts`** into a main case and one file per shard, so vitest's own bounded pool runs them.

**Why, from the code.**
- **A scenario is self-contained in S3.** Each owner scenario runs on a fresh fixture (`ctx()`, `kit.ts:238`, :317). Its quarantine needs only the kit's records, the subject and the run's instant (:318–351). The namespace and envelope scan reads each fixture's ledger in creation order (:366–387). So a scenario's assertion and its event findings can be computed in another process and placed back at its position. The merged report can then be exactly the unsharded one, order included. That is why AC3 asks for deep equality but `at` and `runtime`, over a failing, throwing, empty, quarantined and out-of-namespace scenario.
- **The precedent for verdicts from elsewhere** is ADR-101's: S0, S1 and S2's probe arrive as `options.stages` and `options.probe`, and whatever is not supplied is not-run, never a pass (`kit.ts:501–504`, :578–585). The shard results follow the same rule. A shard with no result is not-run `blocked`, so a miscount in the parent, or a lost child, cannot pass krn-221 (`conformanceKitsCheck` passes only when every part's report passed, :449–451).
- **Why not a merge in tooling.**
  - A shard child that ran `runStandalone` over a stripped kit (`{ part, tier, scenarios }`) would fail `s3.refusal` with `refusal-case-missing` (`kit.ts:242–250`).
  - Tooling would then have to splice details, re-fold S3 (`foldStage`) and re-summarise. That copies the runner's quarantine, ordering and event rules outside the runner, where the next runner change would not reach them.
  - One merge path, inside testkit and tested there, is the safer form.
- **Why not change the testkit runner's partition by position** (round-robin). The summarising grid case is about half the kit, so a positional split leaves its shard at about 75% (two shards). Only a cost-based declaration reaches the floor.
- **Why the package suite uses vitest files, not children.**
  - A package test cannot start a child on the test sources. They are TypeScript that imports `./x.js` for `x.ts`, which Node's own type stripping does not map, and a loader (`tsx`) would be a new dependency (forbidden).
  - The kit's CI child works only because tooling transpiles with `typescript` first (`example-run.mjs:108–124`), which context's tests do not depend on.
  - Vitest's pool is already a set of forked processes, bounded by T37a, so the package-suite gain adds no process at all.
- **Why the CI path runs shards first, then the main child.**
  - The main child must have the shard results when its S3 reaches them, and the simplest channel is its input, as S0 and S1 come today (`KIT_BODY`'s `input`). With a small main share (S2, the obligatory cases, a few base cases, S4), the cost is a few percent.
  - An overlapped form would have the main child receive the results on stdin when it reaches them. It is possible, but it adds a second channel and an ordering rule, so it is not recommended. A reviewer may ask for it.
- **Why the parent spawns, not a pool child.**
  - A pool child kept `runKit` synchronous, but it would leave grandchildren behind when `spawnSync` kills it at the cap.
  - S2's probe would also have to collect modules across a process tree.
  - Making `runKit` async touches three callers (`conformanceKitsCheck`, `parser-admission.mjs:41`, the tests) and ADR-255's guard, which the contract names.
- **The testkit version.**
  - `KIT_VERSION` is held equal to the package version (`conformance.ts:43–44`), and its literal makes every bump size as breaking (chain notes, T19). New optional members on an exported interface also size as breaking here: `tools` 0.2.0 (chain notes, T68). So testkit goes 0.9.0 → 0.10.0.
  - Every testkit edge is `workspace:*` (chain notes, T62), so no range moves.
  - A grep at 3afea01 finds `0.9.0` only in testkit's own package files and generated API reports, plus two unrelated tooling fixtures (`admission.test.mjs:235` and `semver.test.mjs:253`, which are not testkit's).

**Bounded by T37a.**
- **The package suite.** Its shard files run inside vitest's existing `VITEST_MAX_WORKERS` forks, so no process is added.
- **The CI path.** Its shard children are `runInChild`-style children, which ADR-155 already lists as outside the bound. The contract caps them at w: `VITEST_MAX_WORKERS` when set, otherwise `chooseBound`'s derivation, 3 here. It leaves the wrapper, the scripts and `turbo.json` unchanged.
- **The cost.** CPU work grows only by each extra child's start-up. The peak rises from one kit process to at most w for about half as long (section 6, point 1).

### Q4. Bounds

None moves. Out of scope lists each constant and case bound, with a stop rule.
- **One deadline.** `KIT_CHILD_TIMEOUT_MS` keeps its meaning: one deadline for the whole kit run across all its children. A sharded run never gets more time than a one-child run.
- **The split cases** carry the 600,000 ms of the case they split from. A new file is neither raised nor lowered, and it joins any guard of context's explicit bounds that ruling 3's commit adds.
- **The times** are recorded before (deliverable 0) and after (AC6), on both lines with loads, with ADR-255's, ADR-267's and ADR-271's triggers recorded if they fire.
- **Restoring** the 300 s case bound or the kit cap is drafted as a ledger line for the coordinator and the operator (deliverable 6).

### Q5. What it must not do, with a stop rule each

Each limit is in the contract's Out of scope, with a stop rule.
- **Cases.** No case removed, skipped, sampled, made cheaper or split, and no case id changed.
- **Packages.** No change to `context` `src`, a body, a schema, the kind table or `contracts`, and no other `context` test module changed.
- **Dependencies.** No new dependency, devDependency, lockfile change or graph edge.
- **T37a's split.** No change to it, its variables, `turbo.json`, the scripts or the vitest configs. No more than w kit children, and no child from a package test.
- **Bounds.** None moves.
- **Shapes.** The report's shape, the case ids, krn-221's records and LV-11's record stay unchanged.

Two measured stops sit beside these: a projected gain under 1.5× at the plan stage (deliverable 0), and a measured median ratio above 0.75 on either line before the gate (AC6). Both thresholds are the drafter's; the coordinator may set others.

## 3. Requirement ids

None is stamped. CI-11a's run of every kit is REQ-KRN-221 (index: T19), and STATE-PRES-1 at the context kit's S3 is REQ-KRN-539 (index: T76). After T82b, both are met by the same cases under the same ids, in the one S3 stage of the one report, so the ticket adds nothing either row needs.
- **A part stamp** of either would claim work the change does not do, and would add a reqindex warning: the index assigns them to T19 and T76.
- **REQ-KRN-227's** not-run rule is upheld by the shard-not-supplied rule, not extended.
- **The section.** The contract's `## Requirement IDs` section therefore names no id. A first draft that explained them there raised two reqindex warnings, because the check greps every id in that section. The explanation moved to Notes, "Related ids, not stamped".
- **The ADR** names them as related, not stamped, as ADR-155 (T37a) did.

## 4. The size

650 changed lines, excluding generated files and fixtures, with the ADR and records not counted, as in T82a's budget. Read at up to 1.75 times, that allows about 1,140. The estimate by deliverable:

| Deliverable | Estimate (lines) |
|---|---|
| 0, the probe | 0 (deleted) |
| 1, the partition: the declaration and its test | about 40 |
| 2, the runner: testkit `src/kit.ts` (declaration, shard function, option, validation, merge, the per-scenario event refactor) about 130; its tests about 120; index, policy and version about 5 | about 255 |
| 3, CI-11a: `example-run.mjs`'s transpile-once and async spawn about 50; `runKit`'s pool, deadline, count, probe and crash naming about 80; its tests and ADR-255's guard about 110; three callers about 10 | about 250 |
| 4, the package suite: the main case about 20; three shard files about 25 each; the partition test about 20 | about 115 |
| 5, docs | about 20 |
| **Total** | **about 680** |

That is about 5% over 650, inside the 1.75 reading. The figure is above what "a small tooling ticket" suggests. Most of it is the runner and its tests, which the one-merge-path form needs (section 6, point 3).

## 5. Later contracts, deferrals and markers

- **Contracts.** Every ticket file from `084_` on at 3afea01 was scanned for `runKit`, kit child, `runInChild`, krn-221, `runStandalone`, `KIT_VERSION`, "context kit", `STATE_PRES`, `kit.test`, ADR-255, ADR-267, "conformance kit", CI-11a and testkit.
  - T106 (`110_T106__lv-11-local-runner-pipeline.md:27`, :39) and T121 read CI-11a as "every C0 conformance kit … runs … and passes", which stays true.
  - T98, T99, T112 and T118 name testkit only for their own modules or §4.4.
  - DOC.3 (`147a_DOC.3__public-docs-foundation.md:58–59`) reads testkit's `docs.test.ts` heading pins. Deliverable 5 keeps them by adding no heading.

  No note is needed.
- **T82 and T82a.** Neither names the speed-up. T82's ruling 3 already says the speed-up follows after T82a (its point 3), and T82's ADR records it. No note is needed, so none is drafted.
- **DEFERRALS.**
  - **D-T76-2** (the LV-11 CI-11a leg of REQ-KRN-539) names `packages/context/test/kit.test.ts` alone as its fixture-verified control. That is stale once the case splits, so a dated note is drafted for T82b's close (ledger-lines.md, section 6), in the row's existing `OPEN — note <date> (…)` form (precedent D-T75-3's note of 2026-11-20). Its closing check ("krn-221 runs `packages/context/test/kit.ts` …") stays true.
  - **D-T19-2** names `tooling/test/standalone.test.mjs`, which keeps its name. No note.
- **Markers.** The GATE-G1 and GATE-G2 marker files mention "kit" or "load" only in unrelated residual-row text, and no HUMAN marker names the kit. No note.

## 6. Points for the coordinator

1. **"Does not raise the machine's load", read strictly.**
   - In the package suite the split adds no process.
   - In CI-11a it does: the shard children raise the peak from one kit process to at most w (3 here) for about half as long, with the same CPU work and the same deadline. They are outside T37a's bound, as every `runInChild` child is (ADR-155's consequence list), and the contract caps them at T37a's per-task worker count.
   - If you want no added peak at all, the CI path would run its shards one at a time and gain nothing there. Only the package suite and krn-221's in-process share would improve. The contract as drafted takes the capped form.
2. **"So its time stops growing with load" cannot hold literally.** Parallel children divide the critical path but still scale with load. With case ids fixed, the summarising grid case, about half the kit, caps the gain at about 2×. Going further means splitting that case into per-stub or per-trigger cases. That changes case ids and D-T76-2's closing-check names, so it would be an operator decision, which the contract keeps out of scope. The Goal and the ADR say this plainly, so the operator's expectation is set.
3. **The budget**, 650 (about 680 estimated), is larger than "small". The cheaper forms either duplicate the runner's merge rules in tooling (rejected in Q3) or leave the CI path unsharded. If you want it smaller, the seam is after deliverable 3: deliverable 4 (the package-suite split, about 115 lines) could follow as its own insert. But that leaves the long `kit.test.ts` case in place meanwhile, which is the case that blocked T82.
4. **testkit 0.10.0** is a minor-position bump, breaking-sized only by `KIT_VERSION` and the new optional members. Every report's `kitVersion` becomes 0.10.0.
5. **The two measured stop thresholds** are the drafter's choice: plan stage, projected critical path above two-thirds of the unsharded time; before the gate, median sharded-to-unsharded ratio above 0.75. Adjust them if you prefer others.
6. **The D-T76-2 note** is for T82b's close, not for the insert commit.
7. **Phase label** `1a · run` or `1a · harness` (section 1).

## 7. Checks run

- **`check-build-memory.sh`**, in tree mode, on a scratch copy built from `git -C /Users/stevenvitali/Heniochos archive 3afea01` under `…/scratchpad/T82b-draft/check.*/repo`. `git init` and one commit were run inside that copy only, so the validator sees a repository. `TMPDIR` and `--json` were inside the copy.
  - **Baseline** (unchanged copy): exit 0, no violations, 24 warnings, exactly the 24 lines of `accepted-warnings.txt`.
  - **With the drafts applied.** The copy took:
    - T82a's draft contract and mine;
    - T82a's chain row and mine, after row 83;
    - T82a's Plan extensions line and mine;
    - T82a's PHASE LOG line and mine, with sample values for the placeholders;
    - no CURRENT STATE edit.

    The result: exit 0, no violations, 28 warnings. The new lines are exactly T82a's four accepted reqindex lines (its ledger-lines.md, section 7). T82b adds none.
  - **The first draft** had REQ-KRN-221 and REQ-KRN-539 in prose in its `## Requirement IDs` section, and raised two reqindex warnings for T82b. The final draft names no id there.

  The scratch directory was deleted afterwards.
- **Byte lengths** (UTF-8, with placeholders): the chain row 157; the Plan extensions line 2,166; the PHASE LOG line 1,454, about 1,540 filled, under 2 KiB; the D-T76-2 note 521.
- **Hashes.** The START, the decisions file, ruling 3 and T82a's draft matched their given SHA256s before reading.
- **Not run.** No build, test, install or network command.
- **Writes.** Only this directory and the scratch directory were written.

## Revision 2 (review round 1; coordinator ruling 1 for T82b, with ruling 0)

Ruling 1 (`2026-11-26-T82b-ruling-1.txt`, SHA256 `4e229b25…3acf`) and ruling 0 (`…-ruling-0.txt`, `839d7e90…b10b`) matched before reading, as did review 1 (`982ab003…9d39`) and the decisions file, now `149bfa86…3750` with addendum 16. Every code and record anchor was re-read at 2ac506f. The build worktree was not touched. Started 2026-11-26T20:56:26Z, validator run at 21:03Z.

**Finding 1, ruling 0's line changes in the contract.** Applied with the reviewer's text:
- the phase label is `1a · harness`;
- the Goal's first sentence now says "falls by about 2× (addendum 16), never below its largest single case";
- after the addendum 15 quote, addendum 16's answer and its correction of "so its time stops growing with load" are added, with the option text verbatim (ruling 0, point 1);
- the decisions file's SHA256 is `149bfa86…3750`, for "addendum 15, item 22, and addendum 16, item 23";
- the count is "at most 3 (ruling 0, point 2)";
- the concurrency reads "At most 3 children run at once, and never more than w or the declared shards";
- the ADR records "the operator's two answers (addenda 15 and 16) and their option texts verbatim";
- AC6 records "the peak count of kit children and of node processes seen at once, with the loads";
- the two stale lines: ADR-270 and ADR-271 "both landed (b281eab, 3394adf)", and "No guard holds context's package bounds (ADR-271)".

Beyond the reviewer's list, the same change was carried wherever w stood alone as the cap: Out of scope's T37a bullet, AC4's concurrency case, and the two "Why both places" notes. Ruling 0 itself now appears in § Load, by path and SHA256, since the contract cites its points 2 and 8. The Notes' "Splitting the summarising grid case" now reads that the operator chose shards only (addendum 16). The Code line says its anchors match at 2ac506f, where `kit.test.ts:52` holds 600,000. The anchors-to-re-confirm line drops the two landed ADRs and the explicit-bounds guard, and testkit is "still 0.9.0 at 2ac506f".

**Finding 2, the T82c seam.**
- The § Load Code clause reads "T82a leaves krn-221 on the first member's kit (standalone.mjs:414), and T82c, after this ticket, runs every member kit of a part".
- The anchors line reads "krn-221's loop at standalone.mjs:414, which T82c changes after this ticket".
- The mismatch rule says "another kit's result (two member kits of one part share `part`)".
- Deliverable 3's run bullet adds the reviewer's text: `runKit` keeps no per-part state; each call runs one kit file's declared shards and its main child under that kit's own deadline and cap of 3; T82c's drafter reads this contract.
- Out of scope adds "(the member kits of one part included)".

**Finding 3, the CI merge.** The quarantine-instant rule is replaced with the reviewer's text: a shard returns its assertions before quarantine, and its namespace and envelope findings, per scenario in kit order, and the run that takes them applies the dated records at its own instant through the one path. The quarantine sub-bullet of "A shard run" is deleted.

**Finding 4, the crash cause.** The reviewer's text is added: `child` appears only for a sharded kit, `causeText` is unchanged, the cause is the first failed child's with its own `cap`, and ended children are not named. The bullet's lead sentence is now "The crash's cause carries ADR-266's fields", so it no longer implies that every crashed child is named.

**Finding 5, S2's merged order.** Added: the union of every child's codes, each once, in the main child's order and then each shard's in declaration order.

**Finding 6.** "each report is valid, and each shard result matches its declaration".

**Finding 7, the measurements.**
- Deliverable 0's stop is "on either line, the best projected critical path of 2 or 3 shards, with each child's start-up included (the baseline child's time less its in-process run)". The projection now covers 2 and 3 shards, not 4, and AC1 says the same.
- AC6 asks for at least three pairs on each line, alternating which form runs first, each run with its start and end loads.
- ADR-271's trigger ("or the speed-up ticket landing") fires by definition at this ticket's landing, and is recorded with the times line.

**Finding 8, ADR-155.** The ADR amends ADR-155's list without editing it, and records that its trigger fires for these children only.

**Finding 9, ledger-lines.md.**
- The commit point is at T82a's landing, on T82a's close.
- The chain row is `1a · harness`, placed after 83a and before 84 with "before T83" wording. Row 83c does not exist at 2ac506f; the coordinator adjusts the wording if T82c is committed first (ruling 1, point 1).
- The Plan extensions and PHASE LOG lines carry addendum 16 and "at most 3", and the Plan line also names T82c's seam.
- The PHASE LOG line has base `<T82a close>`, chainTip `stevenvitali/heniochos-spec1-t82a` (unchanged) and next T82b.
- §4 is the CURRENT STATE edit, nextTicket T82b and updatedAt `<date>`.
- Byte lengths, with placeholders, then filled with a 100-character review outcome:

  | Block | With placeholders | Filled |
  |---|---|---|
  | chain row | 161 | — |
  | Plan extensions line | 2,582 | — |
  | PHASE LOG line | 1,582 | 1,665, under 2 KiB |
  | D-T76-2 note | 521 | — |

**Finding 10.** No change.

**The validator.** `check-build-memory.sh` ran in tree mode on a fresh `mktemp -d` scratch copy from `git -C /Users/stevenvitali/Heniochos archive 2ac506f`, given a local `git init` and one commit inside the copy, with `TMPDIR` and `--json` inside it.
- **Baseline:** exit 0, no violations, 28 warnings, equal to the 28 lines of `accepted-warnings.txt`.
- **With the revised drafts:** the contract, the chain row after 83a, the Plan extensions line and the PHASE LOG line, sample-filled, and the CURRENT STATE edit left out. Exit 0, no violations, 28 warnings, equal to the accepted lines. T82b adds no reqindex line.
- **A process note.** My first applied run reported one violation, "CURRENT STATE keys are missing". The cause was my own helper, which opened LEDGER.md for writing before reading it and so emptied the scratch copy's ledger. It was not a fault in the drafts. I fixed the helper and reran on a fresh copy: clean, as above. The scratch directory was deleted afterwards.

No build, test, install or network command was run. Nothing was written outside this directory and the scratch directory.

## Revision 3 (review round 2, REVIEW CLEAN with seven advisories; coordinator ruling 2 for T82b)

Ruling 2 (`2026-11-26-T82b-ruling-2.txt`, SHA256 `9741edf6…26af`) and review 2 (`61467e59…4197`) matched before reading. Before any edit, the drafts' hashes equalled those review 2 records: contract `1addfc25…`, ledger-lines `8441373a…` and notes `92f57d1c…`. Started 2026-11-26T21:26:38Z. Each finding was applied word for word at the line it names, and nothing else in the contract changed. ledger-lines.md is unchanged. Every named line and quoted text was where review 2 says, so **no placement was needed**.

| Finding | Contract line | Change |
|---|---|---|
| 1 | :115 | "That covers an unknown or missing shard," became "That covers a result for a shard the declaration does not hold, two results for one shard,". "A declared shard with no result is the not-run case above." was added after that sentence. |
| 2 | :117 | Appended "Two cases are defined instead: … their order is deliverable 3's." |
| 2 | :181 | "beyond those two cases" added after "equal to the unsharded one". |
| 3 | :98 | "(the baseline child's time less its in-process run)" became "(measured directly: the median of three children that import the transpiled kit and run no stage, timed in the baseline's window)". |
| 4 | :121 | Appended "When the smallest of 3, w and the declared shards is 1, `runKit` runs the kit in one child, unsharded, as today." |
| 5 | :134 | Appended "The guard's production list gains `tooling/kits/parser-admission.mjs`." |
| 6 | :197 | After "a quarantined failure with its dated record," added "a failure whose record is refused at the merging run's instant (an expired one), so `<id> quarantine` precedes it,". |
| 6 | :198 | After "A mismatched result" added "(another kit's result with the same `part` among them)". |
| 7 | :118 | Appended "Every report's `kitVersion` then reads 0.10.0; the ADR says so, and the equality in addendum 16 is with the unsharded run on the same testkit." |
| 7 | :72 | "`LONG_CASES` (:51–54)" became "(:52–55)". |

**The validator.** It ran in tree mode on a fresh `mktemp -d` scratch copy from `git -C /Users/stevenvitali/Heniochos archive 2ac506f`, with a local `git init` and one commit inside the copy, and `TMPDIR` and `--json` inside it.
- **Baseline:** exit 0, no violations, 28 warnings.
- **With the final drafts:** the contract, the chain row after 83a, the Plan extensions line and the PHASE LOG line, sample-filled, with the CURRENT STATE edit left out. Exit 0, no violations, 28 warnings, equal to the 28 lines of `accepted-warnings.txt`. T82b adds no reqindex line.

The run finished at 21:31:44Z, and the scratch directory was deleted afterwards. No build, test, install or network command was run, and nothing was written to the scratchpad root or to /tmp.
