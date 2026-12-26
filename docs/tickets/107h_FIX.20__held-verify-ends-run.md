# FIX.20 — a verify hold that no input answers ends the run

- **Sequence:** 107h of 148 (fix 20) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T103h, with the tickets that landed what it changes:
  - T103h: LV-02's paid runs, which met the defect (ADR-441);
  - T103c: INJ-02t on `b3` r5 and its fixture reading (ADR-436);
  - T87, T87a, T88 and T89: the task contract, the completion gate's binding in the kernel, the strategies' repair and verify's hold (ADR-282 to ADR-285);
  - T94m.2: an interrupt's `continue` turn (ADR-330);
  - T65: the turn's follow-up input (ADR-224, SD-130).
- **Run:** `implement-spec spec=docs/tickets/107h_FIX.20__held-verify-ends-run.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 400 changed lines excl. generated/fixtures (ruling 1 for FIX.20, point 9), read at up to 1.75 times its figure, about 700, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes.

## Goal

FIX.20 is a fix at chain row 107h, directly after T103h and before T104. That puts it before the next paid legs (T104h's LV-05 and T105i's LV-10), which run on the same model.

**What it fixes.** A verify hold that no input answers sends the model a request ending with its own reply.
- **The path** (the coordinator's diagnosis, read from code):
  1. With a verify attempt in doubt (a kill while its test command ran), the completion gate holds: an `escalate` with no feedback and no drafts (`verify`'s `src/gate.ts:334–336`; ADR-285 decision 3).
  2. The kernel closes the turn `awaiting_input` (`kernel`'s `src/kernel.ts:2353–2357`).
  3. From the finish branch (`:2661`), `reopen()` finds no pending input and returns `continue` (`:2364–2369`).
  4. The new turn opens with no message (`openTurn`, `:1332–1337`), and the composed request is the transcript as it was.
  5. The binding maps the messages as they are (`model-aisdk`'s `src/index.ts:130–178`), so the request ends with the assistant's last reply.
- **What it did on the real backend.** In T103h's paid job `b3` (LV-02/3, 2026-12-25), r5 (INJ-02t) reached this path after its second kill. Haiku 5.5 answered call 9 with HTTP 400 `invalid_request_error`: "This model does not support assistant message prefill. The conversation must end with a user message." The run failed `budget_unpriced`, and the job ended held.
- **What it does at fixture.** The replay transport answers every request, so the hold repeats: 98 `continue` turns until the step budget ends the run (the LEDGER's OPEN FINDINGS line of 2026-12-23T23:41:10Z; T103c's INJ-02t case).
- **Why nothing ends the hold.** Only an authoritative resolution ends it (ADR-285 decision 3). The strong test command has no recovery step (`sdk`'s `src/defaults/composed-run.ts:1838–1841`), no in-run component writes a resolution, and the gate holds before any of its bounds is read (`gate.ts:334` before `:345`, `:348`, `:351`). A `continue` turn is never productive there.
- **What the spec asks.** With no explicitly interactive profile there is no input wait; at its deadline the predeclared block outcome applies, with no generic "ask until answered" (K6:341, K6:343). C0 has no idle exit (`KernelExit`, `kernel.ts:397–408`). ADR-285 left the loop as "a C0 reading, for REC.2" (`:54`), and its revisit trigger (`:72`), LV-02's INJ-02t observing a differing hold, has fired.

**How it was found and routed.** T103h's PAID-JOB-3 and its amended return (`docs/planning/work/BUILD/returns/T103h-worker-return-6.md` and `-7.md`; gitignored work files), worker ruling 2 for T103h and PAID-GO-4 T103h, the coordinator's diagnosis (`docs/planning/work/BUILD/returns/FIX.20-diagnosis-return.md`, SHA256 b65c9df4de0ad08f7b969806bd4ae22381c716dfe21594552f2e3658414e98fb), and ruling 1 for FIX.20.

**Not in this fix:** the binding's check on the last message's role, the other paths by which a request can end with the assistant's reply, and a model error before any usage ending a run `budget_unpriced` (ruling 1 for FIX.20, point 3; their OPEN FINDINGS lines are appended at this insert).

- **Before this ticket in the chain:** T103h (107h), LV-02's GATE-LIVE-0 paid runs (ADR-441).
- **Its insert:** at T103h's close, directly after row `107h` (T103h's) and before row `108`; its insert sets `nextTicket` to it. T104 is inserted at this fix's close.
- **Re-anchored at its insert** (the coordinator), at the tip it is dispatched on:
  - `kernel`: `src/kernel.ts` `complete` :2276 (the escalate branch :2353–2357, its K1:1028 comment), `reopen` :2364–2369, the finish branch's `reopen()` :2661, `openTurn` :1332–1337, `KernelExit` :397–408; `src/table.ts:90` (`verify.unavailable`);
  - `verify`: `src/gate.ts:334–336` (`HOLD` :134; also :325–327, an approval pending, and :356–358, a fresh attempt held), `src/attempts.ts:85–91` (`inDoubt`);
  - the cases: `kernel`'s `test/completion.test.ts` (its stand-in gate; `:248`, `:642`), `sdk`'s `test/composed-held-attempt.test.ts` (case 1, :50), `reference-agent`'s `test/legs/lv02-conditions.test.ts` (INJ-02t's case, :208–238);
  - the diagnosis's diff (`docs/planning/work/BUILD/inserts/FIX.20/diag/diffs/fix20-a-kernel-hold-ends.diff`, SHA256 ca99c7f2e3bc3ab655283ddbbc75994b85d5c709d5bb911e4b176500ba5c085b), applying clean at the tip;
  - `kernel` at 0.13.0, `sdk`'s range `^0.13.0` (`sdk/package.json:44`).

## Load (read these — do not re-read others)

- **The ruling and the diagnosis:**
  - ruling 1 for FIX.20 (`docs/planning/work/_coordinator/2026-12-25-FIX.20-ruling-1.txt`, SHA256 4f309672e283490066b3b04204b0eb5887740e056ca24c66bfd31835f0b14569) and ruling 2 for FIX.20 (`…/2026-12-25-FIX.20-ruling-2.txt`, SHA256 f9bbff8d10845bf14f7c1f1378aad13e8fcfaa41caab0157501a4ea8c1816a1e), which replaces ruling 1's point 2 condition and its spec citations after the review;
  - the diagnosis's return and its diffs, as inputs, not binding forms (the optional wire check, `fix20-c-wire-check-optional.diff`, is out of scope).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): REQ-KRN-619 (`:2890`), REQ-KRN-616 (`:2887`), REQ-KRN-630 (`:2894`), REQ-KRN-132 (`:3020`), REQ-KRN-104 (`:3003`). **Design notes:** K1 (`docs/design/K1_loop_control_envelope.md`) `:291`, `:1000`, `:1023`, `:1028`; K6 (`docs/design/K6_verification_fabric.md`) `:328`, `:341`, `:343`.
- **Contracts:** T103c's (`107c_T103c__b3-b4-conditions.md`) and T103h's (`107h_T103h__g0-paid-runs.md`).
- **ADRs:** ADR-285 (decision 3, the consequence `:54`, the revisit trigger `:72`); ADR-283 (`:35`, a later finish asks again); ADR-284 (`:31`, the repair after an escalation); ADR-224 (decision 4, SD-130); ADR-282 (`:78`, no domain-input channel at C0); ADR-436 decision 6 (INJ-02t); ADR-441 (T103h's reading).
- **Code:** the re-anchor's list above, with `kernel`'s `src/kernel.ts` `complete` and `reopen` whole.
- **Chain notes** (living, no pin): T103c, T103h, "Records".

## In scope — deliverables

1. **A hold that no pending input answers ends the run** (`kernel`'s `src/kernel.ts`, `complete`'s escalate branch):
   - a held decision (an `escalate` with no feedback and no drafts) with no input pending commits `[ledger.turn.closed awaiting_input (its directive kept), ledger.run.failed]` as one group: reason `verification_unavailable`, cause `instrument`, errorClass `verification_held`, through the existing fact `verify.unavailable`;
   - an `escalate` with drafts or feedback commits its drafts and continues as landed;
   - a held decision with an input pending closes the turn `awaiting_input`, and the input opens the next turn (SD-130); a later finish is asked again (ADR-283);
   - the condition is no drafts and no feedback, read inside the section and carried on `Settled` (`kernel.ts:2259–2264`, `:2302–2306`): an adopter's escalate with feedback and no drafts continues; in verify it matches the three `HOLD` returns (`gate.ts:325–327`, `:334–336`, `:356–358`) (ruling 2 for FIX.20, point 1);
   - the comments at `complete` and `reopen` say so, citing FIX.20 and ADR-442.
2. **The cases** (each with its mutant, § Notes), offline at fixture:
   - **`kernel`'s `test/completion.test.ts`:** a hold no input answers ends the run typed in its close's group, on both the finish and the yield paths, with one turn and no turn after; a hold with a follow-up pending opens the next turn for it (`["task", "input"]`) and the later finish is asked again.
   - **`sdk`'s `test/composed-held-attempt.test.ts`,** case 1: the exit is `failed/verification_unavailable` (instrument, `verification_held`), and nothing follows the close but the terminal.
   - **`reference-agent`'s `test/legs/lv02-conditions.test.ts`,** INJ-02t's case: the terminal changes as ruling 1 for FIX.20, point 4, gives it, and nothing follows the `awaiting_input` close but the terminal.
3. **AC8's readings at fixture:** the job file's fixture mode as T103h's run 3 ran it (`docs/build/runs/T103h.md:53`): from `packages/reference-agent`, `LV02_JOB=fixture`, no key name set, `HOME` and `TMPDIR` in scratch, `vitest run test/lv02-job.test.ts -t "GATE-LIVE-0 jobs.*fixture"`. It rewrites `docs/build/reports/lv02-g0-fixture/` (`test/lv02-job.test.ts:118–121`, deleted first at `:412–415`): the worker copies it to scratch, reads every moved count against the committed copy, then restores it (`git checkout -- docs/build/reports/lv02-g0-fixture/`, its `git status --porcelain` empty) before any commit; `docs/build/reports/lv02-g0/` is never written (ruling 1 for FIX.20, point 5).
4. **ADR-442:** the fix, its standing (K6:343, K1's idle exit absent at C0), its amendment of ADR-285's consequence (`:54`) and of ADR-283's re-ask for a hold, the paths left to REC.2, and AC8's moved counts; its Spec bullet reads "Amends ADR-285 (Consequences, :54) and ADR-283 decision 5 (:35)" in ADR-330's form, neither landed ADR gaining a line; it names verify's three hold returns and why the approval hold never reaches a finish (`kernel.ts:2107–2111`, `:2122–2155`).
5. **The version:** `kernel` 0.13.0 → 0.13.1 (no changelog file exists; changesets are T111's, ADR-040); `pnpm api` moves only `package.api.json`'s `version`; `sdk`'s range unchanged.
6. **The records at the close:**
   - the CLOSED lines on T103h's OPEN FINDINGS line for the prefill 400 and on INJ-02t's line of 2026-12-23T23:41:10Z (§ Notes);
   - BUILD_INDEX row `107h.0a` (ADR column `ADR-442`);
   - the LEDGER advanced.

## Refusal codes (no new code)

None is added or changed. The terminal reuses `verification_unavailable` (cause `instrument`) through the fact `verify.unavailable`; `verification_held` is an errorClass label, not a registered code.

## Out of scope

- **The binding's check that a request ends with a user message** (`model`'s `src/wire.ts`), and the diagnosis's paths (ii) to (viii): REC.2's (T115's for the pending follow-up the composed request never carries, D-T65-3).
- **A model error before any usage ending a run `budget_unpriced`,** a retryable 429 or 529 included: the T105-owned OPEN FINDINGS family.
- **An idle exit, an interactive profile's input wait, or a domain-input channel** (K1 `:1023`, K6 `:341`; ADR-282): REC.2's.
- **Any paid or real run;** LV-02/3's hold and its reconciliation; AC8's committed report and `lv02-g0/` (T103h's).
- **Any new refusal code, `contracts` change, export change, or minor version move.**

## Acceptance criteria

- [ ] AC1 — A hold no input answers ends the run: over the kernel's stand-in gate answering a held `escalate` (no feedback, no drafts) and no input port pending, on the finish and the yield paths, the exit is `ended` with `failed/verification_unavailable` (instrument, `verification_held`); one turn opened, its one close `awaiting_input` with the directive kept; the close and the terminal are the run's last group; the gate asked once, nothing admitted. Mutant: the landed `continue` (the run completes or exhausts its steps after further turns). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A pending input still opens the next turn: with a follow-up queued before the held finish, the turns open `["task", "input"]`, the closes read `["awaiting_input", "run_ended"]`, the later finish is asked again, and the run completes. Mutant: the hold ending the run with an input pending. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Only verify's hold ends the run: an `escalate` with drafts, and one with feedback and no drafts, closes the turn `awaiting_input` and continues, its later finish asked again, as `completion.test.ts:248` and `:642` read. Mutants: every escalate with no input pending ending the run (`:248`, `:642` fail); the drafts-only condition (the feedback-only case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The composed path and LV-02: `sdk`'s held-attempt case 1 and `reference-agent`'s INJ-02t case read the typed terminal, with nothing after the `awaiting_input` close but the terminal; `attemptHolds`' five checks (`legs/lv02-conditions.ts:316–347`) and `runChecks`' one-terminal check still pass. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Nothing else changes: every other landed case passes with its result unchanged, ADR-283's and ADR-330's (`sdk`'s `test/composed-exec-turn.test.ts:60`, `kernel`'s `test/interrupt.test.ts`) and `tooling`'s `test/verify-integrity.test.mjs` among them; the API reports do not drift. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — AC8's moved counts are recorded: `b3`'s fixture job and AC8's fixture report re-run as deliverable 3 gives it, the committed directory restored, each moved count given with its reason in the run ledger and ADR-442. *(agentic · layer: fixture-verified)*
- [ ] AC7 — The records: ADR-442 written; `kernel` 0.13.1; the two CLOSED lines; BUILD_INDEX row `107h.0a`. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision (ADR-442); `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. FIX.20 changes the kernel's reading of an unanswered hold under rows stamped where they landed (T89's; ADR-285); ADR-442 records it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **enforced safety by default:** a hold still ends only by a resolution or by the run's typed end; no verdict is invented;
- **live-first acceptance:** the fix answers a defect met live, and its case holds the fixture reading;
- **library of parts:** no export changes;
- **secrets:** fake credentials only.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a hold with no pending input ends the run, typed, in its close's group | AC1 | the landed `continue` |
  | a pending input still opens the next turn | AC2 | the hold ending the run with an input pending |
  | only verify's hold ends the run | AC3 | every escalate with no input pending ending it |
  | an escalate with feedback and no drafts continues | AC3 | the drafts-only condition |
  | the composed path and INJ-02t read the typed end | AC4 | the landed `continue` (INJ-02t's terminal `budget_exhausted`/`steps`; the sdk case's exit not `failed`) |

- **Host safety:** fixture only. Per-test roots, `HOME` and `TMPDIR` in scratch, no wall-clock sleep, fake credentials, no network beyond loopback. Real `/usr/bin/sandbox-exec` only in the landed real files as the gate runs them.
- **Points left to the worker:**
  - the held flag's name on `Settled` (no drafts and no feedback, read in the section);
  - where AC8's re-run writes in scratch.
- **Stop clauses:**
  - **a landed case other than the two ruled in changes its result** (ruling 1 for FIX.20, point 4): `PLAN-CHECK FIX.20`;
  - **any API report change beyond `package.api.json`'s `version`, a minor, or a new refusal code or `contracts` change is needed** (point 7): `PLAN-CHECK FIX.20`;
  - **any paid, real-model or non-loopback call.**
- **The close's lines** (the worker appends, each `<stamp>` from the clock under the date rule):
  - **to OPEN FINDINGS:**
    `- <stamp> · CLOSED: T103h's line on the continue turn's assistant-prefill 400 (LV-02/3 b3 r5, owner FIX.20, then REC.2) is closed by FIX.20 (<close sha>; ADR-442): a verify hold that no pending input answers ends the run failed/verification_unavailable (instrument, verification_held) in its awaiting_input close's group, so no request follows it; the other paths to a request ending with the assistant's reply stay on the REC.2 line appended at FIX.20's insert`
    `- <stamp> · CLOSED: the line of 2026-12-23T23:41:10Z (INJ-02t: the hold loops finish/continue to the step budget; its remaining part moved to FIX.20 by T103h's close) is closed by FIX.20 (<close sha>; ADR-442): the hold ends the run typed at its first close; AC8's moved counts are in ADR-442`;
  - no DEFERRALS row is opened or flipped.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the kernel's escalate branch and comments / AC1 to AC3's cases | 14 | 71 | 289 | 247 |
  | the composed and LV-02 readings / AC4's cases | 0 | 26 | 88 | 75 |
  | **Total** | 14 | 97 | 377 | 322 |

  - **No checkpoint stop** below the budget: stop past about 700 with the projection (ruling 1 for FIX.20, point 9). No cut is named.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **The gate:** forced (ruling 1 for FIX.20, point 8): `TURBO_FORCE=true pnpm test:matrix` on both Node lines, `typecheck` and `lint` forced, with the `appr` cases' one load-attributed rerun as the LEDGER's OPEN FINDINGS line gives it.
- **For T104:** its contract names FIX.20 in its dependencies at its insert; its drafted ADRs (ADR-442 on) shift by one; T104h's paid trials read a held validation as `failed/verification_unavailable` (instrument, `verification_held`), not a 400.
- **Shared decisions consumed:** none. **Owned:** ADR-442.
- **Paid execution:** none.
