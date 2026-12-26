DIAGNOSIS-DONE FIX.20

**Two findings outside this START. Both reach T104h and T105i paid trials, and both are only inferred from code (no failing record shows them):**
- **A model error before any usage ends the run `budget_unpriced`.** This covers an HTTP 4xx/5xx before the stream, including a retryable 429/529, and a backend check refusal. The run ends `failed/budget_unpriced`·policy instead of K1 row 7 (`model_error`) or row 6 (retry). The read evidence is call 9's 400, which ended that way (`docs/build/runs/T103h.md:142`). The guard's `afterResponse` runs before the retry decision (`kernel.ts:1537–1543` → `budget/src/guard.ts:1121–1122`), so a transient 429 would end the trial (inferred from `model/src/client.ts:478–483`). The OPEN FINDINGS line of 2026-12-24 (owner T105) covers only the cancel case; this extends that family.
- **A step stopped at `max_tokens` with no tool calls makes the next request end with the assistant's reply.** The table maps it to `truncate` (`table.ts:63`) and tool-loop steps again (`tool-loop.ts:53`). The truncated reply stays in the transcript, since only an `error` close withdraws it (`transcript.ts:211–218`). Haiku 5.5 would answer that request with the same 400.

**1. Path. All read and confirmed, with two small corrections.**
- The gate holds: `gate.ts:334–336`, with `HOLD` at `:134`. `inDoubt` is at `verify/src/attempts.ts:85–91`.
- The kernel closes the turn `awaiting_input`: `kernel.ts:2353–2357`.
- The finish branch then reopens: `kernel.ts:2661`. With no input pending, `reopen` returns `continue` (`kernel.ts:2364–2369`).
- The new turn opens with no message: `kernel.ts:1332–1337`, and tool-loop's `fresh` flag forces a model step.
- Correction 1: the transcript's sources (`context/src/transcript.ts:107–120`) have no `ledger.turn.opened`. They also have no `ledger.input.*` and no `verify.*`.
- Correction 2: the composed projection ignores `view.inputs` and `view.history` (`sdk/src/defaults/run-context.ts:447–451`).
- The binding maps the messages as they are: `model-aisdk/src/index.ts:130–178`. `checkAnthropicRequest` (`model/src/wire.ts:85–181`) never checks the last message's role.

Every path that can build a request ending with the assistant's message:
- **(i) A hold, then a `continue` turn.** Read; this is the observed path.
- **(ii) A host `finishTurn` seam answering `continue`** with no input pending (`kernel.ts:2688`). Inferred; adopters only, since no sdk binding sets it.
- **(iii) A pending follow-up after an escalation or a close.** The composed request never carries the input. Inferred; owned by D-T65-3 (T115).
- **(iv) An interrupt that lands between an `end_turn` step and its finish** (`kernel.ts:2654` → `:2599`). Inferred; a narrow window.
- **(v) A resume** whose record ends with a closed turn after a hold (`kernel.ts:2584–2589`). Inferred. The fix removes this window, because the close and the terminal become one group.
- **(vi) A final-output repair step.** The rejection is kept in memory only (`kernel.ts:2420`, `:2432`). Inferred; only when a definition declares a final output.
- **(vii) A `max_tokens` stop with no calls**, as above. Inferred.
- **(viii) A `retry` or escalate-with-drafts round that ran no test command**, i.e. `evidence_missing` from the record (`gate.ts:340–343`). Inferred; only under an `onNotScorable: retry` policy, and the eval path's is `block` (`sdk/src/defaults/task.ts:27`).
- **Safe, inferred:** an ordinary retry round ends with the test command's settled output, which renders as user text (`assemble.ts:823–825`). Step retries withdraw the response (`transcript.ts:220`). Compaction replacements and the summariser's nudge end on the user's side (`assemble.ts:583`).

**2. What the spec requires. All read.**
- **K1:**
  - Row 19 (`:1028`): escalate → `awaiting_input`. Row 14 (`:1023`): idle, or `completed/answered` when the run is not kept open.
  - `:291`: a turn that ends without a terminal outcome leaves the run idle (if kept open) or ends it `completed`.
  - §6.2 (`:1000`): there is no `awaiting_input` run state. `:1150`: an idle run needs no driver.
  - At C0 the kernel has no idle exit (`KernelExit`, `kernel.ts:397–408`) and implements no `turnPolicy`.
- **K6:**
  - `:343`: an escalate emits a durable domain-input request; "At its finite deadline apply the predeclared block outcome. No generic 'ask until answered.'"
  - `:341`: a domain-input wait (≤30 s) exists only in an explicitly interactive profile, and deadlines include waits.
  - `:328`: a crash after dispatch with a lost receipt is "Unproven"; never rerun an irreversible check.
- **Requirement rows:** REQ-KRN-619 (spec `:2890`), -616 (`:2887`), -132 (`:3020`), -630 (`:2894`), -104 (`:3003`), -121 (`:3013`).
- **REQ-RUN-342:** run close resolves every unknown `unresolved` by `run_close` (`contracts/src/run/effects.ts:243–247`). The kernel's terminal path does not call it; only the parked cancel does (`composed-run.ts:2056`).
- **ADRs:**
  - ADR-285 decision 3 (`:28–30`) defines the hold. Its consequence (`:54`) says the loop is bounded by the guards, "a C0 reading, for REC.2". Its revisit trigger (`:72`), LV-02's INJ-02t observing a differing hold, has now fired.
  - ADR-283 (`:35`): a later finish asks again.
  - ADR-282 (`:30`, `:78`): there is no domain-input channel at C0.
  - ADR-224 / SD-130 decision 4: a pending input opens the next turn.
  - ADR-284 (`:31`): after an escalation, the next turn's first step is a repair.
  - D-T89-6: `verify.escalation.*` stays unstated.
- **Transcript:** K2 `:385` allows only recorded facts, plan structure or declared notices. `:405` lists what history holds, including "verdicts the strategy feeds back". `:414` (T6): notices are a trailing user-role part and never enter history. The kernel assembles no prompt (K1 `:288`). A harness-authored user message must therefore be either a `context.message.appended` (owner `context`; roles system, developer or user; `contracts/src/sources/context.ts:75–99`) or a K2 notice.
- **Request shape:** `ModelCapabilities` has no prefill field (`contracts/src/sources/model.ts:363–410`), and K4 §3.14 has no row for it. The guard refuses `continue_from_partial` at C0 (`kernel.ts:1511–1513`), so no C0 feature needs a request that ends with the assistant.

**3. The loop.**
- **Nothing in the run resolves the hold.** Read.
  - The strong test command has no recovery step (`composed-run.ts:1838–1841`). Recovery only settles it `unknown`, which is a settle, not a resolution (ADR-362 decision 5).
  - `verify` resolves nothing (ADR-285 decision 4). No in-run component writes `effects.effect.resolved`.
  - `gate.ts:334` runs before every bound (rounds `:345`, attempts `:348`, deadline `:351`), so even the 180 s deadline never ends it.
  - verify-retry never gives up, since a hold leaves no validations (`verify-retry.ts:97–98`).
- **A `continue` turn is never productive.** Every later finish holds again, so the run ends only on a guard (98 turns to the step budget at fixture), a cancel, or a provider error (the 400 on the real backend).
- **What the spec asks of an unattended run:** with no interactive profile there is no input wait, so the block applies: `failed/verification_unavailable`·instrument. That is also what the gate itself reaches once the attempt resolves `unresolved` (ADR-285 decision 3: `evidence_missing`, then `block`).
- **Attended runs:** K1 would leave the run idle, but C0 has no idle exit and input cannot end a hold. So the same end applies, with SD-130 kept.

**4. Recommended fix: (a), plus the LV-02 case's check that no request follows the hold.**
- **(a) A hold that no pending input answers ends the run.** A hold is an escalate with no drafts. The kernel ends the run in the close's own group: `[turn.closed awaiting_input (directive kept), ledger.run.failed]`, with reason `verification_unavailable`, cause instrument and errorClass `verification_held`.
  - It reuses fact `verify.unavailable` (`table.ts:90`), and errorClass is a free label. No new registered code.
  - Every escalate with drafts still continues, and a pending input still opens the next turn.
- **(b) Not recommended.** It removes the 400 but makes the loop real: one paid call per turn up to the step or cost ceiling (about 41K input tokens each). The kernel cannot author the message; a K2 notice is allowed but does not end the hold.
- **(c) Optional, not part of the minimum.** The check adds code `assistant_prefill_unrecorded` and needs no registry. On the real backend it changes nothing material: the refusal is an `invalid_request` error with no usage, so the run still ends `budget_unpriced` under LV's tariff, and the 400 itself carried no usage. Its value is catching this offline: AC8's fixture would have failed at call 9. Its effect on landed fixtures is unknown, because any path from (iii)–(viii) would turn red, so it needs a forced matrix run.
- **Cases that fail without the fix:**
  - New in `packages/kernel/test/completion.test.ts`, "a hold no input answers ends the run…", over FINISH and YIELD. Without the fix the kernel completes after a `continue` turn. A second new case, a held finish with a follow-up pending, guards SD-130 (`["task", "input"]`).
  - `packages/sdk/test/composed-held-attempt.test.ts`, case 1, gains the exit assertion and "only the terminal after the close".
  - `packages/reference-agent/test/legs/lv02-conditions.test.ts`, the INJ-02t case: its terminal changes from `budget_exhausted/steps` to `failed/verification_unavailable/instrument/verification_held`. This changes a landed case, so it needs your ruling. It also gains "nothing after the `awaiting_input` close but the terminal".
- **Must not weaken:**
  - `completion.test.ts:248` and `:642` (ADR-283), and that file's gate-fault `it.each` block.
  - ADR-362 decision 5's existing assertions.
  - `composed-exec-turn.test.ts:60` (an interrupt's `continue` turn 3; ADR-330) and `kernel/test/interrupt.test.ts`.
  - `tooling/test/verify-integrity.test.mjs`.
  - `attemptHolds`' five checks (`lv02-conditions.ts:316–347`), and `runChecks`' one-terminal check.
  - REQ-KRN-104, -132, -619 and -630.
- **Re-read AC8 after the fix.** At fixture, r5 becomes not-scorable (instrument) instead of `budget_exhausted` (subject). The fix worker should re-run `b3`'s fixture and AC8's after-gate case and report any count that moves.
- **Packages and versions:**
  - Kernel source and tests; sdk and reference-agent tests only.
  - No export changes, so the API reports should not drift.
  - Kernel 0.13.0 → 0.13.1. A patch keeps the sdk's `^0.13.0` range (`sdk/package.json:44`); a minor would mean moving that range.
- **Records:**
  - A new ADR, numbered after T103h's ADR-441, amending ADR-285 `:54` and ADR-283's re-ask for a hold.
  - INJ-02t's OPEN FINDINGS row (`LEDGER.md:128`) closes with FIX.20.
  - Paths (ii)–(viii) and the two findings above go to a new row (REC.2; T115 for the input path).

**5. Size.**
- (a): kernel source +14/−2 (5 logic lines), kernel test +71/−1, sdk test +11/−0, reference-agent test +15/−6. About 120 raw lines, plus the ADR (about 40) and the template records.
- (c), if wanted: +9 source, +9 test.

**6. Reach.**
- **Landed paid runs:** on Haiku 5.5 any instance would have shown as a 400, so none can have hidden.
  - LV-01/3–/6: all calls 200 (`docs/build/runs/T101e.md:66–70`).
  - LV-03/1–/2: all 200, all `completed`/`submitted` (`docs/build/runs/T102g.md:109`, `:122`).
  - T103h jobs 1, 2, 4 and 5: all 200 (`docs/build/runs/T103h.md:181`, `:201`). Job 3's r5 is the only instance.
- **Landed real cases** use replay transports, which hide it: AC8's `b3` r5 is one (98 `continue` turns). I cannot list others offline.
- **T106 and T107 (LV-11, LV-08)** are model-free (`110d:8`, `:135`; `111f:14–15`), so they cannot reach it.
- **T104h (LV-05, 4 jobs × K=5)** places no hold: its kills are model-free HOST runs (`108e:42`).
- **T105i (LV-10, 33 runs)** places no hold either, inferred from its drafted parts:
  - CELL-10b fires at the model step's start, after round 1's failing verdict (`109d:44`). Its repair request ends with the test command's output.
  - INJ-10w's interrupt cuts an in-flight call (`109c:51`), whose response is withdrawn.
- Both T104h and T105i can still reach it through an unplaced held validation, such as a test command that times out unacknowledged under host load. They can also hit the `max_tokens` and 429 paths above.

**Diffs.** Unapplied and not run. They are based on worktree HEAD 99ca3f8a, whose `packages/*/src` equals FIX.19's 194629c8. Both pass a `patch --dry-run` on scratch copies, and Prettier still needs to run over them.
- `<scratchpad>/fix20-diag/diffs/fix20-a-kernel-hold-ends.diff`, SHA256 `ca99c7f2e3bc3ab655283ddbbc75994b85d5c709d5bb911e4b176500ba5c085b`
- `<scratchpad>/fix20-diag/diffs/fix20-c-wire-check-optional.diff`, SHA256 `38a2a53c1d080e7d66cfd18238f74a20f348ff450785d722e17dac63b0db64e1`

The base and edited copies sit beside them in `fix20-diag/a/` and `fix20-diag/b/`. I wrote nothing anywhere else, and I will delete the directory only when you say so.
