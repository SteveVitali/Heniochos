# T94m.3 — drafter's notes

The T94m.3 insert drafter (Claude Code, claude-opus-5-5, xhigh) drafted from 2026-12-03T00:22:10Z, under the coordinator's START `docs/planning/work/_coordinator/2026-12-03-T94m.3-drafter-start.txt`, re-hashed equal (`e4853902…61e7`) before it was read. The reading point is e2a9fc1e (T94m.1's insert), whose code is d69178a5's (T94m's close). This is Phase 3 of a scoped decompose-spec mode=extend; Phase 4 is the coordinator's reviewers'.

## 1. Inputs, re-hashed

- **Matched, before reading** (2026-12-03T00:22:10Z), each against the START's SHA256:
  - T94m.1's frozen `round-4/` contract `48444099…12cb`, ledger lines `8591cc86…2f6f` and notes `c54ad78d…acc3`;
  - T94m.2's frozen `round-2/` contract `4683e292…4be6`. Its ledger lines and notes there are not pinned by the START, so I did not read them;
  - the split's `plan-r2.md` `3df3e0fe…f67b` and `carries-r2.md` `79a75d28…21ab`;
  - rulings 0, 1, 3 and 4 for T94m.1, worker ruling 1 for T94l, ruling 2 for the T94n split;
  - the chain notes `655a757d…97cf`. I read their sections for T46, T50, T71, T83, T84 and T94h to T94m, and "Records", and the T11, T18, T31 and T61 lines the contract's hints cite. T46's and T83's hold nothing for this ticket, so the contract's Load names T31, T50, T71, T84 and T94h to T94m.
- **Hashed and read, not pinned by the START:** the operator's decisions (`0008b1e7…45f4`, the hash the committed records give), addendum 21 only; `BUILD/tools/accepted-warnings.txt` (`5fb8bf1e…7167`, 69 lines, ending at T94m.1's line).
- **Read at e2a9fc1e, one file at a time,** through `git show`:
  - T94m.1's review record (README, `review-1.md` `4f5cc27a…`, `review-2.md` `8cddc249…`, `notes.md` `07b19f87…`, §§ 11 to 13 whole) and its committed contract (`d105166d…`);
  - T107's contract (`3ce476b0…`), T95's (`049b7418…`), T94's notes, and T94l's contract by search;
  - ADR-136, ADR-190, ADR-278, ADR-311 (decision 8), ADR-325, ADR-327 whole or by section; ADR-299, ADR-307, ADR-323, ADR-324 and ADR-328 for the decisions cited;
  - `DEFERRALS.md` (`7a7007c4…`) rows D-T84-1, D-T84-5, D-T84-6, D-T50-4, D-T94-1 and D-T94l-1 in full;
  - the manifest (`dc1026eb…`) sections the START names; `LEDGER.md` (`57866334…`) by the diff;
  - the code § 2 lists, and the spec's rows (`116c9cc4…`, equal to the manifest's Identity pin).
- **Cited from committed records, not opened** (none is in the START's pinned set): ruling 1 for T94 (`a9ba588a…`), ruling 2 for T94l (`b9c1e919…`) and ruling 3 for T94m (`c4ce7420…`). Each hash is the one the committed contracts and rows give. Also not opened: the first split plan, `plan.md`. Decision 5 is taken from `carries-r2.md` § 1 ("the C0 `data` namespace (decision 5, accepted as C1, no unit); T95's principal-session erase flow (the same answer)"), `plan-r2.md` § 6 ("Decision 5 has no unit") and T94m.1's notes § 13.5.

## 2. The lines re-cited at e2a9fc1e

Every cite in the contract was read at e2a9fc1e. Its code is d69178a5's, so § 13's lines from round 4 held except where noted below.
- **Held as § 13 gives them:**
  - `sqlite.ts` :25–30, :83–85, :495–498, :505–511, :574–577, :614, :730–731, :1030;
  - `governance.ts` :160–171, :193, :197, :525–535, :992–1013, :1014–1107, :1023–1027, :1029–1032, :1034–1037, :1108–1133, :1121–1126;
  - `retention.ts` :146–154, :413–428;
  - `identity.ts` :93–96, :105–120, :232–240, :273–288, :337–354;
  - `vocabulary.ts` :267–283, :286–295;
  - `keystore.ts` :149–163, :157–162;
  - `live.ts` :82–95, :89–94, :209–223, :270–273;
  - `composed-engine.ts` :142–157, :145, :295–311, :348–354, :358–370, :628–642;
  - `engine-governance.ts` :50–70, :91–209, :93–104, :106–152, :171–198;
  - `erasure-support.ts` :13–54; `engine-support.ts` :75–76, :82; `engine-erasure.test.ts` :33–36; `engine-governance.test.ts` :115–155, :137, :149–153;
  - `restore.test.ts` :186–246; `census-world.ts` :612–615.
- **Corrected:** the ciphertext rule is `ledger.ts:1022–1045`, not :1022–1035; the refusal runs to :1045.
- **New cites** (not in § 13):
  - `sqlite.ts` :889–893 (a lane commit is read as a release only for a `recovery_release` record) and :1034–1039 (`restore_target_exists`);
  - `keystore.ts` :643–654 (the restoring port drops its own leases);
  - `custody.ts` :1021–1079 (`backupRestore`), :1051–1057 (`backup_epoch_retired`) and :1073–1074 (every lease and writer ended);
  - `roles.ts` :250–261 (each scoped port's own client) and :304 (the store's one ledger path);
  - `engine-governance.ts` :53 (`GovernanceInputs.custody`); `live-safety.test.ts` :95–145 (T94b's scan and its mutants); `live-support.ts` :172–178 and `composed-support.ts` :340, :377 (how `exports` reaches `LiveCoreDeps` in tests); `restore.test.ts` :109–111 (the backup by `VACUUM INTO`); `vocabulary.ts` :282 (`data.policy`);
  - spec:4472, :2558, :2562, :2563, :4681 and :2554. REQ-PLAT-530 is dropped from round 4's bound ids, since it is T94m.1's (erasure receipts).
- **Marked for the pre-review revision:** `roles.ts`'s custody start and the recorder **[T94m.1]**, and `composed-engine.ts` below `lateHandle` (:226–265) **[T94m.2]**. T94m.2's round-2 contract (§ 7) changes `lateHandle` there, and `run-broker.ts`, `run-model.ts` and `composed-run.ts`, none of which this contract cites.

## 3. The choices

1. **Numbering.** Round 4's deliverables 3 to 6 are this contract's 1 to 4, and its host safety, seam and records 5 to 7. The ACs follow: AC1 is the lane, AC2 `authorize` and the identity, AC3 the ports, then AC4 to AC8.
2. **The narrowing** (§ 13.7, item 2). Deliverable 1 admits the restore's fact on the lane and narrows T94m.1's held-store refusal for a restore only. Its composed case keeps the restore half of round 4's case, with a mutant that leaves the refusal whole, and its ratchet half stays T94m.1's. T94m.1's own held-store case refuses all five operations, so its restore assertion changes here. The seam allows that one assertion, and the ADR names it.
3. **The lane's refusals.** The `ledger` case names each refused write ruling 0 asked for: another `keystore.*` kind, the fact beside another record, the fact on a recovered or run stream, and a maintenance commit. The lane is read as one more disjunct over the whole commit, so a mixed group is refused. The "mutant" is the one ruling 1 names, and the case fails against it.
4. **The restore ports' sources.** `credentials` reaches custody's restore through the `keystore()` port T94m.1 wraps. `GovernanceInputs.custody` gains `keystore`, an internal type, which the engine plane's custody input already holds (`composed-engine.ts:145`). The input reaches governance as `exports` does. Its name and shape are the worker's.
5. **Custody's restore and the scoped ports** (new, from the code). Custody's restore ends every lease and writer it gave out (`custody.ts:1073–1074`). The restoring port drops only its own (`keystore.ts:643–654`), and each scoped port keeps its own client (`roles.ts:250–261`). So the contract asks the ADR how the scoped ports meet a restore, and whether `holdRestored` and `releaseHold` join `serially`. It adds a stop-rule item for a `keystore` change. I did not design the answer: it is a point left to the worker, and the size holds no case for it.
6. **The restored-store world's order** (new, from the code; Notes, settled item 5).
   - Custody's restore needs the backup's KEK epoch, so the keystore backup is taken after the last destroy the world needs.
   - The store role opens the layout's one ledger path, which `restoreSqliteStore` will not overwrite. So the source store's file is moved aside inside the test's root before the restore.
   - Custody has no escrow, so the world must reuse the same custody root: a fresh custody's KEK unwraps nothing of the backup.
7. **The security checks** (START). Each is stated with the case that fails without it, under **enforced safety by default**. The test-only identity's check is new. It adds an import check to T94b's source scan (no `src/` or `child/` module imports a `test/` module), with a mutant, because no landed case catches a test-only identity reaching `src`: the production cases use an unwidened session, which the test-only identity passes straight to the host. The "no public input reaches a test seam" check is met by adding no test-only member or option to any `src` type. `pnpm api` shows the input member as the only print change.
8. **The census** (START). Nothing this ticket binds touches a run-bound part: every binding is made in the engine plane at the engine role's start (ADR-325 decision 8), and the census builds its own composition (`census-world.ts:612–615`). So the census gains nothing, and `test/census.ts` and `census-world.ts` are outside the seam.
9. **The records.**
   - D-T94m.3-1 is § 13.5's row with T94m.3's names, ruling 3 for T94m.1 added to its "why deferred".
   - The T107 note is § 13.5's with T94m.3, its file, the Plan extensions pointer and ruling 3 beside ruling 0.
   - The D-T84-1 note is § 13.5's, verbatim.
   - The T95 note is new (§ 5 below).
   - D-T84-5's insert note is round 4's 6.3 adapted; it says only what the 2026-12-02 and 2026-12-03 notes on that row do not.
   - D-T94-1's note names this insert, without "the closes stay T94o's", which review 2 of T94m.1 found repeats T94m's close note.
   - The close's REC.2 row is D-T94m.3-2, since the insert takes D-T94m.3-1.
   - At the close, D-T50-4 takes a note ending the restore fact's interim, and D-T94l-1 one tying its reading (6) to the REC.2 row. The START lists both rows as in scope, and each would otherwise be left stale.
10. **The conditional cut** (§ 4 below). Round 4 named none for these deliverables beyond T94o, and T94m.1's notes § 13.7 say round 4's cut to T94o does not carry. Under the START's rule, the middle at 1.7 times is under about 1,750, so no cut is taken before review. One is named for the checkpoint: deliverable 3, the restore ports, to a new insert directly after this one. Deliverables 1, 2 and 4 stand without it, and its interim is fail-closed: `holdRestored` answers `seam_missing`. No T94n unit takes it: the lightest, T94n.7 (1,105) and T94n.9 (1,139), would reach about 1,693 and 1,727 at 1.7 times with an unrelated item.
11. **The chain notes** take no pin in the contract, as T94m.2's draft does, since they are revised at each close. The START's hash is recorded here (§ 1).

## 4. The size, by file and deliverable

Prices: an `sdk` case about 46 lines, a part's case about 40, source about 1.975 times its plan; then 1.7 times those (ruling 3 for T94m.1, point 1).

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the lane: `ledger` 20; its case 60; the narrowing 10; two `sdk` cases 92; the restored-store world 80 | 262 | 445 |
| 2, `authorize`: `sdk` 30; three cases and T94l's changed assertions 150 | 180 | 306 |
| 3, the ports: `sdk` 60; six cases 276; the input through test support 10 | 346 | 588 |
| 4, the identity: its extension 25; the scan's check and mutant 30 | 55 | 94 |
| **T94m.3** | **843** | **1,433** |

| file | earlier prices | at 1.7 times |
|---|---|---|
| `ledger/src/sqlite.ts` (a plan of 10) | 20 | 34 |
| `ledger`'s tests | 60 | 102 |
| `sdk`'s `src/defaults/` (plans of 5, 15 and 30) | 100 | 170 |
| `sdk`'s cases (eleven, two mutants among them, and T94l's assertions) | 518 | 881 |
| `sdk`'s test support (the world 80, the input 10, the identity 25) | 115 | 196 |
| the scan's check | 30 | 51 |

- **Against § 13.8** (about 775 and about 1,320; its rows sum to about 778): about 65 more. That is the `ledger` case's refusals (20), the narrowing (10), the input's passage through `engineWorld` and `composed-support.ts` (10), and the scan's check beyond round 4's 5 (25).
- **Against the read budget** of about 1,750: under it at 1.7 times; about 1,340 and 1,500 at T94l.1's and T94m's overruns (1.59 and 1.78 times the earlier prices); past it only above about 2.08 times, about 22% over the 1.7-times figure. So no cut before review.
- **The checkpoint:** deliverables 1 and 2 and the identity's extension, 467 at the earlier prices, 794 at 1.7 times. The rest is 376. Stop past about 970 (1,750 × 467 / 843).
- **The conditional cut:** deliverable 3, 346 (588 at 1.7 times), to a new insert after T94m.3.

## 5. The T95 note on decision 5

- **The gap in T95's text.** T95's notes of 2026-12-02 say a retention change and a restored store's hold "need T94m's `authorize` and restore ports … and are refused until it lands" (:120). They also say the production binding refuses every policy change at C0 (:124).
- **What the note says.** Read with T94m.3, :120 overstates the cure: at C0 both stay refused after T94m.3 lands, the release with them, and so does a principal session's erase (ADR-325's Consequences).
- **Its sources.** The note names the operator's answer (item 32), which the T94n split takes as its decision 5 with no unit (`carries-r2.md` § 1). It gives T95's dependency on T94m.3, as the earlier inserts' notes on T95 do, and points LV-08's two checks to D-T94m.3-1.
- **What it does not do.** It opens no row for T95's flows (Point 4 below).

## 6. The validator dry run, and the lengths

**How it ran.** One run, in the foreground, at 2026-12-03T00:41:42Z to 00:42:27Z.
- **The copy:** a fresh `git archive e2a9fc1e` copy in `/usr/bin/mktemp -d "<scratch>/T94m.3-draft/work/X.XXXXXX"`, with `TMPDIR` set to `<scratch>/T94m.3-draft/tmp`, a `mktemp` shim first on `PATH` that keeps every temp file there, and `--json` into that directory. Disk: 30 GiB free.
- **The fills** were stamped 2026-12-03T00:41:37Z, with `<base>` as `e2a9fc1`, `<chainTip>` as `stevenvitali/heniochos-spec1-t94m` and `<rounds>` as `2`. The copy held:
  - a stub row for T94m.2 (`095m_T94m.2__turn-and-interrupt.md`, T94c's contract renamed) after T94m.1's committed row, then this row and contract;
  - the filled Plan extensions line, the PHASE LOG line, and the CURRENT STATE edit (`nextTicket: T94m.1` to `T94m.3`, and `updatedAt`);
  - notes 5.1 and 5.2 at the ends of T107's and T95's contracts;
  - notes 6.1 to 6.3 at the ends of D-T84-1's, D-T84-5's and D-T94-1's status cells, each row keeping its seven cells;
  - the new row D-T94m.3-1 after D-T94m-1, with seven cells and no `|` inside one.

**The result:** exit 0, no violations, 72 warnings.
- the 69 accepted lines, all present;
- this ticket's `reqindex` line, byte-equal to ledger lines § 7;
- the T94m.2 stub's `reqindex` line;
- `~ ledger: LEDGER nextTicket 'T94m.3' is not the lowest chain row that has not landed ('T94m.1'; …)`, since T94m.1 and the stub are unlanded at e2a9fc1e.

Nothing else. The run came after the last edit to the contract and the ledger lines; only this file was written after it, so it is also the re-run the START asks for. The copy was deleted after the run (§ 9).

**The lengths** (`wc -c`, without the newline), as written, then filled:
- the PHASE LOG line: 1,588, then 1,609. With the real chain tip, `stevenvitali/heniochos-spec1-t94m-2`, it is 1,611, under 2,048;
- the Plan extensions line: 3,687, then 3,698; the chain row: 924;
- notes 5.1 and 5.2: 1,800 and 1,813, then 1,808 and 1,821;
- notes 6.1 to 6.3: 349, 561 and 530, then 353, 565 and 534;
- the new row D-T94m.3-1: 2,159, then 2,163;
- the accepted-warning line: 126.

## 7. The binding table, row by row

| row or contract | what this insert does | what T94m.3's close does | evidence |
|---|---|---|---|
| D-T84-5 (kind H) | note 6.2: the C0 consequence for the hold and the release; D-T94m.3-1; the cut's receiver | flips DONE under the date rule, or the met-not-flipped note, naming the C0 refusal, the test-only proof and D-T94m.3-1 | deliverables 2 and 3; its gate met by T94f and T94h (its notes) |
| D-T84-1 (kind V) | note 6.1: the two C1 checks on D-T94m.3-1; the rest stands | nothing; T107 and T121 own it | the operator's answer |
| D-T94m.3-1 (kind V, new) | opened (§ 6.4), scoped to C1 | stays OPEN | T107's note 5.1 names it |
| D-T94-1 (kind H) | note 6.3: this insert and its items | a dated note naming the items and evidence, no flip | T94o closes it |
| D-T50-4 (kind H, T94m.1's) | nothing (its 2026-12-03 note names T94m.3 already) | a dated note: the restore fact's interim ends | deliverables 1 and 3 [T94m.1] |
| D-T94l-1 (kind D) | nothing | a dated note: reading (6) holds the hold and release too, on the REC.2 row | deliverable 2 |
| D-T84-6 (kind D) | nothing (boundary) | nothing | — |
| REC.2 row (kind D, new) | — | opened as D-T94m.3-2 | the ADR's readings |
| T107's contract | note 5.1 | — | ruling 0 for T94m.1, point 2; ruling 3 |
| T95's contract | note 5.2 (depends on T94m.3; decision 5) | — | ruling 3 for T94m.1; carries-r2 |
| T94's and every other contract naming T94l, T94m or T94m.1 for the ports | nothing: D-T84-5's note of 2026-12-03 re-points them (ledger lines § 5) | — | — |

**The seams.**
- **T94m.1** [T94m.1]. T94m.3 uses its recorder through the `keystore()` port (the restore's fact) and narrows its held-store refusal for a restore. Its kinds, bodies, builders, custody stream and queue are unchanged.
- **T94m.2** [T94m.2]. Nothing crosses. T94m.2 changes `lateHandle`, the broker and model plane files and `census-world.ts`'s stand-in. T94m.3 touches none of them and moves no line T94m.2 binds.
- **T94n to T94o.** T94n's note (ledger lines § 8.1) keeps a restored store's resume refused at C0. T94o's page describes the ADR (§ 8.2).
- **`contracts`, `keystore`, `authority`: none.** A `contracts` need is a stop (the START).

## 8. Points for the coordinator

1. **T94m.2's draft** (`round-2/` contract :16 and :190) still names T94m.1 for D-T84-5's ports. Once committed, D-T84-5's note of 2026-12-03 re-points it, but its pre-review revision can read T94m.3 directly.
2. **D-T84-5's flip date.** The row holds 2026-12-01, 2026-12-02 and 2026-12-03, and note 6.2 adds the insert's day. A DONE flip at T94m.3's close needs a day not already in the row (the chain notes' "Records"), or the row takes its met-not-flipped note.
3. **The conditional cut's receiver** is a new insert directly after T94m.3 (T94m.4 is the next free letter at row 95m), lettered and drafted by the coordinator only if the checkpoint trips. It is not a T94n unit.
4. **T95's flows.** D-T94m.3-1 holds LV-08's two checks only, in the operator's words. T95's principal-session policy and erase flows are noted on T95's contract (5.2) and in ADR-325's Consequences, with no row of their own. A row for them, if wanted, is the coordinator's.
5. **The ADR number.** ADR-329 is free at e2a9fc1e. If T94m.1 lands one ADR and T94m.2 two, this ticket's is ADR-332. AC7 asks the worker to re-confirm it.
6. **D-T50-4** may be DONE at T94m.1's close. The close note this contract asks for (the restore fact's interim ends) is then appended to a DONE row, which the append-only rule allows.
7. **The placeholders** `<base>` and `<chainTip>` are T94m.2's close commit and branch.
8. **`sdk`'s move.** The pre-1.0 major lands after any patch T94m.1 or T94m.2 makes, so it is 0.14.0 from 0.13.x.

**Stops:** none. No `contracts` change is needed, no pinned file moved, and the middle at 1.7 times is under about 1,750.

## 9. Host safety, writes and git forms

- **Written:**
  - in `inserts/T94m.3/`: the contract, `ledger-lines.md` and these notes;
  - in `scratchpad/T94m.3-draft/`: two extracts read at e2a9fc1e (`DEFERRALS.md` and the manifest), four code extracts, deleted mid-run, the `mktemp` shim, the apply script, the archive copy, the validator's output and the lengths file.

  Both directories were created before anything was written. Nothing went to another insert's directory, to `/tmp`, to the system temp directory or to the scratchpad root. The shim kept every validator temp file in the scratch directory's `tmp/`. The scratch directory, with the archive copy, was deleted at 2026-12-03T00:45:18Z; only these notes were written after.
- **No `.env`, `local-only-docs/` or term list** was opened, and no network, build, test or install was run. Python ran as `python3 -I -B`.
- **Git forms,** all read-only and none touching the build worktree:
  - `git show e2a9fc1e:<path>` one file at a time, piped to `grep`, `sed` or `shasum`;
  - `git ls-tree --name-only e2a9fc1e` over a few paths;
  - `git grep` at e2a9fc1e over `docs/tickets`, `docs/build` and `docs/adr`;
  - `git diff --stat a4cf3c4 e2a9fc1e`, and one-path `git diff a4cf3c4 e2a9fc1e` over the manifest, `LEDGER.md` and T95's contract;
  - `git archive e2a9fc1e` for the dry run.
- **One slip past the allowed forms:** a read-only `git rev-parse e2a9fc1e`, run once to print the full hash. It wrote nothing.

## 10. Revision 1 (the coordinator's ruling 1 for T94m.3: review round 1 applied)

I revised from 2026-12-03T01:02:56Z, at the same reading point, e2a9fc1e.

### 10.1 The inputs, re-hashed, and the snapshot

- **Matched before reading:** ruling 1 for T94m.3 (`7ee23b70…a927`) and the review (`b266d96e…d917`), each read in full.
- **The snapshot:** `round-0/` holds the coordinator's copy of the first drafts (`628d623b…`, `db5d5097…`, `aaffd5313…`). I copied the same three files to `round-1/` at 2026-12-03T01:03:04Z, mode 444, byte-equal, and wrote nothing there after.
- **Code re-read for finding 1,** at e2a9fc1e: `sqlite.ts:503–522` (`holdLane`, `releasedOnDisk`) and :885–895 (the release read after the commit); `store.ts:98–115` (`CommitRequest`'s `blobs` at :103 and `erase` at :112); `append.ts:1–8` (the envelope, not the payload's meaning). The hole is as the review states. Today every lane record is a hold record, so the read is safe. Once the lane admits the fact, a fact whose body carries a `recovery_release` change would set `released` in memory while `releasedOnDisk` still reads held. The other cites the replacements add were read in the first draft: `composed-engine.ts:299–310`, `engine-governance.ts:189–197`, `custody.ts:1021–1049` and `sdk/src/index.ts:80`.

### 10.2 Each replacement

Applied in the review's order, each old string occurring exactly once: R1, R2, R3, R4, AC34, L:ROW, OWN, CLS, EXP1, EXP2, HSC, APP, L:62, L:52 and MK. None was modified, and none failed to apply.

Then finding 2's token maps:
- «T107's AC3 and AC4» ⇒ «T107's two checks in AC3 and AC4», 4 occurrences in the contract (after AC34) and 4 in the ledger lines: the chain row, the PHASE LOG line, note 6.2 and the § 6.4 heading;
- «its AC3 and AC4» ⇒ «its AC3's and AC4's two checks», 2 occurrences in the ledger lines: the Plan extensions line and the § 5 grep paragraph. The contract's Load line "T107's contract, its AC3 and AC4 (:39–40)" is not a ledger line, so it stays. It names the ACs to read, not what is deferred.

Then ruling 1's point 4: the T107 note (5.1) gains the ruling's sentence, word for word, before "Nothing else here changes." Nothing else in it changed, and D-T94m.3-1 is not widened.

### 10.3 What changed beyond the review, for consistency

- **AC7's lane bullet** adds "with the release read after a lane commit narrowed to the hold's own records", so the ADR records finding 1's fix.
- **The Plan extensions line** says the lane commit carries no erase or blob, the release read takes only the hold's own records, and the release-read mutant fails. **The PHASE LOG line** gains "with its release read narrowed".
- **Load** gains `releasedOnDisk` (`sqlite.ts:513–521`) and `store.ts`'s `blobs` and `erase` (:103, :112).
- **The figures** move as § 10.4 gives them, in the contract's Notes, the Plan extensions line and the PHASE LOG line. The ledger lines' header names this revision, and §§ 7 and 9 point here.

### 10.4 The size, restated, and the checkpoint

Finding 1 adds about 15 at the earlier prices: the release read and the store-level refusal of an `erase` or a blob (source 10, a plan of 5 more), and the case's added refusals (5). This supersedes § 4.

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the lane: `ledger` 30 and its case 65; the narrowing 10; two `sdk` cases 92; the world 80 | 277 | 471 |
| 2, `authorize` | 180 | 306 |
| 3, the ports | 346 | 588 |
| 4, the identity | 55 | 94 |
| **T94m.3** | **858** | **1,459** |

By file, at the earlier prices and at 1.7 times:
- `ledger/src/sqlite.ts`: 30 and 51;
- `ledger`'s tests: 65 and 111;
- `sdk`'s `src/defaults/`: 100 and 170;
- `sdk`'s cases: 518 and 881;
- `sdk`'s test support: 115 and 196;
- the scan: 30 and 51.

At 1.7 times the by-file figures sum to 1,460, against 1,459 by deliverable; the difference is rounding.
- **Against the read budget** of about 1,750: under it at 1.7 times. At T94l.1's and T94m's overruns it comes to about 1,364 and 1,527, and it passes the budget only above about 2.04 times the earlier prices, about 20% over its 1.7-times figure. No cut before review.
- **The checkpoint:** deliverables 1 and 2 and the identity's extension, 482 (819 at 1.7 times). The rest is unchanged at 376. Stop past about 983 (1,750 × 482 / 858).
- **The conditional cut** is unchanged: deliverable 3, 346 (588), to a new insert after T94m.3.

### 10.5 The validator dry run, and the lengths

**How it ran.** One run, after the last edit to the contract and the ledger lines, in the foreground, at 2026-12-03T01:05:37Z to 01:07:26Z.
- **The copy:** a fresh `git archive e2a9fc1e` copy in `/usr/bin/mktemp -d "<scratch>/T94m.3-draft/work/X.XXXXXX"`, with `TMPDIR`, the `mktemp` shim and `--json` inside the scratch directory, as § 6 gives them. Disk: 19 GiB free.
- **What it held:** the same as § 6, filled at 2026-12-03T01:05:37Z: the T94m.2 stub row and contract, this row and contract, the three ledger lines, notes 5.1, 5.2 and 6.1 to 6.3, and row D-T94m.3-1 with its seven cells.

**The result:** exit 0, no violations, 72 warnings.
- the 69 accepted lines, all present;
- this ticket's `reqindex` line, byte-equal to ledger lines § 7;
- the stub's `reqindex` line;
- the `nextTicket 'T94m.3' … ('T94m.1'…)` line.

Nothing else was reported. Only this file was written after the run.

**The lengths** (`wc -c`, without the newline), as written, then filled:
- the PHASE LOG line: 1,633, then 1,654. It is 1,656 with the real chain tip, `stevenvitali/heniochos-spec1-t94m-2`, under 2,048;
- the Plan extensions line: 3,897, then 3,908; the chain row: 938;
- notes 5.1 and 5.2: 2,057 and 1,655, then 2,065 and 1,663;
- notes 6.1 to 6.3: 349, 546 and 530, then 353, 550 and 534;
- the row D-T94m.3-1: 2,179, then 2,183;
- the accepted-warning line: 126.

### 10.6 Points for the coordinator, and stops

1. **The operator point** (ruling 1, point 4) is the coordinator's. The T107 note says so in the ruling's words.
2. **§ 8's points 1 to 8 stand.** Point 4 now reads with finding 2: D-T94m.3-1 names exactly the operator's two checks.
3. **Stops:** none. Finding 1's fix stays inside form (b)'s one `ledger` change. It changes no export, so it needs no `contracts` change and no other part.

### 10.7 Host safety, writes and git forms

- **Written:**
  - in `inserts/T94m.3/`: `round-1/`, once, as the snapshot; the contract, the ledger lines and these notes;
  - in `scratchpad/T94m.3-draft/`: the revision script, the shim, the apply script, the archive copy, the validator's output and the lengths.

  The scratch directory was re-created for this revision and deleted at 2026-12-03T01:07:30Z. Nothing was written to `round-0/` or, after its snapshot, `round-1/`, nor to another insert's directory, `/tmp`, the system temp directory or the scratchpad root.
- **No `.env`, `local-only-docs/` or term list** was opened, and no network, build, test or install was run. Python ran as `python3 -I -B`.
- **Git forms, all read-only:** `git show e2a9fc1e:<path>` one file at a time, and one `git archive e2a9fc1e` for the dry run. Nothing past the allowed forms.

## 11. Revision 2 (the coordinator's ruling 2 for T94m.3: the pre-review revision at T94m.2's close)

I revised from 2026-12-03T12:08:25Z, reading at 3de371ee, T94m.2's close (PR #141), after T94m.1's close 41e535a4 (PR #140).

### 11.1 The inputs, re-hashed, and the snapshot

- **Matched before reading:** ruling 2 for T94m.3 (`92ad64c8…847e`), read in full; the chain notes (`42cce701…f3d4`), their T94m.1 and T94m.2 sections and "Records"; `accepted-warnings.txt` (`dd7cc90b…4e00`, 70 lines).
- **Re-hashed, every work file the contract pins:** ruling 1 for T94 (`a9ba588a…`), ruling 2 for T94l (`b9c1e919…`), worker ruling 1 for T94l (`f3a9d195…`), ruling 3 for T94m (`c4ce7420…`), rulings 0, 1 and 3 for T94m.1 (`affe0c15…`, `9a9d94d6…`, `9d07a896…`), ruling 2 for the T94n split (`c0dbbf83…`), `plan-r2.md` (`3df3e0fe…`), `carries-r2.md` (`79a75d28…`), the drafter START (`e4853902…`) and T94m.1's frozen round-4 contract (`48444099…`). Each matched. **One has moved:** the operator's decisions, `0008b1e7…` to `abd6c016…8b8c`, by addendum 22. I re-pinned it in four places: the contract's Load, notes 5.1 and 5.2, and row 6.4. Addendum 21's item 32 still reads as the notes quote it, word for word ("Accept as later phase (Recommended)", and its option).
- **Committed copies, unchanged at 3de371ee:** T94m.1's review notes (`07b19f87…`) and review 1 (`4f5cc27a…`), T107's and T95's contracts (`3ce476b0…`, `049b7418…`), and the spec (`116c9cc4…`).
- **Read at 3de371ee:** ADR-329 to ADR-333 in full; `custody-recorder.ts` in full; the changed lines of `roles.ts`, `composed-engine.ts`, `engine-governance.test.ts`, `live-safety.test.ts` and `census-world.ts` by one-path diff and `git show`; `custody-recorder.test.ts` and `custody-support.ts` in full; `keystore/src/records.ts`'s `restoreAppliedDraft` and `contracts/src/sources/custody.ts`'s restore body; T94m.1's contract, its deliverable 2; every package's `package.json` version; DEFERRALS' rows that changed or were added since e2a9fc1e, and D-T84-1, D-T84-5 and D-T94l-1 in full; the manifest's T94m.2 row and Plan extensions line; LEDGER's CURRENT STATE and PHASE LOG tail.
- **The snapshot:** `round-2/` is the coordinator's copy of my return 2. I copied the same three files to `round-3/` at 2026-12-03T12:08:35Z, mode 444, byte-equal to `round-2/`, and wrote nothing there after.

### 11.2 Every mark replaced

The contract held 25 **[T94m.1]** and 5 **[T94m.2]** marks. Each now names its landed form:
- **The recorder and its refusals** (ADR-329 decisions 3 to 6): the Goal's two bullets; Load's `roles.ts` (one recorder :221, the start's `keystore` :254, each scoped port :256–269), the recorder's code (`custodyStream` :47–51, its queue :71–76, `principalOf` :79–90, `ready` :92–108, `commit` :110–147, `custody_unrecorded` :148–152, `backup.restore` :224–231; `restoreAppliedDraft`, `records.ts:163–180`), its held-store case and custody support; deliverable 1's gap, narrowing and composed case; deliverable 3's `credentials` and scoped ports; the seam's two lines; the stop rule; Settled item 1; the worker's points; the anchors.
- **The ADR's other decisions:** the restore body (decision 1), the lost fact (decision 10), the interim (decision 11), the sidecar (decision 12), the census (decision 13) and its revisit trigger; in Load, the design anchors, deliverable 1, the sidecar, AC7 and D-T50-4's record.
- **T94m.2** (ADR-330, ADR-331): the reading point (`lateHandle`'s `interrupt` at `composed-engine.ts:262`), Load's contracts and ADRs, `composed-engine.ts`'s moved lines, and the seam's "T94m.2's code" (`lateHandle`, `composed-run.ts`, `run-broker.ts`, `run-model.ts`; ADR-333's `ledger/test/kit.test.ts`).
- The paragraph that explained the marks is gone; the reading point now says what moved and why.

### 11.3 The re-cites

`git diff --stat e2a9fc1e 3de371ee` names 77 files. Of the files the contract cites, five changed:
- `composed-engine.ts` (one line, :262): the guarded identity :295–311 → :296–312 and its check :299–310 → :300–311; `serially` :348–354 → :349–355; the owner index :358–370 → :359–371; `engineGovernance`'s call :628–642 → :629–643; `lateHandle` :226–265 → :226–266. `EnginePlaneInputs` :142–157 and :145 hold.
- `roles.ts` (eighteen lines): `CustodyStart` :61–72 → :62–73; `custodyPort` :210–290 → :210–298; the scoped ports :250–261 → :256–269; `kek-file` :217 → :223; the ledger path :304 → :312.
- `engine-governance.test.ts` (thirteen lines, above the case): the surface case :115–155 → :128–168; its session :137 → :150; its refusals :149–154 → :162–167; its title, newly cited, :129.
- `live-safety.test.ts`: the scan :95–145 → :95–150; newly cited, the `homedir()` mutant over the new modules :133–142, the `TESTS` list :152–173 and its check :213–227.
- `census-world.ts` (two lines above): :612–615 → :614–617.

Every other cited file is byte-identical at both points, each compared by its SHA256 through `git show`: `ledger`'s `sqlite.ts`, `store.ts`, `ledger.ts`, `governance.ts`, `retention.ts`, `system.ts` and `test/restore.test.ts`; `keystore.ts` and `custody.ts`; `vocabulary.ts`; `identity.ts`; `live.ts`, `engine-governance.ts` and `sdk/src/index.ts`; `erasure-support.ts`, `engine-support.ts`, `engine-erasure.test.ts`, `governance-support.ts`, `live-support.ts`, `composed-support.ts`, `reexports.test.ts` and `census.ts`; `docs/contributing/style.md`. The earlier ADRs cited are unchanged; only ADR-329 to ADR-333 and the generated index were added. **The versions** (each `package.json`): `sdk` 0.13.0, `kernel` 0.12.0, `ledger` 0.17.1, `contracts` 0.35.4, `keystore` 0.2.2, `authority` 0.9.0, `documents-yaml` 0.1.1, `instructions` 0.3.0, as the ruling gives them.

### 11.4 What the landed forms changed, beyond the cites

1. **T94m.1's held-store case** is not what the first draft assumed. It holds the store on its descriptor only (`custody-recorder.test.ts:96–104`) and restores over a stand-in port with no custody restore (:84–91). So after the narrowing its restore reaches the stand-in and its fact commits, since the real store is not held. The narrowing bullet now says so, names the assertions that change (:235–237, :241, :243), and leaves the lane's proof to the `ledger` case and the composed case. The earlier text ("reaches custody, which refuses `backup_unreadable`") is withdrawn.
2. **D-T94m.1-1** (T94m.1's REC.2 row) names T94m.3 in its readings (6) and (7). So deliverable 7 and AC6 add a close note there, and the REC.2 row a bullet for their new forms. It repeats no landed note.
3. **D-T50-4** is met, not flipped, at T94m.1's close, and the coordinator flips it on or after 2026-12-04. Deliverable 7's note on it reads "flipped or not".
4. **The scan's `TESTS` list.** T94l and T94m.1 each added their new test files to it, so deliverable 5 does the same (priced 5).
5. **T94l's surface case's title** says the policy changes are refused "until T94m" (:129). The seam allows its re-wording.
6. **`factsOf`** reads the tests' fixed `SCOPE` (`custody-support.ts:21–26`). So the composed case reads a restored store's facts in its form over the new StoreId.
7. **The census:** ADR-329 decision 13 confirms that the census world's custody stand-in never passes through the recorder, so the narrowing reaches no census run.
8. **Hints:** T94m.1's near miss at its close, and T94m.2's watched cases.
9. **The ADR** is ADR-334, the next free number at 3de371ee (AC7). The ledger lines fill the base (`3de371e`) and the chain tip, by the ruling's point 4. `<date>` and `<rounds>` stay.

### 11.5 The size at both prices, and the checkpoint

This supersedes §§ 4 and 10.4. The prices are unchanged (an `sdk` case about 46, a part's case about 40, source about 1.975 times its plan, then 1.7 times those). Two items are added from the landed forms: T94m.1's held-store case's restore assertions (10) and the scan's `TESTS` entries (5).

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the lane: `ledger` 30 and its case 65; the narrowing 10 and T94m.1's case 10; two `sdk` cases 92; the world 80 | 287 | 488 |
| 2, `authorize` | 180 | 306 |
| 3, the ports | 346 | 588 |
| 4, the identity | 55 | 94 |
| 5, the `TESTS` entries | 5 | 9 |
| **T94m.3** | **873** | **1,484** |

By file, at the earlier prices and at 1.7 times:
- `ledger/src/sqlite.ts`: 30 and 51;
- `ledger`'s tests: 65 and 111;
- `sdk`'s `src/defaults/`: 100 and 170;
- `sdk`'s cases: 528 and 898;
- `sdk`'s test support: 115 and 196;
- the scan: 35 and 60.

The rows at 1.7 times round to 1,485 and the files to 1,486; 873 × 1.7 is 1,484.1.
- **Against the read budget** of about 1,750: under it. At the last four inserts' landed ratios (T94m.2 about 1.07, T94m.1 about 1.27, T94l.1 about 1.59, T94m about 1.78) it comes to about 934, 1,109, 1,388 and 1,554. It passes the budget only above about 2.0 times the earlier prices (1,750 / 873), about 18% over its 1.7-times figure. No cut before review.
- **T94m.1's custody support** may shorten the world and the composed cases; no credit is taken.
- **The checkpoint, reset:** deliverables 1 and 2 and the identity's extension, 492 (836 at 1.7 times). The rest is 381: deliverable 3, the scan's check and its `TESTS` entries. Stop past about 986 (1,750 × 492 / 873).
- **The conditional cut** is unchanged: deliverable 3, 346 (588), to a new insert directly after T94m.3. Not taken: the middle at 1.7 times does not pass about 1,750.

### 11.6 The validator dry run, and the lengths

**How it ran.** Two runs, in the foreground, each on a fresh `git archive 3de371ee` copy in `/usr/bin/mktemp -d "<scratch>/T94m.3-draft/work/X.XXXXXX"`, with `TMPDIR`, the `mktemp` shim first on `PATH` and `--json` all in the scratch directory, and no stub. The first, 12:21:24Z to 12:22:04Z (8 GiB free), checked the apply script. The second, 12:22:52Z to 12:23:28Z (7 GiB free), came after the last edit to the contract (`75b2c3fe…6f44`) and the ledger lines (`d26ad15f…9491`). Each copy was removed after its run, the second at 12:23:30Z, and the scratch directory at 12:23:34Z. Only these notes were written after.

**What it held,** filled at 2026-12-03T12:22:52Z, `<rounds>` as 3: this row after T94m.2's and this contract; the Plan extensions line at the manifest's end; the PHASE LOG line after T94m.2's `done` line, and the CURRENT STATE edit (`nextTicket: T95` to `T94m.3`, and `updatedAt`); notes 5.1 and 5.2 at the ends of T107's and T95's contracts; notes 6.1 to 6.3 at the ends of D-T84-1's, D-T84-5's and D-T94-1's status cells, each keeping seven cells; and row D-T94m.3-1 after D-T94m.2-2, with seven cells.

**The result,** both runs alike: exit 0, no violations, 71 warnings.
- the 70 accepted lines, all present;
- this ticket's `reqindex` line, byte-equal to ledger lines § 7;
- no `nextTicket` warning, and nothing else.

**The lengths** (`wc -c`, without the newline), as written, then filled:
- the PHASE LOG line: 1,671, then 1,668 (the base and chain tip are written in; `<date>` takes the day and `<rounds>` one digit), under 2,048;
- the Plan extensions line: 3,823, then 3,834; the chain row: 938;
- notes 5.1 and 5.2: 2,057 and 1,655, then 2,065 and 1,663;
- notes 6.1 to 6.3: 349, 546 and 530, then 353, 550 and 534;
- the row D-T94m.3-1: 2,179, then 2,183;
- the accepted-warning line: 126.

### 11.7 Points for the coordinator, and stops

1. **The operator's decisions** are re-pinned in four places (§ 11.1). Item 32 reads as quoted.
2. **D-T50-4** flips on or after 2026-12-04 by the coordinator. T94m.3's close note goes on it either way.
3. **D-T94m.1-1** takes T94m.3's close note on its readings (6) and (7); new, not a repeat.
4. **D-T84-5's flip date** (§ 8, point 2) stands: a DONE flip at the close needs a day not already in the row, so a close on the insert's day takes the met-not-flipped note.
5. **T94m.1's held-store case** (§ 11.4, item 1): the worker may re-assert its restore or move the restore out of it; the ADR names the change either way.
6. **§ 8's points 3, 4 and 8 stand** (the cut's receiver, T94m.4 suggested; T95's flows not on D-T94m.3-1; `sdk` 0.14.0 from 0.13.0, and `ledger` 0.17.2). Point 1 is resolved: T94m.2's landed contract names T94m.3 (:16, :192). Points 5, 6 and 7 are superseded by ADR-334, item 2 here and the filled placeholders.
7. **Disk:** 19 GiB free at the start of this revision, 8 and then 7 GiB at the two dry runs. Something else on the host is using it. T94m.3's final gate wants about 12 GiB (chain notes, T61).

**Stops:** none. No `contracts` change is needed, and the middle at 1.7 times is under about 1,750. One pinned file moved, as the ruling said, and is re-pinned.

### 11.8 Host safety, writes and git forms

- **Written:** in `inserts/T94m.3/`, `round-3/` once as the snapshot, then the contract, the ledger lines and these notes; in `scratchpad/T94m.3-draft/`, extracts of `DEFERRALS.md` at both points, the manifest and `LEDGER.md` at 3de371ee, a row-compare script, the shim, the apply script, the two archive copies, the validator's output and the lengths. The scratch directory was deleted at 2026-12-03T12:23:34Z. Nothing went to `round-0/` to `round-2/`, to `round-3/` after its snapshot, to another insert's directory, to `/tmp`, to the system temp directory or to the scratchpad root.
- **No `.env`, `local-only-docs/` or term list** was opened, and no network, build, test or install was run. Python ran as `python3 -I -B`.
- **Read outside the repo:** my own subagent transcript, once, to recover revision 1's apply script and shim, which the deleted scratch directory had held.
- **Git forms, all read-only:** `git show` at e2a9fc1e and 3de371ee one file at a time; `git ls-tree --name-only 3de371ee` over `docs/adr/`; `git grep` at 3de371ee; `git diff --stat e2a9fc1e 3de371ee`; one-path `git diff e2a9fc1e 3de371ee` over `DEFERRALS.md`, `sdk/package.json` and three `sdk` test files; and two `git archive 3de371ee`.
- **Three slips past the one-path form,** each read-only and writing nothing: two `git diff e2a9fc1e 3de371ee` runs that each named two paths (`roles.ts` with `composed-engine.ts`, and T94m's contract with the manifest), and one `git diff --name-only e2a9fc1e 3de371ee -- docs`.
