# T94n.1: the drafter's notes at the size check (DRAFT-BLOCKED)

Written 2026-12-03T13:58:12Z under START `2026-12-03-T94n.1-drafter-start.txt` (SHA256 ec54dfbf1448dc211f4f61c8765b6a5b6a262d365c40be969dd8bbf10787a96e, re-hashed equal). Every code line is read at cadf25dc. Every work file was re-hashed equal before it was read: `plan-r2.md` (3df3e0fe…f67b), `carries-r2.md` (79a75d28…1ab), `plan.md` (daa4aeda…7b37), `carries.md` (7669c85d…9087), T94n's frozen round-1 drafts (`095n_T94n__…` 201c47ca…1d19, `ledger-lines.md` f7920ebd…310c, `notes.md` c331305d…c9a), the eight rulings and the chain notes, each at the START's hash. T94m.2's `round-2/` draft is cited by path and SHA256 only (`4683e292…e4be6`), as T94m.2's committed contract cites it; it was not read.

## 1. Status

START's "Price before you draft" asks for a re-price of the whole with D-T94m.2-1 and the `exec` push included. The middle at 1.7 times is about 2,217, past about 1,750. Even plan-r2's own figures for the five `sdk` deliverables (885) plus D-T94m.2-1's smallest form (about 196) come to about 1,081 / 1,838. So, as point 3 directs, I stopped and took no cut. The contract and `ledger-lines.md` are not written, and the validator was not run, since there is no draft for it to check. § 6 gives D-T94m.2-1's smallest sound form, and § 7 the forms as designed, so a resumed draft carries them over.

## 2. The re-price, by deliverable

The prices are T94m.3's, as T94n's re-price used them: an `sdk` case about 46 lines, a part's case about 40, a mutant run inside its case about 15, and source about 1.975 times its plan. Each case is rebuilt from what its check needs.

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, D-T94f-2's AC5. Four `sdk` cases (184): a run killed after `model.call.completed` and before its consumption is charged that usage with no release; one killed between its reservation and its response gets one `budget.reservation.released` at its bound, `estimated`, before the next model call; the broker's restart records `egress.journal.gap` first after an unclean end; the spill refold (`out:1` after the resume, then `out:2`). Four mutants (60): `usage` answering nothing (charged at the bound), no `reconcile`, a restart passed as clean (no gap), and no `projections` (`out:1` again). The kill support (25): the holder gone with no stop, at each of the three points. No source: T94f landed the forms (ADR-307 decision 8, ADR-305 decision 13) | 269 | 457 |
| 2, AC3's three hand-over cases. The crash-reconstructed stop (46); the refused hand-over's recurrence, with the lease released and the run left open (46), and T94f's mutant that keeps the lease (15); a resumed `any` run with no probe report refused at its first command-path call (46), with a mutant that answers a report (15) | 168 | 286 |
| 3, the MCP reconnection with R21. Source 79: a plan of about 40, being the reopen in `composed-resume.ts` and the reconnection in `finish` in place of the fail-closed refusal and the `seam_missing` loop (T94k.1's notes § 12, "Cut 4"). Two `sdk` cases (92): the reconnection before the first request, with the server's tools on that request's surface; a required server's failed reconnection, which refuses the resume typed with the lease released and the run left open. R21's reopen mutant (15). T94k.1's two landed resume cases changed (20). `mcp-support.ts` (8) | 214 | 364 |
| 4, the rebind. T94l.1's own plan (its contract at 3f69db62, deliverable 2): source 73 plus `composed-run.ts` 12. Three `sdk` cases (138): a pre-restart prior kept, with the drop-the-prior mutant (15); `source_erased`; and a rebind refusal that releases the lease and leaves the run open | 238 | 405 |
| 5, the `exec` placement's turn push. Source 16 (a plan of 8). Two `sdk` cases (92): a dispatch's third same-reason refusal interrupts the pushed turn, with a no-push mutant (15); a dispatch's records name the open turn, and the next turn's dispatch counts afresh, with a stale-turn mutant (15). A refusing command for the fixture backend (15). `composed-interrupt.test.ts`'s interim assertions changed (5) | 158 | 269 |
| 6, D-T94m.2-1 (§ 6). `context` source 36 (a plan of 18) and its manifest 1. One `context` case (40). Four `kernel` cases (160), one per path, red first | 237 | 403 |
| 7, shared: `sdk`'s manifest, the scan's `TESTS` entries, the census re-run | 20 | 34 |
| **T94n.1** | **about 1,304** | **about 2,217** |

**What moved the figure:** it rose by about 419 over plan-r2's 885.
- **D-T94m.2-1:** +237. plan-r2 did not price it (the row says so).
- **The MCP reconnection:** +84. Its source moved to 1.975 times, and the required server's refused resume and the changed landed cases were not in plan-r2's figure.
- **The rest:** +98. AC5's four mutants (D-T94f-2's acceptance, "each with its mutant"), the probe mutant, the rebind's refusal case and the `exec` push's second case.

**Sensitivity:**
- Without D-T94m.2-1, the rest is about 1,067 / 1,814, which is still past.
- At the last five inserts' landed ratios (0.92 to 1.78), the whole lands between about 1,200 and about 2,321.
- The most favourable reading I can defend is plan-r2's 885, plus D-T94m.2-1 at its minimum (source 36 and the four `kernel` cases), about 1,081 / 1,838. Even that passes 1,750.

## 3. By file (earlier prices / at 1.7 times)

| file | earlier prices | at 1.7 times |
|---|---|---|
| `sdk` `src/defaults/` (`composed-resume.ts`, `composed-run.ts`, `run-flow.ts`, `run-broker.ts`) | 180 | 306 |
| `context` `src/transcript.ts` and `package.json` | 37 | 63 |
| `context` test (its one case) | 40 | 68 |
| `kernel` test (four cases, one new file) | 160 | 272 |
| `sdk` cases, with their mutants and the changed landed cases | 819 | 1,392 |
| `sdk` test support (`composed-support.ts`, `mcp-support.ts`, the refusing command) | 48 | 82 |
| shared (`sdk` manifest, the scan, the census) | 20 | 34 |
| **total** | **1,304** | **about 2,217** |

## 4. The checkpoint

The first part is what the rest rests on: AC3's hand-over cases and AC5, with the kill support the later cases reuse. That is 437 at the earlier prices.
- **Full scope:** 1,750 × 437 / 1,304 ≈ **586**.
- **Under the recommended cut (A with C, § 5):** 1,750 × 437 / 909 ≈ **841**.

## 5. Candidate cuts, for the coordinator's ruling (none taken)

To fit, T94n.1 has to come down to about 1,029 at the earlier prices, which means taking out at least about 275 (about 468 at 1.7 times). No single cut is enough at these prices: A, the largest, leaves about 1,067 / 1,814.

- **A. D-T94m.2-1 (237 / 403).**
  - **Receivers:**
    - a new insert directly after T94n.1, which keeps the interim short;
    - or T94n.7 (650 / 1,105), which rises to about 887 / 1,508.
    - T94n.2 (1,122 / 1,908), T94n.5 (1,112 / 1,891) and T94n.6 (1,037 / 1,763) would each pass the line.
  - **Interim:** D-T94m.2-1 stays OPEN, and its four paths still leave a completed response's calls unanswered in the composed transcript. `checkAnthropicRequest` admits such a request, and a provider may refuse it (D-T94g.1-1), so a live run's next request can fail typed. No C0 case makes a provider call.
- **B. The MCP reconnection (214 / 364).** This is plan-r2's own conditional cut.
  - **Receivers:**
    - T94n.5, beside MCP egress (875 / 1,488). It rises to about 1,089 / 1,851 at this re-price, and about 1,005 / 1,709 at plan-r2's 130;
    - or a new insert.
  - **Interim:** T94k.1's fail-closed resume stays (ADR-321 decision 16). A resume naming a required server is refused, and one naming only optional servers proceeds without them.
- **C. The `exec` placement's turn push (158 / 269).**
  - **Receivers:**
    - the same new insert as A, which keeps T94m.2's two leftovers together;
    - or T94n.7, which rises to about 808 / 1,374, or about 1,045 / 1,777 with A as well.
  - **Interim:** T94m.2's stays. An `exec` dispatch's refusals count under no pushed turn, over that one dispatch, and its third same-reason refusal interrupts nothing (D-T59-5's note of 2026-12-03; D-T94m.2-2 reading (7)).

**The pairs that fit:**

| cut | T94n.1 left | receiver's figure |
|---|---|---|
| A with C, one new insert after T94n.1 (**recommended**) | about 909 / 1,545 | about 395 / 672 |
| A to a new insert, C to T94n.7 | about 909 / 1,545 | 237 / 403, and T94n.7 about 808 / 1,374 |
| A with B | about 853 / 1,450 | B's receiver as above |
| B with C (D-T94m.2-1 stays here) | about 932 / 1,584 | T94n.5 past the line at this re-price; a new insert about 372 / 632 |

**Why A with C:**
- It leaves T94n.1 `sdk`-only, as plan-r2 § 2 has it.
- The `context` patch and the four `kernel` cases go to a small unit with a short interim.
- Both are T94m.2's leftovers, homed together by ruling 2 for T94m.2, point 3.
- It raises no planned unit.

## 6. D-T94m.2-1: its smallest sound form

**Closed where the transcript is folded (`context`). No `kernel` source changes.**

### The record each path already makes

The kernel's record already marks each of the four paths. `model.call.completed` commits first, from `deps.calls.ended` (`kernel.ts:1517–1521`), and then:

1. **A `finish` in a step deadline's drain.** The step closes `{stop: "error", proposed: 0}` (`kernel.ts:1774–1782`).
2. **A `finish` in a first-chunk or call deadline's drain.** `kernel.retry.scheduled` commits for the same call with `errorClass: "timeout"`, and the call is sent again (:1783–1841).
3. **A `finish` in a host stop's drain**, which arrives as `fired === "cancelled"`. The `error` close commits in the stop's group (:1767–1770), or in the drive's host-stop group (:2659–2668). The resume then meets it.
4. **A resume whose open step's call completed.** The re-entry commits the `error` close (:2470–2477).

None of the four proposes a call (`proposed: 0`), so REQ-KRN-415's one outcome per proposed call already holds on the record. The defect is only that the composed transcript folds the completion (`context/src/transcript.ts:187–213`).

### The rule, in `context/src/transcript.ts`

- **The sources.** `SOURCES` (:102–113) gains `ledger.step.closed` and `kernel.retry.scheduled`.
- **The `error` close (paths 1, 3 and 4).** On `ledger.step.closed` with `stop: "error"`, take the latest call in `view.calls` whose purpose is in `TRANSCRIPT_PURPOSES`. If the view holds a `model` item of that call, that item is withdrawn: removed, as the materialisation rule removes its place (:235–239).
  - Every step is a model step: `ledger.step.opened` is committed only at `kernel.ts:1623`. Each step has one transcript call, its retries keeping the number.
  - So a later step's failed call, which has no item, withdraws nothing. A summariser's or a judge's call never counts.
- **The timeout retry (path 2).** On `kernel.retry.scheduled` with `errorClass: "timeout"`, the `model` item of its `call` is withdrawn, if the call has one. A retry of a failed call has none.
- **The schema version** goes to 3, by ADR-310's convention: an older lineage that holds one of these paths folds differently. No `src` reads a projection's `schemaVersion` at run time (grep at cadf25dc). `context/test/cases.ts:623`'s declaration case checks `includes`, so it holds.
- **What a withdrawal changes.** The next request then carries no completed response with unanswered calls. The row's acceptance allows this ("or the completed response is not in it").

### Why not `kernel`

- **The rejection vocabulary** has no deadline or stop value (`CallRejection`, `contracts/src/generated/types.ts:7797`), so a `tools.call.rejected` answer needs a `contracts` change.
- **The plane's `refused`** answers only after `propose` and `decide` (`kernel.ts:1923–1934`). A host stop's unwind may do neither (ruling 1 for T94m.2, point 2), and a deadline's response would pass through authority.
- **Path 4's kernel holds no response** (:2470), so it would have to read the content store.
- **Each kernel path would need a form of its own.** One fold rule covers all four.

### The cases and kits

- **`kernel`'s suite**, in a new test file, four cases, each red first. Before the `context` change, each fold holds the completed response with no answer.
  - **The kits:**
    - `compactionRig`, with `context`'s plane bound (`kernel/test/compaction-support.ts:212`), or `rig` with `foldLineage`. `kernel`'s devDependency `@heniochos/context` is `workspace:*`.
    - The held model that finishes in the drain (`interrupt.test.ts:55`) and `manualTimer`, for the deadlines.
    - The handle's host stop.
    - `standInResumer` (`resume-support.ts`) for the two resumes.
  - **Each case asserts:**
    - the next request, or the fold, carries no call of that response without its result;
    - `ledger.step.closed` reads `proposed: 0`;
    - nothing is proposed for that call.
- **`context`'s suite,** one case beside `materialize-fold.test.ts`, for the negatives:
  - a normal close keeps its response;
  - a later step's failed call withdraws nothing;
  - a summariser's call never counts.
- **The landed suites re-run:**
  - `kernel`: `interrupt`, `resume`, `compaction` and its census;
  - `context`: the whole suite;
  - `sdk`: `composed-context.test.ts` and the census.

### Versions

- **`context` 0.7.2,** a patch. No exported type changes (ADR-319 decision's form for 0.7.1), so `kernel`'s and `sdk`'s `^0.7.0` ranges hold.
- **`kernel`** is unchanged: its change is test-only.
- If the gate reads `context`'s change as more than a patch, both ranges move. That is a `kernel` manifest change, and the stop.

### A fifth path, outside the row

An overflow `finish` (`stop: "context_window_exceeded"`) is retried at :1731–1733 through `overflowed`, with `errorClass: "context_overflow"`. Its completed response also stays in the transcript before the retry.
- The rule above is scoped to `timeout`, so `composed-context.test.ts:313`'s landed overflow case is unchanged.
- Widening the rule to every retry closes this path too, and changes that case. That is the coordinator's to rule.

## 7. The forms as designed (for a resumed draft)

- **AC5, D-T94f-2's.** Cases only, over the composed run on SQLite.
  - **The charge and release:** `ResumeBinding.usage` is `completedUsage` (`run-takeover.ts:95–111`, `composed-run.ts:1503`). The kernel's `reconcile` runs before the next model call (`kernel.ts:2453–2462`; `kernel/src/resume.ts:76–77`).
  - **The gap:** `brokerRestartOf` (`run-broker.ts:105–122`) passes `counter: appended + 1` after an unclean end, and the client's `drain` records `journalGapDraft` first (`egress/src/client.ts:486–495`).
  - **The refold:** `projections: { transcript, handles }` (`composed-run.ts:1455`). T94f's contract, deliverable 5, gives each test (its lines 393 and 400–407).
  - The kill support takes the holder away with no stop recorded, its lease lapsing under an injected clock. A child is killed only by its own test.
- **AC3's three hand-over cases** (T94f's contract, lines 317, 326, 361–378):
  - **The crash.** `ledger.run.suspended {driverStop: "crashed", reconstructed: true}` after the takeover (`kernel.ts:3039–3044`).
  - **The refused hand-over's recurrence** (ruling 4 for T94f, point 5). The lease is released (`composed-run.ts:1474–1476`), with no terminal, and `ledger.run.resumed` stands. A mutant that keeps the lease reads `held` and fails.
  - **The probes.** `ResumeBinding.probes` (`composed-run.ts:1504`; `kernel.ts:3046–3052`) answering no report ends the run at the first command-path call, `sandbox.probe_none` (:1931–1932), and no command runs.
- **The MCP reconnection, with R21** (T94k.1's review notes § 12, "Cut 4", committed at `docs/planning/reviews/2026-12-02_insert-T94k.1/notes.md`).
  - **The reopen.** `composed-resume.ts:93–98` reopens authority with the `exec` placement and the MCP placements (`mcpPlacements`), as the start admitted them.
  - **The refusal and the loop.** `buildRun`'s fail-closed refusal (`composed-run.ts:926–936`) and `finish`'s `seam_missing` loop (:1480–1488) give way to the run's `RunMcp.connect()` and `plane.extend(sources)` (the late admission's pair, :1250–1256), in `finish`, after the writer's hand-over.
  - **Each start** stays one gated effect with its `mint` (ADR-321 decision 9), and a new surface is recorded only if a listing changed (T94k.2's record).
  - **A required server's failed reconnection** refuses the resume typed, at `["mcp", "servers", i]`, with the lease released and the run open. The ADR states it, for REC.2.
  - **The allowed changes** name T94k.1's two resume cases.
- **The rebind** (T94l.1's contract at 3f69db62, deliverable 2; worker ruling 2 for T94l.1, point 1).
  - **Where:** in `finish`, after `skilled.rebuild` (`composed-run.ts:1472`).
  - **How:** through `authority`'s `bind` and `recover` (`authority/src/flow.ts:377`, `:438`), keeping readers and edges, and seeding `run-flow.ts`'s once-per-(ref, chunk) table and `latest` (:242–247).
  - **What goes:** the interim at :298–315 and its header comment (:18–19), so pre-restart segments stop being `unknown` roots (ADR-326 decision 7 replaced).
  - **A refusal** releases the lease.
- **The `exec` push.** In `run-broker.ts`, `turn` (:430–433) keeps the last turn the wrap reported. In `dispatch` (:450–467), after `load` succeeds (:456) and `holding` names the dispatch (:460), before `mint` (:462), it pushes the `exec` placement's turn, adds it to `pushed` and awaits its answer.
  - The binding (:234–237) already accepts any pushed placement's turn, so no binding changes.
  - On a resumed run, the turn comes from T94n's wrap of the taken-over writer [T94n].
  - The form is T94m.2's committed contract, deliverable 3.

## 8. The census (confirmed at cadf25dc)

- **The resume-only deliverables** (AC5, AC3, the MCP reconnection and the rebind) reach no census run. Every census run is a fresh start through `startCensusRun` (`census.ts:217`).
- **The `exec` push** reaches every census run that dispatches the test command (`census.ts:9`). The world's stand-in answers `turn` `ok` and records nothing (`census-world.ts:8–10`, `:292`), as T94m.2 left it, so no census record changes.
- **The `context` rule** reaches each census run's fold (`@heniochos/context#assemble`, `census.ts:104`), but no cell scripts a deadline, a host stop, an overflow or a resume (grep at cadf25dc). So no fold changes, and that entry's check reads only `model.call.requested` and `model.call.completed`.
- **`kernel`'s source** does not change, so the kernel census is affected only through the same fold.
- The census is re-run once.

## 9. The security checks, each with the case that fails without it

| check | case |
|---|---|
| No usage charged or released past its bound across the hand-over | AC5's charge and release cases, with the `usage` and `reconcile` mutants |
| No refused hand-over leaves a lease held or a run closed | the recurrence case: the second resume is not `held`, and there is no terminal; the keep-the-lease mutant fails |
| No resumed `any` run reaches a command path without its probe report | the probes case; the answering mutant runs a command and fails |
| No MCP reconnection without R21's checks | the reconnection case; the exec-only reopen mutant's start is refused `not_admitted` with no `mint`; a host policy that denies the program refuses a required server's resume |
| No segment re-rooted to a parent it does not have | the rebind's `source_erased` case and its drop-the-prior mutant |
| No `exec` dispatch's refusals counted under a turn the composition did not push | the `exec` push's two cases, with the no-push and stale-turn mutants |
| No next request carries a proposed call with no result | D-T94m.2-1's four `kernel` cases, red first |

**Host safety:**
- no provider call and no network;
- per-test temporary roots;
- `kek-file` custody;
- a child is killed only by its own test;
- the composed cases run over the fixture backend of T94h's world, with no real `sandbox-exec`.

## 10. The row binding table (confirmed at cadf25dc)

| row | full scope | under A with C |
|---|---|---|
| D-T94f-2 | AC5's three items and AC3's three hand-over cases met; note. It flips at the later of T94n.1's and T94n.3's closes, because ruling 2 for T94n moved its stand-in fence read-back and unfenced repeat to T94n.3 (`carries-r2.md`), so not at T94n.1 | same |
| D-T69-5 | the spill refold met; flips at T94n.1's close, its re-executed edit being T94n's [T94n] | same |
| D-T77a-1 | the charge and release cases met; flips | same |
| D-T70-8 | the rebind clause met; note; flips at T94n.9 (the disclosure clause, plan-r2 § 6) | same |
| D-T94l.1-1 | reading (8) ended; note; stays OPEN for REC.2 | same |
| D-T94-1 | the MCP reconnection is its item (T94k.1's notes § 12, "Its records"); note | same |
| D-T94m.2-1 | four paths closed; flips at T94n.1's close | the coordinator's insert note re-points it to the new insert |
| D-T94m.2-2 | reading (7)'s "until T94n.1" ends; note; stays OPEN | moves with C |
| D-T59-5 | the `exec` push met; note; stays OPEN for T94n.8, T94n.9 and T97 | moves with C |

## 11. Points for the coordinator

1. **The size.** About 1,304 / 2,217, past the line, with no single cut enough. The recommendation is A with C to one new insert after T94n.1, leaving T94n.1 at about 909 / 1,545 (§ 5).
2. **D-T94f-2 does not flip at T94n.1.** The START says it flips, but T94n's cut moved two of its items to T94n.3, so by `carries-r2.md`'s reading it flips at T94n.3's close. Please confirm.
3. **D-T94m.2-1's form** is `context`-only, at 0.7.2, with test-only `kernel` cases (§ 6). The row asks for a `kernel` form, and I propose none. The fifth path, the overflow retry, is yours to rule.
4. **A required server's failed reconnection** refuses the resume typed, with the lease released and the run open. This is a choice for review and for REC.2.
5. **The `exec` push's await** before `mint` is my reading of T94m.2's committed deliverable 3. The frozen round-2 text was not read.
6. **Versions.** `sdk` moves as its gate sizes it [T94n]. `context` takes 0.7.2 only if D-T94m.2-1 stays. No other package changes.

## 12. Under the coordinator's ruling 1 for T94n.1 (appended 2026-12-03T14:14:30Z)

### 12.1 Inputs

- **The coordinator's ruling 1 for T94n.1** (`2026-12-03-T94n.1-ruling-1.txt`, SHA256 0938a0996f0015f337a871af73908fda4a75e2df56bae1d3b9ce9ce8d7cd302a, re-hashed equal). It covers:
  - the cut of A and C to T94n.1a;
  - T94n.1 `sdk`-only;
  - D-T94f-2 at T94n.3;
  - the fifth path to T94n.1a;
  - the required-server refusal accepted.
- **The coordinator's later note** with ruling 4 for T94n (`2026-12-03-T94n-ruling-4.txt`, SHA256 94ff22de3db1bdd2a92142e8eb37a0c94647e287bfdb23c157da5108bb2cb136, re-hashed equal). I read points 2 and 3:
  - the run's one admission moves into the resumer's takeover hook [T94n];
  - T94n's resumed turn push and `interrupt` binding move to T94n.1a, which rises to about 499 / 849.
- **T94n's round-2 ledger lines** (`inserts/T94n/r2-coord/round-2/ledger-lines.md`, SHA256 efb6f3a7908e516bb001f5c8d0a2743beb2b04b9adc30c6d957cf6677688d4c3). The coordinator's note named them. I read only §§ 4.6 and 4.7, D-T94-1, D-T59-5 and "For T94n.1's drafter", so that no note of mine repeats theirs.

### 12.2 What was written

- `095n_T94n.1__hand-over-and-rebuilds.md`, the contract;
- `ledger-lines.md`;
- this section.

The seam reference stays T94n's frozen round 1. Every claim resting on T94n is marked [T94n], ruling 4's admission move among them.

### 12.3 The size, final (rebuilt case by case)

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, AC5's resume cases (four cases, four mutants, the kill support) | 269 | 457 |
| 2, AC3's three hand-over cases (three cases, three mutants: the crash case's is new against § 2) | 183 | 311 |
| 3, the MCP reconnection (source 79, two cases, the reopen mutant, T94k.1's two landed cases changed, support) | 214 | 364 |
| 4, the rebind (source 85, two cases, three mutants: the dropped prior, `latest` only, the erased root bound `unknown`) | 222 | 377 |
| 5 to 7, shared | 20 | 34 |
| **T94n.1** | **about 908** | **about 1,544** |

- **By file:**

  | file | earlier prices | at 1.7 times |
  |---|---|---|
  | `sdk` `src/defaults/` | 164 | 279 |
  | `sdk` cases | 691 | 1,175 |
  | `sdk` test support | 33 | 56 |
  | shared | 20 | 34 |
- **Against the ruling's 909 / 1,545:**
  - the crash mutant, which D-T94f-2 asks for, adds 15;
  - the rebind at two cases and three mutants, against § 2's three cases and one mutant, takes 16 off.
- **The checkpoint:** deliverables 1 and 2, 452 (768 at 1.7 times). The stop-past figure is about 871 (1,750 × 452 / 908).
- **The conditional cut:** the MCP reconnection, 214 / 364, to a new insert after T94n.1a. Its interim is ADR-321 decision 16.
- **Ruling 4 for T94n changes no price here.** The refused hand-over case reads the admission in the takeover hook instead of in `finish`, and the refusals in `finish` assert T94n's close [T94n]. Both are assertions, not new cases.

### 12.4 Choices, each for review

1. **The reconnection's point.** It sits in `finish`, after the rebind, through the run's own `RunMcp.connect()` and `plane.extend`, the late admission's pair.
   - The kernel calls no late admission on a resume, so the reconnection cannot ride it.
   - Each start stays gated and minted through `openPlacement`.
2. **The required server's refused reconnection** happens after the hand-over admitted, by ruling 4 for T94n. So it closes what the admission opened, by T94n's close for a refusal after the hand-over [T94n], and then releases the lease.
3. **The rebind's "parent it does not have" check** is a `latest`-only mutant. It seeds `latest` but not `byCall`, so a pre-restart model turn derives from the wrong fact. A dropped prior alone shows a lost parent, not a wrong one.
4. **AC5 needs no source.** T94f landed each form, and a case that shows a defect is fixed within `src/defaults/` under the ADR. The kill support is `sdk`'s own.
5. **The records at insert:**
   - **Notes** on D-T94-1, D-T94m.2-1 (ruling 1, point 4's three statements), D-T59-5, D-T94m.2-2 and D-T77a-1.
   - **No insert note** on D-T94f-2, D-T69-5, D-T70-8 or D-T94l.1-1. T94n's insert notes already give T94n.1 their items and flip points, and D-T94f-2's "later of T94n.1's and T94n.3's closes" is T94n.3's.
   - **Amendment notes** on T94k.1's contract (cut 4's home) and T94m.2's contract.
     - The T94m.2 note covers the lines naming T94n.1 for the `exec` push and D-T94m.2-1, and the fifth path.
     - T94n's own note on T94m.2 covers the resumed run's pushes (:26, :194), so the two do not overlap.
     - No note on T94f's contract: D-T94f-2 holds its moves. None on T94l.1's either: its "Moved to T94n.1" holds.

### 12.5 The row binding table, final

| row | at T94n.1's insert (coordinator) | at T94n.1's close (worker) |
|---|---|---|
| D-T94f-2 | none (T94n's note covers it) | its six items met; note; stays OPEN; flips at T94n.3 |
| D-T77a-1 | inserted with the charge and release cases | flips |
| D-T69-5 | none (T94n's note) | flips: the refold here, the edit at T94n |
| D-T70-8 | none (T94n's note) | the rebind met; note; flips at T94n.9 |
| D-T94l.1-1 | none (T94n's note) | reading (8) ended; note; stays OPEN for REC.2 |
| D-T94-1 | inserted; the cut; the MCP item | its items and evidence; note |
| D-T94m.2-1 | home, trigger and owner T94n.1a; the fifth path | none (T94n.1a's) |
| D-T59-5 | the `exec` push to T94n.1a; stays OPEN for T94n.1a, T94n.8, T94n.9 and T97 | none |
| D-T94m.2-2 | reading (7) reads T94n.1a | none |
| new REC.2 row | — | opened, kind D |

### 12.6 The validator dry run

- **The copy:**
  - built from `git archive cadf25dc` under scratch;
  - T94n's frozen round-1 chain row and contract added after T94m.3's `95m` row, as the stub;
  - then this ticket's row and contract, the Plan extensions line, the CURRENT STATE edit and the PHASE LOG line;
  - the two amendment notes and the five DEFERRALS notes;
  - stamps from the clock (2026-12-03T14:12:51Z).
- **The run:** once, in tree mode, with `--json` into scratch, TMPDIR in scratch and a `mktemp` shim first on PATH.
- **The result:** no violations and 74 warnings. 71 are on the accepted list. The other three are the expected ones:
  - this ticket's `reqindex` line;
  - the stub's `reqindex` line;
  - the `nextTicket` line, which reads T94n.1 while T94n has not landed in the copy.
- **Order:** the run followed the last edit to every file it checks. Only this section was written after it, and it is not in the copy.
- **The PHASE LOG line** is 1,469 bytes with its placeholders and 1,492 bytes filled, under 2 KiB.

### 12.7 Points for the coordinator

1. **The final count** is about 908 / 1,544, against the ruling's 909 / 1,545 (§ 12.3). The checkpoint stops past about 871.
2. **Ruling 4 for T94n** is applied as [T94n]:
   - the refused hand-over recurs in the takeover hook's admission;
   - AC5 reads the restart's `load` and `mint` and the account's open there;
   - every refusal in `finish` (the rebind's, the reconnection's) asserts T94n's later-refusal close.

   If T94n's close takes another form, these clauses follow it.
3. **T94n.1a's drafter note** gives its scope as D-T94m.2-1 with the fifth path, the `exec` push, and T94n's resumed turn, at about 499 / 849. For the resumed turn's design base it defers to T94n's ledger lines.
4. **The amendment note on T94m.2's contract** sits beside T94n's own. Each re-points different clauses: T94n.1's to T94n.1a here, the resumed run's to T94n.1a there.

## 13. Correction to § 6 (appended 2026-12-03T15:21:27Z)

§ 6's rule for D-T94m.2-1 is superseded, by the coordinator's ruling 2 for T94n.1 (`2026-12-03-T94n.1-ruling-2.txt`, SHA256 03652203c100540250a2e0f38cbc9811953f632034efe37752ac839d450b4cfe), point 4, and its ruling 1 for T94n.1a (`2026-12-03-T94n.1a-ruling-1.txt`, SHA256 b1b33e37a2e879538d8e8c01434f83184a16ef415599837b4e645e78c1ca3fcc), point 1. § 6 stands as written; this section corrects it.

- **Why it is unsound.** On an `error` close, § 6's rule withdraws the latest transcript call's completed item. That call is not always the closing step's own, so the rule can withdraw an earlier, answered response. T94n.1a's drafter found two reachable cases. The coordinator read them at cadf25dc, and I re-read the lines:
  - **An `error` close before the step's own request is recorded.** The step returns through `uncut()` (`kernel.ts:1675`, :1709) after it opened, so the latest transcript call is an earlier step's.
  - **A judge step's `error` close.** The judge's guard is taken at :1608, and the judge's call is not a transcript call, so again the latest transcript call is an earlier step's.
- **Where § 6 went wrong.** It read "each step has one transcript call" as making the latest transcript call the closing step's. Both cases break that: a step can close before its call is recorded, and a judge step's call never counts.
- **The form now.** Form A, as that ruling's point 1 rules it: the transcript view holds the open step's transcript call, an `error` close withdraws that call's item, and a retry withdraws its call's item. `context` moves to 0.8.0, and `kernel`'s and `sdk`'s ranges follow. § 6's "Versions" (0.7.2, a patch) is superseded with it, and so is § 6's reading that `composed-context.test.ts:313`'s assertions change: the ruling reads no landed assertion changing there.
- **T94n.1's records** that named § 6 as the design base now name the ruled form (§ 14.2, point 4).

## 14. Under the coordinator's ruling 2 for T94n.1 (appended 2026-12-03T15:21:27Z)

### 14.1 Inputs, each re-hashed equal before it was read

- the coordinator's ruling 2 for T94n.1, SHA256 03652203c100540250a2e0f38cbc9811953f632034efe37752ac839d450b4cfe;
- review 1, `review-1.md`, SHA256 0180de75264595ea92b87f54519c5963ad575e2bdf20d16b0789faacedba299a, and `apply-review-1.py`, SHA256 3183317ae9c0e34f265fb865cfab76af2cc61a8effc2de3d0714699f4bd9acbf (not run);
- the applied drafts, equal to `round-2/`: contract b4f16586cdd34a8aa127b252c37f299b15c59cb3d184b2aa9cf85b602b1642b8, ledger lines ecb68fec89941a26c6c80ef389a27045ea17f1bc552a89f9b652fe6d7fa2f832, notes 820028b50b1ecd1d13661aab1671aa660c57060889c09822389610d3ac16e7bd;
- T94n's inserted contract, `git show 1c6da9af:docs/tickets/095n_T94n__resumed-placement-and-re-executions.md`, SHA256 f4d2ac4ca2fba122506f6743bee3895c7c916ff76c8e16fb04d23fef57e79b99;
- rulings 5 and 6 for T94n, SHA256 2428d41e5ce1c1476fe295fc0aa3b4ff6eccc8b14c7b7af5dcd1e2d71ef72427 and 2cf8174fde28b3ac31e3ee8e80a7d1f4e0a89b840a6f39fb7db67ea7ed83aa2b;
- ruling 1 for T94n.1a, SHA256 b1b33e37a2e879538d8e8c01434f83184a16ef415599837b4e645e78c1ca3fcc.

Code was read at cadf25dc only. T94n's placed `DEFERRALS.md` notes were read in the validator copy of 1c6da9af.

### 14.2 What changed, by the ruling's points

1. **Review 1's replacements** stand as applied, less R1's alternative (point 2 below).
2. **The admission's place** (point 2, fact 1). Every line that put it "in the takeover hook, before `handOver`" now reads: awaited inside `recover`, through the gate the takeover hook returns, after the crash-loop guard and before the fold or any action [T94n]. Those lines are the Goal, § Load (ruling 4's gloss, T94n's contract, `composed-run.ts`'s `finish`), deliverable 1's "What landed", deliverable 2's recurrence case, § Out of scope, AC2, "Ruled" and "Anchors", and the Plan extensions line.
3. **The port's catch is T94n's** (point 2, fact 2).
   - R1's "unless T94n's form already does" alternative is gone, and so is the port's catch from the seam (R5's `composed-run.ts` line).
   - The recurrence case asserts T94n's answer, `resume_refused` `secret_unbound`, with T94f's keep-the-lease mutant, now a catch that keeps the lease. `secret_unbound` comes from `broker.admit`'s bindings (`run-broker.ts:371–391`).
   - AC8 cites ADR-335's catch [T94n].
4. **`recovery_unsupported`** (point 2, fact 3). No case or note read otherwise. Deliverable 1's kill bullet now binds every case in this ticket to stop or kill where no open effect `propose` cannot rebuild is held, and "Ruled" cites ruling 6 for T94n.
5. **The MCP close in `composed-resume.ts`** (point 3).
   - The seam says the change comes first in the chain, and T94n.1a's push builds on this handle.
   - The Goal now lists `composed-resume.ts` and `run-model.ts` among the files T94n leaves alone (its deliverable 6), so § Load's `composed-resume.ts` entry drops its [T94n] mark. `composed-support.ts`, which T94n changes, gains one.
   - The ledger lines' note for T94n.1a's drafter gives the handle and the close.
   - The conditional cut notes that if it is taken, the order in that file reverses.
6. **D-T94m.2-1's design base** (point 4).
   - These now name T94n.1a's ruled form by that ruling and its SHA256: the D-T94m.2-1 note, the T94m.2 amendment and the note for T94n.1a's drafter. The amendment had named no section of these notes. It now names the ruled form, so that all three agree.
   - The T94n.1a note's sizes are now the ruling's (about 763 / 1,297, checkpoint stopping past about 917). Its `composed-context.test.ts:313` line is dropped, since the ruling reads no landed assertion changing there.
   - § Out of scope's versions now read `context` 0.8.0 with the two ranges.
   - § 13 is the dated correction.

### 14.3 The size (point 5), rebuilt case by case

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, AC5: four cases 184, four mutants 60, the release case's second kill and resume 10 (R14), the kill support 25 | 279 | 474 |
| 2, AC3's hand-over cases: three cases 138, three mutants 45; no catch | 183 | 311 |
| 3, MCP: source 105 (plan about 53, of which 13 is the close and the re-code); two cases 100 (the refused one with a server connected before it, 8); three mutants 45 (the exec-only reopen, the broker-only close (R17), the skipped close); T94k.1's two cases changed 26 (R3's 6); support 8 | 284 | 483 |
| 4, rebind: source 85; two cases 92; three mutants 45; `composed-flow.test.ts:254–286` changed 10 (R4) | 232 | 394 |
| 5 to 7, shared | 20 | 34 |
| **T94n.1** | **about 998** | **about 1,697** |

- **By file:**

  | file | earlier prices | at 1.7 times |
  |---|---|---|
  | `sdk` `src/defaults/` | 190 | 323 |
  | `sdk` cases | 755 | 1,284 |
  | `sdk` test support | 33 | 56 |
  | shared | 20 | 34 |
- **Against round 2's 908 / 1,544:** review 1's fixes add 90. R1's catch adds nothing, being T94n's.
- **Against review 1's estimate** (about 958 / 1,629, with the catch): about 40 more without the catch.
  - The skipped-close case and its mutant add 23. R2's close on a failed reconnection is new behaviour, and the universal AC asks a test that fails without it.
  - The close's source is priced at 26, not about 10: the resumed handle, the writer's wrap before the terminal group, the close on a failed reconnection, and the re-code.
- **The checkpoint:** deliverables 1 and 2, 462 (785 at 1.7 times). The stop-past figure is about 810 (1,750 × 462 / 998). The rest is 536: deliverables 3 and 4, and shared.
- **The conditional cut:** deliverable 3 with the close, 284 / 483. Its interim stays ADR-321 decision 16, under which no server starts on a resume, so there is nothing to close.
- **The margin.** About 53 under about 1,750 at 1.7 times. At the landed ratios (0.92 to 1.78) it lands near 918 to 1,776, and it passes the budget only above about 1.75 times.
- **R21's bound.** If the worker shows it by a refusal with its case rather than in the ADR, that adds about 25 / 43, to about 1,023 / 1,740.

### 14.4 Choices, each for review

1. **The refused reconnection's case** gains an optional server listed before the required one, reconnected and then closed, its placement revoked `run-closed`, before the refusal is answered, with a skipped-close mutant. Otherwise R2's close on a failed reconnection would have no case that fails without it.
2. **`RunMcp.close` is one-shot** (`run-mcp.ts:287–293`), so closing before the terminal group and again with the handle is safe. "Settled from the code" item 5 says so.
3. **Where the resumed servers close before the terminal group** is left to the worker. One way is a wrap of the taken-over writer in `finish`, as `closingBefore` wraps a fresh run's. Another `sdk`-only point is allowed. The ADR records it.
4. **R21's form is left to the worker:** a refusal before the takeover, or a bound named in the ADR. At cadf25dc the reopen takes the recorded grants (`recorded.bound`, `composed-resume.ts:93–98`). So a request's servers are likely bounded by those grants rather than by the start's server list; the worker confirms which. The REC.2 row carries the reading if the ADR names it.

### 14.5 The validator dry run

- **The copy:**
  - built from a fresh `git archive 1c6da9af`, under scratch, holding T94n's insert, so no stub;
  - then this ticket's chain row and contract, the Plan extensions line, the CURRENT STATE edit and the PHASE LOG line;
  - the two amendment notes and the five DEFERRALS notes;
  - stamps from the clock (2026-12-03T15:22:48Z).
- **The run:** once, after the last edit to every file it checks, in tree mode, with `--json` into scratch, TMPDIR in scratch and a `mktemp` shim first on PATH.
- **The result:** no violations and 74 warnings. 72 are on the accepted list (`BUILD/tools/accepted-warnings.txt`, 72 lines). The other two are the expected ones:
  - this ticket's `reqindex` line;
  - the `nextTicket` line, which reads T94n.1 while T94n has not landed in the copy.

  There are no others.
- **The PHASE LOG line** is 1,500 bytes with its placeholders and 1,534 bytes filled (base `1c6da9af`, chain tip T94m.3's branch, two rounds), under 2 KiB.
- **Order:** only this subsection and § 14.6 were written after the run, and `notes.md` is not in the copy. The copy was deleted.

### 14.6 Points for the coordinator

1. **The size** is about 998 / 1,697, about 40 above review 1's estimate less the catch (§ 14.3). The checkpoint stops past about 810. If R21 is shown by a refusal with its case, about 1,023 / 1,740.
2. **The chain order in `composed-resume.ts`.** T94n.1's close comes first there, and T94n.1a's push builds on its handle. If T94n.1's conditional cut is taken, the order reverses, and the receiver builds on T94n.1a's handle. The T94n.1a note says both.
3. **The T94m.2 amendment** named no section of these notes before. It now names T94n.1a's ruled form, as the ruling asks of it.
4. **Every [T94n] mark is kept,** read against T94n's inserted contract. `composed-resume.ts` loses its mark, since T94n leaves that file alone, and `composed-support.ts` gains one.

## 15. Under the coordinator's ruling 3 for T94n.1, at T94n's close (appended 2026-12-03T20:11:59Z)

### 15.1 Inputs, each re-hashed equal before it was read

- The ruling, `_coordinator/2026-12-03-T94n.1-ruling-3.txt` (e0074578…3cce33), with rulings 1 (0938a099…cd302a) and 2 (03652203…4cfe) for T94n.1 and the START (ec54dfbf…7e96e).
- The coordinator's ruling 1 for T94n.2 (0f08967b…6c4e6c), point 3; T94n's return, `BUILD/returns/T94n-done.md` (0baa88d5…84b5); the split's `plan.md` (daa4aeda…3b7), § 3.
- Code at ff102b53 and cadf25dc, read with `git show <commit>:<path>` one file at a time and compared by `cmp`. The docs at ff102b53 (ADR-335, DEFERRALS, LEDGER, the manifest, T94f's and T94n's contracts, `docs/build/runs/T94n.md`) were read from one `git archive ff102b53` copy in scratch.
- **Disclosure.** Twice I ran `git grep` against ff102b53 in the main checkout, to find `rebindRunSet`, `instruction_not_bound` and `modelRoutePolicy`. It is read-only and touched no working file, but it is outside the `git show` form the ruling allows.

### 15.2 The re-cites (ruling 3, point 1)

All 33 marks in the contract are dropped. Each is re-cited at ff102b53, as the file and line T94n landed. Most were line moves only. These claims changed:

1. **The refused hand-over's recurrence did not hold** (round 3's deliverable 2, AC2, the cross-cutting check, and the chain row; at cadf25dc too). T94f's case was a run suspended after its header by ADR-305 decision 10's refusal, whose refusal recurs at the hand-over. That run never reaches a takeover:
   - its `createRun` wrap records the instruction set only after the broker's admission (`composed-run.ts:1734–1753`), so the run has no `instruction.discovered`;
   - `buildRun` refuses its resume `instruction_not_bound` before `kernel.resume` (:994; `run-instructions.ts:127–145`; ADR-319 decision 9, which landed at T94k, after T94f's ruling 4).

   The case now has two halves, with the price at plus 10, and the new row holds the reading:
   - the start refused, whose resume is refused `instruction_not_bound` with its head unchanged;
   - the hand-over admission's own refusal, answered by T94n's port catch.
2. **The kill support moves** from a new support in `composed-support.ts` to T94n's `recovery-support.ts`, which already crashes at a picked group (`crashedAt`, `writersWith`). That crash releases the lease (:206–209), and a takeover that reads `released` reconstructs no stop (`kernel.ts:3040–3043`; `docs/build/runs/T94n.md:41`). So this ticket adds a lapse form and its own pickers, at 15 rather than 25.
3. **The Goal.** T94n has landed (PR #143), and the reading point is now ff102b53. The files T94n changed and left alone are named from the comparison.
4. **The close on a refusal** is now T94n's `closed` (`composed-run.ts:1585–1590`). It calls `broker.leases.end()` and then releases the lease. At cadf25dc it was a bare release, :1474–1476.
   - The claim "no broker lease or credential left live" now reads: "no broker lease open after the exit, and the broker stopped" (`closingWith`, `composed-resume.ts:164`). ADR-335 decisions 9 and 10 put the credentials with the broker's stop at the exit, not with the close.
5. **The design base's `plan.md`** is the split's first plan, `BUILD/inserts/T94n-split/plan.md`. It is not in T94k.1's reviews directory, where § Load had put it. This was an earlier error; the hash was always the split plan's.
6. **T94k.1's two resume cases** end one line sooner than cited: :290–302 and :304–334. This was an earlier error.
7. **D-T69-5's re-executed edit** holds. T94n's close note met it (`composed-reedit.test.ts`) and left the row OPEN for this refold. The record now cites that note instead of the mark.

The seam in `composed-resume.ts` stands, because the file is equal at both commits. This ticket's changes to `composed-run.ts` sit in `finish` after T94n's close paths (:1628–1643). They call T94n's `closed`, add no catch, and touch nothing in `admit`, `admittedAt`, the hook or `answered`.

**The 12 marks in these notes,** each corrected here (the earlier sections stand as written):
- **:178** does not hold. T94n added no wrap of the taken-over writer for a turn: the resumed turn's push and its wrap are T94n.1a's (ruling 4 for T94n, point 3; ADR-335 decision 13).
- **:213** holds: T94n's D-T69-5 note.
- **:229:** `sdk` is 0.14.0 at T94n's close. Its `context` clause was already superseded by the cut (§ 13 and § 14).
- **:242** is superseded by § 14.2, item 2. The admission sits at the wrapped guard of `recover` (`composed-run.ts:1563–1583`).
- **:252:** the seam reference is now T94n's landed code at ff102b53, not its frozen round 1.
- **:278:** the refusals in `finish` close through `closed` (:1640–1643). The refused hand-over case is the one in item 1 above.
- **:285** holds, through `closed` (:1585–1590).
- **:330:** ruling 4 for T94n is now cited as ADR-335 decisions 7 to 9.
- **:366** holds at :1563–1583.
- **:370** holds: ADR-335 decision 8.
- **:374** holds. `composed-resume.ts` and `run-model.ts` are equal at both commits; `composed-support.ts` changed (795 to 805 lines).
- **:439** is superseded: every mark is now dropped and re-cited.

### 15.3 The other points

- **ADR numbers (point 2).** T94n took ADR-335, its last ADR. This ticket's ADR is ADR-336. AC8 now also answers ADR-335's revisit trigger in part.
- **The rows (point 3).** No insert note repeats a T94n close note.
  - D-T94f-2's note at close reads against T94n's: T94n left the row OPEN for T94n.1 and T94n.3, so it flips at T94n.3's close.
  - D-T94n-1 meets this scope only at reading (10). No case here needs the resume's `modelPolicy` forward, since each runs over the default world's scripted route. D-T94n-2 and D-T94e-1's reading (5) meet it only at the refused hand-over's reading. None takes a note at insert.
- **The window (point 4)** is deliverable 6's new bullet. Each case's stop or kill point is named against `kernel.ts:1722–1760` (`last` and `proposed` set at :1738–1740) and `dispatch`'s reset (:2179–2181).
  - A host stop during a call closes its step `error` (:1722, :1762–1765).
  - The landed flow interim case stops at an approval wait, which comes after the reset.
  - A case that could only be shown inside the window joins the stop rule.
  - The kill support takes its point as a picker. It names no point of T94n.2's or T94n.2a's.

### 15.4 The size (point 6), at ff102b53

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, AC5 (the kill support 25 to 15) | about 269 | about 457 |
| 2, AC3 (plus 10, the start-refused half) | about 193 | about 328 |
| 3, the MCP reconnection | about 284 | about 483 |
| 4, the rebind | about 232 | about 394 |
| 5 to 7, shared | about 20 | about 34 |
| **T94n.1** | **about 998** | **about 1,697** |

- **The checkpoint:** deliverables 1 and 2, about 462 (about 785). It stops past about 810 (1,750 × 462 / 998).
- **The middle** at 1.7 times is under about 1,750, so the ruling's stop does not apply.
- **T94n landed** at about 1.85 times its earlier price (1,894 insertions against about 1,025). The last five inserts landed at ratios of 0.92 to 1.85, which put T94n.1 at about 918 to 1,846. Only a ratio of about 1.75 or more passes the budget.

### 15.5 Choices, each for review

- The refused hand-over's admission refusal is the worker's to bring about. The contract names one means as an example: a resume composition whose broker refuses `mint`, wrapped as T94n's refused case wraps its broker.
- The conditional cut's receiver stays a new insert after T94n.1a, as ruling 1, point 2, rules. Ruling 3, point 6, names T94n.5 (§ 15.7).

### 15.6 The validator dry run

- **The copy.** One fresh `git archive ff102b53` copy in scratch, with the drafts at contract fb0112d6…da40 and ledger lines 5f3ab86a…3b6a. `<date>` was 2026-12-03T20:09:29Z, and `<rounds>` was 2.
- **Placed and checked once each:** the chain row after T94n's 95n row, before row 96; the Plan extensions line; the contract; CURRENT STATE (`nextTicket` T95 to T94n.1, `updatedAt`); the PHASE LOG line; the two amendments; and the five DEFERRALS notes. There were no stubs.
- **The run.** `check-build-memory.sh --json`, under TMPDIR and a `mktemp` shim, run once. It exited 0 with 0 violations and 73 warnings:
  - the 72 accepted lines, T94n's `reqindex` line among them;
  - this ticket's `reqindex` line.

  No `nextTicket` line appeared, and nothing else.
- **The PHASE LOG line** is 1,666 bytes with a stamp (UTF-8, newline excluded).
- **Order.** Only this section was written after the run, and `notes.md` is not in the copy. The copy and scratch were deleted.

### 15.7 Points for the coordinator

1. **The refused hand-over** (§ 15.2, item 1) is re-formed, not dropped. If the coordinator prefers, the start-refused half alone can stand, with the recurrence read for REC.2, since T94n's `composed-unrebuilt.test.ts` already shows the port's catch. That saves about 46 (about 78).
2. **The conditional cut's receiver.** Ruling 3, point 6, says "to T94n.5", but ruling 1, point 2, gave it to a new insert after T94n.1a because T94n.5 can no longer take it. The drafts keep ruling 1's receiver.
3. **No `nextTicket` warning** appeared, unlike earlier runs with stubs.
4. **The `git grep` disclosure** is in § 15.1.
