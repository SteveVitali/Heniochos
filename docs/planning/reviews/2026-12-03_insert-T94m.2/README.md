# Run-time insert T94m.2: fresh-context review record

Recorded 2026-12-03 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095m_T94m.2__turn-and-interrupt.md` is the turn, the refusal count, the turn interrupt and the in-flight stop on the composed run. It is the twenty-first of T94's run-time inserts. Its chain row reads 95m and sits directly after T94m.1's 95m row. T94m.3 follows it.

Its scope:
- **The kernel member** that interrupts the run's current turn, not the run (D-T59-5's `interrupt` clause; REQ-KRN-122). The interrupted turn closes `awaiting_input`, and its `continue` turn is the landed `reopen`, bounded by `steps`, `model_calls`, `total_tokens` and `tool_calls`. It is `kernel` 0.12.0, the coordinator's approved `signature-changed` pre-1.0 major, with `sdk`'s range following.
- **The in-flight stop's precedence** (D-T94h-1's T94m clause; ADR-311 decision 14). A cancel and a host stop take precedence over an aborted call's `budget_unpriced` verdict. The interrupt never does: under an enforced `cost_usd`, an attempt the interrupt cut ends the run `failed/budget_unpriced`.
- **The turn and the count** (REQ-SEC-413; ADR-318 decision 9). The model placement's turn is pushed on a fresh composed run, so its refusals are counted per participant and turn, and the broker's third-refusal event is bound to the member.

The `exec` placement's turn push goes to T94n.1, and a resumed run's push and binding to T94n. A new DEFERRALS row, D-T94m.2-1 (kind H, T94n.1), holds the landed paths that leave a completed response's tool calls unanswered, other than the interrupt's.

## How it came to be

- **The cut from T94m.** Ruling 6 for T94m cut the turn, the interrupt and the in-flight stop to this new insert, before T94m's review, on T94l.1's landing figures. ADR-328 decision 10 states the interim this insert ends.
- **The first draft** was written at 831aefef (code 179c4f0). Ruling 0 settled five points: the fail-closed interrupt, the `awaiting_input` close and its bound, the landed assertions that change, the size, and the versions.
- **Round 1** reviewed it at 831aefef. Ruling 1 applied it:
  - the precedence is the cancel's and the host stop's only;
  - the summariser's refused call counts under `not-enforced`;
  - the landed hole the round found (a `finish` in the drain leaves an unanswered tool call) is drafted as D-T94m.2-1, with two more paths the drafter found.
- **Ruling 2** was the pre-review revision at T94m.1's close (41e535a4):
  - every [T94m] mark was replaced by its landed name and line, and every cite in a file T94m or T94m.1 changed was re-cited;
  - the T94n split's units were named by its second plan.

  The insert's conditional cut was taken there: at the recalibrated price (about 1.7 times the old figures, from T94l.1's and T94m's landings), the draft passed the read budget, so the `exec` placement's turn push and its cases moved to T94n.1. The data volume filled during that revision. The drafter stopped with its contract and ledger lines intact, and was resumed once space was freed.
- **Ruling 3** applied round 2, the final round.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 831aefef | REVISE (4 blocking, 9 advisory) | `952d3075` |
| 2 | `review-2.md` | 41e535a4 | REVISE (1 blocking, 5 advisory), all exact text | `786c6556` |

- **Round 2's blocking finding.** After an interrupt, a permitted call of the batch that never ran must end with the kernel's own `cancelled` outcome (`stop: "cooperative"`), never the plane's answer. The composed plane's `refused` answers `tool_error` `sandbox_refused`, which counts toward both tool-error guards, so three such calls to one tool would end the run under `default@1`. The coordinator read the cited lines at 41e535a4 before applying it: `run-tools.ts:805–820`, `contracts/src/harness/vocabulary.ts:50–52` and `generated/types.ts:7818`.
- **Round 2's advisory findings:**
  - D-T94m.2-1's routing cite, and T94n.1's share, which the split's plan does not price;
  - the fail-closed case delays turn 1's `turn` answer, so the push's await is shown;
  - note 5.2 quotes T94m's deliverable 4 whole;
  - the summariser's drain tells the interrupt's cut from a cancel's (`kernel.ts:1521–1525`);
  - one line cite.
- **The coordinator applied round 2's nine replacements word for word,** and two of its own from the round's operator points:
  - the unrun call's `cooperative` stop is recorded as the coordinator's choice, for the ADR;
  - the Plan extensions line names the next planned insert (T94m.3), as T94m's and T94m.1's did.

  Each old string occurred exactly once. Reversing all eleven, last first, gave back the pre-round-2 files byte for byte.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder to fill.
- **Round 2's validator dry run:** 0 violations and 70 warnings. They are the 69 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 2; its § 12 is the pre-review revision. Round 2 changed no line of it.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Git commands past the allowed forms.** The drafter ran read-only `git log`, and `diff --stat 179c4f0 831aefef` to confirm no code moved (notes § 9). Round 1's reviewer listed the scratchpad's root. None wrote anything.
- **The full disk.** The drafter's scratch script was cut short when the volume filled. The drafter deleted it, rewrote it and re-ran the dry run on a fresh copy.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
