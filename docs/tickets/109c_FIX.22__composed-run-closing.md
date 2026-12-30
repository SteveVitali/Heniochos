# FIX.22 — a composed run closes what it leaves open, and settles a stop nobody answered as one

- **Sequence:** 109c of 148 (fix 22) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.21, with the tickets that landed what it changes:
  - T40: the gate's closing group and the unacknowledged stop (ADR-160);
  - T65 and T69: the kernel's two graces and the stop kind (ADR-225, ADR-238);
  - T94d and T94k.2: the composed run's plane and its settles (ADR-302, ADR-322);
  - T94k.1 and T94m: the writer that acts before a run's last group (`closingBefore`; ADR-321, ADR-328);
  - T94n.3: the reading that a closed run held no resolution (ADR-345; D-T94n.3-1 reading (6));
  - T103c, T103h and T105a: the landed readings this fix moves, and the probes that found the defect (ADR-436, ADR-441, ADR-454).
- **Run:** `implement-spec spec=docs/tickets/109c_FIX.22__composed-run-closing.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ruling 1 for FIX.22, point 12), read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes.

## Goal

FIX.22 is a fix at chain row 109c, after FIX.21 and before T105c. That puts it before every LV-10 paid run (T105i). It has two parts, built in order.

**Part A: a composed run's end leaves records open.**
- **What the spec asks.** At run close, every effect still dispatched settles `unknown{run_closed}`, and every unresolved `unknown` is resolved `unresolved` with `by: 'run_close'`, in the closing group before the terminal event (REQ-RUN-342; R3 `:787`).
- **What the code does.** The effect gate builds that group (`EffectGate.close`, `effects/src/gate.ts:1766`), but the kernel appends the terminal itself, at both of its sites (`kernel/src/kernel.ts:2337`, :2829). `close` is reached only from `effects/src/resume.ts` and the parked cancel (`sdk/src/defaults/composed-run.ts:2056`). So a run that ends `cancelled`, `budget_exhausted`, `failed`, `refused` or `completed` writes nothing for what it leaves open.
- **The credentials.** A dispatch still held at the run's end also leaves its placement's minted credentials with no recorded revoke. Only `settled` revokes them (`sdk/src/defaults/run-broker.ts:579–588`), while S4 `:339` and `:492` require it when the run closes.

**Part B: a stop nobody answered is recorded as answered.**
- **What the spec asks.** A cooperative stop the tool or server does not acknowledge within the grace settles the call `unknown` above `observe`, and the kernel never re-dispatches it (REQ-KRN-420; K3 `:936`).
- **What the code does.** The kernel's kill reaches a call's commands, never its file operations (`kernel/src/wiring.ts:290–293`). A `write` or `edit` held past both graces is recorded `hard` in `kernel.interrupt.applied`, and when it returns later its effect settles `timeout{cooperative, acknowledged: true}` (`sdk/src/defaults/run-tools.ts:672–680`). The two records contradict each other.
- **The same line rewrites an MCP timeout.** The kernel's deadline and an MCP request's timeout both default to 120 s. If the kernel's stop is applied when the client answers its own `timeout`, `acknowledged: false` (`tools-mcp/src/client.ts:412–416`), the adapter records `acknowledged: true`, for `irreversible` tools too. This one is read from code; no landed case covers it.

**How it was found.** T105a's worker built probes for INJ-10o and INJ-10q and stopped (`PLAN-CHECK T105a`). The coordinator's diagnosis confirmed the paths and gave two unrun diffs. LV-02/1 `mid` r2 (INJ-02i) met part A on the real backend: it ended `cancelled` with its `shell` unsettled (`docs/build/runs/T103h.md:100`, :102).

**What rests on the missing records:** no paid claim. In `docs/build/reports/lv05-g0/claims.json`, the rows concerned read `not-run`, and REQ-RUN-309 `not-claimed-at-this-gate`. Three paid cells, `lv05/broker-kill/j1` to `j3` (under REQ-SEC-106 and REQ-SEC-418, both `not-run`), were read by a predicate that wants the records absent. They stand as recorded and are not re-read.

- **Re-anchored at 9d8df49c** (FIX.21's close; rulings 1 and 2 for FIX.22, the second `docs/planning/work/_coordinator/2026-12-30-FIX.22-ruling-2.txt`, SHA256 `448b564d758b0eebbff955e8c239a9236137902d711cc54707523cf95043e6b8`; a gitignored work file):
  - **`sdk`'s `composed-run.ts` moved, by FIX.23:** the gate's build is at :1580, the resumed writer :2049, the parked cancel's `g.close` :2098, the fresh writer :2285, `closingBefore` :2528 and `settlingWith` :2556. Every other line this contract cites, `effects`', `kernel`'s, `ledger`'s, `contracts`' and the tests', reads as cited. FIX.21 changed `budget`'s source, `sdk`'s `composed-interrupt.test.ts`, `composed-lease.test.ts` and `lease-support.ts`, and added `composed-ceiling.test.ts`; this contract cites none of them by line.
  - **Both diffs still apply in order** (part A's, then part B's, the second at an offset). They are inputs, as before, and not run.
  - **The versions:** `effects` 0.6.1, `sdk` 0.21.1 (FIX.23), `kernel` 0.13.1, `budget` 0.4.2 (FIX.21).
  - **New since the draft, ADR-456's signal** (`StartedRun.drive`, `composed-run.ts:429`): it shuts when the kernel's own exit settles, which is after the terminal's group. So while deliverable 4's revoke waits, at most the stop grace, an answer or a cancel still goes to the leaving drive, as it does today while the leases end before that group. Read what that drive answers there. If a call is recorded and lost, or refused where it is taken today, return `PLAN-CHECK FIX.22` with the reading.
  - **FIX.21's exit** (ADR-457): a call refused for want of a lease ends its run `budget_exhausted` through the same last group, so `closeWith` closes such a run too. Its landed cases keep their ends. Its accepted race (ADR-457) names an end for the ceiling at the same call; it adds no path to the terminal.
  - **LV-02's `appr` job** holds its child at the request (worker ruling 1 for FIX.23). No case of this contract's list reads that hold.
  - **The numbers:** ADR-458 is this fix's; FIX.21 measured 444 lines.
- **Before this ticket in the chain:** FIX.21 (109c), the lease-exit fix (ADR-457).
- **Its insert:** at FIX.21's close, directly after FIX.21's row and before T105c's; its insert sets `nextTicket` to it. T105c is inserted at this fix's close.
- **Re-anchored at its insert** (the coordinator), at the tip it is dispatched on: every file and line this contract cites, both diffs applying in order, the versions (`effects` 0.6.1, `sdk` 0.21.0, `kernel` 0.13.1 at `4bb89dd8`), T105a's landed cases, and the next free ADR number.

## Load (read these — do not re-read others)

- **The ruling and the diagnosis:**
  - ruling 1 for FIX.22 (`docs/planning/work/_coordinator/2026-12-30-FIX.22-ruling-1.txt`, SHA256 d9e92f351ef76c3446f3763eed73214a30cecbc87be5202ce333ea8fc0314f61), and ruling 2 for FIX.22 (`…/2026-12-30-FIX.22-ruling-2.txt`, SHA256 448b564d758b0eebbff955e8c239a9236137902d711cc54707523cf95043e6b8), which amends its points 5, 7 and 8 after the review;
  - the review's return (`docs/planning/work/BUILD/returns/FIX.22-review-return-1.md`, SHA256 771c9b7c73d26d0e9862eaa5685807c28b168b47b5161f2a1d30403886bb90f0);
  - the diagnosis's return (`docs/planning/work/BUILD/returns/FIX.22-diagnosis-return-1.md`, SHA256 f81dca6051660e616b8b44634ad786df7cadb8fd88466c3c5548d77882892c36);
  - its two diffs under `docs/planning/work/BUILD/inserts/FIX.22/diag/`, as inputs, not binding forms: `FIX.22-d1.diff` (part A, SHA256 420a579482428707e2d1e43fcf51588ff224ab501de2476abde7c5bfc2dd2a26) and `FIX.23-d3.diff` (part B, cut on top of the first, SHA256 b38542aee2e90062903c287fa22cd27e73ac93abab579a1465806a1ac7c24118). **Neither has been run,** and they predate deliverables 3 and 4 as written here. Part A's new cases use run numbers 171 and 172, which `composed-support.ts:92` turns into ids the store refuses `run_id_invalid` (`ledger/src/ledger.ts:1442`); take unused numbers under 100.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): REQ-RUN-309 (`:1593`), REQ-RUN-317 (`:1600`), REQ-RUN-342 (`:1614`), REQ-KRN-419 (`:2823`), REQ-KRN-420 (`:2824`).
- **Design notes:** R3 (`docs/design/R3_effect_transaction_model.md`) `:371`, `:786–787`, `:853`; K3 (`docs/design/K3_tools_aci.md`) `:922–936`, `:1650`; S4 (`docs/design/S4_credentials_egress.md`) `:339`, `:492`.
- **ADRs:** ADR-160 (`:41–53`), ADR-225 (`:24–26`, `:50`), ADR-238 (`:17`, `:26`), ADR-302 decision 6, ADR-321 (`:94–95`), ADR-322, ADR-328 (`:44`), ADR-345 (`:77`), ADR-454.
- **Code:**
  - `effects`' `src/gate.ts`: `ended` :349, `load` :356, `commit` :371, `flush` :400, `close` :1766, the preview begins' `WeakMap` :1856 and :1873, the settle's reading of an unacknowledged stop :264;
  - `sdk`'s `src/defaults/composed-run.ts`: the gate's build :1538, the resumed writer :2007, the fresh writer :2241, `closingBefore` :2484, `settlingWith` after it;
  - `sdk`'s `src/defaults/run-broker.ts` `settled` :579; `src/defaults/run-tools.ts` `adapter` :515, the settle :672–680, `observed` :708, the seams :774;
  - `kernel`'s `src/kernel.ts` :2030–2041 (the graces), :2288–2350 (`complete`), :2792–2842 (`close`): read, never changed.
- **Chain notes** (living, no pin): T94k.1, T94m, T103h, T105a, "Records".

## In scope — deliverables

**Part A.**

1. **`closeWith(gate, group, write)`,** one new export of `effects`: it closes a gate's run through the caller's own append.
   - `group` ends with the run's terminal. `write` is given the closing records followed by `group`, as one commit group: `unknown{run_closed}` for each effect still dispatched, `abandoned{run_ended}` for each never dispatched, and `unresolved{by: run_close}` for every `unknown` nobody resolved, these included.
   - A settle already sent is folded first, so none is written twice. One that comes later is refused `subject_terminal`.
   - What `write` throws passes through unchanged and closes nothing.
   - A gate that has stopped, or whose run is terminal or closing, adds nothing and calls `write(group)`.
   - `EffectGate` gains no member. `EffectGate.close` builds its group by the same code and keeps its refusals.
2. **The run's last group goes through it** (`sdk`'s `closingBefore`), for a terminal only, on a fresh and on a resumed run. A suspension, a drain and a hand-over are not terminal, and are unchanged.
3. **The terminal is always attempted.** Whatever `closeWith` throws before it has called `write` (the gate's first read of the record, or `gate_unknown` for a gate `effects` did not build, as `composed-prepare-mutant.test.ts` wraps one), the run's own group is still appended, without the closing records, so a fault here never turns an ended run into a `recording-degraded` suspension. The same holds when the store refuses the grown group `group_over_limit` (`ledger/src/ledger.ts:697`, :886). Any other refusal of the store still maps as it does now (`kernel.ts:2829–2839`, :2337–2350). Of the steps before `write`, only `load` can throw, and it keeps its first answer, so the case injects it in a run whose gate has not loaded.
4. **A held dispatch's credentials** are revoked with cause `run-closed`, a cause the record already registers (`contracts/src/sources/egress.ts:378`), after the run's leases end and before the terminal's group. A dispatch that settled is revoked `settled`, once, as now. A revoke that fails does not stop the terminal, and one that has not answered within the stop grace, on the run's timer, does not hold it (ruling 2 for FIX.22, point 4). A resumed run ends no leases first. `settled` keeps its own `return broker.revoke(id, "settled", effect);`, which `reference-agent`'s `test/lv05-prechecks.test.ts:392` reads from the source; the diff's shared `freed` removes it.

**Part B** (after part A is green and committed).

5. **A call that answers no stop is settled as one** (`sdk`'s `run-tools.ts`): once the kernel's stop has been applied, a call that has not answered within the grace, and has no command running that the kill would reach, is settled `timeout`, `acknowledged: false` before the kernel goes on. The gate records that `unknown{stop_unacknowledged}` above `observe` (`gate.ts:264`) and `timeout` otherwise. The executor's later result is not read and adds no record.
6. **An executor's own unacknowledged answer is kept:** an outcome that is `unknown`, or a `timeout` with `acknowledged: false`, is never rewritten `acknowledged: true`.
7. **The grace waits on the run's timer,** the one the kernel's graces use.

**Both parts.**

8. **The cases,** each with its mutant (§ Notes), offline at fixture:
   - `effects`' `test/settlement.test.ts`: `closeWith`'s forms (deliverable 1);
   - `sdk`'s new `test/composed-closing.test.ts`: a cancel over a command no stop ends; a completed resume over a call recovery left `unknown`; the wall-clock ceiling over a dispatched `shell` (INJ-10q's composed form); the terminal attempted when the closing records cannot be built (deliverable 3); a held dispatch's revoke;
   - `sdk`'s `test/composed-tools.test.ts`: a held `edit`; `sdk`'s `test/composed-mcp.test.ts`: a tool held past a deadline equal to its request's timeout.
   - **The landed cases ruled to change** (ruling 1 for FIX.22, point 7, as ruling 2 extends it), and no other:
     - `reference-agent`'s `test/legs/lv02-conditions.ts:294`, :341: a resolution by `run_close` is not one made while the run ran;
     - `reference-agent`'s `test/lv02-kill.test.ts:33`: the surfaced effect's state reads `unresolved`;
     - `reference-agent`'s `test/lv10-prechecks.test.ts:216`: P4's line range;
     - `sdk`'s `test/composed-held-attempt.test.ts:69–73`: the closing record stands between the step's close and the turn's;
     - `reference-agent`'s `test/legs/lv05-custody.ts:602–605` (`killCell`): a settle `unknown{run_closed}` and a resolution by `run_close` are the close's, not an effect after the kill. Its case (`lv05-custody.test.ts:168`), the LV-05 fixture job and `lv05-host-real.test.ts` read it.
   - **Two landed cases that must keep passing unchanged:** `reference-agent`'s `test/lv05-prechecks.test.ts:392`, which reads `run-broker.ts`'s source (deliverable 4), and `sdk`'s `test/composed-prepare-mutant.test.ts`, whose wrapped gate `closeWith` refuses (deliverable 3).
9. **The committed fixture reports, read and never regenerated** (ruling 1 for FIX.22, point 8): LV-02's and LV-05's fixture jobs are re-run as FIX.20's deliverable 3 gives the form (`107h_FIX.20__held-verify-ends-run.md`; LV-05's is `LV05_JOB=fixture`, `vitest run test/lv05-job.test.ts`, its cases `fixture j1` to `fixture j4` and `fixture after the gate`, no key name set, `HOME` and `TMPDIR` in scratch), each report copied to scratch, compared with the committed copy, then restored with its `git status --porcelain` empty. Every count that moves goes to the run ledger and the ADR with its reason. `lv02-g0/` and `lv05-g0/` are never written.
10. **ADR-458** (or the next free number): both parts; the refused alternative (the kernel calling `gate.close`: it loses the append error's code and breaks the stand-in gates); that REQ-RUN-317 is unmet on the composed run and still owed (ruling 2 for FIX.22, points 1 and 2); LV-02/1 `mid` r2 named, not re-run; deliverable 9's counts; what stays for REC.2; and these readings: K3 `:926` lists file tools as a hard stop, which the landed kill does not give them; the adapter's grace is the constant, not `KernelDefinition.stopGraceMs`; a stop met while credentials open can settle after the interrupt; a held `observe` call reads `cooperative` beside the kernel's `hard`, and AC7's call `unknown` beside `cooperative`; a settle in flight at the close can be revoked `run-closed`; a group the store refuses as too large ends the run with nothing listed. Its Spec bullet reads "Amends ADR-302 decision 6, ADR-321 (:94–95), ADR-345 (Consequences, :77) and ADR-448 (:48)" in ADR-330's form. No landed ADR gains a line.
11. **The versions** as `pnpm api` and `pnpm semver` size them: `effects` moves by one additive export and its `api/policy.json` lists it with the asynchronous exports; `sdk` by its behaviour. Each move is named.
12. **The records at the close** (§ Notes).

## Refusal codes (no new code)

None is added or changed. `subject_terminal`, `append_refused` and the causes `run-closed` and `run_close` are landed. `closeWith` refuses a gate `effects` did not build with the landed `gate_unknown`, as `beginWithPreview` does (`gate.ts:1898`).

## Out of scope

- **Re-executing an `idempotent` effect on the composed path** (REQ-RUN-317): unmet on the composed run, and still owed (ruling 2 for FIX.22, points 1 and 2). REQ-KRN-420 bars the kernel's own re-dispatch and leaves the rest to R3's policy (K3 `:936`; R3 § 6.3, B8), which the gate carries out only in its own `run` and in recovery (ADR-160). It needs its own path in `effects` and its own fix, before T121. INJ-10o holds at GATE-LIVE-0 with that reason.
- **A scoring run's end** (`evals/src/scoring.ts:294`, over the gate `sdk`'s `eval-scorer.ts:419` builds): it appends its own terminal, and its one effect settles in the gate's own `run`.
- **Refusing a success closure over an unresolved `unknown`** (REQ-SEC-717; D-T94n.3-1 reading (6)): REC.2's.
- **A hard stop's `acknowledged` value** on the composed run (D-T69-6): REC.2's.
- **A command that ignores the kill, or an abandoned file operation that still lands on disk:** the settle says `unknown`, which is what is known. The ADR names both.
- **Any `kernel`, `tools`, `tools-mcp`, `egress` or `contracts` source change.**
- **INJ-10o's and INJ-10q's jobs in LV-10** (a part after this fix), and any paid or real run.

## Acceptance criteria

- [ ] AC1 — A run ended by a cancel while its command answers no stop holds, in its terminal's one commit group and in this order, the effect's `unknown{run_closed}`, its `unresolved{by: run_close}`, the turn's close and `ledger.run.cancelled`. The same reading holds at the wall-clock ceiling, ending `budget_exhausted{run_wall_ms}`. Mutant: the terminal appended past the gate, as landed (no settle; the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A resumed run that completes over a call recovery left `unknown` lists it `unresolved{by: run_close}` in its terminal's group and still ends `completed`. Mutant: the resumed writer left on the landed path (no resolution; the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `closeWith` over the gate alone: a settle already sent is folded first and settles once; one that comes during the write is refused `subject_terminal`; the append's error is the same object the caller threw, after which the effect still settles and a later close lists nothing. Mutants: the wait for sent settles dropped (the effect settles twice); the closing flag dropped (the late settle is accepted); the error wrapped. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The terminal is always attempted: with the gate's own read made to throw at the close, with the store refusing the grown group `group_over_limit`, and with a revoke that never answers, the run still ends with its terminal and its exit unchanged; with the store refusing the append as `superseded`, the exit is the landed suspension. Mutants: the preparation's error passed through, and `group_over_limit` passed through (each run suspends `recording-degraded`); the revoke's wait unbounded (the run does not end within the case's bound). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A held dispatch's placement has one `secrets.placement.revoked`, cause `run-closed`, before the terminal's group; a settled dispatch has one, cause `settled`. Mutant: the revoke at the close dropped (minted 1, revoked 0; the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — An `edit` that answers no stop settles `unknown{stop_unacknowledged}` once, before `kernel.interrupt.applied`; the model's next request answers the call with that outcome; and its later return adds no record. Mutant: the landed settle (`timeout{cooperative, acknowledged: true}` after the interrupt; the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC7 — An MCP request's own unacknowledged timeout, met with the kernel's stop applied, settles `unknown{stop_unacknowledged}` above `observe`. Mutant: the rewrite restored (`acknowledged: true`; the case fails). A call that answers within the grace still settles `timeout{cooperative, acknowledged: true}`, and a killed command `timeout{hard}`, as their landed cases read. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Nothing else changes: every landed case outside deliverable 8's list passes unchanged; `kernel`, `tools`, `tools-mcp`, `egress` and `contracts` have no source change; the API reports move by `closeWith` alone. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The fixture reports' moved counts are recorded as deliverable 9 gives, and the committed reports are unchanged. *(agentic · layer: fixture-verified)*
- [ ] AC10 — ADR-458; each version move named; the CLOSED and NOTE lines; the DEFERRALS notes; BUILD_INDEX's row. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows this fix makes the composed run meet were stamped at T40 and T69, each at the fixture layer over its own part; § Goal names them, and ADR-458 records it. Their live legs are LV-10's.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **one ledger identity:** a run's last group says what the run left open;
- **enforced safety by default:** an effect that may have run is never recorded as stopped, and no credential outlives its run unrecorded;
- **live-first acceptance:** the readings stay fixture-verified until T105i;
- **library of parts:** one additive export, public imports only;
- **secrets:** fake credentials only.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | what a run leaves open is settled and listed in its terminal's group | AC1, AC2 | the terminal appended past the gate, on a fresh and on a resumed run |
  | no effect settles twice, and none settles after the close | AC3 | the wait dropped; the closing flag dropped |
  | the store's error keeps its code | AC3, AC4 | the error wrapped |
  | the terminal is always attempted | AC4 | the preparation's error passed through; `group_over_limit` passed through; the revoke's wait unbounded |
  | a held dispatch's credentials are revoked | AC5 | the revoke dropped |
  | a stop nobody answered is said so, before the run goes on | AC6 | the landed settle |
  | an executor's own unacknowledged answer is kept | AC7 | the rewrite restored |

- **Host safety:** fixture only. Per-test roots, `HOME` and `TMPDIR` in scratch, the run's timer injected where a grace is waited on, fake credentials, no network beyond loopback. The real `/usr/bin/sandbox-exec` runs only in the landed real files, as the gate runs them.
- **Points left to the worker:**
  - the names inside `gate.ts`, and whether `EffectGate.close` and `closeWith` share one builder;
  - the form deliverable 3 takes: a caught preparation, or the closing records built before the group;
  - whether facts held for an effect the close settles (`settlingWith`'s map) can be lost, and what they say; it goes to the ADR.
- **Stop clauses:**
  - **a landed case, golden, kit or census outside deliverable 8's list changes its result:** `PLAN-CHECK FIX.22` with it;
  - **the closing group would need the kernel's serial,** or a settle in flight waits on something the close holds: `PLAN-CHECK FIX.22` with the path;
  - **a new refusal code, record kind, record field or `contracts` change is needed;**
  - **a source change outside `effects` and `sdk` is needed;**
  - **any paid, real-model or non-loopback call.**
- **The close's lines** (the worker appends, each `<stamp>` from the clock under the date rule):
  - **to OPEN FINDINGS:**
    - `- <stamp> · CLOSED: T105a's line of 2026-12-30T03:27:24Z on REQ-RUN-342 is closed by FIX.22 (<close sha>; ADR-458): the composed run's terminal is written through its effect gate, so what the run leaves open is settled and listed in that one group; fixture-verified, its live leg LV-10's`
    - `- <stamp> · CLOSED: T105a's line of 2026-12-30T03:27:24Z on a tool effect's record contradicting its stop is closed by FIX.22 (<close sha>; ADR-458): a call that answers no stop within the grace settles unknown{stop_unacknowledged} above observe before the run goes on, and an executor's own unacknowledged answer is kept`
    - `- <stamp> · NOTE on T105a's line of 2026-12-30T03:27:24Z on REQ-RUN-317: not built by FIX.22 and still unmet on the composed run (ruling 2 for FIX.22, points 1 and 2; ADR-458). The composed run settles unknown{stop_unacknowledged} (REQ-KRN-420, which bars only the kernel's re-dispatch) and lists it at the close; R3's re-execution (§ 6.3, B8) stays in the effect gate's own run and in recovery (ADR-160). INJ-10o holds at GATE-LIVE-0 with that reason · owner: a fix before T121 the coordinator names, then REC.2 · OPEN`
  - **to DEFERRALS** (each in the row's status cell, after its last note, no flip): D-T40-2 (REQ-RUN-342 met on the composed run at fixture; REQ-RUN-317 unmet there and owed before T121), D-T94n.3-1 (reading (6): the closing group now lists the effect; the success closure stays REC.2's), D-T69-6 (the `hard` value unchanged), D-T105-1 (both fixes landed; INJ-10q can be built).
- **Size** (added raw lines, from the diagnosis's diffs, with deliverable 3's and the added cases' estimate):

  | Part | Source and docs | Cases | Removed |
  |---|---:|---:|---:|
  | A: `closeWith`, the last group, the credentials | 200 | 305 | 80 |
  | B: the unanswered stop, the kept answer | 80 | 110 | 13 |
  | **Total** | 280 | 415 | 93 |

  - **Checkpoint:** after part A, green and committed, measured. Up to 700 changed lines with every reading as expected, go on to part B. Past 700, or with a reading that differs: `PLAN-CHECK FIX.22`. No cut: part B's settle is listed by part A's close, and T105c needs both.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **The gate:** forced (the operator's rule of 2026-12-23, a FIX ticket): `TURBO_FORCE=true pnpm test:matrix` on both Node lines, with `typecheck` and `lint` forced. Each heavy run needs at least 14 GiB free, runs alone, and takes concurrency 2 or less.
- **For the part that builds INJ-10q:** the wall run with one `shell` still dispatched at the close reads `unknown{run_closed}` and `unresolved{by: run_close}`. A `shell` that ends at its per-tool timeout settles `timeout{hard}`, not `unknown` as `leg-amendments-r1.csv:100` has it. An earlier `unknown`, if the part needs one, is a held `edit` or a `shell` recovered on a resume.
- **For T105c to T105i:** a run cut at a ceiling now carries closing records before its terminal, and a predicate that reads "nothing resolved" must exclude `by: run_close`.
- **Shared decisions consumed:** SD-072 (T39), SD-139 (T69). **Owned:** none; ADR-458 records this fix's decisions.
- **Paid execution:** none.
