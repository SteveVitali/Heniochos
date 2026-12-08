# Insert T94n.6: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.6__recorded-request-and-readers.md` is the recorded request, the first part of the T94n split's unit 7 (T94g.1's cut 2). It is the thirty-eighth of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.5b's 95n row, before T95. It takes ADR-355.

It lands:
- `model.call.requested` revision 2 on every composed call: its `request` the assembler's chunk manifest and its `assembly` the stored assembly, with the client's stored body kept for the flow fact and T94n.4c's request decision;
- `model`'s builder (0.8.0) and the recorder at revision 2, with the rebind's join by record order;
- chunk reuse, the summariser's rebuild and the prefix check, through `readRequest`, `lastRequest` and `checkPrefixStability`;
- `model-aisdk`'s component kind renamed to the spec's grammar (`@heniochos/model-aisdk#createAiSdkBackend`; 0.2.0), closing ADR-302's recorded `adapter.kind` gap.

The run's readers of revision 2, the usage half, `inspect`'s views, the strict warning and the byte scan are T94n.6a's.

## How it came to be

1. **The draft.** A fresh drafter wrote the T94n split's unit 7 whole, anchored at 4507151d (T94n.4a's close). Ruling 1 for T94n.6 renamed `model-aisdk`'s kind instead of widening revision 2's pattern, which would have carried a departure from REQ-DX-132 into a C0 record, and approved `model` 0.8.0.
2. **Review round 1** read the draft at 4507151d (REVISE, 1 blocking and 8 advisory, and one coordinator point). Ruling 2 for T94n.6 applied its 23 replacements word for word.
   - **The blocking finding.** The drafted recorder called `checkRequest`, which reads capabilities the composed test support does not carry, so it would have thrown on every composed request. The recorder now never calls it.
   - **D-T54-4** stays OPEN with a met-in-part note, for REC.2.
3. **The revision, the price and the split.** Ruling 3 for T94n.6 had the drafter re-anchor at T94n.4c's close (92d070a5) and on T94n.5's insert, re-point to T94n.5's three-way split, and price at 2.8 times. The whole was about 2,568 at 2.8 times, so it was split at the seam between writing revision 2 and reading it: T94n.6 keeps the recorded request, and T94n.6a takes the readers. Ruling 4 accepted the revision for review.
4. **Review round 2,** the final round, read the revision at 92d070a5 and bd0d688a, with T94n.5a's and T94n.5b's drafts as stubs (REVISE, 1 blocking coordinator point and 6 advisory). Ruling 5 for T94n.6 applied its 27 replacements word for word.
   - **The coordinator point.** `model-aisdk` takes 0.2.0, not 0.1.1: its version constant is printed in its API report, so any move is `signature-changed`.
   - **Two security fixes to the evidence:** the flow case's after-form requires no other record between the fact and the record, with the fact's body byte-equal to the body sent; and the request check's resumed guard gains a positive half that an undefined digest also fails.
5. **The insert,** on T94n.5b's close. The coordinator filled the placeholders there. It checked each claim the contract marks on T94n.5a and T94n.5b against their landed code, and none had drifted:
   - `sdk` 0.16.0, `model` 0.7.0 and `model-aisdk` 0.1.0 at T94n.5b's close;
   - ADR-353 and ADR-354;
   - T94n.5b's last `TESTS` entry (`live-safety.test.ts:258`);
   - the script case and the credentialed MCP case that T94n.6a's byte scan extends;
   - no change to the recorder or to `model.call.requested` in T94n.5b's change.
   It added one sentence to the Plan extensions line, naming ruling 5 for T94n.6.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it, and revised it, in one fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 4507151d | REVISE (1 blocking, 8 advisory, 1 coordinator point) | `222d65ff` |
| 2 | `review-2.md` | 92d070a5 and bd0d688a, with stubs | REVISE (1 blocking coordinator point, 6 advisory) | `5f244e3c` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 542 lines at the earlier prices and about 1,518 at 2.8 times. The checkpoint is about 254 (711 at 2.8 times), stopping past about 820. There is no planned cut.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 1 and 3, between the rounds:** the rename in place of the widening, and the re-anchor, price and split, which the reviewers read.
- **Ruling 5, after round 2:** `model-aisdk` 0.2.0, correcting ruling 4.
- **At the insert:** the Plan extensions line names ruling 5 for T94n.6. Its `model-aisdk` clause had credited 0.2.0 to ruling 4, point 5, which gave 0.1.1.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - every context ran only `show`, `ls-tree`, `grep` and `archive`;
  - the drafter read and archived at 703807b0 (T94n.4a's insert, as its START named) for round 1, and read at 92d070a5 and archived bd0d688a for the revision;
  - review 1 read and archived only at 4507151d; review 2 read at 92d070a5 and bd0d688a and archived bd0d688a, as its START named;
  - none ran a command in the build worktree.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
