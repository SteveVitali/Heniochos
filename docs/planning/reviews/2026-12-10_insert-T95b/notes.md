# T95b: the revision at T95a.1's close — notes

Drafted 2026-12-10T04:20:24Z under the coordinator's DRAFTER START for T95b's revision (`_coordinator/2026-12-10-T95b-revision-start.txt`, SHA256 `dfec06787b1b67ff9fc61db11c83e0031ce834912fac3d1da33f7af3c087a6e7`), read at 80bf339a31997cef63a1204591027e23988280d4 (T95a.1's close). Each input was re-hashed before reading, and each matched:
- `final/T95b/096b_T95b__session-diff-and-install-views.md` `cd0a21c6…`;
- `final/T95b/ledger-lines.md` `af59849d…`;
- `final/notes.md` `c54323eb…`;
- `inserts/T95a.1/final/ledger-lines.md` `104373bb…`;
- T95a.1's committed insert notes `19434dc3…`;
- the chain notes `ac0f56d0…`.

## 1. The files

| file | SHA256 | lines |
|---|---|---|
| `096b_T95b__session-diff-and-install-views.md` | `6d1d747d34e03820046292cdb949742d27d34af62eca424dacf98b81b5686733` | 225 |
| `ledger-lines.md` | `5c447a07c36a6f10f8a3844c565ae7dd1133fee06007307312b49810ce896b7b` | 168 |
| `notes.md` | this file | — |

## 2. What changed from `final/`, and why

### The contract

- **The renumbering** (T95a.1's insert notes, § 4).
  - Every occurrence of this ticket's ADR is ADR-372 (ten). The final text's :24, :72, :75, :96, :134 and :151 were among them.
  - Every ADR-371 left names T95a.1's (twelve).
  - Depends on adds T95a.1 (:5).
  - "T95a's composed world" now reads T95a.1's (final :88, :91, :132), and so does every other mention of the world.
- **The re-anchoring.** Final :43, :49 and :132 were cited at 71e86025. The contract now cites 80bf339a.
  - **Unchanged trees.** `packages/sdk`, `sandbox`, `egress`, `tools`, `contracts`, `testkit`, `kernel`, `effects`, `verify`, `deployment`, `authority` and `ledger`, `tooling/graph`, U2, the spec and its artifacts are byte-identical between 71e86025 and 80bf339a (`git ls-tree` tree ids). So every `sdk` and part anchor stands.
  - **`reference-agent`'s anchors moved**, as T95a and T95a.1 extended the package:
    - `ReferenceEngine` :83–91 → :88–96;
    - `referenceOf` :181–214 → :186–220;
    - `open` :198–210 → :203–215;
    - the `run` binding :68 → :70;
    - `LiveRuns` :248–253 → :255–260;
    - the tags :235–238 → :242–245;
    - the scan's pins :66, :69 → :66–72, :75–81;
    - `fakeComposition`'s status :247 → :248.
  - **The manifest's index lines** moved from :836, :837 and :857 to :838, :839 and :859.
- **New anchors.** Each was read at 80bf339a.
  - The composed engine's per-launch binding (`composed-engine.ts:113–120`, `:138`, `:602–603`, `:619`, `:642`, `:649–669`, `:735–741`) and its slot (`:232–236`).
  - The validator's refusal (`assembly.ts:207–211`; `coding.ts:153–154`, `:193`; `composed-run.ts:555–559`, `:575`, `:1261–1266`).
  - `takeImportedSecrets` (`live.ts:256`) and `testkit`'s fakes (`fakes.ts:443–460`, `:474`, `:590–593`, `:606`).
  - T95a's call map and flows, with `sessions` listed but not registered (`call-map.ts:139–145`, `:345–349`).
  - T95a.1's composed world, with each export by line.
- **Load additions.**
  - Two rulings: ruling 2 for T95 (the measured count) and ruling 1 for T95a (T95a.1 before this ticket).
  - T95a.1's contract, ADR-371 and run ledger.
  - ADR-311, the one live run.
  - The chain notes' T95a.1 section.
- **Deliverable 4.** Three bullets are added:
  - the required test command (finding 3);
  - the per-launch binding, whose wrapper passes every launch it did not start through unchanged, with a resume of an onboarded run left to ADR-372;
  - the labels, the final text's own.
- **Deliverable 5.** It is rewritten as T95a.1's deliverable 3, word for word where it applies: the versioning, host-safety, HOME and census sentences. Two clauses fall away, since T95a.1's edge exists (§ 3 below): the split's choice between a `testkit` dev edge and a backend over `sdk`'s `sandbox` export (ruling 1 for the split, point 3), and "`pnpm-lock.yaml` is unmoved but for … if taken". Two sentences stay true and are kept:
  - "adds no … dev edge" stays true and says why;
  - "`pnpm-lock.yaml` is unmoved" now has no exception.
- **New: "The fixture runs" (AC1 to AC4).** Every case's run is T95a.1's world, extended only in four named places: a tool-use answer, the `CHECK` program, the probe's level and the egress rules. Findings 1 to 3 are the set-up of every case that starts, restarts or resumes a run.
- **The ACs.**
  - AC1 to AC4 each name that set-up.
  - AC4 adds the pass-through case and recasts the mutant. It can no longer rely on `sdk`: a start without `verification` throws there (`outcome-unknown`, the slot held), and the world's binding would otherwise supply `[CHECK]`, so the case reads back the run's recorded test command and the mutant fails there.
  - AC5 takes T95a.1's AC3 form: its pins, and the `testkit` edge kept, none added.
  - AC8 takes T95a.1's gate list, with the lockfile unmoved and no exception, and lv11 at T95a.1's close.
  - AC9 is ADR-372, and records the required test command and the pass-through.
- **The notes.**
  - Design point 5.
  - "Builds on" re-anchored, with a T95a block and a new T95a.1 block (ADR-371, as notes § 4 asks).
  - Consumers add T95c, and SD-166 adds the composed world.
  - The security table's last row.
  - "Ruled" adds the chain place and ADR-372.
  - Points left add the wrapper's start and resume, and the world's extensions.
  - Hints add findings 1 to 3, the first completed verified run, the in-memory workspace, slow restarts, the async-export policy and "`npx --no-install` is still `npx`".
  - Size and checkpoint are re-derived (§ 4).
  - "At the gate" is added, word for word from T95a.1's contract.
- **Kept word for word from T95a.1's contract, where they apply:**
  - the versioning sentences (D5's first bullet, less the `testkit` clauses that fall away);
  - the host-safety and HOME rules (D5's second bullet, whole);
  - the census sentence;
  - the measured-count rule and "At the gate";
  - the scan rule (AC5).

### The ledger lines

- **The form is T95a.1's.** The insert is made at T95a.1's close (`<base>` `80bf339` expected, `<chainTip>` `stevenvitali/heniochos-spec1-t95a-1`). The date rule is stated per row:
  - D-T95-1 holds 2026-12-10, so a same-day insert stamps in full;
  - D-T93a-2 holds 2026-12-09 only, so a later insert takes the date alone.
- **Rulings:** ruling 1 for T95a and ruling 2 for T95 are added.
- **§ 1:** the row now goes after T95a.1's `96a` row (final :19), and its text names ADR-372 and the world.
- **§ 2:**
  - "after T95a.1" (final :28);
  - revised at T95a.1's close, citing ruling 1 for T95a;
  - ADR-372;
  - the onboarding's two refusals and its pass-through;
  - the fixture runs with findings 1 and 2;
  - the `testkit` edge kept;
  - the new prices;
  - D-T93a-2 among the rows that take notes.
- **§ 3:**
  - § 3.1: CURRENT STATE at T95a.1's close.
  - § 3.2: the line follows T95a.1's `done` line (final :42–45), with "after T95a.1" and the new prices. D-T93a-2 is noted at insert.
- **§ 4.1:** T96's note now follows T96's line 92 (T95a.1's note). It names "after T95a.1" and ADR-372, and adds one sentence on `sdk`'s refusal of a coding start without a test command.
- **§ 5.1:**
  - D-T95-1's note: after T95a.1, at T95a.1's close, ADR-372 (final :70, "after T95a").
  - New, a note on D-T93a-2: § 5's check below.
- **§ 5.3:** ADR-372 throughout (final :86, :92, :98–100), and "over T95a.1's composed world" in each row. The named-move clause also scopes D-T95-1's close note.
- **§ 6:** the same three lines; lines 110 to 112 (T95a's two, T95a.1's one) stay.
- **§ 7:**
  - T95c's drafter: ADR-373, its D-T95-1 flip, and findings 1 to 3 (final :118, the fixture backend, now T95a.1's).
  - T96's drafter: the refusal's two layers and findings 1 and 2.
  - T103's drafter: D-T95a.1-1.
  - REC.2: ADR-372 (final :145).

## 3. T95a.1's findings, and their effect on the contract

1. **The live-run slot is invisible** (ADR-371 decision 9; `composed-engine.ts:232–236`). It shapes "The fixture runs": a case that needs a second run, or a resume after a park or a cancel, drains that engine and starts the world again, never polling or retrying. It also shapes the set-up clause of AC1 to AC4 (in AC1, between the five kinds of run), the hint "The slot is invisible", and T96's § 7 note (a CLI retries `run_limit_reached`).
2. **Each start takes the imported secrets** (`live.ts:256`). Every start and restart is the world's `start()` (`composed-world.ts:316–325`, the key set again at :318). That goes into "The fixture runs", the AC1 to AC4 set-up, a hint, and T96's § 7 note.
3. **A coding run needs its test command.** Checked at 80bf339a:
   - the coding definition's plan holds `tests-pass` with `TEST_COMMAND_KIND` (`coding.ts:153–154`), and `verify.stopOn: ["tests-pass"]` (:193);
   - `definitionComponents` throws for a plan with that kind and no validator filler, `config_invalid` at `["fillers","validator"]` (`assembly.ts:207–211`; `task.ts:44–46`); nothing on the start path catches it, so the Session answers `outcome-unknown` (`handler_fault`, `kernel/src/engine.ts:244–247`), the launch's slot (`composed-engine.ts:731`) is never released and the run's broker (`composed-run.ts:536`) is never closed;
   - the composed run builds the filler only from `request.verification` (`composed-run.ts:816`, `:1165`, `:1184–1192`, `:1255`);
   - `buildRun`'s assembly (`:1261–1266`) runs inside `startRun` before `kernel.start` (`:555–559`, `:575`), so no run is created.

   `bindCodingTask`'s `config_invalid` at `["config"]` (`task.ts:111`) is the onboarding's own refusal, before any start; the `sdk` refusal is the layer under it. Its effects:
   - deliverable 4's first bullet;
   - AC4's recast mutant;
   - "The fixture runs";
   - the security table;
   - a hint;
   - T96's note and § 7.

   The binding is asked at every start, resume and sweep (`composed-engine.ts:602–603`, `:619`, `:642`, `:669`, `:742`), with `operation` on a start only (`:113–120`). So the wrapper passes every other launch through, T95a.1's parked runs among them, and a resume of an onboarded run needs the same `verification` (deliverable 4's second bullet; left to ADR-372).

**Two further facts of the landed world** shape the fixture runs:
- Its answers are text only (`answer`, :136–164).
- `testkit`'s fake exec runs no program but `echo` and answers any other with exit 127 (`fakes.ts:452`), and its workspace is in memory (`:457–460`). So no verified run has completed through the reference agent, and the diff run's writes never reach the on-disk workspace.
- The probe is fixed at `full` (:205), and the user policy holds only the `secret.use` grant (:266–281).

The contract names four extensions of the world for these, each priced.

## 4. The re-pricing

**At the earlier prices,** the parts are re-priced from 795 to 850, for what T95a.1's world as landed does not give:
- **Part 1's support:** 55 → 85, adding a tool-use answer for the write, edit and shell effects, and the `CHECK` program for a completed verified run. The 55 priced at T95's close assumed a world with these.
- **Part 3:** 205 → 215, adding the world's options for the probe's level and the egress rules.
- **Part 4:** 125 → 140:
  - the wrapper 10 → 15, for its pass-through, keyed by the launch;
  - the test 60 → 70, for the pass-through case and the dropped binding's refusal.

No price falls: T95's close already priced this ticket over T95a's world (its 55 was on top of it).

| part | earlier | 2.2 times | 2.8 times |
|---|---|---|---|
| 1, the session view | 285 | 627 | 798 |
| 2, the diff view | 210 | 462 | 588 |
| 3, the install summary | 215 | 473 | 602 |
| 4, the onboarding | 140 | 308 | 392 |
| **T95b** | **850** | **1,870** | **2,380** |

- **The 2.1 column is dropped.** The START names 2.2 and 2.8, as T95a.1's contract did.
- **The evidence:**
  - T95a's D1 landed at about 2.84 times (866 against 305; chain notes, T95a).
  - T95a.1 landed at about 1.54 times over the whole (671 against 435), its world at about 1.64 times (426 against 260) and its cases at about 1.44 times (238 against 165; `docs/build/pr/T95a.1.md` § Size).
  - At 1.54 times this ticket is about 1,309; at T95's 1.53 to 2.02, about 1,301 to 1,717.
- **The checkpoint** covers parts 1 and 4: about 425, about 935 at 2.2 times, about 1,190 at 2.8 times.
  - **Stop past about 1,006** (2,012 × 935 / 1,870; equally 2,012 × 425 / 850, since the ratio does not depend on the factor). The final text's figure was 962.
  - **It reads the ratio directly.** The checkpoint is half the whole, so a measured count above 1,006 means its parts ran above about 2.37 times.
  - **At 2.8 times** the checkpoint would measure about 1,190 and stop, so the coordinator's named move would follow. At 2.2 or below, it passes.
- **The named move** is unchanged: the install summary, to T95c.
  - With it, T95b is about 635 (about 1,397 at 2.2 times, about 1,778 at 2.8 times).
  - T95c is about 670 (about 1,474, about 1,876), from its own 455 (about 1,001, about 1,274) plus 215.
  - Both are under about 2,012 at 2.8 times.
- **No merge:** T95b and T95c together are 1,305 earlier, about 2,871 at 2.2 times.

## 5. T95c's renumbering and its D-T95-1 flip, as they now stand

T95c's final files: `096c_T95c__packaging-and-release-admission.md` `0b90f27c…` and `ledger-lines.md` `2ab60319…`, read for this list only. T95a.1's insert notes, § 4, say "at every occurrence". The full list at these hashes follows.
- **T95c's own ADR, ADR-372 → ADR-373:**
  - contract :24, :68, :80, :100, :102, :138, :139, :156 (§ 4 listed :68, :80, :100, :138);
  - ledger lines :22, :28 (twice), :47, :57, :63, :89, :94 (three times), :102 (twice) and :132 (§ 4 listed all but :132).
- **T95b's ADR, ADR-371 → ADR-372,** at contract :16 and :37. Each then reads ADR-370 (T95a's), ADR-371 (T95a.1's) and ADR-372 (T95b's).
- **T95a → T95a.1:**
  - the fixture backend's owner (contract :73) and "T95a's world" (:133);
  - "From T95a: the composed world's fixture backend" (:136), new beyond § 4;
  - Depends on (:5), the contracts read (:37), the BUILD_INDEX rows read (:50), Out of scope (:85) and "confirmed at their closes" (:134), each to name T95a.1 beside T95a.
- **The D-T95-1 flip** (ledger lines :94):
  - it accounts for T95a.1 (ADR-371: the composed world and the resume and unpark runs) and T95b (ADR-372) beside T95a (ADR-370) and T95c (ADR-373);
  - among the legs it lists D-T95a.1-1 in place of D-T95a-2, with D-T95b-1 to D-T95b-3;
  - if T95b's named move is taken, D-T95b-3 is T95c's row (D-T95c-2 expected).
- **New from this revision:**
  - T95c is inserted at T95b's close (chain tip `stevenvitali/heniochos-spec1-t95b`);
  - its unenforceable-sandbox case can use the probe-level option T95b adds;
  - any T95c case that starts a composed run keeps findings 1 to 3.

## 6. The PHASE LOG line's byte count

UTF-8, newline excluded. "Filled" puts in:
- `2026-12-10` for `<date>`;
- `80bf339` for `<base>`;
- `stevenvitali/heniochos-spec1-t95a-1` for `<chainTip>`;
- `2` for `<rounds>`.

| line | as written | filled | limit |
|---|---|---|---|
| T95b `inserted` | 1,788 | 1,811 | 2,048 |

## 7. The validator's run

The validator ran once, in the foreground: `check-build-memory.sh` in tree mode.
- **The tree:** a fresh `git -C /Users/stevenvitali/Heniochos archive 80bf339a…` copy under the scratch directory.
- **The environment:** TMPDIR in scratch, a `mktemp` shim first on PATH giving every call a full template in scratch, and `--json` into scratch.
- **What was placed** before the run:
  - the contract;
  - the chain row after T95a.1's `96a` row;
  - the Plan extensions line at the manifest's end;
  - `nextTicket` T95b and `updatedAt`;
  - the PHASE LOG line after T95a.1's `done` line;
  - T96's note after its line 92;
  - D-T95-1's and D-T93a-2's insert notes before each row's closing ` |`.
- **The placeholders were filled:** with 2026-12-10T04:18:15Z, 2026-12-10, `80bf339`, the t95a-1 chain tip and 2 rounds.

**Result:** exit 0, no violations, 115 warnings. 112 are the accepted lines, every one present. The other three are § 6's reqindex lines on `096b_T95b__session-diff-and-install-views.md` (REQ-DX-311, REQ-DX-312 and REQ-DX-332). Nothing else appeared: no transient `nextTicket` warning this time.

## 8. Points for the coordinator

1. **D-T93a-2 takes a note at this insert** (§ 5.1; new). Its 2026-12-09T17:44:44Z note says T95b is "after T95a" and "inserted at T95a's close". T95a.1's insert noted only D-T95-1 with the new place. The note brings the row up to date; its onboarding half is unchanged and matches deliverable 4. If you prefer no note, drop § 5.1's second block and the words "and D-T93a-2" in § 2 and § 3.2. The PHASE LOG line then shortens.
2. **The checkpoint straddles the factors.** At 2.2 times the whole fits (about 1,870); at 2.8 times it does not (about 2,380). The checkpoint, at half the whole, stops past about 1,006. That is a measured ratio above about 2.37 on parts 1 and 4, so the move is taken on evidence.
   - **The alternative:** take the named move now. T95b would be about 1,778 and T95c about 1,876 at 2.8 times, both under, at the cost of the views' and the summary's split being fixed before any measure.
   - **I recommend the checkpoint,** since T95a.1 landed at 1.54 times over the whole.
3. **The world's extensions are this ticket's** (four, named in the contract). They change `test/composed-world.ts`, T95a.1's file, by options only. T95a.1's `test/resume.test.ts` must stay green, which AC4's pass-through case already requires.
4. **The completed verified run is new ground.** No reference-agent test has run the task's test command. The contract asks for it first, inside the checkpoint, under the existing rule that a change outside `reference-agent` is a stop with the smallest change named.

## 9. Evidence

Read at 80bf339a, one file at a time:
- **`reference-agent`:**
  - `package.json`;
  - `src/engine.ts`, `src/commands.ts`, `src/call-map.ts`, `src/flows.ts` and `src/index.ts`;
  - `test/composed-world.ts`, `test/support.ts`, `test/flow-support.ts`, `test/resume.test.ts` and `test/scan.test.ts`.
- **`sdk`:**
  - `src/defaults/composed-run.ts`, `composed-engine.ts`, `assembly.ts`, `coding.ts` and `task.ts`;
  - `live.ts` (by grep).
- **`testkit`:** `src/fakes.ts`.
- **The ADRs:** ADR-371, and T95a.1's contract.
- **The records:**
  - `docs/build/runs/T95a.1.md` and `docs/build/pr/T95a.1.md`;
  - the LEDGER's CURRENT STATE and PHASE LOG tail;
  - the manifest's rows 96 to 97, its index lines and its Plan extensions tail;
  - DEFERRALS' D-T95-1 and D-T93a-2 in full;
  - T96's notes (:88–92) and T95's split note (:146–151);
  - the leg tickets' rows: T101 :26, :28; T103 :28; T104 :28, :42.
- **The trees:** tree-id comparisons by `git ls-tree` between 71e86025 and 80bf339a.
