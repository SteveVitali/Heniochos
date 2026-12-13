# Insert FIX.6: fresh-context review record

Recorded 2026-12-13 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/100d_FIX.6__flow-context-fan-in.md`, a fix the coordinator routed from the LEDGER's 2026-12-13 `OPEN FINDINGS` line on NFT-1's growth (ruling 1 on that finding, option A). It is not one of T99's run-time inserts.
- **The defect:** every model request's `flow.context.bound` re-joins all of the request's segment facts, through ⌈m/32⌉ `retained-state` derivations past `FLOW_LIMITS.inputs` (ADR-326 decision 6, "dropping none"). So the run stream grows with the square of a run's length.
- **The fix:** each request's context fact joins only the segment facts no earlier context of the run's chain joined, plus `prior`. Every label, record kind and check stays unchanged, and the composition past 32 stays.
- **The tests:**
  - a 41-request growth case;
  - the full-join label check, computed both ways;
  - redaction, resume, and the empty and refused requests;
  - seven mutants;
  - a re-run of T99a's NFT-1 driver into a new dated record.

**Its place:** chain row 100d, after T99b and before T100, inserted on T99b's close (9d50783d, PR #193).

**Its ADR:** ADR-391.

**Only `sdk` moves,** as a patch (0.17.5 → 0.17.6):
- `run-flow.ts`;
- one forwarded test option in `composed-resume.ts`;
- the README;
- its tests.

**What its close does:**
- appends the LEDGER's CLOSED line for the finding's fan-in half;
- notes D-T99-1, D-T70-2 and D-T70-6;
- opens D-FIX.6-1 (kind D, REC.2) for the rest of the finding: the whole-run reads, the per-step content work, the single-record groups, NFT-1's macOS target and the engine's run maps.

## How it came to be

1. **T99a's committed NFT-1 record** (5108afc2; ADR-389) showed the per-step overhead growing faster than linearly within a run.
2. **A read-only diagnosis** at 5108afc2 (`docs/planning/work/BUILD/returns/nft1-diag-1.md`, SHA256 b624a402ee00a328e522a3c5441975cf08c0c99206e197baa7dbf5de55c18fb3) ranked the flow context's fan-in first.
3. **The coordinator's ruling 1 on the finding** routed it as option A, in `sdk` only, at row 100d (`docs/planning/work/_coordinator/2026-12-13-nft1-ruling-1.txt`, SHA256 7aba1253d16f8b8924b027f6867b34fb5910bc2019eafa12e8aba22fe9f9d954).
4. **The draft:** a fresh drafter wrote it at 5108afc2 while T99b was in review. It confirmed the engine's run maps are kept by design and routed them to REC.2.
5. **Review round 1** read the draft at 60e3ddd7 (T99b's insert): REVISE, 4 blocking findings and 9 advisory, with 47 replacements.
   - **The blocking findings:**
     - the resumed run's flow was invisible to the test probe;
     - REQ-SEC-704's live leg is D-T70-6 (LV-06, T116), not D-T70-2;
     - the O(k) work was misattributed to label sealing;
     - the CLOSED line did not match the committed finding line.
   - **Ruling 1 for FIX.6** accepted it in full, finding 1 by forwarding the internal flow probe through `resumedBuild`.
6. **T99b landed** (PR #193). The coordinator re-anchored the contract at its close: no path FIX.6 anchors had moved since 5108afc2.
7. **The insert,** on T99b's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote it, and one read-only reviewer, in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 60e3ddd7 | REVISE (4 blocking, 9 advisory) | `8932fc42` (draft 1) |

**The review's validator run** (full placement) gave:
- 0 violations;
- the 137 accepted warnings;
- the insert's two reqindex lines (REQ-ARCH-909, indexed to T99; REQ-SEC-704, indexed to T70);
- the expected line for `nextTicket` FIX.6 while T99b was unlanded.

The filled PHASE LOG line is 1,814 bytes.

**The size,** priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,050 (600 read at 1.75). A measured line count is never multiplied by the factor.
- **FIX.6:** about 254 raw plus about 9 from the review: about 827 at 3.4 times, and 467 to 588 at the measured rates by file class.
- **The checkpoint** falls after the source, the label check, the growth case and AC6, with a stop past about 493 measured lines. The named cut is the redaction case with `redactFirst`'s move.

## The coordinator's edits

- **Review 1's 47 replacements,** then the coordinator's own, by `BUILD/inserts/FIX.6-apply-review-1.py` (ruling 1 for FIX.6):
  - the base and the re-anchor at 9d50783d named;
  - the ruling cited;
  - six code cites made exact;
  - AC9's record hash in the run ledger;
  - the conditional note on T99b's records resolved as none.
- **One wording fix,** by `BUILD/inserts/FIX.6-apply-coordinator-1.py` (rev-3): the insert's validator read review 1's sentence naming D-T70-2's rows as stamping REQ-SEC-702, because it sits in the contract's stamp section. The sentence now names them as "T70's other three flow rows", and § Notes lists their ids.
- **At the insert:**
  - the chain row and the `## Plan extensions` line;
  - the PHASE LOG line and `nextTicket` FIX.6;
  - notes on the contracts of T100, T101, T106, T121, GATE-G1, REC.2 and T116.

  No `DEFERRALS.md` row changes.

## The files

- `review-1.md` is the reviewer's report, byte-exact from its transcript.
- `ruling-1.txt` is the coordinator's ruling 1 for FIX.6, byte-exact. Ruling 1 on the NFT-1 finding is cited above by path and SHA256.
- `drafter-return.md` is the drafter's return, byte-exact.
- `notes.md` is the drafter's reasoning, with review 1's alignments. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 5108afc2 only, with `git show`, `ls-tree`, a path-limited `grep` and one `archive`. It wrote only its three files in its output directory, plus its own scratch directory, which it deleted.
- **The reviewer** read at 60e3ddd7 only, in the same read-only forms. It wrote only in its own scratch directory, which it deleted.
- **Neither** ran a test, an install, a build or a network call.
