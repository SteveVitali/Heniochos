# Run ledger: FIX.1, case-insensitive path denials

- **Spec:** `docs/tickets/095n_FIX.1__case-insensitive-path-denials.md` (SHA256 `0863ecb9…50d1`)
- **Base:** `stevenvitali/heniochos-spec1-t94n-8` at `e430e2f8` (FIX.1's insert commit)
- **Branch:** `stevenvitali/heniochos-spec1-fix-1` (created 2026-12-08T19:04:35Z)
- **Config:** implement-spec full (all phases on); autonomous; no subagents (worker prompt: the reviews use the on-disk fallback)
- **Harness:** claude-code/claude-opus-5-5/xhigh
- **Skills:** ca89962
- **Started:** 2026-12-08T19:04:35Z (branch creation)
- **Closed:** 2026-12-08T21:26:41Z (the close's stamp)
- **PR:** stacked (opened by the coordinator at landing)

## Inputs re-hashed
- START `2026-12-08-FIX.1-worker-start.txt` (`b9175db4…dc38db`), the worker prompt (`a65c9a4f…3a209`), the chain notes (`91a6c8db…`), the contract (`0863ecb9…50d1`), the canonical spec (`116c9cc4…cafb36`), the package graph (`2213cb9f…474b`), rulings 1 to 6 for FIX.1, ruling 5 for T94n.8, the drafter's START and the insert's reviews: each equal to its pin.

## Deferrals read
- Read first, as the run's rule. In scope: D-T94n.8-1 (reading 8, the case variant's overwrite; a close note naming it met, no flip, its readings 1 to 7 being REC.2's) and D-T61-1 (a note; its LV-03 legs stay T102's and T121's). For the boundary: D-T89a-4 (T94o's and T100's).
- To open at the close: D-FIX.1-1 (kind D, REC.2), D-FIX.1-2 (kind H, T108), D-FIX.1-3, D-FIX.1-4 and D-FIX.1-5 (kind F, FIX.2).

## Requirements
- **D1** the handle's deny side (`sandbox`): a private fold (f3) in `src/credentials.ts`; the on-disk spelling beside `canonical` in `src/macos/backend.ts` (`realpathSync.native` over the existing prefix, the absent tail as given), exported from its module only; `decide`'s deny checks (the credential-files root scoping, the protected roots, `read.deny`, `write.deny`) on one deny key per path, the fold of its on-disk spelling, against rules folded once at handle creation; the allow side on `canonical`, exact; `list`'s protected-root skip folded; refusal codes, reasons and paths unchanged.
- **D2** the matcher folds: `matchesCredentialList` folds the path, the roots and the patterns; `COMPILED` from the folded patterns; `under` on folded strings; `compile` unchanged.
- **D3** the render's protected-root check, the manifest's exclusions (conflict check and scan) and the staged tree's `except` compare folded; `include` unchanged.
- **D4** the floor's `git` rule: the fold of the base name, of the subcommand against `GIT_PUSH` and `GIT_REWRITE`, and of a `-c` value for `alias.`; `denyViews` asks `indirectionOf` of the folded first token; the fold once in `literals.ts`, not a package export.
- **D5** the exec rules' deny side: a private deny prefix match at the direct reading and `anywhere` folded in place, the program word by the fold of its whole path or its base name, later words exact; `prefixMatches`, `commandsWithin`, `contains`, `indirectionOf` unchanged; the literals header.
- **D6** the absent file: `readFile`'s open failing `ENOENT` after the decision answers `not_found` through `contracts`' `refusal`; every other failure `entry_unreachable`.
- **D7** the cases: `sandbox/test/case-folding.test.ts`, `sandbox/test/macos/case-variants.test.ts`, `authority/test/exec-case.test.ts`; the two landed lines.
- **D8** AC7 and T94n.8's leg tightened in `tooling/test/sdk-composed-containment.test.mjs`.
- **D9** `DECIDE_VERSION` `heniochos/authority-decide@3`; `authority` 0.12.0 with its report; `sdk`'s peer range `^0.12.0`, `sdk` 0.16.1; `sandbox` 0.8.0; ADR-360 and the records.
- **Stamped (as parts):** REQ-SEC-104, REQ-SEC-100, REQ-SEC-211, REQ-SEC-214, REQ-SEC-500. **Bound, not stamped:** REQ-PLAT-314, REQ-SEC-438, REQ-SEC-517. **Read only:** REQ-KRN-703, REQ-SEC-203, REQ-KRN-427.

## Acceptance criteria
- AC1 the handle refuses each deny-side variant (fixture-verified); AC2 the allow side never widens, the on-disk spelling read (fixture-verified); AC3 the matcher and `sandbox`'s other checks (fixture-verified); AC4 the floor's `git` rule (fixture-verified); AC5 the exec rules' deny side (fixture-verified); AC6 the absent file (fixture-verified); AC7 the real case on `/usr/bin/sandbox-exec` (fixture-verified); AC8 the mutants (fixture-verified); AC9 three landed assertions and no key (fixture-verified); AC10 the gate (fixture-verified); AC11 ADR-360 (engineered); AC12 the records (engineered); the universal phase-gate AC.

## Plan
- **Order** (the contract's checkpoint): deliverables 1 to 6 in `src` with `DECIDE_VERSION`'s literal, then the checkpoint measure (stop past about 345); then AC1 to AC6's cases, AC7 and the leg, the mutants, the versions, ADR-360, the gate and the records.
- **Names:** the fold `fold` (`sandbox` `src/credentials.ts`, exported from the module, not the package; `authority` `src/literals.ts`, the same, read by `floor.ts`); the on-disk spelling `onDisk` (`backend.ts`); the deny side's prefix match `denyPrefix` and its program-word reading `programIs` (`literals.ts`).
- **Mutant forms:** confined source edits, each applied by exact text through a scratch runner, run against its named cases by `-t`, then restored (`cmp` equal); the packages rebuilt where a downstream reads `dist`.

## Test matrix
| AC | case (file) | fails without |
|---|---|---|
| AC1 | `case-variants.test.ts`: the `write.deny` variants, the protected root, the credential lists, `read.deny`, `list` | M1a (absent targets), M1a with M2 (all) |
| AC2 | `case-variants.test.ts`: the allow side; the on-disk spelling | M3; M2 |
| AC3 | `case-folding.test.ts`: the fold, the matcher, the render, the manifest, the staged tree | M1b, M1c, M1d |
| AC4 | `exec-case.test.ts`: the floor's vectors | M4 and its two sub-forms |
| AC5 | `exec-case.test.ts`: the deny side, the allow side, the decision | M5, M6 |
| AC6 | `case-variants.test.ts`: allowed and absent, denied and absent, other failures | M7a, M7b |
| AC7 | `sdk-composed-containment.test.mjs`: the composed run; T94n.8's leg | M7b; M1a with M2 |

## Progress
- 2026-12-08T19:04:35Z started: inputs re-hashed equal; anchors re-read at `e430e2f8` (each as the contract names it).
- **Planning estimate:** the contract's 1,464 at 2.8 times (about 1,229 at the landed 2.35), under the read budget of about 1,750, so the run proceeds.
- Deliverables 1 to 6 and `DECIDE_VERSION`'s literal written; `sandbox` and `authority` typecheck and build green; `authority`'s 399 landed cases pass with `operations.test.ts:272` at `@3`, and `sandbox`'s 150 with `surface.test.ts:63`'s `reused` holding `not_found` (the one failure before that line changed was the guard naming `not_found`). **Checkpoint** (2026-12-08T19:14:39Z, formatted): 229 changed lines in `src` (`git diff --numstat`: `backend.ts` 68+/23\u2212, `credentials.ts` 22+/10\u2212, `literals.ts` 30+/6\u2212, `floor.ts` 15+/8\u2212, `workspace.ts` 12+/5\u2212, `materialize.ts` 6+/5\u2212, `profile.ts` 8+/2\u2212, `point.ts` 7+/2\u2212), under the stop-past figure of about 345, so the run continues. By deliverable: 1 about 91 (the handle's keys, `onDisk`, the fold), 2 about 23, 3 38, 4 about 33, 5 about 26, 6 9, 9's literal 9.
- AC1 to AC7's cases written; `sandbox` 169 (150 landed, 19 new) and `authority` 404 (399 landed, 5 new) pass. The real harness on v24 (2026-12-08T19:22:44Z to 19:26:13Z, 202.7 s, load 68 to 40): the 13 landed cases pass, T94n.8's tightened leg among them (10,758 ms). AC7 first ended `tool_error_limit` (the budget guard `maxIdenticalToolErrors`, 3 by default and keyed by tool and error class, stopped the run after its third identical `write` refusal); `real()` gained an additive `definition` option and AC7's envelope sets `maxIdenticalToolErrors: 5` (the envelope override form landed `sdk` cases use for their budgets), and AC7 then passed (19,943 ms).
- **AC8, the mutants** (2026-12-08T19:31Z to 19:53Z): each applied by exact text through a scratch runner, the package rebuilt, run by `-t` against its named cases only, then restored (`cmp` equal to the saved copy) and rebuilt. Five assertion groups were made soft first (`expect.soft`, the same expectations) so a mutant reports every failing leg, not the first: AC3's store and home legs, AC6's denied-and-absent legs, AC5's allow-side legs and AC7's four refusals (each labelled `toolu_<n>`). The new files' non-ASCII literals were rewritten as `\u` escapes (the same strings).
  - **M1a** (the handle's fold an identity): AC1's write case fails on `agents.md`, `AGENT\u017F.md` and `na\u00EFve.txt` (each `written`), the workspace listing gaining both made files; every present target stays refused through its on-disk spelling.
  - **M1b** (the matcher's landed `toLowerCase` reading): AC3's store case fails on `.\u00DFh/id_x`, `.password-\uFB06ore/x`, `.con\uFB01g/gcloud/x`, `.kube/con\uFB01g` and the NFD home; AC1's `.\u00DFh` handle leg still passes (the on-disk spelling of the existing `.ssh`).
  - **M1c** (the manifest's and the staged tree's fold an identity): AC3's NFD exclusion case (the manifest loads) and staged-tree case (no refusal thrown) fail.
  - **M1d** (the render's fold an identity): AC3's render case fails (the profile renders).
  - **M2** (`realpathSync` for `realpathSync.native`): only AC2's on-disk spelling case fails; AC1, AC2's refusals and AC6 pass, as notes.md § 1.3 predicts on this APFS volume.
  - **M3** (`read.allow` and `write.allow` read through the deny keys): AC2's write case (`WS/new.txt` written) and read case (read, not asked) fail.
  - **M4** (the floor's fold an identity, `denyViews`' first token exact): AC4's ten variant vectors read `none`. **M4-sub** (the subcommand's and the `-c` value's fold dropped): `git FILTER-BRANCH -f HEAD`, `git Filter-Repo --force`, `git -c ALIAS.p=push p`. **M4-views** (`denyViews`' fold alone): `SH -c "git push"`, `/bin/BASH -c "git push -f"`.
  - **M5** (the landed `prefixMatches` at the direct reading and in `anywhere`): AC5's seven variant vectors read `permit` (`SH -c "curl x"` still denies through `denyViews`' fold), and so does the whole-path leg's `/USR/BIN/CURL x`; the decision's `CURL https://x` reads `permit`, not the forbid. **M5-base** (the whole path folded only): `/USR/BIN/CURL x`, `/usr/bin/curl x`, `/bin/BASH -c "/usr/bin/Curl x"`; the decision case passes.
  - **M6** (`prefixMatches` folded): AC5's allow-side case fails, `CURL x` reading `permit` under a permit of `curl` and `ask` under an ask, and `prefixMatches([["curl"]], ["CURL", "x"])` reading `true` (`contains` keeps `false`).
  - **`DECIDE_VERSION` at `@2`:** `operations.test.ts:272`'s changed assertion fails (its case, "a fenced compensable or irreversible repeat needs fresh principal review").
  - **M7a** (an open before the decision answering `not_found`): AC6's three denied-and-absent legs read `not_found`.
  - **M7b** (`ENOENT` never matched): AC6's allowed-and-absent case (`src/absent.txt` `entry_unreachable`); on real `sandbox-exec`, AC7's `.GIT/hooks/pre-commit` and `agents.md` calls (absent targets, their pre-image reads refused `entry_unreachable`) settle `abandoned` (`cancelled`), not the handle's `unauthorized`, and `src/new.txt`'s call settles `abandoned` too, so no new file is written and the shell and verification calls never come.
  - **M1a with M2:** AC1's five cases fail (every write variant `written`, the admission root read, the store and workspace credential read, `PRIVATE/notes.txt` read, the listing holding the admission root's entries); on real `sandbox-exec`, AC7's four protected calls settle `ok` (`wrote .GIT/config: pre-image …`) and `.git/config`'s digest changes.
- **Versions** (2026-12-08T19:56Z to 20:05:52Z): `pnpm api` then `pnpm semver`. The first sizing read `sandbox` `patch` (`doc-changed`, REQ-DX-167 `bump-too-small-doc-changed`) on an edit to `matchesCredentialList`'s doc comment, against the contract's "`sandbox` 0.8.0, 0 changes". The comment was restored to its landed text, the fold named in the module header and a line comment inside the function instead; the second run reads `major signature-changed` on `authority`'s `DECIDE_VERSION` alone ("required major, recorded major"), `semver: pass (1 change(s) against HEAD)`. `authority` 0.12.0 with `api/index.api.json` and `api/package.api.json` regenerated; `sdk` 0.16.1 with its peer range `^0.12.0`, its report unmoved; `sandbox` 0.8.0, its report unmoved; `pnpm-lock.yaml` unchanged.
- ADR-360 written after the rulings were re-hashed (each equal to its pin) and the Node lines' Unicode read (v24.22.2 and v26.13.0, ICU 78.3, Unicode 17.0); `adr-index.sh docs/adr` added its row.

## Gap table
The contract re-read in full (2026-12-08T20:00Z) and its requirements and ACs rebuilt fresh, then diffed against this ledger's lists (no drift) and against the code on disk.

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 the handle's deny side | — | — | met | `backend.ts`: `onDisk`, `denyKey`, `keyed`, `reachableKeys`, `protectedKeys`, `storeRoots`, `decide(path, mode, key)`, the walks; the allow side reads `path` (`matches(read?.allow, path)`, `matches(write?.allow, path)`) |
| D2 the matcher | — | — | met | `credentials.ts`: `fold`, `COMPILED` from `compile(fold(p))`, `under`, `matchesCredentialList`; `compile` unchanged |
| D3 the render, manifest, staged tree | — | — | met | `profile.ts` `inside`; `workspace.ts` `entryRefusal`, `excluded`, `own`, `ownExcluded`; `materialize.ts` `outside`, `include` unchanged |
| D4 the floor and the deny views | — | — | met | `floor.ts` `gitRule`, `gitSubcommand`; `literals.ts` `fold`, `denyViews`; `indirectionOf` unchanged |
| D5 the exec rules' deny side | — | — | met | `literals.ts` `programIs`, `denyPrefix`, `anywhere`, the direct reading; `prefixMatches` (`scopes.ts`) unchanged; the header |
| D6 the absent file | — | — | met | `backend.ts` `readFile`'s catch: `ENOENT` `refusal("not_found", …)` after `decide(at, "read")`; `writeFile` unchanged |
| D7 the cases | — | — | met | the three new files; `surface.test.ts:63`; `operations.test.ts:272` |
| D8 the real case and the leg | — | — | met | `sdk-composed-containment.test.mjs` n=95 and n=92 |
| D9 versions and records | — | — | met | `DECIDE_VERSION` `@3`; `authority` 0.12.0 with its report; `sdk`'s range; ADR-360; the close records |
| AC1 | fixture-verified | fixture-verified | met | `case-variants.test.ts` AC1's five cases; M1a, M1a with M2 |
| AC2 | fixture-verified | fixture-verified | met | AC2's three cases; M3, M2 |
| AC3 | fixture-verified | fixture-verified | met | `case-folding.test.ts` eight cases; M1b, M1c, M1d; `credentials.test.ts` unchanged |
| AC4 | fixture-verified | fixture-verified | met | `exec-case.test.ts` AC4's two cases; M4 and its sub-forms |
| AC5 | fixture-verified | fixture-verified | met | AC5's three cases; M5, its base-name form, M6; `parser.test.ts`, `scopes.test.ts`, `decide.test.ts`, `floor.test.ts` unchanged |
| AC6 | fixture-verified | fixture-verified | met | AC6's three cases; M7a, M7b; `surface.test.ts` |
| AC7 | fixture-verified | fixture-verified | met | n=95 and n=92 on real `sandbox-exec`; M7b, M1a with M2; the gate on both lines |
| AC8 | fixture-verified | fixture-verified | met | § Progress, the mutants |
| AC9 | fixture-verified | fixture-verified | met | three landed assertions only (`git diff` of landed test files); no key in any new file |
| AC10 | fixture-verified | fixture-verified | met | § Evidence log, the final gate |
| AC11 | engineered | engineered | met | ADR-360's twelve decisions, the cites and the consumers |
| AC12 | engineered | engineered | met | DEFERRALS at the close |
| Out of scope: the decision's path fold, operator input no run reaches, `sdk` source, a Linux backend, git's flags and later words, git's other config vectors, every allow-side exec reading, a parser or monitor version, `writeFile`'s failures and other readers, the pre-image code, the parent-link race, other volumes | — | — | met (not done) | `git diff --stat`: `sandbox`'s and `authority`'s named files, `sdk/package.json`'s range, the one `tooling/test/` file and the docs |
| Cross-cutting: library of parts, no new edge, one export moves | engineered | engineered | met | `authority` imports no `sandbox`; `fold` and `onDisk` in no package index; `pnpm semver`: `DECIDE_VERSION` only |
| Cross-cutting: enforced safety by default, each check with its case and mutant | fixture-verified | fixture-verified | met | the mutant table |
| Cross-cutting: secrets, reserved strings | engineered | fixture-verified | met | fixture values only; the codes as registered (`not_found` through `refusal()`, no new code) |
| Operating clauses | engineered | engineered | met | the header, the stamps, the PR body, `check-build-memory.sh` at the close |

### Self-review (on-disk fallback; no subagents)
- Every changed file's diff re-read from disk (`git diff` per file) and each new file read in full. Found and fixed: `matchesCredentialList`'s doc comment moved `sandbox`'s report (restored, above); the new files' non-ASCII literals (rewritten as `\u` escapes, the same strings); M1b's, M6's and M7a's first runs stopped at the first failing leg (those groups made soft). No design concern carried.
- Checked and kept: `storeRoots`' `v as string` mirrors the landed `roots` construction beside it; `decide`'s key defaults to `denyKey(path)`, and the walks pass a key joined from the directory's on-disk spelling (no symlinked directory is entered, since `isDirectory()` is false for a link); the matcher re-folds an already folded key (idempotent, AC3's case); `GIT_REWRITE.flagged[sub]` reads as landed.

## Evidence log

### Development runs
- `sandbox`: 169 of 169 (150 landed, 19 new); `authority`: 404 of 404 (399 landed, 5 new); each new file again on the pristine tree after the mutants (19 and 13 of 13 with `operations.test.ts`).
- The real harness on v24.22.2 (§ Progress): 13 of 13 landed cases, AC7 then alone; no signal death.
- The mutants (§ Progress), each restored `cmp` equal; every `src` file's SHA256 equal to its pre-mutant copy after the last.
- **The ADR during the gate:** at 2026-12-08T20:11:18Z, while the gate's typecheck ran, ADR-360's variant characters (`\u00DF`, `\uFB01` and the like, written as characters by the editor) were rewritten as `\u` escapes, the contract's spelling, and the ADR re-staged; the PR body and this ledger likewise. No test or check reads the ADR's body.

### The final gate, run 1 (on the staged change)
Each command's full output saved in scratch before the next started, with `date -u`, the load, the free space and the swap before and after each. Other sessions loaded the host throughout.
- `TURBO_FORCE=true pnpm typecheck` (20:07:19Z to 20:14:35Z; load 47.9 to 52.2; 35 to 40 GiB free; swap 5,447 MB used of 7,168, then 5,376 of 6,144): 48 of 48, exit 0.
- `TURBO_FORCE=true pnpm test:matrix` (20:14:35Z to 20:39:52Z; load 52.2, peak 72.4, end 53.0; 39 to 40 GiB free; swap 5,376 MB of 6,144, then 6,559 of 7,168): exit 1, **load-attributed: one test timeout, the same case on both lines.** `ledger`'s `test/append.test.ts:94`, "the registry at append (AC2) > accepts a conforming draft of each stated kind under its owner, and its envelope validates against the committed schema", `Error: Test timed out in 120000ms` at 130,968 ms on v24.22.2 and 148,549 ms on v26.13.0; `ledger` 216 of 217 on each line. `ledger` depends only on `contracts` and `testkit`, which this change does not touch, and the case reads neither `sandbox` nor `authority`. turbo stopped each line at that task, cutting off the tasks still running (v24: `effects` and `test:tooling`; v26: `context` and `test:tooling`), none with a failing case. Before the abort: v24 41 of 46 tasks (14 m 28.8 s); v26 25 of 44 (10 m 44.6 s), `sandbox` 169 of 169 and `contracts` 513 among them. The two `ledger` task logs are saved in scratch. Per the START's timeout rule the matrix reruns once after the gate's other commands.
- `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` (20:39:52Z to 21:04:56Z; load 53.0 to 9.3; 39 to 34 GiB free; swap 6,559 to 6,638 MB used of 7,168): exit 1, 59/66 pass, 6 not-run (`dx-150`, `plat-207`, `plat-211`, `plat-212`, `plat-220`, krn-221 `kit-not-run`, as at T94n.8's gate); the one red is `scope-104.overlap-scan` `corpus-not-supplied` (expected, ADR-033); `scope-107`, `plat-410` and `krn-224` (the composition census) pass. Its `plat-100.node-lines` ran the matrix on both lines as the load fell, and both passed (`v24.22.2` pass, `v26.13.0` pass), the timed-out `ledger` case among them; its kit record lists `authority`'s S0 to S4 passed.
- `pnpm format:check` (21:04:56Z to 21:05:08Z): exit 0. `TURBO_FORCE=true pnpm lint` (21:05:08Z to 21:05:50Z): 49 of 49.
- `pnpm api` (21:05:50Z to 21:06:00Z): 82 files written, then `git diff --exit-code` clean against the staged tree. `pnpm semver` (21:06:00Z to 21:06:01Z): `major signature-changed packages/authority/api/index.api.json`, "@heniochos/authority: required major, recorded major", `semver: pass (1 change(s) against HEAD)`. `pnpm registry:check` and `pnpm schemas:check` (21:06:01Z to 21:06:07Z): no drift; no drift.
- **Sweeps** on the staged change (20:07Z to 20:43Z): `tooling/sweeps/confidentiality.mjs --staged` clean (50 terms, floor 50); `tooling/sweeps/secrets.mjs --staged` clean; `docs/planning/tools/confidentiality-sweep.sh --staged` clean (50 terms; contents, paths, commit messages, refs).

### The final gate, the matrix's rerun (load-attributed, once)
- `TURBO_FORCE=true pnpm test:matrix` (21:06:29Z to 21:23:21Z; load 9.6, peak 98.9, end 31.8; 34 to 31 GiB free; swap 6,638 MB used of 7,168, then 8,314 of 9,216): exit 0. v24.22.2 (floor) 49 of 49 (10 m 14.9 s) and v26.13.0 (reference) 49 of 49 (6 m 37.0 s). On each line: tooling 697 of 697 (696 landed and AC7), `sdk` 474, `contracts` 513, `kernel` 416, `authority` 404 (5 new), `ledger` 217, `effects` 179, `sandbox` 169 (19 new), `context` 130. The run-1 timeout's case passed on both lines (`test/append.test.ts` 22.9 s on v24).
  - **This ticket's real cases** (v24, then v26): AC7 (n=95) 8,448 and 1,908 ms; T94n.8's tightened leg (n=92) 4,336 and 1,450 ms. The whole file 14 of 14, 74.2 and 29.8 s; no signal death. The other cases: the T94n.3 cells 3,056 / 1,626, 2,369 / 1,752, 2,288 / 1,420, 2,728 / 1,701 and 2,965 / 1,418 ms; the fingerprint refusal 2,178 / 1,236; the two takeovers 7,534 / 3,879; the crash-loop park 13,715 / 5,964; T94n.8's refused edits 8,416 / 2,792, bad patch 5,043 / 1,520, unprotected oracle 3,676 / 1,082, skill mount 7,428 / 2,068.
  - **Watched** (v24, then v26): `composed-secret-use.test.ts`' first case 3,372 and 1,480 ms (it passes: its decider answer inside the 2 s bound); the egress suite 86 of 86, no case past the reporter's slow mark; `composed-lease.test.ts`' "charges the account once" 6,121 and 3,661 ms; `composed-tools.test.ts` AC4's two host-timer cases 6,757 and 6,682 ms, then 9,634 and 7,949 ms (ADR-341's 30 s); `standalone.test.mjs`' injected-cap timeout case 1,596 and 1,639 ms; `composed-skills-direct.test.ts` 7,447 and 2,597 ms (its two cases); `ledger`'s `kit.test.ts` 19.2 and 18.4 s (81.9 and 80.9 s in run 1, passing); krn-221 150.0 and 132.3 s (ADR-267's 600 s); the context kit's shards 25.4, 8.8 and 5.9 s, then 8.8, 8.2 and 6.9 s; the `effects` kit 22.3 and 26.8 s; `sandbox`'s kit 349 and 220 ms; `authority`'s 623 and 649 ms.
  - **The census** (ADR-327, unchanged, no entry added): `composition-census.test.mjs` 143.9 and 93.3 s; its four real-tree cases 32.2, 33.8, 35.7 and 38.1 s, then 28.5, 30.1, 15.8 and 15.9 s, each under the 180 s child bound and the cases' 240 s bound; `sdk`'s `census.test.ts` 31.8 and 18.8 s.

## Evidence report
- **Change commit:** `eaf8b34762437c63cfa08961f327d5bb7084c392` (`fix(sandbox,authority): FIX.1, case-insensitive path denials`); the close commit follows it with this ledger, the PR body, DEFERRALS, BUILD_INDEX and LEDGER.
- **Acceptance:** AC1 to AC10 met at fixture-verified, AC11 and AC12 at engineered (§ Gap table). The new tests: `sandbox` 19 (`case-folding.test.ts` 8, `case-variants.test.ts` 11), `authority` 5 (`exec-case.test.ts`), and AC7 on `/usr/bin/sandbox-exec` (n=95), each passing on both Node lines at the gate; T94n.8's leg (n=92) tightened to the contract's after-form; three landed assertions changed (`operations.test.ts:272` `@3`, `surface.test.ts:63` `not_found`, the n=92 leg). 16 mutants, each failing its named case and restored `cmp` equal (§ Progress).
- **Size:** 985 changed lines in the change commit (src 223, tests 758, `package.json` 4), about 0.56 times the read budget of about 1,750; the checkpoint figure 229 in `src`, under about 345.
- **The final gate** (§ Evidence log): every command green on the tree committed as `eaf8b347`, the matrix after its one load-attributed rerun (run 1: `ledger`'s `append.test.ts:94` timed out at 120 s on both lines at load 52 to 72, a package this change does not reach; run 2: 49 of 49 on each line). No signal death in any real case; no watched case failed; the census under ADR-327's bounds on both lines.
- **Sweeps** before the change commit, on the staged tree: `tooling/sweeps/confidentiality.mjs --staged` clean (50 terms, floor 50) and `tooling/sweeps/secrets.mjs --staged` clean, twice (before the gate and after it); `docs/planning/tools/confidentiality-sweep.sh --staged` clean (contents, paths, commit messages, refs). Again before the close commit, on its staged tree.
- **The records:** DEFERRALS (D-T94n.8-1 noted, reading 8 met; D-T61-1 noted; D-FIX.1-1 to D-FIX.1-5 opened, kinds D, H, F, F and F, as the coordinator's pinned lines give them), the BUILD_INDEX row (`95n.0b`), and LEDGER CURRENT STATE (`nextTicket` T95, `lastCompleted` FIX.1, `chainTip` this branch, `updatedAt` 2026-12-08T21:26:41Z) with its PHASE LOG line (1,925 bytes).
- **CI:** `ci-boundary.sh --no-wait` (2026-12-08T21:26:47Z): `ci: none-declared (locally-green)` (its record in the gitignored `docs/build/logs/`).
- **Versions:** `authority` 0.12.0 (major, `DECIDE_VERSION` `@3`, recorded), `sdk` 0.16.1 with its peer range `^0.12.0`, `sandbox` 0.8.0 (0 changes in its report); `pnpm-lock.yaml` unchanged.
- **Host:** no network beyond each test's loopback, no write outside the worktree, the scratch directory and the tests' own temporary roots, no Docker, no sudo, no keychain; real `sandbox-exec` only in the real harness's cases (AC7, the n=92 leg and the landed real cases). No disk wait (free space 31 GiB or more) and no disk interruption; swap at the gate 5,376 to 8,314 MB used (of 6,144 to 9,216) under other sessions' load; no interruption beyond the session's context compactions, each resumed in place from this ledger.
