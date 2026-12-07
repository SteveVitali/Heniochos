# Run-time insert T94n.4: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.4__egress-security-forms.md` covers the egress broker's secret-use check on permitted credentialed routes. It is unit 5 of the T94n split's second plan, less its mint (ruling 2 for the T94n split, with `plan-r2.md` § 3; ruling 1 for T94l.1, point 4).

It is the thirty-first of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.3's 95n row, before T95.

Its scope:
- **The consult.** A permitted route whose binding is held consults the decider once per request, after the body is read and before `credentialPlan`, with the binding and the body's `sha256` digest, under the unchanged 2 s deadline. On a metered route the lease gate runs first, and a lease taken before a refused consult or plan is settled unused.
- **The decider's credential mode:** a `secret.use` decision for an `exec` placement's origin, or the model route's request check.
- **The model route's request authorization,** the operator's answer to item 37 (addendum 25, (a2)):
  - `heniochos/authority/request-authorization@1` and `authority.decision.recorded` revision 2, with a `model-request` subject;
  - each credentialed model request decided in the recorder's hook and recorded through the run's own writer before it is sent;
  - each request checked against its own decision, single use;
  - no permitted request on a resumed run's model route.
- **The versions:** `contracts` 0.35.5 (additive), `authority` 0.10.0 (the operator's), and `egress` 0.5.0 (the coordinator's). `sdk` moves as its gate sizes it.
- **Out:** decision 1's mint, which is T94n.4a's (ruling 1 for T94n.4), and `plan.md` § 6 items 2 and 3, which are T94n.8's.

D-T70-3, D-T94l.1-1 and D-T94-1 take notes at the insert. T94n.4 opens one REC.2 row at its close.

## How it came to be

1. **The draft.** A drafter worked at 49c4040 (T94n.2b's close). It found that decision 1's mint cannot be recorded in the landed forms, and that no authorization exists for a model request.
   - Ruling 1 for T94n.4 moved the mint to T94n.4a.
   - The operator answered item 37 with (a2) (addendum 25), and ruling 2 for T94n.4 directed the draft.
   - Ruling 3 for T94n.4 accepted its two design points, the consult's form and the authorization's form, as drafted. It approved `egress` 0.5.0, while `pnpm semver` sizes it by two optional members, and the lockfile's two range entries.
2. **Review round 1** reviewed that draft at 99006e48, T94n.3's insert, whose code equals 49c4040's (REVISE, 3 blocking and 8 advisory). The coordinator confirmed each blocking finding in the code (ruling 4 for T94n.4) and applied its 23 replacements word for word.
3. **The revision.** T94n.3 landed (PR #150, 04c139b). Under ruling 5 for T94n.4, the drafter revised at 04c139b3: the anchors, ADR-346, `sdk` from 0.15.0, the seam with T94n.3, and the ledger lines for an insert on T94n.3's close.
   - Every file review 1's replacements cite was byte-identical at 04c139b3.
   - The coordinator then made 6 edits (`coord-r5`): the Load and "Ruled" lists name rulings 3 to 5, the design points read as accepted, `egress` reads as approved under ruling 3's condition, and the lockfile changes only for `sdk`'s two range entries.
4. **Review round 2,** the final round, reviewed that revision at 04c139b3 (REVISE, 2 blocking and 4 advisory). The coordinator checked both blocking findings in the code (ruling 6 for T94n.4) and applied its 22 replacements word for word, then 2 edits of its own (`coord-r6`).
5. **The insert,** on 04c139b3. The coordinator filled the placeholders there and added one sentence to the Plan extensions line, naming ruling 6.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 99006e48 | REVISE (3 blocking, 8 advisory) | `323773a6` |
| 2 | `review-2.md` | 04c139b3 | REVISE (2 blocking, 4 advisory), all exact text | `9e321c83` |

**Round 1's blocking findings,** each confirmed by the coordinator in the code:
- B1: the consult sat ahead of the lease gate, and `composed-interrupt.test.ts:56–58` re-sends the exact body after a lease refusal. On a metered route the lease gate now runs first, and a lease taken before a refused consult or plan is settled unused.
- B2: no permitted request is posted on a resumed run's model route.
- B3: `verifyRequest`'s `exact` is taken from the consult's facts, never from the caller.

**Round 2's blocking findings,** each checked by the coordinator in the code at 04c139b3:
- **Three landed fixtures would refuse their credentialed requests once the consult lands.**
  - `secretWorld`'s decider has no binding unless `pairs` is set (`egress/test/secret-cases.ts:160–167`).
  - `fixtures/orchestrator.child.mjs` and `sdk/test/sidecar.test.ts` connect with no decider, so the client answers `default_deny` (`client.ts:543–551`).
  - Each gains a test-support decider. No assertion changes.
- **The decision record's request digest was the body's plain `sha256`.** REQ-RUN-208 requires a digest of captured content to be `hmac-sha256:` under the erasure scope's MAC key. The record carries the stored body's keyed digest, and the plain digest stays in memory.

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 1,001 lines at the old prices and about 1,702 at 1.7 times, a margin of about 48 to 1,750. The checkpoint is about 315 (536), after the check on the `exec` placement, stopping past about 551. There is no planned cut.

**Round 2's validator dry run:** 0 violations and 80 warnings. They are the 79 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part).

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **`coord-r5`, before round 2:** the six edits in step 3 above. Round 2 read them.
- **`coord-r6`, after round 2:**
  - the contract names one call-site change: the unpaired leg of `secrets/decider-permit-pairs-with-the-binding` (`secret-cases.ts:767`) gains `pairs: false`, with its assertions unchanged;
  - the notes say the decision's plain body digest is held in memory only.
- **At the insert:** the Plan extensions line names ruling 6 for T94n.4.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised through round 2 and `coord-r6`.

## Disclosures

- **Git commands.** The drafter and both reviewers ran only the git forms their STARTs allow (`show`, `ls-tree`, `grep` and `archive` on a named commit), and none ran a command in the build worktree. This was checked from their transcripts.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory, so every validator temp file stayed there.
- **Writes.** Both reviewers wrote only their own scratch directories and deleted them. The drafter wrote only its output directory and its own scratch directory.
