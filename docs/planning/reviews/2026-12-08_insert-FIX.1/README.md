# Insert FIX.1: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_FIX.1__case-insensitive-path-denials.md` covers case-insensitive path denials. It is a security fix the coordinator routed from review 2 of T94n.8 (ruling 5 for T94n.8, point 2), not one of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.8's, before T95, with T94n.8a planned next. It takes ADR-360.

**What it fixes.** On a case-insensitive volume, macOS's default, a host-side `write` to a protected path's case or Unicode variant (`.GIT/config`, `TESTS/expected.txt`) passed the handle's exact compares and changed the protected entry. The same held for exec words at the decision (`GIT push`, `SH -c "git push"`, `git FILTER-BRANCH`, a forbid's `CURL`).

**What it lands:**
- **in `sandbox`:**
  - the macOS handle's deny-side checks read the fold (f3) of the path's on-disk spelling, and every allow-side check stays exact;
  - the one credential matcher folds, refining ADR-178;
  - the render's root check, the manifest's exclusions and the materialise copy's staged tree fold;
  - the handle's `readFile` answers an absent file `not_found`, after its decision, so a model `write` can create an allowed new file on the real backend;
- **in `authority`:**
  - the floor's `git` rule folds the program's base name, its subcommand and a `-c` value's section;
  - the deny views fold the first token;
  - a deny rule's program word folds, and every permit, ask and containment reading stays exact;
  - `DECIDE_VERSION` moves to `heniochos/authority-decide@3`;
- **in `tooling/test/`:** T94n.8's case-variant leg now asserts the refusal on either volume.

**Versions:**
- `authority` moves to 0.12.0;
- `sdk`'s peer range moves to `^0.12.0`, with `sdk` 0.16.1 and the lockfile unmoved, by ADR-340 decision 11's rule;
- `sandbox` changes no export and stays 0.8.0.

## How it came to be

1. **The routing.** Review 2 of T94n.8 found the host-side case-variant write. Ruling 5 for T94n.8 routed the fix here, and T94n.8 recorded what its leg observed as D-T94n.8-1's reading 8.
2. **The draft.** A fresh drafter wrote it at T94n.8's insert (2a8e05c2), with T94n.8 as a stub, under ruling 1 for FIX.1.
3. **Review round 1** read the draft at 2a8e05c2 (REVISE: 3 blocking, 8 advisory). Ruling 2 for FIX.1 applied 19 of its 25 replacements word for word.
   - **The blocking findings:**
     - AC1's `list` leg could not fail;
     - the `git` rule stayed open through the deny views' first token;
     - a case imported a private function.
   - **Ruling 2's points:**
     - **the import:** the six replacements left out were for that import, which was kept as the one `src/` import exception;
     - **an addition:** the exec rules' deny-side program word was added as a deliverable;
     - **the versions:** none moved.
4. **The revision at T94n.8's close** (104ff4a4), under ruling 3, carried out ruling 2's points. Ruling 4 sent it to review 2 whole.
5. **Review round 2** read it at 104ff4a4 (REVISE: 3 blocking, 1 advisory). Ruling 5 for FIX.1 applied 18 of its 23 replacements word for word.
   - **Its blocking findings:**
     - git runs a non-builtin subcommand as a dashed program the volume resolves, and reads config names without regard to case, so the subcommand and `-c` fold;
     - the decide version;
     - the absent file, which stopped a variant `write` at the tools' pre-image read.
   - **Ruling 5:**
     - **the decide version:** it moves, by ADR-219 decision 4's reason, so a recomputation names the procedure. The five replacements that kept it were not applied;
     - **the absent file:** it became a FIX.1 deliverable;
     - **git's other config vectors** went to FIX.2;
     - **an operator forbid's later words** became D-FIX.1-1's reading 9.
6. **The third revision,** under ruling 5, still at 104ff4a4.
7. **Review round 3,** focused on the revision, read it at 104ff4a4 (CLEAN: 3 advisory). Ruling 6 for FIX.1 applied its three replacements word for word.
   - **Its two pre-existing defects went to FIX.2, as rows FIX.1's worker opens:**
     - the handle's parent-link race (D-FIX.1-4);
     - the pre-image mismatch's code (D-FIX.1-5).
   - **The stale `evals` comment** goes to T94o.
8. **The insert,** on T94n.8's close (104ff4a4), the tree reviews 2 and 3 read.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it twice, in one context resumed between rounds;
- three read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 2a8e05c2, with T94n.8 as a stub | REVISE (3 blocking, 8 advisory) | `7593d8ec` |
| 2 | `review-2.md` | 104ff4a4 | REVISE (3 blocking, 1 advisory) | `ae37212b` |
| 3 | `review-3.md` | 104ff4a4 | CLEAN (3 advisory) | `e04f3d57` |

**Applying the rounds.** Each applied replacement was applied word for word, and each old string occurred exactly once. Reversing a round's applied replacements by position, last first, gave back that round's files byte for byte. The replacements left out are named in rulings 2 and 5.

**The size:** about 523 lines at the earlier prices and about 1,464 at 2.8 times.
- **The checkpoint** is the `src` at about 103 (288 at 2.8 times), stopping past about 345.
- **There is no planned cut.**

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 1 to 6, between the rounds.** Their decisions are listed above, and the reviewers read the results of rulings 1 to 5.
- **Ruling 6's eleven edits** (`coord-edits.py`), after review 3. They open D-FIX.1-4 and D-FIX.1-5 for FIX.2:
  - **in the contract:** the two out-of-scope bullets, AC12's row list, the Notes' owner line, the Notes' two row bullets, and the Notes' line for ruling 6;
  - **in the ledger lines:** the Plan extensions and PHASE LOG lines' row lists, the two rows' text, and the FIX.2 and chain-notes notes.

  No other contract text is changed.
- **At the insert:** the Plan extensions line gains a sentence naming ruling 6 for FIX.1.

## The files

- `review-1.md` to `review-3.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the five contexts' transcripts:
  - **the drafter** ran `show`, `ls-tree`, `grep` and `archive`, at 2a8e05c2 and, after ruling 3, at 104ff4a4. Its one exception was a comparison by hash of the 53 files it cites, piping `git show 2a8e05c2:<path>` into `shasum`, so no content was read at 2a8e05c2;
  - **the reviewers** ran only those read commands, review 1 at 2a8e05c2 and reviews 2 and 3 at 104ff4a4;
  - no context ran a command in the build worktree.
- **The reviewers' probes,** each on files of its own in its own scratch directory, deleted after:
  - **review 1:**
    - a fold table over 19,154 code points on both Node lines;
    - `realpathSync` probes;
    - `/usr/bin/sandbox-exec` probes of Seatbelt's write and read denials against case, full-fold and NFD variants, and of absent targets;
  - **reviews 2 and 3:**
    - `node` probes only (`realpathSync.native`, f3, and `openSync`'s errors under `O_NOFOLLOW`);
    - no `sandbox-exec`.

  No context ran tests, builds or network calls.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** The reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
- **An interruption.** The drafter's first round was paused by an HTTP 429 rate limit (13:35Z to 15:33Z), recorded in `notes.md`.
