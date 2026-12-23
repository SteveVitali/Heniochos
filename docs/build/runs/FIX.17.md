# Run ledger: FIX.17, the scoring run's verifier placement without a network

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-22T17:12:03Z (the clock as this ledger was first drafted; the branch was made at 17:05:57Z)
- Closed: 2026-12-22T22:06:06Z
- Spec: docs/tickets/106a_FIX.17__scoring-run-without-network.md (SHA256 5ad698e2…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t102a at 03acc5d7c162bebbb34b9e2d95c3df5ac379da23 (FIX.17's insert, on T102a's close 7b2e1b94)
- Branch: stevenvitali/heniochos-spec1-fix-17; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-22-FIX.17-worker-start.txt` (SHA256 ba3cbe38…), worker prompt a65c9a4f…, chain notes f482a320…. No subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the changed files from disk in full and argues from what is there.
- Pins re-hashed at start, all matching: the contract 5ad698e2…; spec 116c9cc4…; package-graph.csv 2213cb9f…; worker ruling 1 for T102a 650a7b75…, ruling 2 2418cc0f…; the diagnosis's return 1 80846fdd…, return 2 cb91446f…; the contract's review FIX.17-review-1 95dde6f8…; ruling 2 for T95 76881533…; T100e worker ruling 6 ee570818…; the rebased diagnosis diff 94a4c36d… (an input, not a binding form).
- Cap (worker ruling 6 for T100e, point 4; START rule 10): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-22T17:05:57Z: branch made from 03acc5d7, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.17, `chainTip` stevenvitali/heniochos-spec1-t102a. `out/t101/STOP-PAID` present, untouched.
- 2026-12-22T17:10Z: battery power (`pmset -g batt`: "Now drawing from 'Battery Power'"), recorded and gone on (START); load 7.46; swap 972 of 2,048 MB; 24 GiB free.
- The re-anchor holds at 03acc5d7: `PlacementInput` `compile.ts:43–51`, `egressFor` :219–323 (the `exec` branch :256–277), the broker issue :365–373, `compile.test.ts:235–241`; `eval-scorer.ts` `runAdmission` :254–270, `withMount` :266, the refusal :293–294, `VERIFIER_PLACEMENT` built only there (:267); `run-admission.ts:227–231`; `lv01.ts` `lv01Pacer` :175, its `open` :251–258, `close` :264–268, `spendOf` :509, `runLv01Job` :590, the step :642–648; `lv03-world.ts:113`; T102's AC5 case `lv03.test.ts:307–356`; T102a's fixture job `lv03-probes.test.ts:376`, its AC4 job-2 case :353. `authority` 0.13.0, `sdk` 0.20.0 (its `authority` peer `^0.13.0`); ADR-425 free.
- Spec rows read by script: REQ-EVAL-303 (spec :3730, C1 · round 2: "without it the subject phase gets the broker hop only and the verifier phase no network") and REQ-EVAL-325 (:3745, C1 · round 2).
- Baseline at the base (17:11Z, direct vitest, `--maxWorkers=2`, scratch HOME): `authority` `compile.test.ts` 19/19 (0.54 s); `sdk` `eval-path.test.ts` 6/6 (10.9 s); `reference-agent` `legs/lv03.test.ts` 5/5 (8.7 s).
- 2026-12-22T19:20:57Z–19:52:50Z: the final gate ran once on the final code tree, green, with no rerun (§ Evidence log). The results: typecheck 50/50; the matrix 51/51 on v24.22.2 and v26.13.0; LV-11 59/66, red only on scope-104 (`corpus-not-supplied`), with plat-100, scope-107 and krn-224 passing; format clean; lint 51/51; api showing only `authority`'s own report; semver pass; registry and schemas showing no drift. No host sleep fell in a gate window, and no ADR-408 line appeared.
- 2026-12-22T22:04:29Z: all three sweeps ran on the final staged change and were clean. The confidentiality sweep read 50 terms against a floor of 50. The secrets sweep found nothing. The planning sweep covered contents, paths, commit messages and refs. `check-build-memory.sh .` gave "no violations (147 warning(s))", with none naming FIX.17. `check-build-memory.sh . --staged` gave "no violations (0 warning(s); 2 record date(s), 328 changed protected line(s) judged)". Each run used `--json` into the scratch directory, with TMPDIR and the `mktemp` shim.
- 2026-12-22T22:05Z (git a32ccd5d committer time): the change was committed as `a32ccd5d`. It holds the code, the cases, the versions, the `api` report, ADR-425 and its index row, this ledger and the PR body.
- ci: none-declared (locally-green). This was read by `ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.17 --no-wait`. The tree declares no CI, and the script's record `docs/build/logs/ci-FIX.17.json` is gitignored.
- The trace: `build-trace.py record` was not run, as at every earlier ticket in this build; no `runs/*.trace.jsonl` exists.
- The close (2026-12-22T22:06:06Z):
  - OPEN FINDINGS gains the CLOSED line for T102a's LV-03 scoring finding (owner FIX.17) at its end. The line takes a full stamp, because the list already holds 2026-12-22 lines in that position.
  - CURRENT STATE now reads `lastCompleted` FIX.17, `nextTicket` T103, `chainTip` stevenvitali/heniochos-spec1-fix-17 and `updatedAt` 2026-12-22T22:06:06Z. T103 is row 107, the lowest unlanded chain row, since T102b is not yet inserted.
  - The PHASE LOG gains the done line at its end (1,631 bytes).
  - BUILD_INDEX gains row `106a.0a`, in FIX.12's form beside FIX.8.
  - D-T102-1 takes its dated note in the START's words, with no flip. No other row opens or flips.
- The style gate ran in the final gate, before the change commit, on the tree that commit holds: `pnpm format:check` was clean and `TURBO_FORCE=true pnpm lint` passed 51/51. No directive, `prettier-ignore` or `@ts-expect-error` was added.
- The scratch directory is deleted at the end, and its removal is checked with `test ! -e`.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first (625 lines). The contract opens and flips no row. D-T102-1 (kind H, LV-03's parts) takes one dated note, no flip, in the START's words (rule 2). No other OPEN row is unblocked by FIX.17 or a landed prerequisite; any other note rests only on evidence this run produces.
- The LEDGER's OPEN FINDINGS line of 2026-12-22T16:25:21Z (an LV-03 run's scoring run refused at admission, owner FIX.17) takes its CLOSED line at the close. The S3 line (REC.2) and the insert's probe-c line (REC.2) are not this fix's.

## Requirements

- R1 (deliverable 1, `authority`'s `compile.ts`): `PlacementInput.network?: "none"`. Such a placement compiles no egress destination from any grant (profile `none`, no broker issue); a preset bound to it refused with a registered code at `["placements", <id>, "presets"]`; left out, the grants decide as today; every other placement, the broker issue for a networked placement and the grant-level broker-hop check (`enforce.ts:188–197`) unchanged.
- R2 (deliverable 2, `sdk`'s `eval-scorer.ts`): the scoring run's verifier placement takes `network: "none"`; no other input of the scoring run changes; no subject placement takes it.
- R3 (deliverable 3, `reference-agent`'s `legs/lv01.ts`): a paced step whose replicate registered no subject run ends the job typed, never `completed`, its record naming the step; LV-01's landed jobs read as before; the hold rests on the missing run, never the cost alone; a step released by the job's own stop is not runless.
- R4 (deliverable 4): T102's AC5 case and T102a's fixture job assert `report.ok` and each trial's scoring outcome `scored`.
- R5 (deliverable 5): the cases (`authority`, `sdk`, `reference-agent`), each with its mutant.
- R6 (deliverable 6): ADR-425.
- R7 (deliverable 7): `authority` 0.13.0 → 0.14.0; `sdk`'s peer range `^0.14.0`; any other move only on its own report's drift, each named.
- Stop clauses: a new code, a `contracts` change, or a change to the subject's broker, the presets or a grant-level check; a landed case changing its result (other than the two AC5 assertions); a landed case granting the verifier phase a network; probe c's hang on LV-03's own request shape; a second defect behind replicate 2.

## Acceptance criteria

- AC1 (fixture-verified): a no-network placement compiles to `none` with no destination, route or literal and no broker issue under a `net.fetch` grant; a networked one beside it keeps `unenforceable_bound` (rule `broker`); with a broker, `broker` and `none`; a preset on it refused with its code; with no network grant, equal profile and egress digests with and without the member. Mutants: the member ignored; the preset check dropped; the member carried into an artifact.
- AC2 (fixture-verified): the composed eval under a host `net.fetch` grant ends `report.ok`, its trial `scored`, its verifier started `network: "none"`. Mutant: the verifier's `none` dropped.
- AC3 (fixture-verified): LV-03 at K = 2: two subject runs, each scored, each verifier with no network, each subject's exec placement in broker mode; T102's AC5 case and T102a's fixture job assert `report.ok` and `scored`. Mutant: AC2's.
- AC4 (fixture-verified): a paced job whose eval ends before its second step's run opens ends typed, never `completed`, naming the step; `legs/lv01-fixture.test.ts` and `test/lv01-scan.test.ts` pass unchanged. Mutant: the hold dropped.
- AC5 (fixture-verified): with no network grant, profile and egress digests byte-identical; the grant-level check and the subject's broker unchanged; every landed `authority`, `sdk`, `evals` and `reference-agent` case passes, `compile.test.ts:235–241` unchanged.
- AC6 (engineered): ADR-425; each version move named; the OPEN FINDINGS CLOSED line.
- Universal AC (engineered).

## Plan

- **D1, `compile.ts`:** `PlacementInput` gains `readonly network?: "none"` (documented). `egressFor`'s `exec` branch adds grant destinations only when `p.network !== "none"`; an `mcp-stdio` placement's literals already need a route, and a no-network placement binds no preset, so none reaches it. `compileAuthority` refuses `config_invalid` at `["placements", <id>, "presets"]` for a no-network placement with a preset, before `egressFor` (the code is the landed one this function already gives for a placement given twice). The member is never written into the profile or the egress policy, so with no network grant every digest is as before.
- **D2, `eval-scorer.ts`:** the verifier's placement literal takes `network: "none"`; `withMount` spreads it through. The subjects' request type (`ComposedRunRequest.placement`, a `Pick` of `id`, `workspace`, `forbids`, `presets`) cannot carry it.
- **D3, `lv01.ts`:** in `runLv01Job`'s step, after `pacer.open(at)`: a step whose replicate registered no run while the job's own stop has not answered sets a `runless` refusal (`not_admitted`, the leg's code for a run the job did not start, at `["trial", <n>]`); the leg job's `stopped` seam answers `stopped ?? runless`, so `runLegJob` starts no later run and ends the job `stopped` with that reason, journalled. The runless step's cost is USD 0 as before (nothing was sent), so a paid job's reservation settles and is never held on it.
- **D4:** the two AC5 cases read `[report.ok, the trial's scoring outcome]`.
- **D5:** the AC1 case in `compile.test.ts` (the diagnosis's case plus the digest clause); the AC2 case in `eval-path.test.ts` over T94i's eval world, which gains one optional input (`brokerHop`, the fixture backend's loopback hop for subjects and verifiers) and the host grant through its landed `grants` input; the AC3 K = 2 case in `lv03.test.ts`; the AC4 hold case in `lv01-fixture.test.ts` (a new `describe`), its eval ended at trial 1's scoring by a fixture sandbox whose verifier probe fails.
- **D6/D7:** ADR-425; `pnpm api`, then `api-report.test.mjs`; `authority` 0.14.0 and `sdk`'s peer `^0.14.0`.
- **Size (estimate, raw):** `compile.ts` 18 + its case 45; `eval-scorer.ts` 3 + the `sdk` case 35; the hold 10 + its case 35; LV-03's K = 2 case and the AC5 assertions 45: about 191 raw, about 649 at 3.4 and 554 at 2.9, under about 1,400: proceed. The checkpoint (D1, D2, AC1, AC2 green) is measured; stop past about 400.

## Test matrix

| AC | case (file) | mutant |
|---|---|---|
| AC1 | "compiles a placement with no network to the deny value under a fetch grant …" (`authority/test/compile.test.ts`) | M1 the member ignored; M2 the preset check dropped; M3 the member carried into the profile; M4 the member carried into the egress policy |
| AC1/AC5 | the same case's clause: with no network grant, equal `profileDigest` and `egressDigest` | M3, M4 |
| AC2 | "scores its trial under a host network grant …" (`sdk/test/eval-path.test.ts`) | M5 the verifier's `network: "none"` dropped |
| AC3 | "runs job j2 at K = 2 …" (`reference-agent/test/legs/lv03.test.ts`); T102's AC5 case; T102a's AC5 case (`lv03-probes.test.ts`) | M5 |
| AC4 | "holds the job on a step with no run …" (`reference-agent/test/legs/lv01-fixture.test.ts`) | M6 the hold dropped |
| AC5 | the landed suites of `authority`, `sdk`, `evals`, `reference-agent` (gate); `compile.test.ts:235–241` unchanged | — |

## Progress

- 2026-12-22T17:13Z: D1 written (`compile.ts`: the member, the `exec` branch's guard, the preset refusal before `egressFor`); `authority` build and typecheck exit 0; `compile.test.ts` 20/20 (0.42 s), the new AC1 case among them.
- 2026-12-22T17:14Z: D2 written (`eval-scorer.ts`: the verifier's placement literal takes `network: "none"`); `eval-support.ts` gains the optional `brokerHop` input; `sdk` build and typecheck exit 0; the AC2 case alone 1/1 (2.3 s), then `eval-path.test.ts` 7/7 (11.7 s).
- **The checkpoint, measured** (2026-12-22T17:14:28Z; `git diff --numstat` against the base; never multiplied): **116 changed lines** (109 added, 7 removed): `compile.ts` 25, `compile.test.ts` 45, `eval-scorer.ts` 7, `eval-path.test.ts` 30, `eval-support.ts` 9. Under about 400: no stop, no checkpoint commit; continued to D3.
- 2026-12-22T17:15Z: D3 written (`lv01.ts`: `runless`, set in `runLv01Job`'s step when `pacer.runs.get(at.run)` is undefined and the job's own stop has not answered, as `not_admitted` at `["trial", <n>]`; the leg job's `stopped` seam answers `stopped ?? runless`). The AC4 case (`lv01-fixture.test.ts`, a new `describe`) 1/1 (1.3 s); `reference-agent` typecheck exit 0.
- 2026-12-22T17:16Z: D4 and the AC3 case written: `lv03.test.ts` 6/6 (11.3 s); `lv03-probes.test.ts` 9/9 (22.8 s; T102a's AC4 job-2 case at K = 4 now runs all four runs, 6,075 ms; its AC5 case 3,109 ms).
- 2026-12-22T17:17Z: `lv01-fixture.test.ts` 11/11 (26.7 s; the landed ten unchanged, the hold 1,310 ms); `test/lv01-scan.test.ts` 4/4 (42.9 s; its first case 30.5 s), load 4.5.
- 2026-12-22T17:18Z–17:19Z: **mutants M1 to M6,** each against its named case only (`-t` filter), the source changed through a helper that requires the old text exactly once, restored from its copy and checked by SHA256 (`compile.ts` `22da6649…`, `eval-scorer.ts` `97c22bca…`, `lv01.ts` `530978d7…`, all matching after each), the package rebuilt from the restored source:
  - M1 (`compile.ts`: `p.kind === "exec" && p.network !== "none"` → `p.kind === "exec"`; `authority` rebuilt): AC1's case failed on its first assertion: `exec-none` compiled the grant's tunnel destination (`g-1:0`, `api.example.org:443`) and an `unenforceable_bound` broker issue of its own. Killed.
  - M2 (the preset check's `.length > 0` → `.length < 0`): AC1's case failed on `expected { ok: true, … } to match object { ok: false, error: { code: "config_invalid", path: ["placements","exec-none","presets"] } }`. Killed.
  - M3 (`...(p.network ? { network: p.network } : {}),` in `profileFor`'s profile): AC1's digest clause failed, the profile digest `sha256:0416…` against `sha256:71b9…`. Killed.
  - M4 (the same member in `egressFor`'s policy): the digest clause failed, the egress digest `sha256:36a0…` against `sha256:ff04…`. Killed.
  - M5 (`eval-scorer.ts`: the verifier's `network: "none"` removed; `sdk` rebuilt): AC2's case failed on `expected [ 'scoring_run_refused', [] ] to deeply equal [ 'ok', [ 'scored' ] ]`; AC3's K = 2 case on `expected [ 'stopped', 2, 1, false ] to deeply equal [ 'completed', 2, 2, true ]` (the hold engaging on the real defect: the diagnosis read `completed` there); T102's AC5 case and T102a's each on `scored`, `[false, undefined]` against `[true, "scored"]`. Killed in all four.
  - M6 (`lv01.ts`: `stopped: () => stopped ?? runless` → `stopped: () => stopped`): AC4's case failed on `expected [ 'completed', 2, undefined ] to match object [ 'stopped', 2, { code: 'not_admitted', path: ['trial', 2] } ]`. Killed.
- 2026-12-22T17:20Z: the versions. `authority` 0.13.0 → 0.14.0 and `sdk`'s peer `^0.13.0` → `^0.14.0` (package.json); `pnpm api` (25 turbo tasks, 85 files written): only `authority`'s `index.api.json` (`PlacementInput` gains `readonly network?: "none";`, `compileAuthority`'s doc hash) and `package.api.json` (0.14.0) changed; `pnpm semver`: "major signature-changed … patch doc-changed … @heniochos/authority: required major, recorded major … pass (2 change(s) against HEAD)". `sdk` (0.20.0) and `reference-agent` (0.12.0) did not drift. `pnpm-lock.yaml` unchanged. `tooling/test/api-report.test.mjs` 6/6 (22.7 s); `package-rules`, `contracts-peers`, `adoption-graph` and `reference-agent-graph` 129/129 (21.0 s).
- 2026-12-22T17:21Z–17:23Z: **self-review (Phase 3; the on-disk fallback: every changed file re-read from disk).**
  - Pass 1: prettier flagged one wrap in `compile.test.ts` (one `toEqual` literal joined onto one line), fixed with `prettier --write` on that file alone; ESLint on `authority`, `sdk` and `reference-agent` exit 0; `pnpm lint:glossary` clean (9,862 lines). No debug output, no commented-out code, no host path, no new dependency.
  - Pass 2, three findings fixed: `egressFor`'s doc comment broke mid-sentence after the added clause (reflowed; comment only); the AC2 case named a local `fetch`, shadowing the global, and spread it needlessly (renamed `loopback`, the grant written whole); the AC1 digest assertion read cryptically (a comment says what the `2` is). Nothing else was demonstrably wrong: the member is read in one place, the refusal uses the function's own landed code, the hold is three lines beside the stop it mirrors, and each case asserts behaviour through its own mutant.
  - Re-verified: build, lint, prettier clean; `compile.test.ts` 20/20; `eval-path.test.ts` 7/7 (11.6 s); `pnpm api:check` "no drift". M1 to M4 rerun against the formatted AC1 case, M5 against the renamed AC2 case: each killed again on the same assertion, the source restored and hash-checked. `compile.ts`' final hash `c5822ae0…` differs from the mutant runs' `22da6649…` by the doc reflow only.
- 2026-12-22T17:24Z: ADR-425 written; `adr-index.sh docs/adr` (TMPDIR and the `mktemp` shim in the scratch directory) added its one row to `docs/adr/README.md`.
- 2026-12-22T17:25Z: measured before the gate: **216 changed lines** (204 added, 12 removed; `git diff --numstat`, the `api` reports left out, never multiplied). The host-path grep (`/Users/`, `/private/`, `/var/`, `/opt/homebrew`) over every changed and new file: no match.
- **An interruption, no host sleep:** no tool call ran between about 17:25Z and 19:20:48Z (the session paused). `pmset -g log` holds no Sleep, Wake or DarkWake line after 2026-12-21 19:49:26Z, so the host did not sleep; no command was running. On resume the branch, `HEAD` (03acc5d7), the 16 changed paths and the three source hashes were as left. The final gate started after it.
## Gap table

Rebuilt from a fresh read of the contract's deliverables, ACs, out-of-scope list and stop clauses (17:24Z), then checked against the code on disk; it matches the Phase 0 extraction.

| item (contract §) | required | achieved | status | evidence |
|---|---|---|---|---|
| D1 the member; no destination, `none`, no broker issue | — | fixture-verified | met | `compile.ts:56`, :263; AC1 case `compile.test.ts:244`; M1 |
| D1 a preset refused, registered code | — | fixture-verified | met | `compile.ts:368–376` (`config_invalid`, the function's landed code); AC1 case; M2 |
| D1 left out, the grants decide; others unchanged | — | fixture-verified | met | the guard reads only `network === "none"`; landed `compile.test.ts` 19/19 incl. :235–241 unchanged |
| D2 the verifier's `network: "none"`; no subject takes it | — | fixture-verified | met | `eval-scorer.ts:270`; `ComposedRunRequest.placement` a `Pick` without it; AC2 case; M5 |
| D3 a runless step holds the job, typed, naming the step | — | fixture-verified | met | `lv01.ts:601`, :644, :648–653 (`stopped`, `not_admitted` at `["trial", n]`); AC4 case `lv01-fixture.test.ts:334`; M6 |
| D3 the stop's ending stands; landed jobs as before | — | fixture-verified | met | the condition reads `stopped` first; `lv01-fixture` landed 10/10, `lv01-scan` 4/4 |
| D4 the two AC5 cases assert `report.ok`, `scored` | — | fixture-verified | met | `lv03.test.ts:329–330`, `lv03-probes.test.ts` AC5 `scored`; M5 fails both |
| D5 the cases | — | fixture-verified | met | the four new cases and two extended ones above |
| D6 ADR-425 | — | engineered | met | `docs/adr/ADR-425-…md`; index row |
| D7 versions | — | engineered | met | `authority` 0.14.0, `sdk` peer `^0.14.0`; `pnpm semver` pass; `sdk`, `reference-agent` unmoved |
| AC1 | fixture-verified | fixture-verified | met | `compile.test.ts:244` (20/20); M1–M4 killed on its own assertions |
| AC2 | fixture-verified | fixture-verified | met | `eval-path.test.ts:360` (7/7); M5 killed (`scoring_run_refused`) |
| AC3 | fixture-verified | fixture-verified | met | `lv03.test.ts:362` (6/6), both AC5 cases; M5 killed in all three |
| AC4 | fixture-verified | fixture-verified | met | `lv01-fixture.test.ts:334` (11/11), `lv01-scan` 4/4; M6 killed |
| AC5 | fixture-verified | fixture-verified | met (gate) | AC1's digest clause (M3, M4); every landed suite in the final gate |
| AC6 | engineered | engineered | met (close) | ADR-425; versions named; the CLOSED line at the close |
| Universal AC | engineered | engineered | met (close) | the gate, the records and the validator at the close |
| Out of scope: verifier network, LV-03 parts, S3, broker/presets/grant checks | — | — | not touched | the diff holds none of them |
| Stop: probe c's hang on LV-03's own shape | — | — | not met (no stop) | LV-03's j2 at K = 2 and K = 4 with the preset bound complete |
| Stop: a second defect behind replicate 2 | — | — | not met (no stop) | j2 at K = 4: four runs, each scored |
| Stop: a new code, `contracts` change, broker/preset/grant-check change | — | — | not met (no stop) | none in the diff |
| Stop: a landed case changes its result | — | — | not met (no stop) | only the two AC5 cases extended, as the contract asks |

## Evidence log

**The final gate** (on the final code tree; the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; one command at a time; scratch `HOME`; the readings before and after each command kept in the scratch directory):

| command | window (UTC) | readings before | result |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 19:20:57–19:21:36 | AC power; load 2.93; 28 GiB free; swap 972 of 2,048 MB; no sleep line after 2026-12-21 19:49:26Z | exit 0, 50/50, 0 cached, 25.8 s |
| `TURBO_FORCE=true pnpm test:matrix` | 19:21:45–19:38:09 | AC power; load 5.15; 28 GiB free; swap 972 MB; no new sleep line | exit 0: v24.22.2 51/51 (7m45s), v26.13.0 51/51 (8m37s), 0 cached; no `sandbox runtime abort (ADR-408)`, `intern.c` or SIGABRT line in its output or the turbo logs it left. The host moved to battery power inside this window and did not sleep (after: load 8.46, 26 GiB free) |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 19:39:52–19:50:30 | battery power (recorded, gone on); load 7.51; 26 GiB free; swap 972 MB; no new sleep line | exit 1, **59/66**, red only on `scope-104.overlap-scan` (`corpus-not-supplied`, the expected result); `plat-100.node-lines` pass (v24.22.2 and v26.13.0), `scope-107.secret-scan` pass, `krn-224.composition-census` pass; not-run as at T102a's gate: `dx-150` (example-not-run), `plat-207`, `plat-211`, `plat-212`, `plat-220` (evidence-not-collected), `krn-221` (kit-not-run); `dx-160` reads `@heniochos/authority` required major, recorded major. The copier (its own PID, stopped by it when LV-11 ended) took 81 copies of the turbo test logs, the root tooling log checked every 0.2 s and each package log every 1 s; no ADR-408, `intern.c` or SIGABRT line in LV-11's output or any copy. After: load 10.03, 20 GiB free |
| `pnpm format:check` | 19:51:06–19:51:23 | battery; load 10.26; 20 GiB free | exit 0, "All matched files use Prettier code style!" |
| `TURBO_FORCE=true pnpm lint` | 19:51:23–19:52:23 | battery; load 15.17; 22 GiB free | exit 0, 51/51, 0 cached, 58.0 s |
| `pnpm api`; `pnpm semver`; `pnpm registry:check`; `pnpm schemas:check` | 19:52:31–19:52:50 | battery; load 19.34; 23 GiB free | `pnpm api` exit 0 (85 files written, the working tree's status unchanged: no drift beyond the change's own `authority` report); semver exit 0, "major signature-changed … patch doc-changed … @heniochos/authority: required major, recorded major … pass (2 change(s) against HEAD)"; registry "no drift"; schemas "no drift" |

No host sleep in any gate window: `pmset -g log` holds no Sleep, Wake or DarkWake line between the gate's first reading (19:20:57Z) and its last command's end (19:52:50Z). Swap stayed 972 of 2,048 MB throughout; free disk never fell below 20 GiB, so no disk wait or interruption. Each gate command ran once: no rerun, no retained failure.

- **A host sleep after the gate (no gate window cut):** the host slept from 20:50:55Z to 21:52:09Z ("Clamshell Sleep" on battery, charge low, then woken on AC). The gate's last command had ended at 19:52:50Z. The two build sweeps on the staged change (`confidentiality.mjs --staged`: "clean (50 terms, floor 50; pre-commit)"; `secrets.mjs --staged`: "clean (pre-commit)") had finished at about 19:55Z, before the sleep. The planning sweep (`docs/planning/tools/confidentiality-sweep.sh --staged`), which was running across the sleep, read clean, but it was rerun once the run ledger took this note (a sleep-cut run is evidence of nothing; worker ruling 1 for FIX.9). Its first rerun was stopped by its own PIDs, because the ledger changed after staging. All three sweeps then ran on the final staged set, as § Status records.

**The matrix's watched readings (v24 / v26):**
- **Suites:** `sdk` 603 passed, 1 skipped, in 300.8 / 316.9 s; `reference-agent` 481 passed, 24 skipped, in 179.8 / 184.6 s; `sandbox` 201 in 10.4 / 10.8 s; `evals` 48 in 1.5 / 1.9 s; `authority` 418 in 9.6 / 10.2 s.
- **Containment** (`sdk-composed-containment.test.mjs`): 27/27 in 39.8 / 45.0 s. The intermittent case ("starts nothing for an oracle whose root lies outside…") took 816 / 1,017 ms, the fence across two takeovers 2.17 / 2.98 s, and T97b's death case 1,075 / 1,169 ms. Each passed.
- **krn-221:** 55.1 / 68.9 s, under ADR-267's 600 s trigger. The `effects` kit S0–S4 passed, its S3 included (7.8 / 12.5 s).
- **The files this ticket added or changed** (count, file time): `compile.test.ts` 20, 134 / 165 ms; `eval-path.test.ts` 7, 8.7 / 11.6 s; `lv01-fixture.test.ts` 11, 25.8 / 23.4 s; `lv03.test.ts` 6, 10.9 / 9.2 s; `lv03-probes.test.ts` 9, 27.2 / 27.7 s. Each is under ADR-197's 120 s.
- **`reference-agent`'s `test/legs/*.test.ts`**, each under 120 s: `lv01-conditions` 34.8 / 36.6 s (the slowest); `driver` 13.9 / 15.2 s; `lv01-host-gate` 10.5 / 9.9 s; `lv01-predicates` 9.3 / 8.7 s; `lv01-checks` 8.0 / 7.4 s; `lv01-host-job` 3.4 / 3.9 s; `case-set` 19 cases in 1.9 / 1.9 s, INJ-01f passed; `net-grant` 1.8 / 1.9 s. The others are each under 1 s.
- **Other `reference-agent` files:** `test/lv01-scan.test.ts` 4/4 in 43.7 / 46.5 s; `test/dry-run-scan.test.ts` 12.5 / 12.4 s.
- **The census and named cases:**
  - `composition-census.test.mjs` 23.8 / 29.2 s, under ADR-327's 180 / 240 s bounds;
  - T97c.1's census (`secret-census-run.test.mjs`) 4.0 / 3.9 s;
  - `composed-secret-use.test.ts`' first case 942 / 1,191 ms, against its 2 s bound;
  - `ledger`'s `append.test.ts:94` 4,043 / 4,381 ms;
  - `composed-tools.test.ts` AC4's two host-timer cases 6.1 and 6.2 s on v24, 6.3 and 6.1 s on v26, each under 30 s;
  - `standalone.test.mjs` 17/17 in 65.1 / 80.9 s, its cap case 1,562 / 1,576 ms, with no build-race failure;
  - `composed-skills-direct.test.ts`' two cases 925 and 971 ms on v24, 889 and 1,077 ms on v26;
  - `ledger/test/kit.test.ts` passed on both lines.
- **The tooling checks that read packages** (v24 / v26): `adoption-graph` 67 in 20.1 / 27.3 s; `package-rules` 14 in 3.1 / 2.7 s; `contracts-peers` 41; `reference-agent-graph` 7; `engine-surfaces` 4; `glossary` 5; `licence` 24 in 5.1 / 5.1 s; `front-door` 34; `api-report` 6 in 23.4 / 29.1 s. All passed.
- **Revisit triggers** (ADR-267, ADR-271): none fired.

## Evidence report

- **The fix:** `PlacementInput.network?: "none"` (`compile.ts:56`; the `exec` branch's guard :263; a preset refused `config_invalid` at `["placements", <id>, "presets"]`, :368–376); the verifier's placement `{ kind: "exec", id: VERIFIER_PLACEMENT, workspace: [spec.cwd], network: "none" }` (`eval-scorer.ts:270`); the hold in `runLv01Job`'s step and its `stopped` seam (`lv01.ts:601`, :644, :648–653), ending `stopped` with `not_admitted` at `["trial", <n>]`.
- **LV-03 at fixture:** T102's AC5 report `ok`, its trial `scored`; T102a's AC5 report `ok`, its trial `scored`; job j2 at K = 2: `completed`, 2 steps, 2 runs, `report.ok`, both trials `scored`, each verifier `network: "none"`, each subject's exec placement `broker`; job j2 at K = 4 in T102a's AC4 case: four runs, run whole, 6.1 s in development, `lv03-probes.test.ts` 27.2 / 27.7 s in the gate.
- **AC tally:** AC1 to AC5 met at fixture-verified; AC6 and the universal AC met at engineered (the close). Mutants M1 to M6 killed on their own assertions (§ Progress).
- **Versions:** `authority` 0.13.0 → 0.14.0 (`pnpm semver`: required major, recorded major); `sdk`'s peer `^0.14.0`, `sdk` 0.20.0 and `reference-agent` 0.12.0 unmoved; lockfile unchanged.
- **Gap analysis:** no gap after the first implementation; self-review fixed one format wrap and three readability points, none changing behaviour (§ Progress).
- **Gate:** green on its first run (§ Evidence log). The PR body (`docs/build/pr/FIX.17.md`) carries the same evidence.
- **Size:** 216 measured changed lines (checkpoint 116); under about 1,400.
