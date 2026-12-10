# ADR-377: The headless client's live controls (SD-167, T96b's part; REQ-DX-320, REQ-DX-321)

- **Status:** Accepted
- **Date:** 2026-12-10
- **Ticket:** T96b
- **Requirement ids:** REQ-DX-320 (spec :4116; Appendix A :5290) and REQ-DX-321 (:4117; :5291), each stamped at its C0 slice and held at fixture layer. Their live legs are D-T96b-1 (REQ-DX-320 on LV-10 COMPOSED by INJ-10i) and D-T96b-2 (REQ-DX-321 on LV-04 COMPOSED). Both stay indexed to T96 in the manifest (form A).
- **Spec:** §12.1 (:4067); §3.4.2 (:943); U2 §5 (U2:372–467): the invocation with `--wait-ms` (:381), the `approval` kind (:417), the exit table (:431–443), the signals, drain and broken pipe (:445), the unattended authority and long waits (:447), the state machine (:449–464); INJ-10i (`leg-amendments-r1.csv` line 92).
- **Amends:** ADR-375 decision 2 (the command line gains `--wait-ms`); ADR-376 decision 1 (the observation's abort), decision 4 (the `approval` kind widened) and decision 6 with its consequence that a suspended head exits 7 while an approval waits (the observation reads on past an answered approval's wait).
- **Consumers:**
  - T96c (row 97c): its gate exports before the dispatcher's drain, and its byte scan runs a signalled and a broken-pipe run through this dispatcher;
  - T100, T101 and T105: the leg harness and the LV-01 and LV-10 runs drive the dispatcher and the deny, and INJ-10i's seam is the trigger source and the pipes (decision 1; D-T96b-3 records what T100's process entry needs);
  - T110: the plain renderer runs the same `approvalViewSuite` (decision 6);
  - T115: INJ-04g's answers through the headless records, D-T62-2 and D-T74-2;
  - T121: D-T96b-1's GATE-LIVE-1 cases;
  - REC.2: the readings under "Consequences", held in D-T96b-4.
- **Evidence:** `packages/reference-agent/test/headless-dispatch.test.ts` (7 cases, over T95a.1's composed world), `test/headless-child.test.ts` (3 cases, each a child process running the built entry) and `test/headless-approvals.test.ts` (12 cases, over testkit's suite, the composed world and a fixture run), with the mutants M1 to M11 of `docs/build/runs/T96b.md`, each run against its named cases and never committed.

## Context

T96a (ADR-376) landed the run path with no live control: nothing told a signal, a broken pipe and an expired wait apart, drained the engine within a bound on a stop, or resumed a run through the CLI (REQ-DX-320), and an approval of a headless run waited on the engine's own route until its deadline, since the channel is the engine's hold (REQ-DX-321). The coordinator's ruling 3 for T96 and ruling 5 for the T96 split gave T96b the dispatcher, the unattended deny and the long-wait check, and moved the `presentation@1` gate and the byte scan to T96c.

The landed surfaces shape the design:
- The entry touches no `process` member, and T96a's source pin holds it there, so the process binding must come in through `HeadlessIO`.
- T96a's observation waits in two places: on the frames (`woken`) and on the writer's room (`enqueue`).
- The composed engine's `close(deadline)` stops each driven run with `host_shutdown`, which leaves a resumable suspension, and a later engine's start-up sweep resumes it.
- The kernel's ask commits `ledger.run.suspended` with the approval's wait and no `driverStop`; the answer wakes the run in process, in a turn it opens (`ledger.turn.opened`), with no `ledger.run.resumed`.
- At C0 no clock, budget or scheduling authority serves a wait of hours or days (U2:447).

## Decision

1. **The trigger source (`src/headless-dispatch.ts`).** `HeadlessIO` gains an optional `triggers: HeadlessTriggers`: `bind(fire)`, which reports each of the process's SIGINT and SIGTERM and its stdout's broken pipe as `"SIGINT"`, `"SIGTERM"` or `"pipe"` until the returned function is called, and `timer`, a `kernel.Timer`. The embedder binds them; the client installs no handler and still names no `process` member. With no source bound, nothing fires and the alarm uses `kernel.hostTimer`. The test fixture `test/fixtures/headless-child.mjs` is the one process binding (decision 9).
2. **One dispatcher per invocation.** The first trigger, or the expired `--wait-ms`, is the invocation's stop. A signal after it exits at once; any other later trigger is ignored. Each alarm sleeps on the source's timer and settles only once `io.clock` reads its deadline, so a timer that settles early is re-armed and every bound is read on the composition's clock.
3. **The observation's abort (amends ADR-376 decision 1).** The stop ends T96a's observation wherever it waits. `woken` races the frames with the stop, and `CliOutput` gains `interrupt()`, which ends a wait for the queue's room: the record waiting is not written, and the output is incomplete. The stop's facts go into the `ExitFacts` that `resultOf` gathers, `signal` and `detached` beside `operation`, `observed`, `terminal` and `outputComplete`, and T96's `exitCodeOf` decides the code. No exit row is added.
4. **The outcomes.**
   - **SIGINT and SIGTERM.** A run with no terminal record is cancelled once, `runs/cancel` with the reason `the headless client caught SIGINT` (or `SIGTERM`) under a fresh operation id. The client then reads on until the run's terminal record, the drain bound or a second signal. The bound is `DRAIN_BUDGET_MS`, T96a's 10,000 ms (U2:445), on `io.clock`. Past it, a run the records still show running is `unknown`; `suspended` and `cancelled` are only what the records show. The result is written with the signal, and the exit is 130 or 143. The engine is then drained through `close(deadline)` at the entry's end, as T96a built it.
   - **A second signal** answers at once: a result never written (`outputSeq` 0), operation `unknown`, its own signal's code, `outputComplete: false`. The entry does not wait for the output or the drain, which go on in the background.
   - **A broken pipe** the embedder reports never cancels. Stderr says `heniochos-cli: stdout/detached`, no result is written, and the result returned says `detached` and exits 141. The drain leaves the run at a resumable suspension (`driverStop: host_shutdown`). A stdout write that fails with no such report stays as T96a built it: the output is cut, and it exits 8 (ADR-376 decision 5).
   - **An expired `--wait-ms`** never cancels. It writes a result whose run is nonterminal and exits 7, and the drain leaves the run at a resumable suspension.
   - **No invented settlement.** The client appends no record, writes `cancelled` or another terminal outcome only from the run's own record, and settles no effect: one in flight is left as the drain leaves it.
5. **`--wait-ms` (amends ADR-375 decision 2).** The switch bounds observation, never execution. It is accepted for `run` and `run wait` only, as a positive safe integer of milliseconds, and refused `engine/invalid_params` at `["--wait-ms"]` otherwise, or on `run inspect`. It is never a request member, so `cli-request@1` is unchanged. Its alarm is armed once the engine is open, before the start or the wait's `runs/get`.
6. **The renderer (`src/headless-approvals.ts`) and the widened kind (amends ADR-376 decision 4).**
   - **The record.** `approvalRecord(view)` writes an `ApprovalView` as the `approval` record: `approval`, `class`, `deadline` and `state`, and five optional members: `scope` (every line verbatim, exclusions included), `preview` (the reference only, never the text) with `complete`, `controls` (with the typed reason of one that is off), `history` (item by item) and `earliest` (decision 8), a closed `{ clock, ms }`. The kind stays closed by `CLI_OUTPUT_RECORD`'s `additionalProperties: false`.
   - **The adapter.** `headlessApprovalSurface()` keeps T62's intent state machine: one JSON object per approval, deny as one action on the binding shown, an approval only as an offered scope and a separate confirmation on the same binding, every control off after an auth change until a newer generation's views. It passes every check of testkit's `approvalViewSuite`, and the suite's mutants fail it.
7. **The unattended deny.** Under `approvals: "deny"`, each approval of the client's own run that it reads requested (`authority.approval.requested`) is answered at once.
   - **The answer.** The client lists `approvals/list` for its run, and for each pending view of that run that it saw requested, shows it in a fresh adapter, writes its `approval` record, feeds one `deny`, and sends the intent as `approvals/answer` with the view's binding and `answer: "deny"` under a fresh operation id.
   - **The output.** The answer's `receipt` follows the record, and an accepted answer writes `heniochos-cli: approval/no-eligible-mediator` on stderr (`NO_ELIGIBLE_MEDIATOR`).
   - **What it never does.** It never feeds or sends `approve`, never answers another run's approval, reads no stdin past its one input, and waits for no deadline. An approval read resolved otherwise is dropped.
   - **Reading on (amends ADR-376 decision 6 and its consequence).** The observation reads on past a suspended head whose every wait is an approval of the client's run that it answered, and no `driverStop`. `ledger.turn.opened` reads as running, since the answered run goes on in a turn it opens. Any other suspension, a driver stop's included, or a park still ends the observation with 7.
   - **The engine accepted the deny** for the client's principal over the composed world, so no stop was needed.
8. **The long wait at C0.** Every long wait is refused. T96's request has no member that declares a wait, an envelope override or a profile, and each is refused by its unknown-field rule before admission, with no engine call (exit 2). The `approval` record's `earliest` is `ledger.longHitl(envelope, {})`'s earliest bound over the run's definition's resolved envelope, `CompiledPlan.plan.bindings.envelope`, which `DefinitionEntry` now carries as `envelope`. For `coding` that is `noProgressMs` at 600,000 ms, under its 900,000 ms approval deadline.
9. **The resume through the CLI, and the cases' paths.**
   - **The sweep path at the base.** A run that a broken pipe, an expired wait or a signal's bound left suspended is resumed by `run wait <run>` on a new engine over the same store, whose start-up sweep resumes it. Each case holds the next engine's model request and starts the wait only once the resumed run has reached it, and the wait writes the run's `ledger.run.resumed` and its terminal record and exits 0. The explicit path is not taken.
   - **The cases run the verified coding definition,** as T96a's swept case does. In the composed world, whose `run` binding gives every launch the coding verification (`test/composed-world.ts:406`), a drained `conversation` run was not resumed by the next engine's sweep within the case.
   - **The child process.** `test/fixtures/headless-child.mjs` binds SIGINT, SIGTERM and stdout's EPIPE to the trigger source and exits with the result's code. Each child loads `test/fixtures/headless-denial.mjs` by `--import`, in T95c's form. Its model transport holds every request until aborted. The pipe case closes the child's stdout reader before the first record, since a broken pipe shows only on a write.
10. **The declarations.** `HEADLESS_FLOWS`' `headless` entry gains `runs/cancel` (keyed by `operationId`, no head precondition, an engine-life receipt, authority `run.control`), `runs/resume` (T95a's `resumeOf`), `approvals/list` (a read) and `approvals/answer` (keyed, authority `approval.answer`). `FLOWS` is unchanged.
11. **Versions.** `reference-agent` moves from 0.6.0 to 0.7.0, as `pnpm semver` sized it (recorded major, required major in 0.x). `TARGET_DECLARATION`'s version and `TARGET_DECLARATION_DIGEST` (`sha256:00d54a719856c96612ce045586c825838489f386b4f9f7d1c956ebd7b765d115`) are recomputed with `contracts.digest`, after the method reproduced 0.6.0's `sha256:48249429…`.
12. **The split's accounting.** T96 closed at the request and the exit table (1,046 lines, ADR-375); T96a built the run path (1,756 lines, ADR-376); T96b the live controls (its measured size is in its run ledger and PR body). T96c holds the `presentation@1` gate with its destination's join, the byte scan with captured content's encryption, AC5's gate clause, AC6 and AC7's rows for REQ-DX-315 and -316 (ADR-378), and its close flips D-T96-1.

## Errata to ADR-376

1. Its consumer line for T110 cites "decision 5" for the cursor rules. They are decision 6.
2. Decision 6 says the subscription is opened from the cursor "before each read". The loop opens it before its first read, and again from the cursor of that moment after each eviction or end, and keeps it open between reads. `src/headless.ts`' module comment now says so.
3. Decision 6's "or from a waited run's" means the waited run's cursor 0: `run wait` replays the run's committed events from the start.

## Consequences

- AC1 to AC7 are fixture-verified. The LV-10 leg of REQ-DX-320 (INJ-10i) and the LV-04 leg of REQ-DX-321 are owed (D-T96b-1, D-T96b-2).
- **Every exit goes through ADR-375's table.** A signal's 130 or 143, a broken pipe's 141 and an expired wait's 7 come from the facts the dispatcher adds, and no row is added.
- **A suspended head no longer exits 7 while an approval of the client's run waits:** the client denies it and reads on. A driver stop's suspension and a park still exit 7.
- **The output after a stop.** After a stop, a stalled consumer still holds `end`, which waits for stdout as T96a built it. A second signal is the way out.
- **No process entry ships** (no `bin`). The child cases run a test fixture, and D-T96b-3 records what T100's entry needs: the trigger source's binding, stdin and the writers, the exit by the result's code, and a denial in the child's own form for INJ-10i.
- **REC.2's readings (D-T96b-4):**
  - The deny is the client principal's own answer, through the engine's mediator, so the "no eligible mediator" reason is in the client's `approval` record and stderr code, not in the record.
  - The earliest bound shown is `longHitl`'s over the resolved envelope, where U2:447 names the earliest remaining one.
  - The observation reads on past the suspension of an approval the client answered, where U2's state diagram stops an observation at a suspension.

## Alternatives considered

- **A process binding inside the client:** rejected. T96a's pin keeps every `process` member out of the headless modules, and the triggers come from the embedder, so the cases drive each trigger with no real signal to the test's own process.
- **Cancelling on a broken pipe or an expired wait:** rejected. Only a signal cancels; the owner drains, and the next invocation resumes the run (design point 2).
- **Draining before the result at the bound, to report `suspended`:** rejected. The result says what the records show at the bound, and the drain stays at the entry's end as T96a built it. `unknown` is typed and never claims a settlement.
- **The explicit resume path:** not taken, since the sweep takes the run at the base. It would need a CLI form T96's grammar lacks.
- **A request member that declares a wait, refused `long_hitl_unsupported`:** rejected (ruling 1 for the T96 split, point 3). It would change `cli-request@1`.
- **A literal earliest bound, or the approval deadline:** rejected. The bound is read with `longHitl` over the resolved envelope.

## Revisit trigger

A shipped process entry (T100) binds the triggers. A C1 deadline waker or C2 scheduling serves long waits. `--approvals external` gains an eligible mediator. The kernel's ask suspends with a `driverStop`, or its answer resumes through `ledger.run.resumed`. The engine's drain leaves a run in a state the sweep does not resume. Or the composed world's `run` binding resumes an unverified definition's run.
