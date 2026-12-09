# Insert T94o.1: fresh-context review record

Recorded 2026-12-09 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/095o_T94o.1__sdk-docs-page-and-closes.md`: the `sdk` docs page and the closes of T94's family.
- **What it is:** the forty-seventh and last of T94's run-time inserts, and the second part of the T94n split's last unit. The coordinator's ruling 3 in T94o's drafter START split that unit into T94o, the code, and this ticket.
- **Its place:** chain row 95o, directly after T94o and before T95. It is inserted on T94o's close (171d4b04, PR #170).
- **Its ADR:** ADR-366.

**What it lands:**
- **the `sdk` docs page:** `packages/sdk/README.md` completed over the composition and the composed run (ADR-296 to ADR-365), as public text under DOC.0's rules. T93a's sections are kept, each list is read from the exports, a second snippet starts a composed run, the disclosure gate is stated as landed, and every factual sentence is in the claims table. Its docs test holds it;
- **the closes of T94's family:**
  - D-T94-1's accounting table and flip, and REQ-DX-110 stamped whole;
  - the flips of D-T81-4, D-T82-4, D-T79-6, D-T84-5 and D-T49-4;
  - REQ-DX-110's LV-01 leg as its own kind-V row, beside D-T94-2.

**Versions:** none move.

## How it came to be

The two parts were drafted, reviewed and revised together. T94o's record (`docs/planning/reviews/2026-12-09_insert-T94o/`) gives the full history. In brief:
1. **The draft,** at 1a29f1b8, with T94n.6a to T94n.9a as stubs.
2. **Review round 1** read both parts at d696b317: REVISE, 2 blocking and 6 advisory, both blocking findings T94o's. **Ruling 2** applied all 44 replacements.
3. **The revision at T94n.9a's close** (2e20d254), under ruling 3. It stated the disclosure gate as landed on the page. **Ruling 4** accepted it.
4. **Review round 2** read both parts at 2e20d254: REVISE, 1 blocking (T94o's) and 6 advisory. **Ruling 5** applied all 11 replacements.
5. **The insert,** on T94o's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote both parts and revised them once, in one context resumed between rounds, across a coordinator session change;
- two read-only reviewers, each in a fresh context, reviewed both parts for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | T94o.1's contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | d696b317, with T94n.7 to T94n.9a as stubs | REVISE (2 blocking, 6 advisory, over both parts) | `6be4ac1b` |
| 2 | `review-2.md` | 2e20d254, with T94o's draft beside it | REVISE (1 blocking, 6 advisory, over both parts) | `bab96ef3` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 689 lines at the earlier prices, about 1,263 at the mixed rates (prose at 2.1 times, code at 2.8 times) and about 1,606 at 2.8 times.
- **The checkpoint** is the test-bound half without the second snippet, at about 523, stopping past about 570.
- **The named move** is the second snippet with its run and copy (about 382), to T95. Only the coordinator takes it.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 5 between the rounds.** Their decisions are in T94o's record.
- **Ruling 5's one edit:** the ledger lines place § 4.2, T101's note. T101's contract lists REQ-DX-110 among LV-01's rows (`105_T101__lv-01-composed-coding-eval-g0.md:28`) but names no row for its whole leg.
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming ruling 5 and the two additions below.
  - **D-T49-4 takes the coordinator's own note** (ruling 1 for T94o, point 6). Its text is `BUILD/inserts/T94o/coord-d-t49-4-note.txt` (SHA256 43ea8486fd8c33b335cea76414fcc3b39b7d7af3130e3c5bb67f411e3c825bb4), placed word for word, with its date as the insert's full stamp, since the row already holds a note of that day.
    - The ledger lines' § 5.1 says the note was written at T94o's insert. It was not: T94o's insert placed only its own note on the egress clause.
    - The note is placed here instead, before T94o.1's worker starts, which is what the contract requires ("written on the row before this insert").
  - **DOC.4's contract takes an amendment note** for the root README's `sdk` line (`README.md:92`, "the default definitions, as data"). From this ticket's landing that line no longer describes the package. DOC.4, the landing README, rewrites it (ruling 4 for T94o, point 2).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. Each reviewed T94o and T94o.1 together. The same files are in T94o's record.
- `notes.md` is the drafter's reasoning for both parts, as of the revision, with the two rounds' notes replacements applied. The contracts and the ledger lines govern where they differ.

## Disclosures

T94o's record gives each context's git commands, probes and writes. They cover this part too, since one drafter and two reviewers worked on both parts in the same contexts.
