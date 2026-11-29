# Run-time insert T94a: fresh-context review record

Recorded 2026-11-29 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095a_T94a__sidecar-entry-and-policy-reader.md` is the first of seven run-time inserts that split T94 (`sdk`, `LiveCoreComposition` and the sidecar entry). Its scope is the custody and broker sidecar entry point, the custody report record, and the policy-file reader.

## The split and the decisions

- **The split.** T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times. **Ruling 1 for T94** accepted its worker's eight-way cut, T94 and T94a to T94g. **Ruling 2** moved:
  - the census to T94g;
  - the instance producers to T94c;
  - the implementation digests to T94b.
- **Ruling 0 for T94a** settled the drafter's four points. **Ruling 1 for T94a** applied review round 1 and withdrew two of ruling 0's points, both the coordinator's own errors:
  - the custody name grammar already admits `_`, so no widening is needed;
  - the spec (S4:491, S4:1007) has every run state its custody, so **every composed run** states `secrets.bindings.bound` revision 2 at admission. Revision 2 has `bindings` at `minItems: 0` and adds the custody report. It is additive, so no operator decision was needed.
- **Ruling 2 for T94a** applied review round 2 and moved the env-import intake's holder into `keystore`, which lists `env-import` as its C0 custody provider. REQ-DX-110 says `sdk` adds no mechanism. The ruling is a dated coordinator note at the end of the contract.

The drafter and round 1 read at 747d98b, T93b's close. The revision also read at 747d98b, because T94 had not landed. Round 2 read at e97e058, T94's close (PR #120). No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (6 blocking, 3 advisory, and one point called operator-only, which the spec settled) | `ad673850` |
| 2 | `review-2.md` | REVISE (2 blocking, 5 advisory), all exact text | `94564c91` |

- **Round 2's blocking findings:**
  - T94's no-network guard refuses loopback, so the sidecar's tests load a loopback-only guard in `egress`'s form;
  - the semver gate sizes `egress`'s new client seam as `signature-changed`, so `egress` likely moves to 0.4.0, and `sdk`'s peer range follows.
- **The coordinator applied round 2's 17 replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte. Ruling 2's note was then appended.
- **The committed contract** is `87170d16`.
- **Round 2's validator dry run** gave 0 violations and 49 warnings: the 48 accepted lines, plus the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes and ruling 2's note are this record's, not the notes'.

## Disclosures

- **Every context** wrote only its allowed directories, and deleted its scratch. The write audit of the drafter's transcript found 101 writes, all in allowed paths, and no `..` redirect. Both reviewers used only Bash and Read.
- **Two of the coordinator's rulings were withdrawn** in ruling 1 for T94a, as recorded above.
- **The usage-limit stop.** An API usage limit stopped the drafter mid-revision on 2026-11-28. It resumed on 2026-11-29 with its work intact.
