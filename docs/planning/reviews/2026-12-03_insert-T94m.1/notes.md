# T94m.1 — drafter's notes

I drafted from 2026-12-02T16:26:40Z, reading at 5643d99a (T94l's insert commit on T94k.3's close, 6d43787) with `git show`, `ls-tree` and `grep`, one file at a time, under the coordinator's START `docs/planning/work/_coordinator/2026-12-02-T94m.1-drafter-start.txt` (SHA256 `7bf375b9…5dee`, re-hashed before it was read; it matched). Line numbers below are 5643d99a's unless a file is named as a work file.

## 1. Inputs, re-hashed

Every work file was re-hashed before it was read, and each matched its START SHA256:
- T94m's notes `99941b7e…ca7c` (§§ 11 and 12 in full, § 11.4 the base); its contract `c6d62f3a…70e1aa4`; its ledger lines `4ea83265…57d1` (§ 8, and §§ 5 and 6 for what its insert already places); its reviews 1 `e6385be1…618e` and 2 `0379afc9…0c2a`; its round-2 draft `d794ef01…441f` (deliverables 7 and 8, AC6 and AC7);
- T94l's round-2 draft `1f5d62b0…f518` (deliverables 7 to 9, AC6 to AC8); T94l's review 2 `f1dfb1bc…b6b6` (findings 1, 5 and 10, and L:R1, L:R3 and L:R5);
- the coordinator's worker ruling 1 for T94l `f3a9d195…5455`, and rulings 0 `6b660430…6e2f`, 1 `2ac3ebed…2792`, 2 `e9451b71…90ad`, 3 `c4ce7420…3496` and 4 `3d8608b1…c6ff` for T94m;
- T94n's draft `f8eecd54…4fea`, for the seams only;
- the chain notes `32d0a60e…5b91` (T46, T50, T71, T83, T84, T94 to T94k.3, and "Records");
- `BUILD/tools/accepted-warnings.txt` `6080238c…7ac6`, 66 lines.

Read at 5643d99a: T94l's committed contract in full; T94c's contract (deliverable 6) and run ledger (its D6 lines); T94k.3's contract (for form); ADR-136, ADR-189, ADR-190, ADR-241, ADR-243, ADR-277, ADR-278, ADR-297, ADR-299, ADR-301 (decisions 7 and 13), ADR-305, ADR-307, ADR-311, ADR-312 and ADR-323, at the decisions cited; D-T50-4, D-T84-5 and D-T94-1 with every note; the manifest's invariants, operating rules, rows 95 to 96, the index rows cited, and `## Plan extensions`; LEDGER's CURRENT STATE and PHASE LOG tail; the code § Load names; S4:908–925 and :996–1011; the spec rows cited; T107's contract; the template and decompose-spec's Phase 3.

## 2. The choices

1. **Six deliverables and two ADRs.** The custody facts (deliverables 1 to 3, one ADR across `contracts`, `keystore`, `ledger` and `sdk`) and D-T84-5's ports (deliverables 4 to 6, one `sdk` ADR). Two ADRs keep the conditional cut clean: the second moves to T94o whole.
2. **The recorder wraps custody's start** (`roles.ts:241–267`), not `buildRun`. Every caller of the five operations reads a port the start makes: the `keystore()` field (`live.ts:250–253`), the store's provider (`live.ts:194`) and, through the engine plane's custody input, T94l's governance. It reads the store from the role slots at call time, since custody starts before the store. It adds no `CustodyKeystore` member.
3. **Commit, then answer, with refusals before custody is called** where a fact could not commit (no store started; a held store, but for a restore), and serialized commits. START's "no custody fact is lost" rests on these, and on the read-back below.
4. **The order inside `destroy`, settled from the code** (§ 3, row 5). Governance's retry skips a scope its index reads erased (`governance.ts:671–675`), so the custody facts must commit before the inner `record`'s `ledger.erasure.applied`. § 11.4 left this to the ADR; the code decides it.
5. **Duplicates by read-back.** A repeated destroy answers the same receipt (`custody.ts:860–870`), so only the stream can tell a first record from a repeat.
6. **`by`'s source, narrowed from the code:** the receipt's freeze record (`custody.ts:142–143`), whose `data.erase.frozen` body names its principal (`bodies.ts:585–596`). The ADR still names it, for REC.2.
7. **The held store's lane** (deliverable 3; Point 1). A held store admits only its hold lane (`sqlite.ts:505–511, :574–577`), and the restore port runs only in hold (`governance.ts:938–952`). So § 11.4's restored-store case could not pass as designed: the recorder's commit would be refused `recovery_hold`, and so every restore and every hold. Form (b), drafted, is a narrow `ledger` change; form (a) needs none (§ 6).
8. **`authorize` over the guarded identity.** At C0 the identity answers `method_not_found` (the `data` namespace is in no `PRINCIPAL_METHODS` row, `identity.ts:343–354`) before its ceiling check, so § 11.4's "`method_not_found` or `forbidden`" is `method_not_found`. `releaseHold` answers `hold_missing` before it asks (`governance.ts:1026–1030`), and production records no hold, so no release is reachable at C0.
9. **The ports bind only for a restored store given the input,** so a fresh store's `holdRestored` keeps T94l's `seam_missing`, and T94l's surface case changes only where a request carries a current session.
10. **The test-only identity** rides `engineWorld`'s identity wrapper (`engine-support.ts:74–80`), the one T94k.2 uses for another principal, and extends T94l's erase-half stand-in if T94l lands one.
11. **One amendment note, on T94's contract** (§ 7). T94m's L:a list misses T94's note of 2026-12-01 (:117).
12. **DEFERRALS notes carry only what T94m's insert notes do not** (T94k.3's insert precedent: no note where an earlier insert already routed the row).

## 3. The binding table

| # | row or id | what it asks | the seam | the evidence at 5643d99a |
|---|---|---|---|---|
| 1 | D-T50-4, the kinds | "registers the `keystore.*` bodies" | `contracts` group registered last, `./authority` exports with admission entries; five `kind-fields.json` entries; `keystore` records module | `registry.ts:349, :351–354` (`versions: "unknown"`); no `kind-fields.json` entry; T94c's form: its run ledger's D6 line (`sandboxRecordSources`, registered last; exports from `./compute` with admission records), ADR-301 decision 7, `sandbox/src/records.ts:18–84`; `schemas.ts:154–218`; `kind-fields.json:2, :88–89` |
| 2 | D-T50-4, the recorder | "the composition binds custody's records … appends them on the custody stream" | `sdk` wrap at custody's start | `roles.ts:61–72, :208–288, :241–267`; `live.ts:194, :250–253`; `composed-engine.ts:137`; `keystore.ts:140–146, :149–163, :184, :188–190, :192` |
| 3 | D-T50-4, the stream | the custody stream | one control stream of the store's scope, `scopeJournal` under producer `keystore` | `system.ts:27–53`; `ledger.ts:713–720` (`system_kind_required`, `system_stream_only`); `journal.ts:1–20`; `run/seams.ts:80–88`; S4:996 |
| 4 | D-T50-4, `by` | S4's `by` (S4:1001) | the receipt's freeze record | `custody.ts:137–154`; `bodies.ts:585–596` |
| 5 | D-T50-4, the erase's order | the receipt recorded before custody answers (its how-to-verify) | the facts inside the evidence's `record`, before the inner one | `keystore.ts:552–571`; `governance.ts:671–675, :679–705`; `custody.ts:838–885` |
| 6 | D-T50-4, the restore's fact | `keystore.restore.applied` (S4:1004) | `ledger`'s hold lane (Point 1) | `sqlite.ts:25–30, :83–85, :505–523, :574–577`; `governance.ts:938–952`; ADR-278, "The one exempt lane" |
| 7 | D-T50-4, `erasureBody` | keystore's `erasureAppliedBody` bound | T94l's, not here | D-T50-4's note of 2026-12-02; T94l's deliverable 4 |
| 8 | D-T84-5, `authorize` | "binds `GovernanceDeps.authorize` to T31's identity for `data.policy`" | the engine's guarded identity | `retention.ts:146–154`; `governance.ts:191, :440–450, :907–928, :944–947, :1031–1034`; `composed-engine.ts:283–296`; `vocabulary.ts:267–283, :286–295`; `identity.ts:93–96, :273–288, :337–354`; worker ruling 1 for T94l |
| 9 | D-T84-5, restore ports | `credentials`, `source`, `journal` | one `LiveCoreDeps` input; `credentials` through the recorder's port | `governance.ts:158–169, :195, :929–1022`; `keystore.ts:157–162, :643–655`; `custody.ts:1021–`; `sqlite.ts:614, :1030–`; `live.ts:79–87` |
| 10 | D-T84-5, the gate | the gate before every resume | met by T94f and T94h | D-T84-5's notes of 2026-12-01; `retention.ts:413–428` |
| 11 | D-T94-1 | each insert notes its items | a dated note, no flip | the row's notes to T94l's insert |
| 12 | REQ-DX-110 | the part | stamped, form A | manifest index :694 (`T94`) |
| 13 | REQ-PLAT-530, -312 | bound | the facts' bodies and the restore | index :1988, :1911 (`T50`); spec:2568, :4681 |
| 14 | REQ-PLAT-514, -524, -525 | bound | the ports, `authorize` | index :1972, :1982, :1983 (`T84`); spec:2558, :2562, :2563 |
| 15 | REQ-PLAT-505 | bound | the closed registry's refusal | index :1963 (`T31`); spec:2554 |
| 16 | the census (T94k.3) | no entry, a member joins the stand-in, priced per run | none: the world's stand-in bypasses custody's start | `census-world.ts:216–245, :612–615`; ADR-323 decisions 8 and 9 |
| 17 | T94l's surface case | not flipped | re-run; a session-carrying request changes code | T94l's deliverable 6; `governance.ts:440–450, :938–942` |
| 18 | T94l's erase case | records custody facts | re-run through the scope's port | T94l's deliverable 4; T94l's review 2, L:R5 |

## 4. START's points, answered

- **Its place:** `T94m.1`, `095m_T94m.1__custody-facts-and-retention-ports.md`, chain row `95m` after T94m's, before 96; depends on T94 to T94m; branch `stevenvitali/heniochos-spec1-t94m-1` (the PHASE LOG line).
- **The custody facts:** deliverables 1 and 2, in T94c's form, on a control stream; the recorder wraps `keystore()` and every `scoped` port; the restore port's `keystore.restore.applied` is the recorder's (deliverables 3 and 5).
- **D-T84-5's ports in worker ruling 1's form:** deliverables 4 to 6. The guarded identity refuses a closed, stale, other-principal or under-ceiling session before any record: a closed one `not_authenticated` (`composed-engine.ts:283–294`), and every C0 session `method_not_found` before its ceiling is read (`identity.ts:343–354`). Production refuses every policy change, with a case and its mutant. The bindings are proven under a test-only identity in test support. T94l's refusals are not flipped. The ports bind for a restored store through keystore's `backup.restore`.
- **The `contracts` change is additive:** one new group registered after `grantsBoundRevisionSources` (`schemas.ts:154–218`), types under `./authority`, no existing constant or schema changed. T94c (0.35.0's other change aside), T94d, T94e and T94f each added such a group with `contracts` moving additively (0.35.1 to 0.35.3; chain notes). If the gate sizes it breaking, the worker stops for the operator.
- **The census:** no shipped cell gains a component, no `RunEnv` seam, no keystore port member, and no per-run cost (§ 3, row 16). § 11.4's "the census world's custody stand-in … is wrapped too" was wrong: the stand-in is handed to the run directly, so it is never wrapped, and the census is unchanged either way.
- **Security, each with a failing case:**
  - no policy change authorized at C0 in production: deliverable 4's production case, and the mutant whose `authorize` answers the principal;
  - no restore applies without its fact: no restore's answer, and so no hold, names a generation without its committed fact (deliverables 3 and 5), with the answer-first port mutant and the held-store pre-check mutant. The custody restore itself can apply before a refused commit; its generation is then never answered, and a retry's supersedes it (ADR-190). The contract says this rather than overclaim;
  - no custody fact lost or recorded twice: the read-back mutant (twice), the commit-after-`record` mutant (lost on a retry), and the held-store pre-check mutant (a ratchet with no fact);
  - no test-only identity reaches a production default: deliverable 6 (no `src/` import, T94b's scan, the export classes), and deliverable 4's production cases run without it.
- **The size:** § 5. **The versions:** `contracts` 0.35.3 and `keystore` 0.2.1, each a 0.x patch; `ledger` a patch from T94l's 0.17.1; `sdk` a pre-1.0 major for its input member, approved.
- **The requirement index:** form A; REQ-DX-110 stamped; six ids bound, not stamped (§ 3, rows 13 to 15). The accepted-warning line is ledger lines § 7.
- **Host safety:** deliverable 7: no provider or network; per-test roots; `kek-file` under the test's root; children killed only by their own test; no real `sandbox-exec`.
- **The body sections:** layered ACs, the universal phase-gate AC and the style-gate clause (AC10), as T94k.3's contract carries them.

## 5. The size, by file

On the coordinator's prices (an `sdk` case about 46, a part's case about 40, source about 1.975 times its plan):

| file | source plan | × 1.975 | cases | case lines | total |
|---|---|---|---|---|---|
| `contracts` (the group, its registration, exports and admission entries) | 75 | 148 | — | — | about 150 |
| `tooling/registry/kind-fields.json` | — | — | — | — | about 5 |
| `keystore` (the records module) | 40 | 79 | 1 part | 40 | about 120 |
| `ledger` (`sqlite.ts`'s lane) | 10 | 20 | 1 part | 40 | about 60 |
| `sdk` `src/defaults/` (the recorder 85, `authorize` 15, the ports and the input 30) | 130 | 257 | — | — | about 255 |
| `sdk` tests (deliverables 2 to 5) | — | — | 19 `sdk` | 874 | about 875 |
| T94l's two re-run cases' added and changed assertions | — | — | — | — | about 35 |
| the test-only identity and the scan | — | — | — | — | about 30 |
| **T94m.1** | | | | | **about 1,530** |

The nineteen `sdk` cases: deliverable 2's eight (the five operations, the answer-first mutant, once each with a repeat, the read-back mutant, the refusals, the refused commit's retry, the order mutant, the bodies' scan); deliverable 3's two (the held restore and refusal, the pre-check mutant); deliverable 4's three (production, the always-allow mutant, the test-only identity); deliverable 5's six (the hold, the refused commit, the answer-first port mutant, the release, the resume, production's hold).

By deliverable: 1 about 275; 2 about 560; 3 about 150; 4 about 180; 5 about 335; 6 to 8 about 30. At 2% under to 16% over, it lands near 1,500 to 1,775, at about 87% of the read budget at the middle, so no cut is taken before review.

**Against § 11.4's 1,025:** START's four security checks each want a case that fails without them, which adds five mutant cases; the held store needs `ledger`'s lane and two cases; and the restored-store world takes six cases where § 11.4 priced four.

**The conditional plan-check cut:** deliverables 4 to 6, about 540, to T94o (`sdk`-only). No further cut keeps every security case, so past it the coordinator rules.

## 6. Points for the coordinator

1. **The held store's lane** (deliverable 3). It needs a ruling before review, since form (b) changes `ledger`, outside the seam START names (`contracts`, `keystore`, `kind-fields.json`, `sdk`).
   - **The finding.** A restored SQLite store is held until its recorded release and admits only its own system stream's hold and release records (`sqlite.ts:25–30, :83–85, :505–511, :574–577`; ADR-278). `holdRestored` calls `credentials` only on a held store (`governance.ts:938–952`). The custody kinds take no system stream (`ledger.ts:713–720`). So `keystore.restore.applied` cannot commit before the restore answers, and § 11.4's case ("a restored store records its recovery hold … and `keystore.restore.applied` is recorded") cannot pass: the commit is refused `recovery_hold`, so the port answers a refusal and no hold is ever recorded.
   - **Form (b), drafted.** The lane also admits a commit whose every write is a `keystore.restore.applied` on a control stream of the store's own scope; everything else stays refused. About 60 lines (`sqlite.ts` about 20, one `ledger` case), a `ledger` patch with no API change and no peer range move, amending ADR-278. It keeps commit-then-answer for all five operations, so START's "no restore applies without its fact" holds as stated.
   - **Form (a), no part change.** The recorder lets a restore through on a held store without committing; T84's hold record, which names the regenerated generation (`governance.ts:1003`), stands for it; and the recorder commits `keystore.restore.applied` once the store admits writes after the release, reading the generation back from the hold record so a restart loses nothing. About 160 lines in `sdk` (a commit hook on the release and a start-time catch-up), and the fact is deferred, not committed before the answer, for REC.2.
   - **Under form (a),** deliverable 3 reads as the deferral, AC3 follows, `ledger` leaves the seam, and the lines that say so are marked in the ledger lines (§§ 1 to 3, 6.2).
2. **The C0 consequence for LV-08.** At C0, production refuses every policy change and the hold, so no release is reachable and a restored store stays held on the composed host.
   - T107's AC3 ("a restore into a fresh installation") and AC4 (HOST-08a's "authorized finite override", `leg-corrections.csv` line 24) cannot be met on the composed host at C0. REQ-PLAT-514's and REQ-PLAT-525's GATE-LIVE-0 HOST legs read on them.
   - T107's contract names neither T94l nor T94m, so this insert places no note on it. It belongs with worker ruling 1 for T94l's C1 item, for the operator's knowledge.
3. **T94's contract was missed** by T94m's L:a. Its note of 2026-12-01 (:117) still gives T94l D-T84-5's ports and T94m the custody facts, and nothing re-points it, so it takes ledger lines 5.1 here.

**Stops:** none. The `contracts` change is additive by its form.

## 7. The amendment notes' grep

At 5643d99a, committed contract text naming T94m for the custody facts, or T94l or T94m for D-T84-5's ports:
- **T94** :117 (its note of 2026-12-01): uncovered, so 5.1 here;
- **T94e** :369; **T94f** :46, :213, :491, :528, :529 and its note :778; **T94g** :320; **T94g.1** :225; **T94h** :18, :92, :285, :430, :462 and its note :478; **T94i** :228; **T94j** :32, :405; **T94j.1** :33, :323; **T94k** :35, :236; **T94k.1** :22, :271; **T94k.2** :19, :253; **T94k.3** :18, :216; **T94l** :22, :23, :45, :89, :135, :157, :170, :202, :213, :250, :264, :278, :326, :344, :347, :386; **T95**'s note :120: each covered by T94m's insert note 5.3, placed once per contract, whose "Where this contract or its notes name T94m for those, read T94m.1" also reaches the lines L:a does not list (T94h :18, :430; T94l :23). T94f's and T94h's lines naming T94l for the ports were re-pointed to T94m by T94l's insert (L:R3), and 5.3 re-points them on;
- T94l.1's contract, committed at T94l's close, takes 5.3 too (T94m's ledger lines § 5).

No other committed contract names T94l or T94m for these items. T107's names neither (Point 2).

## 8. The validator dry run, and the lengths

**How it ran.** One run, in the foreground, on a fresh `git archive 5643d99a` copy in `/usr/bin/mktemp -d "<scratch>/T94m.1-draft/X.XXXXXX"`, with TMPDIR, `--json` and a `mktemp` shim for the template-less calls all inside the scratch directory. Disk: 19 GiB free. The fills were stamped with the clock's time (2026-12-02T16:38:20Z). The copy held:
- stub rows for T94l.1 (`095l_T94l.1__flow-facts-and-secret-use.md`) directly after T94l's row and T94m (`095m_T94m__lease-gate-and-turn-interrupt.md`) after it, each with T94c's committed contract renamed as its stub, and this contract and its row after T94m's;
- the filled `## Plan extensions` line (`two` rounds) and PHASE LOG line (base `abcdef1`, chain tip `stevenvitali/heniochos-spec1-t94m`, `two` rounds);
- the CURRENT STATE edit (`nextTicket: T94l` to `T94m.1` at 5643d99a, and `updatedAt`);
- note 5.1 at the end of T94's contract;
- DEFERRALS notes 6.1 to 6.3 at the end of D-T94-1's, D-T50-4's and D-T84-5's status cells, with `<lane ruling>` filled as "the coordinator's ruling on Point 1".

**The result** (at 2026-12-02T16:39:26Z): exit 0, no violations, and 70 warnings:
- the coordinator's 66 accepted lines, all present;
- T94m.1's `reqindex` line, byte-equal to ledger lines § 7;
- the two stubs' `reqindex` lines (`095l_T94l.1__…` and `095m_T94m__…`), which are T94l.1's and T94m's own;
- `~ ledger: LEDGER nextTicket 'T94m.1' is not the lowest chain row that has not landed ('T94l'; …)`, from the unlanded rows.

No other warning. After the run, three wording edits went into the contract (deliverable 5's production `holdRestored` with the input unset or given, its test, and AC5's matching clause); they change no header, section, AC layer or stamped id. The grammar accepted a second `095m` row after T94m's. Every DEFERRALS note parsed, and none holds a `|`. The copy was deleted at 2026-12-02T16:39:46Z.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,501 bytes as written, and 1,524 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94m` and `two`. Both are under 2,048;
- the chain row 992; the `## Plan extensions` line 3,247 as written, 3,260 filled;
- note 5.1: 825 as written, 843 filled;
- DEFERRALS notes 6.1 to 6.3: 325, 377 and 365 as written; 329, 403 and 369 filled.

## 9. Host safety and writes

- Written: only `inserts/T94m.1/` (this contract, the ledger lines and these notes) and `scratchpad/T94m.1-draft/` (the `mktemp` shim, one apply script, the archive copy, the validator's report and temp files), deleted at 2026-12-02T16:40:38Z.
- Nothing was written to another insert's directory, `/tmp`, the system temp directory or the scratchpad root. No `.env`, `local-only-docs/` or term list was opened. No network, build, test or install was run, and no git command touched the build worktree.

## 10. Revision 1 (the coordinator's ruling 1 for T94m.1: review round 1 applied)

I revised from 2026-12-02T17:10:25Z, reading at a4cf3c4 (T94l's close; PR #137; ADR-324, ADR-325), one file at a time. Sections 1 to 9 record the first draft at 5643d99a; this section records what changed.

### 10.1 The inputs, re-hashed

Each was re-hashed before it was read, and each matched: ruling 1 for T94m.1, `9a9d94d6…53fa`, and review 1, `4f5cc27a…f7b4`. Ruling 0 for T94m.1 was not given to me to read. Its path, SHA256 and points come from the review's LD1, L:5.2 and L:6.2 and from ruling 1, point 3, and the drafts cite it as those give it.

### 10.2 The spot-checks at a4cf3c4

Before using the review's new citations, I read each at a4cf3c4, and each held:
- `engine-governance.ts`: `GovernanceInputs` (:50–70), `engineGovernance` (:91–209), its `createGovernance` deps with no `authorize` or `restore` (:93–104) and `keystore: (s) => i.custody.scoped(s)` (:94), the serial wrapper over five calls (:106–152), and the erase `authorize` (:171–198);
- `composed-engine.ts`: the custody input with `scoped` (:145), `exports` (:156), the guarded identity (:295–311), `serially` (:348–354), the owner index (:358–370), the run's exit retiring its port through `serially` (:441–456), and `engineGovernance`'s call (:628–642, `custody` :631);
- `live.ts`: `LiveCoreDeps` (:81–94) with `exports` (:88–93), the store's provider (:206), the engine plane's inputs (:208–222) and the `keystore()` field (:269–272); `roles.ts`: `CustodyStart` (:61–72), `custodyPort` (:210–290), its ports (:243–268), its slot (:269) and `kek-file` (:217);
- `governance.ts`: each token-map anchor (`RestorePorts` :160, `GovernanceDeps` :178, `authorize` :193, `restore` :197, the authority :525–535, `erase` :740, its skip :756, its evidence :764 and `destroy` :780–790, `override` :992, `restrict` :1001, `holdRestored` :1014 with its port check :1023–1027, its authority :1029, `credentials` :1036 and the generation :1088, and `releaseHold` :1108 with `hold_missing` :1114, its authority :1116 and its refusals :1122, :1125);
- `identity.ts:232–240` (a client-built copy refused `not_authenticated`); `keystore.ts:562–567` (`ratchet_pending` before `record`); `sqlite.ts:493–498` (`keyOf`) and :730–731 (the commit's lane check); `ledger.ts:1022–1035` (the ciphertext rule);
- `test/erasure-support.ts:13–54` (`erasingIdentity`); `test/engine-erasure.test.ts:33–36`; `test/engine-governance.test.ts` (erase cases from :41, the surface case :115–155, its client-built session :137 and its refusals :149–153); `test/engine-support.ts:75–76, :82`; `test/live-support.ts:35, :40`; `test/governance-support.ts`, 96 lines;
- ADR-324 decision 3 and ADR-325 decisions 1, 2, 5 and 8, with ADR-325's revisit trigger; D-T50-4's, D-T84-5's and D-T94-1's notes from T94l's close, which notes 5.1 and 6.1 to 6.3 do not repeat; LEDGER's CURRENT STATE (`nextTicket: T95`, `updatedAt: 2026-12-02T16:31:26Z`);
- the versions: `sdk` 0.13.0, `ledger` 0.17.1, `contracts` 0.35.3 and `keystore` 0.2.1.

Unchanged since 5643d99a, so their cites stand: `retention.ts`, `system.ts`, `journal.ts`, `ledger.ts`, `sqlite.ts`, `keystore.ts`, `custody.ts`, `schemas.ts`, `vocabulary.ts`, `identity.ts`, `kind-fields.json`, `registry.ts`, `census-world.ts`, `restore.test.ts`, `bodies.ts`, `sources/custody.ts` and `sandbox/src/records.ts`. `engine-support.ts` and `live-support.ts` changed, and I re-read them at the cited lines (§ 10.8 records how I checked).

### 10.3 Each replacement

All of them were applied, in the ruling's order. Each old string was found exactly once, and one was then modified:
- **The fenced block:** RP, LD1, LD2, LD3, LD5, D2a to D2d, D3c to D3f, D4a, D4b, D4d, D5a, D6a, D8a, D8d, D9, N6, ANCH, N8, L:PE, L:CS, L:NO, L:5.2 and L:6.2: applied as written.
- **Finding 1:** its three substitutions and its deletion (the `erasingIdentity` line D6a supersedes): applied.
- **Finding 2:** its eight contract substitutions and three ledger-lines substitutions: applied. The four lines beginning "Under form (a)" (:18, :30, :40, :86) were deleted.
- **Finding 3:** its two contract and two ledger-lines substitutions: applied.
- **Finding 7:** the Plan extensions line's "re-cited at" and AC9's ADR count: applied. Its CURRENT STATE and REC.2 items are the block's L:CS and D9.
- **The token map:** all 35 entries, over every remaining occurrence: 48 replacements, none left at a 5643d99a line. Two mentions of 5643d99a stay, both history: T94m's re-price at 5643d99a, in the Goal and in "Why this is an insert".
- **N8, modified:** applied as written, then restated by ruling 1, point 5. "lands near 1,500 to 1,775" now reads "on its first figure", and the restated range follows: near 1,580 to 1,870, or about 1,835 at T94l's 14% overrun.

### 10.4 What changed beyond the review, for consistency

1. **Deliverable 4's `authorize` takes T94l's erase `authorize` form** (`engine-governance.ts:171–198`). It asks the identity, checks the session's current generation in the identity's records, and checks a restriction's scope against the owner index, or the ADR says why not. Its test and AC4 add a stale session. This meets START's "a closed, stale, other-principal or under-ceiling session is refused before any record" in ADR-325's landed form.
2. **AC2** names the concurrent repeat, both read-back mutants and the recorder's own queue (finding 4; ruling 1, point 2).
3. **AC9's custody ADR** records the serialized step and a `ratchet_pending` destroy's facts on its repeat (findings 4 and 6).
4. **Deliverable 3's tests** name the restored-store world, built there and reused by deliverable 5. The checkpoint's arithmetic puts it in deliverables 1 to 3.
5. **The Notes:** the ADR consumers' "(Point 2)" reads ruling 0's point 2. The Ruled list gains rulings 0 and 1 for T94m.1. Settled item 5 reads "every policy change and the hold, so no release is reachable", and the ruled points' item 1 reads form (b) taken.
6. **Load** gains ruling 1 for T94m.1 and review 1, by path and SHA256.
7. **The size, the checkpoint and the cut's interim** (ruling 1, point 5; § 10.5).
8. **The ledger lines:**
   - the header names this revision;
   - the Plan extensions and PHASE LOG lines carry 1,610 and the checkpoint;
   - § 5's grep is re-checked at a4cf3c4;
   - § 7 and § 9 point here, and § 8's evidence is at a4cf3c4.

### 10.5 The size, restated, and the checkpoint

At the band's middle, on the coordinator's prices, about 1,610:

| deliverable | lines |
|---|---|
| 1, the kinds (`contracts` 150, `kind-fields.json` 5, `keystore` 80 and one case 40) | about 275 |
| 2, the recorder (`sdk` 170; eight cases, three mutants; T94l's erase case's assertions) | about 560 |
| 3, the held store (`ledger` 20 and one case 40; two `sdk` cases, one a mutant, 92; the restored-store world 80) | about 230 |
| 4, `authorize` (`sdk` 30; three cases, one a mutant; T94l's surface case's assertions) | about 180 |
| 5, the restore ports (`sdk` 60; six cases, one a mutant) | about 335 |
| 6 to 8 (`erasingIdentity`'s extension 25; the scan 5) | about 30 |

By file: `contracts` about 150, `kind-fields.json` 5, `keystore` 120, `ledger` 60, `sdk`'s `src/defaults/` 255, `sdk`'s nineteen new cases 875, the restored-store world 80, T94l's two re-run cases' assertions 35, and the test-only identity with the scan 30.

At 2% under to 16% over, it lands near 1,580 to 1,870, or about 1,835 at T94l's 14%.

**The checkpoint.** Deliverables 1 to 3 come to about 1,065. The trigger is about 1,210, which leaves deliverables 4 to 6 (about 540) within about 1,750. Above it, the worker commits the work so far, green, and returns PLAN-CHECK, and the coordinator rules the cut.

**The cut's interim:** governance answers `override` and `restrict` `authority_unavailable` and `holdRestored` `seam_missing`, appending nothing (`engine-governance.test.ts:149–153`).

### 10.6 The validator dry run, and the lengths

**How it ran.** One run, in the foreground, on a fresh `git archive a4cf3c4` copy in `/usr/bin/mktemp -d "<scratch>/T94m.1-draft/X.XXXXXX"`, with TMPDIR, `--json` and the `mktemp` shim all inside the scratch directory. Disk: 23 GiB free. The fills were stamped 2026-12-02T17:13:38Z. The copy held:
- stub rows for T94l.1 (`095l_T94l.1__flow-facts-and-secret-use.md`) after T94l's row and T94m (`095m_T94m__lease-gate-and-turn-interrupt.md`) after it, each with T94c's contract renamed, then this contract and its row;
- the filled Plan extensions line (base `abcdef1`, `two` rounds) and PHASE LOG line (base `abcdef1`, chain tip `stevenvitali/heniochos-spec1-t94m`, `two` rounds);
- the CURRENT STATE edit (`nextTicket: T95` to `T94m.1`, and `updatedAt`);
- notes 5.1 and 5.2 at the ends of T94's and T107's contracts;
- notes 6.1 to 6.3 at the ends of D-T94-1's, D-T50-4's and D-T84-5's status cells.

**The accepted list moved.** `BUILD/tools/accepted-warnings.txt` now holds 67 lines (SHA256 `7ab13437…ab32a`). Its first 66 hash to the pinned `6080238c…7ac6`, unchanged. Its 67th is T94l.1's `reqindex` line, which the T94l.1 stub reproduces, since the stub takes T94l.1's file name.

**The result** (at 2026-12-02T17:15:06Z): exit 0, no violations, and 70 warnings:
- the 67 accepted lines, all present (the pinned 66 and T94l.1's);
- T94m.1's `reqindex` line, byte-equal to ledger lines § 7;
- the T94m stub's `reqindex` line;
- `~ ledger: LEDGER nextTicket 'T94m.1' is not the lowest chain row that has not landed ('T94l.1'; …)`, from the unlanded rows.

No other warning. Notes 6.1 to 6.3 hold no `|` and no placeholder. The copy and the scratch directory were deleted at 2026-12-02T17:15:27Z.

**The lengths** (`wc -c`, without the newline), as written, then filled:
- the PHASE LOG line: 1,543, then 1,566, both under 2,048;
- the Plan extensions line: 3,500, then 3,514; the chain row: 992;
- notes 5.1 and 5.2: 825 and 969, then 843 and 973;
- notes 6.1 to 6.3: 325, 551 and 365, then 329, 555 and 369.

### 10.7 Points for the coordinator, and stops

1. **The accepted-warnings list** gained T94l.1's line since START pinned it (§ 10.6). The pinned 66 are its unchanged prefix, so the comparison holds.
2. **The checkpoint's headroom.** Deliverables 1 to 3 sit at about 1,065 at the middle, about 145 under the 1,210 trigger. At T94l's 14% overrun they reach about 1,215, so the PLAN-CHECK return is about even odds.

**Stops:** none. The `contracts` change is additive, and the review confirms the gate's sizing (finding 9).

### 10.8 Host safety, writes and git forms

- **Written:** only `inserts/T94m.1/` (the contract, the ledger lines and these notes; never `round-1/`) and `scratchpad/T94m.1-draft/`. The scratch directory held one replacement script, one apply script, the `mktemp` shim, the archive copy and the validator's report and temp files, and was deleted at 2026-12-02T17:15:27Z. Nothing was written to another insert's directory, `/tmp`, the system temp directory or the scratchpad root.
- **No `.env`, `local-only-docs/` or term list** was opened, and no network, build, test or install was run.
- **Git forms past `show`, `ls-tree`, `grep` and the dry run's `archive`.** This revision ran one `git cat-file -t a4cf3c4`, and nineteen read-only one-path `git diff --quiet 5643d99a a4cf3c4 -- <path>` (exit status only, § 10.2). Round 1 ended with one `git status --porcelain` in the main checkout, where git may refresh its index stat cache. None wrote a tracked file, and none touched the build worktree.

## 11. Revision 2 (the coordinator's ruling 2 for T94m.1: the pre-review revision at T94m's close)

I revised from 2026-12-02T23:28:28Z, reading at d69178a5 (T94m's close, PR #139; T94l.1 landed at 179c4f0, PR #138), one file at a time.

### 11.1 The inputs, re-hashed, and the snapshot

- **Matched:** ruling 2 for T94m.1 (`0d89f914…dc54`) and the drafts as returned (`1765ea92…`, `189f659c…`, `af6c902e…`). I snapshotted them to `round-3/` at 2026-12-02T23:28Z, read-only (mode 444), and they are byte-equal there. Also matched: the chain notes `655a757d…97cf`, `BUILD/tools/accepted-warnings.txt` `91e6d2d5…6198` (68 lines), the split's `plan.md` `daa4aeda…7b37` and `carries.md` `7669c85d…9087`, and the operator decisions `0008b1e7…45f4`.
- **The contract's pins, unmoved:** every coordinator ruling it cites; the drafter START; review 1 (`4f5cc27a…`).
- **Moved:** T94m's `notes.md` (`99941b7e…` to `73b75970…`) and `ledger-lines.md` (`4ea83265…` to `61aa6979…`), revised through T94m's rounds 4 to 6. The contract now cites committed or frozen copies, as point 6 asks:
  - § 11.4 is the committed `docs/planning/reviews/2026-12-02_insert-T94m/notes.md` (`73b75970…` at d69178a5), whose § 11.4 is byte-equal to the frozen `BUILD/inserts/T94m/round-3/notes.md` (`99941b7e…`);
  - § 8 is the frozen `BUILD/inserts/T94m/round-3/ledger-lines.md` (`4ea83265…`). The current ledger lines' § 8 adds only what this revision applies: the turn interrupt is T94m.2's, and T94n depends on T94 to T94m.2.
- **The rest of the pins:**
  - T94l's review 2 is now cited from its committed copy (`docs/planning/reviews/2026-12-02_insert-T94l/review-2.md`, `f1dfb1bc…`, equal).
  - T94l's round-2 draft (`1f5d62b0…`, unmoved, but neither committed nor in a `round-N` snapshot) is dropped from Load. § 11.4 C already carries its deliverable 9.
  - The ruling 0 for the T94n split (`b058d861…`) is newly read and cited.

### 11.2 The rulings and reviews opened, and what each settles for T94m.1

| file | what it settles here |
|---|---|
| ruling 1 for T94 (`a9ba588a…`) | the split, and the D-T94 row; REQ-DX-110 as a part. Its "engine, content and governance" slice held D-T84-5's restore ports and D-T50-4 |
| ruling 0 for T94l (`87b74028…`) | point 2: the custody facts to T94m, in T94c's form, on a control stream; point 3: the settled readings |
| ruling 2 for T94l (`b9c1e919…`) | point 5: the re-price, and the cut before review that took D-T84-5's ports to T94m (D-T84-5's note of 2026-12-02 records it). Point 6, its version terms, mirror START's |
| ruling 0 for T94m.1 (`affe0c15…`) | point 1: form (b), with a case showing every other record still refused; point 2: the T107 note; point 3: note 5.1 stands; point 4: the size and the cut to T94o; point 5: the additive `contracts` group |
| ruling 0 for the T94n split (`b058d861…`) | the units T94n to T94n.5 and T94o (point 1); strong verification to T94n.3 (point 2); T94o's overflow rule (point 5); decision 5 recommended as C1 (point 7) |
| the operator decisions, addendum 21 (`0008b1e7…`) | item 32: LV-08's two checks accepted as later-phase (C1) items, recorded in the gate readout with a follow-up row; the shipped refusals stay. Items 30 and 31 are T94n.4's and T94n.5's. Item 29 raised the census bounds (ADR-327) |

The other rulings and reviews the contract cites (worker ruling 1 for T94l; rulings 2 and 3 for T94m; rulings 1 and 2 for T94m.1; T94l's review 2; T94m.1's review 1; the drafter START) were read in full earlier (§§ 1, 10.1).

### 11.3 The lines re-cited at d69178a5

- **What moved.** The ruling's `git diff --stat a4cf3c4 d69178a5` lists 100 files. Of those this contract cites:
  - `live.ts`, one line inserted at :59 (T94m's `bindLeaseChannel` import), so `LiveCoreDeps` :81–94 reads :82–95, `exports` :88–93 reads :89–94, the store's provider :206 reads :207, the engine plane's inputs :208–222 read :209–223, and the `keystore()` field :269–272 reads :270–273;
  - `live-support.ts`, changed only at :176, so :35–43 stands;
  - `test/census.ts`, its `REGISTERED` list (T94l.1's four entries and T94m's `renewLease`), cited by no line.
- **Unchanged since a4cf3c4,** each by a one-path check: `roles.ts`, `composed-engine.ts`, `engine-governance.ts`, `engine-support.ts`, `erasure-support.ts`, `engine-governance.test.ts`, `engine-erasure.test.ts`, `census-world.ts`, `governance-support.ts`, `reexports.test.ts`, `authority/src/identity.ts`, and `ledger/src`, `keystore`, `contracts`, `sandbox` and `tooling/registry` whole. So every other cite stands as § 10.2 confirmed it.
- **New cites:**
  - `keystore/src/ipc.ts` :23, :46, :85–114, :155–208 (`KEYSTORE_CHANNEL`, its frames, `serveCustody`, the client transport);
  - `sdk/child/sidecar.mjs` :3–5, :24–25, :89–117 and :102 (the entry's tags and its dispatch);
  - `sdk/src/defaults/lease-frames.ts` :15 and :75–96 (the lease frames' tag and listener);
  - ADR-327 (the census bounds) and ADR-328 decisions 1 and 2.
- **The versions,** each read from its `package.json` at d69178a5: `sdk` 0.13.0, `ledger` 0.17.1, `keystore` 0.2.1, `contracts` 0.35.3, `model` 0.7.0, `budget` 0.4.1.
- **The census** now reads ADR-327's bounds (a child's 180,000 ms cap, the real-tree cases' 240,000 ms) and T94m's measured 5.2 to 7.8 s, in place of ADR-323's 60 s.

### 11.4 The sidecar (ruling 2, point 1)

The custody recorder adds no frame, no tag and no child code.
- **Its frame order.** A recorded operation is the keystore port's own request frame, then custody's answer frame, both tagged `heniochos/keystore@1` (`ipc.ts:23, :46, :85–114, :155–208`). Then comes the recorder's commit in the orchestrator, and then the answer to the caller.
- **T94m's lease log** runs in the child. Its frames (`inputs`, `grant`, `close`, the meter's `reserve` and `outcome`, the `estimated` push) carry the entry's own tag, `heniochos/custody-sidecar@1` (`sidecar.mjs:24, :102–117`; `lease-frames.ts:15, :75–96`). Neither the custody nor the broker module reads that tag (`sidecar.mjs:3–5`).
- **No shared tag, inbox or queue.** The lease frames' listener drops every other tag, and the keystore transport reads only its own. The recorder's queue is its own (ruling 1, point 2), so neither waits on the other.
- **Two kinds of "lease".** A custody lease, a scope epoch's key holder, is not budget's lease.

The contract states this in deliverable 2 and AC7, and keeps `sidecar.mjs` and `lease-frames.ts` out of its seam.

### 11.5 The re-points (ruling 2, point 2)

- **The contract:**
  - **Goal:** T94l.1 and T94m are landed, with ADR-326 to ADR-328, and T94m.2 takes the turn and the interrupt.
  - **Out of scope:**
    - T94l.1's rebind goes to T94n.1, and its disclosure gate with the plaintext export to T94o;
    - T94m's held-orchestrator case goes to T94o, and T94m.2 is named;
    - the old "T94n, being split" line becomes the split's units T94n to T94n.5, none taking an item of this ticket;
    - T94o's list drops strong verification (now T94n.3's) and gains the trust binding, the budget notice, T94l.1's cut 2 and T94m's cut 2;
    - the live closures exclude AC3 and AC4 to D-T94m.1-1.
  - **Deliverable 2:** the plaintext export is T94o's, so a read records nothing.
  - **The Notes' T94o consumer** gains the disclosure gate; the conditional cut gains T94o's load and the overflow rule; the size gains T94l.1's and T94m's overruns.
  - **The ADRs** are the next free numbers at the tip, ADR-329 and ADR-330 at d69178a5.
- **The ledger lines:**
  - the letter map follows the split's ruling;
  - § 8.1 is re-pointed by unit: T94n gets the C0 hold note, T94n.2 the byte scan and the `contracts` registration order, T94m.2 a no-crossing note, and the other units nothing. T94n's old draft lines read T94m.1 where they name the custody facts or the ports;
  - § 8.2 gains T94o's load and the overflow rule;
  - the Plan extensions line places T94m.1 before T94m.2 (Point 2 below).

### 11.6 The T107 note and the follow-up row

- **5.2** now ends: "Both wait for C1's `data` namespace, against ADR-136's revisit trigger. The operator accepted both as later-phase (C1) items on 2026-12-02 (addendum 21, item 32, …), verbatim: "Accept as later phase (Recommended)"; its option read: "Record the two checks as later-phase (C1) items in the gate readout, in your words, with a follow-up row. The refusals shipped so far stay as they are." So the GATE-G1 readout records both checks as later-phase items in the operator's words, and the follow-up row is `DEFERRALS.md`'s D-T94m.1-1, opened at T94m.1's insert. Nothing else here changes." The rest of 5.2 is unchanged.
- **The follow-up row is a `DEFERRALS.md` row,** so this insert opens it: D-T94m.1-1, kind V, drafted in ledger lines § 6.4.
  - It is appended at the end of the file by the coordinator at this insert's commit, so that T107's note names a row that exists.
  - It is scoped to C1, unblocked by C1's `data` namespace (ADR-136's revisit trigger), and it holds no round-1 gate.
  - T94m.1's own REC.2 row, at its close, takes the next number.
- **D-T84-5's insert note (6.3)** points to it. The contract's AC8 and Records name it, and the live closures exclude the two checks.

### 11.7 The validator dry run, and the lengths

**How it ran.** One run, in the foreground, on a fresh `git archive d69178a5` copy in `/usr/bin/mktemp -d "<scratch>/T94m.1-draft/X.XXXXXX"`, with TMPDIR, `--json` and the `mktemp` shim inside the scratch directory. Disk: 30 GiB free. The fills were stamped 2026-12-02T23:37:31Z. The copy held:
- this row after T94m's committed row, then a stub row for T94m.2 (`095m_T94m.2__turn-and-interrupt.md`, T94c's contract renamed), since the drafts name T94m.2. No T94m stub is needed, since its row is committed there;
- the filled Plan extensions line (`two` rounds), the PHASE LOG line (base `d69178a` and the chain tip filled in the draft), and the CURRENT STATE edit (`nextTicket: T95` to `T94m.1`, and `updatedAt`);
- notes 5.1 and 5.2 on T94's and T107's contracts, notes 6.1 to 6.3 at the ends of D-T94-1's, D-T50-4's and D-T84-5's status cells, and the new row D-T94m.1-1 appended after D-T94m-1.

**The result** (at 2026-12-02T23:38:12Z): exit 0, no violations, and 70 warnings:
- the 68 accepted lines, all present;
- T94m.1's `reqindex` line, byte-equal to ledger lines § 7;
- the T94m.2 stub's `reqindex` line.

There is no `nextTicket` warning: T94m.1 is the lowest unlanded row. Nothing else was reported. After the run, four `live.ts` cites inside deliverables 2 and 5 were moved by one line, as § 11.3 gives them. That changed no header, section, AC layer or stamped id. The new row parsed, with its seven cells and no `|` inside one. The copy and the scratch directory were deleted at 2026-12-02T23:38:20Z.

**The lengths** (`wc -c`, without the newline), as written, then filled:
- the PHASE LOG line: 1,674, then 1,673, both under 2,048;
- the Plan extensions line: 4,004, then 4,017; the chain row: 1,082;
- notes 5.1 and 5.2: 825 and 1,542, then 843 and 1,546;
- notes 6.1 to 6.3: 414, 551 and 458, then 418, 555 and 462;
- the new row D-T94m.1-1: 2,141, then 2,145.

### 11.8 The size and the checkpoint (ruling 2, point 3)

No re-cite or landed name moves a figure. The recorder's sidecar statement is text; the restored-store world, the cases and the source are as § 10.5 gives them.
- **The size:** about 1,610 at the middle, with deliverables 1 to 3 at about 1,065 built and the stop past about 1,210.
- **The cut would be certain at the recent overruns.**
  - At T94l.1's and T94m's overruns (about 1.59 and 1.78 times their prices), deliverables 1 to 3 reach about 1,690 to 1,900.
  - A whole landing of about 2,000 puts them at about 1,320.
  - Each passes 1,210, and any overrun above about 14% does.
- **At 1.78 times,** deliverables 1 to 3 alone pass about 1,750. The coordinator would then also weigh a cut inside them, which the contract leaves to it ("past this one, the coordinator rules").
- **T94o:** about 915 firm, with T94l.1's cut 2 (about 495) and T94m's cut 2 (about 65), so about 1,475. With this cut it comes to about 2,015. The split's overflow rule (its ruling 0, point 5) then moves T94l.1's cut 2 to T94n.1, or to a contingency T94n.6, and keeps this cut at T94o. The contract states that the coordinator decides at the checkpoint.

### 11.9 Points for the coordinator, and stops

1. **D-T84-1** (OPEN, kind V: the LV-08 HOST legs of REQ-PLAT-514 and -525, HOST-08a, at T107) still asks for the restore and the authorized override on the host at GATE-LIVE-0. The operator's answer covers those two checks, and D-T94m.1-1 holds them. This insert does not take D-T84-1, so it drafts no note on it, but a one-line coordinator note pointing it at D-T94m.1-1 would keep GATE-G1 from reading the row as owed in full.
2. **The row's order.** The Plan extensions line and the chain row place T94m.1 before T94m.2, whose row follows it (ruling 2, point 2). If T94m.2 is not yet inserted at this commit, the chain row still sits before row 96, and the Plan line's "before T94m.2" holds once T94m.2 is inserted.
3. **T95's note on decision 5** (the split's plan, § 12: "T95 (… erase and policy to decision 5)") is not drafted here, since ruling 2 asks only for T107's. T95's committed notes already read T94m.1 for the ports (:124).
4. **The follow-up row's number.** D-T94m.1-1 is the insert's. The worker's REC.2 row at close is D-T94m.1-2.

**Stops:** none. No pinned file the contract cites has moved without a committed or frozen copy.

### 11.10 Host safety, writes and git forms

- **Written:** only `inserts/T94m.1/` (the contract, the ledger lines and these notes; `round-3/`, once, as the snapshot) and `scratchpad/T94m.1-draft/` (two revision scripts, one apply script, the `mktemp` shim, the archive copy and the validator's output), deleted at 2026-12-02T23:38:20Z. Nothing was written to `round-1/` to `round-3/` after the snapshot, to another insert's directory, to `/tmp`, to the system temp directory or to the scratchpad root.
- **No `.env`, `local-only-docs/` or term list** was opened, and no network, build, test or install was run.
- **Git forms past `show`, `ls-tree` and `grep`, all read-only:**
  - the ruling's `git diff --stat a4cf3c4 d69178a5`, and one multi-path `--stat` over the cited `sdk` files;
  - nineteen one-path `git diff --quiet a4cf3c4 d69178a5 -- <path>`;
  - two `git diff` patches (`live.ts`; and `live-support.ts` with `census.ts`);
  - one `git grep` at d69178a5 over the committed T94m notes;
  - one `git cat-file -t` and `git archive d69178a5` for the dry run.

  None wrote a tracked file, and none touched the build worktree.

## 12. Revision 3 (the coordinator's ruling 3 for T94m.1: deliverables 3 to 6 cut to T94m.3)

### 12.1 The inputs, re-hashed, and the snapshot

- **Matched:** ruling 3 for T94m.1 (`9d07a896…4a84`), re-hashed at 2026-12-02T23:41:12Z before I read it, and read in full. The chain notes still hash `655a757d…97cf`, the accepted-warnings file `91e6d2d5…6198` (68 lines).
- **The snapshot:** the three drafts as returned (`48444099…12cb`, `8591cc86…2f6f`, `c54ad78d…acc3`) went to `round-4/` at about 2026-12-02T23:43Z, mode 444, byte-equal there. Nothing was written to `round-1/` to `round-4/` after.
- **The reading point** stays d69178a5. For this revision I re-read there, one file at a time: `ledger/src/sqlite.ts` (:20–35, :80–90, :500–525, :570–580, :605–620, :725–735), `ledger/src/store.ts` (`describe`, :128–129), `ledger/src/governance.ts` (:155–171, :1017–1038, and its `destroy` and restore lines), `keystore/src/keystore.ts` (:136–165), `keystore/src/custody.ts` (its refusal codes; :970–1002), `sdk/src/defaults/engine-governance.ts` (:90–105), and `DEFERRALS.md`'s rows D-T50-4, D-T84-1 and D-T84-5. I also scanned every `src` file under `packages/` outside `keystore`, and `sdk/child/`, for calls of the five operations (§ 12.2).

### 12.2 The stop check: deliverables 1 and 2 need nothing of 3 to 6

No stop. The evidence, at d69178a5:
- **Deliverable 1** is `contracts`, `kind-fields.json` and `keystore` only. It needs no lane, port or identity.
- **Deliverable 2's reach.** The recorder wraps the ports custody's start builds (`roles.ts:210–290`), which exist. No composed caller needs a port of deliverables 3 to 6:
  - the scan finds no call of `destroyKeys`, `ratchet`, `mac.rotate`, `backup.export` or `backup.restore` in any `src` file outside `keystore`, or in `sdk/child/`;
  - the one composed caller is governance's erase, whose `destroy` is called through the scope's port (`governance.ts:779–790`, split across lines);
  - governance restores only through `RestorePorts.credentials` (:1034–1037), and `engineGovernance` binds no `restore` (`engine-governance.ts:93–104`).
- **Deliverable 2's held-store refusal** reads `describe().recoveryHold` (`store.ts:128–129`; `sqlite.ts:614`), as governance does (:1023), and needs no lane. Round 4 refused every operation there but a restore, whose fact needed deliverable 3's lane. This revision refuses the restore there too, until T94m.3's lane. That is the one change that lets deliverable 2 stand without deliverable 3.
- **Deliverable 2's cases.** T94l's erase case re-runs under T94l's own `erasingIdentity`, unchanged, so deliverable 6's `data.policy` extension is not needed. The restore's branch has a case over a stand-in port, and the hold's case a stand-in store whose `describe()` reads the hold. So no case needs the restored-store world (deliverable 3's) or a restore.

### 12.3 What changed in the contract

- **Renamed** `095m_T94m.1__custody-facts.md`, with its title and Run line. The old file is only in `round-4/`. Its working copy was deleted from the insert directory at 2026-12-02T23:58:58Z.
- **Goal:** the cut by ruling 3, and "The restore fact": the ruling's sentence in bold, with the path it rests on. One qualification is stated rather than left out. The `keystore()` field is public (ADR-299 decision 2), so a host that calls its `backup.restore` itself, on a store not in hold, has the fact recorded like any other. "No production path" holds for every path of the composition, and the contract and the ADR's bullet say so.
- **Load:** ruling 3 for T94m.1 added. The rulings, ADRs, spec rows, code and rows that served only deliverables 3 to 6 are out: ruling 2 for T94l, worker ruling 1 for T94l, the operator's decisions, ADR-136, ADR-277, ADR-307, ADR-324, `identity.ts`, `vocabulary.ts`, `retention.ts`, `LiveCoreDeps`, `erasure-support.ts`, `restore.test.ts`, REQ-PLAT-312, -505, -514, -524 and -525, L6 §4.4 and D-T84-6. Added: `store.ts:128–129`, the lane's lines in `sqlite.ts`, `governance.ts:1023` and :1034–1037, and `custody.ts:1000–1002`. D-T84-5 is for the boundary only. The chain notes' hash is the current `655a757d…97cf`; round 4 still cited the drafting hash `32d0a60e…5b91`.
- **Deliverable 2:**
  - the held-store refusal covers every one of the five, the restore among them, and cites how the hold is read;
  - the first case reads "each operation but the restore", with the restore's branch over a stand-in port;
  - the refused restore of an unreadable file becomes a `backup.export` over an existing file (`backup_destination_exists`);
  - one new case with its mutant: the hold, over a stand-in store's descriptor.
- **Deliverables 3 to 6 are out,** and 7 to 9 are renumbered 3 to 5:
  - the seam has no `ledger` `src`, no `authorize`, restore port or input member, and no `sdk` print change;
  - the stop rule's items for 3 to 6 become one: a case or binding that would need the lane, a port or the identity.
- **Records:** one ADR (ADR-329 at d69178a5). D-T50-4 is flipped DONE or carries its met-not-flipped note. Its "done when" is met by deliverables 1 and 2, and either note states the restore fact's interim. D-T84-5 is no longer this ticket's. The REC.2 row at the close is D-T94m.1-1, since the follow-up row is T94m.3's D-T94m.3-1, and its readings for 3 to 6 move.
- **Out of scope:** a T94m.3 entry. T94o's conditional-cut clause, the C1 `data` namespace and the LV-08 ids other than REQ-PLAT-530 are out.
- **ACs:** AC1 is unchanged and AC2 follows deliverable 2. Round 4's AC3 to AC5 move to T94m.3. Host safety, the seam, the records, the one ADR and the gate are AC3 to AC7. The gate has no `ledger` move, and `sdk` is as the gate sizes it, with no API change expected.
- **Requirement IDs, invariants and Notes** are narrowed to the custody facts. In Notes, SD-110 and SD-125 are dropped, and only REQ-PLAT-530 is bound. Ruled adds ruling 3, Settled adds items 4 and 5, and the hint on an exported interface's member is dropped. The size, the checkpoint and "No conditional cut is named" are rewritten (§ 12.5).

### 12.4 The re-point grep (ruling 3, point 4)

At d69178a5 I listed every committed line naming T94m.1 in `docs/tickets/`, `docs/build/`, `docs/adr/` and `docs/planning/reviews/`, then read each outside the reviews. They are:
- **For the custody facts and D-T84-5's ports together:**
  - T94m's cut note on the contracts of T94e :616, T94f :780, T94g :535, T94g.1 :407, T94h :482, T94i :398, T94j :667, T94j.1 :502, T94k :380, T94k.1 :495, T94k.2 :444, T94k.3 :361, T94l :389 and T95 :124;
  - T94l.1's :19 and :267; T94m's :21, :50, :86, :200, :307, :321, :328 and :369;
  - `DEFERRALS.md`'s D-T94-1 and D-T84-5 T94m notes;
  - T94m's chain row and its `## Plan extensions` line (`00_MANIFEST.md`:3203), its PHASE LOG `inserted` line (`LEDGER.md`:330), and `docs/build/pr/T94m.md`:20.
- **For the custody facts only:** D-T50-4's T94m note.
- **For T94m.2's place after T94m.1 only:** T94 :131, T94a :631, T94b :551, T94d :426, T94e :618, T94i :400, T94j :669, T94j.1 :504, T94l.1 :486, T94m :22, :201 and :325, and D-T59-5's and D-T94h-1's T94m notes (D-T94-1's T94m note names T94m.2's place too, beside the ports).
- **For the held store's lane:** none. A match on "lane" was every time "plane", and none on "held store" or "recovery hold" named T94m.1. The lane was named only in T94m.1's own drafts.

So the re-point is one note (ledger lines § 6.3), on D-T84-5's row, the row whose ports these are. It re-points every committed line naming T94l, T94m or T94m.1 for them, so T94's :117, which names T94l, is covered too. The Plan extensions line names that note. 5.1 on T94's contract now says only what T94m.1 takes, the custody facts. The review records under `docs/planning/reviews/` are frozen history and are not re-pointed.

### 12.5 The size and the checkpoint (ruling 3, point 3)

**By deliverable**, at the earlier prices (an `sdk` case about 46, a part's case about 40, source about 1.975 times its plan) and at 1.7 times:

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the kinds | about 275 | about 470 |
| 2, the recorder | about 670 | about 1,140 |
| 3 to 5, host safety, the seam and the records (the scan's additions) | about 5 | about 10 |
| **T94m.1** | **about 950** | **about 1,615** |

**By file:**

| file | earlier prices | at 1.7 times |
|---|---|---|
| `contracts` (a plan of 75) | 150 | 255 |
| `kind-fields.json` | 5 | 10 |
| `keystore` (a plan of 40, and one case) | 120 | 205 |
| `sdk`'s `src/defaults/` (a plan of 85) | 170 | 290 |
| `sdk`'s tests and test support (ten cases, 460; the restore's stand-in, 20; T94l's added assertions, 22) | about 500 | about 855 |
| the scan | 5 | 10 |

- **Against the ruling's figure** (about 835 and about 1,420, deliverables 1 and 2 as round 4 priced them), this adds about 112: the held-store case with its mutant (about 92, priced in round 4 under deliverable 3) and the restore's stand-in (about 20).
- **Against the read budget** of about 1,750: under it at 1.7 times; about 1,515 and 1,695 at T94l.1's and T94m's overruns; past it only above about 1.84 times. So no cut is taken before review.
- **The checkpoint:** deliverable 1, the recorder's source and its first four cases, about 650 at the earlier prices, or about 1,105 at 1.7 times. The rest is about 303 at the earlier prices. If the count is above about 1,190, the rest, at the rate the work so far ran, takes the whole past about 1,750, and the worker returns PLAN-CHECK. Here 1,190 is 1,750 × 650 / 952.
- **No conditional cut is named.** Each case left is a security case, a once-each case or D-T50-4's evidence. The one candidate, the held-store refusal, is fail-closed: the `keystore()` field is public, so without it a ratchet or a rotation on a held store would apply with no fact. A cut the coordinator rules at the checkpoint goes to T94m.3. T94o takes nothing of T94m.1's, so its load stays about 1,475 at the earlier prices, and the split's overflow rule no longer turns on T94m.1.
- **T94m.3, for comparison** (§ 13.8): about 775 at the earlier prices, about 1,320 at 1.7 times.

### 12.6 The validator dry run, and the lengths

**How it ran.** One run, in the foreground, after the last edit to the contract and the ledger lines. It used a fresh `git archive d69178a5` copy in `/usr/bin/mktemp -d "<scratch>/T94m.1-draft/work/X.XXXXXX"`, with TMPDIR, `--json` and the `mktemp` shim inside the scratch directory. Disk: 29 GiB free. The fills were stamped 2026-12-02T23:57:00Z, with `<rounds>` as `two`. The copy held:
- this contract, and this row after T94m's committed row;
- then stub rows and files for T94m.2 (`095m_T94m.2__turn-and-interrupt.md`) and T94m.3 (`095m_T94m.3__retention-ports-and-held-store.md`), each T94c's contract renamed, since the drafts name both;
- the filled Plan extensions line, the PHASE LOG line, and the CURRENT STATE edit (`nextTicket: T95` to `T94m.1`, and `updatedAt`);
- note 5.1 on T94's contract, and notes 6.1 to 6.3 at the ends of D-T94-1's, D-T50-4's and D-T84-5's status cells, each row keeping its cell count.

**The result** (2026-12-02T23:57:05Z to 23:57:42Z): exit 0, no violations, and 71 warnings:
- the 68 accepted lines, all present;
- T94m.1's `reqindex` line, byte-equal to ledger lines § 7;
- the two stubs' `reqindex` lines.

There is no `nextTicket` warning, and nothing else was reported. The copy was deleted at 2026-12-02T23:58:02Z. No later edit touched the contract or the ledger lines; only these notes were written after.

**The lengths** (`wc -c`, without the newline), as written, then filled:
- the PHASE LOG line: 1,567, then 1,566, both under 2,048;
- the Plan extensions line: 3,823, then 3,836; the chain row: 877;
- note 5.1: 492, then 500;
- notes 6.1 to 6.3: 320, 563 and 598, then 324, 567 and 602;
- the accepted-warning line: 109.

### 12.7 Points for the coordinator

1. **"By one note."** I read it as one note: D-T84-5's (§ 6.3), which re-points every committed line naming T94l, T94m or T94m.1 for that row's ports, wherever it is. The Plan extensions line names that note. If the coordinator wants T94m's per-contract form instead, the same sentence goes on each contract § 12.4 lists, and § 5 grows by that list.
2. **The PHASE LOG base** is `d69178a`, the log's seven-character form, as every line there uses. It is the same commit as the ruling's d69178a5.
3. **"No production path."** It holds for every path of the composition. A host's own direct call of the public `keystore()` field's restore, on a store not in hold, is recorded like any other (§ 12.3). The contract and the ADR bullet state both.
4. **The size** is above the ruling's figure by about 112, for the held-store case and the restore's stand-in (§ 12.5). At 1.7 times it stays under the read budget.
5. **D-T50-4** can flip at T94m.1's close. Its "done when" asks for the bodies registered and appended on the custody stream, which deliverables 1 and 2 do. The restore's interim is D-T84-5's matter, and the flip note states it.
6. **The ids.** The REC.2 row at T94m.1's close is D-T94m.1-1. The follow-up row for LV-08's C1 items is T94m.3's D-T94m.3-1, opened at T94m.3's insert.
7. **Order.** T94m.2's row goes directly after T94m.1's, and T94m.3's after T94m.2's. The Plan line says T94m.1 is before T94m.2.

**Stops:** none (§ 12.2).

### 12.8 Host safety, writes and git forms

- **Written:**
  - in `inserts/T94m.1/`: `round-4/`, once, as the snapshot; the contract under its new name; the ledger lines; these notes. The old-name working copy was deleted;
  - in `scratchpad/T94m.1-draft/`: the shim, the apply script, two helper scripts, the archive copy and the validator's output. It was re-created for this revision and deleted at its end (§ 14).

  The new contract was written before the scratch directory was re-created. The insert directory existed throughout, and nothing was written to the scratch directory before it existed. Nothing was written to another insert's directory, to `/tmp`, to the system temp directory or to the scratchpad root.
- **No `.env`, `local-only-docs/` or term list** was opened, and no network, build, test or install was run. Python ran as `python3 -I -B`.
- **Git forms, all read-only:** `git show d69178a5:<path>` one file at a time, piped to `grep` or `sed`; `git ls-tree -r --name-only d69178a5` over `packages/` and `docs/`; one `git archive d69178a5` for the dry run. No `git grep`, `diff` or `cat-file` this revision. None wrote a tracked file, and none touched the build worktree.

## 13. For T94m.3

**What this is.** Ruling 3 for T94m.1 cut round 4's deliverables 3 to 6 to a new insert, T94m.3. Its contract is `095m_T94m.3__retention-ports-and-held-store.md`, at row 95m after T94m.2's. It depends on T94 to T94m.2, on branch `stevenvitali/heniochos-spec1-t94m-3`. This section gives its fresh drafter, who starts after T94m.2's insert, the design. §§ 13.1 to 13.6 are verbatim from `round-4/`, read at d69178a5, with every "T94m.1" in them T94m.3's unless § 13.7 says otherwise. § 13.7 lists what changed since round 4, and § 13.8 gives the figures at both prices. Round 4's § Load is `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:30–75`, and this notes file's §§ 3, 6, 10 and 11 give its evidence. Re-cite everything at T94m.3's own reading point: T94m.1 and T94m.2 will have moved lines in `sdk/src/defaults/`.

### 13.1 Deliverables 3 to 6, with their cases

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:127–174`:

~~~~markdown
3. **The restore's fact on a held store** (settled from the code; form (b), by ruling 0 for T94m.1, point 1, form (a) declined).
   - **The gap.** A restored SQLite store is in recovery hold until the operator's recorded release. Its one exempt lane admits a commit only when every write is a hold or release `data.policy.changed` on its own system stream (`sqlite.ts:25–30, :83–85, :505–523, :574–577`; ADR-278, "The one exempt lane"). The restore port is called only on a held store (`governance.ts:1023–1037`), and the custody kinds take no system stream (deliverable 2). So no `keystore.restore.applied` can commit before a restore answers: the recorder's commit, refused `recovery_hold`, would refuse every restore and so every recovery hold.
   - **The form** (form (b) in notes.md § 6): one narrow `ledger` change, red first.
     - The held store's lane also admits a commit whose every write is a `keystore.restore.applied` on a control stream of the store's own scope other than its system stream, keyed under its StoreId (`keyOf`, `sqlite.ts:495–498`; ADR-278, "Own streams"): one more condition in `holdLane` (:505–511), which the commit reads at :730–731. The ciphertext rule keeps any erase off it (`ledger.ts:1022–1035`).
     - Every other write stays refused `recovery_hold`: another kind on that stream, the fact on a recovered store's stream or on a run or recovery stream, and a maintenance or migration commit (:730). The system stream's lane is unchanged.
     - It changes no export, so `ledger` moves a patch from 0.17.1, and no peer range moves. If the gate sizes a printed type changed, `ledger` moves the pre-1.0 major that ruling 0 for T94m.1, point 1, approves, and each dependent's `ledger` range follows.
     - The ADR amends ADR-278's one exempt lane, and records against L6 §4.4's restore barrier that a custody fact admits no write-capable work, for REC.2.
   - **So a restore through a recorded port,** on a held store, commits `keystore.restore.applied` on the custody stream before it answers, and a refused commit answers a refusal. No restore's answer, and so no hold, names a generation whose fact is not committed.
   - **The tests:**
     - in `ledger`'s suite, on SQLite in `restore.test.ts`'s form: a held store admits the restore's fact on its own control stream and refuses `recovery_hold` another `keystore.*` kind there, the fact on a recovered stream, and any group with a record the lane does not admit, and a mutant lane admitting every `keystore.*` kind fails (ruling 0 for T94m.1, point 1), and the held store's case (`restore.test.ts:186–246`) holds;
     - on the composed build: on a restored, held store, a restore through the `keystore()` port commits its fact before it answers, and a ratchet there is refused before custody is called, with the KEK epoch unchanged. A mutant without that check ratchets unrecorded and fails;
     - the restored-store world, new `sdk` test support built here and reused by deliverable 5: a composed store's backup restored into a new StoreId (`restoreSqliteStore`, `sqlite.ts:1030–`) and composed over the same custody root.
4. **Retention authority at C0** (D-T84-5's `authorize`; REQ-PLAT-525 and REQ-PLAT-524 bound; REQ-PLAT-505's closed registry; worker ruling 1 for T94l).
   - **The C0 gap.** `PRINCIPAL_METHODS` is the closed C0 registry, with `runs`, `approvals` and `content` only (`vocabulary.ts:286–295`; SD-110; spec §9.6's C0 method rows), and `data.policy` is a principal action in none of its rows (:267–283). So no C0 session can carry `data.policy`:
     - `openAuthSession` refuses a ceiling outside the registered actions (`identity.ts:273–288`);
     - `authorize` answers a method outside the registry `method_not_found` (:337–354).
   - **`authorize`** (`GovernanceAuthorize`, `retention.ts:146–154`) is bound into T94l's governance (`GovernanceDeps.authorize`, `governance.ts:193`), in `engineGovernance`'s `createGovernance` deps (`engine-governance.ts:93–104`), over `GovernanceInputs.identity`, the engine's guarded identity (`composed-engine.ts:295–311`; ADR-311 decision 8).
     - It takes the form of T94l's erase `authorize` (`engine-governance.ts:171–198`): it asks the identity for the session the request carries, with the method and action the ADR names (`PrincipalCall`, `identity.ts:93–96`), checks that session's current generation in the identity's records, and answers the subject's principal.
     - So a closed session, or a copy its client built, is refused `not_authenticated` first (`identity.ts:232–240`), and a current one `method_not_found` (:342–354), each before any record (`governance.ts:525–535`).
     - The identity's call names a method and an action only. So the ADR states how the change kind is read, and checks a restriction's scope against the engine's owner index (`composed-engine.ts:358–370`), as T94l's erase `authorize` checks each scope's owner, or says why not, for REC.2.
   - **What production refuses at C0:** `override` and `restrict` (`governance.ts:992–1013`), and `holdRestored`, after its port check and before any restore (:1023–1032). So no hold is recorded, and `releaseHold` answers `hold_missing` (:1108–1115) before it would ask (:1116–1119). At C0 a restored store stays in recovery hold on the composed host, until C1's `data` namespace (ruling 0 for T94m.1, point 2; T107's note; the operator's answer, addendum 21, item 32).
   - **T94l's refusals are not flipped** (ruling 3 for T94m, point 1). T94l's surface case (`sdk/test/engine-governance.test.ts:115–155`; its deliverable 6) is re-run, and each refusal stays a refusal. It passes a client-built session, which the identity refuses `not_authenticated` (`identity.ts:232–240`), so its `override` and `restrict` move from `authority_unavailable` to `not_authenticated`, and its `holdRestored`, on a fresh store with no ports bound, stays `seam_missing` (`governance.ts:1023–1027`), each appending nothing. A request with no session stays `authority_unavailable` (`governance.ts:531–535`), and one with a current session reads `method_not_found`. The worker names each changed assertion in the ADR.
   - **The tests,** on the composed engine over SQLite:
     - in production, with the owner's current session and a valid request, the exposed governance refuses `override` and `restrict` `method_not_found`, and a closed session `not_authenticated`, each before any record. A mutant whose `authorize` answers the session's principal records a change and fails;
     - under deliverable 6's test-only identity, an override and a restriction with the test's session each record `data.policy.changed`, and a closed or stale session, or any other session, is refused before any record.
5. **The restore ports** (D-T84-5's restore ports; REQ-PLAT-514 and REQ-PLAT-312 bound).
   - **The ports.** `RestorePorts` (`governance.ts:160–171`) is bound into T94l's governance (`GovernanceDeps.restore`, :197) for a restored store:
     - `credentials`, keystore's restore, which regenerates the masters (`KeystoreBackup.restore`, `keystore.ts:157–162`; ADR-190), through the recorder's port, so deliverable 3's fact commits before it answers;
     - `source`, the host's fence or retirement of the original installation, answered `fenced` with its evidence or `unproven`;
     - `journal`, the source store's latest system-stream records, or `unavailable`.
   - **The input.** One optional composition input carries the ports' three sources: the keystore backup the restore reads, the source's fence answer and the latest journal.
     - Its home is `LiveCoreDeps` (`live.ts:82–95`), beside T94l's `exports` (:89–94; ADR-324 decision 3), since `LiveCoreConfig` is I-JSON and holds no port. It reaches governance as `exports` does, through the engine plane's inputs (`live.ts:209–223`; `composed-engine.ts:142–157`) and `GovernanceInputs` (`engine-governance.ts:50–70`), neither of them exported. The ADR names it.
     - The composition learns that its store is a restored one from the started store's descriptor (`recoveryHold`, `sqlite.ts:614`; `restoreSqliteStore`, :1030–), and binds the ports only for such a store with the input given. So a fresh store's governance is unchanged, and `holdRestored` there still answers `seam_missing`, as T94l's surface case reads (`governance.ts:1023–1027`).
     - A production host leaves the input unset. Each port reaches its source with no part change.
     - The new member changes `LiveCoreDeps`' print, so `sdk` moves a pre-1.0 major, which the coordinator approves (the drafter START, "The versions").
   - **At C0, in production,** `holdRestored` is refused before custody's restore is called: `seam_missing` with the input unset, and with it given, the identity's refusal after the port check (deliverable 4). So no restore runs, no fact or hold is recorded, and the store stays held.
   - **The tests,** on a store restored from a composed store's backup into a new StoreId, over the same custody root:
     - under the test-only identity, the recovery hold records fresh installation and credential generations, its `keystore.restore.applied` commits before the hold record, and a MAC token minted before the restore no longer verifies (`master_rotated`; ADR-190);
     - under it, with the restore's commit refused, `holdRestored` answers the refusal and records no hold. A mutant whose port answers the generation before the commit records a hold naming a generation with no fact, and fails;
     - under it, the release is refused while the source is `unproven` or the journal `unavailable` (`governance.ts:1121–1126`);
     - a composed resume of a restored run is refused `recovery_hold` through T94f's gate while the store is held, and `restored_run` after the release under the test-only identity (`retention.ts:413–428`; ADR-307 decision 12);
     - in production, with the input given, `holdRestored` on the restored store is refused `method_not_found` before any restore, record or fact.
6. **The test-only identity** (worker ruling 1 for T94l, point 2's form).
   - T94l's test-only identity, `erasingIdentity` (`test/erasure-support.ts:13–54`; ADR-325 decision 5), is extended to `data.policy`: a session it widens with `data.policy` authorizes that action inside the test's own policy, and every other call passes to the host's `LocalIdentity`. It is given through `engineWorld`'s identity wrapper (`test/engine-support.ts:75–76, :82`), as T94l's erase cases give it (`test/engine-erasure.test.ts:33–36`).
   - It lives in `sdk`'s test support only, and never reaches a production default or an exported value:
     - no `src/` module imports it, and T94b's source scan of `packages/sdk/src/` holds over the new modules, its `homedir()` mutant still failing it;
     - `test/reexports.test.ts` holds the export classes exactly;
     - deliverables 4's and 5's production cases run without it.
~~~~

### 13.2 Their AC text

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:243–256`:

~~~~markdown
- [ ] AC3 — The restore's fact on a held store (deliverable 3). `ledger`'s held lane admits the restore's fact on the store's own control stream and refuses every other write, red first, with T84's held-store case holding. On a composed held store, a restore commits its fact before it answers, another operation is refused before custody is called, and the mutant without that check fails. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Retention authority at C0 (deliverables 4 and 6).
  - In production, `override` and `restrict` with a current session are refused `method_not_found`, and a closed session `not_authenticated`, before any record. The mutant whose `authorize` answers the principal fails.
  - Under the test-only identity, an override and a restriction record `data.policy.changed`, and a closed, stale or other session is refused before any record.
  - T94l's surface case stays refused, and each changed assertion is in the ADR. The stand-in reaches no production value: no `src/` import, the scan holds, and the export classes are unchanged.
  - If the plan check takes the conditional cut, this AC reads "Moved to T94o".

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The restore ports (deliverable 5).
  - Under the test-only identity, a restored store's hold records fresh generations after its `keystore.restore.applied`, and an earlier token fails `master_rotated`. With the restore's commit refused, no hold is recorded, and the answer-first port mutant fails. The release is refused while unproven or without its journal. A restored run's resume is refused `recovery_hold`, then `restored_run` after the release.
  - In production, with the input given, `holdRestored` is refused `method_not_found` before any restore, record or fact, and a fresh store's `holdRestored` still answers `seam_missing`.
  - If the plan check takes the conditional cut, this AC reads "Moved to T94o".

  *(deterministic · layer: fixture-verified)*
~~~~

### 13.3 The ADR content

AC9 holds both ADRs. T94m.3's is the second, with the first's bullet on the held store's lane (§ 13.7).

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:273–289`:

~~~~markdown
- [ ] AC9 — Two ADRs, the next free numbers at the tip (ADR-329 and ADR-330 at d69178a5), re-confirmed at the worker's run; under the conditional cut, one, the second being T94o's.
  - **The custody facts on the composed build** (`contracts`, `keystore`, `ledger`, `sdk`). It records:
    - the five bodies against S4 §5.8, with each unbounded member, and the versions;
    - the recorder's reach, the custody stream's name and S4's "system stream" reading;
    - commit-then-answer, the refusals before custody is called, the read-back's keys and its serialized step on the recorder's own queue, the order inside `destroy`, a `ratchet_pending` destroy's facts on its repeat, and a refused commit after a non-idempotent operation;
    - `by`'s source;
    - the held store's lane, amending ADR-278;
    - the census reading.
  - **Retention authority and the restore ports at C0** (`sdk`). It records:
    - at C0 no principal session can change policy or hold a restored store, so production refuses each, no release is reachable, and a restored store stays held;
    - `authorize` over the guarded identity, its method and action, and the reading of the change kind and scopes;
    - the restore ports, the input member, and how the composition learns its store is restored;
    - the test-only identity and why; T94l's changed surface assertions;
    - the C1 `data` namespace against ADR-136's revisit trigger.
  - Each notes that its items land here by the rulings deliverable 9 names. Each point where the spec, S4, L6 or R2 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
~~~~

### 13.4 The seam, and the out-of-scope lines

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:181–204`:

~~~~markdown
8. **The seam, the census and the stop rule.**
   - **This ticket adds:** deliverables 1 to 6, their tests and two ADRs (AC9).
   - **It changes only these, each as its deliverable states:**
     - in `contracts`, deliverable 1's source group, its `./authority` exports and admission entries, and the regenerated outputs;
     - `tooling/registry/kind-fields.json`, the five entries;
     - in `keystore`, the records module and its exports;
     - in `ledger`, the held store's lane in `sqlite.ts` (deliverable 3), with its case and version, by ruling 0 for T94m.1, point 1;
     - `sdk`'s `src/defaults/`, its tests and test support: the recorder, the `authorize` binding, the restore ports and the one input member;
     - each package's version and each dependent's peer range, only as the gate's verdict moves them.
   - **It changes none of these:**
     - any other export, value or test assertion ADR-296 to ADR-328 name, beyond adding this ticket's exports in T94's form, re-running T94l's erase and surface cases (deliverables 2 and 4) and extending `erasingIdentity` (deliverable 6);
     - the print of `CustodyKeystore`, `Governance`, `GovernanceDeps`, `RestorePorts`, `GovernanceAuthorize`, `LocalIdentity` or `EgressBrokerHandle`;
     - any other `src` under `contracts`, `keystore` or `ledger` (`governance.ts`, `retention.ts`, `ledger.ts` and `journal.ts` among them), or any `src` under `authority`, `kernel`, `budget`, `egress`, `effects`, `model`, `model-aisdk`, `tools`, `tools-mcp`, `verify`, `context`, `compose`, `deployment`, `sandbox`, `strategies`, `instructions` or `testkit`;
     - `PRINCIPAL_METHODS` or any vocabulary value; `sdk/child/sidecar.mjs` or `lease-frames.ts`; `test/census.ts` and `test/census-world.ts`;
     - T93's or T93a's data, or any plan digest; `sdk`'s dependencies, `package-graph.csv`, or `pnpm-lock.yaml` beyond regenerated peer ranges;
     - `packages/sdk/README.md` (T94o's).
   - **The census** is deliverable 2's: no entry, no stand-in member and no per-run cost.
   - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
     - the custody bodies size `contracts` breaking (the operator rules it), or a fact cannot be bounded to one store record from S4's fields and custody's value;
     - the recorder cannot see a destruction through `destroy` without a `keystore` change;
     - the held store's lane needs more than deliverable 3's admission;
     - a restore port needs a part change, or `authorize` cannot be bound without a print change to `GovernanceDeps`;
     - a test-only identity would reach a production value;
     - a name that an ADR-324 to ADR-328 gives is missing, or behaves otherwise than its ADR states; or the store or engine role does not start over a held restored store.
~~~~

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:228–230`:

~~~~markdown
- **The C1 `data` namespace** (worker ruling 1 for T94l, point 1): no `PRINCIPAL_METHODS`, vocabulary or spec change.
- **Earlier parts:** the identity (T31), custody (T32, T50), governance and restore (T71), the erase coordinator (T83), retention and the hold (T84).
- **The live closures:** REQ-PLAT-530, -312, -514, -524 and -525 on LV-08 (T107, then T121), less T107's AC3 and AC4, which the operator accepted as later-phase items on D-T94m.1-1 (addendum 21, item 32); REQ-DX-110 on LV-01 (T101, then T121).
~~~~

### 13.5 The records

Round 4's deliverable 9:

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:205–221`:

~~~~markdown
9. **Records.**
   - Two ADRs (AC9).
   - **The deferral rows** (AC8):
     - D-T50-4 is flipped DONE under the date rule, its T71 and T83 parts and T94l's `erasureBody` clause landed (its notes), or carries its met-not-flipped note;
     - D-T84-5 is flipped DONE under the date rule, its gate met by T94f and T94h (its notes), or carries its met-not-flipped note. Either names the C0 refusal and the test-only proof (worker ruling 1 for T94l). Under the conditional cut, it is noted for T94o and stays OPEN;
     - D-T94-1 takes a dated note naming this ticket's items and their evidence, with no flip.

     No row is deleted.
   - **The row it opens:** one kind-D row for REC.2, holding the ADRs' readings:
     - S4 §5.8's "system stream"; `by`'s source; the order against `ledger.erasure.applied`;
     - a refused commit after a non-idempotent operation;
     - the held store's lane against L6 §4.4;
     - at C0, the refusal of the recovery hold beside D-T94l-1's item 6 (every policy change), so that no release is reachable and a restored store stays held on the composed host; the test-only identity's `data.policy` extension;
     - the C1 `data` namespace, against ADR-136's revisit trigger, which the insert's follow-up row D-T94m.1-1 also names;
     - a restriction's scope; `keystore.initialized`, unstated.
   - **No leg row of its own,** and no close. The follow-up row for T107's AC3 and AC4, D-T94m.1-1, is opened at this insert's commit by the coordinator (ledger lines § 6.4), not at the close. REQ-DX-110's LV-01 leg row is opened by the split's last insert, T94o, which closes the id and D-T94-1.
   - **The move.** The run ledger and the PR body record each moved item with the rulings' paths and SHA256s (§ Load).
~~~~

The T107 note:

Verbatim from `round-4/ledger-lines.md:62–66`:

~~~~markdown
### 5.2 `111_T107__lv-08-keystore-destroy-and-ratchet.md`

```
> Amended <date>: at C0 no principal session can carry `data.policy`, since `PRINCIPAL_METHODS`, the closed C0 principal-method registry (SD-110; REQ-PLAT-505; spec §9.6's C0 method rows), registers no `data` namespace. So the composed host refuses every retention override and every restored store's recovery hold before any record, and no restored store there leaves hold (T94m.1, `095m_T94m.1__custody-facts-and-retention-ports.md`, the run-time insert at chain row 95m of `00_MANIFEST.md`; the coordinator's ruling 0 for T94m.1 of 2026-12-02, `2026-12-02-T94m.1-ruling-0.txt`, a gitignored work file, SHA256 `affe0c159c7daa37e0b995b2bfc51a8f91ab8d6bc0d4e64a7e32eb035890993e`, point 2). So AC3's restore into a fresh installation and AC4's authorized finite override (HOST-08a) cannot be met on the composed host at C0. Both wait for C1's `data` namespace, against ADR-136's revisit trigger. The operator accepted both as later-phase (C1) items on 2026-12-02 (addendum 21, item 32, in `2026-11-20-operator-decisions.txt`, a gitignored work file, SHA256 `0008b1e75e2bdeac4c09ca92d760279fcb32adb2287aa587c3a1efc25efd45f4`), verbatim: "Accept as later phase (Recommended)"; its option read: "Record the two checks as later-phase (C1) items in the gate readout, in your words, with a follow-up row. The refusals shipped so far stay as they are." So the GATE-G1 readout records both checks as later-phase items in the operator's words, and the follow-up row is `DEFERRALS.md`'s D-T94m.1-1, opened at T94m.1's insert. Nothing else here changes.
```
~~~~

The note on D-T84-5:

Verbatim from `round-4/ledger-lines.md:86–90`:

~~~~markdown
### 6.3 D-T84-5

```
 — <date> coordinator: T94m.1 (95m, after T94m) binds this row's `authorize` and restore ports. At C0 production refuses the recovery hold as well as every override and restriction, so no release is reachable, and a restored store stays held on the composed host until C1's `data` namespace; the operator accepted that consequence for T107's AC3 and AC4 as later-phase, on D-T94m.1-1. Under T94m.1's conditional plan-check cut, this row's items go to T94o.
```
~~~~

The C1 row, which becomes D-T94m.3-1:

Verbatim from `round-4/ledger-lines.md:92–98`:

~~~~markdown
### 6.4 A new row: D-T94m.1-1, the follow-up row for T107's AC3 and AC4

Appended at the end of `DEFERRALS.md`, after D-T94m-1 (the last row at d69178a5), at this insert's commit, by the operator's answer (addendum 21, item 32). It is opened by the coordinator at this insert, not at T94m.1's close, so that T107's note 5.2 names a row that exists. T94m.1's own REC.2 row, at its close, takes the next number. No cell holds a `|`.

```
| D-T94m.1-1 | kind V. LV-08's two checks the composed host cannot meet at C0, accepted by the operator as later-phase (C1) items: T107's AC3, a restore into a fresh installation, and its AC4, HOST-08a's authorized finite retention override (`leg-corrections.csv` line 24), the parts of REQ-PLAT-514's and REQ-PLAT-525's LV-08 HOST legs (D-T84-1) that need a principal session for `data.policy` | No C0 principal session carries `data.policy`: `PRINCIPAL_METHODS`, the closed C0 principal-method registry (SD-110; REQ-PLAT-505), registers no `data` namespace, so the composed host refuses every retention override and every restored store's recovery hold before any record, and no restored store leaves hold (T94m.1, `095m_T94m.1__custody-facts-and-retention-ports.md`; worker ruling 1 for T94l). The operator's answer of 2026-12-02 (addendum 21, item 32, `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 0008b1e75e2bdeac4c09ca92d760279fcb32adb2287aa587c3a1efc25efd45f4), verbatim: "Accept as later phase (Recommended)"; its option read: "Record the two checks as later-phase (C1) items in the gate readout, in your words, with a follow-up row. The refusals shipped so far stay as they are." | C1's `data` namespace, against ADR-136's revisit trigger · trigger: the round whose spec registers `data.policy` in a principal-method namespace · owner: that round's decomposition. Scoped to C1, so it holds no round-1 gate | On a composed host whose principal session carries `data.policy`: T107's AC3 (a restored store leaves hold by the operator's recorded release, its restore's `keystore.restore.applied` and hold recorded) and AC4 (HOST-08a's authorized finite override recorded), bound to the composed run's build and stores (SR-03) | T94m.1's production refusal before any record and its bindings under the test-only identity, fixture-verified at its close; until then T94l's refusals (`packages/sdk/test/engine-governance.test.ts`) | OPEN — <date> coordinator: opened at T94m.1's insert, by the operator's answer above; the GATE-G1 readout records both checks as later-phase items in the operator's words. |
```
~~~~

How the T107 note and the row were settled:

Verbatim from `round-4/notes.md:327–334`:

~~~~markdown
### 11.6 The T107 note and the follow-up row

- **5.2** now ends: "Both wait for C1's `data` namespace, against ADR-136's revisit trigger. The operator accepted both as later-phase (C1) items on 2026-12-02 (addendum 21, item 32, …), verbatim: "Accept as later phase (Recommended)"; its option read: "Record the two checks as later-phase (C1) items in the gate readout, in your words, with a follow-up row. The refusals shipped so far stay as they are." So the GATE-G1 readout records both checks as later-phase items in the operator's words, and the follow-up row is `DEFERRALS.md`'s D-T94m.1-1, opened at T94m.1's insert. Nothing else here changes." The rest of 5.2 is unchanged.
- **The follow-up row is a `DEFERRALS.md` row,** so this insert opens it: D-T94m.1-1, kind V, drafted in ledger lines § 6.4.
  - It is appended at the end of the file by the coordinator at this insert's commit, so that T107's note names a row that exists.
  - It is scoped to C1, unblocked by C1's `data` namespace (ADR-136's revisit trigger), and it holds no round-1 gate.
  - T94m.1's own REC.2 row, at its close, takes the next number.
- **D-T84-5's insert note (6.3)** points to it. The contract's AC8 and Records name it, and the live closures exclude the two checks.
~~~~

The D-T84-1 point:

Verbatim from `round-4/notes.md:370`:

~~~~markdown
1. **D-T84-1** (OPEN, kind V: the LV-08 HOST legs of REQ-PLAT-514 and -525, HOST-08a, at T107) still asks for the restore and the authorized override on the host at GATE-LIVE-0. The operator's answer covers those two checks, and D-T94m.1-1 holds them. This insert does not take D-T84-1, so it drafts no note on it, but a one-line coordinator note pointing it at D-T94m.1-1 would keep GATE-G1 from reading the row as owed in full.
~~~~

**The one-line note on D-T84-1**, drafted here for T94m.3's drafter (new, not from round 4). Append it at the end of D-T84-1's status cell, which reads `OPEN` at d69178a5:

~~~~
 — <date> coordinator: the two checks of this row's HOST legs that need a principal session for `data.policy`, T107's AC3 (a restore into a fresh installation) and AC4 (HOST-08a's authorized finite override), are later-phase (C1) items by the operator's answer of 2026-12-02 (addendum 21, item 32), held on D-T94m.3-1. The rest of this row stands.
~~~~

The T95 point on decision 5 (not drafted; T94m.3's drafter reads the split's `plan.md` § 12, SHA256 `daa4aedabfcd6e9d6040d94d7e8953fed3f8291c3d07a6766107fbd1fc3a7b37`, and T95's contract at its reading point):

Verbatim from `round-4/notes.md:372`:

~~~~markdown
3. **T95's note on decision 5** (the split's plan, § 12: "T95 (… erase and policy to decision 5)") is not drafted here, since ruling 2 asks only for T107's. T95's committed notes already read T94m.1 for the ports (:124).
~~~~

The notes for T94n's and T94o's drafters:

Verbatim from `round-4/ledger-lines.md:118`:

~~~~markdown
- **T94n's drafter** (the composed resume, part I; depending on T94 to T94m.2, as T94m's ledger lines § 8 read the plan's "T94m.1"): no item of T94m.1's. A resumed run on a restored store stays refused `recovery_hold` at C0 on the composed host, since production refuses the hold (T94m.1's deliverable 4), so no resume case relies on a released restored store.
~~~~

Verbatim from `round-4/ledger-lines.md:126–135`:

~~~~markdown
### 8.2 T94o's drafter

- **`Depends on`:** gains T94m.1 and T94m.2.
- **The docs page** describes T94m.1's two ADRs:
  - the custody facts on the composed build: the five kinds, the recorder's reach and its custody stream, and the held store's lane;
  - retention authority and the restore ports at C0: production refuses every policy change and the hold, so a restored store stays held on the composed host; the test-only identity; the C1 `data` namespace, with the operator's answer (addendum 21, item 32) and the follow-up row D-T94m.1-1.

  Its claims table states each at no layer above `fixture-verified`, with REQ-PLAT-514's, -524's, -525's, -530's and -312's LV-08 legs named.
- **T94m.1's conditional plan-check cut,** if taken: its deliverables 4 to 6, D-T84-5's `authorize` and restore ports with the test-only identity, about 540, `sdk`-only. With it go AC4 and AC5, D-T84-5's flip or note, and the second ADR. The held store's lane stays T94m.1's. T94o already holds T94l.1's cut 2 (about 495) and T94m's cut 2 (about 65) beside its own about 915, so this cut takes it to about 2,015. The split's overflow rule (its ruling 0, point 5) then moves T94l.1's cut 2 to T94n.1, or to a contingency T94n.6 before T94o, and keeps T94m.1's cut at T94o. The coordinator decides at T94m.1's checkpoint.
- **The closes:** D-T94-1's close names T94m.1's items, and REQ-DX-110's close counts T94m.1's part. D-T94m.1-1 stays OPEN for C1; it is no close of T94o's.
~~~~

### 13.6 The figures and notes

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:341`:

~~~~markdown
- **The ids this ticket binds but does not stamp:** REQ-PLAT-530 and REQ-PLAT-312 (T50's), REQ-PLAT-514, REQ-PLAT-524 and REQ-PLAT-525 (T84's), and REQ-PLAT-505 (T31's). Each landed at its own layer, and its legs are its own rows. The PR names each binding.
~~~~

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:354–359`:

~~~~markdown
  4. **A held store admits no custody fact** without deliverable 3's lane (form (b), ruling 0 for T94m.1, point 1).
  5. **At C0, production refuses every policy change and the hold, so no release is reachable** (deliverable 4; ruling 0 for T94m.1, point 2).
  6. **The ports bind only for a restored store given the input,** so a fresh store's governance is unchanged (deliverable 5).
- **Points ruled by the coordinator's ruling 0 for T94m.1** (form (b) taken; form (a) declined, since a crash between the restore and the release would lose the fact):
  1. **The held store's lane** (deliverable 3): form (b), one narrow `ledger` change, taken (point 1). Form (a), the fact deferred to the store's first write after the release (notes.md § 6), is declined.
  2. **The C0 consequence for LV-08.** At C0 production refuses every policy change and the hold, so no release is reachable, a restored store stays held on the composed host, and no retention override is recorded there. T107's AC3 ("a restore into a fresh installation") and AC4 (HOST-08a's authorized finite override) cannot be met on the composed host at C0. So T107's contract takes a dated note (ledger lines § 5.2). The operator accepted both as later-phase (C1) items on 2026-12-02 (addendum 21, item 32), recorded in the GATE-G1 readout in the operator's words, with the follow-up row D-T94m.1-1 (opened at this insert's commit).
~~~~

Verbatim from `round-4/095m_T94m.1__custody-facts-and-retention-ports.md:375–387`:

~~~~markdown
- **Size** (the coordinator's ruling 1 for T94m.1, point 5). On the coordinator's prices (an `sdk` case about 46 lines, a part's case about 40, source about 1.975 times its plan), about 1,610 changed lines raw at the band's middle, against a read budget of about 1,750. By deliverable:
  - 1, the kinds: `contracts`, a plan of 75, about 150; `kind-fields.json` about 5; `keystore`, a plan of 40, about 80, and one case, about 40: about 275;
  - 2, the recorder: `sdk`, a plan of 85, about 170; eight `sdk` cases, three of them mutants, and T94l's erase case's added assertions, about 390: about 560;
  - 3, the held store: `ledger`, a plan of 10, about 20, and one case, about 40; two `sdk` cases, one a mutant, about 92; and the restored-store world, about 80: about 230;
  - 4, `authorize`: `sdk`, a plan of 15, about 30; three `sdk` cases, one a mutant, and T94l's surface case's changed assertions, about 150: about 180;
  - 5, the restore ports: `sdk`, a plan of 30, about 60; six `sdk` cases, one a mutant, about 276: about 335;
  - 6 to 8: the test-only identity's extension, about 25, and the scan's additions, about 5: about 30.

  By file: `contracts` about 150; `kind-fields.json` about 5; `keystore` about 120; `ledger` about 60; `sdk`'s `src/defaults/` about 255; `sdk`'s nineteen new cases about 875; the restored-store world about 80; T94l's two re-run cases' assertions about 35; the test-only identity and the scan about 30.

  Recent landings ran from 2% under to 16% over their figures (T94k.1 1,717 against 1,760, T94k.2 1,718 against 1,475, T94k.3 about 1,568 against about 1,465, T94l about 1,535 against about 1,345), but T94l.1 and T94m ran to about 1.59 and 1.78 times their insert prices, so this ticket lands near 1,500 to 1,775 on its first figure and about 2,000 in the worst case. Deliverable 3's figure already holds form (b)'s `ledger` lane and case, about 60. The restored-store world (a store backup restored into a new StoreId, composed over the same custody root with the input) is new `sdk` test support, about 80 beside T94l's `governance-support.ts` (96 lines), so the middle is nearer 1,610 and the top past 1,750: near 1,580 to 1,870, or about 1,835 at T94l's 14% overrun. It is built with deliverable 3, whose composed case first needs a held restored store, and deliverable 5 reuses it.
- **The worker's checkpoint** (ruling 1 for T94m.1, point 5). The worker builds deliverables 1 to 3 first (the custody facts, the recorder and form (b), with the restored-store world), about 1,065 at the middle, then measures. If the count is above about 1,210, so that deliverables 4 to 6's about 540 would pass the read budget, the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. The coordinator then rules the conditional cut. **If T94l.1's or T94m's overrun holds, that cut is certain:** at 1.59 to 1.78 times, deliverables 1 to 3 pass about 1,690 to 1,900, and even a landing of about 2,000 in all gives them about 1,320, each above 1,210. The trigger is met by any overrun above about 14%.
- **The conditional plan-check cut:** deliverables 4 to 6, D-T84-5's `authorize` and restore ports with the test-only identity's extension, about 540, to T94o, since they are `sdk`-only. Deliverable 3's lane, its cases and the restored-store world stay here. Until the cut lands, governance binds no `authorize` and no restore ports, so it answers `override` and `restrict` `authority_unavailable` and `holdRestored` `seam_missing`, appending nothing, as T94l's surface case reads (`sdk/test/engine-governance.test.ts:149–153`). AC4 and AC5 read "Moved to T94o", and D-T84-5 is noted for T94o. No further cut keeps every security case; past this one, the coordinator rules. **T94o's load:** T94o already firmly holds the disclosure gate and plaintext export (T94l.1's cut 2, about 495) and the held-orchestrator case (T94m's cut 2, about 65) beside its own about 915, so this cut takes its middle to about 2,015, past its read budget. Its overflow rule (the coordinator's ruling 0 for the T94n split, point 5) then applies: T94l.1's cut 2 moves to T94n.1 if T94n.1 has not started, else to a contingency T94n.6 at row 95n before T94o, and T94m.1's cut stays T94o's. The coordinator decides at this worker's checkpoint.
~~~~

### 13.7 What changed since round 4, for T94m.3's drafter

1. **Names.** Read T94m.3 for T94m.1 throughout §§ 13.1 to 13.6, except where a line names T94m.1's recorder or kinds. The file is `095m_T94m.3__retention-ports-and-held-store.md`, the row 95m after T94m.2's, and the branch `stevenvitali/heniochos-spec1-t94m-3`. It depends on T94 to T94m.2, T94m.1 among them, since its restore port reaches custody's restore through T94m.1's recorder.
2. **Deliverable 3's composed case.** T94m.1's recorder refuses every recorded operation on a held store, the restore among them, before custody is called, and its own case covers the ratchet's refusal there. So T94m.3:
   - admits the restore's fact on the lane;
   - narrows T94m.1's refusal for a restore only;
   - keeps the restore half of round 4's composed case, with a mutant that leaves the restore refused there and so records no hold.
3. **The records:**
   - **D-T94m.1-1 becomes D-T94m.3-1,** opened at T94m.3's insert. The T107 note names T94m.3, its file and that row, and cites ruling 3 for T94m.1 (`docs/planning/work/_coordinator/2026-12-02-T94m.1-ruling-3.txt`, SHA256 `9d07a896d174108794d579b9b5a695455629e0f1a6cc8d648e00990b9ae84a40`) beside ruling 0;
   - **T94m.1's REC.2 row** is D-T94m.1-1 at its close. T94m.3's own REC.2 row takes the readings of round 4's deliverable 9 for deliverables 3 to 6: the held store's lane against L6 §4.4; the C0 refusal of the recovery hold beside D-T94l-1's item 6; the test-only identity's `data.policy` extension; the C1 `data` namespace against ADR-136's revisit trigger; a restriction's scope;
   - **D-T84-5** is flipped or noted at T94m.3's close. At T94m.1's insert, D-T84-5's note (T94m.1's ledger lines § 6.3) re-points every committed line naming T94l, T94m or T94m.1 for its ports to T94m.3, T94's :117 among them;
   - **T94o's docs-page note** (§ 13.5, round 4's § 8.2) is T94m.3's ADR's half. T94m.1 names no conditional cut, so round 4's "conditional plan-check cut … to T94o" lines (§§ 13.2, 13.5, 13.6) do not carry. T94m.3 prices its own under ruling 3 for T94m.1, point 1: about 1.7 times the earlier figures, cut before review if its middle at that rate passes about 1,750.
4. **The ADR.** T94m.3 owns one ADR: round 4's second (§ 13.3), plus the first ADR's bullet "the held store's lane, amending ADR-278". T94m.1's ADR (ADR-329 at d69178a5, if no other lands first) states the restore fact's interim, which T94m.3's ADR closes.
5. **The seam.** T94m.3 changes:
   - in `ledger`, the lane in `sqlite.ts`, with its case and version;
   - in `sdk`, the `authorize` binding, the restore ports, the one `LiveCoreDeps` member (so `sdk` moves a pre-1.0 major) and the test support, the restored-store world and the extended `erasingIdentity` among it.

   It changes no `contracts` or `keystore` `src` (T94m.1's), and T94m.1's recorder only where its held-store refusal is narrowed for a restore. Its stop rule keeps round 4's items for 3 to 6 (§ 13.4).
6. **The T94n note** (§ 13.5) reads "T94m.3's deliverable 4" for "T94m.1's deliverable 4".
7. **Out of scope.** Round 4's lines on the C1 `data` namespace and the live closures (§ 13.4) are T94m.3's, with D-T94m.3-1.

### 13.8 T94m.3's figures at both prices

From round 4's figures (§ 13.6), at the earlier prices and at 1.7 times:

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 3, the held store's lane: `ledger` 20 and one case 40; two `sdk` cases 92; the restored-store world 80 | about 230 | about 390 |
| 4, `authorize`: `sdk` 30; three cases and T94l's surface case's changed assertions 150 | about 180 | about 305 |
| 5, the restore ports: `sdk` 60; six cases 276 | about 335 | about 570 |
| 6, the test-only identity's extension 25, and the scan's additions 5 | about 30 | about 50 |
| **T94m.3** | **about 775** | **about 1,320** |

That is under the read budget of about 1,750 at 1.7 times. Deliverable 3's two `sdk` cases are kept at round 4's price: the restore half of the composed case and its narrowing mutant (§ 13.7, item 2). T94m.3's drafter re-prices at its own reading point.

## 14. Close of revision 3

The scratch directory `scratchpad/T94m.1-draft/`, with its shim, scripts, archive copy (already deleted at 2026-12-02T23:58:02Z) and validator output, was deleted at 2026-12-03T00:01:35Z. Nothing of this revision remains outside `inserts/T94m.1/`.
