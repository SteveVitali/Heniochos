# Run-time insert T94l.1: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095l_T94l.1__flow-facts-and-secret-use.md` is flow facts, disclosure budgets and secret use on the composed run. It is the eighteenth of T94's run-time inserts. Its chain row reads 95l and sits directly after T94l's 95l row.

Its scope:
- **Flow facts on every composed run:** each model request's segments are bound once per ref and covered before `model.call.requested`. A refusal ends the run before dispatch.
- **A resumed run's facts are rebound,** seeding the once-per-ref table. This is conditional cut 1, to T94n.
- **Secret use on the decider's path:**
  - `checkSecretUse` runs before a credentialed route's injection, through two new `egress` exports;
  - a failed check denies the miss, `deny` with basis `default_deny`, before `credentialPlan`;
  - the binding and its `secret.use` scope are read once, before the decision, and a permit returns only that binding.
- **No test-only grant reaches a production default.**
- **The disclosure gate and the plaintext export:**
  - they replace T94l's interim `plaintext_unavailable` refusal;
  - a held run's export reserves on its own meter;
  - each disclosure's account reservation is settled or released;
  - no scope's port is left open after the export.

  This is conditional cut 2, to T94o.
- **The census's registered entries.**

## How it came to be

- **The cut.** T94l's drafter re-priced T94l at 7ec430fe at about 2,870. So T94l's ruling 2 cut D-T70-8's flow-fact, segment, rebind and decider-path clauses to this new insert, and ruling 3 for T94l moved the disclosure gate and the plaintext cases here too.
- **The design base** was T94l's round-2 and round-3 drafts and its notes § 11. The coordinator kept them in this insert's working files.
- **The first draft** was written at 7ec430fe, and round 1 reviewed it there.
- **Ruling 0** settled the drafter's points: the size, its two conditional cuts with the worker's checkpoint before the rebind, and a third `egress` export if one is `export-added`.
- **Ruling 1** applied round 1:
  - a failed check denies;
  - stage B's mint does not stale the facts;
  - cut 1's interim binds afresh with `unknown` roots;
  - the gap in the model and preset routes' check is recorded for REC.2 and LV-05, its `egress` change routed by the coordinator.
- **Ruling 2** was the pre-review revision at a4cf3c4, after T94k.3 and T94l had landed (PR #136, PR #137). It re-cited every line in the files they changed and named T94l's landed forms.
- **Ruling 3** applied round 2, the final round.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 7ec430fe | REVISE (5 blocking, 6 advisory, 1 operator point) | `4b12e69c` |
| 2 | `review-2.md` | a4cf3c4 | REVISE (4 blocking, 5 advisory), all exact text | `886d868f` |

- **Round 1's operator point.** D-T70-3's LV-05 verification expects every credentialed route's injection to follow a `checkSecretUse`, and the model route's injection never meets the check. Meeting it needs an `egress` change outside this seam. Ruling 1 recorded it for REC.2 and LV-05 and left the change for the coordinator to route. It goes to the operator with the pre-live security items.
- **Round 2's blocking findings:**
  - **Security:** the binding was asked for again after the permit, when a `load` or `push` could have changed it. It is now read once, before the decision, and a mutant that asks again fails.
  - **The withhold mutant's request** presents no placeholder, so the mutant cannot pass by being refused `placeholder_misplaced`.
  - **T94l's moved clause:** no scope's port is left open after a plaintext export, and the export delivers exactly its chunks.
  - **The disclosure reservation** is settled or released, with a case.
- **Round 2's advisory findings:**
  - the gate sits on the channel the adapter's `open` returns;
  - `REGISTERED`'s line range;
  - D-T94l-1 takes a dated note on its reading (2) at close;
  - the third `egress` export, if one is named;
  - the letter map names T94m.1.
- **The coordinator applied round 2's 18 replacements word for word.** Each old string occurred exactly once. Reversing every replacement, at its recorded position, gave back the pre-round-2 files byte for byte.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder to fill.
- **Round 2's validator dry run:** 0 violations and 67 warnings. They are the 66 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through its pre-review revision under ruling 2. Round 2 changed no line of it.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Round 2's reviewer:**
  - **A redirect with `..`.** One command redirected to `/tmp/../dev/null`. The shell refused it, and nothing was written.
  - **An out-of-scope command.** It ran one read-only `git status --short` on the main checkout, outside its allowed commands, and the output was empty.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
