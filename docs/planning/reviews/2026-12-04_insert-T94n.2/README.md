# Run-time insert T94n.2: fresh-context review record

Recorded 2026-12-04 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095n_T94n.2__resumed-approvals-and-parked-runs.md` covers the resumed approvals and the parked runs on the composed build. It is the twenty-seventh of T94's run-time inserts and the T94n split's third unit (`plan-r2.md` § 3, "T94n.2"). Its chain row reads 95n and sits directly after T94n.1b's 95n row. T94n.2a follows it.

Its scope:
- **F3,** the approval binding taken from the decision record, in `effects`' fold and gate `load` (a doc-changed patch).
- **F6,** with T94j.1's restart dispatch.
- **F7, the answer to a parked run's ask,** with the egress resume case. The answer takes the run over through the composition's resumer and writes only through the taken-over writer. A pre-check refuses anything but the run's own pending ask, before any takeover.
- **The ordinal case** (D-T94j-1 item 4).
- **The recovery operations behind `runs/cancel`** (D-T94h-1, cut 2), with the parked cancel.

D-T94c-1, with D-T89-5's takeover clause, moved to T94n.8 before review.

## How it came to be

- **The drafter** wrote the contract at T94m.3's close (cadf25dc), with T94n's insert (1c6da9af) as the seam and T94n.1's and T94n.1a's drafts as stubs. Ruling 1 for T94n.2 ruled:
  - the write form as drafted: an engine method that writes to a run holding no lease takes the run over, writes only through the taken-over writer, and lets the run hand over or close;
  - the kernel finding (a resume restores neither `last` nor `proposed`) to a new insert, T94n.2a.
- **Round 1** reviewed it at cadf25dc and 1c6da9af. Ruling 2 applied all 28 of its replacements. It also took the conditional cut before review, since the middle had passed the read budget.
- **T94n, T94n.1, T94n.1a and T94n.1b landed** (ff102b53, 6dfed3e0, 31389276 and a0f2dfa6; PRs #143 to #146). Ruling 3 asked for a pre-review revision at a0f2dfa6, with the reading point moved there and the stubs dropped. The revision found:
  - T94n.1's kill support is in `recovery-support.ts`;
  - two resumed cases would have met `sandbox.probe_none` (ADR-337 decision 6), so each resumed case now dispatches before its kill;
  - a deny of a `shell` ask cannot settle through T94n's table, so it settles through `run-waits.ts`' `answer`.
- **Round 2,** the final round, reviewed the revision at a0f2dfa6. Ruling 4 applied it.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | cadf25dc and 1c6da9af | REVISE (3 blocking, 2 required, 4 advisory) | `78f1025d` |
| 2 | `review-2.md` | a0f2dfa6 | REVISE (1 blocking, 5 advisory), all exact text | `1881b533` |

- **Round 1's blocking findings:**
  - the recorder's window did not cover the binding's answers;
  - F7's pre-check lacked the terminal-record, binding and egress-origin checks;
  - the binding did not issue stage B for an egress ask recorded before the stop.
- **Round 2's blocking finding.** F7's held approve of a step T94n's table cannot rebuild (a `shell` step) was refused inside the binding, after the takeover. That still appends `ledger.run.resumed` and counts a resume with no progress (`effects/src/resume.ts:332–333`), so repeated approves would park the run (:653–682).
  - The fix refuses it in F7's pre-check, from the effect's recorded tool (`composed-run.ts:1489–1523`), before any takeover. The binding's refusal stays as the backstop.
  - The coordinator checked the evidence at a0f2dfa6 before applying it.
- **Round 2's advisory points:**
  - the `suspended` `crashed` reading for REC.2;
  - the `engine-resume.test.ts` pin leaving its case;
  - one mutant per pre-check check;
  - five cites;
  - ADR-335 decision 10 and the unforwarded `modelPolicy` in the egress case.
- **The coordinator applied round 2's 16 replacements word for word.** Each old string occurred exactly once. Reversing all 16, last first, gave back the pre-round-2 files byte for byte.
- **The size.** About 1,000 lines at the old prices and about 1,700 at 1.7 times, under the read budget of about 1,750. The checkpoint comes after deliverables 1 and 3 and the parked cancel (about 1,182 at 1.7 times), stopping past about 1,216. No cut before the worker's checkpoint.
- **Round 2's validator dry run:** 0 violations and 76 warnings. They are the 75 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 3:
  - § 14 is the pre-review revision at a0f2dfa6;
  - earlier sections are corrected only by dated entries.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **The drafter's first round** ran the validator twice, each on a fresh copy: once before and once after its last edit.
- **Both reviewers** wrote only their own scratch directories, for the one validator run, and deleted them.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
