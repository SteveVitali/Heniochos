# Insert T95a: fresh-context review record

Recorded 2026-12-09 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/096a_T95a__call-map-and-resume-operations.md`: the reference agent's call map and its resume and unpark operations.
- **What it is:** the first of T95's three run-time inserts. The coordinator's ruling 1 for T95 split T95 four ways after its plan check sized it at about 2,830 changed lines raw.
  - T95 kept the package, `createReferenceEngine` with its command tree, and the policy files. It landed as PR #172, close 71e86025, with ADR-367 to ADR-369.
  - T95a, T95b and T95c take the rest.
- **Its place:** chain row 96a, directly after T95 and before T96. It is inserted on T95's close.
- **Its ADR:** ADR-370.

**What it lands:**
- **the call map:** every U2 §3.4 flow mapped to its public engine methods or capability, and checked against the registry. An unavailable flow is refused with `engine/feature_unavailable`, naming its mapping, with a no-fallback trace (REQ-DX-301);
- **the declared operations:** resume, unpark, diff, fork and idle activation, declared by tier, authority, idempotency and recovery. A flow without a complete declaration is not registered. Resume and unpark run over a composed world that parks a run (REQ-DX-302).

**Versions:** `reference-agent` only, as the gate sizes it.

## How it came to be

The three parts were drafted, reviewed and revised together:
1. **The draft,** at 778a4990 (T94o.1's close), against T95's plan, before T95's code existed.
2. **Review round 1** read the drafts at 778a4990 and at T95's work so far: REVISE, 9 blocking and 7 advisory. **Ruling 1 for the split** applied all 33 replacements and settled the drafter's four points:
   - the install summary's broker mode under both readings;
   - T95c's one tooling test;
   - the terminal matrix with its assistive-technology axis listed and unclaimed;
   - the form of the composed world's fakes.
3. **The revision at T95's close** (71e86025), re-anchored on T95 as landed.
   - **What changed:** the package's two peers (`contracts`' edge, accepted by ruling 3 for T95), the ADR numbers ADR-370 to ADR-372, and the moved-items row D-T95-1.
   - **Ruling 2 for the split** then moved the onboarding to T95b, since T95a re-priced past the read budget. It accepted the packed box's five third-party links, and left the sidecar's check to the supervisor's typed start refusal, on conditions.
4. **Review round 2** read the result at 71e86025: REVISE, 3 blocking and 4 advisory. **Ruling 3 for the split** applied all 16 replacements.
5. **The insert,** on T95's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote all three parts and revised them twice, in one context resumed between rounds;
- two read-only reviewers, each in a fresh context, reviewed all three parts for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | T95a's contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 778a4990, with T95's work so far (e1cd7dcb) | REVISE (9 blocking, 7 advisory, over the three parts) | `222aa093` |
| 2 | `review-2.md` | 71e86025 | REVISE (3 blocking, 4 advisory, over the three parts) | `eb3a02af` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 815 lines at the earlier prices and about 1,793 at 2.2 times, under the read budget of about 2,012. A measured line count is never multiplied by the factor.
- **The checkpoints:**
  - after the call map and the declarations, at about 957, stopping past about 1,074;
  - once the composed world parks a run, at about 1,397, stopping past about 1,568.
- **No named move.**

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 3 for the split,** between the rounds, as above.
- **One sentence added to T95c's contract before round 2:** ruling 2's point 3(c) in the contract's own words. If the start does not answer a missing sidecar with a registered refusal in bounded time, the worker stops. `notes.md` § 13 records it.
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming the three rulings for the split.
  - **`<base>` takes the seven-character form,** as review 2's finding 7 asked.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. Each reviewed T95a, T95b and T95c together.
- `notes.md` is the drafter's reasoning for the three parts, as of review 2, with the coordinator's § 13. The contracts and the ledger lines govern where they differ.

## Disclosures

- **The drafter** read only with `git show`, `ls-tree`, `grep` and `archive`, at 778a4990 for the draft and 71e86025 for the revisions. It wrote only in its output directory and its own scratch directory, which it deleted.
- **Review 1** read the same way, at 778a4990 and e1cd7dcb. It wrote only in its own scratch directory, which it deleted.
- **Review 2** read the same way, at 71e86025. Testing a `mktemp` shim, it made one empty file and one empty directory in the system temp directory, and removed both at once. It made no other write outside its own scratch directory, which it deleted.
- **None of the three** ran a test, an install, a build or a network call.
