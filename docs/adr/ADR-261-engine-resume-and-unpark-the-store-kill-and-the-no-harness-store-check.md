# ADR-261: The engine's resume and unpark, the store kill and the no-Harness-store check

- **Status:** Accepted
- **Date:** 2026-11-25
- **Ticket:** T78a
- **Requirement ids:** REQ-POS-405, REQ-POS-206, REQ-KRN-131 (part: resume and unpark through the engine), REQ-ARCH-101 (part: the whole-tree static check). Reads REQ-DX-204, REQ-POS-316, REQ-RUN-406. Consumes SD-045, SD-056, SD-059, SD-061, SD-073 and SD-141.
- **Spec:** §9.6 (its engine method inventory: `runs.resume`, `runs.unpark`, and the C0 resume path), §4.1 (REQ-ARCH-101), §2.1 and §9's opening (Harness parts keep no private durable state), §3.4.2 (INJ-02p, INJ-02i; leg-amendments-r1.csv lines 26 and 19); K1:1437, P2:922, P4:983, A3:747; U2:190–191 (§9.6 cites :189–190); R4:263, :357, :405, :444.

## Context

T78's contract held these items: its deliverable 5 and AC6 (`runs/resume` and `runs/unpark` through T77's router), its AC5 with deliverable 4's last clause (the SIGKILL with a commit group held open, and T24's durability re-confirmed against REQ-POS-206), AC1's clause "a graph and static check finds no Harness-plane durable store", and AC8's INJ-02p and INJ-02i branches with their AC7 legs. They land here by the coordinator's rulings 1 and 2 for T78 of 2026-11-25 (`2026-11-25-T78-ruling-1.txt`, SHA256 `2c1bf2bc32579cc5adfe164702f8fd193dc452dc0a60810b37ab435a5b208b2b`; `2026-11-25-T78-ruling-2.txt`, SHA256 `aeff0949e25d871f813088147f50b0bff1503d7eecee7e5aa4c756036f5e34d1`). T78a's ruling 1 resized the budget to 550 and accepted the answer mechanism below.

T78 exported the kernel's entry points (ADR-260 decision 2): `Kernel.resume(run, env)`, `Kernel.unpark(run, request, env)` and `Kernel.replay(run)`, each returning a handle whose `exit` settles only when the kernel stops driving the run, and the closed-run refusal `resume_refused { code: "closed", terminal }`. T77's engine (ADR-256) routes a mutation to a bound handler, holds the operation id's lock while it runs, and turns its answer into one result class: `accepted` → `success` with the receipt, `refused` → `refused-before-mutation`, `unavailable` → `unavailable`, a throw → `outcome-unknown`. The kernel cannot import `effects` or `ledger`, so T41's real resumer first meets these handlers on T94's composed run.

## Decision

1. **The export and its binding.** `resumeHandlers(deps)` (`@heniochos/kernel`, packages/kernel/src/runs.ts) returns `{ "runs/resume", "runs/unpark" }`, typed `ResumeMethods`, for `createEngine`'s `methods`. A composition spreads it beside T79's handler set: `methods: { ...t79Handlers, ...resumeHandlers(deps) }`. T94 binds `ResumeHandlerDeps`:
   - `kernel`, the kernel whose `resume` and `unpark` the handlers wrap;
   - `reader`, the run's store reader;
   - `runEnv(run)`, the run's seams;
   - `hold(handle)`, the host;
   - `wake(run, after)`.

   `runs/resume` wraps `Kernel.resume`, and `runs/unpark` wraps `Kernel.unpark` with `{ by, operation }`. Neither re-implements the resumer's procedure, its park rule or its refusal order.
2. **The router and the head check.** Each handler runs only behind T77's router, which has asked authority for `run.control` with the principal as subject; a denial runs nothing. The handler then reads the run's committed head once through `reader.head`, before it asks the kernel for anything, under the per-run queue of decision 5:
   - an empty head is refused `not_found`;
   - a head whose `kind`, `seq` and `hash` are not all equal to `expectedHead`'s is refused `conflict`;
   - a failed read of the head or the seams is `unavailable` (`ledger_unavailable`).

   These are the registry's declared codes without their `engine/` prefix, in the form T77 gives a handler's refusal. The takeover is fenced by T25's lease, not by this check: a holder that takes the run after it gets this call refused `held`. **For REC.2:** the check is read-then-act, since `LeaseRequest` carries no expected head.
3. **`by` at C0** is `{ kind: "principal", id }`, the router's subject (`EnginePrincipal.subject.principal`). The router authenticates principals only. REQ-RUN-406's operator reaches an unpark through T63's recovery operation, whose unpark body is the same `{ kind: "principal", id }` (packages/authority/src/operations.ts). So T94 puts that operation in front of this handler, authorizing through it and then calling `runs/unpark`, and there is one path. An `operator` kind needs an operator principal at the router (C1's `operations.*`). **For REC.2.**
4. **The class mapping.** Each line is marked for re-confirmation on T94's composed run (D-T77-4's note):
   - **success, with a continued run:** the receipt names the takeover's `ledger.run.resumed`;
   - **success, with a new park:** the receipt names `ledger.run.parked`, at the `parked` exit's `at`, not the takeover before it;
   - **an unpark:** the receipt names the `ledger.run.unparked` whose `operation` is the call's `operationId` and whose `by` is the principal. Once that group commits, the answer is that record, whatever follows: a continued run, a park, a later refusal or a suspension;
   - **`refused-before-mutation`,** for an exit before this call's takeover. This covers `held`, `not_parked`, `closed` and every other `RESUME_REFUSALS` value (each `ResumeRefusal` code unchanged), the first replay's refusals (`replay_diverged` unchanged), and the resumer's errors before its takeover (`chain_broken` and the like, unchanged). `run_unknown` is `not_found`, and a stale `expectedHead` is `conflict`;
   - **`unavailable`,** for `seam_missing`, and for a `suspended` exit with no takeover of this call's (`ledger_unavailable`);
   - **a refusal or a resumer error after the takeover** (`unresolved_effects`, a fold refusal, `run_unknown` on the resumed run, the resumer's `recovery_refused`): never `refused-before-mutation`. It is `success` naming the takeover;
   - **a `suspended` exit** (kernel.ts's pre-replay read, the resumer's throw, the post-takeover `crashed`): `success` naming the takeover when this call's takeover is committed, `unavailable` otherwise;
   - **a kernel `unparked { repeated: true }` exit** (the resumer's own repeat, when the engine holds no receipt for the id): `success` naming the recorded unpark at its `at`, with `result: { repeated: true }`, never `refused-before-mutation`;
   - **an `awaiting_decision` exit after the takeover:** `success` naming the takeover.

   **Every exit after the takeover other than a park is `success` naming the takeover,** because the mutation, the takeover, committed. `MUTATION_CLASSES` (contracts engine/vocabulary.ts; REQ-POS-316) has no class for "committed, then stopped". The run's events show what followed. **For REC.2.** A driven exit (`ended`, `awaiting_decision`) with no takeover of this call's cannot be told, and the handler throws, so the engine answers `outcome-unknown`.
5. **The mechanism: each class settles without waiting for the run's exit.** The handler hands the kernel's handle to `hold`, so the host holds the run. Then it re-reads the committed records after the checked head at each `wake(run, after)` hint and once the handle's `exit` settles. It answers at the first of:
   - **an unpark's own `ledger.run.unparked`,** found by its `operation`. That is exact attribution, since the operation is the call's own.
   - **a continued resume.** This call's takeover is the first `ledger.run.resumed` after the checked head, followed by a record of a kind only the kernel's own loop appends: `ledger.turn.opened`, `.turn.closed`, `.step.opened`, `.step.closed`, `ledger.input.steered`, `kernel.retry.scheduled`, `kernel.retry.abandoned` and `model.call.requested`. T41's procedure (takeover, `ledger.run.parked`, `model.call.failed`), the gate's fence and recovery (`sandbox.fence.applied`, `effects.*`) and T63's approvals (`authority.*`) never append one. The loop runs only after the resumer answers `resumed` and the kernel's post-takeover checks pass, so a loop record and a park never both follow one takeover.
   - **the exit, read with the records committed before it.** The exit is taken before the records are read, so every record the call committed is in the read. This is how a park is told from a continued run: a park comes with the exit `parked`, whose `at` is the park record's position (the writer's head after the park append, both in T41's procedure and in T78's stand-in).

   The answer is a function of committed facts and the exit, never of when the handler reads. Each fact in the contract's Notes holds:
   - T41's fence record between the takeover and the park is no loop kind, so it settles nothing. A test interposes it before the stand-in's guard.
   - A `held` refusal is a `ResumeRefusal`, which appends nothing by its type. It is classified from the exit alone, even when another holder's appends move the head, or another holder took the run over after the check.
   - `run_unknown` and a divergence before and after the takeover are told apart by whether this call's takeover is committed, not by their code. So are the three `suspended` exits.
   - The resumer's `onRefusal: "close"` path is unreachable at C0, because the kernel's `ResumeRequest` has no `onRefusal`.
   - `events(after)` reads only committed records, hence the re-read at each wake.

   **The per-run queue.** One handler set's calls on one run run one at a time, from the head check until the class is settled. So of two resumes at one expected head, the second is refused `conflict`, and no engine call's takeover is taken for another's. The resume's attribution (the first takeover after the checked head) assumes that engine-bound runs are resumed only through these handlers. T42's start-up sweep skips them (packages/ledger/src/sweep.ts: the injected `bound` check, and the `engine_bound` standing it gives). T94 binds `bound` to this engine and re-confirms the assumption on the composed run.

   **`wake(run, after)`** is a required dependency: a hint that resolves once the run's committed head may have passed `after`, never an answer (T62's wake pattern). T94 binds it to the store's commit notification. The tests' stand-in resolves at the next turn, so the handler re-reads at every point of the resume. A failed hint falls back to the exit: the class is the same, only later.

   **The limit.** A continued run's class settles at the loop's first commit. On a run resumed mid-turn, a wait before that commit delays the answer until it returns. That wait is either a composition's host seam that blocks (a `finishTurn` that waits on a turn the strategy closes), or, on a step re-entered at its first attempt, a `prepareRequest` or model stream that waits before the call's `start`. The default seams never block: `finishTurn` is `end`, and `prepareRequest` is `use`. A model stream's wait is bounded by the envelope's call deadline.
6. **Where the operation and the reason are recorded at C0.** `ledger.run.resumed@1` has no member for an operation id, and `ledger.run.unparked@1` has none for a reason.
   - A resume's `operationId` is recorded only in its `OperationReceipt` in the injected `ReceiptJournal`: scoped to the principal, bound to the keyed request commitment, and naming the takeover or the park it accepted.
   - An unpark's `operationId` is on its `ledger.run.unparked` (`operation`), where a ledger-backed journal finds it.
   - An unpark's `reason` is bound only into the request commitment (`binding.requestDigest`), so the same id with another reason is refused `operation_conflict`. Its text is not recorded at C0: the principal's text is captured content, which no body slot takes.

   No body gains a member: that would be the stop rule's case. **For REC.2 against REQ-DX-204,** and added to T94's `contracts` move (D-T77-4's note).
7. **INJ-02i's close at fixture layer (AC2).** The parked run is unparked through the engine, then continues to a progress fact and closes by the kernel's own close: the resumed loop's `ledger.run.completed`, distinct from the unpark. Neither `KernelRunHandle.cancel` nor the engine's `runs/cancel` (T79's) is used. `ResumePort` has no `cancel`.
8. **INJ-02p's fixture seam (AC3).** The leg's seam is a test-only wrapper on the store's injected SQLite dependency (SD-148). At fixture layer it is the store's existing `SqliteStoreDeps.fault` hook (ruling 1 for T78, seam item 2), so no line of `packages/ledger/src` changes.
   - `writer.child.mjs`'s `kill` mode opens a run under this host's lease and commits one group. It then arms the hook at point 1 of a three-record group, before the second record and after the first is written.
   - The hook reports with `fs.writeSync` and blocks synchronously with `Atomics.wait`, so the group's `BEGIN IMMEDIATE` transaction stays open until the parent kills the child by its own handle.
   - On the reopened store the group is absent, the chain verifies, one dead-holder takeover succeeds and a second writer is refused `held`.
   - The run's recorded settings read WAL, `FULL`, `fullfsync` on, and `durabilityOf(settings()).durableCommit` is true. That re-confirms ADR-116's "Fsync per batch" against REQ-POS-206's row (gap MAP-HAR R-POS206).
9. **The whole-tree check (AC4)** is a rule in T8's graph tooling, run by the AdoptionGraph gate. Its finding cites REQ-ARCH-101. A Harness-plane package is one whose `package-graph.csv` row has `layer` `Harness`. A durable store is any of three things:
   - **`harness-store.edge`:** an edge to a ledger store package (`LEDGER_PACKAGES`). The graph file checks it at the Harness row's line (graph.mjs). `isolation.mjs` checks a runtime manifest field or a runtime import at its location; a Harness package's test devDependency is R0's.
   - **`harness-store.sqlite`:** a runtime import of `node:sqlite` (or a bare `sqlite`), through the import graphs `isolation.mjs` already takes.
   - **`harness-store.write`:** a file-system write in runtime source, from gate.mjs's source rules over `tooling/graph/harness-store.mjs`'s syntax walk. That is a write-capable binding of `node:fs` or `node:fs/promises` (a named import of a write function, a write member of a default, namespace or `promises` binding), an `open` called with flags that may write, or a dynamic import or `require` of either module, which cannot be read statically.

   A method name alone is never a write, so `ExecHandle.writeFile` (kernel wiring.ts, tools files.ts) passes. `open` passes when its flags are absent, `r`, `rs` or `sr`, or `|`-joined `O_` constants with none of `O_WRONLY`, `O_RDWR`, `O_CREAT`, `O_TRUNC` or `O_APPEND`, as instructions' `files.ts` opens with `O_RDONLY | O_NOFOLLOW`. Read-only file access passes. The real tree is held by the AdoptionGraph real-tree case, already on ADR-214's closed list and asserting no finding, so no list entry is added. A Harness row with no workspace package is checked on the graph file only. No earlier rule's findings change: two exact-list cases that seed a Harness row on a store package gain the new finding.
10. **REQ-POS-405's parts.** The park clause is met at fixture layer by T78's AC2 (packages/kernel/test/resume.test.ts, "parks after maxResumesWithoutProgress resumes with no progress fact, never failing; only a recorded unpark moves it on"). Its engine branches are AC1 and AC2 here. The other parts are T25's, T42's, T41's and T78's landed evidence, as the PR maps them.

## Consequences

- The engine serves `runs/resume` and `runs/unpark` in process over any kernel and store reader. Every class is a test over T77's stand-ins and T78's stand-in resumer, which is the fixture layer. The real resumer, gate and store meet them on T94's composed run, and LV-02 on T103 and T121.
- T94 owes, by D-T77-4's note: the `wake` binding to the store's commit notification; `hold` to the host; T42's `bound` to this engine; the re-confirmation of the handlers-only assumption; the class mapping re-confirmed over the real resumer and gate, with `sandbox.fence.applied` between the takeover and the guard's park; and the operation and the reason in its `contracts` move.
- The kernel is 0.5.1, an additive move: three exports. `contracts`, `ledger`, the registry, the engine artifacts and the transcript do not move.

## Alternatives considered

- **Answering at the exit only.** Rejected: a continued run's exit settles only when the kernel stops driving, and the contract forbids waiting for it.
- **Answering at the first record after the takeover.** Rejected: T41's gate records `sandbox.fence.applied` there before the guard may park.
- **"The head moved, so we mutated."** Rejected: a `held` refusal comes while another holder's appends move the head.
- **A kernel-handle signal for the loop's hand-off.** Rejected: it would change a landed kernel export, which is the stop rule's case.
- **Polling the reader.** Rejected: a timer or a busy loop in product code. The injected hint keeps the read on committed facts.
- **Wrapping the run's seams to detect the loop.** Rejected: no seam is called at every hand-off.

## Revisit trigger

Reopen when any of these happens:
- T94's composed run binds the real resumer, gate, store notification and host;
- REC.2 rules on decision 2, 3, 4 or 6;
- a body revision records a resume's operation or an unpark's reason;
- a C1 operator path reaches the router;
- the kernel exposes its loop's hand-off on the handle.
