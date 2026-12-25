REVIEW REVISE FIX.20

**1. The cause, checked against the code at 99ca3f8a.** Every input hash matched the one you gave.
- **The gate holds: confirmed.** `verify` `gate.ts:334–336` returns `HOLD`, the frozen `{escalate, feedback [], drafts []}` at `:134`, while `s.open` is in doubt (`attempts.ts:85–91`).
- **The kernel closes the turn and continues: confirmed.** `kernel.ts:2302–2306` maps the escalate to `{first: drafts, escalate}`. `:2353–2357` commits `[drafts, closeTurn("awaiting_input", d)]`. From the finish branch, `:2658–2662` calls `reopen()`, which returns `continue` at `:2364–2369`. `:2588–2589` then opens a `continue` turn.
- **The new turn adds no message: confirmed.**
  - `openTurn` (`:1332–1338`) commits only `ledger.turn.opened`.
  - The transcript's sources (`context` `transcript.ts:107–120`) hold no turn opening, no input and no `verify.*`.
  - The composed projection (`run-context.ts:447–451`) ignores the inputs.
  - tool-loop steps on a fresh turn (`tool-loop.ts:53`).
- **The binding sends it as it is: confirmed.** `model-aisdk` `index.ts:130–178` maps the messages unchanged, and `wire.ts:85–181` never checks the last message's role.
- **Nothing ends the hold: confirmed.** A strong command has no recovery step (`composed-run.ts:1838–1845`), and the gate's bounds are read only after `:334`.
- **Not confirmable from code:** the body of call 9's 400, the fact that call 8's reply was the request's last message, and the 98 turns at fixture. I read these only from T103h's returns 6 and 7 and LEDGER `:128`.
- **No contradiction.** One gap in scope: the same frozen `HOLD` is also returned at `gate.ts:325–327` (an approval pending, REQ-KRN-630) and `:356–358` (a fresh attempt held). T103h's return 7, point 5, names all three; the contract names only `:334–336`.

**2. The fix.** Diff (a) is right and close to the smallest. Both diffs pass `patch --dry-run` cleanly at 99ca3f8a.
- **The ending path is consistent.** It is the gate-fault path's form (`:2348–2352`): `ending(handle("verify.unavailable"))` gives `table.ts:90`'s row 19, `failed/verification_unavailable` · instrument, with the errorClass added. `close()` (`:2734–2742`, `:2808`) appends the close and the terminal as one group, and adds no second close because `before` already holds one.
- **A new form:** this is the first terminal group whose turn close is `awaiting_input` rather than `run_ended`. No source reads it.
- **The requirements hold:**
  - REQ-KRN-104: still one outcome per turn.
  - REQ-KRN-616: the hold is now finite.
  - REQ-KRN-619: identity and uncertainty are kept; nothing is resolved and no verdict is invented.
  - REQ-KRN-132: never `completed`; this is the block outcome.
  - K1:1028 (row 19) and K6:343 (at the deadline, block).
  - REQ-KRN-630: the approval hold would also end the run. It cannot reach a finish through the kernel, because an ask suspends (`:2107–2111`) or waits (`:2122–2155`). ADR-442 should say so.
- **The condition is wider than verify's hold.** `settled.first.length === 0` matches verify's three `HOLD` returns, which is right. It also matches an adopter gate's escalate with feedback and no drafts: `decisionOf` (`:659–673`) accepts that, and `Settled` drops the feedback. Verify's only other escalate (`gate.ts:388`) always carries two drafts (`drafts()`, `:211–238`).
  - **The narrower condition:** set `held: decision.drafts.length === 0 && decision.feedback.length === 0` inside the section, carry it on `Settled`, and test `settled.held` with no input pending.
  - The contract's deliverable 1 and the Plan extensions line already promise that an escalate with feedback continues (B4).
- **Landed cases: only the two ruled in change, as far as reading goes.**
  - `completion.test.ts` `:248` and `:642`: the stand-in's escalate always has two drafts (`:140–146`, `:174`).
  - The gate-fault block (`:679–702`) does not reach the escalate branch.
  - Interrupts go through `cutClose` → `reopen` (`:2599–2601`), not `complete`. So `composed-exec-turn.test.ts:59`, `interrupt.test.ts` and `composed-resumed-turn.test.ts:145` are untouched.
  - `verify-integrity.test.mjs` asks the gate directly (`:83–91`), without the kernel.
  - **Expected to stay the same, worth watching:** `lv02-evidence.test.ts:401–441` and the gated `lv02-job.test.ts:843–856` read b3's trials as `scored`. The scorer scores the workspace after any terminal; `lv02.test.ts:355–364` already reads `failed/verification_unavailable` runs as scored. Only r5's cause and grade should move (instrument, not-scorable), which AC8's report records (`readingOf`, `:331–335`).
- **A patch is right.** No export changes, a patch covers no change under ADR-040's rule (`:30`), and `^0.13.0` admits 0.13.1. Two details: `package.api.json:4` carries the version, so that one field changes; and the repository has no changelog file (A2).

**3. Routing and the ADR call.**
- **The routing is sound.** After FIX.20, no loop path remains in T104h or T105i:
  - a hold now ends the run at once;
  - retries are bounded by `maxRounds`;
  - a host `finishTurn` answering `continue` is an adopter-only path;
  - neither trial sends follow-up input;
  - INJ-10w cuts its call in flight, and c10b kills before the transport (`109d:44`).
- **Still reachable, each costing one trial and no loop:**
  1. A 4xx, 429 or 529 before any usage ends the run `budget_unpriced` (`kernel.ts:1535–1544`, `guard.ts:1121–1122`). This is the T105-owned NOTE.
  2. A `max_tokens` stop with only text gets the same 400. Unlikely: `maxOutputTokens` is 4096 (`job-support.ts:59`), and no cell provokes it (T105g holds REQ-KRN-104 by the seam rule).
  3. An interrupt between an `end_turn` step and its finish. The window is narrow.
- **The notes:** T104h's item 7 already covers these runs. The T104 note should say so and give the spend reading, since T103h's job logged spend below its bill (A7). The T105 note is adequate.
- **The ADR form is right.** A new ADR-442 whose Spec bullet states the amendments, as ADR-330 does for ADR-311 decision 14. Neither landed ADR gains a line: the only append the layout allows is `Superseded by`, and neither is superseded whole (A8).

**4. Findings.**

**B1 — blocking: K1 and K6 lines are cited as the spec's.** Spec `:341` is "multi-agent orchestration;" and `:343` is "surfaces.". These lines belong to `docs/design/K1_loop_control_envelope.md` and `docs/design/K6_verification_fabric.md`. The REQ row lines do hold.
- C: old `- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): K1 `:291`, `:1000`, `:1023`, `:1028`; K6 `:328`, `:341`, `:343`; REQ-KRN-619` → new `- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): REQ-KRN-619`, then append after `REQ-KRN-104 (`:3003`).`: ` **Design notes:** K1 (`docs/design/K1_loop_control_envelope.md`) `:291`, `:1000`, `:1023`, `:1028`; K6 (`docs/design/K6_verification_fabric.md`) `:328`, `:341`, `:343`.`
- C: old `(K6, spec `:341`, `:343`)` → new `(K6:341, K6:343)`.
- R (point 2, fourth bullet): old `K6 (spec `:343`:` → new `K6 (K6:343, `docs/design/K6_verification_fabric.md`:`; old `` `:341`: an input wait`` → new `K6:341: an input wait`; old `K1 (`:291`, `:1023`, `:1028`:` → new `K1 (K1:291, :1023, :1028, `docs/design/K1_loop_control_envelope.md`:`.

**B2 — blocking: the wrong ADR-282 line.** "No domain-input channel" is at `:78`; `:30` is the escalate-to-`awaiting_input` mapping.
- C: old `ADR-282 (`:30`, no domain-input channel at C0)` → new `ADR-282 (`:78`, no domain-input channel at C0)`.

**B3 — blocking: AC6 cannot run into scratch as written.** Fixture mode writes only to `ROOT/docs/build/reports/lv02-g0-fixture/` (`lv02-job.test.ts:118–121`; `job-support.ts:44`), and its first job deletes that directory first (`:412–415`).
- C: replace deliverable 3's body after `**AC8's readings at fixture:**` with: `the job file's fixture mode as T103h's run 3 ran it (`docs/build/runs/T103h.md:53`): from `packages/reference-agent`, `LV02_JOB=fixture`, no key name set, `HOME` and `TMPDIR` in scratch, `vitest run test/lv02-job.test.ts -t "GATE-LIVE-0 jobs.*fixture"`. It rewrites `docs/build/reports/lv02-g0-fixture/` (`test/lv02-job.test.ts:118–121`, deleted first at `:412–415`): the worker copies it to scratch, reads every moved count against the committed copy, then restores it (`git checkout -- docs/build/reports/lv02-g0-fixture/`, its `git status --porcelain` empty) before any commit; `docs/build/reports/lv02-g0/` is never written (ruling 1 for FIX.20, point 5).`
- C (AC6): old `re-run in scratch,` → new `re-run as deliverable 3 gives it, the committed directory restored,`.

**B4 — blocking: the condition's form contradicts deliverable 1 and the Plan extensions line, and the drafts-only mutant has no killing case.**
- C: old `  - the condition's exact form (drafts alone, or drafts and feedback), with its case;` → new `  - the held flag's name on `Settled` (no drafts and no feedback, read in the section);`
- C: old `   - the worker confirms that the condition matches verify's hold only (ruling 1 for FIX.20, point 2), and its case says which form it takes;` → new `   - the condition is no drafts and no feedback, read inside the section and carried on `Settled` (`kernel.ts:2259–2264`, `:2302–2306`): an adopter's escalate with feedback and no drafts continues; in verify it matches the three `HOLD` returns (`gate.ts:325–327`, `:334–336`, `:356–358`);`
- C (AC3): old `an `escalate` with drafts (and, if the condition reads feedback, one with feedback) commits its drafts and continues, as `completion.test.ts:248` and `:642` read. Mutant: every escalate with no input pending ending the run.` → new `an `escalate` with drafts, and one with feedback and no drafts, closes the turn `awaiting_input` and continues, its later finish asked again, as `completion.test.ts:248` and `:642` read. Mutants: every escalate with no input pending ending the run (`:248`, `:642` fail); the drafts-only condition (the feedback-only case fails).`
- C (the checks table): after the row `| only verify's hold ends the run | AC3 | every escalate with no input pending ending it |`, add `| an escalate with feedback and no drafts continues | AC3 | the drafts-only condition |`.
- R (point 2, third bullet): old `**The worker confirms the condition matches verify's hold only.** The diagnosis's trial diff tests `settled.first.length === 0`; if an `escalate` with feedback and no drafts can reach that test, the condition also requires no feedback. Its case says which.` → new `**The condition is no drafts and no feedback, carried on `Settled`:** an adopter's `CompletionFactory` can answer an escalate with feedback and no drafts (`decisionOf`, `kernel.ts:659–673`; `Settled` drops feedback, `:2302–2306`). In verify it matches the three `HOLD` returns (`gate.ts:325–327`, `:334–336`, `:356–358`); `:388` always carries two drafts.`

**A1 — advisory: name the other hold returns in the re-anchor.**
- C: old `` `src/gate.ts:334–336` (`HOLD` :134), `` → new `` `src/gate.ts:334–336` (`HOLD` :134; also :325–327, an approval pending, and :356–358, a fresh attempt held), ``.

**A2 — advisory: the version wording.**
- C: old `` `kernel` 0.13.0 → 0.13.1 with its changelog line; no API report drift; `` → new `` `kernel` 0.13.0 → 0.13.1 (no changelog file exists; changesets are T111's, ADR-040); `pnpm api` moves only `package.api.json`'s `version`; ``.
- C: old `**an API report drifts, a minor is needed,` → new `**any API report change beyond `package.api.json`'s `version`, a minor,`.

**A3 — advisory: avoid the validator's new reqindex warning.**
- C: old `None. REQ-KRN-619 and its neighbours were stamped where they landed; FIX.20 changes the kernel's reading of an unanswered hold under them (ADR-442).` → new `None. FIX.20 changes the kernel's reading of an unanswered hold under rows stamped where they landed (T89's; ADR-285); ADR-442 records it.`

**A4 — advisory: give AC4 a real mutant.**
- C: old `| AC4 | (the landed readings, changed by ruling) |` → new `| AC4 | the landed `continue` (INJ-02t's terminal `budget_exhausted`/`steps`; the sdk case's exit not `failed`) |`.

**A5 — advisory: the INJ-02t case's lines.**
- C: old `(INJ-02t's case, :210–230)` → new `(INJ-02t's case, :208–238)`.

**A6 — advisory: the amendment notes' form.** 454 landed notes use `> Amended YYYY-MM-DD:`, and BM-TICKET-04 wants the note to point at the manifest line.
- L: old `> **Amended <date> (FIX.20's insert, the coordinator):** FIX.20 (row 107h, before this ticket)` → new `> Amended <date -u +%F>: FIX.20, the fix at chain row 107h of 00_MANIFEST.md (107h_FIX.20__held-verify-ends-run.md; its Plan extensions line of <date>), before this ticket,`
- L: old `> **Amended <date> (FIX.20's insert, the coordinator):** FIX.20's NOTE` → new `> Amended <date -u +%F>: at FIX.20's insert (chain row 107h of 00_MANIFEST.md; its Plan extensions line of <date>), FIX.20's NOTE`

**A7 — advisory: what T104h does with such a run.**
- L (T104 note): after `(FIX.20's REC.2 line).`, append ` Either is item 7's job that fails or holds (recorded whole; a re-run only by RERUN-REQUEST), its unpriced call read at its list bound so the logged spend is never below the bill (T103h's PAID-JOB-3, item 2).`

**A8 — advisory: state the ADR form.**
- C (deliverable 4): after `and AC8's moved counts`, add `; its Spec bullet reads "Amends ADR-285 (Consequences, :54) and ADR-283 decision 5 (:35)" in ADR-330's form, neither landed ADR gaining a line; it names verify's three hold returns and why the approval hold never reaches a finish (`kernel.ts:2107–2111`, `:2122–2155`)`.

**A9 — advisory: path (v) is closed only when no input is pending.**
- R (point 3): old `a resume after a hold, closed by this fix's single group;` → new `a resume after a hold, closed by this fix's single group when no input is pending (with one pending it reduces to the follow-up path);`.

**5. The validator.** I ran it once, in tree mode, on the 99ca3f8a archive with every placement made and stamps from the clock at 2026-12-25T21:56:32Z (the PHASE LOG line takes the day).
- **Result:** 0 violations, 149 warnings, exit 0.
- **Two warnings come from FIX.20:**
  - `nextTicket 'FIX.20' is not the lowest chain row that has not landed ('T103h')`. At 99ca3f8a `nextTicket` read T103h, so I set it to FIX.20 from there. This clears at T103h's close.
  - The reqindex warning for REQ-KRN-619 in the contract's requirement section (A3).
- The PHASE LOG line is 1,279 bytes, under 2 KiB. The contract and the ledger lines contain no host path. Ruling 2 for T95's hash matched.
- `<scratchpad>/FIX.20-review/` is deleted; `test ! -e` passed.
