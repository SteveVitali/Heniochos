# ADR-432: LV-02's engine child, request gate, kill step and the key's path

- **Status:** Accepted
- **Date:** 2026-12-23
- **Ticket:** T103 (reduced scope; ruling 1 for T103 divides the contract, the scope is `docs/planning/reviews/2026-12-23_insert-T103-split/T103-scope.md` § 1)
- **Requirement ids:** none. The contract stamps none; LV-02's rows close at `live-executed` in T103h's paid stores, on their owning parts' stamps.
- **Spec:** no spec, schema, registry, `contracts` or package source change; no new refusal code, package export, dependency or version move. Test code of `reference-agent` only. New: `test/lv02-engine.child.ts`, `test/legs/lv02-gate.ts`, `test/legs/lv02-kill.ts`, `test/lv02-kill.test.ts`, `test/lv02-prechecks.test.ts`, `test/lv02-kill-real.test.ts`. Landed files, additive: `test/legs/lv01.ts` (`Lv01Request.verification`), `test/job-support.ts` (`census`' registered values, default index 7's).
- **Builds on:** ADR-248 (T73's crash children), ADR-307, ADR-311, ADR-345, ADR-392, ADR-396, ADR-405, ADR-409, ADR-415.
- **Consumers:** FIX.18 (P1's reading, reversed into its regression), T103a to T103h (the engine child, the gate, the kill step, the key's path, the readings routed to each), REC.2.
- **Evidence:** the run ledger `docs/build/runs/T103.md` (the pre-check readings, the real case's runs 1 and 2, the mutants M1 to M15, the deviation and the near miss); worker rulings 1 and 2 for T103.

## Context

LV-02 SIGKILLs the engine mid-run and resumes it through the Engine. In LV-01 and LV-03 the engine is the job process itself, so a SIGKILL there would take the admission, the journal and STOP-PAID's restore with it. Ruling 1 for T103 keeps in this part the pre-checks P1 to P12, an engine child the job process starts, a request gate that keeps T100c's one model request at a time across processes, a kill step that kills only what it started, the key's path (Q7), the offline mid-step and B3 kills, and one named real case, gated and unpaid. Everything is offline: T44's recorded exchanges, egress denied, fake credentials.

## Decision

1. **The engine child** (`test/lv02-engine.child.ts`) is T73's crash-child form: a fresh Node process, `--input-type=module -e <prelude>`, an IPC channel, started `detached` in its own process group, with `legs/loopback.ts` loaded first by `--import`. It builds the reference engine over the job world's HOME (`jobWorld`, its environment the child's own) in LV-01's run path at fixture (`fixtureDeps`' replay, prices and backend), and over the composition's own sandbox on the real backend (T102g's `own`). Modes: `start` (a plain coding run through `runs/start`, its aim armed), `resume` (before the run is built, its replicate mapped from the run's recorded operation, `ledger.run.created`'s `submission`, read from the store; the start-up sweep then resumes it, paced and gated as its start was), `dial` and `load`. Each aim and each end is one IPC message; the child then holds and exits when its channel closes. Its input rides argv and never holds a credential; its standard streams go to its log.
2. **The prelude and P2's form.** The plain child fails at load: the test modules call vitest's hooks at import (`test/support.ts`, `test/job-support.ts`), and vitest refuses outside its runner ("Vitest failed to find the runner"). **The form taken is the resolve hook's `vitest` stand-in** (ruling 2 for T103, point 10, its first fallback): a `data:` module exporting no-op `afterAll`, `afterEach`, `beforeAll`, `beforeEach`, beside the `.js` to `.ts` fallback Node's type stripping needs.
3. **The aims**, each a hook over LV-01's slot (`Lv01Hooks.injection`, ADR-409) with no package change: `mid` holds the slot's stream after its first event; `b3` holds a scripted `shell` call's `exec` once the command has started; `b4` holds a scripted `write`'s `writeFile` after it wrote. On the real backend `exec` settles at the command's exit, so `b3` there waits for the command's group to be recorded `started` in the world's own fence registry, read only (worker ruling 2 for T103). A plain run has no eval to give it a test command, so `Lv01Request` takes an optional `verification` (`/usr/bin/env echo` of the receipt, under the host's `/usr/bin/env` grant over `<eval root>/subjects/`).
4. **The IPC request gate** (`legs/lv02-gate.ts`). The child's slot asks the job process before each request, naming its replicate, and a refusal reaches the slot typed. The job process runs each ask through its own `Lv01Pacer`'s counted client, so the pacer opens and paces the steps and T100c's `LegRun.request` decides it, as in process. A concurrent request is refused `budget_exhausted` at `["limits","model-requests"]` and stops the job, never queued. A granted request stays open until its child says it is done or its channel closes, so a killed child's request is ended and the next child is admitted.
5. **The kill step** (`legs/lv02-kill.ts`). It spawns the child with an explicit environment, waits for the aim's message, sends SIGKILL through the child's own handle and reads the death by `signalCode`. A child that exits by itself is never read as killed. The aim's message names no process, so no reported pid can be a target. By signal 0 on the child's own group it reads that the custody sidecar has exited by itself (P3). Before the next child opens the store, the store's files are copied into the kill's own directory, T72's checker runs over the copy, and the copy is handed to an injected scan: the byte scan and T97c.1's census. A child past its bound has its own group stopped, by the handle's pid. `killJob` gives a case its job world, its fixture admission (T100e's), one pacer and gate for every child, and a `close` that closes every channel and reads every group empty.
6. **The teardown** (ADR-345). It reads every placement's fence rows under the case's own HOME and signals a group only while it is not `exited`. Where its leader is still present, the leader must be the recorded process by its start time (`sandbox`'s `fence.ts:199–208`, 2 s slack). A row it cannot so confirm is recorded, never signalled. A group whose leader has exited keeps its id while a member lives, so it is stopped too. LV-03's landed teardown keeps its form (the OPEN FINDINGS line, owner REC.2).
7. **The key's path (Q7)**, recorded as the route:
   - the job's key is taken out of the job process's `process.env` once, before the first spawn, and held in a closure;
   - each engine child gets an explicit environment of the allowlist (`PATH`, `HOME`, `TMPDIR`) and the key; macOS adds its own `__CF_USER_TEXT_ENCODING` to every process;
   - custody takes the key at the composition's first start (`takeImportedSecrets`), so the child's environment no longer holds it;
   - the key is never in argv, a log or a record, and no other child receives it: every child the step starts is listed with its role and its environment's names, and no sandboxed command's environment names it.

   The key reaches the custody sidecar alone, by T101e's route, one process further.
8. **The fixture kill's reading** (the drafter's notes P-B, agreed by ruling 2 for T103, point 13): a fixture case SIGKILLs only an engine child it started, by its own handle, over the fixture backend. Real `/usr/bin/sandbox-exec` appears only in `LV02_KILL_REAL`'s case. The kill-step cases sit outside `test/legs/` (`test/lv02-kill.test.ts`), so they compose the byte scan and the census, as T101b's `test/lv01-scan.test.ts` does.
9. **The offline kills.**
   - **Mid-step:** E1 is killed inside a replayed stream. E2's sweep resumes it (`ledger.run.resumed`, `holder_dead`), closes the cut-off call and retries, and the run ends `ledger.run.completed`.
   - **B3:** a scripted `["/usr/bin/env","sleep","60"]` killed after its `exec`. E2's resume settles the effect `unknown` (`in_doubt`, `reconstructed`): T73's `B3 X` row, surfaced, `settled_unknown`, one attempt, nothing re-dispatched. At fixture the backend re-attaches no recorded placement, so the resumed run's test command reads `executor_failed` and the run ends `failed` `verification_unavailable`. That is a typed end. On the real backend the placement is re-stored and the run completes.
10. **The pre-checks**, each read by its case (`test/lv02-prechecks.test.ts`), with their routes:
    - **P1 (gap 1, in its refused form; worker ruling 1 for T103):** an eval subject is killed in E1 (T100's in-process `killAt`) and a fresh engine E2 starts over the same world. E2's start-up sweep alone asks for the subject's inputs, before any eval runs, and gets `LiveRuns.run`'s (the eval root, not the subject's root). On them its resume is refused before mutation: `unsupported_requirement` at `["mcp","servers"]` ("a resume's placements, each MCP server's among them, compile to the egress its start bound"). Nothing is appended, and the subject stays `ledger.run.suspended`, never resumed or scored. Its header records its start's operation (`submission.operation.id`). The same eval in E2 replays each trial's start with no launch and is refused `trial_unknown` at scoring. `eval_operation_unmapped` is the code for an eval-form operation that names no case (`eval-path.ts:490–494`). No one but the sweep asks for the subject. **Route: FIX.18**, its form per rulings 2 and 3 for T103: the bound sweep's resume compiles from the case's inputs. Its AC2 case reverses this one (the resume proceeds, the trial is scored once), and with no eval bound, (d)'s `eval_operation_unmapped` answers where today's `unsupported_requirement` does.
    - **P2:** decision 2.
    - **P3:** the sidecar exits with its engine child (decision 5).
    - **P4:** read by the real case (decision 11).
    - **P5 (gap 2; route T103c, Q2's scope record and D-T103c-1):** `tools.classifyShell({argv:["ls"]})` is `observe`. Killed at B3, the run is taken over (`ledger.run.resumed`) and goes no further: no effect record and no end, its effect left in doubt. `REEXECUTED` is `["write", "edit"]`; the refusal's code (`run-takeover.ts:333`) is not recorded.
    - **P6 (route T103c):** materialise writes through `node:fs/promises` and names no `ExecHandle`. A resume with no `instruction.discovered` is refused `instruction_not_bound`.
    - **P7 (route T103b):** the composed store port opens SQLite with the ambient deps only (`roles.ts:403`), so no store fault is bound and no public composed append is refused typed. None found: a `seam-finding` scope record at T103b.
    - **P8 (route T103e, where the coordinator rules HOST-02r's form):** `createLedger({ workers: 2 })` over a store that declares no `atomicFencedAppend` is refused `fence_unavailable`. The SQLite store declares it, and the composed store port calls `createLedger({}, …)`, so no public composition input configures more than one worker.
    - **P9 (route T103c):** `effects`' `resume.ts` refuses `resume_code_mismatch` when the recorded code identity differs from the running one, before anything is appended. The public input that changes it is T103c's construction.
    - **P10 (route T103b):** `builtinRecovery` re-executes a recorded `write` or `edit` under its first marker's precondition (ADR-335), against T73's `B4 Ip` row.
    - **P11 (routes T103a, the step's spend; T103b; T103d; T103h, each job's logged spend):** after a mid-step kill, T41 closes the cut-off call `model.call.failed` with no cost record, so `spendOf` reads the step's spend unknown and the job holds. One `budget.reservation.released` comes before the retry, charged at its bound: 3,812 and 256 tokens `estimated`, USD 0.02748 at the fixture tariff's higher tier. Five such charges are 0.1374, under USD 0.30. The post-resume request body is 3,514 bytes, under 90,000.
    - **P12 (route T103e):** the sweep stands a run `parked` only after `ledger.run.parked` and `waiting` at an unanswered approval wait. With `gcBatch` 256 and two root runs, neither the order nor the bound shows anything. There is no construction here.
11. **The named real case** (`test/lv02-kill-real.test.ts`, `LV02_KILL_REAL=1`, by its `COMMAND` under `env -i`; it refuses while `ANTHROPIC_API_KEY` is set). The refusal case was run with a run-time fake (seed 106) in the child's environment only and refused at once.
    - **Run 1** (2026-12-23T12:27:55Z, 63.4 s; AC power, load 4.5, swap 6,546 of 8,192 MB) **is void** (worker ruling 2 for T103). It failed one assertion: `survived` read `[]`, not `[true]`. The cause was a defect in this ticket's child: the B3 aim awaited the inner `exec`, which on the real backend settles at the command's exit, so no group was left to outlive the kill. Everything else read as designed:
      - B4's aim was reached and killed by its handle, and the commit notifications were present;
      - B3 was killed by its handle;
      - E2's resume completed the run, with effect 1 `settled_unknown`;
      - `sandbox.fence.applied` came before the effect's settle;
      - the teardown was empty, and there was no death but the harness's own SIGKILLs, no ADR-408 line, and every group empty.
    - **Run 2** (2026-12-23T12:33:00Z to 12:33:04Z, 3.3 s; AC power, load 3.6, STOP-PAID unchanged by SHA256) **passed**, with the fix of decision 3:
      - P4's four aims were read: B3 over the composition's own sandbox and B4 the same (each reached and killed by its handle), mid-step the slot's (backend-free, AC5's), and the approval aim's commit notifications present;
      - the `sleep 60` group survived E1's kill (`[true]`);
      - E2's takeover recorded `sandbox.fence.applied` (record 37) after `ledger.run.resumed` and before the B3 effect's settle (43), and the group was gone after (`[false]`);
      - effect 1 read `settled_unknown` (T73's `B3 X`), and the run completed;
      - the teardown stopped nothing, every child's group was empty, there was no death but the harness's own SIGKILLs and the fence's stop, and no ADR-408, `intern.c` or SIGABRT line.

## Consequences

- T103a builds LV-02's run path, jobs and aims on the engine child, gate and kill step. Each eval subject's child takes its job's eval bound (FIX.18's form) at the composition's construction, which stays open to that input.
- A held step's spend (P11) is the coordinator's to rule at T103a's and T103h's inserts.
- **The deviation** (worker ruling 1 for T103, point 3): to read P1's swallowed sweep refusal once, the built `sdk/dist/defaults/composed-engine.js` was edited and then restored, SHA256-checked, never committed. The rule from here: no file under any package's `dist/` or `src/` is edited, even to probe. A probe reads through a public seam, the run's own records, or a scratch copy of the module. P1's committed case reads the refusal through the public Session.
- **Mutants M1 to M15**, each run against its named case only and killed on its own assertion, with the sources restored by SHA256:
  - AC2: the guard not loaded; the slot bypassing the gate; the second request queued; the count kept per child; a killed child's request left open;
  - AC3: an exit 0 read as killed; the snapshot's checker skipped; the kill aimed at a reported pid; the teardown skipped; the start-time check dropped;
  - AC4: the child given the job's whole environment; the key in a command's environment; the key left in the job's environment; the key in a log; the child keeping the key after custody's take.

## Alternatives considered

- **The engine in a worker thread of the job process:** a SIGKILL cannot target a thread, and the job's admission would die with it. Rejected.
- **The vitest runner in the child (P2's second fallback):** a child running vitest takes its pool and fork, so the SIGKILL of its handle would not be the engine's alone. The stand-in sufficed.
- **P1 with a SIGKILLed eval child:** an eval mode in the child is T103a's. The in-process drain leaves the same durable state for the sweep (a suspended subject), and the sweep takes the same `resumed` path.
- **The B3 aim on the exec's settle on the real backend:** run 1 showed it waits out the command, so the aim reads the fence registry's `started` row there.

## Revisit trigger

- FIX.18 lands: P1's case reverses into its regression.
- `sdk` gains a public way to read the start-up sweep's per-run answers (P1's refusal is read today through an explicit `runs/resume`).
- The fixture backend gains a `resume` (the B3 resume then completes at fixture).
- vitest's hooks stop refusing outside its runner, or the test modules stop calling them at load (P2's stand-in is no longer needed).
