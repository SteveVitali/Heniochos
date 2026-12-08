# Insert FIX.0: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_FIX.0__secret-sweep-history-read.md` bounds the build secret sweep's history read, and makes every git read of the sweeps refuse a repository that could fetch. It is a tooling insert the coordinator routed at T94n.6's landing, in DOC.0's form, not one of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.6's 95n row, before T95. It takes no ADR, as T34a took none, and moves no package.

It lands:
- **the history read in batches.** `tooling/lib/git.mjs` lists the reachable blobs with their sizes by one `cat-file --batch-check`, reads them in batches of at most 64 MiB of output (a larger blob alone), and checks each batch's framing. The secret scan scans batch by batch, with the same findings, blob count, refs, messages, `--staged` mode, CLI lines and exit codes;
- **the no-fetch guard.** Before every git call in `git.mjs`, a `git config --get-regexp` probe refuses a repository with a promisor remote, and `ENV` drops `GIT_CONFIG`. The host's git, 2.39.3, ignores `GIT_NO_LAZY_FETCH`, which arrived in git 2.44;
- the cases C1 to C5 and seven hand-applied mutants.

## How it came to be

1. **The failure.** At T94n.6's landing (2026-12-08), the push step's secret sweep exited 2 with no finding. T4's `historyBlobs` read every object reachable from any ref in one `cat-file --batch` call, under `call`'s 1 GiB buffer. The history now prints about 1,073.8 MB that way, mostly the spec program's planning registers and design witnesses.
   - T94n.6's push ran a coordinator copy of the tip's `tooling/` whose history read was chunked, with nothing else changed. It was clean, over 12,661 history blobs: every blob `cat-file --batch-check` lists.
   - LV-11's `scope-107.secret-scan` runs the same read over the repository, so every later worker's gate would fail it until this insert lands.
2. **The draft.** A fresh drafter wrote the contract at be20d9a3 (T94n.6's close), under the coordinator's START.
3. **Ruling 1 for FIX.0:**
   - **ADR-031 takes no note.** `check-history.sh` lets a landed ADR gain only a `Superseded by` line, and adding a history policy to admit one would set a larger precedent.
   - **D-T4-1 takes both drafted notes.**
   - **The coordinator's finding on the host's git.** In a scratch partial clone, the coordinator saw `cat-file` fetch a missing blob with `GIT_NO_LAZY_FETCH=1` set, and `rev-list --missing=print` fetch none. The no-fetch guarantee had to hold on git 2.39.3, so review 1 was to write that text.
4. **Review round 1** read the draft at be20d9a3, with throwaway repositories (REVISE, 3 blocking and 4 advisory). Ruling 2 for FIX.0 applied its 21 replacements word for word.
   - **The no-fetch guard,** in review 1's form: a probe in `call`, chosen over a `rev-list --missing=print` pass because it is stateless and covers every read.
   - **The framing check:** each body whole and newline-terminated, and the output ending at the last blob's newline.
   - **ADR-031's note** dropped everywhere.
5. **Review round 2,** the final round, read the applied text at be20d9a3, with throwaway repositories (REVISE, 2 blocking and 6 advisory). Ruling 3 for FIX.0 applied its 21 replacements word for word.
   - **The two blocking fixes were to the guard,** each shown on git 2.39.3:
     - a clone holding only `remote.origin.partialclonefilter` passed review 1's probe and fetched every blob, so the pattern widened to `remote.(.*\.)?(promisor|partialclonefilter)`;
     - `GIT_CONFIG=/dev/null` blinded the probe alone, so `ENV` drops it.
   - **C5** tests the framing on crafted output, with mutant M7.
6. **The insert,** on T94n.6's close. The coordinator re-ran the widened probe in the main checkout, the build worktree and the PR-merge worktree. Each answers exit 1, so none is refused.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in one fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | be20d9a3 | REVISE (3 blocking, 4 advisory) | `9fc24ae0` |
| 2 | `review-2.md` | be20d9a3 | REVISE (2 blocking, 6 advisory) | `b6b85ea7` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 213 lines at the earlier prices and about 596 at 2.8 times. The checkpoint is about 132 (370 at 2.8 times), stopping past about 1,085. There is no planned cut.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **The routing:** the fix as its own insert before T94n.6a, under the operator's delegation of 2026-12-08, with no ADR so that ADR-356 to ADR-362 stay as given.
- **Ruling 1, between the draft and round 1:** ADR-031's note dropped, D-T4-1's two notes taken, and the no-fetch finding, which both reviewers then read.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - in the main checkout, every context ran only `show`, `ls-tree`, `grep` and `archive` at be20d9a3. The drafter and review 1 also ran read-only `rev-list`, `cat-file --batch-check` and `count-objects` to size the reads, each writing only to its own scratch;
  - the reviewers' throwaway repositories lived only in their own scratch directories, on `file://` remotes, with the global and system config pointed away;
  - none ran a git command in the build worktree. The reviewers ran its node binary by absolute path.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
