# Insert T94o: fresh-context review record

Recorded 2026-12-09 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/095o_T94o__trust-binding-notice-and-oracle-mapping.md`: the plan's trust binding, the budget notice and the eval path's oracle mapping.
- **What it is:** the forty-sixth of T94's run-time inserts, and the code half of the T94n split's last unit. The coordinator's ruling 3 in its drafter START split that unit into this ticket and T94o.1, the `sdk` docs page and the closes, which is inserted at this ticket's close.
- **Its place:** chain row 95o, directly after T94n.9a and before T95.
- **Its ADR:** ADR-365.

**What it lands:**
- **the plan's trust binding:** an identified plan resolved at its fresh start through `compose`'s `resolvePlan`, with the host port's own digests as `firstParty` and the trust reader's admissions by kind. `compose.plan.bound` lists each in-process admission id, a shipped cell's binding is unchanged, and an unidentified plan and every resume keep `toPlan`'s resolution;
- **the budget notice:** `context`'s `budgetNotice` on every run's context plane, over the run's last `budget.limit.warned`;
- **the eval path's oracle mapping:** `configOf` maps a case's `tests.files` into `oracleFiles`, each digest over the file's bytes as the backend lists them, with the eval world's fixture backend seeded with the cases' files. A real case on `sandbox-exec` checks it, and is the planned cut, owner T100;
- **D-T49-4's egress clause:** a composed start whose preset holds a raw-TCP destination is refused `unenforceable_bound` before its header;
- **the model client's hang (D-T94n.9-1):** on a refused request body the attempt aborts its own controller and then releases its gate, so nothing is sent and it ends `request_not_stored`;
- **`evals`' `ABSENT` comment,** corrected to what `not_found` and `entry_unreachable` mean on each backend, its codes unchanged.

**Versions:** `sdk` 0.17.2 → 0.17.3, a patch whose API report moves only its version line. `model` stays 0.8.0 and `evals` 0.3.0. No other package moves.

## How it came to be

1. **The unit.** Ruling 0 for T94o (2026-11-30) named it as the T94n split's last insert. Ruling 2 for the T94n split adopted `plan-r2.md`, whose § 3 gives it the `sdk` docs page, the plan's trust binding, the budget notice and the closes. Ruling 2 for T94n.8 (point 3) added the eval path's mapping into `oracleFiles`.
2. **The draft,** at 1a29f1b8 (FIX.0's insert, on T94n.6's close), with T94n.6a to T94n.9a as stubs.
   - The drafter START's rulings 1 to 5 settled the page, the prices, the split, the census and the closes.
   - **Ruling 1 for T94o** accepted the split into T94o and T94o.1. It took no relief move, kept the mapping's real case as T94o's planned cut, ruled the census's two entries in, and gave D-T49-4 to a coordinator note.
3. **Review round 1** read both parts at d696b317 (T94n.6a's insert, on FIX.0's close). Its verdict was REVISE: 2 blocking, both in the oracle mapping, and 6 advisory.
   - **The coordinator's addendum 1** to that review's START (point 11) asked for D-T49-4's egress case, which became deliverable 4a.
   - **Ruling 2** applied all 44 replacements word for word.
4. **The revision at T94n.9a's close** (2e20d254), under ruling 3. It re-anchored on the landed code, took ADR-365 and ADR-366, picked the eval world's listing form, and took the model client's hang and `evals`' comment. **Ruling 4** accepted it, keeping `model` at 0.8.0.
5. **Review round 2** read both parts at 2e20d254. Its verdict was REVISE: 1 blocking and 6 advisory.
   - **The blocking finding** was a misstated claim: the abort, not the order of the two synchronous calls, keeps the request unsent. The fix itself was unchanged.
   - **Ruling 5** applied all 11 replacements word for word.
6. **The insert,** on T94n.9a's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote both parts and revised them once, in one context resumed between rounds, across a coordinator session change;
- two read-only reviewers, each in a fresh context, reviewed both parts for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | T94o's contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | d696b317, with T94n.7 to T94n.9a as stubs | REVISE (2 blocking, 6 advisory) | `8458e6cb` |
| 2 | `review-2.md` | 2e20d254, with nothing stubbed | REVISE (1 blocking, 6 advisory) | `a3c3502b` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 476 lines at the earlier prices, about 1,000 at 2.1 times and about 1,332 at 2.8 times.
- **The checkpoint** comes after the two bindings and the census's entries, at about 233 (652 at 2.8 times), stopping past about 857.
- **The planned cut** is the mapping's real case, owner T100, taken only if the whole passes about 1,750.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 5 and addendum 1, between the rounds.** Their decisions are listed above. The coordinator changed none of T94o's text beyond applying the reviewers' replacements.
- **Ruling 5's one edit is T94o.1's:** its ledger lines place T101's note, since T101's contract names no row for REQ-DX-110's whole LV-01 leg. It applies at T94o.1's insert.
- **At the insert:** the Plan extensions line gains a sentence naming ruling 5.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. Each reviewed T94o and T94o.1 together.
- `notes.md` is the drafter's reasoning for both parts, as of the revision, with the two rounds' notes replacements applied. The contracts and the ledger lines govern where they differ.

## Disclosures

- **Git commands,** checked from each context's transcript:
  - **The drafter** ran `show`, `grep`, `ls-tree` and one `archive` in each pass, at 1a29f1b8 in round 1 and at 2e20d254 in the revision. In the revision it also ran one `log --oneline -1` at 2e20d254, a read-only form its START did not list.
  - **Review 1** read at d696b317 only. It extracted its archive twice, rebuilding its copy before its one validator run.
  - **Review 2** read at 2e20d254 only.
  - No context ran a command in the build worktree.
- **Probes:** none, beyond the validator. The drafter ran it once in each pass, and each reviewer ran it once, each on a fresh archive in its own scratch directory.
- **Writes:**
  - the drafter wrote only its five working files, directly or through its own scripts, and its own scratch directories, which it deleted;
  - the reviewers wrote only their own scratch directories, and deleted them.
