# Insert T94n.6a: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.6a__run-views-usage-and-byte-scan.md` is the run's readers of revision 2, the second part of the T94n split's unit 7 (T94g.1's cut 3). It is the thirty-ninth of T94's run-time inserts. Its chain row reads 95n and sits directly after FIX.0's 95n row, which follows T94n.6's, before T95. It takes ADR-356.

It lands:
- the usage half, as cases over the landed usage lines;
- the recorder's strict value, through a new optional getter in `RunCallsInputs`, with the strict warning derived from the two records;
- `inspect`'s views of a run: the transcript, the handle table and `checkStrictEcho`, exported with `sdk` 0.16.1;
- the byte scan over a composed run's records and store files, `keys.db` among them, with its controls and four mutants.

## How it came to be

1. **The draft.** Ruling 3 for T94n.6 split the T94n split's unit 7 at the seam between writing revision 2 and reading it. T94n.6 kept the recorded request, and a fresh drafter wrote T94n.6a from T94n.6's final notes § 12, anchored at T94n.4c's close (92d070a5) and T94n.5's insert (bd0d688a). Ruling 1 for T94n.6a accepted it for review: checkpoint 193 so that the strict value never lands without its case, and the own-run view case kept.
2. **Review round 1** read the draft at 92d070a5 and bd0d688a, with stubs for T94n.5a, T94n.5b and T94n.6 (REVISE, 3 blocking and 4 advisory). Ruling 2 for T94n.6a applied its 11 replacements word for word. The three blocking findings were the byte scan's evidence:
   - `credentialCensus` reads no key's value, so it names no canary;
   - the one store file the canaries reach, sealed, is the keystore's `keys.db`, so the file pass reads it;
   - the two-run case's runs differ by a model call, so a mutant reading the other run's stream fails.
3. **The revision.** Ruling 3 for T94n.6a had the drafter re-anchor at T94n.6's close (be20d9a3), over the landed code of T94n.5a, T94n.5b and T94n.6, and place the insert after FIX.0, the tooling insert T94n.6's landing made necessary.
4. **Review round 2,** the final round, read the revision at be20d9a3 with no stubs (REVISE, 3 blocking and 5 advisory). Ruling 4 for T94n.6a applied its 13 replacements word for word. The three blocking findings were again the byte scan's evidence, each confirmed by the coordinator in the code:
   - a served content's `read` is bytes, so the search runs over the JSON and each raw `read.bytes`;
   - `storeFiles` keeps only paths that exist, so the report names `keys.db` and the pass finds its control there, with a fourth mutant;
   - the script canary that reaches a store is the stand-in interpreter's `OUT`.
5. **The insert,** on FIX.0's close (c3a2f306). The coordinator checked each fact the final relies on against FIX.0's landed tree, and none had drifted:
   - FIX.0 changed only `tooling/` and its build records: no package, example or ADR, so `sdk` stays 0.16.0;
   - T94n.6's last `TESTS` entries are still `composed-recorded-request.test.ts` and its mutant file;
   - LV-11's `scope-107.secret-scan` passes at FIX.0's close.

   The coordinator corrected one clause of the contract and added one sentence to the Plan extensions line (below).

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it, and revised it, in one fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 92d070a5 and bd0d688a, with stubs | REVISE (3 blocking, 4 advisory) | `15878b91` |
| 2 | `review-2.md` | be20d9a3 | REVISE (3 blocking, 5 advisory) | `1343ec6c` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 419 lines at the earlier prices and about 1,173 at 2.8 times, plus the fourth mutant's few lines. The checkpoint is about 193 (540 at 2.8 times), stopping past about 806. There is no planned cut.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 1 and 3, between the rounds:** the checkpoint at 193, and the re-anchor at T94n.6's close with the place after FIX.0, which the reviewers read.
- **At the insert:**
  - the Plan extensions line names ruling 4 for T94n.6a;
  - the contract's Out of scope line on FIX.0 read "`tooling/` and ADR-031's end", from before ruling 1 for FIX.0 dropped ADR-031's note. It now reads "`tooling/` alone; ADR-031 gains no line, by ruling 1 for FIX.0".

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - every context ran only `show`, `ls-tree`, `grep` and `archive`, at the commits its START named;
  - **the drafter's revision** also ran one `git diff --no-index` on two of its own draft files, which its START forbade. It failed and read nothing, the drafter disclosed it, and the coordinator accepted it with disclosure;
  - none ran a command in the build worktree.
- **Review 2's working-tree grep.** One `grep -rln` ran with its working directory in the coordinator's build directory, not its archive copy. It printed file names only and wrote nothing, and the rerun was on the copy. Ruling 4 for T94n.6a accepted it with disclosure.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
