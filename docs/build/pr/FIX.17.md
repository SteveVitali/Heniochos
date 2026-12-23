# FIX.17 — The scoring run's verifier placement without a network

- **Spec:** `docs/tickets/106a_FIX.17__scoring-run-without-network.md` (SHA256 `5ad698e2…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-17`, base `stevenvitali/heniochos-spec1-t102a` at `03acc5d7` (FIX.17's insert, on T102a's close `7b2e1b94`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-22-FIX.17-worker-start.txt`, SHA256 ba3cbe38…) and the worker prompt (a65c9a4f…). The checkpoint (deliverables 1 and 2, AC1's and AC2's cases green) measured 116 changed lines against its stop of about 400, so the run went on with no stop. Harness `claude-code/claude-opus-5-5/xhigh`.
- **Commits:** the change (code, cases, versions, the `api` report, ADR-425 and its index row, the run ledger and this body), then the close (`docs(build): close FIX.17`): the LEDGER, BUILD_INDEX, D-T102-1's note and the run ledger.
- **ADR:** ADR-425.
- **Requirement ids:** none stamped (the contract). It cites REQ-EVAL-303 (the verifier phase's network, C1, round 2) for its round-1 reading, and REQ-EVAL-117, REQ-EVAL-306 and REQ-EVAL-532, the scoring run's rows, stamped at their own tickets.

## Summary

On a host whose user or operator layer grants `net.fetch` or `net.connect`, an eval's scoring run was refused at admission, so no trial was scored and a K > 1 job stopped at trial 1 (T102a's finding; the coordinator's diagnosis). The host grant is bound into every run, and `authority`'s compile made it a tunnel destination of the scoring run's broker-less `evals-verifier` placement, which raised `unenforceable_bound` (rule `broker`). LV-03's probe world grants the loopback literal, so every LV-03 trial was unscored.

- **`authority`** (`compile.ts`): `PlacementInput` takes an optional `network?: "none"`. Such a placement compiles no egress destination from any grant, so its profile's network is `none` and it raises no broker issue. A preset bound to it is refused `config_invalid` at `["placements", <id>, "presets"]`. The member is written into no artifact, so with no network grant every digest is as before. Left out, the grants decide as today.
- **`sdk`** (`eval-scorer.ts`): the scoring run's verifier placement takes `network: "none"`, which matches what the verifier records (`scoring.ts:251`) and ADR-290 decision 3. No other input of the scoring run changes, and no subject placement can take it.
- **`reference-agent`** (`test/legs/lv01.ts`): a paced step whose replicate registered no subject run, the job's own stop aside, ends the job `stopped` with `not_admitted` at `["trial", <n>]` ("replicate <n> registered no subject run"), through the leg job's `stopped` seam, never `completed`. The step's cost stays USD 0 (nothing was sent), so a paid job's reservation is never held on it.
- **The cases:** T102's and T102a's AC5 cases now assert `report.ok` and their trial `scored`; LV-03's job j2 at K = 2 registers two runs, each scored, each verifier with no network and each subject's exec placement in broker mode; T102a's AC4 case runs job j2's four runs whole and scored (absorbed, as the re-anchor says).

## Deviations

None from the contract. The points left to the worker: the preset refusal's code is `config_invalid` (the function's own landed code for a placement given twice); the held step's ending is `stopped` with `not_admitted` (ADR-425 decision 6: `held` would keep a reservation for a step whose cost is known); the `sdk` case is in `test/eval-path.test.ts`; the hold sits in `runLv01Job`'s step and its `stopped` seam.

## The landed assertions this change touches

- `lv03.test.ts`' AC5 case (T102's) and `lv03-probes.test.ts`' AC5 case (T102a's) each gain one key, `scored: [true, "scored"]`, as the contract's deliverable 4 and ruling 2 for T102a (point 3) ask. Nothing else they read changed.
- `sdk`'s `test/eval-support.ts` (`evalWorld`) gains one optional input, `brokerHop`, passed to the fixture backend; unset, every landed eval world is as before.
- No other landed case changed. `compile.test.ts:235–241` (the broker issue) is unchanged and passes.

## Acceptance criteria

| AC | layer | status | evidence |
|---|---|---|---|
| AC1 | fixture-verified | met | `authority/test/compile.test.ts:244` (20/20): no destination, route or literal and no broker issue under `net.fetch` while `exec-1` keeps its issue; with a broker, `["broker", "none"]`; a preset refused `config_invalid` at `["placements","exec-none","presets"]`; with no network grant, equal profile and egress digests. M1–M4 killed |
| AC2 | fixture-verified | met | `sdk/test/eval-path.test.ts:360` (7/7): `report.ok`, the trial `scored`, `evals.verifier.started` with `network: "none"`, the scoring run `ledger.run.completed`; the subject's exec placement probed `broker`, the verifier `none`. M5 killed |
| AC3 | fixture-verified | met | `reference-agent/test/legs/lv03.test.ts:362` (6/6): j2 at K = 2, `["completed", 2, 2, true]`, each trial scored with its verifier `none`; T102's and T102a's AC5 cases `scored: [true, "scored"]`. M5 killed in all three |
| AC4 | fixture-verified | met | `reference-agent/test/legs/lv01-fixture.test.ts:334` (11/11): the eval ends at trial 1 (`scoring_run_refused`, one run), and the job ends `stopped`, 2 steps, `not_admitted` at `["trial", 2]`, journalled `ended`/`stopped`; `lv01-fixture`'s landed cases and `lv01-scan` (4/4) unchanged. M6 killed |
| AC5 | fixture-verified | met | AC1's digest clause (M3, M4); every landed `authority`, `sdk`, `evals` and `reference-agent` case in the final gate |
| AC6 | engineered | met | ADR-425; `authority` 0.13.0 → 0.14.0 named; the OPEN FINDINGS CLOSED line at the close |
| Universal | engineered | met | the gate below, the records, the validator |

## Mutants

Each ran against its named case only (`-t`), its source changed through a helper that requires the old text exactly once, then restored and checked by SHA256, the package rebuilt from the restored source. None is committed.

- **M1** (`compile.ts`: the `exec` branch's `&& p.network !== "none"` removed): AC1 fails on its first assertion, `exec-none` compiling the grant's tunnel destination and a broker issue of its own.
- **M2** (the preset check's `.length > 0` → `.length < 0`): AC1 fails, `{ ok: true }` where `config_invalid` was expected.
- **M3** (`...(p.network ? { network: p.network } : {})` in the profile): AC1's digest clause fails on the profile digest.
- **M4** (the same in the egress policy): the digest clause fails on the egress digest.
- **M5** (`eval-scorer.ts`: the verifier's `network: "none"` removed): AC2 fails `[ 'scoring_run_refused', [] ]` against `[ 'ok', [ 'scored' ] ]`; AC3's K = 2 case `[ 'stopped', 2, 1, false ]` (the hold engaging on the real defect; the diagnosis read `completed` there); T102's and T102a's AC5 cases on `scored` (`[false, undefined]`).
- **M6** (`lv01.ts`: the seam answering `stopped` alone): AC4 fails, `[ 'completed', 2, undefined ]`.

M1 to M4 were rerun after prettier re-wrapped AC1's case, and M5 after the AC2 case's grant was renamed: each was killed again on the same assertion.

## Host safety

Offline: no model, provider, credentialed or non-loopback call in any process; every run on the fixture backend and T44's recorded exchanges, egress denied. No `.env` read, no real credential, no keychain or keystore, no real `/usr/bin/sandbox-exec` case of this ticket's own. Every test ran with a scratch `HOME` outside the worktree. STOP-PAID and the round's journal untouched. No host path in any committed file (grepped before each commit).

## Deferrals and findings

- **Opened:** none. **Flipped:** none.
- **D-T102-1** takes one dated note, no flip (the START's words).
- **The LEDGER's OPEN FINDINGS line of 2026-12-22T16:25:21Z** (an LV-03 run's scoring run refused at admission, owner FIX.17) takes its CLOSED line at the close.
- Not this fix's, unchanged: probe c's stall (the 2026-12-22T16:58:29Z line, REC.2), which LV-03's own request shape does not meet; the subject's oracle placement in broker mode under a host grant (REQ-EVAL-303's subject-phase allowance); the `effects` S3 line (REC.2).

## Versions

`authority` 0.13.0 → 0.14.0: `pnpm api` changes `PlacementInput`'s signature (a `signature-changed` major) and `compileAuthority`'s doc (a patch); `pnpm semver` "required major, recorded major … pass". `sdk`'s peer range on `authority` `^0.13.0` → `^0.14.0`; `sdk`'s report does not drift, so it stays 0.20.0; `reference-agent` stays 0.12.0. `pnpm-lock.yaml` unchanged.

## Verification

**The final gate** ran once on the final code tree, under the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` (worker ruling 6 for T100e), one command at a time, with a scratch `HOME`. The `pmset` readings were taken before each command. There was no host sleep in any window: no Sleep, Wake or DarkWake line is dated 2026-12-22. Swap held at 972 of 2,048 MB, and free disk stayed at 20 GiB or more.

| command (with the cap) | window (UTC) | power, load | result |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 19:20:57–19:21:36 | AC, 2.9 | 50/50 |
| `TURBO_FORCE=true pnpm test:matrix` | 19:21:45–19:38:09 | AC (battery by its end, no sleep), 5.2 | 51/51 on v24.22.2 (7m45s) and v26.13.0 (8m37s) |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 19:39:52–19:50:30 | battery, 7.5 | 59/66, red only on scope-104 (`corpus-not-supplied`, expected); plat-100, scope-107 and krn-224 pass; the six not-run as at T102a |
| `pnpm format:check` | 19:51:06–19:51:23 | battery, 10.3 | clean |
| `TURBO_FORCE=true pnpm lint` | 19:51:23–19:52:23 | battery, 15.2 | 51/51 |
| `pnpm api`, `pnpm semver`, `registry:check`, `schemas:check` | 19:52:31–19:52:50 | battery, 19.3 | no drift beyond `authority`'s own report; semver pass (required major, recorded major); registry and schemas no drift |

There was no `sandbox runtime abort (ADR-408)`, `intern.c` or SIGABRT line in any gate output, in the turbo logs, or in the copier's 81 LV-11 log copies. Nothing was rerun and no failure was retained.

**Watched (v24 / v26):**
- **Containment** (`sdk-composed-containment.test.mjs`): 27/27 in 39.8 / 45.0 s. The intermittent case took 816 / 1,017 ms, the fence across two takeovers 2.17 / 2.98 s, and T97b's death case 1,075 / 1,169 ms.
- **krn-221:** 55.1 / 68.9 s, with `effects` S0–S4 (its S3 included) passing in 7.8 / 12.5 s.
- **Suites:** `sdk` 603 in 300.8 / 316.9 s; `reference-agent` 481 in 179.8 / 184.6 s; `sandbox` 201 in 10.4 / 10.8 s; `evals` 48 in 1.5 / 1.9 s; `authority` 418 in 9.6 / 10.2 s.
- **This ticket's files:** `compile.test.ts` 20 in 134 / 165 ms; `eval-path.test.ts` 7 in 8.7 / 11.6 s; `lv01-fixture.test.ts` 11 in 25.8 / 23.4 s; `lv03.test.ts` 6 in 10.9 / 9.2 s; `lv03-probes.test.ts` 9 in 27.2 / 27.7 s. In development, T102a's AC4 job-2 case, now running all four runs, took 6.1 s.
- **Other `reference-agent` files:** `test/lv01-scan.test.ts` 43.7 / 46.5 s; `test/dry-run-scan.test.ts` 12.5 / 12.4 s. The slowest of the `legs/` files is `lv01-conditions` at 34.8 / 36.6 s. Every file is under ADR-197's 120 s.
- **Census and bounds:** the composition census 23.8 / 29.2 s, under 180 / 240 s; T97c.1's census 4.0 / 3.9 s; `composed-secret-use`'s first case 942 / 1,191 ms, against its 2 s bound; `append.test.ts:94` 4.0 / 4.4 s.
- **Other named cases:** `composed-tools` AC4's two cases 6.1 to 6.3 s, against 30 s; `standalone.test.mjs`' cap case 1,562 / 1,576 ms, with no build race; `composed-skills-direct` 0.9 to 1.1 s; the ledger kit passed.
- **Package tooling checks:** each passed, including `adoption-graph` in 20.1 / 27.3 s and `api-report` in 23.4 / 29.1 s.

**Development runs** (direct vitest, `--maxWorkers=2`): `compile.test.ts` 20/20; `eval-path.test.ts` 7/7; `lv03.test.ts` 6/6; `lv03-probes.test.ts` 9/9; `lv01-fixture.test.ts` 11/11; `test/lv01-scan.test.ts` 4/4; `tooling/test/api-report.test.mjs` 6/6; `package-rules`, `contracts-peers`, `adoption-graph` and `reference-agent-graph` 129/129; `pnpm lint:glossary` clean.

**CI:** `ci: none-declared (locally-green)` (the close reads it with `ci-boundary.sh`).

## Size

Measured, never multiplied (`git diff --numstat`, the `api` reports left out): **216 changed lines** (204 added, 12 removed): `compile.ts` 27, `compile.test.ts` 43, `eval-scorer.ts` 7, `eval-path.test.ts` 31, `eval-support.ts` 9, `lv01.ts` 13, `lv01-fixture.test.ts` 38, `lv03.test.ts` 41, `lv03-probes.test.ts` 3, the two `package.json` files 4. The checkpoint read 116 against its stop of about 400. The contract priced about 168 raw (571 at 3.4); the estimate after planning was about 191 raw (649 at 3.4, 554 at 2.9).

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` or `@ts-expect-error` added.

## Known limits

- A verifier phase with a network (REQ-EVAL-303's per-phase grant, REQ-EVAL-325) stays round 2's.
- On a backend whose record states `brokerHop: "none"`, a host network grant still refuses every run, the scoring run included, at the grant-level check (FIX.13's reading, unchanged).
