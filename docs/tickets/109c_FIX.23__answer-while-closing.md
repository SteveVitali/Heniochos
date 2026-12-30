# FIX.23 — An answer or a cancel sent while a held run is closing

- **Sequence:** 109c of 148 (fix 23) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T105b, with the tickets that landed what it changes: T94h and T94j (the engine over the composed runs, its approval methods and the run's channel, ADR-311, ADR-317), T94m (the leases and the broker's close in a run's exit, ADR-328), T94n.2 and T94n.2b (an answer and a cancel of a run no engine drives, ADR-339, ADR-342), T94n.9 (the slot a resume waits for, ADR-363), T103a (LV-02's `appr` job, ADR-434)
- **Run:** `implement-spec spec=docs/tickets/109c_FIX.23__answer-while-closing.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.23 is a fix at chain row 109c, directly after T105b and before FIX.21, FIX.22 and T105c. T105b's diagnosis found the defect in product code while it read a landed LV-02 failure (ADR-455's finding; its OPEN FINDINGS line). **The coordinator's ruling 1 for FIX.23** (`docs/planning/work/_coordinator/2026-12-30-FIX.23-ruling-1.txt`, SHA256 `1d1d8f3521e1bac9dafa433c0001272dbf6417b34156b33aa459e49b7b0a12d5`; a gitignored work file) binds beside this contract, as ruling 2 amends it (`docs/planning/work/_coordinator/2026-12-30-FIX.23-ruling-2.txt`, SHA256 `3d6c51b430f6fe5a3c7626b2c478272abe4d388677a055394ed78c53380451a0`; likewise); where they differ from it, they govern.

**What it fixes.** The engine holds a run until its handle's exit settles, and routes an answer and a cancel by that alone (`composed-engine.ts:865`, :950). The run's own drive ends earlier. A resume that finds an approval pending releases its lease and exits `awaiting_decision` (`kernel.ts:3098–3102`); only then are the run's servers and its broker closed (`closingWith`, `composed-run.ts:661`; `composed-resume.ts:98`), and only after that does the exit settle. In that span:
- **An answer is refused.** The approval is listed with `approve: true`, since the channel reads the held run (`composed-engine.ts:743`). The answer goes to the run's own mediator, whose writer has no lease, and is refused `unavailable`, `ledger_unavailable`, with nothing recorded. T105b read it with no load added: the lease released at 795 ms, `approve` offered at 805 ms, the answer sent at 807 ms and refused by 844 ms. Sent from the takeover's last commit, it was refused in five of five replicates, and refused again 42 to 72 ms after the release; the same answer succeeded once the exit had settled. A client that asks once leaves the run stopped at its ask.
- **An answer could be recorded with nothing driving the run on:** one committed after the resume binding counts the approval as pending (`composed-run.ts`, the binding's `approvals`) and before the lease goes. Read from the code, not run.
- **A cancel is lost.** It goes to the ended drive's handle. Before the exit it is accepted by a drive that commits nothing, and `kernel`'s method throws `cancel_unrecorded` (`methods.ts`, `cancel`), which the client reads as `outcome-unknown` `handler_fault`; after it the kernel refuses `run_not_driven` (`kernel.ts:2965`). The parked cancel (ADR-339 decision 7, `cancelled`) would close the run. Read from the code, not run.
- **A started run stopped at its ask has the same span,** between `releaseRecordedStop` and its broker's close (`composed-run.ts:618–627`). In the engine only the drain stops a run (`composed-engine.ts:1047`), so there its call is answered as deliverable 5 says. Read from the code, not run.
- **A refused resume makes the engine forget a run it holds.** `runs/resume` and `runs/unpark` hold a late handle before any build (`kernel/src/runs.ts:261`); it replaces the run's own in `composedHost.hold`, and once it is refused the run reads as not held, though it is still driven or closing. Its later asks are then denied (`channel`, `composed-engine.ts:743`), and a drain passes it by. Read from the code, not run.

ADR-317 named the refusal F7, and ADR-339 answers it for a run the engine does not hold. This fix covers the run it still holds but no longer drives.

**The rule** (ruling 1 for FIX.23, point 2): a held run's own drive takes an answer or a cancel only while it can act on it. Otherwise the call waits for the exit to settle, reads again which drive the engine keeps, and takes ADR-339's path where there is none.
- **A started run** is answerable from its start until its kernel's own exit settles, before its servers close.
- **A resumed run** is not answerable until its binding has counted no approval pending. If it counts one, it never is, and the call waits for the exit.
- The engine asks nothing again by a timer and re-sends nothing after a refusal: a call is routed once it is known who can take it.

**In `sdk` alone:** the signal in `composed-run.ts` and `composed-resume.ts`, the route in `composed-engine.ts`. `kernel`, `authority`, `ledger` and `contracts` do not change. The listing does not change either: `approve: true` in the span becomes true for an ask T94n's table rebuilds (`REBUILT_TOOLS`) and for an egress ask. An approve of any other ask, a `shell` call's among them, is still offered there and is answered `recovery_unsupported` by the pre-check with nothing recorded, as after the exit (ADR-339 decision 4); its deny is taken.

- **Re-anchored at 2380c574** (T105b's close; rulings 1 and 2 for FIX.23, the second `docs/planning/work/_coordinator/2026-12-30-FIX.23-ruling-2.txt`, SHA256 `3d6c51b430f6fe5a3c7626b2c478272abe4d388677a055394ed78c53380451a0`; a gitignored work file):
  - **No package source moved:** T105b changed `reference-agent`'s tests and the records alone, so every `sdk` and `kernel` anchor below reads at `2380c574` as it did at `c329681e`.
  - **`test/lv02-engine.child.ts`:** its second-writer mode changed (`overlaps`, ADR-455 decision 12); `approve` is still at :948, unchanged, and asks once.
  - **`legs/lv02-matrix.ts`:** a two-writers job may now hold a `rest` writer step at the next replicate. The `appr` job has none.
  - **The numbers:** ADR-456 is this fix's; T105b measured 710 lines, 2.15 times its raw.
- **Before this ticket in the chain:** T105b (109b), LV-10's guard job (ADR-455).
- **Its insert:** at T105b's close, directly after row `109b` and before `110`; its insert sets `nextTicket` to it. FIX.21 (ADR-457) is inserted at this fix's close, then FIX.22 (ADR-458), then T105c.
- **Anchored** on the code at `c329681e`, and confirmed at `2380c574`:
  - `sdk` 0.21.0: `defaults/composed-engine.ts` (`composedHost` :229, `precheck` :288, `claim` :473, `keep` :633, `resumed` :660, `taking` :665, `cancelled`, `buildOf`'s `channel` :743, `launch`'s :819, `heldMediator` :836, the approvals binding :858–876, `cancel` :947, `drain` :1038), `defaults/composed-run.ts` (`HeldAnswer` :395, `StartedRun` :425, the started run's handle :606–640, `releaseRecordedStop`, `closingWith` :661, the resume binding's `approvals`), `defaults/composed-resume.ts` (the resumed run's handle :89–104);
  - `kernel` 0.13.1, unchanged: `kernel.ts` (`control` :712, `cancel` :2956, the resume's `leave` and pending exit :3056–3102, `handleOf` :3142), `methods.ts` (`cancel`), `approvals.ts` (`answer`);
  - `reference-agent` 0.12.0, tests only: `test/lv02-engine.child.ts` (`approve` :948), `test/legs/lv02.ts`;
  - ADR-456 is this fix's.
- **Drafted** at `c329681e` under ruling 1 for FIX.23, on T105b's evidence; revised once after a fresh-context review, under ruling 2.

## Load (read these — do not re-read others)

- **Rulings and readings:** rulings 1 and 2 for FIX.23; T105b's run ledger, "The diagnosis under worker ruling 2 for T105b" (`docs/build/runs/T105b.md`), and its OPEN FINDINGS line; the evidence kept for this fix, as the START names it.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): the rows REQ-SEC-219, REQ-SEC-221, REQ-POS-520, REQ-KRN-122 and REQ-DX-110 with their Appendix A hooks (by script).
- **Contracts:** T94n.2's (`095n_T94n.2__resumed-approvals-and-parked-runs.md`) and T94n.2b's (`095n_T94n.2b__resumed-approved-calls.md`).
- **ADRs:** ADR-317, ADR-339, ADR-342, ADR-363, ADR-374, ADR-434, ADR-455.
- **Code:** the anchor's list, with `sdk`'s `test/engine-held-answer.test.ts`, `test/engine-approvals.test.ts`, `test/engine-resume.test.ts`, `test/engine-claim-release.test.ts` and `test/composed-resume-approvals.test.ts`.
- **Chain notes** (living, no pin): T94j, T94n.2, T94n.2b, T94n.9, T103a, T105b.

## In scope — deliverables

1. **Pa1, read first, by probes, recorded in ADR-456:**
   - the cancel in the span, before the kernel's exit and after it, on a resumed run with an approval pending;
   - an answer sent after the binding's count and before the lease goes: whether it commits, and what then drives the run;
   - the same answer on a started run stopped at its ask, between its lease's release and its broker's close, read on `startRun`'s own `StartedRun`, since the engine evicts no run;
   - `runs/resume`, `runs/unpark` and `runs/send` in the span: what each answers today (recorded, not changed);
   - the engine's drain (`composed-engine.ts:1038`), which reads its held runs once: what it does with a call that is still open, and whether an answer to a run it does not hold can take that run over after the drain has read them;
   - a `runs/resume` refused `run_limit_reached` while its run is driven, and while it is closing: what the engine then holds, and what its next ask, an answer and a drain do;
   - the exited run's content port, retired after its slot is released (`keep`'s `done`): whether a takeover released by the same exit can have a port in use closed.
   A reading that shows a premise of § Goal false is a stop.
2. **The signal** (`composed-run.ts`, `composed-resume.ts`): one member on `StartedRun`, kept off `ComposedRun` as its approvals are, that says whether the run's drive can act on an answer now, and settles when that changes. A started run's is open from its start and shuts when the kernel's own exit settles, ahead of `closingWith`'s closes. A resumed run's is shut from its build, before the binding reads the approvals it counts; it opens only when that count is zero, and shuts at the kernel's own exit. An unparked run's is a resumed run's: Pa1 reads whether its binding counts the same way. The held answer (`heldAnswer`) goes through the run's own mediator inside the binding, as today, and does not wait on it. The worker names the member and its form.
3. **The answer's route** (`composed-engine.ts`, the approvals binding): `answer` on a held run whose signal is open goes to its own mediator, as today. Otherwise it waits, and is then routed again. The route reads the run's kept drive (the `StartedRun` that `keep` last took, held until its own exit settles, as `budgetsOf` is), not the host's hold alone: `runs/resume` and `runs/unpark` hold a late handle before any build (`kernel/src/runs.ts:261`), and one refused `run_limit_reached` drops the hold of a run that is still closing. A shut kept drive is waited on until its signal opens or its exit settles. A run held by a late handle alone is waited on until its drive is kept or its resume is refused, never to the driven run's end. A run with neither takes `heldMediator`'s path, its pre-check included. Calls waiting on one run are routed one at a time in the order they came, each once the one before it is answered: two released by one exit would both claim the one slot, and the second would be refused `run_limit_reached`. A caller's aborted `signal` ends its wait: `unavailable`, `ledger_unavailable` (what the mediator answers a call aborted before its first read), with nothing recorded and no takeover after it. `list` and `eligible` do not change.
   **The hold:** a late handle that is refused leaves the run held as it was: its own handle is the hold again until its exit settles. A kept drive replaces its late handle, so the drain stops and counts each run once.
4. **The cancel's route** (`composed-engine.ts`, `cancel`): the same rule and the same order of waiting calls, if Pa1 reads as § Goal says. A cancel in the span waits for the exit, then takes the parked cancel; one sent before a resumed run's count waits for the count, and is taken in place if it is zero. A run whose terminal is committed is refused `closed` at once, before any wait, as today. An aborted wait is answered `unavailable`. A driven run's cancel is unchanged and does not wait.
5. **The drain:** a call waiting on an exit while the engine drains does not take the run over once it settles. It is answered `unavailable` with a registered reason, and nothing is appended. The drain marks itself before it reads its held runs. Every takeover, an answer's and a parked cancel's, to a held or an unheld run, reads the mark after its claim and again after its build, before the kernel's resume or the resumer's cancel; `keep` stops a handle it takes after the mark with `host_shutdown`. A check at the route alone misses a call whose build is running when the drain reads its runs.
6. **The cases** (each with its mutant, § Notes), in `sdk` over the composed run, each holding the exit open at a test seam (a server's or the broker's close that waits for the test), with no wall-clock sleep:
   - a `shell` approve in the span, answered `recovery_unsupported` with nothing appended; an `edit`'s approve and a deny in the span, each committed once after the exit through one takeover, the run driven on to its end;
   - an answer sent between the count and the lease's release: held, then committed through the takeover, the run driven on;
   - two answers in the span: one resolution, the other `already_resolved`, and one takeover; an answer then a cancel in the span: the answer committed, the run ended `cancelled`; a cancel then an answer: `cancelled`, the answer `closed`;
   - a resumed run with nothing pending: its next ask answered in place, no takeover;
   - a started run's ask answered in place, as today; and the signal of a `startRun` run stopped `evicted` at its ask, shut while its broker's close is held;
   - a `runs/resume` refused while its run is driven, then the run's next ask, offered and answered in place; and one refused in the span, then an answer, taken as if it had not been sent;
   - a resume that ends refused or crashed while an answer waits: a typed answer, nothing recorded twice, no call left open;
   - a cancel in the span, before and after the kernel's exit: the run ends `cancelled` once, with the principal's reason;
   - a drain with an answer and a cancel waiting: no takeover after it, and the drain completes.
7. **LV-02's case** (`reference-agent`'s tests): a fixture `appr` run over real child processes whose resuming child answers from the takeover's last commit (T105b's form, refused five of five before the fix): the first answer succeeds and the run goes on. `approve`'s single asking does not change, and no committed fixture report moves.
8. **ADR-456:** the rule, the signal's form and lifetime, the wait and the re-read, the cancel, the drain, Pa1's readings, the hold after a refused resume, that a wait has no timer of its own (the broker's close waits for the sidecar's reply, `egress/src/client.ts`; the caller's `signal` and a drain end it), and what stays as it was (the listing, `runs/resume`, `runs/unpark`, `runs/send`). It extends ADR-339 decision 4 to a held run that is no longer driven, and closes ADR-317's F7 for it. It rewrites neither.
9. **The versions** as `pnpm api` and `pnpm semver` size them: `sdk` alone moves, each move named; `StartedRun` is not in `sdk`'s index, so its API report should not move.

## Refusal codes (no new code)

The answers use codes already in use (`closed`, `already_resolved`, `ledger_unavailable`, `run_not_driven`, `run_limit_reached`, `recovery_unsupported`, and the driver-stop value `host_shutdown`). If a case needs a code no part registers, stop: the coordinator writes the operator point.

## Out of scope

- The kernel's exit order and the lease's release: unchanged. An exit that kept its lease until the broker closed would delay every takeover by another engine.
- The approval's listing and its `controls`.
- `runs/resume`, `runs/unpark` and `runs/send` in the span: read and recorded only, but for the hold a refused one leaves.
- Erasure's stop of a run in the span (`engine-governance.ts`, `stop`), and a sweep's next run or a `runs/start` in flight that outlives a drain: an OPEN FINDINGS line each at the close, owner REC.2.
- A run's closing records (`run-closed` revocations, the unanswered stop): FIX.22's.
- LV-02's `appr` bound (60 s) and its committed reports.

## Acceptance criteria

- [ ] AC1 — In the span, an approve and a deny are each committed exactly once, after the exit, through one takeover, and the run is driven on to its end; none is refused `ledger_unavailable`. Mutant: the route reads the hold alone (each answer is refused, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — An answer sent between the binding's count and the lease's release is not committed by the leaving drive: it is committed through the takeover, which drives the run on. Mutant: the signal opens at the run's build (the answer is recorded, nothing drives the run, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A driven run's answer does not wait and makes no takeover: a started run's ask, and a later ask of a resumed run with nothing pending. A started run's signal is shut from its kernel's own exit, read while its broker's close is held. A `runs/resume` refused while its run is driven leaves it held, its next ask offered and answered in place. Mutants: a refused late handle drops the run's hold (its next ask is denied, and the case fails); a resumed run's signal never opens (its later ask waits for an exit that does not come, and the case fails on its held assertion, not on a timeout); a started run's signal does not shut at the kernel's exit (it reads open while the close is held, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Two answers in the span give one resolution, one takeover and one `already_resolved`; an answer and a cancel waiting together are both taken, in the order they came; an answer waiting on a resume that ends refused or crashed is answered typed. Mutant: the waiting calls are not routed one at a time (the second is refused `run_limit_reached`, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A cancel in the span ends the run `cancelled` once, with its reason; a driven run's cancel is unchanged. A cancel sent before a resumed run's count that comes to zero is taken in place. Mutants: the cancel routed by the hold alone (the client reads `outcome-unknown` `handler_fault` before the kernel's exit and `run_not_driven` after it, and the case fails); the drive not read again after the wait (the cancel sent before the count takes the parked path and is refused `run_limit_reached`, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A drain with an answer and a cancel waiting completes, and neither takes the run over after it. Mutant: the drain's check removed (a takeover follows the drain, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC7 — LV-02's `appr` run over real child processes, answered from the takeover's last commit, succeeds at the first asking in all five replicates. The child answers from the store's commit notification, not from `approve`'s 50 ms poll, which misses the span. `lv05-prechecks.test.ts:418–428` pins three strings of the child and its `EngineInput` members, and stays as it is. Mutant: AC1's, read over the five replicates (any refusal kills it). *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Nothing else changes: every landed case passes with its assertions unchanged; no source outside `sdk` changes; no committed fixture report moves. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADR-456 written; the version move named; T105b's OPEN FINDINGS line and the 2026-12-24 `appr` line each take their dated note. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows it cites are stamped at their own tickets; § Load names them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (one resolution to an approval, one terminal to a run, one takeover to an answer), **enforced safety by default** (nothing is approved that the pre-check would refuse; a cancel is never lost), **live-first acceptance**, **library of parts** (assembly code in `sdk` alone; no mechanism added), **secrets** (fake credentials only), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | an answer in the span is taken, once | AC1 | the route reads the hold alone |
  | no answer is recorded by a leaving drive | AC2 | the signal opens at the build |
  | a driven run's answer is taken in place; a stopped run's signal is shut | AC3 | the signal never opens; it does not shut at the kernel's exit |
  | a refused resume leaves the run held | AC3 | the late handle's drop forgets it |
  | waiting calls are each taken, one takeover for two answers | AC4 | not routed one at a time |
  | a cancel in the span closes the run | AC5 | routed by the hold alone |
  | nothing takes a run over after a drain | AC6 | the drain's check removed |

- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. Heavy runs start only with at least 14 GiB free, one at a time, at concurrency 2 or less.
- **The landed cases that meet the changed paths** (the review's list at `c329681e`; none should change its result; run them first and after):
  - `sdk/test`: `engine-held-answer`, `engine-approvals`, `engine-disclosure`, `composed-answered-resume`, `composed-resume-approvals`, `engine-access`, `engine-claim-release` (:284 pins the exact authorizations, so the wait adds none), `eval-restart`, `composed-strong-recovery`, `engine-resume`, and `composed-lease` (:360 calls `closingWith` directly, so its signature stays);
  - `reference-agent/test`: `resume`, `conversation-view`, `lv05-prechecks` (:418–428 pins text of LV-02's child), `lv02-matrix` and `legs/lv01`, `legs/lv02`, `legs/lv02-cells`, `legs/lv10-fixture`.
- **Seams that exist as landed forms** (over the engine, inferred): the exit held by wrapping `connectBroker`'s `close` (`composed-egress-raw.test.ts:12`); the span between the count and the release held by wrapping the taken lease's `release` (`composed-refused-handover.test.ts:65–99`, `composed-revoke-mutant.test.ts:10`); before the count, a recovered command that waits for the test (`composed-refused-handover.test.ts:111–118`).
- **Points left to the worker:** the signal's name and form; the test seam that holds the exit open; the cases' files.
- **Stop clauses:**
  - the rule needs a change outside `sdk`'s source, a new code, a new record or a `contracts` change;
  - Pa1 reads a premise of § Goal as false;
  - the wait could deadlock: an exit that waits for the very call that waits on it (the broker's close and a pending egress answer, a slot a resume waits for, the serial retirement order). One is read, bounded and not a stop: an egress ask raised by a command the resume itself dispatches before the count (a recovered command's, or an answered approval's) waits for the count, which waits for that command, so its answer is taken once the command ends. ADR-456 names it;
  - the drain cannot be kept from a later takeover in `sdk`;
  - a landed case changes its result.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the signal, in a started and a resumed run | 20 | 20 | 136 | 116 |
  | the answer's route, the re-read, the order of waiting calls and the aborted wait | 32 | 65 | 330 | 281 |
  | the hold after a refused resume | 8 | 16 | 82 | 70 |
  | the cancel's route and the drain | 16 | 43 | 201 | 171 |
  | LV-02's case over real children | 0 | 20 | 68 | 58 |
  | **Total** | 76 | 164 | 816 | 696 |

  - **Checkpoint:** after deliverables 2 and 3 with AC1 to AC3 green, measured; stop past 700 (priced about 548 at 3.4 to that point, the hold included). If it stops, the cut is deliverable 4 with AC5 and AC4's and AC6's cancels, which then get their own row.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (a FIX ticket), with typecheck and lint forced. LV-02's `appr` cases have no rerun allowance in it.
- **For FIX.21, FIX.22 and T105c to T105i:** the `appr` job's stop has no allowance after this fix. FIX.22 re-anchors on `closingWith` and the started run's handle as this fix leaves them.
- **Shared decisions consumed:** SD-128 (T64). **Owned:** none; ADR-456 records this fix's decisions.
- **Paid execution:** none.
