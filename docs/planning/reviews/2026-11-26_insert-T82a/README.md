# Run-time insert T82a: fresh-context review record

Recorded 2026-11-26 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/083a_T82a__macos-sessions-and-tools-mcp-kit.md` splits T82 (the `tools-mcp` stdio client) at the process-placement seam.

## The split

T82's worker returned a plan check after installing the client library and before writing any code. It sized the contract at about 2,755 changed lines raw, over the 1,100-line budget read at 1.75× (about 1,925). It also found that `ExecHandle` cannot host a long-lived stdio server.
- **The coordinator's ruling 1 for T82** accepted the cut it proposed:
  - T82 keeps the client and negotiation, lists and breaks, input requests, the unadmitted-server default with the `tools` admitted mapping, the HTTP refusal, D5's in-client rules, and an additive `contracts` session seam beside `ExecHandle` (`InteractiveExec`);
  - T82a takes the macOS backend's implementation of that seam, AC5's real-sandbox clauses in `tooling/test/`, and the S2 stage, with krn-221's handling of a satellite member's kit and the packed-tarball install of a satellite's third-party closure, with REQ-KRN-405 whole and REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 as parts.
- **Ruling 2 for T82** recorded the operator's licence answer for the client library (addendum 13: "Apache-2.0 AND MIT (Recommended)").
- **Ruling 0 for T82a** settled the drafter's points:
  - the seam's types, as T82's staged code had them;
  - the sandbox core's pass-through;
  - T82a's own leg rows;
  - the kit's in-memory session;
  - a budget of 800;
  - the T108 note kept and the T106 note dropped;
  - the offline-install stop rule.
- **Ruling 1 for T82a** applied review round 1 and the operator's answer on REQ-KRN-405 (addendum 14: "Read it as the compute seams (Recommended)"), a C0 reading for REC.2.
- **Ruling 2 for T82a** applied review round 2's exact text.

T82 was building while the insert was drafted and reviewed, so every context read the repository at T81a's close (3afea01), never the worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 6 advisory) | `0d337b26` |
| 2 | `review-2.md` | REVISE (1 blocking, 5 advisory), all exact text | `24d7bb8a` |

- **Round 2's findings** each gave exact text. The drafter applied all six word for word and changed nothing else. One placement moved a list entry to the line that holds it, as notes.md records.
- **The coordinator checked this with a word diff** against a snapshot taken before that round, and committed on it, as at T78a's round 5.
- **The committed contract** is `e1718ca1`.
- **Each validator dry run** gave 0 violations, the 24 accepted warnings and exactly the four reqindex lines this insert adds. Before T82 landed, a `ledger` warning about nextTicket also appeared in the copy.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning. Its Revision 2 and Revision 3 sections map rounds 1 and 2.

## Disclosures

- **The drafter** wrote a new `manifest.md` into the session scratchpad root by mistake in revision 1. It moved the file into its own scratch directory about ten seconds later, and deleted it with that directory.
- **In revision 3,** a no-op line in the drafter's edit command created an empty file at `/tmp/claude-501-rev3.py`, which the same command deleted. The coordinator confirmed both are gone.
- **Every reviewer** wrote only the allowed scratch copy, built with `git archive 3afea01` from the main checkout's object store, and deleted it.
