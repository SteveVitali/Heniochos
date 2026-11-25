# Run-time insert T78a: fresh-context review record

Recorded 2026-11-25 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/079a_T78a__resume-unpark-methods-and-store-kill.md` splits T78 (kernel durability and resume) at the engine and ledger-store seam.

## The split

T78's worker returned a plan check before it wrote any code. It sized the contract at about 1,780 changed lines raw, over the 990-line budget read at 1.75× (about 1,730), and about 2,490 with the build's 40% margin, against the about 2,080 proceed line.
- **The coordinator's ruling 1 for T78** accepted the cut it proposed:
  - T78a takes T78's deliverable 5 and AC6 (`runs.resume` and `runs.unpark` through T77's router), AC5 (the SIGKILL with a commit group held open, and the re-confirmation of T24's durability setting), AC1's whole-tree check that no Harness-plane package keeps a durable store, and AC8's INJ-02p and INJ-02i branches, with those rows' AC7 legs;
  - T78 keeps the driver stops, re-fold and resume, stream recovery and in-doubt effects, and exports the kernel's resume and unpark entry points (ADR-260 decision 2).
- **Rulings 2 and 3 for T78** clarified the split: deliverable 4's last clause moves with AC5; T78's tests evidence REQ-POS-405's park, claim and delivery parts, which T78a cites; the legs of the two split ids stay on T78's row.
- **Ruling 0 for T78a** settled the drafter's points:
  - the four ids stay indexed to T78, and T78a stamps them, with four accepted reqindex warnings;
  - a resume's `operationId` and an unpark's `reason` stay out of every body, and D-T77-4 routes them to T94's `contracts` move;
  - a budget of 400.

T78 landed before rounds 2 to 5, so those rounds reviewed against its landed close (4c97c94).

The rulings are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Five read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 9 advisory) | `7661926d` |
| 2 | `review-2.md` | REVISE (5 blocking, 4 advisory) | `8fea94ad` |
| 3 | `review-3.md` | REVISE (1 blocking, 4 advisory) | `048f8224` |
| 4 | `review-4.md` | REVISE (2 blocking, 3 advisory) | `a0105f45` |
| 5 | `review-5.md` | REVISE (2 blocking, 5 advisory), scoped | `e9fb9856` |

No round returned CLEAN.
- **Rounds 2 to 5** turned on one point: what the engine's `runs/resume` and `runs/unpark` handlers answer, and when.
  - The coordinator first set the point as "once the operation's record commits, never at the run's exit".
  - Rounds 3 and 4 each broke the example mechanism the contract then prescribed: a crash-loop park after the takeover, the gate's `sandbox.fence.applied` record between them, and a `held` refusal while another holder appends.
  - So the coordinator directed revision 4. The contract states the outcome classes and constraints, and the worker's ADR states the mechanism. Rounds 3 and 4's evidence is carried as facts the mechanism must survive.
- **Round 5** was scoped to that rewrite. Its seven findings completed the class list and its cites, and recorded T94's re-confirmation on D-T77-4.
  - Each finding gave exact text. The drafter applied all seven word for word and changed nothing else; four placements are disclosed below.
  - The coordinator checked this with a word diff against a snapshot taken before that round, and committed on it, as at T75a's insert.
- **The committed contract** is `fd82d9ff`.

## The files

- `review-1.md` to `review-5.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning. It has Revision 1 to Revision 4 sections that map rounds 1 to 4. Round 5 is recorded here.

## Round 5's placements

The drafter applied round 5's text word for word, except in four places:
- finding 2 went into AC6 only, since `ledger-lines.md` does not carry the note's text;
- finding 3's bullet became the last item of the class list, so its separator is "." rather than ";";
- finding 4's `seam_missing` sits after finding 1's clause, since the reviewer named no exact spot;
- finding 5's Notes line is written without the reviewer's backslash escapes.

## Disclosures

- **The drafter** wrote a manifest copy to the session scratchpad root by mistake, as a new file. It moved the copy into its own scratch directory, which it then deleted.
- **Round 2** wrote one stray file at the session scratchpad root, holding only a scratch path, and deleted it at once. The coordinator confirmed it was gone.
- **Rounds 1, 3, 4 and 5** wrote only the allowed scratch copies. In round 3, the harness saved one oversized command output to the session's tool-results directory by itself.
- All scratch copies are deleted.
