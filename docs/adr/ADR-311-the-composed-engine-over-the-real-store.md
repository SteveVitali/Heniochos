# ADR-311: The composed engine over the real store

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94h
- **Requirement ids:** REQ-DX-110, as a part: the composed engine's seams over the real store, its run control's input port, its approval and content bindings, its listing and streams, and its resume handlers with the start-up sweep, as `sdk` assembly code adding no mechanism. Bound here but not stamped (each landed at its owner): REQ-DX-202, REQ-DX-203, REQ-DX-208, REQ-DX-210, REQ-DX-213 and REQ-POS-215 (T79); REQ-POS-405 (T78); REQ-KRN-121 (T65); REQ-PLAT-315 (T42); REQ-PLAT-310 (T85). REQ-DX-204 and REQ-POS-306 (T77) are ADR-312's.
- **Spec:** §9.6 (the C0 methods, REQ-DX-202), §12.6 (REQ-DX-110), L5 §5 (the local deployment), R4 §3.3 (the crash-loop guard). Amends ADR-299 decisions 1, 5, 12 and 14, ADR-301 decision 12 (the engine's seams), and ADR-307 decision 6 (`runApprovals`' identity). Builds on ADR-256, ADR-260, ADR-261, ADR-262, ADR-279, ADR-297, ADR-301, ADR-305 and ADR-307 to ADR-310.

## Context

T94h is the eighth of T94's run-time inserts. Its items came by the coordinator's ruling 1 for T94 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), its ruling 0 for T94c (`40fb80c1…63f8`), its rulings 0 and 1 for T94f (`7828c0a7…39e5`, `c884ed05…02b1`), and its rulings 0 to 2 for T94h (`2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`; `2026-11-30-T94h-ruling-1.txt`, SHA256 `27f569b96768d55418e919d5c1f83b307494ce0c061a597fe939744a08356835`; `2026-12-01-T94h-ruling-2.txt`, SHA256 `c7704007a579cb7c22b4fa6bb8ea1049c442fad689c391e19146d45e74f2b03d`). The worker's rulings set its final scope: worker ruling 1 for T94h (`2026-12-01-T94h-worker-ruling-1.txt`, SHA256 `c0ea56c726b054df919323f0dad5caa1d8ccd6e74b9692c662ab3441f853bf37`) took cut 1 (the durable receipt, ADR-312) and cut 2 (the recovery operations behind `runs/cancel`) to T94n; worker ruling 2 for T94h (`2026-12-01-T94h-worker-ruling-2.txt`, SHA256 `bbb2251a3c93167bd353cfdf7e87fc4815e105cdeb4e3459135e702c7683d157`) moved the crash-loop case's fence-record clause to T94n and the in-flight stop (decision 14) to T94m. All rulings are under `docs/planning/work/_coordinator/`.

At e134308 the in-process engine took its four seams as an input (`LiveCoreDeps.engine`, ADR-299 decisions 1 and 12), and the tests bound stand-ins. No composed run could be started, steered, listed, read or resumed through the engine.

## Decision

1. **The seams are bound at the engine role's start.** The engine port (`roles.ts`) calls `startEnginePlane` (`sdk/src/defaults/composed-engine.ts`) when the supervisor starts the engine role, with T85's `EngineStart` (the admitted limits and the gate), the started store and the custody start. A refusal there starts no engine.
   - `authority` is `credentialed` over the host's `LocalIdentity` behind the closed-session check (decision 8).
   - `commit` is budget's `requestCommitter` over the store-scoped request key (decision 2).
   - `receipts` is an in-memory journal, T94n's seam (ADR-312).
   - `methods` is `c0Methods` over the run methods, the approval methods, the content methods, the streams and T78a's handlers, so every C0 method is served once.
   - **`LiveCoreDeps.engine` is removed.** Its place is `LiveCoreDeps.runs: LiveRuns`, which holds none of the four seams: the host's `identity`, its `authority` configuration (ADR-301 decision 5), the shipped `definitions` by tag, and `run(launch)`, one run's inputs (`LiveRunInputs`: the request's `limits`, `placement`, `admission`, and optionally `overlay`, `workspace`, `mode` and `verification`; the run's `seams`; and an optional `sandbox` field in place of the composition's, which tests use for the fixture backend). A missing member is refused `seam_missing` at `["deps", "runs", <member>]`; T94b's `["deps", "engine", <seam>]` cases moved with it.
   - **The exports** `LiveClient`, `LiveRunInputs`, `LiveRunLaunch` and `LiveRuns` join ADR-296 decision 3's `ASSEMBLY` set. None returns a promise.
2. **The store-scoped request key.** Keystore's `scopeKeys` releases the MAC key of the engine's own erasure scope, `heniochos.engine.requests`, at epoch 0. Custody creates that scope's keys on their first release (`create: true`, `keystore/src/keystore.ts:313`, `:655`) and keeps them under its KEK, so the key is the same across engine and custody restarts and is not a constant. No run captures into that scope, so no run's erasure reaches it.
   - It is released once at the role's start: the copy is held in the orchestrator's memory, the lease is returned at once, and the key is never recorded. `deps.commit` never reaches custody per call.
   - The run's input port commits under the same committer (decision 9). A test holds the commitment equal across a restart, and different under another installation's custody.
3. **The host and the drain.** The composition's run host lists its handles, which `runHost()` cannot. Every run that `launch`, a handler or the sweep drives is held by it.
   - **One live run:** at most the lesser of `limits.activeRuns` and 1 (the sidecar's one broker, ADR-297 decision 3; ADR-305 decision 13). A start, resume or unpark past it is refused `run_limit_reached` before any record. A held run whose terminal is committed is only closing its broker, so its exit is awaited and the claim taken then.
   - **The drain** (`EngineConnection.drain`) gives each held run the host-shutdown driver stop (ADR-260) and awaits the exits until the deadline. It reports `completed` only when every run exited, and the count that exited `suspended`. A run still driven at the deadline is reported, never hidden. The supervisor then stops the store and custody last.
4. **One content port per erasure scope.** Custody lets a content writer hold one current scope's keys (`keystore/src/custody.ts:663–672`, `scope_not_current`). T94b's store port sealed every scope through the one keystore port, so a second run in another conversation was refused after its header, suspending it. Every earlier composed test passed because each shared one conversation.
   - The ledger's `KeystoreProvider` takes a per-scope function (`ledger/src/content.ts:66`). So the custody start opens one port per erasure scope over the same channel (`CustodyStart.scoped`), and closes it (`retire`) when the scope's run exits, and after a content read whose scope no driven run holds.
   - **Governance must destroy through the same provider** (`GovernanceDeps.keystore`, `ledger/src/governance.ts:177–178`). An erase through the main port is blocked `scope_in_use` while a scope's port holds its lease. That binding is T94l's, and the coordinator carries it there (worker ruling 2, point 2).
5. **`launch`.**
   - **The gate first** (D-T85-3's `admit` clause): a refusal starts nothing, and is answered refused before mutation with the gate's code.
   - The one-live-run claim (decision 3), and the sweep's hold (decision 13).
   - The run's id and its conversation's are UUIDv7s from `ledger`'s source on the composition's clock: each run its own conversation, so its own erasure scope. The principal is `LaunchRequest.principal`'s, the task `LaunchRequest.task`. The stored document is the published definition.
   - The run's other inputs come from `LiveRuns.run`. The deps are the composition's own fields and host port, `LiveRuns.authority`, and the guarded identity.
   - **The start** is the unexported `startRun`, `startComposedRun`'s body, which keeps the run's approvals for decision 10. `BuildOptions` (unexported) carries the definition's digest and the engine's committer into `buildRun`, so `startComposedRun`'s and `resumeComposedRun`'s printed types are unchanged (REQ-POS-221).
   - **A refusal after the header** suspends the run (ADR-305 decision 10): `runs/start` answers with the header's end record, and the exit frees the slot.
6. **The definition digest is bound as data.** compose writes `definitionDigest: "sdk-built"` after `planDigest(plan)` is taken (`compose/src/resolve.ts:466–470`), so `buildRun` sets the binding's `definitionDigest` on the resolution before the plan binder. No plan digest moves; a case holds the run's bound plan digest equal to `compileDefinition`'s.
7. **The definitions store at C0** (ruling 0 for T94h, point 5). Each engine start stores `LiveRuns.definitions` in a memory store under each document's canonical digest, and tags each by its key. So a tag resolves to the same digest after a restart, and an inline definition lives for the engine's life.
   - A resumed run's definition is read by the digest its `compose.plan.bound` records. One not stored here, such as an earlier engine's inline definition, is refused `definition_unavailable` through the handle's exit, appending nothing. For REC.2.
8. **The credential and the close.** `credentialed` holds each authorized session's credential in memory. `LiveEngine.connect(credential?)` binds a credential, or the owner's new auth session, as one in-process `LiveClient` with `call` and `close`.
   - `close` names the session closed, calls `drop`, and closes the client's subscriptions. `LocalIdentity` closes no session at C0, so "when an auth session closes or is evicted" reads as the host's client closing (for REC.2).
   - The closed-session check refuses a closed session's credential `not_authenticated` before the identity is asked.
   - **D-T85-3's `verify` clause** is routed to round 2 by D-T94h-2 (ruling 0 for T94h, point 6; ruling 1, point 3). No C0 engine call presents a token: the engine's credential is the in-process session object, and the gate's `verify` is called only inside `deployment` (REQ-DX-241 and REQ-SEC-436 are `deferred(round-2)`). REQ-PLAT-310 holds on the engine's custody paths: `admit` refuses on custody's loss, and sealed reads go through custody, which refuses `custody_unavailable`.
9. **Run control.** `buildRun` binds `KernelDeps.inputs` when `BuildOptions.commit` is given, which the engine always gives on a start and a resume. `capture` captures into the run's erasure scope through its content writer, and `commit` is the engine's committer. A composed run is steerable and cancellable through the engine.
   - **Cut 2:** the recovery operations behind `runs/cancel` are T94n's, so a parked or suspended run's `runs/cancel` keeps the kernel's `run_not_driven`, and a case shows it.
   - **The cut's design point:** a parked run has no writer before its takeover. `Resumer.cancel` takes prebuilt terminal drafts and closes through the composer's `gateOf` (`effects/src/resume.ts:917–949`), so capturing the reason into the run's erasure scope first needs a form T94n's drafter rules.
10. **Approvals and the content read.**
    - **Approvals:** `approvalMethods` over the listing, each run's mediator from `runApprovals` (kept by `startRun` and `resumeRun`), and the credential. `eligible` is T57's `eligibleAnswer` over the run's approval route, which `RunApprovals.route` now gives.
    - **`runApprovals`' identity** is the deps' `LocalIdentity` (the guarded one under the engine), in place of the stand-in that authenticated nobody (amends ADR-307 decision 6). With no identity given, nobody authenticates. With no approval waits bound, nothing is pending until T94j, so the listing is empty after the mediator is asked with the principal's own credential.
    - **The content read** is the ledger's controlled read. `owner` is an index from erasure scope to the principal of the run's `ledger.run.created`, filled at the start and on each commit, since a `ContentRef` carries only its scope.
    - No `exports` is configured, so every `content/export` is refused `export_unconfigured` before any release call. `release` and `provenance` are listed stand-ins naming T94l, each a `contracts` type, and no `sdk` export is one.
11. **The listing, the wake-up and the frames.**
    - **The listing:** `runs(principal)` is the store's run streams in the reader's stream order, those whose `ledger.run.created` names the principal.
    - **The wake-up** resolves when the run's committed head passes `after` (`onCommit`), when the held run's handle exits, or on abort. It is a hint, never an answer, so a subscription still ends at the run's exit if no commit wakes it.
    - **The frames:** `LiveEngine.frames(subscription)` delivers each subscription's frames to its in-process client, and `LiveEngine.heartbeat()` is the host's beat.
12. **The resume handlers.** `resumeHandlers` is bound with the store's reader, the host's `hold`, the wake-up, and a `kernel` adapter.
    - **The adapter** returns a handle at once over `resumeRun`, `resumeComposedRun`'s body: the one-live-run claim, the header's principal and conversation, the stored definition by its digest, then the gate, the reopen and `buildRun`.
    - **A refusal by the gate, the reopen, the definition read or the claim** becomes the handle's exit, `resume_refused` with the typed refusal, appending nothing. The handler answers it before any takeover (`runs.ts:148–153`), with no `kernel` change.
    - `runEnv` gives an empty env, since `buildRun` builds the run's seams.
    - **D-T77-4's re-confirmations:** an engine-bound run is resumed only through these handlers and the sweep. ADR-261 decision 4's class mapping holds over the real resumer and gate: a takeover answers `success` naming it, and a crash-loop park answers `success` at the parked position after the last takeover.
    - **The fence-record clause moved to T94n** (worker ruling 2, point 1). Only the macOS backend's fence recorder writes `sandbox.fence.applied`, and re-attaching a recorded placement on a resume is refused `not_admitted` on the fixture (D-T94f-2).
    - **The resume cases use T94f's form:** a run evicted before any placement (worker ruling 2, point 4). The resume and park cases run within one engine's life, after its sweep, and the retention case after a restart.
13. **The start-up sweep** is T94f's `composedSweeper` over the store, at the engine role's start, its runs held by this host. The sweep's resume is the handlers' adapter.
    - **Its `bound` answers no run** at C0, because C0 records no engine binding (REQ-RUN-612 is C2) and a run this engine drives holds a live lease. For REC.2.
    - **Its `limit`** is the profile's `gcBatch`.
    - **The role's start does not await the sweep,** since the sweep awaits each resumed run's exit. Until the sweep ends, `launch` refuses `sweep_pending`, appending nothing. A handler's resume meets the one-live-run rule like any other.
14. **A stop during an in-flight model call ends the run `failed/budget_unpriced`** (worker ruling 2, point 3).
    - Budget's guard prices the aborted call unpriced (`budget/src/guard.ts:1101–1104`), so a host-shutdown stop or a cancel that lands during a model call does not end as its kind says.
    - A case pins today's outcome (`engine-access.test.ts`, "pins today's outcome…"), with no `kernel` or `budget` change.
    - T94m, which prices an aborted call with the client's `interrupt` and `estimate`, makes it end as the stop's kind says, or rules otherwise. That case turns red first then.
    - The drain and cancel cases stop a run during a hung shell call (T94d's form).
15. **Versions.** `sdk` 0.7.0, a pre-1.0 major for two `signature-changed` (`LiveCoreDeps`, `LiveEngine`) and four `export-added`, approved by START and worker ruling 2. Nothing else moves, and the lockfile is unchanged.

## Consequences

- From T94h, a composed run is started, steered, cancelled, listed, read, subscribed and resumed through the engine field, over the real SQLite store and custody, with no stand-in seam but the receipt journal.
- T94j answers pending approvals over decision 10's methods. T94k's producers ride `buildRun` and so reach `launch` and the handlers. T94l binds release and governance over the engine's identity, host and content ports, destroying through decision 4's per-scope provider. T94m owns decision 14. T94n takes the durable receipt, the recovery operations and the fence-record clause (D-T94h-1). T95's reference engine supplies `LiveRuns`.
- **For REC.2** (D-T94h-3): the definitions store at C0 (decision 7); "closes or is evicted" (decision 8); the one live run (decision 3); the absent attest, compensation and undo methods (cut 2); and the sweep's `bound` (decision 13).

## Alternatives considered

- **Keeping the seams as an input** (ADR-299 decision 1) leaves the composition unable to bind them over its own store and gate.
- **compose takes the definition's digest as an input** (deliverable 2's first form): a `compose` change and version for a value `sdk` can bind as data. Not taken.
- **One conversation for every engine run**, which avoids decision 4's ports, would put every run's content in one erasure scope, so erasing one run erases all. Not taken.
- **Awaiting the sweep in the role's start** would block the start until every swept run exits. Not taken.

## Revisit trigger

Reopen when:
- T94m prices an aborted model call (decision 14);
- T94n binds the durable receipt, the recovery operations or the fence case;
- a C1 server session token reaches the engine (D-T94h-2);
- an engine binding is recorded (REQ-RUN-612);
- custody admits more than one scope per writer.
