# FIX.1 drafter's notes (draft at T94n.8's insert, read commit 2a8e05c2; revised at T94n.8's close, read commit 104ff4a4, under rulings 3 and 5)

Drafted under the coordinator's START for FIX.1 (`_coordinator/2026-12-08-FIX.1-drafter-start.txt`, SHA256 b6edfbd7…4abd, verified), in a fresh Claude Code context (claude-opus-5-5, xhigh). Every code anchor below is at 2a8e05c2, whose code is b3f657e3's.

**Interruption.** My requests failed with HTTP 429 from about 13:35Z on 2026-12-08; the coordinator resumed me at about 15:33Z with nothing else changed. At the resume the output directory was empty and the scratch directory held only my own copies (`manifest.md`, `ledger.md`, `deferrals.md`, `spec.md`, `scopes-tail.txt`, `backend.ts`) and `probe/`. I re-hashed the START (b6edfbd7…4abd) and the three coordinator files (review 2 of T94n.8, ruling 5, the frozen chain notes) and continued from the real-backend harness (ADR-345 decision 1's file).

**Revision at T94n.8's close** (ruling 3 for FIX.1, SHA256 77c71493…e023, verified, with ruling 2 for FIX.1, ec021770…27f4, and review 1, add8fcea…998c, both read in full and re-hashed). My working files were review 1's applied snapshot (`r1-applied/`: contract 59e5f8ca…576f, ledger lines 81a908a8…e7af, these notes b0cff596…bd), which the coordinator copied over my drafts. I recreated my scratch directory, read at 104ff4a4 only, and revised those copies.
- **The re-anchor.** I compared 53 cited files at 2a8e05c2 and at 104ff4a4 by content hash. Only three differ: `sdk/src/defaults/run-parts.ts`, `sdk/test/live-safety.test.ts` (its `TESTS` list) and `tooling/test/sdk-composed-containment.test.mjs`. T94n.8 landed in `sdk` and the harness alone, so every `sandbox`, `authority`, `tools`, `verify`, `keystore` and `tools-mcp` line below is as at 2a8e05c2 (b3f657e3's code). The two changed files are re-anchored in the contract (`writeScope` :240–249; `workspaceCopy` :277–285; `real()` :203–260; the protected-set case :374–426, its `setup` :399–407; T94n.8's leg :848–877).
- **Ruling 2, point 3 (the `src/` import).** AC2's spelling case imports the function from `../../src/macos/backend.js`; the function is exported from that module and from neither entry point. M2 fails AC2's spelling case only. AC1's line in the invariants drops M2, and the invariants gain AC2 with M2. Replacement 8 (the removed config stop) stands.
- **Ruling 2, point 4 (the exec rules' program word).** A new deliverable 5, AC5, M5 and M6, ADR-360 decision 6 (decisions 6 to 9 become 7 to 10), REQ-SEC-214's part (indexed at T29), D-FIX.1-1's readings 7 and 8, and census rows 40 to 47 below. The ACs from AC5 on and the deliverables from 5 on each move up one.
- **Review 1's finding 2, refined.** Its replacements 15 to 19 folded `indirectionOf`. `indirectionOf` is a package export (`authority/src/index.ts:118`) with landed results (`parser.test.ts:356–390`), so by ruling 2's point 4 the deny side takes its own reading: `denyViews` folds the first token before asking it. The effect on the deny views is the same, and AC4 asserts the export unchanged.
- **T94n.8's leg and reading 8.** Both are as landed: D-T94n.8-1 is OPEN with reading 8 recorded, and the leg is at `tooling/test/sdk-composed-containment.test.mjs:848–877`. The contract gives its exact before and after (§ 6 here).

**Revision under ruling 5 for FIX.1** (SHA256 702ae1b9…097b, verified, with review 2, 4e5a7ef1…74d0, verified and read in full, and ruling 4, 5973a3a2…ec6e, read). My working files were the coordinator's `r2-applied/` snapshot (contract f506ad71…e30c, ledger lines 61980a53…ecfc, these notes d2bf8dfc…f35b), with 18 of review 2's 23 replacements applied. I recreated my scratch directory, read at 104ff4a4 only, and revised those copies.
- **Point 3, `DECIDE_VERSION` to `@3`.** Deliverable 5's version bullet, design point 6, deliverable 9, AC8 to AC11, the Versions note, D-FIX.1-1's reading 8 and every "no version moves" line now say it moves, with `authority` 0.12.0, `sdk`'s peer range `^0.12.0`, `sdk` 0.16.1 unmoved and the lockfile unmoved. The census is § 2b.
- **Point 4, the absent file.** A new deliverable 6 and AC6 (deliverables 6 to 8 become 7 to 9, and AC6 to AC11 become AC7 to AC12), M7a and M7b, ADR-360 decisions 10 and 11 (the old decision 10 becomes 12), REQ-SEC-500's part, and § 2a's census. AC7 and T94n.8's leg go back to one form on either volume.
- **Point 5, FIX.2,** and **point 6, reading 9:** D-FIX.1-3's text, § 7's ADR shift (FIX.2 ADR-362; T94n.9 to T94o.1 at ADR-363 to ADR-366), reading 9 in D-FIX.1-1, and the out-of-scope lines.
- **Point 7, the size:** about 523, 1,098 and 1,464; the checkpoint about 103 (288 at 2.8 times), stopping past about 345. No split (§ 4).
- **What I found beyond the ruling:** the surface guard on refusal codes (choice 13), and the pre-image mismatch's code (§ 6, point 4).

## 1. Probes (all on files I created under my scratch directory, then deleted)

Host: macOS (Darwin 23.4.0), the scratch volume case-insensitive and normalization-insensitive (APFS default); Node v26.13.0 (Unicode 17.0, ICU 78.3).

### 1.1 `realpathSync` and `realpathSync.native`

| Given | `fs.realpathSync` (JS) | `fs.realpathSync.native` |
|---|---|---|
| `r/.GIT/config` (on disk `r/.git/config`) | `r/.GIT/config` (keeps the given case) | `r/.git/config` (the on-disk spelling) |
| `ci/TESTS/TEST_X.py` (on disk `ci/tests/test_x.py`) | unchanged | `ci/tests/test_x.py` |
| an NFD spelling of an NFC name on disk | the NFD bytes as given | the on-disk NFC bytes (and the reverse) |
| a path whose leaf does not exist | throws | throws |
| the scratch directory itself | equal to `.native` | equal to JS |

### 1.2 Seatbelt (`/usr/bin/sandbox-exec -p` with `(allow default)` and `deny file-write*` rules naming scratch paths only, commands `/bin/sh -c` touching scratch paths only)

Refused (the write, `mkdir`, rename, unlink or link failed, and nothing changed):
- every case variant of an existing denied path: `.GIT/config` and `.git/CONFIG` against a `literal` `.git/config`; `.GIT/HOOKS/pre-commit` against a `subpath` `.git/hooks`; `hoo\u212As` (KELVIN SIGN) against `hooks`;
- variants of absent targets: `agents.md` and `AGENT\u017F.md` (LONG S) against an absent `literal` `AGENTS.md`; `.Claude/settings.json` against an absent `subpath` `.claude`; `.GIT/config` where no `.git` existed;
- Unicode normalization: the NFD spelling of an existing NFC `literal`, and of an absent one;
- expressions: the profile's case-insensitive `regex` form, and a plain (not case-insensitive) `regex` for `.git/config` against `.GIT/config` and `.Git/CONFIG`; a `regex` spelled with KELVIN SIGN against `hooks`;
- rules spelled in another case than the disk: a rule `TESTS/X.PY` against the on-disk `tests/x.py`; an absent `subpath` `TESTS/SUB`; a rule `.git/config` against an on-disk `.Git/config`;
- the other operations: a rename onto `.GIT/config`, a rename away from it, an unlink of `.GIT/CONFIG`, and a hard link onto `.GIT/CONFIG`;
- full case folding (probe run after the resume): `.git/con\uFB01g` (LATIN SMALL LIGATURE FI) against an existing `literal` `.git/config`, and against an absent one; `.\u00DFh/new` (SHARP S) against an existing `subpath` `.ssh`, and `mkdir .\u00DFh` against an absent one; `.pa\u00DFword-store` and `.password-\uFB06ore` (LIGATURE ST) and `.PASSWORD-STORE` against an absent case-insensitive `regex` for `.password-store`.

Allowed (the positive controls): a new `other.txt`; `.git/other`; `AGENTS2.md`; `mkdir r2/.GIT` and `r2/.GIT/description`; `.claudeX`; a file beside the NFC directory; `.git/hooks2`; `tests/y.py`; `r5/.git/other`; `mkdir a/.git` beside an absent `literal` `a/.git/config`; a new `a/other`; `mkdir a/.sssh`.

**Reading.** Inside the box, on this volume, `literal`, `subpath` and `regex` rules refuse case, full-case-folding and normalization variants of a denied path, existing or absent, and the other spellings stay allowed. Item 4 of the START puts nothing in scope with an OS leg. Read denials were not probed: the START's probes allow `deny file-write*` rules only (point for the coordinator). Review 1's probe p4 then refused every read variant it tried, and ruling 2's point 6 takes AC6 (the real case) with no read leg.

### 1.3 The fold against APFS (files created under scratch, one name per code point, each compared with its folded partner by `fs` writes and reads)

The set: the 19,154 code points that are cased, decomposable, compatibility-decomposable, or changed by a candidate fold.

| Fold | Pairs APFS treats as one that the fold keeps apart (fail-open) | Pairs the fold joins that APFS keeps apart (fail-closed) |
|---|---|---|
| f1 = NFD, then `toLowerCase` | 48 (U+017F LONG S against `s`; the Greek symbol forms; Cyrillic U+1C80 to U+1C88; U+FB05 and U+FB06 against `st`; others) | — |
| f2 = NFD, then `toUpperCase`, then `toLowerCase` | 2 (U+00DF and U+1E9E against `ss`) | 1 |
| **f3 = NFD, `toLowerCase`, `toUpperCase`, `toLowerCase`, NFD** | **0** | **1: U+0131 (dotless i) folds to `i`; APFS keeps it apart** |

- 163 code points cannot be named on APFS at all (`EILSEQ` on create; the highest is U+1CCF9; U+1C89 and U+1C8A, Unicode 16, among them). A name APFS refuses is no gap.
- APFS uses full case folding: `\u00DF` = `ss`, `\uFB01` = `fi`, `\u017F` = `s`, KELVIN SIGN = `k`, OHM SIGN = `\u03A9`, MICRO SIGN = `\u03BC`, `\u03C2` = `\u03C3`; and `\u0130` ≠ `i`, full-width ≠ ASCII.
- **Ignorable code points:** over all 1,112,062 scalar values, APFS ignores none in a name (no name equals itself with the code point removed).

## 2. The census (every check outside the OS box that compares a requested path against a deny, an `except`, a protected path, a forbidden or protected root, or a custody root; and, from row 40, added at the revision, every reading of an exec program word against a deny)

Read at 2a8e05c2 (b3f657e3's code); every row's file is unchanged at 104ff4a4. "Open" means the check misses a path the volume treats as the same, so it fails to deny; "closed" means a miss refuses something the volume would allow; "neither" means no protection rests on it. Every variant column is for the host's case-insensitive, normalization-insensitive APFS volume.

| # | Check (file:line) | Side | Case variant | NFD or full-fold variant | Reached by | FIX.1 |
|---|---|---|---|---|---|---|
| 1 | `sandbox/src/macos/backend.ts:176–183` `canonical` (JS `realpathSync`, keeps the given spelling) | feeds both | the source of rows 2 to 8 | the same | every handle path | unchanged; deny side reads the on-disk spelling, folded (deliverable 1) |
| 2 | `backend.ts:344` `write.deny` through `matches` (:212–213) | deny | **open** (`.GIT/config`, `.GIT/hooks/x`, `agents.md`, `.Claude/…`, `TESTS/…` for an oracle entry) | **open** (`.git/con\uFB01g`, `AGENT\u017F.md`, NFD of an NFC entry) | the model's `write` and `edit` (ADR-239), host-side | fixed (D1) |
| 3 | `backend.ts:319` `read.deny` (protected roots, `fs.read` forbids, excepts, bound read forbids; ADR-187) | deny | **open** under a read allow | **open** | the model's `read`, host-side | fixed (D1) |
| 4 | `backend.ts:311` protected roots (admission, state) | deny | **open** when an allow covers the variant (a system path or a broad read grant) | **open** | a host-side read or write under such an allow | fixed (D1) |
| 5 | `backend.ts:295–303` credential-files list, scoped by exact `within` of the reachable root | deny | **open** for a variant of the root itself under another allow | the list's names are ASCII with no full-fold or NFD form; open only through the root | as row 4 | fixed (D1) |
| 6 | `backend.ts:294` credential-stores list, through `matchesCredentialList` | deny | closed already (`iu`) | **open**: `\u00DF`/`\u1E9E` for `ss` (`.ssh`, `.password-store`), `\uFB01` for `fi` (`.config/…`, `.kube/config`, `.docker/config.json`), `\uFB05`/`\uFB06` for `st`, and the home's own spelling (`under`'s `toLowerCase`, `credentials.ts:81–83`; an NFD home) | a workspace or read allow covering the home (ADR-178: "the stores sit outside the workspace") | fixed (D1 spelling, D2 matcher) |
| 7 | `backend.ts:322–326`, :337, :347–349: `read.allow`, `write.allow`, run temp, system paths | allow | closed (a variant of an allowed prefix is refused) | closed | — | unchanged, by the START's rule (AC2, M3) |
| 8 | `backend.ts:725` `list`'s walk skipping a protected root | deny | **open** under a variant of the root's parent within an allow | **open** | `list` under such an allow | fixed (D1) |
| 9 | `backend.ts:356–376` `snapshot`, :471–483 cwd, :634–668 `readFile`, :669–707 `writeFile`, :730–731 `list`'s digests | through `decide` | as rows 2 to 6 | as rows 2 to 6 | every host-side handle operation | follow `decide`; `snapshot` on a case-sensitive volume is a REC.2 reading |
| 10 | `sandbox/src/macos/profile.ts:196` protected root inside a reachable root (render-time) | deny | **open** on a root configured in another spelling | **open** | operator config only; the box (Seatbelt, § 1.2) and the handle (row 4, after D1) still refuse access | fixed (D3), config-time |
| 11 | `profile.ts:219–225` the rendered denies (`literal`, `subpath`, `regex`) | deny, in the box | holds (§ 1.2) | holds (§ 1.2) | every command | unchanged |
| 12 | `sandbox/src/credentials.ts:68–75` `compile` (`iu`), :81–83 `under`, :102–128 `matchesCredentialList` | deny | closed (`iu`, `toLowerCase`) | **open** (row 6) | rows 6, 13, 15 | fixed (D2) |
| 13 | `sandbox/src/sandbox.ts:415–421` the core's `forbidden` (files list) | deny | closed | the files list has no such form | `readFile`, `writeFile`, `list` of the core | follows D2 |
| 14 | `sandbox/src/workspace.ts:203` manifest names and excludes a path (`exclusion_conflict`); :387, :429 the scan's own exclusions (`compile`, `iu`) | deny | closed (`iu`) | **open** (an NFD path or a full-fold spelling against the glob) | definition and repository layers | fixed (D3) |
| 15 | `workspace.ts:388–390` the scan's credential lists | deny | closed | as row 12 | the scan | follows D2 |
| 16 | `workspace.ts:386` `covered` (operator `workspace.include`) | allow | closed | closed | — | unchanged |
| 17 | `sandbox/src/materialize.ts:200–220` the staged tree held to the decided scope: `except` (the floor's protected paths, `sdk/src/defaults/run-parts.ts:238–243`) through `compile` (`iu`) | deny | closed (`iu`) | **open** (`.git/con\uFB01g`, `.zpro\uFB01le`, `.pro\uFB01le`) | a workspace manifest; an eval case's files (`eval-path.ts:143–152`) | fixed (D3) |
| 18 | `materialize.ts:202–207` the staged tree's `include` | allow | n/a: staged paths are built under `request.root` as given | n/a | — | unchanged |
| 19 | `materialize.ts:104–105` a local entry's source overlapping the root (`path_escape`) | deny | open on definition input | open | the definition's author only; guards no protected path (row 17 does) | neither; unchanged |
| 20 | `materialize.ts:109–110` `denied`: each dry-run forbid present in the admitted profile | presence | closed (a miss refuses) | closed | — | unchanged |
| 21 | `sandbox/src/layers.ts:183–186` settings grants kept against denies; `narrowProfile` :204–221 | config | a variant keeps a grant, and the denied path still joins `write.deny` | as case | operator, user and repository layers | neither; enforced by rows 2 and 11 |
| 22 | `authority/src/floor.ts:242–243` `related`, :249–283 `overlaps`, :386–398 `matchFloor`'s `fs.write` over `PROTECTED_PATHS` (:44–67) | deny, at the decision | open at the decision (it permits) | open at the decision | the model's `write` and `edit` | unchanged by choice (design point 3); closed at the handle (row 2) |
| 23 | `authority/src/scopes.ts:207–214` `startsWith`/`inPattern`, :236–237 `inSet` (`except`), :244–266 `pathSetWithin`, :780–801 `contains` | both, at the decision | a forbid's or except's variant is permitted (open at the decision); a grant's variant is not (closed) | the same | the model's calls | unchanged (ADR-129's `CONTAINMENT_VERSION`); closed at the handle |
| 24 | `authority/src/floor.ts:306–330` `gitRule`, the program's base name `git` (:309–310) and its subcommand (:318–324); `gitSubcommand`'s `-c` `alias.` tests (:292–297) | deny, at the decision, its only check | **open**: `/usr/bin/GIT push`, `GIT rebase`, `sh -c "Git reset --hard"`; `git FILTER-BRANCH`, a dashed program the volume resolves; `git -c ALIAS.p=push p`, config names on any volume (review 2 of FIX.1, finding 1) | the word `git` has no other APFS spelling (`\u0131` is apart on APFS) | an exec grant or approval that covers the spelling | fixed (D4) |
| 25 | `authority/src/custody.ts:38–45` `covers` in `custodyDenials` | coverage | closed (a miss reports a lacking denial) | closed | — | unchanged |
| 26 | `authority/src/presets.ts:474–477` `under` in `residualsOf` | reporting | neither | neither | — | unchanged |
| 27 | `authority/src/admit.ts:356–357` read-only roots apart from workspace roots | config | open on operator config; the read-only root still joins `write.deny` (`compile.ts:190–198`) | as case | operator config | neither; enforced by rows 2 and 11 |
| 28 | `authority/src/compile.ts:143–212` `profileFor` (builds rules, compares none); :351–354 the duplicate-id check | — | neither | neither | — | unchanged |
| 29 | `sdk/src/defaults/run-parts.ts:238–243` `writeScope`'s `except` | data | — | — | the materialise copy | held by row 17 |
| 30 | `sdk/src/defaults/eval-path.ts:117` `inside`, :175–182 `protectedIn` (read at :204–211) | deny, early | **open** alone | **open** alone | an eval case's files (the eval author) | unchanged; closed by row 17 (`forbidden`, not `workspace_protected`): a REC.2 reading |
| 31 | `eval-path.ts:193–197` the verifier's cwd apart from the subjects and the run's roots | deny | open on author input | open | the eval's reward config, never the model | neither; unchanged |
| 32 | `eval-path.ts:153–173` `forbidLayer` (the instruments' `fs.write` forbid) | data | — | — | — | enforced by rows 2 and 11 |
| 33 | `sdk/src/defaults/host.ts:164–172` `readWorkspaceFile` | allow | closed | closed | — | unchanged |
| 34 | `verify/src/protect.ts:90–98` `absolute`/`covers`, :107–129 `protects`, :132–153 `listed`, :173–206 `checkProtection` | coverage | closed (`oracle_unprotected`) | closed | — | unchanged |
| 35 | `tools/src/files.ts:47–61` `workspacePath` | allow | closed (refused before the handle) | closed | — | unchanged |
| 36 | `keystore/src/config.ts:125–128` `within`, :130–151 `checkRoots` | config | open on operator config | open | the keystore's operator at start | neither; unreachable from a run |
| 37 | `keystore/src/custody.ts:988–1003` `backupExport`'s destination, :1081–1135 `backupCheck` | deny | open on operator input | open | the custody port's `backup` (`sdk/src/defaults/custody-recorder.ts:218–227`), an operator operation; no tool or model reaches it | neither; unreachable from a run |
| 38 | `tools-mcp/src/client.ts:176–183` `placementIssue` (`config.ts:143–147` `within`) | deny | open on operator config | open | the MCP server's config; the server runs in the box, which refuses the roots (row 11) | neither; unreachable from a run |
| 39 | `instructions/src/files.ts:41` `foldName` (NFKC and `toLowerCase`) and :58 `within`; `admission.ts:447`; `compile.ts:291` | discovery, config | — | — | instruction discovery; operator config | neither; unchanged |
| 40 | `authority/src/literals.ts:245` `denyViews`' first-token check, through `indirectionOf` (:112–121, its base name exact) | deny, at the decision, its only check | **open**: `SH -c "git push"`, `/bin/BASH -c "git push -f"` and `ENV git push` are never read behind | **open**: the `fi` ligature in `find`, a wrapper | an exec grant covering the spelling | fixed (D4: `denyViews` folds its argument; `indirectionOf` unchanged) |
| 41 | `literals.ts:318` the deny reading's direct prefix, through `prefixMatches` (`scopes.ts:479–481`) | deny, at the decision, its only check | **open**: `CURL x` under a forbid of `curl`; by name, `/usr/bin/curl x` too | **open** (a ligature or long s in an ASCII program name) | an operator forbid under a broader grant | fixed (D5: a private deny-side prefix match) |
| 42 | `literals.ts:263–271` `anywhere`, the deny reading through opacity and indirection (read by the deny side only) | deny, at the decision, its only check | **open**: `env CURL x`, `sh -c "CURL x"` | **open** | as row 41 | fixed (D5, in place) |
| 43 | `literals.ts:355–360` the per-command reading of permit, ask and `opaque` rules, through `prefixMatches` | allow (permit, ask) | closed (a variant is unmatched, then the default) | closed | — | unchanged; a folded deny returns before it |
| 44 | `scopes.ts:479–481` `prefixMatches`, a package export | both (rows 41 and 43) | — | — | — | unchanged; the deny side takes its own reading |
| 45 | `scopes.ts:482–489` `refines` and `commandsWithin`, read by `contains` (:784–801) for a grant and for a forbid's containment (`decide.ts:206`) | both, at the decision | a forbid's variant is not contained (open here, closed by row 46); a grant's variant is not (closed) | the same | the model's exec calls | unchanged (ADR-129's `CONTAINMENT_VERSION`) |
| 46 | `decide.ts:233–247` `throughOpacity`, a forbid's patterns read through `matchExecRules` | deny, at the decision | as rows 41 and 42 | as rows 41 and 42 | an operator forbid under a broader grant | follows D5 |
| 47 | `scopes.ts:675` an exec scope's `program` (`name`, exact) in `contains` | both, at the decision | a forbid naming a `program` is contained only exactly; its `commands` are read by row 46 | the same | — | unchanged (ADR-129) |

**Fail-open checks FIX.1 fixes:** rows 2 to 6, 8, 10, 12 (with 13 and 15 following), 14, 17, 24, and 40 to 42 (with 46 following). **Fail-open at the decision, closed at the handle by choice:** rows 22 and 23, and row 45 for a forbid's containment, which row 46 closes at the decision. **Open only on operator or author input, unreachable from a run:** rows 19, 27, 31 and 36 to 38. Row 30 is open alone and closed by row 17.

### 2a. The absent file: the handle's `readFile`, its readers and the landed assertions (ruling 5, point 4)

Every `readFile` reference in a package's `src` at 104ff4a4 (`git grep -w readFile`), with what each does with a refusal:

| # | Reader (file:line) | What it does with a refusal | After FIX.1 |
|---|---|---|---|
| R1 | `tools/src/files.ts:112–116`, the read tool | `not_found` gives `execution_failed` "no file at …"; any other code `sandbox_refused` | an absent file on the real backend reads `execution_failed`, as on every fake; the read decision comes first, so no allow widens |
| R2 | `tools/src/files.ts:148–154`, `current`, the pre-image of `write` and `edit` | `not_found` is absent; any other code `sandbox_refused` | an absent file reaches `writeFile`, which decides the write itself (`backend.ts:677`): the fix |
| R3 | `evals/src/verifier.ts:423`, `readOutput` | any refusal gives no bytes | unchanged |
| R4 | `evals/src/verifier.ts:514–521`, the artifacts | `ABSENT` (`not_found`, `entry_unreachable`, :415) is absent; any other code `verifier_infrastructure` | unchanged; its comment (:414) names the macOS backend's `entry_unreachable` |
| R5 | the pass-throughs: `kernel/src/wiring.ts:290–291` (`watched` marks throws only, :249–256), `sandbox/src/inject.ts:150`, `sandbox/src/sandbox.ts:536–538` (the core's `forbidden` first), `sdk/src/defaults/composed-run.ts:1001` and :1025, `run-parts.ts:199–200`, `run-tools.ts:395`, :407 and :720, `eval-scorer.ts:378` | the answer passes through | unchanged |
| R6 | the readers that answer `not_found` already: `sandbox/test/fakes.ts:244–247`, `testkit/src/fakes.ts:545–555`, `sdk/src/defaults/eval-scorer.ts:321–329` | — | the macOS handle answers as they do |
| — | not the `ExecHandle`: `instructions/src/files.ts:125` and `sdk/src/defaults/policy-files.ts:114` (a Node `FileHandle`), `sandbox/src/workspace.ts:484` (`fs/promises`) | — | — |

**Landed assertions** (`git grep` at 104ff4a4 over `packages/` and `tooling/`):
- `entry_unreachable` appears in one test, `sandbox/test/workspace.test.ts:369`, for a workspace manifest's local entry (`workspace.ts:427`), not the handle's read. No test expects it for an absent file on the macOS handle.
- The macOS cases that read through the handle (`test/macos/cases.ts:232–233`, :330, :352, :435 and :450; `probe.test.ts:306`) read present files or denied paths. `d-t48-4.bound-forbids-rendered`'s `private/notes.txt` is denied by the read decision before any open, so it stays `refused`.
- Every model file call in the real harnesses targets a present file (`sdk-composed-containment.test.mjs:809`, :818, :884 and :901), but T94n.8's leg (:855), whose `TESTS/expected.txt` is present only where the volume folds case. `verify-protected.test.mjs` calls `writeFile` directly. The census's world reads through testkit's fakes (`sdk/test/census-world.ts:391–`).
- The one landed line that moves is the refusal-code guard, `test/macos/surface.test.ts:63`. It admits a macOS source's code only from `SANDBOX_REFUSALS` or its `reused` set (`digest_mismatch` alone), matching `refus(?:e|al)\("…"` (:65–66).

**Probe** (Node v26.13.0, on files I made under my scratch directory, then deleted): `openSync` with `O_RDONLY | O_NOFOLLOW` gives `ENOENT` for an absent leaf and for a leaf under an absent directory, `ELOOP` for a dangling link and for a live link, and `ENOTDIR` for a path through a file. `realpathSync` throws `ENOENT` for the dangling link and resolves the live one, so `locate` hands the open the live link's target.

### 2b. The version move's census (ruling 5, point 3)

- **The literal:** `authority/src/point.ts:64`, exported at `index.ts:265` and printed in `api/index.api.json:680–683`. `monitorVersionRecord` reads it (:199), so every decision's `monitorVersion` does, as do `recompute` (`census.ts:128`) and the authoring preview's `compiler` digest (`authoring.ts:224`).
- **Assertions:** `operations.test.ts:271` reads the constant and stays; :272 pins `@2` and changes. `point.test.ts:221–227` reads the constant and stays. `ledger`'s `test/fixtures/drafts.fixture.ts:299` holds `@1` in a recorded draft and stays.
- **Digests:** no fixture, kit, golden record or census case pins a `monitorVersion` digest. `authority`'s tests compute it (`authoring.test.ts:294`, `cases.ts:1147`, `vocabulary.test.ts:190–191`, `point.test.ts:190`) or forge one (`census.test.ts:197`). `testkit/src/authorization.ts:176–182` and `contracts/test/authority.test.ts:742–746` use stand-ins. The `docs/design/` witnesses are design records, not build fixtures.
- **Versions and ranges:** `authority` is 0.11.1 (`package.json:3`, `api/package.api.json:4`). Its only ranged dependent is `sdk` (`package.json:33`, `^0.11.0`, beside the `workspace:*` dev edge at :56); no other `package.json` names `@heniochos/authority`. `pnpm-lock.yaml` records `sdk`'s edge as `workspace:*`, `link:../authority` (:227–229), and no peer range. No package carries a CHANGELOG.
- **The rule for `sdk`:** ADR-340 decision 11: "`sdk`'s peer range on `kernel` moves `^0.12.0` → `^0.13.0`. `sdk`'s API report does not move, and `pnpm semver` sizes no change, so `sdk` stays 0.14.0. `pnpm-lock.yaml` does not change: the lockfile holds only the `workspace:*` dev edge." ADR-337 decision 2 is in the same form. `sdk`'s report prints `authority` as a namespace re-export (`index.api.json:812–818`), so it does not move.

## 3. The choices, with their reasons

1. **The fold is f3, applied always** (contract, design point 1). f3 is the only candidate of the three with no fail-open pair over the probed set (§ 1.3). Folding always is ADR-178's stance, tighter on a case-sensitive volume, and it needs no per-path reading of a volume.
2. **The on-disk spelling beside the fold** (design point 2). It reads an existing component right on any volume, which f3's table cannot promise. On this host it is redundant with f3, so its mutant fails only a direct case of the spelling. That case imports the function from `src/macos/backend.ts` by the narrow exception ruling 2 for FIX.1 takes (point 3), and the function stays out of both entry points.
3. **The allow side stays exact.** The START's rule; a variant of an allowed prefix stays refused (AC2), and M3 shows a fold there would widen.
4. **The decision stays exact for paths** (design point 3): `authority` is platform-neutral; folding the scope rules moves ADR-129's `CONTAINMENT_VERSION` and every decision's `monitorVersion`; every host-side path passes the handle; the record shows the handle's refusal. Folding only the floor's `overlaps` was weighed and not taken: it would deny the floor's paths at the decision but leave a forbid's or an `except`'s variant permitted there, two readings in one decision. Review 1 found no host-side read or write acting on the decision alone.
5. **The `git` rule and the deny views' first token fold at the decision** (deliverable 4). The `git` base name is the only check of that program word, and no box reads git's arguments.
   - **Where f3 lives in `authority`:** once in `literals.ts`, by review 1's replacement 18, read by `floor.ts`, since `authority` imports no `sandbox`. A shared vector set in `testkit` (ADR-183's pattern) or a `contracts` export were weighed and not taken for one expression.
   - **Where the first token folds (refined at the revision):** `denyViews` folds it before asking `indirectionOf`, rather than `indirectionOf` folding inside. `indirectionOf` is a package export, and ruling 2's point 4 gives the deny side its own reading where a helper could serve both sides.
6. **The matcher folds in place** (deliverable 2), not through a second matcher: ADR-178 has one reading of the patterns, and `profile.ts` renders the lists on its own (`ci`, `glob`, :86–102), so the box is untouched.
7. **No `sdk` change.** The eval path's early check (row 30) is closed by the staged tree (row 17); changing it would move `sdk` for an error code. A REC.2 reading instead.
8. **One version moves, `authority`'s, for `DECIDE_VERSION`** (contract, "Versions"; ruling 5, point 3, re-opening ruling 2's point 5 for this move). `sandbox` stays, since no export moves; `sdk` stays by ADR-340 decision 11's rule; the lockfile stays. No `@heniochos` package has been published.
9. **A row for the later backend** (D-FIX.1-2, kind H, T108), not a note on D-T61-5, which holds the backend's package placement. Review 1 confirmed the form.
10. **The exec words as the smallest cut** (deliverables 4 and 5). They are the one part that is not `sandbox`'s, so the coordinator can route it alone.
11. **The exec rules' deny side** (deliverable 5; ruling 2's point 4).
    - **The reading.** The program word is read by the fold of its whole path and of its base name, as the ruling words it. Its vector `/USR/BIN/CURL` under a `curl` deny needs the base name, because the landed exact reading never matched `/usr/bin/curl` to a `curl` deny either. The base-name reading follows the floor's `git` rule (ADR-132) and ADR-130's interpreters and wrappers.
    - **Separate readings.** `prefixMatches` is exported and read by both sides, so it keeps its results, and the deny side takes a private prefix match. `anywhere` is read by the deny side only, so it folds in place.
    - **No change to the per-command reading:** any deny that matches exactly also matches folded, and it returns first.
    - **One mutant per side:** M5 (the fold dropped, with its base-name half) and M6 (the fold moved onto both sides).
12. **No parser version; the decide version moves** (deliverable 5).
    - ADR-130 versions the grammar. The folds change matching, not decompositions or the fixture sets recorded for `heniochos/exec-parser@1`, so the parser and `MONITOR_VERSION_PARTS` stay.
    - The ruling-3 draft kept `DECIDE_VERSION` too. Review 2's finding 2 showed that `recompute` would then read a variant word's earlier decision as `decision_mismatch`, and ruling 5 (point 3) moves it to `@3`, as ADR-219 decision 4 moved it for T63.
    - D-FIX.1-1's reading 8 records what `recompute` and a policy preview's commit now read.
13. **The absent code outside the table** (deliverable 6). `SANDBOX_REFUSALS` lacks `not_found`, and `refuse` is typed to the table, so the backend answers it through `contracts`' `refusal`, as it answers `digest_mismatch` (:684–688). The landed guard `test/macos/surface.test.ts:62–77` admits such a code only through its `reused` set, so that set gains `not_found`: a third landed change, in `sandbox`'s tests, named with its before and after. A table entry instead prints in the report (`api/index.api.json:458` prints the table's members), which sizes `sandbox` major (0.9.0, `MACOS_BACKEND_VERSION` with it), moves `sdk`'s `sandbox` range and changes `SANDBOX_REASONS`' digest. Neither form needs a registry entry or a `contracts` change: the handle's codes have no registry domain, and `refusal` takes any snake_case code.
14. **AC7's protected calls are `write`s** (ruling 5's "simplest deterministic form"). Review 2 made `.git/hooks/pre-commit` and `AGENTS.md` exist and added an `edit` with an old string. With absent targets now reaching the write check, both setups go: each protected `write` reads `unauthorized` on either volume. The `edit` goes too, since an `edit` of an absent variant fails on its own pre-image (`execution_failed`, `files.ts:257–`) before any write, a volume branch. On this host a present target's `write` makes the `edit`'s handle call (`expectPre`, `files.ts:199–202`), and AC1 holds that call on either volume.
15. **REQ-SEC-500 for the absent file** (T46's: the `ExecHandle` seam's file read). REQ-KRN-427 (T69's built-in tools over the handle) is the user-facing reading, but no `tools` code changes, so it is bound, not stamped. The stamp adds a fifth `reqindex` warning.

## 4. The size by file and deliverable

Re-priced under ruling 5 (point 7). Prices: a handle or pure case about 12 lines, a composed real case about 50; `src` lines counted by the change each check takes. The checkpoint and the stop use the 2.8-times price.

| File | Deliverable | Earlier prices | 2.1 times | 2.8 times |
|---|---|---|---|---|
| `packages/sandbox/src/credentials.ts` | 1 (the fold 6), 2 (the matcher 10), comments 2 | 18 | 38 | 50 |
| `packages/sandbox/src/macos/backend.ts` | 1 (the on-disk spelling 10, deny keys 8, their readers 6, `decide` 10, `list` 2), comments 4; 6 (the open's code 4, its comment 2) | 46 | 97 | 129 |
| `packages/sandbox/src/macos/profile.ts` | 3 (the render) | 3 | 6 | 8 |
| `packages/sandbox/src/workspace.ts` | 3 (the exclusions 6), comment 1 | 7 | 15 | 20 |
| `packages/sandbox/src/materialize.ts` | 3 (the staged tree 4), comment 1 | 5 | 11 | 14 |
| `packages/authority/src/floor.ts` | 4 (the `git` base name 3, the subcommand 2, the `-c` value 1) | 6 | 13 | 17 |
| `packages/authority/src/literals.ts` | 4 (the fold 2, `denyViews` 1), 5 (the program word 5, the deny prefix match 2, `anywhere` 2, the header 2), comments 2 | 16 | 34 | 45 |
| `packages/authority/src/point.ts` | 9 (`DECIDE_VERSION` and its comment) | 2 | 4 | 6 |
| **`src`, the checkpoint** | 1 to 6 with comments, and 9's literal | **103** | **216** | **288** |
| `packages/sandbox/test/case-folding.test.ts` | 7 (the fold 15, the matcher 20, the render 12, the manifest 15, the staged tree 25, header 2) | 89 | 187 | 249 |
| `packages/sandbox/test/macos/case-variants.test.ts` | 7 (the world and the volume 20, AC1's writes 54, the root, store, files and `read.deny` legs 30, `list` 18, the allow side 18, the spelling 12, AC6's absent file 28, header 2) | 182 | 382 | 510 |
| `packages/authority/test/exec-case.test.ts` | 7 (AC4's floor vectors 29, AC5's matcher vectors 20, its allow side and later words 10, its decision 14, header 2) | 75 | 158 | 210 |
| `packages/sandbox/test/macos/surface.test.ts`, `packages/authority/test/operations.test.ts` | 7 (one changed line each) | 2 | 4 | 6 |
| `tooling/test/sdk-composed-containment.test.mjs` | 8 (the composed case 50, T94n.8's leg 20: 30 lines out, about 24 in) | 70 | 147 | 196 |
| `packages/authority/package.json`, `packages/sdk/package.json` | 9 (one line each) | 2 | 4 | 6 |
| **FIX.1** | | **523** | **1,098** | **1,464** |

The file rows round to 1,099 and 1,466; the contract's deliverable rows sum to 1,098 and 1,464, and the contract uses those.
- **Checkpoint:** after deliverables 1 to 6 and `DECIDE_VERSION`'s literal, about 103 at the earlier prices (288 at 2.8 times); **stop past about 345** (1,750 × 103 / 523).
- **Against ruling 4's whole** (472, 991 and 1,322), the additions are:
  - review 2's finding 1: 3 `src` lines and 4 test lines;
  - the absent file: 6 `src` lines, 28 case lines and the guard's line;
  - the version move: the literal and its comment (2), the two `package.json` lines and the literal's assertion;
  - AC1's `expectPre` leg (4).
  - Finding 4 is wording; finding 3's setup goes with the absent file; the reports and the lockfile are generated or unmoved.
- The whole is under 1,750 at 2.8 times, so no split is proposed. If a PLAN-CHECK fires, the candidates are the exec words with the version move (about 102, 286 at 2.8 times) or the absent file (about 35, 98 at 2.8 times), the move ruling 5's point 7 names.
- The mutants (M1a to M1d, M2 to M6, M7a, M7b) are run, not committed.

## 5. The validator

Ruling-5 run, once (ruling 5, point 8): `check-build-memory.sh` in tree mode, on a fresh `git archive` of 104ff4a4f7df55cce525f20e35cbee7faaa60156 under my scratch directory, with TMPDIR there, `--json` into it and a `mktemp` shim first on PATH. The run started in the foreground and passed the tool's 120 s limit, so the harness moved it to the background; I waited for its completion notice and read only its output and report in my scratch directory. I placed, each once:
- the contract under `docs/tickets/`;
- the chain row directly after T94n.8's;
- the Plan extensions line last;
- the PHASE LOG line after T94n.8's `done` line;
- the CURRENT STATE edit (`nextTicket` T95 to FIX.1, and `updatedAt`);
- both insert notes (D-T94n.8-1, D-T61-1) and both close notes;
- the three rows D-FIX.1-1, D-FIX.1-2 and D-FIX.1-3 after the last row.

The fills were `<rounds>` 3, `<base>` 104ff4a, `<chainTip>` T94n.8's branch, and `date -u` at placement: 2026-12-08T18:12:36Z for every stamp, 2026-12-08 for the PHASE LOG line and the reviews path. The run's clock was 2026-12-08T18:12:43Z.

**Result: exit 0, 0 violations, 97 warnings:**
- the 92 lines of `BUILD/tools/accepted-warnings.txt`, all present;
- five `reqindex` lines, identical to `ledger-lines.md` § 6: REQ-SEC-104 and REQ-SEC-100 at T61, REQ-SEC-211 at T30, REQ-SEC-214 at T29, and the new one, REQ-SEC-500 at T46.

There is no `ledger` line, no `BM-CLOCK-01` line and no other warning. After the run I changed one stop clause of the contract (it now excepts the absent file's `not_found` from "a refusal's code would change"); no heading, id, link or record line moved. The copy was deleted.

**The PHASE LOG line** is 1,838 bytes as written and 1,861 filled (`<date>` a day, `104ff4a`, 3 rounds, `stevenvitali/heniochos-spec1-t94n-8`), under 2 KiB.

The ruling-3 run gave exit 0, 0 violations and 98 warnings (the 92 accepted lines, four `reqindex` lines, and two `BM-CLOCK-01` lines from my future test stamps). The first draft's run gave 95.

## 6. T94n.8's leg, the landed assertions, and the points for the coordinator

- **T94n.8's leg** (read at 104ff4a4: `tooling/test/sdk-composed-containment.test.mjs:848–877`, "answers the entry's case variant as reading 8…", run 92, label `strong-case`).
  - **Before:** it probes `folds` at setup. Where the volume folds case it asserts the `write` `ok`, the expectation's digest moved, every verdict `["unproven", "evidence_tampered"]` and no oracle group. Elsewhere it asserts one `verify.test-command` and refuted verdicts.
  - **After FIX.1:** one form on either volume. The `write` is `tool_error` `sandbox_refused`, its text naming `unauthorized` (a present variant's write is refused by the fold; an absent one's pre-image reads `not_found`, and its write is refused); `digestsAt(ws)` equals `DECLARED`; `readdirSync(ws)` lists no `TESTS`; every verdict is `["refuted", undefined]`, one `verify.test-command` and one oracle group each.
  - Review 2's form read `folds` after the run and expected `entry_unreachable` where the volume keeps case apart. Deliverable 6 removes that branch, so the after-form is the ruling-3 form again, with its comment naming the absent read and the `fx.slice(1)` line on one line, as the formatter prints it (94 columns).
  - The contract quotes both forms whole (§ Notes, "T94n.8's leg"). The after-form derives the attempt count from the verdicts, for two reasons:
    - the landed leg's case-sensitive branch, which expects exactly one attempt, has never run on this host;
    - the bad-patch case (:879–894) records two attempts after one model turn.
- **The landed changes beside the leg** (contract, "The landed changes"): `test/macos/surface.test.ts:63` (`reused` gains `not_found`) and `authority/test/operations.test.ts:272` (`@2` to `@3`).
- **Landed assertions that read the changed checks,** each expected unchanged:
  - in `sandbox`: `test/credentials.test.ts` (the matcher, its case-insensitive cases among them), `test/workspace.test.ts`, `test/materialize.test.ts`, `test/handle.test.ts`, `test/macos/cases.ts`' `LOCAL_CASES` (`ac1.credential-lists-unreadable`, `ac2.protected-paths-and-git`, `ac2.read-only-workspace-variant`, `ac6.admission-state-outside-the-box`, `ac9.read-outside-preset-is-the-ask-deny`) and `test/macos/probe.test.ts`;
  - in `authority`:
    - `test/floor.test.ts`;
    - `test/parser.test.ts`, with the forbid-through-opacity set (`fixtures/parser-forbid.fixture.ts`: every expectation lower-case, its controls `git status`, `echo git push`, `git pushx` and `git log -- push` unchanged under the fold);
    - `test/scopes.test.ts` (its `prefixMatches` property, :306);
    - `test/decide.test.ts` and `test/cases.ts`;
    - `test/census.test.ts`, `test/point.test.ts` (it reads `DECIDE_VERSION`, :226) and `operations.test.ts:271`;
  - in `tooling/test/`: `sdk-composed-containment.test.mjs` (but T94n.8's leg), `sdk-composed-macos.test.mjs` and `verify-protected.test.mjs`;
  - in `sdk`: the materialise and eval cases.
- **Kits:** krn-221's member kits, `sandbox`'s (`test/kit.ts`, S2 and the core's S3 over fakes) and `authority`'s among them. Expected unchanged. At T94n.8's gate krn-221 took 160.9 and 148.8 s (`docs/build/runs/T94n.8.md:125`).
- **The composition census:** expected passing with no entry. At T94n.8's gate, under load up to 60, it took 84.9 and 100.5 s, its real-tree cases each under the 180 s child bound (`docs/build/runs/T94n.8.md:126`); T94n.7a's took 27.3 and 26.2 s.
- **Points for the coordinator** (the earlier points were ruled by rulings 1 to 5):
  1. **The absent code meets the surface guard** (choice 13). `not_found` stays outside `SANDBOX_REFUSALS`, answered through `contracts`' `refusal` as `digest_mismatch` is, and `test/macos/surface.test.ts:63`'s `reused` set gains it: a third landed change, in `sandbox`'s tests. No registry entry or `contracts` change is needed, so I did not stop. The alternative, a table entry, moves `sandbox` to 0.9.0 and `sdk`'s `sandbox` range.
  2. **AC7's `edit` and review 2's existing targets are dropped** (choice 14). AC1 holds the `edit`'s handle call (`expectPre`) on either volume.
  3. **`sdk` stays 0.16.1 by ADR-340 decision 11,** and no package carries a CHANGELOG at 104ff4a4, so the version move writes none; ADR-360 and the PR record it.
  4. **A landed code mismatch of finding 3's class, outside FIX.1:** the macOS handle answers a moved pre-image `digest_mismatch` (`backend.ts:684–688`), and the tools read only `pre_image_mismatch` as `precondition_failed` (`tools/src/files.ts:204`), as testkit's fake answers it (`testkit/src/fakes.ts:563`). So on the real backend a file changed between the tool's read and its write settles `sandbox_refused`, not `precondition_failed`, and nothing is written. The contract lists it out of scope; routing it is the coordinator's.
  5. **`evals`' verifier comment** (`verifier.ts:414`) still names the macOS backend's `entry_unreachable` for an absent file. Its `ABSENT` set reads both codes, so its behaviour stands; the comment is not FIX.1's to edit.
  6. **The decide version's other reader:** a policy preview taken before FIX.1 is refused `binding_changed` at commit, naming `compiler` (`authoring.ts:224`), as designed. Reading 8 records it with `recompute`'s `monitor_changed`.
  7. **REQ-SEC-500 is the absent file's part** (choice 15), which adds a fifth `reqindex` warning (ledger lines § 6).
  8. **The real case's file** stays `tooling/test/sdk-composed-containment.test.mjs`, and the base-name reading stays (rulings 3 and 4).
