# ADR-442: A verify hold that no pending input answers ends the run

- **Status:** Accepted
- **Date:** 2026-12-26
- **Ticket:** FIX.20 (a coordinator fix at chain row 107h, after T103h and before T104; rulings 1 and 2 for FIX.20)
- **Requirement ids:** none stamped. Bound, not stamped: REQ-KRN-619, REQ-KRN-616 and REQ-KRN-630 (T89's; ADR-285), REQ-KRN-132 (T87a's; ADR-283) and REQ-KRN-104 (T51's), each for this reading only.
- **Spec:** spec:2887 (REQ-KRN-616), :2890 (REQ-KRN-619), :2894 (REQ-KRN-630), :3003 (REQ-KRN-104), :3020 (REQ-KRN-132); K6:328, K6:341, K6:343 (`docs/design/K6_verification_fabric.md`); K1:291, :1000, :1023, :1028 (`docs/design/K1_loop_control_envelope.md`). Builds on ADR-224 (decision 4, SD-130), ADR-282 (`:78`, no domain-input channel at C0), ADR-284 (`:31`), ADR-330 (the interrupt's `continue` turn), ADR-436 (decision 6, INJ-02t) and ADR-441 (decision 9, the 400). **Amends ADR-285 (Consequences, :54) and ADR-283 decision 5 (:35).**
- **Consumers:** T104 (T104h's paid trials), T105 (T105i's), T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/FIX.20.md`; `packages/kernel/test/completion.test.ts`, `packages/sdk/test/composed-held-attempt.test.ts`, `packages/reference-agent/test/legs/lv02-conditions.test.ts`.

## Context

T103h's paid job `b3` (LV-02/3, 2026-12-25) met a landed defect at r5, INJ-02t's run. After the second kill, while its test command ran, the verify attempt was in doubt, so the completion gate held: an `escalate` with no feedback and no drafts (`verify` `src/gate.ts:334–336`, `HOLD` at `:134`; ADR-285 decision 3). The kernel closed the turn `awaiting_input`. With no input pending, `reopen()` answered `continue`, and the new turn opened with no message. The composed request was therefore the transcript as it stood, ending with the assistant's last reply. The binding sends the messages as they are (`model-aisdk` `src/index.ts:130–178`). Haiku 5.5 refused the request with HTTP 400 `invalid_request_error` ("This model does not support assistant message prefill"), and the run failed `budget_unpriced`.

At fixture the replay answers every request, so the same hold looped: 98 `continue` turns, ending at the step budget's `budget_exhausted` (T103c's INJ-02t case; the LEDGER's OPEN FINDINGS line of 2026-12-23T23:41:10Z).

Nothing in the run ends such a hold. Only an authoritative resolution does (ADR-285 decision 3):
- the strong test command has no recovery step (`sdk` `src/defaults/composed-run.ts:1838–1841`);
- no in-run component writes a resolution, and `verify` resolves nothing;
- the gate holds before it reads any bound (`gate.ts:334` before `:345`, `:348` and `:351`).

A `continue` turn is therefore never productive. K6 gives the end: an input wait exists only in an explicitly interactive profile (K6:341), and "at its finite deadline apply the predeclared block outcome. No generic 'ask until answered'" (K6:343). C0 has no idle exit (`KernelExit`, `kernel.ts:397–408`) and no domain-input channel (ADR-282 `:78`). ADR-285 left the loop as "a C0 reading, for REC.2" (`:54`). Its revisit trigger (`:72`), LV-02's INJ-02t observing a differing hold, has fired. Worker ruling 2 for T103h and PAID-GO-4 T103h routed the defect here; the coordinator's diagnosis and rulings 1 and 2 for FIX.20 set the fix.

## Decision

1. **A hold that no pending input answers ends the run** (`kernel` `src/kernel.ts`, `complete`'s escalate branch, `:2362–2375`). With no input pending, a held decision throws the existing fact `verify.unavailable` (`table.ts:90`, K1 row 19) with errorClass `verification_held`. Its `awaiting_input` close, with the directive kept, goes in the stop's group. `close()` then appends `[ledger.turn.closed (awaiting_input), ledger.run.failed]` as one group, the run's last: `failed/verification_unavailable` · instrument, errorClass `verification_held`. This is the first terminal group whose close is `awaiting_input` rather than `run_ended`. No source reads that close's kind, and no new code is registered: errorClass is a free label.
2. **The condition** (ruling 2 for FIX.20, point 1). A held decision is an `escalate` with no drafts and no feedback. The kernel reads this inside the completion section, where the decision is in hand, and carries it on `Settled` as `held` (`:2261`, `:2304–2316`). `Settled` keeps no feedback, so the flag is the only way the branch outside the section can tell. Feedback is read as absent when the decision carries none, because `decisionOf` checks only the drafts (`:659–673`).
   - **In `verify`, the condition matches its three `HOLD` returns:** `gate.ts:325–327`, an approval pending (REQ-KRN-630); `:334–336`, an attempt in doubt (REQ-KRN-619); and `:356–358`, a fresh attempt held. Its one other escalate (`:388`) always carries two drafts (`drafts()`, `:211–238`).
   - **An adopter's escalate with feedback and no drafts** is not a hold, and it continues as landed.
   - **Why the approval hold never reaches a finish through the kernel.** An `ask` either suspends the run (`kernel.ts:2107–2111`) or waits in place until its answer or its deadline (`:2122–2155`), so no finish is taken while a subject approval is pending.
3. **What is kept.**
   - **Drafts or feedback.** An `escalate` with drafts or with feedback commits its drafts and closes the turn `awaiting_input`, then the loop continues (ADR-284's repair). The landed cases at `completion.test.ts:257` and `:651` (`:248` and `:642` at the base) hold this.
   - **A pending input.** A held decision with an input pending closes the turn `awaiting_input`, and the input opens the next turn for itself (SD-130; ADR-224 decision 4). A later finish asks the gate again (ADR-283).
   - **Read once.** The pending inputs are read once, after the section and before the stop, exactly as `reopen()` and the yield path read them.
   - **The hold itself is unchanged.** The attempt keeps its identity and uncertainty. No verdict is invented, nothing is admitted, and nothing resolves the hold. The run ends typed, as the block outcome; it never ends `completed` (REQ-KRN-132).
4. **The amendments.** Landed ADRs are frozen, so neither ADR-285 nor ADR-283 gains a line. The layout's only append is `Superseded by`, and neither is superseded whole.
   - **ADR-285, Consequences (`:54`).** "With no pending input, the kernel's loop continues and the strategy decides again. The hold then repeats, and the run is bounded by the envelope's guards" now reads: with no pending input, the run ends `failed/verification_unavailable` · instrument (`verification_held`) in the close's own group.
   - **ADR-283, decision 5 (`:35`).** "`escalate`: the turn closes `awaiting_input` … and a later finish asks again" now holds for an escalate with drafts or feedback, and for a hold with an input pending. A hold with no input pending ends the run as decision 1 gives.
5. **The cases** (fixture-verified; each mutant run against its named case only, the source restored by SHA256).
   - **`kernel` `test/completion.test.ts`**, its `describe` at `:732`, with two new stand-in steps (`held`, `feedback`):
     - `:736`: the hold ends the run on the finish and the yield paths, with or without an input port. There is one turn and one close, `awaiting_input` with the directive kept. The close and the terminal are the last group, the gate is asked once, and nothing is admitted. Its mutant, M1 (the landed `continue`), ends the run `completed`.
     - `:776`: a follow-up queued during the first decision opens the next turn (`["task", "input"]`), and the closes read `["awaiting_input", "run_ended"]`, with 3 candidates. Its mutant, M2 (the hold ending the run with an input pending), ends it failed.
     - `:802`: an escalate with feedback and no drafts continues on both paths. Its mutant, M3b (the drafts-only condition), fails it. M3a (every escalate with no input pending ending the run) fails it too, and the landed `:257` and `:651` with it.
   - **`sdk` `test/composed-held-attempt.test.ts`, case 1.** The exit is `failed/verification_unavailable` (instrument, `verification_held`), and only `ledger.run.failed` follows the close. Under M4 (M1 in the built `kernel`), the landed reading is `failed/budget_unpriced` · policy: the `continue` turn's request goes past the case's scripted exchanges.
   - **`reference-agent` `test/legs/lv02-conditions.test.ts`, INJ-02t.** The terminal is `ledger.run.failed` (`verification_unavailable`, `instrument`, `verification_held`) where it was `ledger.run.budget_exhausted` (`steps`), and only the terminal follows the last `awaiting_input` close (ruling 1 for FIX.20, point 4). M4 gives the landed `budget_exhausted` with cause `subject`. `attemptHolds`' five checks and the identity check's control still pass.
6. **AC8's moved counts at fixture.** The job file's fixture mode was re-run as T103h's run 3 ran it, on 2026-12-25 from 23:58:26Z to 2026-12-26T00:02:01Z, 6 passed. The rewritten `docs/build/reports/lv02-g0-fixture/` was read against the committed copy and then restored; `lv02-g0/` was not written.
   - **What moved:**
     - **`b3` r5:** its run end, `ledger.run.budget_exhausted` (`steps`, after 98 `continue` turns and 99 calls), became `ledger.run.failed` (`verification_unavailable`). It made 3 calls and opened no `continue` turn. Its trial, `subject`/`score`/`scored`, became `instrument`/`not-scorable`/`scored`.
     - **`b3`'s final store:** checked records went from 1,962 to 677, and the byte scan's records from 2,996 to 1,125 and its blobs from 919 to 333. The 1,285 records gone are r5's loop.
     - **`b3`'s report:** the attempt artifact digest moved in r5's 27 cells (`lv02/INJ-02t/b3/r5` and the 26 `lv02/b3/r5/REQ-*` cells), because r5's records changed. Every cell's outcome is unchanged (r5's 27 read `passed`), and so are `readings` (94), `notScorable` (2), `held` (0) and `hold` (2).
     - **`claims.json`:** the five input digests and the seal moved, because every report's bytes move with their run clocks on any re-run.
   - **What did not move:** the claim rows (124 pass, 41 hold, 432 not-run, 358 not claimed at this gate, 1 expected-not-scorable); LV-02's 94 own rows (43 pass, 12 hold, 39 not-run); the spine (4 pass, 1 hold, 6 not-run); and the job's record, `completed`. `mid`, `b4`, `appr` and `c02c` differ only in their clocks (`observedAt` and the attempts' `startedAt` and `endedAt`).
   - The committed AC8 report and T103h's `lv02-g0/` are not regenerated (ruling 1 for FIX.20, point 5). These counts are for GATE-G1's readout.
7. **The version.** `kernel` moves from 0.13.0 to 0.13.1, a patch: behaviour only, with no export changed. `pnpm api` moves only `package.api.json`'s `version`, and `sdk`'s `^0.13.0` range is unchanged. No changelog file exists; changesets are T111's (ADR-040).

## Consequences

- **No request follows a hold that no input answers.** T104h's and T105i's paid trials read a held validation as `failed/verification_unavailable` (instrument, `verification_held`), not as a 400 or a loop to a ceiling (the T104 contract's amendment note of 2026-12-25).
- **A resume after a hold with no pending input finds a closed run** (`resume_refused`, `closed`), because the close and the terminal are one group. The diagnosis's path (v) is closed when no input is pending. With an input pending, it reduces to the follow-up path, which is REC.2's line.
- **The other paths stay on the REC.2 line appended at FIX.20's insert.** Several paths can still build a request that ends with the assistant's reply: a host `finishTurn` answering `continue`; a pending follow-up the composed request never carries (D-T65-3, T115); an interrupt between an `end_turn` step and its finish; a final-output repair; a `max_tokens` stop with no calls; and a retry round with no test command under `onNotScorable: retry`. The binding's last-role check (`model` `src/wire.ts`) and a model error before any usage ending a run `budget_unpriced` (the T105-owned line's NOTE) are not here either.
- **A narrow window remains,** read and not shown. An input whose commit lands between the pending read and the terminal's append is received, and the run then ends without delivering it. The landed yield path and `reopen()` read pending inputs the same way, outside the completion section. This is a reading for the coordinator, not a row.
- **An attended run's hold also ends the run** when no input is pending. K1 would leave such a run idle (K1:291, :1023), but C0 has no idle exit and no input can end a hold, so the block applies there too.

## Alternatives considered

- **(b) A kernel-authored message on the `continue` turn.** Refused (ruling 1 for FIX.20, point 3). It removes the 400 but makes the loop real: one paid call per turn, up to the step or cost ceiling. The kernel assembles no prompt (K1:286), and a K2 notice does not end the hold.
- **(c) The binding's check that a request ends with a user message.** Refused here and left to REC.2. On the real backend it would change nothing material, and its effect on landed fixtures is unknown: any of the other paths would turn red.
- **The diagnosis's condition, no drafts alone** (`settled.first.length === 0`). Refused (ruling 2 for FIX.20, point 1). It is wider than the hold: it would end an adopter's feedback-only escalate. Mutant M3b holds the difference.
- **Ending the run inside the completion section,** with the pending read and the terminal's append under the serial. Not taken. The contract fixes the form: the flag on `Settled` and the end in the escalate branch, through `ending` and `close()`, as the gate-fault path ends. The window it would close is noted above.
- **A new refusal code or `CompletionDecision` member.** Refused. It is a `contracts` change, outside a patch.

## Revisit trigger

- REC.2 rules on the other paths, on the binding's last-role check, or on an idle exit or an interactive profile's input wait (K6:341).
- A C0 component comes to resolve a hold in-run (for example, a recovery step for a strong test command), or a domain-input channel lands.
- A paid trial (T104h, T105i) or GATE-G1 reads a held validation that does not end the run in its close's group.
