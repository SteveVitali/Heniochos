# ADR-337: The transcript's unanswered calls, the `exec` turn push and the resumed turn

- **Status:** Accepted
- **Date:** 2026-12-04
- **Ticket:** T94n.1a
- **Requirement ids:** REQ-DX-110, as a part: the composed transcript's withdrawal of a response whose calls cannot be answered, through `context`'s fold; the `exec` placement's turn push; and a resumed run's turn push and `interrupt` binding, as `sdk` assembly code adding no mechanism (T94o closes the id). Bound, not stamped: REQ-KRN-513 and REQ-KRN-550 (T52's), REQ-KRN-519 (T75's), REQ-KRN-539 (T76's), REQ-KRN-415 (T68's), REQ-SEC-413 (T59's) and REQ-KRN-122 (T65's).
- **Spec:** spec:4472, :2632, :2658, :2638, :2652, :2819, :2159 and :3014. Amends ADR-310's fold (a withdrawn response) and ADR-252's C8 (its pass for one). Ends ADR-331 decision 12's interim (the resumed run) and decision 3's `exec` interim. Answers ADR-336's revisit trigger "T94n.1a lands the turn pushes on the resumed handle". Builds on ADR-330, ADR-331 (decisions 1, 3, 7, 12 and 14), ADR-335 (decisions 7 and 8) and ADR-336 (decisions 1, 5, 8 and 11).

## Context

T94m.2's review round 1 found that a completed response whose step the kernel closes `error` leaves its tool calls unanswered in the composed transcript (D-T94m.2-1). `model.call.completed` commits before the step's stop or deadline is handled, the fold enters a completed transcript call's response as a `model` item, and tools are proposed only after a `finish` close. So on five landed paths the next request carries proposed calls with no result, which a provider may refuse (D-T94g.1-1):

1. a step deadline in the drain, which closes the step `error`;
2. a first-chunk or call deadline, whose retry (`timeout`) sends the call again;
3. a host stop, which closes the step `error` in the stop's group, met on the resume;
4. a resume whose open step's call completed, closed `error` at `reenter`;
5. an overflow `finish`, retried through `overflowed` (`context_overflow`).

Ruling 1 for T94n.1 (points 1 and 4) cut D-T94m.2-1 here with the fifth path, and the `exec` placement's turn push (ADR-331 decision 3). Ruling 4 for T94n (point 3) moved here a resumed run's turn push and `interrupt` binding (ADR-331 decision 12). The coordinator's rulings for T94n.1a shaped the contract:

- ruling 1 (`docs/planning/work/_coordinator/2026-12-03-T94n.1a-ruling-1.txt`, SHA256 `b1b33e37a2e879538d8e8c01434f83184a16ef415599837b4e645e78c1ca3fcc`) ruled form A with the retry rule and the version move, and asked for `identify`'s reading on a resumed run;
- ruling 2 (`2026-12-03-T94n.1a-ruling-2.txt`, SHA256 `6913bafcdfa43a61d959f4bc233f1e079ad9f6d8b61faa5c9ded983bdd135d07`), point 2, put C8's pass for a withdrawn response in `context`;
- ruling 3 (`2026-12-04-T94n.1a-ruling-3.txt`, SHA256 `fa68870ea44d0185dc0bc4fb67d4f6d46264f56a42f43b92ca3fefea202d25b3`) re-cited the contract at T94n.1's close and numbered this ADR;
- ruling 4 (`2026-12-04-T94n.1a-ruling-4.txt`, SHA256 `723a85d2e41780ab0e1e11d0875e7715cf5125e3a703ced8c7a47d220744dc56`) set the case files' guards and the order of path 3's stop and the binding's event.

## Decision

1. **Form A** (ruling 1, point 1), in `context/src/transcript.ts` only.
   - `TranscriptView` gains one optional member, `openCall`: the open step's transcript call.
   - `SOURCES` gains `kernel.retry.scheduled` and `ledger.step.closed`.
   - A `model.call.requested` whose purpose is in `TRANSCRIPT_PURPOSES` sets `openCall`. A retry (`purpose: "retry"`) keeps it, and no other purpose sets or clears it. So a judge's or a summariser's call never counts.
   - Any `ledger.step.closed` clears it. On `stop: "error"` it first withdraws that call's `model` item, if the view holds one (paths 1, 3 and 4).
   - A `kernel.retry.scheduled`, under any `errorClass`, withdraws the `model` item of its `call` (paths 2 and 5).
   - Withdrawal is removal, as the materialisation's settle removes its place (ADR-319). Nothing else in the view changes, and a close with no `openCall` (a close before the step's request) changes nothing.
   - `TRANSCRIPT`'s `schemaVersion` moves from 2 to 3: a lineage holding either path folds otherwise.
   - **Why the retried response is not kept.** ADR-310 gives no reason to keep it. Its decision 10 stores a retried attempt's response as the stored turn, which concerns that response's form. Its decision 13's reading for REC.2 describes the landed rendering that D-T94m.2-1 was opened to close. A retried call never closed `finish`, so its response was never answered.
   - **The cases.** `kernel/test/unanswered.test.ts` drives each path over `compactionRig`, a held model and `manualTimer`, with `standInResumer` on paths 3 and 4. Each folds the lineage with `foldLineage` as of the next request, and finds no `model` item for the call and no outcome for its proposed calls. Each is red on the landed fold. The mutants are: the `error`-close withdrawal removed (fails paths 1, 3 and 4); the retry withdrawal removed (fails paths 2 and 5); and the retry withdrawal limited to `timeout` (fails path 5).
   - **The negatives.** `context/test/withdrawn-response.test.ts` covers four cases, each keeping its response: (a) a pre-request `error` close; (b) a judge step's `error` close; (c) a text-only response; (d) a summariser's call before the main call. Three mutants fail them:
     - the superseded latest-transcript-call rule fails (a), (b) and (c);
     - the positional rule fails (c);
     - a member taken from the first request of any purpose fails (b) and (d).
   - **Path 3's stop.** The stop is made while the held model holds the stream, before the `finish` is pulled, so `fired` is `cancelled` and the step closes `error`. Path 4's first drive ends after the completion, with no close recorded (ruling 4, point 2).
2. **The versions.**
   - `context` moves from 0.7.1 to 0.8.0, a pre-1.0 major. The gate reads `signature-changed` on `TranscriptView` (`openCall?: number`), required major, recorded major.
   - `kernel`'s and `sdk`'s `@heniochos/context` peer ranges move to `^0.8.0`; their `workspace:*` development entries stay, so `pnpm-lock.yaml` does not change.
   - The gate sizes no `kernel` move for its range, so `kernel` stays 0.12.0. Its API report does not move.
   - `sdk` stays 0.14.0, and its API report does not move. No other package moves.
3. **C8's pass for a withdrawn response** (ruling 2, point 2), in `context/src/oracle.ts`'s C8 only. An item of the fold before the compaction record is passed when it meets all three of these:
   - it is a `model` item that the fold before the request no longer holds;
   - the lineage between the record and the request holds a `kernel.retry.scheduled` for its call, or a `ledger.step.closed` with `stop: "error"` at which its call was `openCall` (read from the fold before that close);
   - every other item is checked as before.

   Without a withdrawal the fold removes no `model` item, so C8's verdict on a lineage with no withdrawal does not change. `checkStatePreservation`'s signature and `STATE_CHECKS` are unchanged and `CHECKS` is not exported, so the pass moves no printed member. `checkStatePreservation` has no caller outside `context`'s own tests, and no landed `context` lineage holds either kind.
   - **The cases:** a path-5 lineage passes C8, red on the landed C8 over the new fold. With an earlier answered item also dropped from the retry's request, C8 still fails it. The mutant, a C8 that skips every item once a retry follows the record, fails the second case.
   - **(REC.2):** K2's C8 does not state this pass (REQ-KRN-539).
4. **The `exec` push** (`run-broker.ts`).
   - `turn(n)` also keeps `n` as the run's current turn.
   - `dispatch`, after `load` and `holding` and before `mint`, adds `${id}\u0000${turn}` to `pushed` and awaits `broker.turn(id, String(turn))` when a turn is current. A refused push is ignored, as the model placement's is.
   - **Awaited before `mint`,** so no `exec` credential is minted before its turn is pushed. `answered` is untouched, so `named` still waits on the model placement's push only.
   - `settled` revokes the placement, so the count still spans one dispatch, now under the turn pushed at it. With no current turn, nothing is pushed.
   - **The cases** (`sdk/test/composed-exec-turn.test.ts`) use the refusing command `REFUSED`, written once in `composed-support.ts`. It is passed through the backend's `programs` and granted through `HostOptions.programs`. Its program tunnels three times to `127.0.0.1:9` under the dispatch's route token, which the broker refuses `host_not_allowed`, then flushes the broker's batch.
     - **The interrupt.** The third refusal interrupts turn 1 (`kernel.interrupt.applied`, `target: "tool"`). Turn 1 closes `awaiting_input`, and the run goes on to complete. The no-push mutant fails.
     - **The next turn.** The first dispatch sends a follow-up. Turn 2 (`input`) dispatches the command again, and its third refusal interrupts turn 2, so turn 3 opens `continue`. The stale-turn mutant (`current ??= turn`) fails: its event names turn 1, which the kernel no longer holds.
     - **The held push.** With `composition.egress`'s `turn` held for the `exec` placement at the validator's completion-gate dispatch, no `exec` `mint` comes before its answer. The not-awaited mutant fails.
5. **The kept turn's push and the binding** (`composed-run.ts`, `composed-resume.ts`).
   - **The kept turn** is the run's last `ledger.turn.opened` with no later `ledger.turn.closed` (`keptTurn`, as the kernel's state fold reads the open turn).
     - It is pushed once with `RunBroker.turn`, directly after T94n's admission (`await admit(w)`) inside `recover`, in `admittedAt`'s guard. That is after the crash-loop guard and before the fold and any recovery action.
     - It follows the model placement's load. It precedes recovery's re-executions, which count under it, and the first model request, which `named` holds until the push answers.
     - A refused admission throws before it, so nothing is pushed then.
   - **The observed writer.** `RunCalls` gains its observe wrap as a member (`observe`, internal). The resumer port's `finish` applies it to the resumed writer innermost, inside T94n.1's `closingBefore` for the servers, or alone for a run with none. So each turn a resumed run opens is pushed and each request record kept, as on a fresh run.
   - **The binding.** `broker.value.interrupts((turn) => handle.interrupt(turn))` is one statement on the kernel's own handle, after `kernel.resume` or `kernel.unpark` and before T94n.1's `closingWith` wraps it. It touches neither T94n.1's reopen nor its close.
   - **The cases** (`sdk/test/composed-resumed-turn.test.ts`) are the following.
     - **The push.** The kept turn 1 is pushed once, after the admission's model `mint` and before the first request. The resumed dispatch pushes it on the `exec` placement before its mint, and its refusals count 1, 2, 3 under it. The no-push mutant fails.
     - **The binding.** The third refusal interrupts turn 1 through the resumed handle; turn 1 closes `awaiting_input` and turn 2 ends the run. An `interrupt` event naming turn 1 on the `exec` placement, not yet pushed for it, interrupts nothing. It is delivered through the egress client deps at the first resumed model request, after `reenter`'s `held(open)` (ruling 4, point 2). The unbound mutant fails, and so does the skip-the-`pushed`-check mutant: its event cuts the model call and the run ends `failed`.
     - **The host stop.** A run stopped `evicted` as its first model request is sent has turn 1 closed `suspended`. Its resume's turn 2 is pushed before its first request. The unobserved-writer mutant fails.
6. **The crashed holder's kill point** (a deviation from the contract's form, with no `src` or support change).
   - The contract killed the push and binding cases at the first group holding `model.call.completed`. A holder killed there has dispatched nothing, so no probe report exists. A resumed run's first command-path call with no probe report is refused `sandbox.probe_none` (K1:375; ADR-336 decision 3's probe case), so the resumed dispatch these cases need could not run.
   - The cases instead propose one granted command (`CHECK`) in turn 1 and kill the holder, in the lapse form, at the second such group: inside turn 1's second model call, after step 1 closed `tool_use` and its dispatch settled.
   - So the kill is still inside an open turn with no stop recorded, after the proposed calls' dispatch reset them, and outside the kernel finding's window (decision 8). `recovery-support.ts` is used unchanged; the picker (`second()`) is local to the case file.
7. **The landed assertions and `identify`.**
   - **`composed-mcp.test.ts:165`:** before, `pushed` read [`model-<run>:1`]; after, [`model-<run>:1`, `exec-t94c:1`]. The validator's `CHECK` dispatches in turn 1. No server placement is pushed, which is the case's point.
   - **`composed-interrupt.test.ts:185`** (`pushes` reads `["1","2"]`) is unchanged: its runs dispatch no `exec` command.
   - **`composed-context.test.ts`'s overflow case** gains one assertion: the retried (fourth) request no longer carries "Too long.". At the reading point it carried it (its red-first run). No landed assertion of the case changes.
   - **`identify` on a resumed run** (ruling 1, point 3) names a call's observation as its own request record when the observed writer kept it, and the handed writer's head otherwise.
     - After: the resumed cases' calls name their own request records (seq 77 and 100 in the push case, 60 in the host-stop case).
     - Before (the unobserved writer): the same seqs, because nothing is appended between those request records and `identify`'s read of the head.
     - So before and after agree in these runs and differ only where a record follows the request first **(REC.2)**. No landed assertion reads a resumed call's observation.
8. **The kernel finding's window** (ruling 1 for T94n.2, point 3; T94n.2a's). No case stops or kills its run between a `finish` step's close and its proposed calls' dispatch.
   - Paths 1, 2 and 5, `sdk`'s overflow case and deliverable 2's cases stop and kill no run. The `context` cases fold lineages and drive none.
   - Path 3 is stopped before the `finish` is pulled. Path 4's first drive ends after the completion with no close.
   - The push and binding cases are killed inside a model call after their dispatch settled (decision 6). The host-stop case is stopped as its first model request is sent.
   - No resume is stopped or killed.
9. **The census** (ADR-323, ADR-327, ADR-331 decision 14). No cell gains a component, seam, stand-in member, entry or cost, and `test/census.ts` and `test/census-world.ts` are unchanged.
   - **The `exec` push** meets the world's broker stand-in's `turn`, which answers `ok` and records nothing, so a cell that dispatches the test command gains a push and no record.
   - **No cell's fold changes.** No cell scripts a deadline, a host stop, an overflow or a resume, and `openCall` is set and cleared within each step.
   - **The resumed push and binding** act only on a resume, which the census does not drive.
10. **The readings for REC.2** (joining D-T94m.2-2).
    - A resumed run's count starts afresh on the restarted broker: under the kept turn after a crash, and under the turn the resume opens after a recorded host stop.
    - Recovery's dispatches count under the kept turn, while its interrupt is inert until `reenter` holds the turn. A resumed run with no kept open turn pushes nothing for recovery's dispatches.
    - A withdrawn response is removed from the view, not kept as a typed answer.
    - `identify`'s observation on a resumed run (decision 7).
    - C8's pass for a withdrawn response (decision 3).

## Consequences

- No next request carries a proposed call without its result on any of the five paths. A lineage holding them refolds the same on a resume, from the lineage alone (REQ-KRN-550).
- An `exec` dispatch's refusals count under the turn pushed at it, and its third same-reason refusal cuts that turn, as the model placement's does.
- A resumed run pushes its kept turn and each turn it opens, and its handle answers the broker's interrupt, so ADR-331 decision 12's interim ends.
- `context`'s consumers see one new optional member and a new schema version. A stored view of version 2 folds again from the lineage.
- Each `exec` dispatch awaits one more broker round trip before its mint.

## Alternatives considered

- **Form B, `assemble.ts` not rendering a response whose calls are not all answered** (the drafter's patch form). Rejected by ruling 1: sound, but it doubles the mechanism and nearly fills the budget.
- **Form C, a positional rule in the fold.** Rejected by ruling 1: unsound for a text-only earlier response (the positional mutant fails negative (c)).
- **Withdrawing the latest transcript call's response on any `error` close** (T94n.1's first draft). Rejected: it withdraws answered responses (negatives (a) and (b)).
- **Pushing the `exec` turn without awaiting it.** Rejected: a credential could be minted before its turn is pushed (the not-awaited mutant).
- **Keeping the contract's first-call kill point** for the crashed holder. Rejected: its resumed dispatch is refused `sandbox.probe_none` before any refusal can count (decision 6).

## Revisit trigger

- T94n.2a closes the kernel finding's window (a resume's proposed calls).
- T94n.5 gives an `mcp-stdio` placement egress, so its dispatch needs the same push.
- REC.2 rules the readings marked here (D-T94m.2-2).
- K2 states C8 for a withdrawn response, or a provider answers an unanswered call otherwise than by refusal.
