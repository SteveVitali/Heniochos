# Run-time insert T94b: fresh-context review record

Recorded 2026-11-29 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095b_T94b__live-core-assembly-and-start-order.md` is the second of the run-time inserts that split T94 (`sdk`, `LiveCoreComposition` and the sidecar entry). Its scope is `LiveCoreComposition`'s assembly (six of §3.2's fields over public exports, with `eval` left to T94i), the supervisor's start order, the production host port with the implementation digests, and the macOS backend wiring.

## The split and the decisions

- **Ruling 1 for T94** made the split, and **ruling 2** sent the implementation digests here.
- **T94b's rulings:**
  - **Ruling 0** settled the drafter's five points: `eval` is T94i's; `EngineDeps` stay inputs until T94h; the brokered handle is used only for the model route; three rows go to T94c; and a disclosure is recorded.
  - **Ruling 1** applied review round 1.
  - **Ruling 2** settled the direct-handle point. `admitCredentialHandle` is outside T94b, and is now T94e's.
  - **Ruling 3** re-lettered the later inserts by **ruling 0 for T94c**, which cut T94c in three.
- **T94a's ruling 1** sent T94b's drafter three alignments: the env-import intake, the custody port's `mac`, and the import scan.

The drafter and round 1 read at 747d98b. The revision also read at 747d98b, and the re-lettering touched letters only. Round 2 read at a671c8a, T94a's close (PR #121). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 10 advisory) | `1f907c55` |
| 2 | `review-2.md` | REVISE (2 blocking, 3 advisory), all exact text | `1f49040a` |

- **Round 2's blocking findings:**
  - The import scan would fail on the tree T94a landed. T94a's modules import `node:child_process`, `node:crypto`, `node:fs/promises` and `node:path`.
  - Fillers and ports the host holds were unrouted: `definitionComponents`' three host-held fillers, the policy-file paths, the ledger's `deps.keystore`, and the broker's `interrupt`, `content` and in-child `leases` and `estimate`.
- **The coordinator applied round 2's 24 replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `315cb4e7`.
- **Round 2's validator dry run** gave 0 violations and 50 warnings: the 49 accepted lines, plus the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its re-lettering under ruling 3. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The first round-2 reviewer was cancelled.** It was stopped by a session restart before it returned, and the harness would not resume it. On the operator's answer ("Launch a fresh reviewer (Recommended)", operator decisions addendum 20), a fresh reviewer reran round 2 from the start. Its START was the same, plus one neutral hunt item on host-held fillers. The stopped reviewer's work was discarded.
- **The drafter wrote a copy of the manifest to the scratchpad root.** The copy held no secret, and was removed within about a second. This is recorded under ruling 0.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch. Both reviewers used only Bash and Read.
- **The usage-limit stop.** An API usage limit stopped the drafter mid-revision on 2026-11-28. It resumed on 2026-11-29 with its work intact.
