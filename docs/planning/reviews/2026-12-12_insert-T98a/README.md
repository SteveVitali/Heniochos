# Insert T98a: fresh-context review record

Recorded 2026-12-12 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/099a_T98a__standalone-witnesses.md`: the standalone witnesses S-HR1 and S-HR2, and their runner.
- **What it is:** T98's only run-time insert. T98's plan check priced the whole contract at about 2,550 changed lines at 3.4 times, past its read budget of about 1,925. The coordinator's ruling 1 for T98 kept job control, the isolated children, the round's job list and its docs section at T98 (ADR-384, PR #187), and moved deliverable 3 (the witnesses and their runner), AC3 and REQ-KRN-223 here. T98 recorded the moved items in D-T98-4 (kind H).
- **Its place:** chain row 99a, directly after T98 and before T99. It is inserted on T98's close (4aed7068, PR #187).
- **Its ADR:** ADR-385.

**What it lands** (an example tree, a tooling test with its fixture, and one tooling option; no package source):
- **S-HR1:** a hand-rolled loop adopting only `ledger`, `sandbox` and `evals`, over a synthetic recorded exchange. A module-load check finds no kernel or composer; every weakening request is refused for want of a decision point; one score is recorded.
- **S-HR2:** `budget` and `authority`, adopted the same way, with fixtures.
- **The runner,** which compiles each witness and runs it in a child with an environment the case builds, and binds the S-HR1 that T98's job list names.
- **The records:** ADR-385, D-T98-4's flip, and REQ-KRN-223's LV-09 leg row at GATE-LIVE-1.

## How it came to be

1. **The draft.** A fresh drafter wrote the contract at T97c.1's close (4a1dd46f) while T98 built.
2. **Round 1** read the draft at 4a1dd46f (`review-1.md`) and returned REVISE: 2 blocking findings (AC1's request set and its refusal mutant; the Plan extensions line's reviews path) and 13 advisory.
3. **Ruling 1 for the T98 split** (`ruling-1.txt`) accepted review 1 in full, applied by script, and settled the drafter's four open points: the refusal reading, the owner and parts drift, the runner's child environment option, and the build race.
4. **T98 landed** (PR #187).
5. **The re-anchor.** The drafter re-anchored the contract at T98's close: anchors, names and records only, with no substantive change, so no further review round ran. It wrote in T98's job list as built: `ROUND_ONE_JOBS` names S-HR1 by id.
6. **The insert,** on T98's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote and re-anchored it, and one read-only reviewer, in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 4a1dd46f | REVISE (2 blocking, 13 advisory) | `696479c5` |

**The re-anchor's validator run** gave 0 violations, the accepted warnings and T98a's reqindex line. The filled PHASE LOG line was 1,412 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,925. A measured line count is never multiplied by the factor.
- **T98a:** about 302 raw: about 1,027 at 3.4 times, 876 at 2.9, and about 967 at the measured rates of new modules and case-heavy work.
- **The checkpoint** falls after S-HR1 and its cases, with a stop past about 1,530 measured lines. The named cut there is S-HR2 with its cases.

## The coordinator's edits

- **Review 1's replacements,** applied in full before the re-anchor (ruling 1 for the T98 split, point 1).
- **At the insert:**
  - D-T98-4's note takes the full stamp, since its row already holds the insert's date.
  - T98 takes its amendment note.
  - **A row outside this insert's scope:** the coordinator also opens D-T97c.1-3 (kind F) here. It records a landed `sdk` defect that T97c.1's census observed and the coordinator's read-only diagnosis confirmed: the composed engine charges a content export to the last run of its erasure scope, not the run that captured it. The coordinator's ruling 1 on that observation routes it to a fix insert, FIX.4, planned after T98a and before T99. T98a builds nothing of it.

## The files

- `review-1.md` is the reviewer's report, byte-exact from its transcript.
- `ruling-1.txt` is the coordinator's ruling 1 for the T98 split, byte-exact.
- `notes.md` is the drafter's reasoning. Its § 11 lists the re-anchor's changes. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 4a1dd46f and 4aed7068, with `git show`, `ls-tree`, a path-limited `grep`, `archive` and the allowed `diff` form. It also ran `git rev-parse` twice, a read-only command outside its allowed forms, which changed nothing. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **The review** read in the same read-only forms at 4a1dd46f, plus one `archive` for the validator's run. It wrote only in its own scratch directory, which it deleted.
- **Neither** ran a test, an install, a build or a network call.
