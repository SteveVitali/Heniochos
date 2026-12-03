# T94m.2 — drafter's notes

Drafted by the T94m.2 insert drafter (Claude Code, claude-opus-5-5, xhigh), under the coordinator's START `docs/planning/work/_coordinator/2026-12-02-T94m.2-drafter-start.txt` (SHA256 `2b60d523b3f22e874af6f355eef75308eff6549376d6f00795236256a02f0bdf`), at 831aefef, whose code is 179c4f0's (`git diff --stat 179c4f0 831aefef -- packages tooling docs/adr` is empty). Phase 3 only.

## 1. Inputs, re-hashed

Every file START pins re-hashed equal before it was read (the operator's answers, which it does not pin, are `0008b1e7…45f4`, ruling 5's pin): T94m's round-5 and round-4 drafts, the T94n split's `plan.md` and `carries.md`, rulings 2 to 7 for T94m, T94m.1's round-2 contract, and the chain notes (`e246d877…d00`). The committed `docs/planning/reviews/2026-12-02_insert-T94m/notes.md` equals round-5's (`73b75970…fdad2`), so § 15 is read at a committed copy.

**Read whole:** T94m's committed contract (`93c8b0e9…fb04`), its README, reviews 1 to 3, and notes §§ 14 and 15; rulings 2 to 7; T94m's round-5 ledger lines; `kernel.ts` at every region the contract cites; `run-broker.ts`; `run-model.ts` to :300; the broker's and the client's cited regions; `budget/guard.ts` :1–40, :145–195, :400–445, :660–1260; `run-budget.ts` :56–92; the tests named in Load at their cited lines; the rows D-T59-5, D-T94h-1, D-T94-1 and D-T94l.1-1, with every dated note (D-T59-5's and D-T94-1's last parts after the drafts, changing nothing), and D-T59-2.

**Read with long lines cut:** ADR-210 and ADR-311 at 5,000 characters a line, ADR-225 at 2,200, ADR-318, ADR-326 and ADR-327 at the printed window (ADR-327 to 7,000 bytes, ADR-326 to 15,500, which end past each cited decision), and the split's plan at 1,500 to 1,800.

**Read in part:** D-T94j-2, D-T94j-1 and D-T65-1 to -5 (searched, or their last parts); ADR-302 (decisions 1 to 10), ADR-305 (8, 9, 12 to 14), ADR-307 (10, 13, 14), ADR-260 (3), ADR-261 (to decision 5), ADR-211 (decisions 1 to 6), ADR-323 (6 to 12), ADR-322 (searched); the chain-notes sections START lists; T94m.1's round-2 draft and `carries.md`, searched; T94l.1's contract, :255–400; `00_MANIFEST.md` at the sections START lists.

**Not opened:** the earlier rulings T94m's contract cites (ruling 0 for T94j, worker ruling 2 for T94h, ruling 0 for T94m, worker ruling 1 for T94d). START names them only through § 14.3, which says what each settles, and this draft takes that; the pre-review revision opens each. I hashed four of them to confirm the pins; they equal T94m's contract's where it gives one.

## 2. The choices

1. **The member is `KernelRunHandle.interrupt(turn: number): void`.** A synchronous, never-throwing member matches `stop(s): void` beside it (`kernel.ts:411`), and the broker's event is fire-and-forget (`client.ts:565–572`). It takes the turn because the event is posted asynchronously.
2. **Stale events are held off by the control's open turn and a signal per turn,** not by one run-wide flag: a flag left set would cut the next turn's first call.
3. **The stop is drained, not thrown.** A `Stop` unwinds the drive and its `catch` ends or suspends the run (`kernel.ts:2527–2573`). An interrupted step instead returns, as the step deadline's does (:1690–1698), and the loop closes the turn at its boundary.
4. **The close is `awaiting_input`, no directive, then `reopen()`.** `reopen` is the kernel's own "a pending input opens the next turn for itself, else the loop continues" (:2254–2260), written for an escalation's close. No C0 kernel path waits idle for input, so with none pending the next turn is a `continue` one. Alternatives: waiting for input (no landed wake, and an unattended run would hold the sidecar's one slot), and ending the run (the ruling forbids it). No `src` reads a turn's outcome kind besides the kernel (grepped).
5. **`kernel.interrupt.applied` only for a stop made** (START's "no record or body claims an effect that did not happen").
6. **The batch's remaining calls go to the plane's `refused`.** Three forms were weighed: breaking out of the batch as a cancel does (:2105) leaves tool calls with no result, which `requestParts` renders as an unanswered `tool_use` (`assemble.ts:829–889`); executing them under a raised signal relies on the plane to honour it and records a tool stop for a call that never ran; `refused` is the plane's landed path for a begun call the kernel will not dispatch (`run-tools.ts:805–821`), and the kernel keeps its own `cancelled` outcome, which counts toward no guard. `refused`'s own `tool_error` outcome would count toward `maxIdenticalToolErrors` and could end the run at three.
7. **The precedence's predicate is the abort terminal with a cancel or host stop pending,** not only `fired`, so a refused call whose error lands in the drain, and an interrupt's cut (§ 10), keep their verdict.
8. **The completion gate is not cut.** Its `beforeFinish` runs the validator's command, and a half-run gate would be a decision from a cut check. It keeps the run's signal.
9. **The push is not awaited in the wrap** (worker ruling 1 for T94d, point 1, by § 14.3), but in `named`, beside T94l.1's hook.
10. **A refused model-placement push ends nothing.** Failing the request there would turn REQ-SEC-418's typed transport error into `model.record_refused`. The broker refuses `turn` only where no request of the placement can pass.
11. **The composed model cases use INJ-10w's form,** so it is deterministic: the third refusal's event is posted before its record (`broker.ts:368`, then the batch), so the in-flight call is always cut.

## 3. The binding table

| row or id | clause | here | evidence |
|---|---|---|---|
| D-T59-5 | the client's `turn` | deliverable 3 | `client.ts:378, :716–718`, no caller at 179c4f0 (grepped) |
| D-T59-5 | `interrupt` to the kernel's turn interrupt | deliverables 1 and 4 | `client.ts:295–301, :565–572`; `kernel.ts:409–412` |
| D-T59-5 | `leases`, `estimate`, `renew` | T94m's | T94m's contract |
| D-T59-5 | a resumed run; the credential handle and REQ-SEC-521; `BROKER_CASES` | T94n; T94n.4; T97 | its notes |
| D-T94h-1 | T94m's clause, the in-flight stop | deliverables 2 and 5 | ADR-311 decision 14; `engine-access.test.ts:199–213` |
| D-T94h-1 | the receipt, the recovery operations, the fence record | T94n.2, T94n.1, T94n.3 | the split's `carries.md` |
| REQ-SEC-413 | counted per participant and turn; the third interrupts | deliverables 3 and 4, bound on a fresh run | spec:2159; `broker.ts:357–370` |
| REQ-SEC-413 | the lease gate, the 2 s wait, the 403, the overshoot | T94m's | T94m's deliverables 1 to 4 |
| REQ-KRN-122 | each cancellation step recorded | bound, unchanged; the interrupt uses the same stops | spec:3014; `kernel.ts:1686, :1923` |
| REQ-KRN-415 | one outcome per proposed call | bound by the batch rule | spec:2819 |
| REQ-KRN-114 | unpriced spend | bound for the precedence's reading | spec:3007; K1:775 |
| REQ-DX-110 | T94's part | stamped as a part (form A) | spec:4472 |
| ADR-318 decision 9 | the cases to re-run | deliverable 5 | its three cases |
| D-T59-2, D-T65-1 | the LV-10 legs | noted at close, stay OPEN | T105 |
| D-T94-1 | T94's items | noted, no flip | T94o closes it |

## 4. What the code settled against § 15

1. **A step's own refused model call never reaches a third refusal** (a summariser's can, under a `not-enforced` `cost_usd`: § 11). Under an enforced `cost_usd` T94m's finding holds (`failed/budget_unpriced`). Under a `not-enforced` one, the 403's `permission_error` is absent from `errorTypes` (`dialects.ts:139`), a present provider type never falls back to the status (:228–234), so the class is `unknown`; `errorFact` retries only a listed class (`table.ts:158–165`), and `default@1` lists `rate_limited`, `overloaded`, `transport` and `timeout` (`profiles.ts:57`). The first ends `failed/model_error`. Reviews 1 to 3 of T94m did not meet this, since § 15.2's `not-enforced` case was not built.
2. **The decided record carries no turn** (`contracts/src/sources/egress.ts:237–239`), so § 15.2's "which the decided record and the interrupt event name" holds for the event only.
3. **An interrupt in a multi-call batch would leave unanswered calls** (choice 6).
4. **Two landed cases drain a held call** and change with the precedence (`engine-access.test.ts:215–238`; `composed-engine.test.ts:154–189`). `engineWorld` over the same world starts a sweep that resumes a suspended run.
5. **`lateHandle`** (`composed-engine.ts:252–264`) builds a `KernelRunHandle` literal, so the member must be added there.
6. **`load` on a held placement keeps its turn and counts** (`broker.ts:858, :883–892`), so T94j.1's `push` mid-dispatch does not reset them.
7. **The guard's cost counter omits an unpriced charge** (`guard.ts:435–439`), so after a resumed host stop the ceiling rests on the account's money (`run-budget.ts:79–86`).

## 5. The seams

- **T94m:** the late slot joins T94m's `renew` in the same client deps object; the policy option, the refused fixture and the transport are T94m's. T94m's close runs ahead of the first group that ends the drive; an interrupted turn's close is not one, so no lease is closed by it. The registered entries are 42 after T94m and stay 42.
- **T94m.1:** none in code. It registers `contracts` sources and changes `keystore` and `ledger`; this ticket touches none of them.
- **T94n:** § 8 of the ledger lines.
- **T94n.5:** T94m.2 pushes no turn for an MCP placement; T94n.5 pushes it, since its placement's life spans turns. That settles the point § 15.8 left to the two drafters.

## 6. The size, by file

The contract's Notes hold the table: about 1,085 at the middle (about 920 to 1,430), re-priced from about 915 (§ 10) and about 1,055 (§ 11). Against § 15.7's 620: five more `kernel` cases (the tool call, nothing in flight, bounded, the unchanged verdicts, the interrupt fail closed), about 210; the batch, the boundary and the summary in source, about 45; a second composed model case, a third mutant, the `exec` case's mutant, the host stop and the two drain cases, about 180. By deliverable: 1, 368; 2, 144; 3, 60; 4, 435; 5, 75; 6 and 7, 5.

## 7. Points for the coordinator (as first returned; ruling 0 settled each, § 10)

1. **INJ-10w's form** (§ 4 item 1): the composed cases run under the enforced default, and T105's contract takes note 5.1, with D-T59-2's 6.2. T105 names neither T94m nor T94m.2; drop both if the coordinator prefers D-T59-2 alone.
2. **The precedence for an interrupt** let the run continue past an `unpriced` aborted call under an enforced `cost_usd`, where K1:775 and REQ-KRN-114 end it. Ruled out: recorded for REC.2, and not taken for the interrupt.
3. **The turn that follows with no input pending** is a `continue` turn (choice 4).
4. **The two landed drain cases, `lateHandle` and `kernel/README.md`** join the change list.
5. **The suspended lease:** an in-flight host stop now suspends, so T94m's one case left reserved is reached by a drain (T94n's note).
6. **The ADR numbers** are the next two free at T94m.1's close; its draft takes two after ADR-328.

## 8. The first draft's dry run, and the lengths (superseded by § 10's)

One run of `check-build-memory.sh`, in the foreground, on a fresh `git archive 831aefef` copy under the scratch directory, with TMPDIR, `--json` and a `mktemp` shim (the template-less calls) inside it. Fills stamped 2026-12-02T22:14Z (`<base>` 831aefe, `<chainTip>` `stevenvitali/heniochos-spec1-t94m-1`, `<rounds>` `two`). The copy held a stub chain row and contract for T94m.1 after T94m's `95m` row, then this contract and row, the Plan extensions lines (a stub one for T94m.1), the PHASE LOG line, the CURRENT STATE edit (`nextTicket` T94m to T94m.2), note 5.1, and DEFERRALS notes 6.1 and 6.2.

**The result:** exit 0, 0 violations, 71 warnings: the 68 accepted lines, all present; this insert's `reqindex` line, byte-equal to ledger lines § 7; the stub's `reqindex` line; and `nextTicket 'T94m.2' is not the lowest chain row that has not landed ('T94m'; …)`. No other.

**After the run,** four wording edits were made, none to a heading, an id, a table's shape or a metadata line: three in the contract (the turn signal's join; the unchanged verdicts; the `exec` case's decided record, with one line added under "What differs from § 15") and one in note 6.2 ("the coordinator's ruling 6 for T94m"). They were not re-run, under START's one-run rule; the review round's run covers them.

**The lengths** (`wc -c`'s count, without the newline): the PHASE LOG line, 1,441 bytes as written and 1,466 filled, under 2,048; the chain row 859; the Plan extensions line 2,957 as written and 2,970 filled; note 5.1 1,244; DEFERRALS notes 6.1 498 and 6.2 746, neither holding a `|`.

## 9. Host safety, writes and disclosures

- **Writes:** only `BUILD/inserts/T94m.2/` (the three files) and `scratchpad/T94m.2-draft/` (helper scripts, the archive copy, the shim, the validator's temp files), the latter deleted at the end. Oversized command outputs were saved by the harness in its own `tool-results` folder.
- **Commands:** `git` in the main checkout only: `show`, `ls-tree`, `grep`, `rev-parse`, `log`, `archive`, all against 831aefef, plus `diff --stat 5643d99a 179c4f0` over three packages and `diff --stat 179c4f0 831aefef` (to confirm no code moved; START names the first form only). No command ran in the build worktree. No network, build, test or install. Python ran as `python3 -I -B`.
- **The validator** was run with the copy as its working directory, through the skill's own script.
- **No `.env`, `local-only-docs/` or term-list file was opened.** No environment was printed. No agent, web or browser tool was used.

## 10. Revision 1 (the coordinator's ruling 0 for T94m.2)

Revised from 2026-12-02T22:19Z at 831aefef, under `docs/planning/work/_coordinator/2026-12-02-T94m.2-ruling-0.txt` (SHA256 `51d4c9b1547cfa3b655e1bbfc39e6def6116c9ed23824223ed99e3b7900a280b`, re-hashed equal first). The drafts as first returned are in `round-0/`, read-only (`795050b7…1a1a`, `338c31dc…31c2`, `81409eac…f7f7`).

### 10.1 What changed

1. **The interrupt fails closed** (point 1). The precedence needs a cancel or a host stop pending. An attempt only an interrupt cut keeps its `budget_unpriced` verdict, and `guarded`'s existing `before` parameter (`kernel.ts:1233–1250`) puts `kernel.interrupt.applied` in the terminal's group, so the interrupt is recorded first. The step stays open in that group, as it does today when a verdict ends a run in `attempted`. A lost lease's driver stop (`kernel.ts:2867–2870`) also sets `halt`, and the predicate leaves it out (review 1, finding 1).
2. **Two composed model cases** replace one: fail closed under the enforced default, and interrupted then counted afresh under `not-enforced`. The second's turn 2 ends `failed/model_error` on the kernel's own first refused call, so that end needs no case of its own (no landed case shows it for a broker's refusal; `kernel.test.ts:302–306` shows the row for class `auth`).
3. **The mutants:** `interrupt` unbound, `cancel` in its place and the verdict set aside fail the first; `turn` at the first opening only fails the second. The verdict mutant is a source mutation.
4. **The bound** (point 2), deliverable 1, with a kernel case of three rows.
5. **The landed cases' before and after** (point 3's point 4), deliverable 5's table.
6. **The wording** (point 5): the precedence is "recorded for REC.2, and not taken for the interrupt" wherever it is named, in all three files.

### 10.2 The next turn's bound: the evidence

- **`reopen` is landed** (`kernel.ts:2254–2260`), used after an escalation's close (:2488–2492, :2511–2515); `completion.test.ts:248–272` shows an `awaiting_input` close with no input followed by another turn. A `continue` turn after a closed one with nothing pending is also landed (:2516–2519; `kernel.test.ts:544`).
- **Not self-feeding.** A turn's opening interrupts nothing; the broker's event needs a third refusal, each of which follows a model request or a dispatch the guard admitted.
- **Finite, and not reset by a turn.** `admit({kind: "turn"})` resets `turnStart` only (`guard.ts:938–941`). `steps`, `model_calls`, `total_tokens` and `tool_calls` are run-wide counters, and `C0_FINITE_DIMENSIONS` (:104–113) refuses each as `not-enforced` (:332–336; the kernel's admission too, `kernel/src/admission.ts:105`). A `cancelled` outcome still adds a tool call (:1114).
- **The one path with no unit** is a host calling the member before a turn's first step. It takes one call a turn, and the no-progress window ends it. `ledger_events` is not a ceiling at C0 (:337–343), so within that window the records such a host causes are bounded by its calls only. **No unbounded loop was found; no stop.**

### 10.3 The validator dry run, and the lengths (superseded by § 11's)

Re-run after the last edit to the contract and the ledger lines, once, in the foreground, on a fresh `git archive 831aefef` copy with the same discipline and stub. Fills stamped 2026-12-02T22:23:00Z. **The result:** exit 0, 0 violations, 71 warnings: the 68 accepted lines, all present; this insert's `reqindex` line; the stub's; and the `nextTicket` line. No other. Only these notes were edited after it.

**The lengths:** the PHASE LOG line 1,515 bytes as written and 1,540 filled, under 2,048; the chain row 941; the Plan extensions line 3,519 as written and 3,532 filled; note 5.1 1,504; DEFERRALS notes 6.1 498 and 6.2 1,134, neither holding a `|`.

### 10.4 Stops, writes and disclosures

**Stops:** none. **Not applied as written:** none of ruling 0's points. **Writes:** `inserts/T94m.2/` (the three files and `round-0/`) and `scratchpad/T94m.2-draft/`, deleted at the end. The file `drafter-return.md` there is the coordinator's.

## 11. Revision 2 (the coordinator's ruling 1 for T94m.2, with review round 1)

Revised from 2026-12-02T22:40Z at 831aefef, under `docs/planning/work/_coordinator/2026-12-02-T94m.2-ruling-1.txt` (SHA256 `bc252b38e5714b702653c0fbcda9eb41ceb93d221904fd51dd06aba7c1a49403`) and `review-1.md` (SHA256 `3d0d17d97be6bf52944e307fcea042eaa8c015fbdb9b8b283ab0f4244719ffd0`), each re-hashed equal before it was read, and read whole. The drafts before it are the coordinator's `round-1/`.

### 11.1 The replacements

All 29 applied word for word, in the review's order, each old string occurring exactly once at its turn: B1, B2a to B2c, B3a, B3b, B4a to B4c, A5 to A12, A13a to A13d, L:B4d to L:B4g, N:1 to N:4. None modified, none left.

**Added beside them,** to carry them through: the summariser's bound and its case row (ruling 1, point 5); a summary's `finish` in the drain, by B2a's rule; the `openTurn`-only mutant in AC1 and the security table; A9's and A10's readings in the REC.2 row and AC9; the Load lines for `reenter`, `client.ts` and `transcript.ts`; ruling 1 and worker ruling 1 for T94d in Load; D-T94m.2-1.

### 11.2 Point 2: the landed hole

**Not fixed here; a row, D-T94m.2-1 (kind H, T94n.1), is drafted** in ledger lines 6.3. It is not the interrupt's path:
- **A step deadline** (:1690–1698) closes the step `error` and lets the strategy decide. Treating a drained `finish` as finished would dispatch its calls after the deadline, a landed behaviour changed; settling them undispatched needs a second call site, outside the interrupted turn's boundary.
- **A first-chunk or call deadline** (:1699–1751) retries, so its completed response is followed by the call sent again. The review names the step deadline and the host stop; this is a third, from the same read.
- **A host stop** (:1686–1688) throws `CANCEL` and unwinds the drive, where nothing may be proposed or decided (an `ask` would open an approval).
- **A resume whose open step's call completed** (:2370–2377) holds no response, so it has no calls to settle. A fourth.

One condition covers none of these but the interrupt, and each would cost its own path with two cases or more, over the 60 lines. No existing row covers them: DEFERRALS was searched for unanswered calls (D-T94g.1-1 is the denied call's, closed at T94j; D-T94j-1 an approval's).

### 11.3 Point 5: the summariser's bound

Deliverable 1's "What bounds" and the bounded case's third row. One compaction meets at most one refusal (`compaction.ts:183–185`). Each call takes `model_calls` and tokens at its bound (`kernel.ts:1503–1519`), never a step. At a ceiling the guard's `stop` answers `refused` with no call (:1514–1516), so no refusal, count or interrupt follows, and at `model_calls` the next step's call ends the run. Steps between compactions count in `steps`. Cost is no bound under `not-enforced`, and under an enforced ceiling the first refusal or cut ends the run. A strategy that only emits `compact` directives past the ceiling is bounded by the no-progress window, as before this ticket.

### 11.4 The four rulings, opened

Each re-hashed equal to its pin, then read whole. None changes a claim.

| ruling | what it settles here |
|---|---|
| ruling 0 for T94j (`b3de83d9…db83`) | point 4: a narrow additive `kernel` member, red first, sized by the gate, since `cancel` ends the run; the review checks it against `cancel`. Point 1: the turn's interrupt stays with REQ-SEC-413 (split by ruling 6 for T94m). Points 2 and 3 are T94m's, point 5 T94j.1's |
| worker ruling 2 for T94h (`bbb2251a…d157`) | point 3: the in-flight stop ends as the stop's kind says, "or rules otherwise with evidence", with the pinned case red first. It names a host-shutdown stop and a cancel only, as deliverable 2 now does. Its other points are T94n's, T94l's and T94h's |
| ruling 0 for T94m (`6b660430…c516`) | point 2: once `interrupt` is bound any third same-reason refusal interrupts the turn, so the cases that reach one are re-run (deliverable 5). Point 1 is the superseded split |
| worker ruling 1 for T94d (`9fb4e67b…c6cc`) | point 1: both wraps only observe, reorder nothing, add no record and change nothing the meter or the writer does; a wrap that needs a `kernel`, `model` or `budget` change stops. The push is a send beside the observation, unawaited, so it holds; the contract now cites the ruling itself. Point 2: a stop before the marker settles `abandoned` |

### 11.5 The size

About 1,085 at the middle (about 920 to 1,430; about 1,725 at 1.59), about 30 more: `kernel` source 4 (the kept turn, the drained `finish`), and 28 in its cases (the drained `finish`, the resumed turn, the summary row). Deliverable 1 is 368; the others are unchanged. The checkpoint's built part is about 610, and its threshold (about 925) and the conditional cut are unchanged.

### 11.6 The validator dry run, and the lengths

Re-run after the last edit to the contract and the ledger lines, once, in the foreground, on a fresh `git archive 831aefef` copy with the same discipline and stub, 6.3's row among the notes. Fills stamped 2026-12-02T22:42:44Z. **The result:** exit 0, 0 violations, 71 warnings: the 68 accepted lines, all present; this insert's `reqindex` line; the stub's; and the `nextTicket` line. No other. Only these notes were edited after it.

**The lengths:** the PHASE LOG line 1,548 bytes as written and 1,573 filled, under 2,048; the chain row 941; the Plan extensions line 3,767 as written and 3,780 filled; note 5.1 1,584; DEFERRALS notes 6.1 487 and 6.2 1,219, neither holding a `|`; 6.3's row 1,974.

### 11.7 Stops and writes

**Stops:** none. **Writes:** `inserts/T94m.2/` (the three files) and `scratchpad/T94m.2-draft/`, deleted at the end. `round-0/`, `round-1/`, `review-1.md` and the `drafter-return` files were not written.

## 12. Revision 3 (the coordinator's ruling 2 for T94m.2, the pre-review revision at 41e535a4)

Revised from 2026-12-03T01:28Z at 41e535a4 (T94m.1's close, PR #140; T94m's close d69178a5, PR #139), under `docs/planning/work/_coordinator/2026-12-03-T94m.2-ruling-2.txt` (SHA256 `2f0d2e45831dcfb03904587fe2f025b20a96f6fe83fe3a9b7f8b2bf30244d6d6`), re-hashed equal, then read whole. `round-3/` was made first; its three files equal `round-2/`'s (`4683e292…`, `3edb8b7e…`, `2478a365…`).

### 12.1 What was read

At 41e535a4, through `git show` and `git ls-tree` only: ADR-328 and ADR-329 whole; the chain notes' T94m and T94m.1 sections (`chain-notes.md`, SHA256 `aefe4a16…`, the ruling's); `git diff --stat 831aefef 41e535a4` and each changed file's hunks; `lease-support.ts` whole; `composed-lease.test.ts` (:1–135, :150–240, :377–407); `renewal.ts` whole; `guard.ts` (:280–316, :367–371, :470–474, :532–551, :766–806, :837–869, :950–1133, :1158–1160, :1255–1259, :1368–1388); `run-broker.ts` (:122–262, :352, :374–378, :422–500); `composed-run.ts` (:297–318, :412–472, :496–528, :580–598, :1406–1440, :1792–1817); `run-budget.ts` (:66–92); `composed-support.ts` (:306–323); `census.ts` (:132–134, :180–183); `census-world.ts` (:6–9, :290–294); `egress/src/broker.ts` (:352–372); `egress/test/broker-cases.ts` (:690–800); the DEFERRALS notes added between the two commits; every `docs/tickets/` line naming T94m.2 or T94m.3; the manifest's 95m rows and § Plan extensions' last lines; the LEDGER's CURRENT STATE and PHASE LOG :330–333; `docs/adr/`'s listing. Work files: the split's ruling 2 and `plan-r2.md` (§§ 2, 3 and 6, the table rows for T94n.1, T94n.4 and T94n.5, and every line naming T94n.1 or T94m.2), and `carries-r2.md`'s rows for D-T59-5, D-T94-1 and D-T94h-1.

### 12.2 The [T94m] marks, each replaced

Seven, by the round-2 line: :30, the reading point, now 41e535a4 with its versions (`sdk` 0.13.0, `kernel` 0.11.0, `model` 0.7.0, `budget` 0.4.1, `egress` 0.4.2, `contracts` 0.35.4, `keystore` 0.2.2, `ledger` 0.17.1; `kernel` 0.12.0 stands); :110, the broker-gone case, `composed-lease.test.ts:209–238`; :115, the first refusal's `budget_unpriced`, ADR-328 decision 10 and `composed-lease.test.ts:110–134`; :118, the fixture, now `leaseWorld`, `modelStub` and `startLeased` with `BuildOptions.modelPolicy` (`lease-support.ts:54–120`; ADR-328 decision 11); :124, the suspension interim, ADR-328 decisions 8 and 9 with `closingBefore` and `RunBroker.close("suspended")`; :139, the loopback stub, `lease-support.ts:54–72`; :142, the no-public-input case, `composed-lease.test.ts:388–404`. § Load names the rest the ruling lists: the lease frames on `heniochos/custody-sidecar@1` with their module-private `WeakMap` channel, `renewLease` in the guard's serial order, the `modelPolicy` check (`run-broker.ts:181–193`), and the interim. None is left.

**One design change came with :118.** Round 2 sized the "counted afresh" case's account beside "the short lease a renewal grants". The landed `sized` grants no lease smaller than the call (`renewal.ts:83–104`), and the guard's `remaining` subtracts the calls in flight (`guard.ts:768–800`). So that case now sets a finite `total_tokens` sized to fund two of the guard's reservations while each call's estimate passes a tenth of what remains: no lease is sized, no grant is asked, and each request is refused `budget_exhausted` with no lease (D-T94m-1 reading 6). The fail-closed case keeps T94m's `model_calls: 1`.

### 12.3 Re-cited and confirmed

Re-cited where T94m or T94m.1 moved them: `guard.ts` (every line, `meterCharge` now :280–296), `run-broker.ts` (`RunBroker` :124–178, the client deps :211–239, the model placement :185, `dispatch` :425–443, `settled` :444–453, `openPlacement` :454–474, `push` :479–493, `close` :495–499), `composed-run.ts` (`startRun` :412–471, the handle :452, `closingWith` :498–527, `named` and `runCalls` :583–596, `closingBefore` :1796–1817; the taken-over writer in ledger § 8, :1410–1438), `run-budget.ts` (:66–92), `composed-support.ts` (:306–322), `census.ts` (`REGISTERED`, 42 entries). Confirmed unchanged between the two commits: every `kernel`, `egress`, `context`, `run-model.ts`, `composed-engine.ts`, `run-tools.ts`, `census-world.ts` line cited, and every `contracts` line but `generated/types.ts`'s, whose `TurnOutcomeKind` is re-confirmed at :7419; `model/src/wire.ts` changed one line (:70), so :471–492 stands, and `dialects.ts` and `client.ts` did not change.

### 12.4 The cut (point 2)

**Moved to T94n.1:** deliverable 3's `exec` bullet (its form kept in `round-2/`, pinned), its refused-push-at-a-dispatch sentence, deliverable 4's `exec` case and mutant, and their lines in AC3 and AC4. **The interim** is stated in the Goal, deliverable 3, Out of scope, the `sdk` ADR (AC9), D-T59-5's new note (ledger 6.2) and T94m's contract note (ledger 5.2). **Kept:** the kernel's tool stop with its own case, the binding (it accepts an event naming any placement of the run whose turn the composition pushed, so T94n.1 adds no binding), and the census stand-in's `turn`: a refused model push ends nothing, but ruling 3 for T94m (point 6) settled it and `plan-r2.md` § 3 has T94n.1's push meet it.

### 12.5 The letters (point 3)

- D-T84-5's ports: T94m.1 → **T94m.3** (the Goal; Out of scope, with `095m_T94m.3__retention-ports-and-held-store.md`, D-T84-5's note at 41e535a4).
- D-T59-5: T94n.4 → **T94n.8** for the credential handle and the composed REQ-SEC-521 check, and **T94n.1** for the `exec` push (deliverable 8, AC8).
- D-T94h-1: "T94n.1 to T94n.3" → **T94n.2, T94n.3 and T94n.7** (`carries-r2.md`).
- A resumed run's push and binding: **T94n** (resume I, A4's open-turn push); an `exec` dispatch's push, fresh or resumed, T94n.1's.
- D-T94m.2-1: **T94n.1** stays, now "the hand-over and its rebuilds".
- T94n.4 (`checkSecretUse`) and T94n.5 (MCP egress) keep their letters; T94o keeps the docs page and the closes of REQ-DX-110 and D-T94-1. The held-orchestrator case (T94n.9) is not named here.
- The split's first `plan.md` pin is replaced by its ruling 2 and `plan-r2.md`.

### 12.6 The records (point 4)

The chain row after T94m.1's `95m` row; the Plan extensions line after T94m.1's; the PHASE LOG line after T94m.1's `done` line, base written `41e535a` as the log's other bases are (seven characters), chain tip `stevenvitali/heniochos-spec1-t94m-1`; CURRENT STATE `nextTicket` T95 → T94m.2 and `updatedAt` from 2026-12-03T01:15:58Z. ADR-330 and ADR-331: ADR-329 is the highest at 41e535a4. D-T94m.2-1 in full (6.4).

**The re-grep at 41e535a4** dropped every repeat: D-T59-2 already says (T94m's close) that its count and interrupt are T94m.2's, so 6.3 now carries only INJ-10w's composed form; D-T59-5 already names T94m.2 for `turn` and `interrupt`, so its note (6.2) says only the `exec` push's move; D-T94h-1 takes none. T97's and T104's notes of 2026-12-02 are on the estimate, T94's of 2026-12-03 on the custody facts. T94m's contract names T94m.2 for "the `exec` placement's turn" (:139), so it takes the new note 5.2. T94m.1's contract names T94m.2 only for the turn and the interrupt (:16, :173).

### 12.7 The size

Old prices: about 995 at the middle (about 845 to 1,310). At 1.7 times: about 1,690, under about 1,750, so nothing more is cut and there is no stop. By file and deliverable in the contract's Size. The cut removes about 95 by this table (about 160 at 1.7 times), against the 125 `plan-r2.md` carries at the broker rate. **Checkpoint:** the built part about 580 (990 at 1.7), the composed cases about 410 (700), stop past about 1,050. **The conditional cut now:** the "counted afresh" case with its mutant and sizing, about 90 old and 155 at 1.7, to T94n.1 (which would hold about 1,660 against its 1,505). Its interim is weak and said so: the push at a later opening then rests on no composed case, since `egress`'s part case counts within one turn (`broker-cases.ts:694–780`).

### 12.8 The pins (point 6)

Every work file the contract and the ledger lines pin was re-hashed: the START, rulings 0, 1 and 2 for T94m.2, rulings 0 and 3 to 7 for T94m, ruling 0 for T94j, worker ruling 1 for T94d, worker ruling 2 for T94h, the split's ruling 2 and `plan-r2.md`, and `round-2/`'s contract. Each is equal. T94m's notes (`73b75970…`) are the committed copy, equal at 831aefef and 41e535a4. None moved.

### 12.9 The validator dry run, and the lengths

`check-build-memory.sh`, once per run, in the foreground, on a fresh `git archive 41e535a4` copy under the scratch directory, with TMPDIR, `--json` into scratch and a `mktemp` shim first on PATH, **no stub**. The copy took this contract, the chain row, the Plan extensions line, the PHASE LOG line, the CURRENT STATE edit, notes 5.1 and 5.2, DEFERRALS notes 6.1 to 6.3 and row 6.4. Fills stamped 2026-12-03T03:25:20Z, `<rounds>` `two`.

**Run 1:** exit 0, 0 violations, 70 warnings: the 69 accepted lines (`accepted-warnings.txt`, SHA256 `5fb8bf1e…`), all present, and this insert's `reqindex` line, byte-equal to ledger § 7. No `nextTicket` warning. Run 2, after the last edit, is in § 12.10.

**The lengths** are in ledger § 9: the PHASE LOG line 1,620 bytes as written and 1,619 filled.

### 12.10 Run 2, stops and writes

**Run 2,** after the last edit to the contract and the ledger lines, on a new `git archive 41e535a4` copy with the same discipline and no stub, fills stamped 2026-12-03T03:28:03Z: exit 0, 0 violations, 70 warnings, the 69 accepted lines and this insert's `reqindex` line, byte-equal to ledger § 7; no `nextTicket` warning; the copy's contract byte-equal to this directory's; the same lengths. Only these notes were edited after it.

**The full disk.** During this revision a write to the scratch directory failed `no space left on device` (91 MiB free on the data volume). The scratch `apply.py` was cut short; the contract (70,845 bytes) and the ledger lines (24,431), written before it, were checked whole. On the coordinator's RESUME (2026-12-03T03:24Z, 31 GiB free) `apply.py` was deleted and rewritten from scratch, and `df -h /System/Volumes/Data` was read before each writing command (32 GiB each time).

**Stops:** none. **Writes:** `inserts/T94m.2/` (the three files, and `round-3/` by snapshot) and `scratchpad/T94m.2-draft/`, deleted at the end. `round-0/` to `round-3/`, `review-1.md` and the `drafter-return` files were not written after the snapshot.
