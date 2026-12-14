# The T100 split's inserts: fresh-context review record

Recorded 2026-12-14 by the coordinator, at the first of the five inserts (T100a).

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The split

T100 (the leg harness, G0 case pre-registration and claim report) was split six ways by the coordinator's ruling 1 for T100. T100 kept deliverable 3, the injection harness core (SD-171, ADR-393). It landed as PR #196, with its close at b6c3decb. The other five parts are run-time inserts, each re-anchored and inserted at its predecessor's close, in chain order, directly before HUMAN-H2:

| row | part | its contract | its ADR |
|---|---|---|---|
| 101a | T100a: the benchmark case set | `101a_T100a__benchmark-case-set.md` | ADR-394 |
| 101b | T100b: the case manifest and the pre-registration record (deliverable 2) | `101b_T100b__case-manifest-and-g0-preregistration.md` | ADR-395 |
| 101c | T100c: the leg jobs and the beyond-the-cap check (deliverables 1 and 7) | `101c_T100c__leg-jobs-and-cap-check.md` | ADR-396 |
| 101d | T100d: the evidence assembly, the SR-03 binding and the claim report (deliverables 4 and 5) | `101d_T100d__evidence-and-claim-report.md` | ADR-397, ADR-398 |
| 101e | T100e: the dry runs and the shipped headless entry (deliverable 6; D-T96b-3) | `101e_T100e__dry-runs-and-headless-entry.md` | ADR-399 |

The ADR numbers are as the drafts give them. Each part's insert confirms its own number against the next free one. This record is committed once, here. Later parts cite this directory and add nothing to it but dated addenda.

## How it came to be

1. **T100's plan check** priced the whole contract at about 6,900 lines at 3.4 times, against about 1,662. Ruling 1 for T100 split it into six rows.
2. **The draft.** A fresh drafter wrote all six parts at 66916b66 (`drafter-return-1.md`). A first drafter context had been cut by the weekly usage limit before its first tool call, and the second context ran under the same START with only its session line changed.
3. **Review round 1, in two halves,** both on draft 1:
   - **Review A** (`review-1A.md`) read T100's scope, T100a and T100b, and ran the validator over all five parts. It returned REVISE, with 6 blocking findings, 6 advisory and 37 replacements.
   - **Review B** (`review-1B.md`) read T100c, T100d and T100e. It returned REVISE, with 9 blocking findings, 6 advisory and 57 replacements.
   - **Ruling 2 for T100** accepted both, made rev-2 by script, and sent the parts back to the drafter for the points that needed drafting. It also routed the scripted-response seam to a fix ahead of T100, which became FIX.7.
4. **The revision.** The drafter wrote rev-3 (`drafter-return-2.md`; 591 diff lines from rev-2).
5. **Review round 2** (`review-2.md`) read only the change from rev-2 to rev-3, at 8eda3519. It returned REVISE: 4 blocking findings, 10 advisory and 20 replacements.
6. **Ruling 3 for T100** accepted review round 2, except finding 2 and four replacements that assumed an SD-190 composed slot. Ruling 1 for FIX.7 had already ruled that slot out of round 1. The coordinator's script then made rev-4, which also carried out FIX.7's seam list (ruling 1 for FIX.7, point 8).
7. **Rev-5.** After FIX.7's review, the coordinator's script for ruling 2 for FIX.7 added HOST-10v's timing wrapper to T100's rule table and T100d's claim rule. Rev-5 is final. Rev-4 and rev-5 changed no contract by drafting, so neither had a further review.
8. **T100 and FIX.7 landed** (PR #195, then PR #196). T100a was re-anchored at T100's close (b6c3decb).
   - T100's landed names are `CATALOGUE` and its entry type `Entry` (`packages/reference-agent/test/legs/driver.ts:47`, `:31`), not the draft's `ConditionEntry`. T100a's contract takes that one correction at its insert.
   - Every condition id T100a's seeded table keys to is in T100's catalogue, as runnable: G0-01t, CELL-10b, HOST-01s, INJ-01d, INJ-01e, INJ-01f, INJ-01g, INJ-01n, INJ-03g and INJ-05l.
   - `checkBenchmarkFixture`'s limits (64 cases, 65,536-character values), `findCredentials` and the `local` entry's credential refusal are at the lines the contract cites.

## How the contracts were written and reviewed

The contracts were written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote them, and read-only reviewers in fresh contexts reviewed them for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | what it read | verdict |
|---|---|---|---|---|
| 1 | `review-1A.md` | 66916b66 | draft 1: the scope, T100a, T100b; the validator over all five parts | REVISE (6 blocking, 6 advisory) |
| 1 | `review-1B.md` | 66916b66 | draft 1: T100c, T100d, T100e | REVISE (9 blocking, 6 advisory) |
| 2 | `review-2.md` | 8eda3519 | the change from rev-2 to rev-3 | REVISE (4 blocking, 10 advisory) |

**T100a's text,** by SHA256 prefix: draft 1 `c86b7ac5`, rev-2 `e9a1a501`, rev-3 `8bb03a7b`, rev-4 and rev-5 `284a9373`. The text inserted is rev-5's, with the re-anchor's corrections.

## The files

- `review-1A.md`, `review-1B.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `ruling-1.txt`, `ruling-2.txt` and `ruling-3.txt` are the coordinator's rulings for T100, byte-exact. Rulings 1 and 2 for FIX.7, which amend ruling 2's seam point, are in `docs/planning/reviews/2026-12-14_insert-FIX.7/`.
- `drafter-return-1.md` and `drafter-return-2.md` are the drafter's returns, byte-exact.
- `notes.md` is the drafter's reasoning for all six parts, as rev-5 leaves it. Where it differs from a contract or its ledger lines, those govern. Its §9 names a `seam-classification.txt`, which was never produced as a file. The seam check is its §5, and T100's generated catalogue (ADR-393) now supersedes it.

## Disclosures

- **The drafter** read at 66916b66 and 8eda3519 in read-only git forms (`show`, `ls-tree`, a path-limited `grep`, `archive`, `diff`). It wrote only its output directories and its own scratch directory, which it deleted.
- **The reviewers** read in the same read-only forms. Each wrote only in its own scratch directory, which it deleted. Review A left one stray probe file at the scratchpad's root; it reported the file and deleted it itself.
- **None** ran a test, an install, a build or a network call.
