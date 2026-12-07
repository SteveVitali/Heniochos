# Run-time insert T94n.4b: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.4b__model-request-authorization.md` covers the model route's request-bound authorization, the operator's (a2) (addendum 25, item 37). It is moved whole from T94n.4 by worker ruling 1 for T94n.4, point 3, and it removes T94n.4's interim stand-in (`modelRouteStandIn` over `RunBroker.modelBinding()`).

It is the thirty-third of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.4a's 95n row, before T95.

Its scope:
- **The decision:** each credentialed model request gets a recorded decision. It is made in the model recorder's `named` hook after `named.bind`, recorded through the run's taken-over writer before `model.call.requested` and the gate's release, and bound to the run, call, attempt, binding, requirement and the stored body's keyed digest (REQ-RUN-208).
  - The decision is single use, under the generation and the TTL.
  - A retry is decided under its own attempt.
  - An authorization from before a stop never verifies on a resume.
  - Its judgment runs the floor, the forbids and the match. It never asks: an `ask` outcome is recorded as a deny, basis `no-approver`, code `no_approver`.
- **The records:** `heniochos/authority/request-authorization@1` and `decision-recorded@2` with a `model-request` subject, registered after T94n.4a's two groups (`contracts` 0.35.6, additive). Revision 2 is current at the folds through T94n.4a's revision table.
- **The check:**
  - `RunEgress`' table and request check;
  - `checkSecretUse`'s request form;
  - `egress`'s decider in credential mode, permitting a no-origin consult only on an authorization that binds the consult's own binding and body digest. That decider is `RequestAuthorization`'s second user under REQ-DX-113.
- **The versions:** `authority` 0.10.0, the operator's (a2); `egress` 0.6.0, approved by the coordinator; `sdk` as the gate sizes it, with ranges `^0.10.0` and `^0.6.0`; the lockfile unchanged.

D-T70-3, D-T94l.1-1, D-T94-1 and D-T94n.4-1 take notes at the insert, and the contracts of T94n.4, T104 and T94l.1 take amendment notes. T94n.4b opens one REC.2 row at its close.

## How it came to be

1. **The draft.** A drafter worked at dd1f59e1, T94n.4's close. Ruling 1 for T94n.4b accepted its points:
   - `egress` 0.6.0 as the second user;
   - revision 2 current at the folds;
   - `modelRoute()` replacing `modelBinding()`;
   - the versions and the size.

   It put the request judgment to review.
2. **Review round 1** reviewed that draft at 703807b0 (REVISE, 1 blocking and 9 advisory). Ruling 2 for T94n.4b applied its 22 replacements word for word.
   - **The blocking finding** was host safety. The sidecar child is forked with `execArgv: []` (`sdk/test/sidecar.test.ts:92–97`), so `./loopback.js` does not guard it. AC4's post on a resumed run's model route could have re-decided the request in flight at the stop and dialled the real preset.
   - **The fix:** AC4 posts only a completed pre-stop body, after a record check.
3. **The re-anchor at T94n.4a's close** (4507151d, PR #152). Under ruling 3 for T94n.4b the drafter re-anchored the draft over T94n.4a's landed code:
   - its revision table, registration, `kind-fields.json` and `TESTS`;
   - ADR-349;
   - the versions from `contracts` 0.35.5 and `authority` 0.9.1.

   It also confirmed that the request decision never meets the admission ceiling's default-ask exception.
4. **Review round 2,** the final round, reviewed that revision at 4507151d (REVISE, 1 blocking and 2 advisory). Ruling 4 for T94n.4b applied its 6 replacements word for word.
5. **The insert,** on 4507151d. The coordinator filled the placeholders there, `<ruling>` as ruling 1 for T94n.4b, and added one sentence to the Plan extensions line, naming ruling 4.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 703807b0 | REVISE (1 blocking, 9 advisory) | `3f94190f` |
| 2 | `review-2.md` | 4507151d | REVISE (1 blocking, 2 advisory), all exact text | `f71ca8a9` |

**Round 2's blocking finding** was host safety, checked by the coordinator in the code at 4507151d.
- Round 1's guard was record-only: no `model-request` record names the posted body. On a red-first run against a tree that still binds the stand-in (`sdk/src/defaults/run-egress.ts:88–99`, bound at `composed-run.ts:1238`), no such record exists. So the guard passes trivially, the stand-in permits the model binding, and the unguarded sidecar child would inject the key and dial the real preset.
- **The guard is now positive.** First, in the same case, an undecided body is refused `default_deny` on a fresh run's loopback model route. Then the case requires the resumed run's own `model-request` record. Only then may it post.
- Ruling 4 also binds the worker to have the guard written and green on loopback before the post line exists.

**Round 2's advisory findings:**
- **The no-approver deny carries a code.** `deny` sets `code: extra.code ?? codeOf(basis)` (`authority/src/decide.ts:110`, :293), so the code is `no_approver`, as `authority/test/decide.test.ts:179` asserts. This corrects round 1's finding 10, which ruling 2 had accepted as "no code".
- **An anchor** in T94n.4's amendment map moves to :339.

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 845 lines at the old prices, about 1,437 at 1.7 times and about 1,775 at 2.1 times. The checkpoint is `contracts` and `authority` with their cases first, at about 327 (556), stopping past about 677. There is no planned cut. The candidate on a PLAN-CHECK is AC4's resumed case, to T94n.7.

**Round 2's validator dry run:** 0 violations and 82 warnings. They are the 81 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part).

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Ruling 3, between the rounds:** the re-anchor at T94n.4a's close, which the drafter carried out. Round 2 read the result.
- **Ruling 4, after round 2:** the worker's binding rule that AC4's guard is written and green on loopback before the post line exists. The rule is carried in the worker's START.
- **At the insert:** the Plan extensions line names ruling 4 for T94n.4b.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised through round 2.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - the drafter and round 1's reviewer ran only the git forms their STARTs allow (`show`, `ls-tree`, `grep` and `archive` on a named commit);
  - round 2's reviewer also ran one `git ls-files`, with its output discarded, inside its own scratch copy, an archive copy that is not a git repository. It was read-only and outside its START's forms;
  - none ran a command in the build worktree.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory, so every validator temp file stayed there.
- **Writes.** Both reviewers wrote only their own scratch directories and deleted them. The drafter wrote only its output directory and its own scratch directory.
