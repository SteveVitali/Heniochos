# T94n.2: the drafter's notes

Drafted <date> (the draft's clock read 2026-12-03T16:52:19Z) by a fresh Claude Code general-purpose context, Claude Opus 5.5 at xhigh, under the coordinator's START (`docs/planning/work/_coordinator/2026-12-03-T94n.2-drafter-start.txt`, SHA256 `464089896045d92e8743740729927a83808fe4846b77a4c698089dbbbc08b0be`, checked before reading).

**Reading points.** All code was read at cadf25dc (T94m.3's close), and the committed records at 1c6da9af (T94n's insert). The final forms of T94n, T94n.1 and T94n.1a are read from:
- T94n's committed contract at 1c6da9af, SHA256 `f4d2ac4c…`, which the coordinator's ruling 2 for T94n.1 pins;
- T94n's final ledger lines, `inserts/T94n/r2-coord/final/ledger-lines.md`, SHA256 `8347019a…`;
- the frozen round-3 drafts of T94n.1 and T94n.1a. Their ledger lines are SHA256 `18a3548c…` and `0e58da43…`, and T94n.1a's notes `e0b8e287…`.

Each work file was re-hashed before it was read, and every hash matched START.

## 1. Scope, as `plan-r2.md` § 3 gives it

| START item | contract | source |
|---|---|---|
| F3, `effects` fold fix, its own case, the composed answered-before-stop case through T94n's execute | deliverable 1 | D-T94j-1 (2); ADR-316 d9; ADR-317 d8 |
| F6 with T94j.1's restart dispatch, each with a fresh-writer mutant | deliverable 2 | D-T94j-1 (1); ruling 2 for T94j.1, point 3 |
| F7 with T94j.1's composed-resume egress case | deliverable 3 | D-T94j-1 (3); ruling 0 for T94j.1, point 9 |
| the ordinal case over T94n's re-attach | deliverable 4 | D-T94j-1 (4); ADR-309 d6 |
| the recovery operations behind `runs/cancel` | deliverable 5 | D-T94h-1 cut 2; D-T63-3; ADR-311 d9; ADR-261 d4 |
| D-T94c-1 with D-T89-5's takeover clause (conditional cut to T94n.8) | deliverable 6 | `plan.md` § 2 item 5; `plan-r2.md` § 3 |
| the one write form | deliverable 3 (form), used by 3 and 5 | `plan.md` § 3 "Design points"; START |

*Corrected <date> (clock 2026-12-03T17:53:07Z), by ruling 2 for T94n.2, point 2: the D-T94c-1 row's item moved to T94n.8 before review, and deliverable 6 reads "Moved to T94n.8". See § 13.*

## 2. Versions

- **`effects` 0.5.3 → 0.5.4, a patch.**
  - F3 changes no exported signature. `FOLD_KINDS` is an exported `as const` tuple whose printed form is in the API report (`fold.ts:30–36`), so it stays unchanged.
  - The gate's `load` adds `DECISION_KIND` beside its spread (`gate.ts:340`). That is internal.
  - `EffectRecord.approvalBinding`'s doc comment (`fold.ts:48`, "the requirement digest it binds") is corrected, which does not move the report (`tooling/api/report.mjs:161–168`); `FOLD_KINDS`' doc (`fold.ts:29`, "The kinds the fold reads") is corrected too, and that moves its doc digest. `tooling/api/semver.mjs:185` classes that as `doc-changed`, a patch.
  - `sdk`'s `^0.5.0` range holds.
- **`sdk`** moves as the gate sizes it from T94n.1a's close.
  - Every new member is on internal types: `StartedRun` and `BuildOptions` are not exported (`sdk/src/index.ts:63–72` exports `ComposedRun`, `startComposedRun`, `resumeComposedRun` and `composedSweeper` only), or it sits in module-private maps.
  - So the API report does not move, and the gate most likely sizes a patch.
- **No other package moves.** `kernel`, `authority`, `ledger` and `contracts` are read only.

## 3. The one write form: the coordinator's point, to rule before review

**The proposal.** An engine method that writes to a run holding no lease does three things:
1. **It takes the run over** through the composition's own resumer, over a fresh build. That is `composed-resume.ts`'s `resumeRun`: T84's generation gate (:66–71), `reopenAuthority`, `connectRunBroker`, then `buildRun`. It is the path `runs/resume` and `runs/unpark` already take (`composed-engine.ts:467–521`).
2. **It writes only through the taken-over writer,** after the takeover hook has built the run's gate, mediator and revalidator over that writer (`composed-run.ts:1426–1447`, `handOver` :1103–1158).
3. **It ends with the run's own hand-over or close.** The kernel drives on, or exits again, or a cancel closes the run. Then the lease is released.

**Why it needs no `kernel`, `contracts` or further `effects` change:**
- **The answer.**
  - `ResumeBinding.approvals` is called after `ctl.lease = lease` (`kernel/src/kernel.ts:2992`, the call at :3020), with the lease held. A throw there ends `suspended` `crashed` with the lease released (:3028).
  - The binding is `sdk`'s (`composed-run.ts:1508–1535`).
  - So the held answer commits there through the resumed run's own mediator (`a.mediator`, stage A, over the taken-over writer), with the principal's credential authorized again (`run-approvals.ts:157, :197`).
  - The engine's `approvals(run)` binding is `sdk`'s too (`composed-engine.ts:590–607`, with `approvalMethods` from `kernel/src/approvals.ts:121–162`, calling `deps.approvals(run).mediator.answer` at :147).
- **The cancel.**
  - `runs/cancel` is bound once through `c0Methods(runPart, …)` (`composed-engine.ts:685`; `kernel/src/methods.ts:375–`). So the composition routes a run it does not hold before the kernel's `run_not_driven` (`methods.ts:218–222, :301–305`).
  - `Resumer.cancel` (`effects/src/resume.ts:917–950`) reads the run's facts, refuses a closed run, takes the run over through `acquire` with `resumesWithoutProgress: f.resumes + 1`, then closes through `gateOf(taken.leased).close(terminal)`. `gateOf` is the composer's `effects` factory (:116–120, :603–604), the same synchronous hook the composed resumer binds. So the gate that hook returns for a cancel can build the closing group after the takeover.
  - **The reason** is captured content (`authority/src/operations.ts:205–210`). It commits only with the taken-over writer's first append that references it (`ledger/src/ledger.ts:196–197`), and an uncaptured reference is refused `content_unresolved` (:1072). So it is captured through the run's input port over the taken-over writer (`composed-run.ts:1628–1636`), inside that gate's `close`.
  - **The terminal** is T63's `cancel` outcome (`{kind: "cancelled", by: "principal", reason, cause: "operator"}`), asked with the principal's credential (`run.control`, `operations.ts:56–63`).
  - **The close** settles every open effect (`abandoned` with no attempt, `unknown` with one) and marks each unresolved `unknown` `unresolved` by `run_close`, before the terminal, in one group (`effects/src/gate.ts:1717–1775`). Its group must end with the terminal and carry no `effects.` kind, which the cancel's group meets. `recover` never runs, so T94n's admission inside `recover` never admits, and nothing is minted.
- **ADR-261 decision 7** ("ResumePort has no cancel") is kept: no port member is added.
- **The design base differs in one place.** T94h's deliverable 6 asked the ADR to state how the reason is captured "before the takeover". Before the takeover the run holds no lease and no writer of its own, and a capture commits only with an append. So the form captures it after the takeover. T94h's amendment note (ledger lines § 4.3) says so.

**Alternatives rejected:**
- **An answer that unparks** (D-T94j-1 (3)'s other form). F7's run exits `awaiting_decision`; it is not parked by the resumer's guard, so `Resumer.unpark` refuses it `not_parked` (`resume.ts:912–914`). Carrying an answer in `runs/unpark`'s body (`{by, operation}`) would be a `contracts` change.
- **A write through the exited drive's writer.** That is today's path, refused `ledger_unavailable` (`composed-resume-approvals.test.ts:29–63`). Even if a store accepted it, it would be a write with no lease and a stale writer, so it is a mutant here.
- **An engine-level cancel in `kernel`, or a `ResumePort.cancel`.** Either is a `kernel` change (ADR-261 decision 7), which is the stop rule's.

**What it costs:**
- **One counted resume.** The cancel's takeover records `ledger.run.resumed` and counts a resume (`resumesWithoutProgress: f.resumes + 1`) before the terminal.
- **The engine's one live run.** An answer's resume claims it as `resumed` does (`composed-engine.ts:210`, `run_limit_reached`).
- **REC.2 readings.** Both are recorded for REC.2, with an answer whose resume ends after its takeover and before the answer (replied `unavailable`, with the takeover recorded).

**The pre-check** (the fourth security check). Before any takeover, the engine's mediator for a run it does not hold reads the run's record through its fold. It goes on only if the approval is the run's own pending ask: the run has no terminal record; requested on this run and unresolved; the submission names its recorded binding; and its effect still `pending_approval`, or, for an egress ask recorded on its origin command's ordinal (`run-egress.ts:132–143`), that origin dispatched. Otherwise it refuses with nothing appended. The resumed mediator's own stage A re-checks the binding when it commits.

*Corrected <date> (clock 2026-12-03T17:53:07Z), by ruling 2 for T94n.2, point 1 (review 1, findings 2, 3, 7 and 8): the pre-check also requires no terminal record and the submission's recorded binding, and for an egress ask it reads the dispatched origin, not a `pending_approval` effect. F7's held answer commits after `foldBegun` and the clock uncertainty. The binding issues stage B for an egress ask recorded before the stop. The parked cancel releases the lease the takeover hook recorded, since `Resumer.cancel` returns none. See § 13.*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 1: at a0f2dfa6, T84's gate is `composed-resume.ts:70–74`, the hook `composed-run.ts:1592–1614` and `handOver` :1166–1238, the binding :1703–1730, the input port :1823–1832, and the kernel's catch :3027–3029. The landed F7 pin (`composed-resume-approvals.test.ts:29–63`) asserts no `authority.approval.resolved` and the controls `enforcement_unavailable`, since it asks before any placement. It asserts no `ledger_unavailable`, so the alternative's "refused `ledger_unavailable`" above is not verified, and the contract does not carry it. See § 14.*

## 4. F3

**The defect, at cadf25dc:**
- `fold.ts:96–102` sets `r.approvalBinding` from `authority.approval.requested`'s `requirementDigest`.
- Authority's binding is T57's `approvalBinding(...)` digest. The point computes it for the ask (`authority/src/point.ts:342–369`) and commits it on the decision record's `approval.binding` (`bodyOf`, :215–236). The stage keeps it (`stage.ts:393–398`).
- The revalidator compares the two (`revalidate.ts:149–154`) and denies `binding_changed`, before it reads any resolution (:156–187). So every `gate.answer` (`gate.ts:1345–1350`) re-validates with the wrong binding.
- **On a resumed run** this blocks an approved answer's dispatch (D-T94j-1 (2)).
- **On a fresh run** no approved call reaches `gate.answer`. The kernel's own ask path dispatches it (`kernel.ts:2083–2142`), and `run-waits.ts`' `answer` is reached only for a deny (:78–100, :101–115).

**The fix.**
- `foldEvent` also takes `DECISION_KIND` (`authority.decision.recorded`, `gate.ts:111`) and stores `approval.binding` by `approval.id` in a map private to the fold. The decision precedes the request in the decide group, and `withEffect` scopes both to the effect, so `foldEvent`'s scope check (`fold.ts:72`) keeps it (`point.ts:559–575`; `gate.ts:470–491`).
- The request branch takes `approvalBinding` from that map by the request's `approval` id, never from `requirementDigest`.
- The gate's `load` adds the kind (`gate.ts:340`), and `commit` already folds drafts (:369–371).
- `resume.ts`' `read` folds every kind (:455–467), so the resumer's own fold sees it with no change.
- `replay.ts`' `EFFECTS_PROJECTION` (:236–262) and `terminal.ts:110` read `FOLD_KINDS` and take no binding, so they are untouched.
- The map is held per fold table, never module-wide, so two runs' tables never share it.

**The `effects` cases, red first:**
- **The landed test.** `waits-kill.test.ts:193–201` asserts `binding: sha256:ccc…`, the request's `requirementDigest`, so it asserts the defect. Its child (`fixtures/waits.child.mjs:63–68`) commits a decision draft `{verdict, by}` with no `approval`, while its point gives the ask `binding: sha256:eee…`. The fixture gains the ask's `approval {id, binding}` on the decision draft, and the assertion turns to `eee`.
- **The new case.** A stop after the approved answer's commit, then a fresh gate whose revalidator compares the recorded binding as `revalidate.ts:149–154` does. The call dispatches attempt 1 and settles once. It fails on the landed fold with `binding_changed`, and the `requirementDigest` mutant fails it.
- **The kit.** `test/wait-cases.ts` (:61–117) is not changed.

**The `sdk` part.**
- The resume binding's `approvals` first answers each approval with a committed resolution whose effect is still `pending_approval`. It does so through `gate.answer` with T94n's action table (`recoveryActions`, `run-takeover.ts:118–137`, as T94n binds it), then runs `resumeApprovals`, which skips resolved approvals (`revalidate.ts:289–293`).
- `gate.answer` calls `propose` unguarded (`gate.ts:1357`), so the composed case kills only where the step can be rebuilt (ruling 6 for T94n, point 1).
- **Stages B and C on this path** are a worker point, under the stop rule. On a fresh run, B issues in the waits' revalidator wrapper on a permit (`run-waits.ts:106–111`), and C commits in the dispatch marker's group.

**The census over F3.** No fresh-run record changes. `gate.answer` reaches only a deny there, and its commit is `settledDraft(…, {kind: "denied"}, "mediated")` (`gate.ts:1375–1382`) whatever the in-memory deny code (`revalidate.ts:115–124` builds the deny in memory and commits nothing). The extra kind `load` reads adds no seam and no call. `test/census.ts` (fresh starts only, :1–10) passes unchanged, and the gate records its time against ADR-327.

*Corrected <date> (clock 2026-12-03T17:53:07Z), by ruling 2 for T94n.2, points 1 and 3 (review 1, findings 1 and 6): an answered call carries its authorization only because the recovery-only recorder's window now covers the binding's answers. The `doc-changed` patch is `FOLD_KINDS`' own doc (`fold.ts:29`), not the member's, and the worker confirms it with `pnpm api` and `pnpm semver`. See § 13.*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 1: the ask is `awaited`, `kernel.ts:2084–2147`, and T94n's table is `recoveryActions`, `run-takeover.ts:213–236` (with `openSteps`, :166–192). The binding answers only an approve through that table. A deny goes through `run-waits.ts`' `answer`, since the table refuses a step it cannot rebuild, such as `shell` (§ 14.1).*

## 5. T94n.1a's finding (its notes § 12.6): the reading

**The claim.** A resume restores neither `last` nor `proposed` (`kernel.ts:1166–1171`, both empty at start). Neither `reenter` nor `catchUp` sets them. A `dispatch` directive naming a recorded call then ends `call_not_proposed` (:2150–2155). The landed strategies (`tool-loop`, `verify-retry`) step again on a resume, so they never hit it. But a custom strategy would, and a `finish` close whose calls fall in the window leaves those calls with no outcome (REQ-KRN-415).

**Does any T94n.2 case cross the window? No:**
- **F3's composed case and F7's answer.**
  - F3's kill is inside the approved answer's commit, and F7's run stopped at its suspension.
  - In both, the call's outcome comes from `gate.answer` inside the resume binding, not from a kernel `dispatch` over `proposed`.
  - The landed strategy then steps again with a new scripted model call.
  - Each asking batch holds one call.
- **F6, the egress case and the ordinal case:** each kill is inside a model call, so no completion with calls is recorded before the stop.
- **The parked cancel** runs no loop.
- **D-T94c-1's** test command runs under a `finish`, which proposes no call.
- **How it is kept so.** Each case's script uses `tool-loop`, kills only at the points above, and never resumes into a decision that dispatches a recorded call.

**The smallest form:**
- `kernel`'s `reenter` restores `last` from the kernel state's recorded last observation, and `proposed` from the recorded completion's tool calls.
- It reads them back through one optional `ResumeBinding` member that `sdk`'s binding fills from the run's record.

**Its price** (earlier prices, then 1.7 times):

| part | earlier | 1.7 times |
|---|---|---|
| `kernel` source | about 30 | about 51 |
| `kernel` cases: a custom strategy's resumed dispatch, a `finish` close's calls answered, a mutant each | about 122 | about 207 |
| `sdk` source: the member filled from the record | about 20 | about 34 |
| one composed case | about 46 | about 78 |
| **total** | **about 218** | **about 371** |

**The parts it would change:**
- **`kernel`:** an optional member on an exported interface prints as `signature-changed`, so `kernel` takes a minor (0.12.0 → 0.13.0) and every dependant's `^0.12.0` range moves, `sdk`'s among them.
- **`sdk`:** the binding.

It is kept out of the contract, and the coordinator routes it.

*Corrected <date> (clock 2026-12-03T17:53:07Z): ruling 1 for T94n.2, point 3, made the finding T94n.2a's, and the contract's deliverable 8 now states the window (review 1, finding 4). By ruling 2 for T94n.2, point 2, the D-T94c-1 bullet above no longer applies: that case is T94n.8's.*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, points 1 and 4: the declarations are `kernel.ts:1166–1168`. F3's composed case is now killed at its asking call's dispatch-marker group, after a granted `CHECK`, and F7's cases are host-stopped at the ask's wait (:2098); each kill or stop point is named in § 14.4.*

## 6. Seams with T94n, T94n.1 and T94n.1a

- **T94n.** Its admission inside `recover`, its port's catch and its executes are used as they are. The F7 answer's resume and the cancel's takeover both run through the port.
  - **The catch.** A hand-over refusal answers `resume_refused`. For an answer, the reply is then `unavailable`, with nothing of the answer recorded.
  - **The cancel's path.** The cancel never reaches `recover`, so it never admits.
  - **The executes.** F3's dispatch uses the test command through `validatorExec` with `redecided`, and the built-in edit.
- **T94n.1:**
  - its kill support is reused by F3's composed case, the egress case and D-T94c-1 (no kill support priced here);
  - its rebuilds (the rebind, the MCP reconnection) are on the egress case's path;
  - its resumed handle's server close runs on every resume these cases make.
- **T94n.1a:**
  - **The kept turn.** It is pushed after T94n's admission and kept only after a crash with no stop recorded, so the egress case is the crash variant. F7's answer case is host-stopped, so its dispatch counts under no turn, and the case asserts no count.
  - **The `exec` push** before `mint` changes no assertion. The cancel mints nothing.
  - **Form A** touches no case.
- **`composed-resume.ts`.** T94n.1 and then T94n.1a change it before this ticket. Here `resumeRun` gains the held answer and the cancel as internal options. The line numbers move, and the worker re-reads them.

*Corrected <date> (clock 2026-12-03T17:53:07Z), by ruling 2 for T94n.2, point 2: T94n.1's kill support is reused by F3's composed case and the egress case only.*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 2: re-stated against the landed T94n to T94n.1b in § 14.2. The kill support is `recovery-support.ts`. F7's held answer runs after T94n.1's `finish` and T94n.1a's observed writer. T94n.1b changes `roles.ts` only, which this ticket does not touch.*

## 7. Rows, confirmed at 1c6da9af

| row | at insert (ledger lines § 5) | at close (contract, deliverable 9) | why |
|---|---|---|---|
| D-T94j-1 | note: its items, with the joined cases, are T94n.2's (trigger and owner say T94n) | flips DONE | no landed or drafted note re-points it |
| D-T63-3 | none | met-not-flipped note: the recovery operations; stays OPEN for T94n.3 (unfenced repeat) and REC.2 (compensation routing) | the coordinator's note of 2026-12-03 already names T94n.2 |
| D-T78-4 | none | flips DONE | the coordinator's note of 2026-12-03 already says T94n.2 flips it |
| D-T94c-1 | note: T94n.2's, conditional cut to T94n.8 | flips DONE, or T94n.8's note if the cut is taken | trigger and owner say T94f; the 2026-12-01 note says T94n |
| D-T89-5 | note: the takeover clause goes with D-T94c-1 | flips DONE, or T94n.8's note | its 2026-12-01 note gives the clause to T94n with D-T94c-1 |
| D-T94h-1 | none | note: cut 2 met; stays OPEN for T94n.3 and T94n.7 | T94m.2's note already names T94n.2 |
| D-T94h-3 | note: reading (4)'s operations are T94n.2's | note on reading (4); stays OPEN for REC.2 | the row says "T94n's" |
| D-T94f-1 | none | none | reading (7) stays REC.2's |
| D-T94-1 | note: the insert | note | as every insert |
| new | none | one kind-D row for REC.2 (D-T94n.2-1 expected) | the ADR's readings |

T94n.1's and T94n.1a's drafted lines note none of D-T94j-1, D-T94c-1, D-T89-5, D-T94h-1 or D-T94h-3, so nothing here repeats them.

*Corrected <date> (clock 2026-12-03T17:53:07Z), by ruling 2 for T94n.2, point 2: D-T94c-1 and D-T89-5 are not flipped at T94n.2's close. Their insert notes name T94n.8 as the receiver, and T94f's amendment note re-points D-T94c-1 to T94n.8. See § 13.*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 6: the rows were re-read at a0f2dfa6 (§ 14.6). D-T94n-1 now exists and takes a close note on reading (7).*

## 8. Size

Re-priced at cadf25dc with T94n's, T94n.1's and T94n.1a's final forms, at the band's middle. The prices are an `sdk` case at about 46, a part's case at about 40, and a mutant at about 15 to 20.

| deliverable | earlier | 1.7 times |
|---|---|---|
| 1 F3 (`effects` src 12, fixture and assertion 10, case and mutant 40, `sdk` src 25, composed case and mutant 46) | 133 | 226 |
| 2 F6 and the restart dispatch | 140 | 238 |
| 3 the write form and F7 (src 55; answer case 46 and two mutants 20; refusal case 30 and mutant 15; egress case 46; support 10) | 222 | 377 |
| 4 the ordinal case | 60 | 102 |
| 5 the recovery operations (src 95; cancel case 50 and two mutants 35; compensation 40 and mutant 15; attest 25; credential 15) | 275 | 468 |
| 6 D-T94c-1 (the cut) | 105 | 179 |
| 7–9 shared | 20 | 34 |
| **total** | **955** | **1,624** |
| **with the cut** | **850** | **1,445** |

**By file** (earlier prices, then 1.7 times):

| file | earlier | 1.7 times |
|---|---|---|
| `effects` src | 12 | 20 |
| `effects` tests and fixture | 50 | 85 |
| `sdk` src | 183 | 311 |
| `sdk` cases (with the cut) | 680 (575) | 1,156 (978) |
| `sdk` support | 25 | 43 |
| scan | 5 | 9 |

**Against `plan-r2.md`'s 885 (about 1,505 at 1.7 times):**
- F3 adds 18 for the binding's answers through the gate.
- The recovery operations add 40 for the closing group built after the takeover, plus the lease and broker close.
- F7 is 8 lighter, because T94n's admission and catch serve its resume.
- The shared lines add 20.
- T94n.1's kill support saves about 15, already netted.
- T94n.1a adds nothing.

**At the landed ratios** (0.92 to 1.78): about 879 to 1,700, or 782 to 1,513 with the cut. The middle at 1.7 times (1,624) is under the read budget of about 1,750, with or without the cut, so this is not DRAFT-BLOCKED.

**The checkpoint** comes after deliverable 1, deliverable 3 and deliverable 5's parked cancel:
- the parked cancel's share is about 168: the operations per run 15, `StartedRun` 3, the routing 25, the cancel's form 40, its case 50 and two mutants 35;
- the checkpoint is about 523 at the earlier prices, about 889 at 1.7 times;
- the stop-past figure is 1,750 × 523 / 955, about 958.

**The cut:** D-T94c-1 with D-T89-5's takeover clause, to T94n.8 (about 105, about 179 at 1.7 times). It is the coordinator's to take at the checkpoint. The interim is that both rows stay OPEN.

*Corrected <date> (clock 2026-12-03T17:53:07Z): superseded by § 13's re-pricing under ruling 2 for T94n.2 (about 960 and 1,632; checkpoint about 633 and 1,076, stopping past about 1,154; no conditional cut left).*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 8: superseded again by § 14.8 (about 1,000 and 1,700; checkpoint about 695 and 1,182, stopping past about 1,216).*

## 9. The PHASE LOG line

1,594 bytes (UTF-8, newline excluded) with its placeholders. Filled in T94n's committed form (a 20-character date, a 7-character base and chain tip, a 1-digit round count), it is about 1,599 bytes, under 2 KiB.

*Corrected <date> (clock 2026-12-03T17:53:07Z): after review 1 and this revision, the line is 1,724 bytes with its placeholders, and about 1,729 filled.*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 7: see § 14.7. The base and chain tip are now written in (a0f2dfa, and the branch name as T94n.1b's line gives it), and the date is the PHASE LOG's 10-character form.*

## 10. Points for the coordinator

1. **The write form** (§ 3), to rule before review. The contract's deliverable 3 says so, and its D-T94-1 and D-T94j-1 notes read "as the coordinator ruled it before review". Add the ruling's path and SHA256 to the contract's Load and Notes, "Ruled", when it is written.
2. **The conditional cut** (D-T94c-1 to T94n.8), at the worker's checkpoint.
3. **T94n.1a's finding** (§ 5): not in the contract, and no case crosses it. Its smallest form needs `kernel` 0.13.0.
4. **The amendment notes** (ledger lines § 4) cover T94j, T94j.1, T94h, T94f and T94m.
   - T94m's note re-points only its :203 line's T94n.1 items, which are in the first plan's letters.
   - The line's other first-plan letters are left to their units' drafters.
5. **The T94f worker ruling's hash.** The committed records cite worker ruling 1 for T94f only as `75e6f3f4…bef`, so the contract cites it "as D-T94c-1's note of 2026-12-01 gives it" and pins nothing further. START does not name that file, and it was not opened.
6. **T95.** T94h's design base exposed the operations "for T95's flows", but T95's contract at 1c6da9af names none of them (grep: no "recovery operation", "attest" or "compensat"). So they stay on the internal `StartedRun`, and `sdk`'s API report does not move.

*Corrected <date> (clock 2026-12-03T17:53:07Z): ruling 1 for T94n.2 settled points 1 to 3 (the form as drafted, the cut the coordinator's, the finding to T94n.2a), and its citation is applied. Ruling 2 for T94n.2 then took the cut before review (point 2).*

## 11. The validator dry run

**The copy.** A fresh `git archive 1c6da9af` copy was extracted into the scratch directory. Onto it were applied:
- the round-3 stubs of T94n.1 and T94n.1a: their contracts, and their chain rows after T94n's `95n` row;
- this draft's contract and chain row after them;
- the `## Plan extensions` line;
- the LEDGER CURRENT STATE edit and PHASE LOG line;
- the five amendment notes;
- the five DEFERRALS notes.

Placeholders were filled with a clock stamp, `1c6da9a`, `cadf25d` and `1`.

**The run.** `check-build-memory.sh <copy> --json <scratch>`, in tree mode, in the foreground, with `TMPDIR` in scratch and a `mktemp` shim first on `PATH`.

**The result:** exit 0, no violations, 76 warnings. Against `BUILD/tools/accepted-warnings.txt` (72 lines), all 72 accepted lines were seen, and the 4 new ones are the expected ones:
- `~ reqindex: ticket 095n_T94n.2__resumed-approvals-and-parked-runs.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (this insert's line, ledger lines § 6);
- the two stubs' `reqindex` lines (T94n.1's and T94n.1a's, from their own ledger lines);
- `~ ledger: LEDGER nextTicket 'T94n.2' is not the lowest chain row that has not landed ('T94n'; …)`, which comes only from the copy, where T94n, T94n.1 and T94n.1a have not landed.

No other warning appeared. The run was repeated on a second fresh copy after the last edit to the contract and ledger lines, with the same result, and both copies were deleted.

*Corrected <date> (clock 2026-12-03T17:53:07Z): the dry run was repeated after this revision; see § 13.7. The round-1 run above did not apply the five amendment notes, although it says it did: my script split the ledger lines on the text `## 4.`, which `### 4.1` to `### 4.5` also contain, so it found no note block. The contract, chain rows, Plan extensions line, LEDGER edits and DEFERRALS notes were applied. This revision's run applies all five amendment notes, with the same result.*

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 9: ruling 3's run uses no stubs, since T94n.1 to T94n.1b have landed. See § 14.10.*

## 12. Disclosure

Before writing, while checking hashes, I ran `shasum` over the whole of `inserts/T94n/r2/` and `inserts/T94n/r2-coord/`, which START does not name file by file. Only hashes were computed for the files outside START's list, and none of their content was read. I also listed some insert directories.

## 13. The revision under ruling 2 for T94n.2

Revised <date> (clock 2026-12-03T17:53:07Z) under the coordinator's ruling 2 for T94n.2 (`docs/planning/work/_coordinator/2026-12-03-T94n.2-ruling-2.txt`, SHA256 `aac5778ac1a33c11db49e359d6d1924f62b7f7bb862bfb6b29445149ea1d1c5e`), with ruling 1 for T94n.2 (SHA256 `0f08967b08d9a97114dbc4bacd106d6e58a6e476a5fa0ff9b295bfb566dc4e6c`) and review 1 (`inserts/T94n.2/review-1.md`, SHA256 `509a371e8d75af0eeec987ea53307070b5f560c57ec82b602df386041c763b67`). Each was hashed before it was read. The revision starts from the applied drafts, which match `round-2/`: contract `ade7567b…`, ledger lines `3d9da892…`, notes `afc2427d…`.

### 13.1 The three blocking findings, checked at cadf25dc and against T94n's contract

Each is written in `sdk` alone, so none stops the draft.

1. **The recorder's window.**
   - **The order.** The kernel's resume calls `b.resumer.resume` (`kernel.ts:2970–2975`), whose `gate.recover` runs inside it (`effects/src/resume.ts:684–693`). It calls `b.approvals(run, w)` only afterwards (:3020).
   - **The recorder.** T94n's recovery-only recorder files under `redecided` only while `recover` runs (T94n's contract :233 at 1c6da9af). So a permit the binding's `gate.answer` re-decides would go unfiled, and the command would carry no authorization. The guard then refuses it `absent` (`authority/src/point.ts:507–510`).
   - **The form.** The recorder's window is widened over the binding's answers in `composed-run.ts` (about 10), with a mutant (about 15).
   - **In the contract:** deliverable 1's case, AC1, and the invariants' "no command dispatched without its authorization".
2. **The pre-check's checks.**
   - **The egress ask's place.** `runEgress`'s `record` scopes an egress ask's drafts to its origin command's ordinal (`run-egress.ts:136–139`), after that command dispatched (:132–143). The effect is therefore not `pending_approval`, and the pre-check reads the dispatched origin instead.
   - **The other checks.** Two are added: the run has no terminal record, and the submission names the binding the stage recorded (`authority/src/stage.ts:459–462`). Both read from the record in `composed-engine.ts`.
   - **The cases:** a terminal run, a stale binding, another run's approval and a resolved one, each with no `ledger.run.resumed` and an unchanged head, and the pre-check mutant.
   - **In the contract:** deliverable 3, AC3, and the invariants.
3. **Stage B on the resumed egress path.**
   - **The gap.** `watch` (`run-egress.ts:111–127`) is armed only by `record` (:147–149), so a resumed build has no watcher for an ask recorded before the stop.
   - **The form.** The binding, once it has committed an approved egress answer, calls the build's own `issue` (`uses.issue(approval, false)`, `composed-run.ts:1079`) and `push` (`broker.push()`, :1080) before it returns its count. It has a watcher-only mutant.
   - **In the contract:** deliverable 3's egress case and AC3.

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 1: at a0f2dfa6 the kernel's resume call is `kernel.ts:2971–2974`, the build's `issue` and `push` are `composed-run.ts:1125–1126`, and T94n's recorder is `recovering`, :1149–1165, set only at :1567–1572 (ADR-335 decision 6), not its contract's :233. The window's widening is about 5, one setting beside `admittedAt`'s.*

### 13.2 The cut (ruling 2 for T94n.2, point 2)

**What moves.** D-T94c-1 with D-T89-5's takeover clause moves to T94n.8.

**In the contract:**
- **Numbering is kept.** Deliverable 6 and AC6 read "Moved to T94n.8", as T94f's contract kept its moved deliverable 6, so no later number or cross-reference moves.
- **Deliverable 6's design is removed:** its case, its two mutants and its AC.
- **The Goal** names the move under "The cut, taken before review".
- **The window statement** drops deliverable 6's sentence.
- **The census** reads "Deliverables 2 to 5".
- **Deliverable 9 and AC9** say D-T94c-1 and D-T89-5 are not flipped.
- **Out of scope** gives them to T94n.8.
- **The Load list** drops what served only D-T94c-1: T94c's and T94f's contracts, ADR-285, ADR-301 decision 10, the completion gate's pairing, and the chain notes for T89 and T94c.
- **Notes:** the size, the checkpoint, the cut and "Ruled" are re-figured.

**In the ledger lines:**
- the chain row, the Plan extensions line and the PHASE LOG line say the item moved;
- the PHASE LOG's close no longer flips D-T94c-1 or D-T89-5;
- T94f's amendment note (§ 4.4) re-points D-T94c-1 to T94n.8, through T94n.2 and this ruling;
- the D-T94-1, D-T94c-1 and D-T89-5 notes name T94n.8 as the receiver by this ruling, repeating no earlier note (the rows' notes of 2026-12-01 name only T94n);
- § 7 has "For T94n.8's drafter": the item, its design base, its size, and what it runs over.

### 13.3 The advisory findings (ruling 2 for T94n.2, point 3)

- **Finding 6's reading** is applied as review 1 gives it. The contract adds, in deliverable 1 and AC11, that the worker confirms the patch with `pnpm api` and `pnpm semver` and stops if they size more than a patch.
- **Brought into line with findings 7d and 7e:**
  - AC10's "F7's `ledger_unavailable`" now reads "F7's approval that no answer resolves";
  - the Plan extensions line's "refused `ledger_unavailable`" now reads "cannot be answered";
  - AC5 names the T84 gate's own case.
- **The Load list** gains `run-egress.ts`, `runEgress`'s binding with its `issue`, and the point's guard.

### 13.4 The size, re-priced by deliverable

| deliverable | earlier | 1.7 times |
|---|---|---|
| 1 F3 (with the recorder's window and its mutant, 25) | 158 | 269 |
| 2 F6 and the restart dispatch | 140 | 238 |
| 3 the write form and F7 (with the pre-check's checks and cases, and stage B's issue with its mutant, 60) | 282 | 479 |
| 4 the ordinal case | 60 | 102 |
| 5 the recovery operations (with the T84 gate's case, 25) | 300 | 510 |
| 6 D-T94c-1 (moved to T94n.8) | 0 | 0 |
| 7–9 shared | 20 | 34 |
| **total** | **960** | **1,632** |

**By file:**

| file | earlier | 1.7 times |
|---|---|---|
| `effects` src | 12 | 20 |
| `effects` tests and fixture | 50 | 85 |
| `sdk` src | 218 | 371 |
| `sdk` cases | 650 | 1,105 |
| `sdk` support | 25 | 42 |
| scan | 5 | 9 |

**The checkpoint** comes after deliverable 1, deliverable 3 and deliverable 5's parked cancel. The parked cancel's share is about 193: 168 earlier, plus the T84 gate's case.
- That is about 633 at the earlier prices, about 1,076 at 1.7 times.
- The stop-past figure is 1,750 × 633 / 960, about 1,154.
- The rest is about 327.

**Against the read budget.** The middle at 1.7 times (1,632) is under about 1,750, and no conditional cut is left. At the landed ratios (0.92 to 1.78) the ticket lands near 883 to 1,709.

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 8: superseded by § 14.8.*

### 13.5 The PHASE LOG line

1,724 bytes (UTF-8, newline excluded) with its placeholders, and about 1,729 when filled in T94n's committed form. That is under 2 KiB.

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 7: see § 14.7.*

### 13.6 Points for the coordinator

1. **T94f's amendment note and the D-T94c-1 and D-T89-5 notes name T94n.8,** a planned unit not yet inserted, "planned at chain row 95n". T94n.8's own insert should confirm the rows when it lands.
2. **The kept numbering** (deliverable 6 and AC6 marked "Moved to T94n.8") follows T94f's precedent. If removing them outright is preferred, deliverables 7 to 9 and AC7 to AC11 renumber, and so do their cross-references.

### 13.7 The validator dry run

**The copy.** A fresh `git archive 1c6da9af` copy in the scratch directory. Onto it were applied:
- T94n.1's and T94n.1a's round-3 stubs: their contracts and chain rows;
- this revision's contract and chain row;
- the Plan extensions line;
- the CURRENT STATE edit and the PHASE LOG line;
- all five amendment notes, each checked at its contract's end;
- the five DEFERRALS notes.

**The run.** `check-build-memory.sh <copy> --json <scratch>`, in tree mode, in the foreground, with `TMPDIR` in scratch and a `mktemp` shim first on `PATH`.

**The result:** exit 0, no violations, 76 warnings: the 72 accepted lines, all seen, and the 4 expected:
- `reqindex` for 095n_T94n.2;
- `reqindex` for T94n.1's stub and T94n.1a's stub;
- `nextTicket` (`'T94n.2' is not the lowest chain row that has not landed ('T94n'…)`, from the copy alone).

No other warning appeared. The filled PHASE LOG line in the copy measured 1,729 bytes. The run was repeated once after the last edit, with the same result, and the copy and the scratch directory were deleted.

*Corrected <date> (clock 2026-12-04T06:16:19Z), by ruling 3 for T94n.2, point 9: see § 14.10.*

## 14. The revision under ruling 3 for T94n.2

Revised <date> (clock 2026-12-04T06:16:19Z) under the coordinator's ruling 3 for T94n.2 (`docs/planning/work/_coordinator/2026-12-04-T94n.2-ruling-3.txt`, SHA256 `80c486c048cfd54d936831cdf47b70ddb6e5d52ebfd362fa215c97db249e7035`), with START and rulings 1 and 2 for T94n.2. Its hash was checked before it was read. The revision starts from this directory's working files, which match `round-3/`. Every cite in the contract, the ledger lines and these notes was re-read at a0f2dfa6, T94n.1b's close (PR #146), one file at a time with `git show a0f2dfa6:<path>`.

### 14.1 The re-cites that changed a claim (point 1)

1. **The kill support** is `recovery-support.ts` (`crashedAt` :158–175, `settleOf` :177–183, `markerOf` :185–191, `holding` :193–194; ADR-336 decision 1), not `composed-support.ts`. Round 3's ":134" claim is gone. `composed-support.ts` gives only `CHECK` (:61).
2. **A deny through T94n's table fails for a step the table cannot rebuild.**
   - The table (`recoveryActions`, `run-takeover.ts:213–236`) holds only the steps `rebuild` makes: materialise, the test command, and a built-in `write` or `edit` (`composed-run.ts:1489–1523`; `run-tools.ts:879`). Its `propose` throws `recovery_unsupported` for any other (ADR-335 decision 3).
   - `gate.answer` evaluates `propose` before it authorizes (`effects/src/gate.ts:1357`).
   - So round 3's "a deny settles `denied`" through the table fails for a `shell` call, the tool of the landed F7 pin.
   - **Fixed.** The binding answers a deny through `run-waits.ts`' `answer` (:78–100), which presents the call by its proposing step and never dispatches, as the binding already answers `resumeApprovals`' system denials (`composed-run.ts:1722–1727`). An approve goes through the table.
3. **An approve whose step the table does not hold.**
   - Round 3 read every approved call as dispatched. For such a step the table's `propose` throws inside the binding, after the port's resume has returned and before any marker. So the kernel's catch answers it `suspended` `crashed` with the lease released (`kernel.ts:3027–3029`). It is not the port's `resume_refused`, since ADR-335 decision 8's catch covers only the hand-over.
   - **Fixed.** Deliverable 1 states it, marked for REC.2. F7's held approve for such a step is refused `recovery_unsupported` before the mediator commits it, the run exits `awaiting_decision` again, and the reply is `unavailable`. Deliverable 3 adds the table-refusal case (about 15) and the deny case with its through-the-table mutant (about 45).
4. **The probe** (ADR-337 decision 6; K1:375). Round 3's deliverable 1 killed its run at the answer's commit, and its parked cancel stopped at the ask, with no dispatch named before either. A resumed `any` run with no probe report ends its first command-path call under `sandbox.probe_none` (`kernel.ts:1931–1933`; `composed-takeover-cases.test.ts:83–102`). **Fixed:** every resumed case's set-up dispatches a command before its kill or stop (§ 14.3).
5. **The lapse-form kill** and its `lease_expired` takeover are ADR-336 decision 1's, not decision 3's.

Every other cite moved lines only. The contract's Load lists them at a0f2dfa6.

### 14.2 The seam (point 2)

- **`composed-run.ts`** (T94n's, T94n.1's and T94n.1a's). It changes:
  - the binding's `approvals` (:1703–1730);
  - the recorder's window (`recovering`, :1152, also set while the binding answers);
  - the cancel's gate wrap over the hook (:1592–1614) and a cancel member on the internal `BuiltRun` (:366–378);
  - the operations on the internal `StartedRun` (:357–364).

  Nothing else of theirs changes: `admittedAt` (:1552–1578), `closed` (:1580–1586), `finish` (:1623–1665), the port and its catch (:1666–1689), the rebuild (:1489–1532), `handOver` (:1166–1238), the recorder's wrap (:1149–1165) and `keptTurn` (:2066–2075).
- **`composed-resume.ts`.** `resumeRun` (:59–203) gains the held answer and the cancel as internal options. The cancel leaves after `buildRun` (:157–187), at :188–189. Every other path is unchanged.
- **Unchanged:**
  - `run-takeover.ts`, `run-broker.ts`, `run-model.ts`, `run-flow.ts`, `run-parts.ts` and `run-tools.ts`;
  - `roles.ts` (T94n.1b's);
  - `recovery-support.ts`, `composed-support.ts`, `engine-support.ts` and `engine-access.test.ts`.
- **`TESTS` entries** follow T94n.1b's last (`live-safety.test.ts:227`).

### 14.3 Each resumed case's kill or stop point and probe (point 3)

| case | kill or stop point | probe report at it |
|---|---|---|
| D1, the composed case | killed at the asking call's dispatch-marker group (`markerOf`), after a granted `CHECK` | yes, from the `CHECK` |
| D2, the ask and the restart dispatch | lapse-form kill inside the second model call (`second()`'s form), after a granted `CHECK` | yes |
| D3, F7's answer, deny, refusals and table refusal | host-stopped (`evicted`) at the ask's wait (`kernel.ts:2098`), after a granted `CHECK` | yes |
| D3, the egress case | killed inside the next model call, after the command settled | yes, from that command |
| D4, the ordinal case | killed inside a later model call, after two steps' commands | yes |
| D5, the parked cancel | host-stopped at the ask's wait, after a settled command. The cancel dispatches nothing | yes |
| D5, the T84 case | refused before any takeover | not needed |
| D5, the compensation and the attest | any kill at a dispatched command's settle group (`settleOf`) | yes |

### 14.4 The window (point 4)

The `kernel` lines are unchanged at a0f2dfa6:
- the `finish` close commits at :1738 and sets `last` and `proposed` at :1739–1740;
- the dispatch resets both at :2179–2181;
- the ask (`awaited`, :2084–2147) runs after the reset.

Each point in § 14.3 is outside the window: a kill inside a model call precedes any close, and a marker, ask or settle point follows the reset. No case host-stops a run during a model call, where a `finish` in an interrupt's drain closes its step with calls proposed (:1721; ADR-330). The contract's deliverable 8 states this by case.

### 14.5 The ADR numbers (point 5)

- This ticket's ADR is expected at ADR-339 (AC10; ledger lines § 2 and § 7).
- The stop rule's range reads ADR-296 to ADR-338, and the seam's ADR-335 to ADR-338.
- Each cited decision was re-read at a0f2dfa6:
  - ADR-335 decisions 1 to 4 and 6 to 9;
  - ADR-336 decisions 1, 3, 5 and 7;
  - ADR-337 decisions 4 to 6 and 8;
  - ADR-338 decisions 1 and 9.

### 14.6 The rows (point 6)

DEFERRALS was read at a0f2dfa6.
- **D-T94j-1, D-T94c-1, D-T89-5 and D-T94h-3** are unchanged, so their notes stand. D-T94c-1's and D-T89-5's name T94n.8, as ruling 2 set them.
- **D-T94-1** has new notes from T94n.1a and T94n.1b, neither naming T94n.2's items. Its note adds the re-cite.
- **D-T63-3 and D-T78-4** carry T94n's close notes, which leave them OPEN for T94n.2's items, so they take nothing at insert.
- **D-T94n-1** (:530) takes a close note on reading (7), which also names reading (3)'s `crashed` answer in the binding.
- **D-T94n-2, D-T94n.1-1 and D-T94n.1b-1** (:531–533) take nothing. D-T94m.2-1 is DONE.
- No note repeats an insert or close note of T94n to T94n.1b.

### 14.7 The ledger records (point 7)

- **The chain row** goes after T94n.1b's (manifest :212) and before row 96 (:213).
- **The Plan extensions line** follows T94n.1b's (:3217), the twenty-seventh insert, with ADR-339 expected.
- **CURRENT STATE** reads `nextTicket: T94n.2` and `updatedAt`.
- **Amendment notes.** The two new ones are T94n's (:406) and T94n.1's (:255). D-T94c-1 is re-pointed to T94n.8.
- **The PHASE LOG line** has base a0f2dfa and chain tip `stevenvitali/heniochos-spec1-t94n-1b`. It is 2,038 bytes (UTF-8, newline excluded) with its placeholders, and 2,035 filled with a 10-character date and a 1-digit round count, under 2,048.

### 14.8 The size (point 8)

| deliverable | earlier | 1.7 times | ruling 3's change |
|---|---|---|---|
| 1 F3 | 162 | 275 | +5 deny's path, +4 probe set-up, −5 window |
| 2 F6 and the restart dispatch | 118 | 201 | −22 dispatch on the same run |
| 3 the write form and F7 | 350 | 595 | +8 held approve's check, +15 table refusal, +45 deny and mutant |
| 4 the ordinal case | 60 | 102 | — |
| 5 the recovery operations | 290 | 493 | −10 the cancel's form reusing `closed` |
| 6 moved to T94n.8 | 0 | 0 | — |
| 7–9 shared | 20 | 34 | — |
| **total** | **1,000** | **1,700** | +40 from 960 |

**By file:**
- `effects` src: 12 and 20;
- `effects` tests: 50 and 85;
- `sdk` src: 216 and 367;
- `sdk` cases: 692 and 1,176;
- support: 25 and 42;
- scan: 5 and 9.

**The checkpoint:**
- D1 + D3 + the parked cancel (183) = 695, about 1,182 at 1.7 times;
- the stop-past figure is 1,750 × 695 / 1,000, about 1,216;
- the rest is 305.

**The landed ratios** (1.59, 1.78, 1.85, 1.03, 1.03 and 1.13) give about 1,030 to 1,850. The middle at 1.7 times, 1,700, is under about 1,750, so the draft goes on.

### 14.9 Points for the coordinator

1. **The margin is about 50.** At the highest landed ratio (1.85) the ticket passes the budget. The candidate cuts are deliverable 4 (60, 102 at 1.7 times) or the compensation and attest with its binding (92, 156).
2. **The deny's path and the table's refusal** are design changes made under point 1, not line moves. A review should check them: the waits' answer for a deny; `crashed` for an answered approve of a step the table does not hold; and F7's refusal before commit.
3. **REC.2.** Both answers for an unrebuildable approve are marked for REC.2. D-T94n-1's close note points at them.

### 14.10 The validator dry run (point 9)

**The copy** was a fresh `git archive a0f2dfa6` copy in the scratch directory, with no stubs, since T94n.1 to T94n.1b have landed. Onto it were applied:
- this revision's contract;
- its chain row after T94n.1b's;
- the Plan extensions line at the manifest's end;
- the CURRENT STATE edit (`nextTicket: T94n.2`, `updatedAt`);
- the PHASE LOG line after T94n.1b's `done` line, which measured 2,035 bytes there;
- all seven amendment notes, each at its contract's end;
- the five DEFERRALS notes.

The script split the ledger lines only on `## <n>. ` headers. Placeholders were filled with a clock stamp, a 10-character date for the PHASE LOG and `1`.

**The run.** `check-build-memory.sh <copy> --json <scratch>`, run once, in tree mode, in the foreground, with `TMPDIR` in scratch and a `mktemp` shim first on `PATH`.

**The result:**
- exit 0, with 0 violations and 76 warnings;
- all 75 lines of `BUILD/tools/accepted-warnings.txt` were seen;
- the one new line is this insert's `reqindex` line (ledger lines § 6);
- there is no `nextTicket` warning.

These notes are not part of the copy, so recording the result here changes nothing the run checked. The copy and the scratch directory were deleted afterwards.
