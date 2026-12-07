# Run-time insert T94n.3: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.3__real-backend-containment.md` covers the composed run's containment on the real backend. It is unit 4 of the T94n split's second plan (ruling 2 for the T94n split, with `plan-r2.md` § 3; ruling 0 for the split, point 1; ruling 2 for T94n, point 3).

It is the thirtieth of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.2b's 95n row, before T95.

Its scope:
- **D-T64a-1's real cells** on real `sandbox-exec`: network denied against a bound listener's counterpart, a read outside the workspace and allow-list denied, the host environment absent, the protected set denied with `git commit` succeeding, and HOST-03d on a run started in read-only mode.
- **The fence across two takeovers.** Each record is committed through the taken-over writer and read back by `recover`. A stale generation's re-attach is refused `stale_fence`, and a stale writer's late settle is refused `superseded`.
- **The fence record** between a takeover and a crash-loop park, on the real backend.
- **The run's fingerprints** in its sandbox request, so the spawn guard refuses the run's own key `secret_in_environment`, on a start and a resume.
- **The validator's budget** admitted against the run's own guard, with `ComposedRunSeams.validationBudget` removed (`sdk` 0.15.0 expected). This is the plan's conditional cut, to T94n.8.
- **T94n's cut:** the stand-in fence read-back and the unfenced repeat.
- **Added by the coordinator at this insert** (its amendment note, below): T94n.2b's observation O1, the run broker's `close()` hanging after a refused `fingerprints`.

D-T64a-1, D-T61-4 and D-T94f-2 flip at its close, and it opens one REC.2 row there.

## How it came to be

1. **The draft.** A drafter wrote the contract at 54cf09b4 (T94n.2a's close), with T94n.2b's committed contract as the seam. Ruling 1 for T94n.3 (`docs/planning/work/_coordinator/2026-12-04-T94n.3-ruling-1.txt`, SHA256 51ab667feca11d73ead63e237b930ec5cd49bdaa10765238bb6b1c1ef2a44404, a gitignored work file) accepted every point as drafted:
   - one real `tooling/test/` file that fails without the real backend and never skips;
   - `sdk`'s pre-1.0 major for removing `validationBudget`, a listed stand-in under ADR-305 decision 12;
   - the fingerprints filled in `composed-run.ts`;
   - the park record on the real backend;
   - the conditional cut ruled on a PLAN-CHECK;
   - the rows as drafted.
2. **Review round 1** reviewed that draft at 54cf09b4 (REVISE, 4 blocking and 6 advisory). The coordinator applied its 26 replacements word for word, then 5 of its own (`coord-1`):
   - the legend line removed, with "as drafted";
   - the open-handle REC.2 reading, in the contract and the ledger lines;
   - deliverable 3 (to T94n.7) named as the second candidate cut.
3. **Review round 2,** the final round, reviewed that revision at 54cf09b4 (REVISE, 3 blocking and 5 advisory). The coordinator checked the blocking evidence in the code and applied its 13 replacements word for word.
4. **The insert.** T94n.2b landed (PR #149, 49c4040). The coordinator filled the placeholders there and added the items below.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 54cf09b4 | REVISE (4 blocking, 6 advisory) | `aa073c72` |
| 2 | `review-2.md` | 54cf09b4 | REVISE (3 blocking, 5 advisory), all exact text | `17dee865` |

**Round 1's blocking findings:**
- B1: `stale_fence` holds only at a re-attach, after a later generation re-stores the placement;
- B2: the lapse form hung the append, and the gate's and the backend's clocks disagree;
- B3: a refused connect is no proof of a denial, so the cell needs an allowed counterpart;
- B4: the composed run's environment allow-list is empty, so the cases need a test wrap.

**Round 2's blocking findings,** each checked by the coordinator in the code at 54cf09b4:
- `no-network.ts` blocks every connect, so the network cell's counterpart is a bound listener;
- the guard checks fingerprints before credential patterns (`environment.ts:52–59`), so the fingerprint case uses the run's own `KEY`, and its no-fingerprints mutant reads `credential_pattern_in_environment`;
- `depsOf` pins `ComposedRunDeps.clock` to 2026-01-01 (`composed-support.ts:680`), which the gate's fence deadline reads (`composed-run.ts:1304`), so both clocks take the host-based offset.

**Applying round 2.** The coordinator applied its 13 replacements word for word. Each old string occurred exactly once. Reversing all 13 by position, last first, gave back the round-2 files byte for byte.

**The size:** about 967 lines at the old prices and about 1,644 at 1.7 times, before the coordinator's addition. The checkpoint is about 632 (1,074), stopping past about 1,144. The cut candidates are deliverable 5, then deliverable 3.

**Round 2's validator dry run:** 0 violations and 80 warnings. They are the 78 accepted lines, the insert's `reqindex` line for REQ-DX-110 (as a part), and `nextTicket` against the then unlanded T94n.2b.

## The coordinator's additions at the insert

These were not reviewed. Each is the coordinator's, recorded here:
- **An amendment note on this ticket's contract.**
  - Deliverable 4 also takes T94n.2b's observation O1, which worker ruling 4 for T94n.2b, point 4, routed here. After a refused `fingerprints`, `connectRunBroker`'s `await broker.close()` (`run-broker.ts:278–281`) did not settle. The fix stays in `sdk`'s `src/defaults/`, or the worker stops. It is about 40 more at the middle: about 1,007, or about 1,712 at 1.7 times, with the first part about 672 and the stop-past figure about 1,168.
  - AC9's expected ADR number reads ADR-345, since T94n.2b used ADR-342 to ADR-344.
- **An amendment note on T94n.2b's contract,** pointing each clause its worker rulings 2 and 3 changed to the ruling, and naming worker ruling 4's `standalone` cap assertion (ADR-344) and O1's routing.
- **DEFERRALS:**
  - D-T94n.2b-1 gets a note routing reading (7), O1, here.
  - D-T50-4 is flipped DONE. Its custody facts were met at T94m.1 and T94m.3, and its notes left the flip to the coordinator on or after 2026-12-04, on a UTC date the row lacks.
- **The ledger lines:**
  - the Plan extensions line gains one sentence naming these;
  - the PHASE LOG line's Deferrals and Deviations name them.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised through round 2. Its sizes predate the coordinator's O1 addition.

## Disclosures

- **The drafter** ran two read-only git commands outside its START's forms (`rev-parse` and `diff --stat`). It reported both itself. Neither writes.
- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Writes.** Both reviewers wrote only their own scratch directories and deleted them. When the harness moved review 1's validator run to the background, it wrote that command's last echo lines to its own tasks file. The reviewer never read that file.
