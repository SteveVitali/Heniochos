# Insert T95a.1: fresh-context review record

Recorded 2026-12-10 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/096a_T95a.1__composed-world-and-resume-flows.md`: the reference agent's composed world, and the resume and unpark flows run over it.
- **What it is:** the second part of T95a. T95a's worker returned PLAN-CHECK at its first checkpoint, measured at 1,130 changed lines against its stop at about 1,074, so the coordinator's ruling 1 for T95a closed T95a as built and moved the rest here.
  - T95a kept the call map and its refusal, the operation declarations and their registration, and the governance and export flows. It landed as PR #173, close 490b49a1, with ADR-370.
  - T95a.1 takes the composed world and T95a's AC3 run over it, and stamps REQ-DX-302 whole.
- **Its place:** chain row 96a, directly after T95a and before T95b (planned) and T96. It is inserted on T95a's close.
- **Its ADR:** ADR-371. T95b and T95c therefore take ADR-372 and ADR-373.

**What it lands:**
- **the composed world:** a scripted model transport and a fixture backend over T95's world. The run is started through the Session by its stored tag, and five resumes without progress park it, through `sdk`'s exports only;
- **the flows over it:** T95a's AC3 word for word, the cancel through the Session's `runs/cancel`, and a fork of the real run refused before any call (REQ-DX-302);
- **the retry's head:** resume and unpark take an optional `expectedHead` that a retry resends, amending ADR-370's dispatch.

**Versions:** `reference-agent` only, as the gate sizes it.

## How it came to be

1. **The draft,** at 39d8cfc3 (T95a's insert) with T95a's work so far (31d3160d), by the T95 split's drafter, resumed in its own context.
   - **What it found:** T95a's runner reads the head anew on each call, and the engine matches a retry on its whole request. So a repeated unpark through it is refused `operation_conflict`. The draft adds the optional `expectedHead`.
   - **What it left open:** the parking form. Form (a) is restarts with each restart's resume hand-over held; form (b) is five `resumeComposedRun` takeovers. Neither was prototyped.
2. **Review round 1** read the draft at 39d8cfc3 and 31d3160d: REVISE, 3 blocking and 8 advisory. **Ruling 1 for T95a.1** applied all 18 replacements and settled the parking form:
   - **form (a) is expected,** with the resume held in the fixture backend's compute fence;
   - **form (b)** is tried only if (a) fails and the prototype finds a standing that avoids its two blocks.
3. **The insert,** on T95a's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- the T95 split's drafter wrote it, in the same context resumed a third time;
- one read-only reviewer, in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 39d8cfc3, with T95a's work so far (31d3160d) | REVISE (3 blocking, 8 advisory) | `4819a780` |

**Applying the round.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing them by position, last first, gave back the draft byte for byte.

**The size:** about 435 lines at the earlier prices, about 957 at 2.2 times and about 1,218 at 2.8 times, under the read budget of about 2,012. T95a's D1 landed at about 2.8 times its raw price. A measured line count is never multiplied by the factor.
- **The checkpoint:** once the composed world parks a run, at about 594 at 2.2 times, stopping past about 1,249.
- **No named move.**

## The coordinator's edits

These are the coordinator's, recorded here:
- **Ruling 1 for T95a.1,** after the round, as above.
- **At the insert:**
  - **One sentence is added to deliverable 1,** before its "What the drafter read at 39d8cfc3" line: the expected form is (a), with the resume held in the fixture backend's compute fence (ruling 1, point 2).
  - **The Plan extensions line** gains a sentence naming ruling 1 for T95a.1.
  - **`<base>` takes the seven-character form,** as the ledger lines say.
  - **A note on D-T95a-1** corrects that row's own wording. It said T95a reaches fixture-verified "over a fixture engine and composed world", but T95a has no composed world; that is T95a.1's, for REQ-DX-302's leg. T95a's worker flagged it at its close. T95a.1's ledger lines gave the row no note, so the coordinator adds this one.

**Checked at the insert: T95a's close commits.** The contract cites `reference-agent` at 31d3160d. T95a's close added two code commits after it, 1af33b74 and bb92e446:
- **The runner table:** `src/flows.ts`'s runner table became a `Map`, so an unregistered flow name never resolves to a runner. Lines below about 93 move down by 6; for example, the fork's capability check is at `:160`, not `:154`.
- **The declaration schema** now states the `expectedHead` precondition wherever the method's params require one.
- **What stands:** the head is still re-read at `src/flows.ts:80`, so the retry's-head finding holds. The call map's anchors in `src/call-map.ts` are unmoved.

The contract has its worker re-confirm each anchor at T95a's close, so its text is not changed.

## The files

- `review-1.md` is the reviewer's report, byte-exact from its transcript.
- `notes.md` is the drafter's reasoning, as revised by review 1's replacements. The contract and the ledger lines govern where they differ.

## Disclosures

- **The drafter** read only with `git show`, `ls-tree`, `grep` and `archive`, at 39d8cfc3 and 31d3160d. It wrote only its three files in its output directory, plus its own scratch directory, which it deleted.
- **Review 1** read the same way, at the same commits. It wrote only in its own scratch directory, which it deleted.
- **Neither** ran a test, an install, a build or a network call.
