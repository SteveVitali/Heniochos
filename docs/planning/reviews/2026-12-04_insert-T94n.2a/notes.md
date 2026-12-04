# T94n.2a drafter's notes

Drafted 2026-12-03 (clock read 2026-12-03T18:37:31Z before writing) by a fresh-context drafter, `claude-code/claude-opus-5-5/xhigh`, under the coordinator's START `docs/planning/work/_coordinator/2026-12-03-T94n.2a-drafter-start.txt` (SHA256 `ad2cabd974d7f9e29d82a1e2cc8a3a0604f0b6288a69ed9a833b3f544a7b53f2`, checked before reading). Every claim on T94n is marked [T94n], on T94n.1 [T94n.1], on T94n.1a [T94n.1a] and on T94n.2 [T94n.2]. Code is read at cadf25dc, and T94n's contract and records at 1c6da9af, each one file at a time through `git show`, `ls-tree` or `grep`.

## 1. What was read, and one disclosure

- **Hashes checked before reading,** all matching START: the four rulings (ruling 1 and ruling 2 for T94n.2, ruling 5 for T94n, ruling 2 for T94n.1a); T94n's final ledger lines; T94n.1's round-3 contract and ledger lines; T94n.1a's round-3 contract, ledger lines and notes; T94n.2's round-3 contract, ledger lines and notes; the chain notes (`3d780dec…`). The spec copy read is `116c9cc4…`, the manifest's pin.
- **Read at cadf25dc:** `kernel/src/kernel.ts`, `resume.ts` and `state.ts`, `kernel`'s API report, README and resume tests and support; `effects/src/gate.ts` and `resume.ts`; `sdk/src/defaults/composed-run.ts`, `run-takeover.ts`, `run-model.ts`, `run-tools.ts`, `run-waits.ts` (in part); `context/src/transcript.ts` and `assemble.ts` (in part); `model/src/records.ts` and `client.ts` (in part); `strategies/src/tool-loop.ts`; `sdk/test/census.ts` (in part), `composed-resume.test.ts` (in part); every `package.json` naming `@heniochos/kernel`; `pnpm-lock.yaml` (the `kernel` entry); ADR-235 (head), ADR-260, ADR-307 (decisions), ADR-309 (decisions), ADR-317 and ADR-319 (decision lists), ADR-323, ADR-327 and ADR-330; T68's, T78's, T94m.3's and T94n's committed contracts (T94n at 1c6da9af); the manifest at 1c6da9af; DEFERRALS at 1c6da9af; the ticket template and decompose-spec's Phase 3 run-time insert paragraph and "Cite, don't copy"; `BUILD/tools/accepted-warnings.txt` (72 lines).
- **Not read:** T94 ruling 1 (the contract cites it as T94n.2's contract does, saying so), and the operator's decisions file (not cited).
- **Disclosure.** Before this session's context was compacted, one `shasum` glob over `inserts/T94n.1/round-3/` also hashed that directory's `notes.md` (`3a96915186c80add5fee3a3941c1f69b1643254e2728e8bb03c69f0039451025`), which START does not name. It was hashed only, never opened or read, and nothing here rests on it.

## 2. The restore: choices

- **One optional member,** `proposed?(completed: EventEnvelope): Promise<readonly ToolCall[]>`, beside `usage` (`kernel/src/resume.ts:72–86`). It mirrors `usage`'s form: the kernel hands it one envelope it read from the run's own stream, and the binding reads that envelope's content through the store. The name is left to the worker.
- **Why a member at all.** The calls are content the kernel does not hold: the completion carries its stored response by reference and only a `toolCalls` count (`sdk/src/defaults/run-model.ts:317–344`; `contracts/src/sources/bodies.ts:285`), and `kernel` has no `model` edge (graph row 33, as ADR-307 decision 4's producers note and the kernel's imports show). ADR-260 decision 5 already says a completed call's response is "content the kernel does not hold at C0".
- **The conditions** (the contract's deliverable 1): only where no step is open; the folded last close proposed calls with a stop handed to the strategy; no `effects.effect.intended` and no `tools.call.rejected` after it; the member bound. The two kinds are the first durable record of any dispatch on the composed run:
  - `effects/src/gate.ts:484–491`: every decide group opens with `intendedDraft`, and a failed decision records nothing (:461–468);
  - `kernel.ts:1911–1921` and ADR-309 decision 11: a call rejected before any decision reaches the plane's `rejected`, which records `tools.call.rejected`;
  - the kernel's own reset of `outcomes`, `last` and `proposed` (:2179–2181) is in memory only, and a host stop drained at the batch's first iteration breaks before any call (:2199–2201).
- **The completion read:** the closed step's own call (`ks.call`, ADR-309 decision 6) at its last attempt, so a summariser's call (which takes its own ordinal) is never handed.
- **The check:** count against the close's `proposed` and the completion's `toolCalls`, ids non-empty and distinct. A mismatch, a throw or a missing completion suspends `ledger_unavailable`, as `reenter`'s usage read does on a throw (:2450–2461). The alternative, restoring nothing on a mismatch, would leave the calls unanswered silently; a suspension parks under the crash-loop guard instead and is visible.
- **The overflow stop.** A `context_window_exceeded` `finish` goes through `overflowed` and a retry (:1642–1652, :1731–1733). Whether its close is committed with its `proposed` count was not settled from the code; the contract excludes it and leaves the exclusion's form, read from the handling table, to the worker.
- **`KernelState` unchanged.** The scan for dispatch records is a local read in `reenter` (an internal helper beside `recordedCalls`), so no exported type other than `ResumeBinding` moves.

## 3. The outcome form: the point the coordinator rules before review

### 3.1 The window's two paths (settled from the code at cadf25dc)

| stop in the window | record after the `finish` close | turn on the resume | `tool-loop`'s decision with `last` restored |
|---|---|---|---|
| a crash, or a lost lease | nothing (the turn kept) | kept (`reenter`, :2444) | `fresh` false, so it dispatches every call (`tool-loop.ts:56–60`) |
| a recorded host stop (`evicted`, `host_shutdown`) | the turn closed `suspended`, `ledger.run.suspended` (:2656–2679) | a new `continue` turn (:2547–2553) | `fresh` true, set by `ledger.turn.opened` (:64–66), so it steps (:53) |

- **The host stop reaches the window.** The handle's `stop` aborts the run's cancel (:3096–3102), and a `finish` that has already closed is followed by `boundary`'s cancel check (:1350–1353) or the batch's break before its first call (:2199–2201).
- **T94n.1a's smallest fix closes the crash path only.** Its notes § 12.6 say "the strategy then dispatches them". Under a recorded host stop, `tool-loop`'s turn rule (`tool-loop.ts:5–6`: "The observation's last step outlives a turn, so the state folds one ledger fact") still steps, so the calls stay unanswered. This is the drafting's main finding beyond § 12.6.

### 3.2 The form proposed

- **A kept turn:** the strategy decides on the restored observation and dispatches the restored calls as a first dispatch, through `effect` (intake, `RunEnv.decide` and the gate's decide group, an ask's landed wait, a permit's `execute` with its mints and fences), at attempt 1.
- **A turn the record closed:** at the resumed `continue` turn's first boundary, before the strategy's first decision, the kernel answers the restored calls by ADR-330 decision 4's batch rule, the form `cutClose` uses (:2500–2520). Each is proposed and decided through one `dispatch`. A permitted call is refused `cancelled` through the plane's `refused` and never run, settling a begun effect `abandoned`, with the kernel's own outcome `{ kind: "cancelled", stop: "cooperative" }`. A denied call keeps its denial, and an ask takes its landed wait. Then the strategy decides on those outcomes.

### 3.3 Its evidence

- **REQ-KRN-415** (spec:2819; T68's): exactly one recorded outcome per proposed call. A first dispatch records the call's settle or rejection; the batch records the decide group and a settle `abandoned`, or a settle `denied`. Both are the record D-T68-1's how-to-verify reads ("`tools.call.rejected` or `effects.effect.settled`").
- **The at-most-once rule.** The gate's header: "An effect begun by an earlier writer is never dispatched by `dispatch`, only by `recover`" (`effects/src/gate.ts:15–16`). A restored call has no intent, so no effect was begun for it, and the intent commits before any dispatch (REQ-POS-208, spec:3041; `gate.ts:484–491`). Its first dispatch begins a new effect, attempt 1. Recovery has already run before the loop (`kernel.ts:2970–2977`), with T94n's admission inside it [T94n], and no restored call is among its effects.
- **T94n's re-execution table** [T94n] (T94n's deliverable 2 at 1c6da9af; `effects/src/recovery.ts:28–70`): "a permitted, never-dispatched effect is dispatched; an in-doubt one is re-executed only where its class and plan allow it; an at-most-once one is never re-executed". The table is over effects with an intent. A restored call is one step earlier, proposed and not decided, so it is outside the table; its first dispatch is the table's first row read one step earlier. REQ-RUN-307 (spec:1591, T41's) reads the same way: "a permitted effect is … dispatched as attempt 1 or settled `abandoned`".
- **The batch's `cancelled`** is REQ-POS-207's `not-started` typed synthetic result (spec:3040; T78's deliverable 4 records SR-11's mapping to REQ-RUN-309's `abandoned`). No tool-error guard counts it (ADR-235's mapping; chain notes, T94m.2, round 2's blocking finding). The gate's own header gives the same reading for an effect never dispatched: it "settles `abandoned` with its reason" (`gate.ts:26`).
- **No permitted call runs that no strategy dispatched,** except the landed ask's approved call (ADR-330 decision 4). The batch is the kernel's only landed form that answers proposed calls without a strategy's directive.
- **No new record kind or code.** The batch's records are the landed ones (ADR-330 decision 4; the composed plane's `refused`, ADR-316 as ADR-330 cites it). `CallRejection` has no `not_started` code (`contracts/src/generated/types.ts:7797`), and the composed plane's `refused` records nothing for a call never begun, so a not-executed outcome needs the decide group first. That is why the batch decides each call before refusing it.
- **The transcript answers positionally** (`context/src/assemble.ts:820–828`), so the batch's settles after the response answer its calls in order, provided no transcript item falls between. The composed host-stop case asserts that, and the contract's stop rule covers its failure.

### 3.4 The forms not taken

| form | why not |
|---|---|
| a first dispatch everywhere (T94n.1a's smallest fix as written) | after a recorded host stop the landed strategies step, so the calls stay unanswered unless `tool-loop`'s turn rule changes, and `strategies` is outside the change set |
| the batch everywhere (every restored call closed not-executed) | it answers every call, but nothing dispatches a restored call: a crash's kept turn spends a model call to re-propose them, case (a) cannot exist, and the `last`-empty mutant START names is equivalent |
| the kernel dispatching the restored calls itself, to run | runs effects that no strategy directed; it is not ADR-330's form, whose permitted calls never run |
| the strategy's first directive deciding (the batch only when it is not a `dispatch`) | the strategy decides on an observation the batch then changes (its inputs at that boundary included), and a `dispatch` of some calls leaves the rest, as the live path does (:2179–2181) |

### 3.5 Sub-points inside the form

- **An ask in the batch** takes its landed wait (ADR-330 decision 4), so what it approves runs in the turn its answer opens. That follows ADR-330 exactly. The alternative, refusing an ask's call, would leave its approval request pending with its effect settled, which the next resume's `approvals` would count as pending (`kernel.ts:3020`, :3033–3036).
- **A strategy's own turn close after the step's close** (a custom strategy that yields with calls unanswered, then a stop) is a closed turn, so the batch answers those calls on the resume. Live, the same calls stay unanswered: the kernel's landed lenience toward a custom strategy is unchanged (Out of scope).
- **The batch's place** is the resumed turn's first boundary, where `cutClose` answers an interrupted turn's calls (:2555), so no steer or input is applied before it.

## 4. The security checks and their cases

| check (START) | the case that fails without it | its mutant |
|---|---|---|
| no call restored whose outcome is already recorded | `kernel` case (c): an intent committed after the close, then a kill; nothing restored, the call executed once across both kernels | the restore without the dispatch-record check (dispatched again). The case passes on the base, which restores nothing; it cannot be red first |
| no call restored that the recorded completion did not propose | `kernel` case (d): one call more, a repeated id, or a throw, suspends `ledger_unavailable` with nothing dispatched; case (a)'s recorded id and arguments; the composed crash case's intent | the check removed (the extra call dispatched) |
| dispatched only through the same gate, approval and credential path | case (a)'s `checkpointFindings` over `gatedPlane` and `loggingGate`; case (e)'s ask; the composed crash case's intent, decision, `load`, `mint` and `revoke` | a restore that runs the calls through the plane's executor around `effect` |
| reads only the run's own record, never input given with the resume | case (a)'s resumed model, scripted to propose another call if asked first; the composed binding reads only the completion's stored response through the run's reader | a restore that asks the resumed model for the calls |
| (the form's own) no permitted restored call run in a turn the record closed | case (b); the composed host-stop case | the batch removed |

The other START mutants: the member unbound fails cases (a) and (b) and both composed cases; `proposed` left empty fails (a) (`call_not_proposed`) and (b) (nothing answered); `last` left empty fails (a) (the stand-in strategy steps).

## 5. Seams

- **T94n** [T94n]: recovery, the admission inside `recover` and the port's catch run before `reenter` (`kernel.ts:2970–2977`; ruling 5 for T94n). A restored call has no effect, so the re-execution table never meets it. The composed crash case's dispatch runs over T94n's re-attached placement, which a resumed `shell` dispatch needs.
- **T94n.1** [T94n.1]: the kill support in `composed-support.ts` (its deliverable 1, "The kill"). This ticket asks for one more named point, the commit of a `finish` close with calls, held from test support. Its form is T94n.1's worker's; if it cannot hold there from test support, this ticket's worker stops.
- **T94n.1a** [T94n.1a]: its fold withdraws a completed response whose step closes `error` (five paths). This ticket's window is a normal close, whose response the fold keeps, so the two are disjoint; T94n.1a's notes § 12.6 say "Form A does not reach it". Its kept-turn push means the restored dispatch after a crash counts under the kept turn, and the host-stop batch's decisions under the turn the resume opens. Its `context` 0.8.0 (`TRANSCRIPT` schema 3) is the fold the composed cases read.
- **T94n.2** [T94n.2]: its binding's `approvals` answers approvals before the loop (`kernel.ts:3020`), so before this restore; a window record holds no approval after the close. T94n.2 edits the same `resumed` binding in `composed-run.ts`; this ticket adds one member after T94n.2's close. T94n.2's cases keep outside the window (its deliverable 8).
- **ADR-330's interrupt on a kept resumed turn** (T94n.1a's notes § 12.6, last point): once `proposed` is restored, `cutClose` answers the restored calls if the kept turn is interrupted before the strategy dispatches them. No case is priced for it; the `proposed`-empty mutant of case (a) covers the restore it rests on.

## 6. The window's residual (a point for the coordinator)

- **The residual.** A stop inside a batch leaves the calls the batch never reached unanswered:
  - a host stop: `dispatch` breaks on the run's cancel between calls (:2199–2201), then the stop closes the turn `suspended` (:2656–2679);
  - a crash between two calls: the same record, with no stop;
  - a stop during an ask's wait (:2084–2147): the composed run binds `answered` (`run-waits.ts:173–`), so the kernel waits in place, and a stop there leaves the calls after the ask unreached; T94n.2's binding answers the asked call on the resume [T94n.2], not the later ones.
- **Why it is not in this ticket.** START keeps "the case where the stop came after a dispatch (nothing restored)", and the at-most-once check is simplest all-or-nothing. A restore of only the unreached calls would need each call's own record (which call each intent or rejection answers), which `kernel` reads through no binding today, and the restored ordinals would no longer match the close's `proposed`.
- **What is drafted.** `ledger-lines.md` § 5.2 drafts D-T94n.2a-1 (kind H) for the coordinator to open at the insert, with its receiver named before T94o's START. The contract's deliverables 6 and 7 read "if opened". T94n.2's cases already keep every asking step to one call (its deliverable 8) [T94n.2].

## 7. The binding table

| id | owner | here | how this ticket bears on it |
|---|---|---|---|
| REQ-DX-110 (spec:4472) | T94 (index) | stamped as a part | `sdk`'s binding is assembly code adding no mechanism; the mechanism is `kernel`'s |
| REQ-KRN-415 (spec:2819) | T68 | bound | each call a `finish` close proposed gets one outcome after a resume |
| REQ-KRN-131 (spec:3019) | T78 | bound | the restore reads the refolded record; a bad answer is a driver stop (`ledger_unavailable`), never a terminal |
| REQ-POS-207 (spec:3040) | T78 | bound | the batch's `cancelled` is its `not-started` synthetic result for a closed turn's restored calls |
| REQ-POS-208 (spec:3041) | T78 | bound | the restored dispatch passes the checkpoint conformance (`checkpointFindings`) |
| REQ-RUN-307 (spec:1591) | T41 | read, not bound | the reading of a never-started effect: dispatched as attempt 1 or settled `abandoned` |
| REQ-POS-807 (spec:1638) | C1 | read, not bound | the restore re-invokes no model; it claims nothing of this C1 row |

## 8. The census and the versions

- **The census does not change, and how that is known:**
  - the member is called only in `reenter`, which only `drive`'s resumed start reaches (`kernel.ts:2524–2526`), which only `resumeRun` passes (:2942–3060); the batch runs only over restored calls;
  - `sdk`'s census runs fresh starts only, through `startCensusRun` (`sdk/test/census.ts:1–10`; ADR-323 decision 1), and `kernel`'s census one fresh run (`kernel/test/census.ts:1–9`);
  - compose counts calls on fillers and the five `RunEnv` seams (ADR-323 decision 4); `ResumeBinding` is neither;
  - the registered entries (ADR-323 decision 7; `sdk/test/census.ts:133–182`) gain nothing: the new helper is internal to `run-takeover.ts`, which `sdk/src/index.ts` does not export, and `parseToolArguments` is called, not registered.
- **The versions:**
  - `kernel` 0.12.0 → 0.13.0, `signature-changed` on `ResumeBinding` (chain notes, T94d: an optional member on an exported interface sizes so). Ruling 1 for T94n.2, point 3, approves the pre-1.0 major.
  - **Dependants at cadf25dc:** `git grep '"@heniochos/kernel"' cadf25dc -- '*package.json'` finds only `packages/kernel/package.json` (its name) and `packages/sdk/package.json` (:44, the peer `^0.12.0`; :67, the dev `workspace:*`). `pnpm-lock.yaml` records only the dev edge (`specifier: workspace:*`), so it should not change.
  - `sdk`: as the gate sizes it. Its report prints `kernel` as one namespace re-export (`sdk/api/index.api.json:1021–1025`), so it does not move. When its `kernel` range last moved, the gate sized `sdk` 0.13.0, a pre-1.0 major (chain notes, T94m.2), so the same is likely here.

## 9. The size, by file and deliverable

The prices are START's: an `sdk` case about 46, a part's case about 40, a mutant about 15 to 20, at the band's middle, and 1.7 times those. Source mutants are hand-run and cost no committed lines (ADR-330 decision 11's form); test-level variants are priced.

| file | earlier prices | at 1.7 times |
|---|---|---|
| `kernel/src/resume.ts` (the member 8, the internal helper 25) | 33 | 56 |
| `kernel/src/kernel.ts` (the restore in `reenter` 15, the batch at the resumed turn's first boundary 12, `effect`'s refusal widened 3) | 30 | 51 |
| `kernel/README.md` and `package.json` | 3 | 5 |
| `kernel/test/resume-support.ts` (the member's stand-in, the held plane, the intent-committing gate) | 25 | 43 |
| `kernel/test/` new file: case (a) 45 with its unbound variant 15, (b) 45, (c) 45, (d) 30, (e) 30 | 210 | 357 |
| `sdk/src/defaults/run-takeover.ts` (the helper) and `composed-run.ts` (the member) | 25 | 43 |
| `sdk/package.json` (range and version) | 2 | 3 |
| `sdk/test/`: the crash case 46 with its unbound mutant 15, the host-stop case 40 | 101 | 172 |
| `sdk/test/composed-support.ts` (the kill point) | 10 | 17 |
| `sdk/test/live-safety.test.ts` (`TESTS`) | 1 | 2 |
| **total** | **440** | **748** |

By deliverable: 1, about 51 (87); 2, about 15 (26); 3, about 235 (400); 4, about 138 (235); 5 to 7, about 1 (2).

- **Against ruling 1's figure** (218, 371): `kernel` source +33 (the check and the dispatch-record scan 18, the batch 15), `kernel` cases +113 (cases (c) to (e) 105, and support for two ways into the window 8), `sdk` cases +65 (the host-stop case 40, the unbound mutant 15, the kill point 10), `sdk` source +7 (the stored form's check). The middle at 1.7 times, about 748, is well under the read budget of about 1,750, so START's block does not apply.
- **The checkpoint:** deliverables 1 and 2, the kernel support, case (a) with its variant, and case (b): about 196, or about 333 at 1.7 times. Stop past about 780 (1,750 × 196 / 440).
- **At the landed ratios** (0.92 to 1.78; chain notes, T94m.3): about 405 to 783.
- **The PHASE LOG line** in `ledger-lines.md` § 3.2 is 1,485 bytes (UTF-8, newline excluded), with its placeholders unexpanded; the coordinator's `<date>`, `<base>`, `<chainTip>` and `<rounds>` add under 100.

## 10. Points for the coordinator

1. **The outcome form** (§ 3; the contract's deliverable 2), to rule before review: a first dispatch where the record keeps the turn, ADR-330's batch rule where it closed it. Its sub-points: an ask in the batch takes its landed wait (§ 3.5); the batch at the resumed turn's first boundary.
2. **The residual** (§ 6): whether to open D-T94n.2a-1 at the insert, as `ledger-lines.md` § 5.2 drafts it, and who receives it.
3. **The second composed case** (the recorded host stop) goes past START's "one composed `sdk` case". It is the only composed evidence for the batch's answers folding right after the response (§ 3.3), about 40 lines (68 at 1.7 times). Without it, the stop rule's fold clause has no case.
4. **Case (c) cannot be red first,** since the base restores nothing; its mutant is the check's evidence (§ 4).
5. **The mismatch's answer** is a suspension `ledger_unavailable` rather than restoring nothing (§ 2), a REC.2 reading.
6. **`sdk`'s version** is the gate's; a pre-1.0 major is expected from the range's move (§ 8).

## 11. The validator's dry run

- **How it ran** (2026-12-03T18:46:39Z stamps).
  - It ran once, in tree mode, on a fresh `git archive 1c6da9af` copy under the scratch directory.
  - The copy held stub chain rows and contracts for T94n.1, T94n.1a and T94n.2, from their round-3 drafts, after T94n's `95n` row. It also held this draft's row and contract, the Plan extensions line, the CURRENT STATE edit, the PHASE LOG line, the D-T94-1 note and § 5.2's row.
  - Each block was placed by a script that asserted it appeared exactly once in its file after placement.
  - TMPDIR and `--json` pointed inside scratch, a `mktemp` shim came first on PATH, and `--now` came from the clock.
  - The command was started in the foreground. It ran past the tool's 120 s limit, so the harness moved it to the background. It was not started again; its output went to the scratch directory.
- **Its result:** exit 0, 0 violations and 78 warnings. 72 of them match `accepted-warnings.txt` line for line, and none of the accepted lines is absent. The 6 others are:
  - this ticket's `reqindex` line, as § 6 of `ledger-lines.md` gives it;
  - the three stubs' `reqindex` lines (T94n.1, T94n.1a and T94n.2);
  - the `nextTicket` line (`T94n.2a` is not the lowest unlanded row, `T94n`, in the 1c6da9af copy);
  - one unexpected line: `~ reqindex: ticket 095n_T94n.2a__resumed-proposed-calls.md stamps REQ-KRN-415 but the manifest index assigns it to 'T68'`.
- **The unexpected line, fixed after the run.**
  - The cause: the validator reads every id in the `## Requirement IDs` section (`check-build-memory.sh:1214–1217`), and that section's paragraph named REQ-KRN-415.
  - The fix: the sentence now says "under T68's requirement that each proposed call gets one outcome, which this ticket binds (Notes)".
  - One other edit followed the run. It changed one line anchor in deliverable 3 from `resume.test.ts:118–153` to `:117–153`, to match § Load. It touches no row, header or id.
  - Checked by applying the validator's own `awk` extraction to the section: it now holds only REQ-DX-110.
  - Not re-run, under START's one-run rule. The coordinator's run at the insert confirms it.
- **The PHASE LOG line** is 1,485 bytes with its placeholders, and 1,519 bytes as placed in the dry run.
- **Cleanup.** The copy and the scratch directory were deleted after the run.

## 12. Revision 1: ruling 1's stop in point 2 fired (2026-12-03T18:53:21Z)

- **The ruling.** Ruling 1 for T94n.2a (`docs/planning/work/_coordinator/2026-12-03-T94n.2a-ruling-1.txt`, SHA256 `7ab6c0d843dbef7ca224de1775dc6fdcd5705e74dd50198847b377f159ef5e40`, checked before reading) does three things:
  - it rules deliverable 2's form as drafted;
  - it brings the mid-batch residual into scope, with an answered set keyed by call id;
  - it says to stop and return with the evidence if the record does not name a call's id in one of the three records at cadf25dc.
- **What the records name at cadf25dc.** None of the three names the tool call's id in its body or its envelope. Only the rejection names it, and only in content.
  - **`effects.effect.intended`:**
    - its body holds `correlationId` (`^e<ordinal>$`, the gate's effect slot), `tool`, `args` (a content ref), `delivery`, `timeoutMs`, `parent` and `repeatOf` (`contracts/src/sources/effects.ts:45`, :155–167);
    - its envelope's scope holds only the turn, step and effect ordinals and a child run, and `causes` holds record refs (`contracts/src/sources/envelope.ts:81–86`, :114–132);
    - its stored content is the arguments (`run-tools.ts:454`) and a preview of the tool, version, surface name, args, repairs, class, requirements and model (`tools/src/intake.ts:330–338`; `run-tools.ts:462`). There is no call id.
  - **`effects.effect.settled`:** `correlationId`, `attempt`, `outcome` and `mediation` (`effects.ts:181–189`).
  - **`tools.call.rejected`:** its body has no call id. Its `call` member is a content ref to `{ call, name, arguments }` (`run-tools.ts:445–451`; `contracts/src/sources/tools.ts:77–95`). A rejection with no proposal stores `{ name }` only (:800–803).
  - **The kernel's own records:** the kernel commits no record per tool call. Its dispatch path commits only an interrupt and an ask's suspension (`kernel.ts:2032`, :2098).
  - **Where the mapping lives:** the composed plane keeps it in memory only (`calls`, `tickets`, `presented`; `run-tools.ts:420–424`), so a crash loses it.
  - **No other record kind names one.** The only `toolCall` member in the sources is `model.call.delta`'s, and that record is never appended (`bodies.ts:309–319`).
  - **The transcript** answers calls by position, not by id (`context/src/assemble.ts:820–828`).
- **So the per-call answered set keyed by id cannot be read from the record at cadf25dc,** except for rejections, through their content. Nothing was revised: the contract and the ledger lines are round 1's, and no dry run followed.
- **Forms the coordinator may weigh** (drafted for none):
  - **(i) Name the call in the intent's stored preview.** This is a `sdk`-only change: `run-tools.ts:462` adds the call id to the preview content. The rejection's content already names it. Whether the preview content has a schema that forbids the member is unread.
  - **(ii) Name the call in the intent's body.** This is a `contracts` revision, outside the change set.
  - **(iii) Answer by position, as the transcript reads.** The record's answers after the close cover the first k calls in proposal order. That is exact for `tool-loop`, which dispatches the whole batch in order (`tool-loop.ts:56–60`), but not for a custom strategy's subset or order.
  - **(iv) Draft the residual as D-T94n.2a-1,** as round 1's § 5.2 does.

## 13. Revision 2: under ruling 2 for T94n.2a (2026-12-03T19:03:14Z)

**The ruling.** Ruling 2 for T94n.2a (`docs/planning/work/_coordinator/2026-12-03-T94n.2a-ruling-2.txt`, SHA256 `cecc2269dab10ce18a84b6381c15128d37a0f5dc85fc748dcf5042d1193c30dd`) was checked before reading. It accepts § 12's evidence, and:
- builds `kernel`'s per-call form here, with the member's shape final;
- gives the call's id on the record to T94n.7;
- opens D-T94n.2a-1 at the insert.

**The revision.** The contract and the ledger lines are revised from round 1 in place, and `round-1/` is untouched. Read for it: `plan-r2.md` § 3, "T94n.7" (SHA256 `3df3e0fe854b41d6f0527b71462a1d779e5adb13d54e485fdf557b651745f67b`), which the ruling cites, and, at cadf25dc:
- `kernel.ts`'s `dispatch`, `awaited` and `cutClose`;
- `tool-loop.ts`'s `decide`;
- the record bodies § 12 names.

### 13.1 Dated corrections to the earlier sections (2026-12-03T19:03:14Z)

- **§ 2, "The conditions" and "The check."**
  - The dispatch-record condition no longer gates the restore. It is now a check of the member's answered set against the record: the set is empty exactly when no `effects.effect.intended` and no `tools.call.rejected` follows the close (§ 13.2).
  - The check gains that the answered ids are calls' ids, with none repeated.
  - The member may answer nothing.
- **§ 3.2, "A turn the record closed."** It now also covers an ask's wait (`kernel.ts:2098`), and it answers only the calls outside the answered set (§ 13.2).
- **§ 3.4.** It gains a fifth form not taken, answering by position (ruling 2, point 1).
- **§ 3.5, "An ask in the batch."** It stands. A stop during an ask's wait is read as a closed turn (§ 13.2).
- **§ 4.** Its first row's case and mutant are superseded by § 13.3. "Case (c)" there is now case (e), "case (d)" is now case (f), and "case (e)" is now case (g).
- **§ 6.** Superseded. D-T94n.2a-1 is opened at the insert, with T94n.7 its receiver (ruling 2, point 2; `ledger-lines.md` § 5.2). The contract's "if opened" clauses are gone.
- **§ 9.** The size is superseded by § 13.5. The PHASE LOG byte count is § 13.6's.
- **§ 10.** Answered:
  - points 1 and 3 to 6 by ruling 1 for T94n.2a, points 1 and 3;
  - point 2 by ruling 2, point 2.
- **§ 11.** That dry run was round 1's. This revision's is § 13.6's.
- **§ 12, "Forms the coordinator may weigh."** Ruling 2 settled them:
  - (ii), the call's id in the intent's body, is T94n.7's;
  - (i), the id in the stored preview, and (iii), answering by position, are refused;
  - (iv) is taken in part: D-T94n.2a-1 is opened for the composed run, while `kernel`'s per-call form lands here.

  "Nothing was revised" held for that stop only.

### 13.2 The per-call form: choices

- **The member's answer.** It is either nothing, or the calls with an optional set of answered call ids. "Nothing" is the binding's interim answer after any answer follows the close, so the run behaves as at cadf25dc. The answer's type stays inline in the member, or internal, so `kernel`'s report moves only by the member (chain notes, T94d).
- **`proposed` stays whole, at its own ordinals.** Strategies name calls by ordinal (`kernel.ts:2150`; `tool-loop.ts:56–60`), so dropping answered calls would shift every ordinal after them.
- **The answered-ordinal rule.** `dispatch` leaves an answered ordinal out of the batch. It does not refuse the directive: `tool-loop` names every ordinal, and a refusal would end the run `call_not_proposed`. The ceiling and the admission count only the calls it runs (:2156–2174). The rule is cleared with `proposed` (:2179–2181), so it acts only on the restored step.
- **The every-call-answered rule.** If the set holds every call, nothing is restored, so the strategy's observation is as at cadf25dc. Otherwise `tool-loop` would see a restored `last` and dispatch an empty batch.
- **The set against the record: an added check.** The ruling makes the at-most-once check per call. This draft adds `kernel`'s own two-sided check, a cheap scan of the lineage after the close, as round 1's scan was:
  - an empty set with an intent or rejection after the close is a bad answer;
  - a non-empty set with none after it is a bad answer.

  So a binding that under-reports with nothing in its set cannot make the kernel dispatch twice. It binds T94n.7's binding to answer nothing after an `invoke` that leaves the restored calls undispatched (`ledger-lines.md` § 7). A point for the coordinator (§ 13.7).
- **A stop during an ask's wait is a closed turn.** `awaited` commits the turn's close `awaiting_decision` (:2098) before it waits. On a resume, the asked call is in the answered set: its intent exists, and its answer is T94n.2's and recovery's. The calls after it take the batch rule. Live, under an in-place wait, they run in the turn the answer opens (:2139). This follows ruling 1's form by the record's turn close. A point for the coordinator, and a REC.2 reading.
- **A custom strategy's partial dispatch.** A custom strategy that dispatched some calls and then closed its turn is a closed turn on a resume, so the batch answers its other calls `cancelled`. Live they stay unanswered (the kernel's lenience). It is a REC.2 reading.
- **The transcript's positional answer** stays right for a batch dispatched in proposal order. `tool-loop` dispatches that way, and the batch and the answered-ordinal rule keep the order. A reordering custom strategy is already placed wrongly live. It is a REC.2 reading.
- **At cadf25dc, `sdk`'s binding reads only whether any answer follows the completion,** and answers nothing if one does. Ruling 2 for T94n.2a, point 1, calls this the interim.

### 13.3 The security checks and their cases (supersedes § 4)

| check | the case that fails without it | its mutant | red first |
|---|---|---|---|
| no call restored whose outcome is already recorded (per call) | (c) a three-call batch, the turn kept: calls 2 and 3 dispatched once, call 1 never again | `dispatch` without the answered-ordinal rule | yes: at cadf25dc calls 2 and 3 are never dispatched |
| the same, under a closed turn | (d) a two-call batch, host-stopped after call 1: the batch answers call 2 alone | the batch over every restored call; the rule removed | yes |
| the same: the set against the record | (f)'s empty set with an intent after the close, and non-empty set with none | the check removed (the call with the intent dispatched again) | yes |
| the same: every call answered | (e) nothing restored, including the member that answers nothing | the every-call-answered rule removed (a restored `last` shown) | no: it holds at cadf25dc by construction |
| the same, on the composed build at C0 | the interim case: an answer after the close, nothing restored, call 1 executed once | the helper without its lineage read (deliverable 1's check suspends the run) | no |
| no call restored that the completion did not propose | (f): one call more, a repeated id, an answered id naming no call; (a)'s recorded id and arguments | each check removed | yes |
| the same gate, approval and credential path | (a)'s `checkpointFindings`, (g)'s ask, (c)'s calls through `effect`; the composed crash case | the executor bypass | yes |
| only the run's own record | (a)'s resumed model scripted to propose another call; the composed helper reads only the reader | the restore that re-asks the model | yes |
| no permitted call run in a closed turn | (b), (d), the composed host-stop case | the batch removed | yes |

Ruling 1, point 3, asked which per-call case is red first. Cases (c) and (d) are, and case (e), round 1's case (c), is not.

### 13.4 Seams added by this revision

- **T94n** [T94n]: an answered call with an intent and no settle is recovery's (`kernel.ts:2970–2977`), before the loop. The answered-ordinal rule never meets it in `dispatch`.
- **T94n.2** [T94n.2]: a stop during an ask's wait leaves the asked call's approval to T94n.2's binding (`approvals`, :3020). The calls after it are this ticket's, by the batch rule, on the `kernel` path. On the composed build they are D-T94n.2a-1's until T94n.7.
- **T94n.7** (`plan-r2.md` § 3): it already revises `effects.effect.intended` (revision 2, the preview's durable home). The call's id joins that revision, and `kernel` does not move for it (`ledger-lines.md` § 7).

### 13.5 The size, by file and deliverable (supersedes § 9)

| file | earlier prices | at 1.7 times |
|---|---|---|
| `kernel/src/resume.ts`: the member with its set 12; the helper 33 (the completion's read, the calls' and the set's checks, the scan after the close) | 45 | 77 |
| `kernel/src/kernel.ts`: the restore in `reenter` 19 (with the every-call-answered rule); the batch over the unanswered ordinals 14; `dispatch`'s answered-ordinal rule 8; `effect`'s refusal 3 | 44 | 75 |
| `kernel/README.md` and `package.json` | 3 | 5 |
| `kernel/test/resume-support.ts`: the member's stand-in, the held plane, the intent-committing gate, the scripted multi-call model | 35 | 60 |
| `kernel/test/` new file: (a) 45 with its unbound variant 15, (b) 45, (c) 50, (d) 45, (e) 35, (f) 40, (g) 30 | 305 | 519 |
| `sdk/src/defaults/run-takeover.ts` (the helper 22, its lineage read 8) and `composed-run.ts` (the member 3) | 33 | 56 |
| `sdk/package.json` | 2 | 3 |
| `sdk/test/`: the crash case 46 with its unbound mutant 15, the host-stop case 40, the interim case 46 | 147 | 250 |
| `sdk/test/composed-support.ts`: the kill point | 10 | 17 |
| `sdk/test/live-safety.test.ts` (`TESTS`) | 1 | 2 |
| **total** | **625** | **1,063** |

- **By deliverable:**
  - 1: 67 (114);
  - 2: 25 (43);
  - 3: 340 (578);
  - 4: 192 (326);
  - 5 to 7: 1 (2).
- **Against round 1** (440 / 748):
  - `kernel` source: +26;
  - `kernel` cases: +105 (support 10; (c) 50 and (d) 45; (f)'s set variants 10; less 10 for case (e), which was round 1's case (c));
  - `sdk`: +54 (the lineage read 8; the interim case 46).

  The total rises by 185 (315). Round 1's per-call sentences that no longer apply, the restore's dispatch-record condition and case (c)'s single-call form, are folded into the check and case (e). That saves the 10 shown and leaves no separate line.
- **The stop.** The middle at 1.7 times, about 1,063, is under ruling 2's stop at about 1,300. At the landed ratios (0.92 to 1.78), it is about 575 to 1,113.
- **The checkpoint:**
  - what it covers: deliverables 1 and 2, the kernel support, case (a) with its variant, case (b) and case (c);
  - its size: about 282, or about 479 at 1.7 times;
  - stop past about 790 (1,750 × 282 / 625).
- **T94n.7's added part:** about 148 / 252, or 142 / 241 with the rejection's id read from its content (`ledger-lines.md` § 7). With it, `plan-r2.md`'s T94n.7 comes to about 798 / 1,357.

### 13.6 The PHASE LOG line and the dry run

- **The PHASE LOG line** in `ledger-lines.md` § 3.2 is 1,580 bytes (UTF-8, newline excluded), with its placeholders unexpanded.
- **The dry run** runs once, after this section, the last edit. It runs as under START and ruling 1, point 4:
  - stub rows and contracts for T94n.1, T94n.1a and T94n.2 from their round-3 drafts;
  - this draft's row, contract, Plan extensions line, CURRENT STATE edit, PHASE LOG line, D-T94-1 note and D-T94n.2a-1's row, each placed and checked.

  Its result and the placed line's byte count are in the return.

### 13.7 Points for the coordinator

1. **The ask's wait as a closed turn** (§ 13.2). On a resume, the calls after an ask are answered `cancelled`. Live, under an in-place wait, they run in the turn the answer opens. It reaches the composed build only at T94n.7.
2. **`kernel`'s two-sided set-against-record check** goes beyond the ruling's text. It makes T94n.7's binding answer nothing after an `invoke` (§ 13.2).
3. **A custom strategy's undispatched calls** are answered `cancelled` on a resume once its turn is closed. Live they stay unanswered (§ 13.2).
4. **Case (e) is not red first.** Cases (c) and (d) carry the per-call check red first (§ 13.3).

## 14. Revision 3: under ruling 3 for T94n.2a (2026-12-03T19:30:33Z)

**The inputs,** each checked before reading:
- ruling 3 for T94n.2a (`docs/planning/work/_coordinator/2026-12-03-T94n.2a-ruling-3.txt`, SHA256 `d110bca7e38412e9c861b10b05b45510ca06d6df517f46c3701e413258155a44`);
- review 1 (`review-1.md`, SHA256 `4f661e4b26ee736e5db144912745bceefd4c98feece764a33e439c4ff74a9517`).

**The starting point.** The coordinator's applied drafts matched `round-3/` byte for byte, and this revision starts from them. `round-1/` to `round-3/` are untouched.

### 14.1 Each applied replacement, checked at cadf25dc

- **R1, the kept-turn test.** It is writable, with one addition. `KernelState.last` carries no turn (`state.ts:47`, :183–189). The closed step's `ledger.step.closed` payload names `turn` and `step` (`kernel.ts:1725–1729`). So the restore's helper reads that close from the run's stream and compares its `turn` with `ks.turn`, and `KernelState` is unchanged. Added: deliverable 1's "The close's turn", and Notes, settled item 10.
- **R2, the later turn.** It is writable, but **fixed**: its cause was too narrow. A later turn the record holds open is opened by a resume's first pass (:2547–2548, :1330), and also by an in-place approval's answer (:2139). The test it gives, the closed step's `turn` below `ks.turn`, already covers both. The text now names both, and R3's "the later turn an earlier resume opened" and R10's REC.2 line follow.
- **R3, the boundary placement.** It is correct: `cutClose` sits at :2555 and `boundary()` at :2559, inside the drive's inner loop. The batch runs once, on the resumed drive's first pass, after the `cutClose` check. A cut kept turn is answered by `cutClose` itself, and `dispatch` leaves out the answered ordinals.
- **R4, the refusal after an approved ask.** It is writable, with one addition. An in-place answer opens a new turn with a fresh stop (:2139, :1336–1341), so a refusal read from the turn's stop would lapse there. That is R7's mutant. The refusal must be the batch's own, held until its last call. Added: one sentence in deliverable 2, and a point left to the worker. It is priced in `effect`'s refusal (3).
- **R5, case (b)'s second resume.** It is writable. The first resume's `continue` turn is committed before the batch's first `propose` (:2548, :1330), and the held `propose` precedes any intent in the stand-in plane.
- **R6.** It is confirmed. The driver-stop case calls `stop` after the dispatch's outcomes and then returns a `model_step` (`resume.test.ts:123–134`), which opens a step.
- **R7.** It is writable: `control.test.ts:270` binds the approval wake (`answered`) in `kernel`'s tests.
- **R8, the interim case's stop.** It is writable, with one addition. It needs a second named point in T94n.1's support, the commit of a call's `effects.effect.settled`. Added to deliverable 4's "The kill" and to the stop rule. It is priced inside the kill point's 10.
- **R9, R13, R14 and L1.** Each is confirmed as written. R14's :1738 and :1749–1755 were read.
- **R10.** It is broadened as under R2.
- **R11 and R12: two anchors fixed.** ":531–534" followed a `run-tools.ts` anchor, and it is `gate.ts:531–534`. ":2150, :2179–2181" followed a `composed-run.ts` anchor, and it is `kernel.ts:2150`, :2179–2181. Otherwise each is confirmed: `gate.ts:1783–1784`, `run-tools.ts:822`, `composed-run.ts:1642–1665`.

### 14.2 Dated corrections to the earlier sections (2026-12-03T19:30:33Z)

- **§ 2, "The conditions."** A truncated close's calls are answered by the plane's rejections appended just after the close (:1738, :1749–1755), not at it (review 1, finding 5). "The first durable record of any dispatch" holds only for a dispatch that runs, through `gate.begin` (finding 4).
- **§ 3.2 and § 13.2, the kept turn.**
  - A kept turn is now tested from the record: `ks.openTurn`, with the closed step's `turn` equal to `ks.turn` (R1).
  - A later turn the record holds open reads as closed, whether an earlier resume or an in-place approval's answer opened it (R2; § 14.1).
  - § 13.2's "with no stop recorded" was the cause, not the test (review 1, finding 1).
- **§ 3.5, "follows ADR-330 exactly."** It is withdrawn for the calls after an approved ask. In a restored closed turn they are answered `cancelled`, and the approved call runs once in the turn its answer opens (ruling 3, point 2; review 1, finding 2). This diverges from ADR-330 decision 4's live rule, which the ADR states and REC.2 reads.
- **§ 13.3, the cases.**
  - The table gains case (b)'s second resume, whose mutant reads the kept turn from `ks.openTurn` alone, and case (g)'s closed-turn ask, whose mutant reads the refusal from the cut turn alone. Both are red first.
  - **The interim case** now stops through T94n.1's support at call 1's settle commit, with no effect left open (R8). It drives the resumed run on to completion (R9), so its mutant, a suspension, fails (review 1, finding 3).
  - Its proxy cell in D-T94n.2a-1 reads "none at the insert" (L1).
- **§ 13.5.** It is superseded by § 14.3.
- **§ 13.7.** Points 1 and 2 are answered by ruling 3, points 2 and 3. Points 3 and 4 stand as REC.2 readings.

### 14.3 The size (ruling 3, point 3; supersedes § 13.5)

| deliverable | earlier prices | at 1.7 times |
|---|---|---|
| 1, the restore | 67 | 114 |
| 2, the outcome | 25 | 43 |
| 3, the kernel cases (case (b)'s second resume 20 and case (g)'s closed-turn ask 25 added) | 385 | 655 |
| 4, the composed binding and its cases | 192 | 326 |
| 5 to 7 | 1 | 2 |
| **total** | **670** | **1,139** |

- **By file,** only `kernel`'s tests and test support move: 385 (655).
- **At the landed ratios:** about 616 to 1,193.
- **The checkpoint:** deliverables 1 and 2, the support, case (a) with its variant, case (b) with its second resume, and case (c). It comes to about 302 (513). Stop past about 790 (1,750 × 302 / 670).
- **T94n.7's added part:** unchanged at about 148 (252). Its § 7 note gains ruling 3's set-completeness case.

### 14.4 The PHASE LOG line and the dry run

- **The PHASE LOG line** is 1,580 bytes with placeholders; the figures changed only within their own widths.
- **The dry run** runs once after this section, the last edit, as before. Its result is in the return.

### 14.5 Points for the coordinator

None new beyond § 14.1's two additions to the text, R2's broadened cause and R4's own refusal flag, each within ruling 3's rule.

## 15. Revision 4: under ruling 4 for T94n.2a (2026-12-04T16:45:26Z)

**The inputs,** each checked before reading:
- ruling 4 for T94n.2a (`docs/planning/work/_coordinator/2026-12-04-T94n.2a-ruling-4.txt`, SHA256 `317102048931a1c8111c6c59cd53140d6a84b6c374302367a50d06c825c7c495`), hashed again before acting;
- worker rulings 1 and 2 for T94n.2 (`2026-12-04-T94n.2-worker-ruling-1.txt`, SHA256 `1054718cd77f69ed7e38b5947189ff2687be7cd12b00df764ad8d8c9b803d6ef`; `-worker-ruling-2.txt`, SHA256 `e18706d8c2641409a555c36e8e81609db1e951020fb8f4a1dc14be798c9cba63`), read in full;
- the chain notes (`BUILD/chain-notes.md`, SHA256 `f6cf906210110dcb6b624f5b4a7d1d6a04fe3b616f858f2c663db1aef34bf669`), its sections for T94n to T94n.2 read in full;
- T94n.2's return (`BUILD/returns/T94n.2-done.md`) was hashed (`b1583a13…`, matching) and not read; nothing here rests on it.

**Read at 0f09dfdd,** one file at a time through `git show`: `kernel.ts` at the probe (:772–780, :815–830, :1922–1940, :3044–3056), the batch's loop (:2185–2214), the handle's `stop` (:3094–3104) and `resumeRun`'s approvals (:3016–3075); `kernel/package.json`; `kernel/test/support.ts:760–800`; `kernel/test/unanswered.test.ts:1–14`; `sdk/test/recovery-support.ts` in its exports and :38–210, :268–280; `composed-resumed-turn.test.ts:1–165`; `engine-held-answer.test.ts:360–454`; `live-safety.test.ts:225–232`; `composed-run.ts:1614–1622`, :1633–1644, :1870–1935, :2018–2062; `run-takeover.ts:100–132`; `run-tools.ts:424–472`, :826–850; `run-model.ts:316–352`; `run-records.ts:40–80`; `composed-resume.ts`' exports; `transcript.ts:244–320` and its withdrawal lines; `assemble.ts:818–830`; `sdk/package.json:40–47`; `sdk/api/index.api.json:1021–1025`; `effects/src/gate.ts`' diff from cadf25dc (one line, :340); ADR-335's, ADR-337's and ADR-339's decision lists, ADR-337 decisions 6 and 8 and ADR-339 decisions 9 to 11 in full; DEFERRALS' D-T78-4 and D-T94j-1 in full and D-T94n.2-1's cells; the manifest's rows 210–214 and its last Plan extensions lines; T94n.2's contract header and deliverables 6 to 8; the LEDGER's CURRENT STATE and PHASE LOG tail. `git diff --stat cadf25dc 0f09dfdd` over `packages` gave the moved files.

**The marks in §§ 1–14** stand as written, as dated history; each is resolved in § 15.1, and the contract and ledger lines carry no mark. That is this section's reading of point 1's "drop the mark" together with point 10's "by dated correction only".

### 15.1 Dated corrections: the marks, re-cited at 0f09dfdd (2026-12-04T16:45:26Z)

| § 1–14 line | mark | landed at 0f09dfdd | claim |
|---|---|---|---|
| 3 | all four | the convention retired: every claim cites its landed file and line | — |
| 45 | [T94n] | the admission inside `recover`: `composed-run.ts:1635–1642` (`admittedAt`'s guard; ADR-335 decision 7) | holds |
| 46 | [T94n] | the table: `effects/src/recovery.ts:28–70`, bound by `run-takeover.ts`' `openSteps` (:166) and `recoveryActions` (:213) (ADR-335 decisions 2 to 4); T94n's contract gained only 2 lines since 1c6da9af | holds |
| 81 | [T94n] | recovery `kernel.ts:2970–2977`; the admission as above; the port's catch, `answered` (`composed-run.ts:1756`; ADR-335 decision 8); the re-attach, `recordedRun` (`run-takeover.ts:47`; ADR-335 decision 1) | holds |
| 82 | [T94n.1] | the kill support is `sdk/test/recovery-support.ts` (ADR-336), not `composed-support.ts`, and it adds no named point (§ 15.5) | **changed** |
| 83 | [T94n.1a] | form A's withdrawal, `context/src/transcript.ts:170` and :212–222 (ADR-337 decision 1); the five paths, `kernel/test/unanswered.test.ts`; `context` 0.8.0 (`kernel/package.json:33`) | holds |
| 84 | [T94n.2] | the binding's `approvals`, `composed-run.ts:1888–1919`, with `heldAnswer` (:1817) and `answerResolved` (:1850) (ADR-339 decision 2), before the drive (`kernel.ts:3020`); T94n.2's cases outside the window (ADR-339 decision 9) | holds |
| 92 | [T94n.2] | as line 84; an approve of a never-dispatched `write` or `edit` is refused `precondition_required` until T94n.2b (ADR-339 decision 3) | holds, qualified |
| 94 | [T94n.2] | T94n.2's contract, deliverable 8 ("Every step a case scripts to ask proposes that one call only") | holds |
| 269 | [T94n] | as line 46 | holds |
| 270 | [T94n.2] | as lines 84 and 92 | holds, qualified |

### 15.2 Dated corrections: the other cites in §§ 1–14 (2026-12-04T16:45:26Z)

- **The 15 cites at cadf25dc** (lines 3, 8, 27, 117 twice, 181, 182, 193, 207, 237, 240, 249, 255, 258, 332) each hold at 0f09dfdd. No `kernel`, `contracts`, `strategies` or `model` `src` moved, `gate.ts` moved no line, and `sdk`'s binding answers as before for the behaviour those lines name. Line 117's dependants: at 0f09dfdd only `kernel`'s and `sdk`'s `package.json` name `@heniochos/kernel`.
- **The 7 cites at 1c6da9af** (lines 3, 8 three times, 46, 157, 165) are history: the reads and the round-1 dry run of that time. Line 46's is resolved in § 15.1.
- **Lines that moved,** each claim unchanged:
  - line 15: `run-model.ts:317–344` → :322–350;
  - lines 186 and 195: `run-tools.ts:454` → :456, and :462 → :469;
  - line 188: `run-tools.ts:445–451` → :452–459;
  - line 190: `run-tools.ts:420–424` → :424–431;
  - line 344: `run-tools.ts:822` → :829, and `composed-run.ts:1642–1665` → :2022–2051;
  - the contract's other `sdk` and `context` lines, as its § Load now gives them: the binding `resumed` :1618–1921 (`usage` :1883, `probes` :1884, `approvals` :1888–1919), `completedUsage` :106–127, `run-tools.ts:829–846`, `transcript.ts:250–312`.
- **Lines 82, 134 and 285** name `composed-support.ts` as the kill support's home: it is `recovery-support.ts` (§ 15.5).
- **The PHASE LOG's date.** §§ 13.6 and 14.4 filled `<date>` with a full stamp. The PHASE LOG's lines carry the day alone (`2026-12-04 — T94n.2 inserted`), so `ledger-lines.md` now uses `<day>` there and in the reviews path.

### 15.3 The re-cites that changed a claim

1. **The probe** (point 2). As drafted, the composed crash and host-stop cases stopped at the first exchange's close, before any command, so the restored call, the resume's first command-path call, would be refused `sandbox.probe_none` (`kernel.ts:1931–1933`). Each now dispatches a granted `CHECK` in step 1 and stops at step 2's close.
2. **The kill support** (point 3): it lives in `recovery-support.ts`, and it gains no point. `crashedAt` crashes before a picked group is appended, so "the commit of the close" is reached as a crash before the next group (the restored call's intent), and "the commit of a settle" as a crash before call 2's intent. The landed `settleOf` would leave call 1 in doubt. The host stop's hold is a local `BeforeAppend`.
3. **D-T78-4** is met in part at T94n.2, not flipped; T94n.2b flips it. **D-T94m.2-1** is DONE (T94n.1a).
4. **`kernel`'s version** did not move at T94n.1a (0.12.0, only its `context` range), so the contract's conditional is gone.
5. **The ADR numbers:** T94n.1b is ADR-338 and T94n.2 is ADR-339 (the contract had T94n.2 at ADR-338); this ticket's is ADR-340, and it is the twenty-eighth insert.
6. **An ask's wait:** T94n.2's binding answers the asked call, but an approve of a never-dispatched `write` or `edit` is T94n.2b's (ADR-339 decision 3). The contract says so in deliverable 2.
7. **The next insert** is T94n.2b, not T94n.3, and the chain row's next row at 0f09dfdd is row 96 (T95).

### 15.4 Each case's probe state and stop point

| case | probe | stop point |
|---|---|---|
| `kernel` (a)–(g) | not reached: `tools: "none"` (`support.ts:798`; `kernel.ts:775`) | as drafted (a held `propose` killed, or `stop("host_shutdown")` from the strategy or an `execute`) |
| composed crash | recorded at step 1's `CHECK` | crash, lapse form, before the second intent group: the record ends at step 2's close |
| composed host stop | recorded at step 1's `CHECK` | step 2's close held, the run stopped `host_shutdown`, the close appended; the turn closes `suspended` before any dispatch |
| composed interim | recorded at call 1's dispatch | crash, lapse form, before the second intent group: call 2's, after call 1's settle |

### 15.5 The kill support (point 3)

- **Landed** (`recovery-support.ts` at 0f09dfdd): `Stopped`, `StopOptions` (`backend`, `host`, `edit`, `started`, `until`, `lapse`), `evictedAfter`, `ResumeOptions` (`host`, `deps`, `after`, `crash`, `unpark`, `clock`), `resumedBy`, `resumeOf`, `crashedAt`, `settleOf`, `markerOf`, `holding`, `BeforeAppend`, `writersWith`, `intentOf` and `holds`.
- **The close** is reached by a local picker over `intentOf`: the second group holding an intent. A crash there leaves the close committed and nothing after it. A picker on the close's own group would crash before the close commits, leaving the step open, where the restore does not run.
- **The settle** is reached by the same picker in the interim case: call 2's intent group, after call 1's settle, since the batch is sequential (`kernel.ts:2198–2210`).
- **The host stop's hold** is a local `BeforeAppend` through `writersWith` and `evictedAfter`'s `edit`, with the handle from `started`. `BeforeAppend` may answer a promise (:203–205).
- Nothing in `recovery-support.ts` changes, and no `src` type gains a hook.

### 15.6 T94n.2b's items, case by case (point 4)

| case | precondition rule | stage B | recorder's window |
|---|---|---|---|
| `kernel` (a)–(f) | no: stand-in gate | no | no |
| `kernel` (g), with its closed-turn ask | no: the in-place answer is the kernel's own wake (`control.test.ts:270`), never `gate.answer` | no | no |
| composed crash | no: a granted `shell` `CHECK`, decided by the kernel's path, as F6's | no egress | no: a first decision in the drive |
| composed host stop | no: permitted, then refused `cancelled` before any dispatch | no egress | no |
| composed interim | no: a fresh run's granted `CHECK`s; nothing restored | no egress | no |

No case needs T94n.2b's fix, and none was changed for it beyond the probe step.

### 15.7 The seam beside T94n.2 (point 5)

- **The member's line** sits beside `usage` (`composed-run.ts:1883`) in the binding `resumed` returns (:1875–1920), and the helper beside `completedUsage` (`run-takeover.ts:106–127`).
- **It meets none of T94n.2's changes.** It reads only through `ledger.reader`; it calls neither `approvals` (:1888–1919) nor `heldAnswer`, `answerResolved` or `foldBegun`; and it touches neither `StartedRun.operations` (:391), `cancelRun` (`composed-resume.ts:105`), `precheck` (`composed-engine.ts:246`), the cancel (:826), nor `run-waits.ts`. The kernel reads it in `reenter`, after `approvals` (`kernel.ts:3020`, :2524–2526), so T94n.2's answers precede its lineage read.
- **No landed case reaches it:** ADR-337 decision 8 and ADR-339 decision 9 keep every landed kill outside the window, so each landed resume has a step open, or an intent after its last close.
- **`TESTS`:** the new file follows `"test/composed-recovery-operations.test.ts"` (`live-safety.test.ts:231`) under a comment naming this ticket.
- **The census:** ADR-339 decision 11 stands. The helper runs only inside the resume binding and the restore only in `reenter`; no census cell drives a resume, so `test/census.ts` passes unchanged.

### 15.8 The ADR, the rows and the ledger

- **ADR-340** in AC8, the ledger lines' § 2 and § 7; the ranges read ADR-296 to ADR-339 (deliverable 6's stop rule) and ADR-335 to ADR-339 (§ Load).
- **Rows** (point 7): no row takes a note beyond D-T94-1's and D-T94n.2a-1's own; `ledger-lines.md` § 5.1 gives each other row's reason. The carry to T94n.7 stands, re-cited (`run-tools.ts:452–459`).
- **Ledger** (point 8): the chain row after T94n.2's and before row 96; the Plan extensions line names T94n.2b next, the twenty-ninth; the PHASE LOG line at base 0f09dfd and chainTip `stevenvitali/heniochos-spec1-t94n-2`; CURRENT STATE `nextTicket` T95 → T94n.2a.

### 15.9 The size (point 9; supersedes § 14.3)

| deliverable | earlier | ×1.7 |
|---|---|---|
| 1 | 67 | 114 |
| 2 | 25 | 43 |
| 3 | 385 | 655 |
| 4 (with the probe set-ups) | 211 | 359 |
| 5 to 7 | 1 | 2 |
| **total** | **689** | **1,171** |

- **By file:** `kernel` `src` 89 / 151; `kernel` README and `package.json` 3 / 5; `kernel` tests 385 / 655; `sdk` `src/defaults/` 33 / 56; `sdk` `package.json` 2 / 3; `sdk`'s case file 176 / 299; the scan 1 / 2.
- **Deliverable 4's change,** +19: the two `CHECK` steps 8, the crash case's lapse and clock 3, and the local pickers 18 in place of the support's kill points 10.
- **At the landed ratios** (1.03 to 1.85): about 710 to 1,275. The middle at 1.7 times is under about 1,750, so no cut is proposed.
- **The checkpoint:** about 302 (513), unchanged; the rest about 387; stop past about 767 (1,750 × 302 / 689).

### 15.10 The PHASE LOG line and the dry run

- **The PHASE LOG line** is 1,672 bytes with its placeholders, and 1,670 filled (`<day>` 2026-12-04, `<rounds>` one digit), under 2 KiB.
- **The dry run** runs once after this section, the last edit, on a fresh `git archive 0f09dfdd` copy with no stubs. Its result is in the return.

### 15.11 Points for the coordinator

- The marks in §§ 1–14 are resolved by § 15.1 rather than edited in place.
- The PHASE LOG line takes `<day>`, the day alone, where earlier rounds put a full stamp.
