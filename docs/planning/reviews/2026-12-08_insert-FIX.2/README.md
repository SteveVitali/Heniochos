# Insert FIX.2: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/095n_FIX.2__handle-opens-and-git-config.md`. It covers the handle's opens and git's config.
- **What it is:** a security fix the coordinator routed from FIX.1's reviews (rulings 5 and 6 for FIX.1), not one of T94's run-time inserts.
- **Its place:** chain row 95n, directly after FIX.1's row and before T95, with T94n.8a planned next. Ruling 1 for FIX.2 moved it ahead of T94n.8a.
- **Its ADR:** ADR-361.

**What it fixes:**
- **The macOS handle's host-side acts followed links.** It decided on a JavaScript `realpathSync` spelling, which reads a link target's `..` lexically, and then opened the path with `O_NOFOLLOW`, which refuses a link only as the last component. So two links a box command makes could send the model's `read` and `write` outside the decided path with no race, and a parent directory swapped for a link could do the same by racing. The same race reached `instructions`' Node port, for files named `AGENTS.md`.
- **The floor's `git` rule read an alias or a program only from an inline `-c` value.** `--config-env`, the `GIT_CONFIG_*` environment, `GIT_CONFIG_PARAMETERS`, `ext::` texts, program-naming options, git's `!` snippets and later words could each run a push or a history rewrite past it.
- **The real handle answered a moved pre-image `digest_mismatch`,** which the tools read as `sandbox_refused`.

**What it lands:**
- **in `authority`:**
  - the floor reads aliases from every command-line and environment source;
  - it reads every later `git` word, every `ext::` text and every config value as a script, with value runs read in turn to the literal depth limit and failing closed past it;
  - an alias denies under `floor/history-rewrite` when `floor/git-push` is lifted;
  - `DECIDE_VERSION` moves to `heniochos/authority-decide@4`;
- **in `sandbox`:**
  - every host-side open uses darwin's `O_NOFOLLOW_ANY` and `O_NONBLOCK`, and acts only on regular files;
  - `writeFile` reads its pre-image through its own descriptor;
  - `list` and `snapshot` walk link-free;
  - a moved pre-image answers `pre_image_mismatch`;
- **in `instructions`:** the port's read opens with `O_NOFOLLOW_ANY` (darwin) and `O_NONBLOCK`. This is the named cut.

**Versions:**
- `authority` 0.12.0 → 0.13.0;
- `sdk`'s `authority` peer range `^0.13.0`, with `sdk` 0.16.1 and the lockfile unmoved, by ADR-340 decision 11's rule;
- `instructions` 0.3.1 → 0.3.2, inside `sdk`'s `^0.3.0`;
- `sandbox` changes no export and stays 0.8.0.

**The disclosure.** The contract states the link mechanism, which the worker needs (ruling 1 for FIX.2, point 3). The ledger lines name it in general terms. Nothing of Heniochos is published, and the worker starts on this commit.

## How it came to be

1. **The routing.** FIX.1's reviews found three landed defects outside its scope, and rulings 5 and 6 for FIX.1 routed them to FIX.2 as D-FIX.1-3 to D-FIX.1-5.
2. **The draft.** A fresh drafter wrote it at FIX.1's insert (e430e2f8), with FIX.1 and T94n.8a as stubs.
   - **What its probe B found:** JavaScript `realpathSync`'s lexical `..` sends the handle's opens outside the decided path with no race. The coordinator reproduced it with files of its own.
   - **Ruling 1 for FIX.2** then:
     - moved FIX.2 before T94n.8a (ADR-361; T94n.8a takes ADR-362);
     - moved `DECIDE_VERSION` to `@4`;
     - left D-FIX.1-1's reading 9 to REC.2.
3. **Review round 1** read the draft at e430e2f8. Its verdict was REVISE: 4 blocking, 6 advisory.
   - **Its blocking findings:**
     - `ext::` inside a value or key, with its escapes;
     - programs that git options and subcommands name;
     - an equivalent mutant;
     - REQ-KRN-427's clause, which no row carried.
   - **Ruling 2 for FIX.2** applied all 26 of its replacements word for word, and also:
     - read every later `git` word as a script, naming the accepted false denials;
     - took the same link race in `instructions`' port in as the named cut;
     - left REQ-KRN-427's clause to REC.2.
4. **The revision at FIX.1's close** (b147a4ab), under ruling 3, re-anchored the draft on FIX.1's landed code. Ruling 4 added `O_NONBLOCK` to the `instructions` read, for a FIFO in place of a listed file, and left the text to review 2.
5. **Review round 2** read it at b147a4ab. Its verdict was REVISE: 3 blocking, 3 advisory.
   - **Its blocking findings:**
     - value runs read only once, so a backslash-escaped program one level down was missed;
     - git's `!` shell snippet;
     - another equivalent mutant.
   - **It also wrote** ruling 4's change.
   - **Ruling 5 for FIX.2** applied all 24 of its replacements word for word. It left the shell's brace expansion, which review 2 found already open at b147a4ab, to REC.2 as D-FIX.2-1's reading 13, by ADR-130's rule that the sandbox, not the floor, is the boundary for anything `exec` runs.
6. **The insert,** on FIX.1's close (b147a4ab), the tree review 2 read.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it once, in one context resumed between rounds;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | e430e2f8, with FIX.1 and T94n.8a as stubs | REVISE (4 blocking, 6 advisory) | `f037325d` |
| 2 | `review-2.md` | b147a4ab | REVISE (3 blocking, 3 advisory) | `a260c513` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 619 lines at the earlier prices and about 1,733 at 2.8 times.
- **The checkpoint** is the `src` at about 193 (540 at 2.8 times), stopping past about 546.
- **The named cut** is `instructions`' port, about 34 lines (96 at 2.8 times).

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 1 to 5, between the rounds.** Their decisions are listed above.
- **Ruling 5's five edits** (`coord-edits.py`), after review 2:
  - D-FIX.2-1's reading 13 (brace expansion), in the contract's leftovers, in its D-FIX.2-1 list, and in the row's text in the ledger lines;
  - the contract's invariants' mutant lists, which now read M2a to M2f, and M9 and M10 (review 2's advisory 8).

  No other contract text is changed.
- **At the insert:** the Plan extensions line gains a sentence naming ruling 5 for FIX.2.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as of round 2. The contract governs where they differ (ruling 5, point 3).

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts.
  - **The drafter** ran `show`, `ls-tree`, `grep` and `archive`, at e430e2f8 and, after ruling 3, at b147a4ab. It also ran one `ls` of `packages/authority/dist` in round 1, which printed nothing.
  - **The reviewers** ran only those read commands, review 1 at e430e2f8 and review 2 at b147a4ab.
  - No context ran a command in the build worktree.
- **The probes,** each on files of its own in its own scratch directory, deleted after:
  - **the drafter:**
    - `node` probes of the opens, of `realpathSync` and `.native`, and of directory reads against links;
    - `git` probes with the host's git 2.39.3 of each config vector, in its own repositories, with its own `HOME`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_TERMINAL_PROMPT=0`, and local bare remotes only;
  - **review 1:**
    - `git` probes of the `ext::` and program-option forms;
    - `/usr/bin/sandbox-exec` probes of links and hard links;
    - `node` probes of FIFOs and of the `instructions` port's calls;
  - **review 2:**
    - `node` probes of the link form, the pre-image I/O and a FIFO;
    - `git` probes of the nested value and `!` forms;
    - a `sandbox-exec` probe of brace expansion;
  - **the coordinator:** one `node` probe reproducing the link form.

  No context ran tests, builds or network calls.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory. The harness moved two of those runs to the background, and their results were read only from the contexts' own files.
- **Writes.** The reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
