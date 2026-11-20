# Run-time insert DOC.3 and DOC.4: fresh-context review record

Recorded 2026-11-20 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The request

On 2026-11-18 the operator asked for a ticket at the very end of the chain to overhaul the public README docs. It should follow the norms of excellent open-source documentation, put visuals such as diagrams in the landing README, and present Heniochos as a respectable open-source project for Hacker News, X, Reddit and the wider frontier-AI community. The request is quoted in full in the Plan extensions line of `docs/tickets/00_MANIFEST.md`.

## The insert

Two contracts sit between DOC.1 and DOC.2. DOC.2 now depends on DOC.4 and still runs last.
- **`docs/tickets/147a_DOC.3__public-docs-foundation.md`:**
  - the public docs set, defined by rule and checked offline;
  - a Diátaxis index;
  - the community-health files, with the Contributor Covenant 2.1 adopted by reference;
  - no public link into `docs/build/`;
  - generated package README headers;
  - the glossary lint grown to the public set, with "agent" allowed on the three public surfaces of Amendment 2's A2-02.
- **`docs/tickets/147b_DOC.4__landing-readme.md`:**
  - the landing README, code first, its status from spec and test evidence only;
  - a quickstart that a test runs;
  - diagrams held to the code;
  - the record page, a dated comparison and an FAQ;
  - a fresh-context cold read;
  - launch drafts kept in a gitignored directory.

## How they were written and reviewed

A drafter wrote both as a scoped decompose-spec mode=extend (Phase 3), in a fresh context, and revised them in place after each round. Six read-only reviewers then reviewed them for Phase 4, each in its own fresh context.
- Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh. The coordinator verified each one from its own transcript before sending START.
- Round 1 read the repository at 8467f7a. Rounds 2 to 6 read it at be015b1, T67's close, while later tickets were building.

## The operator's answers

The operator answered through the coordinator's question dialog, and each answer shaped the drafts:
- the rows go just before DOC.2;
- the Contributor Covenant 2.1, first as a verbatim copy and then adopted by reference, staying on 2.1;
- the conduct contacts fold into HUMAN-H9;
- the repository description was updated at once;
- how the project was built is not mentioned, and no public file links into `docs/build/`;
- the README shows `pending` for the live status;
- the launch drafts are kept, gitignored;
- changes to LV-11 and LV-13 inputs after acceptance are accepted, with each ticket's own run recorded as the control.

Answer 1 of 2026-11-20 ("agent" in public prose) takes effect through spec Amendment 2, which lands at T77's close. Every other answer is a GATE DECISIONS row in `docs/build/LEDGER.md`, with the operator's words verbatim.

## The files

Each `review-<n>.md` below is that reviewer's report for one round, saved byte-exact from the transcript.
- `review-1-dispositions.md` is the drafter's disposition of round 1.
- `drafter-report.md` holds the drafter's dispositions of rounds 2 to 6, one section per revision, and every file's SHA256.
- `research.md` is the drafter's research record, which both contracts cite.

| round | file | verdict | contracts reviewed (SHA256 prefixes: DOC.3 / DOC.4) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (18 findings) | `b0c68d64` / `7f7380f6` (then at rows 148a and 148b) |
| 2 | `review-2.md` | REVISE (4 blocking, 8 advisory) | `1f5a109a` / `8e210597` |
| 3 | `review-3.md` | REVISE (1 blocking, 11 advisory) | `f94dabd6` / `b8b283df` |
| 4 | `review-4.md` | REVISE (2 blocking, 8 advisory) | `858e62bd` / `8c0c2231` |
| 5 | `review-5.md` | REVISE (3 blocking, 9 advisory) | `40deb151` / `6eee6702` |
| 6 | `review-6.md` | CLEAN (2 advisory) | `c5aba1e4` / `124e731f` |

Round 6 returned CLEAN. The drafter applied its two advisory findings word for word in revision 7, and nothing else changed. The committed contracts are `bec9f786` (DOC.3) and `124e731f` (DOC.4).

## Disclosures

- **Rounds 2, 4, 5 and 6** each disclosed writes beyond their read-only rule, and undid them:
  - scratch copies for the validator, the validator's JSON reports, and small helper scripts in the scratchpad;
  - in round 5, one `git status --short` in the build worktree. It printed nothing; it may refresh the index's stat cache, and no tracked file changed;
  - in round 6, one `cd` into the build worktree, with no git command.
- **The coordinator's own slip.** The coordinator's first write of the 2026-11-20T04:30:23Z answer's receipt time read "undefined", from a failed lookup in its own work file. It was corrected at once from the transcript, before any row was drafted from it.
