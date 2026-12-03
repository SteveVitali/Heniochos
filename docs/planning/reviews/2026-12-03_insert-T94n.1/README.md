# Run-time insert T94n.1: fresh-context review record

Recorded 2026-12-03 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095n_T94n.1__hand-over-and-rebuilds.md` is the hand-over and its rebuilds on the composed build. It is the twenty-fourth of T94's run-time inserts and the second of the T94n split's units (`plan-r2.md`, by ruling 2 for the split). Its chain row reads 95n and sits directly after T94n's 95n row. T94n.1a follows it.

Its scope, in `sdk` only:
- **D-T94f-2's AC5 cases** over the composed run. A completed call is charged its recorded usage, and a cut-off one is released at its bound. `egress.journal.gap` is recorded first after an unclean broker end. The spill handle refolds to `out:2`.
- **AC3's three hand-over cases:**
  - the crash-reconstructed stop;
  - the refused hand-over, in two halves: a run refused at its start is refused `instruction_not_bound` at resume, and the hand-over admission's own refusal is answered by T94n's port catch, with the lease released and the run left open;
  - a resumed `any` run with no probe report, refused before any command runs.
- **The resumed run's MCP reconnection,** with the servers closed before the terminal record and on a failed reconnection. It is the contract's conditional cut, to a new insert after T94n.1a if the coordinator takes it at the worker's checkpoint.
- **The rebind** of a resumed run's flow facts.

## How it came to be

- **The drafter** returned DRAFT-BLOCKED first, at about 2,217 lines at 1.7 times. Ruling 1 kept T94n.1 `sdk`-only and moved D-T94m.2-1 and T94m.2's `exec` turn push to a new insert, T94n.1a.
- **Round 1** reviewed the first draft at T94m.3's close (cadf25dc), with T94n's drafts as the seam. Ruling 2 applied it.
- **The revision** followed ruling 2. The port catch became T94n's form, with the MCP close added.
- **T94n landed** (ff102b53, PR #143). Ruling 3 asked for a pre-review revision at T94n's close, which re-cited every claim on T94n at ff102b53. Two claims changed:
  - the refused hand-over's recurrence did not hold, so the case took two halves;
  - the kill support moved onto T94n's `recovery-support.ts`, with a lapse form.
- **Ruling 4** kept both halves of the refused hand-over and corrected ruling 3's slip on the cut's receiver.
- **Round 2,** the final round, reviewed the revision at ff102b53. The coordinator applied it.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | cadf25dc | REVISE (4 blocking, 7 advisory) | `26997d23` |
| 2 | `review-2.md` | ff102b53 | REVISE (3 blocking, 5 advisory), all exact text | `fb0112d6` |

- **Round 1's blocking findings:**
  - a refused hand-over was neither typed nor released its lease;
  - nothing closed a resumed run's MCP servers;
  - a landed flow case had to change, which the draft forbade;
  - the probe case's mutant could not fail.
- **Round 2's blocking findings.** The coordinator read each one's evidence at ff102b53 before applying it.
  - **Finding 1 (security).** A host policy changed at the resume cannot deny a reconnection, because `reopenAuthority` resolves no policy again (`authority/src/admit.ts:200–208`, :551–557). The refused reconnection is now shown through a grant revoked on the run's stream.
  - **Finding 2.** A broker-only close mutant cannot fail, because `RunMcp.close` runs once (`run-mcp.ts:287–293`). The mutant became a handle-only close.
  - **Finding 3.** The refold mutant survived, because the spill seam's `bind` folds `HANDLE_TABLE` from the ledger at each bind (`run-tools.ts:157–177`). The mutant now drops the pre-resume records.
  - **Advisory:**
    - T94k.1's required-server resume case is kept;
    - the loopback guard is allowed for broker-listener files;
    - three ledger-line corrections.
- **The coordinator applied round 2's 15 replacements word for word.** Each old string occurred exactly once. Reversing all 15, last first, gave back the pre-round-2 files byte for byte.
- **The size.** About 998 lines at the old prices and about 1,697 at 1.7 times, under the read budget at its middle. The checkpoint (D1 and D2, about 785 at 1.7 times) stops past about 810. There, the coordinator weighs the conditional cut.
- **The committed contract** is the reviewed text with round 2 applied. Its `<rule>`, `<reason>` and `<scratch>` are command forms, not placeholders.
- **Round 2's validator dry run:** 0 violations and 73 warnings. They are the 72 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 3. § 15 is the pre-review revision at ff102b53.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Round 1's reviewer** ran one `git status` in the main repository. It is read-only and outside its allowed forms.
- **The drafter** ran `git grep` at ff102b53 in the main repository. That is the allowed `grep … <commit>` form; it disclosed it as a possible breach.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
