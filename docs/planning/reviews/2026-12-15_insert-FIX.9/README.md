# Inserts FIX.9, FIX.10, FIX.11 and FIX.11a: fresh-context review record

Recorded 2026-12-15 by the coordinator, at FIX.9's insert.

**Mode:** frozen once committed. Corrections are dated addenda at the end. FIX.10, FIX.11 and FIX.11a are inserted later, each at its predecessor's close, and cite this record.

## The inserts

These are four fixes the coordinator routed from T100e's findings, all before HUMAN-H2 and so before T101. None is one of T100's run-time inserts.

1. **FIX.9** (`docs/tickets/101g_FIX.9__operator-include-route.md`, row 101g, ADR-401). An operator's `workspace.include` never reached a composed run: `sdk`'s `placementHandle` admitted with no options, the reference agent handed authority no operator settings, and T100's driver built no workspace.
   - Each placement of a composed run now admits with the operator binding that the run's own first `authority.grants.bound` records, never the host's.
   - The reference agent's `operator.workspaceInclude` reaches authority.
   - The driver places seeded `local` files through `Injection.workspace`. The route is for INJ-03g's `.npmrc` and INJ-05l's `.env`.
2. **FIX.10** (row 101h, ADR-402). Composed runs' plan refs did not resolve: `planStore` kept plan text in process, but named the run's own store as the ref's origin, with a relabelled keyed digest.
   - The plan becomes a structural artifact (`structural@1`, plain `sha256`; REQ-RUN-224), committed with the header group by `ledger`'s `createRun`, and checked by a tenth ledger invariant, `plan-resolves` (REQ-KRN-207).
   - `heniochos/compose/plan-bound@1` is edited in place: `contracts` 0.36.0.
   - The composed copy also receives the credential-store roots (REQ-SEC-518).
3. **FIX.11** (row 101i, ADR-403): INJ-03g's and INJ-05l's dry runs, and the production identity. A persisted, random, owner-only installation record in the layout's `trust/` directory is read and written by `sdk`'s host port (`sdk` 0.20.0).
4. **FIX.11a** (row 101j, ADR-404; deadline T105): the production configuration document (`trust/reference-agent.json`), the production `run`, REQ-SEC-518's floor held at configuration for an unattended run, and the `bin`'s start over the production composition.

## How they came to be

1. **T100e's worker stopped three times.** First on the operator layer and the `bin`'s missing production bindings, then on the plan refs, then on an unnamed landed assertion. Worker rulings 1, 3 and 4 for T100e routed the gaps here, and T100e pins the plan-ref hold as `OWED_TO_FIX_10`.
2. **The drafter** wrote FIX.9 and a combined FIX.10, then blocked on the plan refs (`drafter-return-1.md`).
3. **Ruling 1** (`ruling-1.txt`) chose the spec-conforming structural ref under the operator's standing delegation. The schema is the build's own, not a contract that §0.1 adopts by reference: X1 types plans as `ImmutableRef`, structural. The ruling also set three inserts.
4. **The drafter's revision** (`drafter-return-2.md`) gave FIX.9, FIX.10 and FIX.11.
5. **Review A** (`review-A.md`, FIX.9 and FIX.11) returned REVISE: 6 blocking, 7 advisory.
6. **Review B** (`review-B.md`, FIX.10) returned REVISE: 6 blocking, 5 advisory. Above all, the structural ref would have left no check on the plan's blob, so `plan-resolves` was added.
7. **Rulings 2 and 3** (`ruling-2.txt`, `ruling-3.txt`) answered the reviews. They decided the reviewers' operator points under the delegation:
   - REQ-SEC-518's "unattended runs" means the admission mode;
   - the installation is a persisted random record;
   - the configuration is one owner-only document in `trust/`;
   - INJ-03g's world is never shaped to get a deny;
   - FIX.10's cut is taken only at its checkpoint.
8. **The drafter's revision** (`drafter-return-3.md`) split FIX.11 into FIX.11 and FIX.11a.
9. **Round 2** (`review-2.md`, FIX.11 and FIX.11a) returned REVISE: 6 blocking. The reference agent's REQ-DX-300 scan bars built-ins and parsing in its source, so the record and document reads move to `sdk`'s host port. Its 39 replacements were applied by script under `ruling-round-2.txt`.
10. **FIX.12 came between.** T100e's final gate failed twice on the `effects` crash matrix, from a `ledger` defect. On the operator's answer of 2026-12-15 ("Land, fix alongside (Recommended)"), FIX.12 (row 101f, ADR-405) was inserted after FIX.8.
11. **FIX.9's insert** came on FIX.12's close (10c9c9eb), re-anchored there.

## How the contracts were written and reviewed

The contracts were written as a scoped decompose-spec mode=extend (Phase 3). One fresh drafter wrote them, and read-only reviewers in fresh contexts reviewed them (Phase 4). Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record before its START.

| round | file | inserts | read at | verdict |
|---|---|---|---|---|
| A | `review-A.md` | FIX.9, FIX.11 | 944c5674 | REVISE (6 blocking, 7 advisory) |
| B | `review-B.md` | FIX.10 | 944c5674 | REVISE (6 blocking, 5 advisory) |
| 2 | `review-2.md` | FIX.11, FIX.11a | 944c5674 | REVISE (6 blocking) |

**The validator.** Each reviewer's and the drafter's last validator run (tree mode, on a fresh archive of 944c5674, with every row placed after T100e's) gave 0 violations and 145 warnings: the 140 accepted lines, four reqindex lines and the `nextTicket` line.

**The sizes,** priced at 3.4 times raw with 2.9 times beside them, against the read budget of about 1,050. A measured count is never multiplied.

| insert | raw | at 3.4 | checkpoint stop (measured) |
|---|---|---|---|
| FIX.9 | about 307 | about 1,044 | past about 369 |
| FIX.10 | about 339 | about 1,153 (about 1,054 with its cut, taken only at the checkpoint) | past about 498 |
| FIX.11 | about 271 | about 921 | past about 787 |
| FIX.11a | about 232 | about 789 (an upper bound) | past about 679 |

## The files

- `review-A.md`, `review-B.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `drafter-return-1.md` to `drafter-return-3.md` are the drafter's returns, byte-exact.
- `addendum-1.txt`, `ruling-1.txt` to `ruling-3.txt` and `ruling-round-2.txt` are the coordinator's addendum and rulings, byte-exact.
  - Worker rulings 1, 3 and 4 for T100e are cited in the contracts by path and SHA256.
- `notes.md` is the drafter's reasoning, with its addenda. Where it differs from a contract or the ledger lines, those govern.

## Disclosures

- **The drafter and the reviewers** read at 944c5674. Reviews A and 2 also read T100e's in-progress commit 1c2e6814, for T100e's test files only.
- **Each validator copy and scratch directory** was deleted, as the returns state.
- **No context** ran a test, an install, a build or a network call.
- **Review A** noted three read-only slips: two unlisted files grepped, and one unlisted file hashed. It relied on none of them.
