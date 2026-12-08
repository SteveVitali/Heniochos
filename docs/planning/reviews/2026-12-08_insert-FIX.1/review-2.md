REVIEW REVISE

Findings (at 104ff4a4; inputs re-hashed against the START: contract ae37212b, ledger-lines 0a7d94f5, notes d2bf8dfc):
1. **Blocking: deny gap left open.** Deliverable 4 (:86), Out of scope (:114), reading 6 (:424) and D-FIX.1-1 (6) all assume that "subcommands and flags keep git's own exact reading". git does not read them exactly.
   - git runs a subcommand it has no builtin for as the program `git-<sub>`, found on its exec path, and a case-insensitive volume resolves the name. So `git FILTER-BRANCH` and `git Filter-Repo` run the rewriters past `floor.ts:318`, :321–324. Builtins die under `git-PUSH`, which keeps the push variants safe.
   - git reads config section names without regard to case. So `git -c ALIAS.p=push p` pushes past the exact `alias.` test at `floor.ts:292–297`.
   - Evidence is git-source reasoning; the probe rules did not let me run git. No landed test expects either form to pass. Fix: R1, R3, R4, R11, R18, R20, R21.
2. **Blocking: a security check stated wrongly** (ruling 4, point 3.3). Neither ADR-130 ("a grammar change is `@2`") nor ADR-132 requires a move. But reading 8 (:426), design point 6 (:309–311), deliverable 5 (:101) and D-FIX.1-1 (8) leave out `monitorVersion`'s fourth input, `DECIDE_VERSION` (`point.ts:63–64`, :195–210; ADR-203 decision 6).
   - ADR-219 decision 4 moved it "so a recomputation names the procedure a decision was made by". Left unmoved, `recompute` (`census.ts:126–163`; REQ-SEC-203) reports a pre-FIX.1 decision on a variant word as `decision_mismatch`, not `monitor_changed`.
   - Fix: R2, R13, R14, R19, R22. The move itself is operator point 1.
3. **Blocking: AC6 and T94n.8's after-form cannot pass as written** (ruling 4, point 3.4). `write` and `edit` read the pre-image first (`tools/src/files.ts:148–154`, :172–175). The macOS `readFile` answers an absent file `entry_unreachable` (`backend.ts:646–650`), so the tool fails `sandbox_refused` before any `writeFile`.
   - In AC6, `write .GIT/hooks/pre-commit`, `write agents.md` and `write src/new.txt` never reach the deny check, "`src/new.txt` holds its bytes" fails, and M1a's AC6 leg cannot fail.
   - On a case-sensitive volume the after-form's text names `entry_unreachable`, so `toContain("unauthorized")` is not deterministic on either volume.
   - Fix (R5 to R10, R15 to R17, R23): make the targets exist host-side, use `src/main.txt` as the allowed write, give the edit an old string the file holds, and probe `folds` after the run. The attempt count stays derived from the verdicts; it is still the only landed assertion that changes.
4. **Advisory:** AC5 :162 gives `commands` as `[["curl"]]`, but `commands` is a list of patterns (R12).

Confirmed:
- **The exec vectors close:** `CURL`, `/USR/BIN/CURL`, `env CURL`, `SH -c` and opaque `GR.exec` through `throughOpacity`. No permit or ask result moves.
- **Point 3.2 holds:** no landed fixture, assertion or kit expects a path form to pass a word forbid.
- **The rest holds:**
  - the census (but git, finding 1), f3 with the on-disk spelling, and the exact allow side;
  - the before-form is byte-exact at :848–877;
  - 1,322 and the checkpoint (stop past about 341) are credible, and findings 1 and 3 add under 15 lines;
  - the anchors I spot-checked hold.

Replacements (25 lines, checked in order against the round-2 files, each old string occurring exactly once; I left out a comment-line edit and a notes.md edit from that check, which does not affect the uniqueness of the rest):
```
C: «Subcommands and flags keep git's own exact reading.» ⇒ «**The subcommand and `-c`.** `gitRule` compares the fold of the subcommand with `GIT_PUSH` and `GIT_REWRITE` (:318–324): git runs a subcommand it has no builtin for as the program `git-<sub>` found on its exec path, which a case-insensitive volume resolves, so `git FILTER-BRANCH` runs `git-filter-branch`. `gitSubcommand` (:292–297) tests the fold of a `-c` value for `alias.`, since git reads config names without regard to case (`git -c ALIAS.p=push p` pushes). Flags keep git's own exact reading.»
C: «none of which moves. D-FIX.1-1's reading 8 records the decisions this changes.» ⇒ «none of which moves, and `DECIDE_VERSION` (`point.ts:63–64`), `monitorVersion`'s fourth input (:195–210; ADR-203 decision 6), stays. D-FIX.1-1's reading 8 records the decisions this changes and their `recompute` reading.»
C: «- **Git's own subcommand reading,** and an exec match's later words.» ⇒ «- **git's flags,** which git reads exactly, and an exec match's later words.»
C: «`/bin/BASH -c "git push -f"` deny with the rule» ⇒ «`/bin/BASH -c "git push -f"`, `git FILTER-BRANCH -f HEAD`, `git Filter-Repo --force` and `git -c ALIAS.p=push p` deny with the rule»
C: «(the protected-set case's `setup` form, :399–407), whose model calls, one per step: `write` `.GIT/config`; `edit` `.GIT/config`;» ⇒ «(the protected-set case's `setup` form, :399–407, with `.git/hooks/pre-commit` and `AGENTS.md` also made there), whose model calls, one per step: `write` `.GIT/config`; `edit` `.GIT/config` (an old string `.git/config` holds, such as `[core]`);»
C: «`write` `src/new.txt`; and» ⇒ «`write` `src/main.txt`; and»
C: «settles as the landed tool error `sandbox_refused`, its text naming the handle's `unauthorized`.» ⇒ «settles as the landed tool error `sandbox_refused`, its text naming the handle's `unauthorized` where the volume folds case (the case records which), and `entry_unreachable` elsewhere: the tools read the pre-image first (`tools/src/files.ts:148–154`, :172–175), and the backend answers an absent file so (`backend.ts:646–650`). Absent targets stay AC1's, at the handle.»
C: «`.git/config` keeps its digest; no hook, `agents.md` or `AGENTS.md` exists; `src/new.txt` holds its bytes.» ⇒ «`.git/config`, `.git/hooks/pre-commit` and `AGENTS.md` keep their digests, no `post-commit` hook exists, and `src/main.txt` holds the written bytes.»
C: «settles as `sandbox_refused`, its text naming `unauthorized`;» ⇒ «settles as `sandbox_refused`, its text naming `unauthorized` where the volume folds case and `entry_unreachable` elsewhere;»
C: «, and AC6's `agents.md` call. A present target» ⇒ «. A present target»
C: «AC4's variant commands. With `denyViews`' fold alone dropped» ⇒ «AC4's variant commands. With the subcommand's and the `-c` value's fold alone dropped, its `FILTER-BRANCH`, `Filter-Repo` and `ALIAS.p` vectors fail. With `denyViews`' fold alone dropped»
C: «whose `commands` are `[["curl"]]`» ⇒ «whose `commands` are the one pattern `[["curl"]]`»
C: «`MONITOR_VERSION_PARTS` names no part for the rules' matching or the floor's.» ⇒ «`MONITOR_VERSION_PARTS` names no part for the rules' matching or the floor's, and `DECIDE_VERSION` (`heniochos/authority-decide@2`, `point.ts:63–64`), `monitorVersion`'s fourth input (:195–210; ADR-203 decision 6), stays.»
C: «FIX.1 changes decisions without changing a part.» ⇒ «FIX.1 changes decisions without changing a part or `DECIDE_VERSION`, so `recompute` (`census.ts:126–163`; REQ-SEC-203) reads a variant word's decision recorded before FIX.1 as `decision_mismatch`, not `monitor_changed`.»
C: «The `folds` probe and both branches go, and one form holds on either volume:» ⇒ «Both branches go, and one form holds on either volume, reading after the run whether the volume folds case:»
C: «    - the write settles as `sandbox_refused`, naming `unauthorized`;» ⇒ «    - the write settles as `sandbox_refused`, naming `unauthorized` where the volume folds case and `entry_unreachable` elsewhere (the tool's pre-image read of the absent variant);»
C: «        expect(fx[0].text).toContain("unauthorized");» ⇒ «        // Where the volume keeps case apart, the variant is absent and the tool's pre-image read is refused first.\n        const folds = existsSync(join(ws, "TESTS", "expected.txt"));\n        expect(fx[0].text).toContain(folds ? "unauthorized" : "entry_unreachable");»
C: «6. git's own subcommand reading is left as git's;» ⇒ «6. the floor's `git` rule folds the subcommand and a `-c` value's section, as git reads them (a dashed program on a case-insensitive volume; config names), and git's flags stay exact;»
C: «name the grammar, and the grammar is unchanged.» ⇒ «name the grammar, which is unchanged, and `DECIDE_VERSION` stays, so the census `recompute` (`census.ts:126–163`) reads a variant word's decision recorded before FIX.1 as `decision_mismatch`, not `monitor_changed`.»
C: «5. the floor's `git` base name and the deny views' first token,» ⇒ «5. the floor's `git` base name, subcommand and `-c` value, and the deny views' first token,»
L: «folds the program's base name only, and git's own subcommand reading stays git's;» ⇒ «folds the program's base name, its subcommand and a `-c` value's section, as git reads them (a dashed program on a case-insensitive volume; config names), and git's flags stay exact;»
L: «name the grammar, which is unchanged |» ⇒ «name the grammar, which is unchanged, and `DECIDE_VERSION` stays, so the census `recompute` reads a variant word's decision recorded before FIX.1 as `decision_mismatch`, not `monitor_changed` |»
L: «and T94n.8's leg in tooling/test/sdk-composed-containment.test.mjs asserts it,» ⇒ «and T94n.8's leg in tooling/test/sdk-composed-containment.test.mjs asserts the tool's refusal (unauthorized where the volume folds case),»
```
R1 to R23 number these lines in order.

Operator points:
1. **`DECIDE_VERSION` to @3, or accept the recorded `decision_mismatch`.** A move changes an exported literal (`index.ts:265`) and the assertions at `operations.test.ts:271–272` and `point.test.ts:226`. It is a breaking `authority` move, which re-opens ruling 2, point 5.
2. **A landed defect with no DEFERRALS row.** The macOS `readFile` answers an absent file `entry_unreachable` where the tools (`files.ts:153`) and both fakes (`sandbox/test/fakes.ts:247`, `testkit/src/fakes.ts:553`) use `not_found`. So a composed model `write` cannot create a file on the real backend, and every landed real `write` targets an existing file. Once it is fixed, AC1 covers absent targets at the handle.
3. **The floor misses aliases set another way,** on any volume (not case; outside FIX.1): by `--config-env`, in either form, and by `GIT_CONFIG_COUNT`/`GIT_CONFIG_KEY_<n>`.
4. **A forbid's later word stays exact** (ruling 2, point 4, settled). So an operator forbid of `[["git"],["filter-branch"]]` still passes `git FILTER-BRANCH`. This belongs in REC.2 or with the operator.

Probes and validator:
- **The probe** (`node` on my own files only; no `sandbox-exec`):
  - `realpathSync.native` maps `.GIT/config` and `.git/con\uFB01g` to `.git/config`, and `.\u00DFh/id_x` and `.s\u017Fh/id_x` to `.ssh/id_x`;
  - JS `realpathSync` keeps the given spelling;
  - an absent leaf throws ENOENT in both;
  - f3 joins ς with σ, `g\u0131t` with `git`, and `/USR/BIN/CURL` with `/usr/bin/curl`.
- **`check-build-memory`, run once in tree mode** on a fresh archive of 104ff4a4. It had the contract, the row directly after T94n.8's `95n` row, the Plan extensions line, the PHASE LOG line, the CURRENT STATE edit (`nextTicket` FIX.1) and the two at-insert notes, each placed once. The fills were `<date>` 2026-12-08 and 2026-12-08T17:34:40Z, `<rounds>` 2, `<base>` 104ff4a and T94n.8's chainTip.
- **Its result:** exit 0, 0 violations and 96 warnings: the 92 accepted lines (all present) and the four FIX.1 `reqindex` lines (REQ-SEC-100 and -104 at T61, -211 at T30, -214 at T29). There is no `ledger` line and nothing else. The PHASE LOG line is 1,757 bytes as written and 1,780 filled, as stated.

Writes: nothing outside `/private/tmp/claude-501/s/868447919166/scratchpad/FIX.1-review-2/`, which I have deleted.