# ADR-256: The engine registry, router and receipts

- **Status:** Accepted
- **Date:** 2026-11-21
- **Ticket:** T77
- **Requirement ids:** REQ-ARCH-221, REQ-ARCH-230, REQ-DX-200, REQ-DX-204, REQ-DX-220, REQ-DX-244, REQ-DX-250, REQ-DX-251, REQ-DX-253, REQ-POS-306, REQ-POS-316, REQ-SCOPE-110, REQ-SCOPE-313. Records SD-141.
- **Spec:** §9.6 (its engine method inventory and part table), §13.7, Appendix D.2 (`engine.rpc-error@1`, `principal-action@X1`, the approval feature); U4 §3.4–§3.7 (the registry sketch, the error table, the state transitions), U4:979–1031, X1:895, :904, P3:1012, :1022, A1:694, A4:580. Coordinator ruling 1 for T77 (2026-11-20).

## Context

The spec asks for one engine protocol, `heniochos/engine@1`, declared once in `contracts/engine`, with six artifacts derived from it. Every surface is to be a client of one `Engine` interface, and the router is to ask `authority` before every method. Every mutating method takes a client-chosen `operationId` that answers a retry. Each mutation returns exactly one of four result classes. No `contracts/engine` subpath existed before T77. T31 had landed the principal boundary (`LocalIdentity.authorize`, the closed `PRINCIPAL_METHODS`), and T65 had landed principal input that replays by operation id over `ledger.input.received`. T79 owns the C0 methods' behaviour, and T78 owns resume and unpark.

## Decision

1. **One source.** `contracts/src/sources/engine.ts` holds the TypeBox schemas: each C0 method's params and result, and the request, response, frame and result-class records. The last four are registered sources: `heniochos/engine/request@1`, `/response@1`, `/frame@1` and `/mutation-result@1`. `contracts/src/engine/registry.ts` declares each method once with `defineMethod`, in U4 §3.4's `MethodSpec` shape. The shape carries the name, client name, summary, action, mutating, stream, params, result, presented, presentation, errors, HTTP route, since, stability and tier. There is no `feature` member at C0. `contracts/src/engine/vocabulary.ts` holds the protocol id, the `engine.rpc-error@1` table with U4's JSON-RPC codes, the feature tag `approvals/continuation@4`, the eight frame types, the resync reasons, the four result classes and the two exempt methods. `methodSpec` admits an exact wire name only.
2. **The action guard.** `defineMethod`'s type makes a method other than `session/hello` and `server/discover` that declares no action a compile error: the build fails. The generated-artifact check refuses one too (`engine-method-actionless`).
3. **The finite set.** `ENGINE_METHODS` holds the 19 C0 methods in process. These are §9.6's C0 rows, `session/hello`, `server/discover`, and `runs/receipts`.
   - `runs/receipts` is a new method name, with action `run.observe`. §9.6's inventory has no receipt-listing method, and REQ-ARCH-221 asks for receipt listing within its horizon (ruling 1, point 3). **For REC.2.**
   - `approvals/list` and `approvals/watch` declare `approval.answer`, following §9.6's row and T31's landed `PRINCIPAL_METHODS`, whose `approvals` namespace registers only that action. U4's method table reads `run.observe` for both. **For REC.2** (ruling 1, point 4).
4. **The router.** `createEngine` (kernel) asks the injected `EngineAuthority` for the principal subject of a method's action before the method runs. That authority is T31's `LocalIdentity.authorize`, whose type fits it. A refusal is the JSON-RPC error `engine/<code>` (`engine/forbidden` when the engine table lacks the code), and the method never runs. The auth session's ceiling, which T31 checks, only caps what a session may ask.
5. **Receipts and replay.** A mutating method's params carry `operationId`. The engine scopes it into an `OperationRef` (the store, the principal and the id) and commits the request through the injected `RequestCommitter`. The handler receives both and records the id on the event its operation produces. The engine records the `OperationReceipt` (`accepted` names that record) in the injected `ReceiptJournal`, and rebuilds its index from `load` at start, so a retry after a restart is answered from the journal.
   - An identical retry gets the original receipt with `replayed: true`.
   - The same id with another request is refused before mutation: `operation_conflict`.
   - One operation runs at a time per id, so a resubmission while the first is live admits nothing twice.
   - The horizon is a count, `RECEIPT_HORIZON` (1,024). `runs/receipts` lists the principal's receipts within it, and a retry past it answers `outcome-unknown` with `receipt_expired`.
6. **Why the header field and a store-wide index are not added here** (ruling 1, point 2). A run submission found again after a restart on the real store needs two things. The first is the operation on the run's header: `RunSpec`, `RunHeader` and `ledger.run.created@1` would each gain an optional member, which sizes as a breaking `contracts` move, as T64's `effectiveEnvelope` did. The second is a store-wide lookup by operation, which no `contracts` seam offers: `LedgerReader` reads one run. The journal seam is the additive form. Its ledger-backed binding and the header field are the composition's, routed to T94 by D-T77-4. T79's contract names neither.
7. **The result classes.** `EngineMutationResult` is the closed union of four classes:
   - `success` with the receipt;
   - `refused-before-mutation` with `accepted: false`;
   - `unavailable` with `accepted: false`;
   - `outcome-unknown`.

   A handler that throws, a receipt the journal failed to record, and a handler answer that is no mutation outcome are each `outcome-unknown`. The engine calls a handler exactly once and never retries. Every protocol error of a mutating method carries `data.class: "refused-before-mutation"` and `accepted: false`, so each mutation response is exactly one class (REQ-POS-316's reading of U4's JSON-RPC errors). A read handler's fault, or a value its method's declared result does not admit, is `engine/overloaded`, whose retry is "yes". That is the closest code in the closed table. **For REC.2.**
8. **Presentation** (REQ-ARCH-230). A method states `metadata` or `{ explicit: <flag> }`: `present` for `content/read`, `plaintext` for `content/export`. A call is presented `content` only when the request sets the flag and the router authorized the method's action for the principal, who is the recipient. Each read value is checked against the declared result, or the `presented` schema when presented, so content outside an explicit request is never presented. The engine imports only public entry points and writes to no terminal.
9. **Binding conformance.** `replayTranscript(binding, transcript)` replays a recorded transcript and compares each response in canonical form; an empty transcript fails. The in-process transcript is `packages/kernel/test/fixtures/engine.transcript.json`, recorded once from the engine over deterministic stand-in handlers. It has one exchange per registered method, a replay and two refusals. Every later binding must answer it the same.
10. **The six artifacts** (`pnpm engine`; `tooling/engine/generate.mjs`). They are generated from the built registry and the registered sources:
    - `packages/contracts/engine/bundle.json`: JSON Schema 2020-12, each registered shape once under `$defs`;
    - `openapi.json`: OpenAPI 3.1, with `POST /v1/rpc` and U4's routes;
    - `reference.md`: methods, frames, errors, feature tags and scopes;
    - `transcript.json`: the skeleton;
    - `src/generated/engine-client.ts`: `engineClient(binding)`, typed per method, naming each registered shape after its source;
    - `src/generated/engine-routes.ts`: `ENGINE_ROUTES`.

    None cites the spec's text, lines or digest (ruling 1, point 5). The LV-11 check `dx-251.engine-artifacts` fails on a missing or drifted artifact. It also fails on a method with no action, no exchange in the recorded transcript or no reference entry, and on a frame type or error code with no reference entry. The engine artifacts are not added to REQ-PLAT-411's generated-drift list, whose real-tree test pins its generator states.
11. **HTTP routes** are informative at C0, because every wire binding is C1. Methods U4's table gives no route are `rpc-only`: `session/hello`, `runs/resume`, `runs/unpark` and `runs/receipts`. So are `runs/watch` and `approvals/watch`, which share their subscription's path and method in U4's table.
12. **Surfaces.** `dx-200.surface-clients` checks every member whose graph row is in the Surfaces layer, except the `sdk` composition. Such a member imports Heniochos packages only as `@heniochos/contracts/engine`, `@heniochos/contracts` or `@heniochos/sdk`. Any other part is `surface-reaches-part`. `@heniochos/kernel` and `@heniochos/contracts/harness` are `surface-kernel-semantics`, the static reading of "no kernel semantics". The same check fails a non-kernel API report that exports `createEngine`. No surface has landed at T77, so its surface rule covers what lands later (T94 to T96).

## Consequences

- T79 binds the C0 handlers into `createEngine`'s `methods`, and may refine the params and result schemas the registry declares here. A schema change regenerates the artifacts and re-records the transcript.
- T94 binds the real authority, the committer and a ledger-backed journal, with the header's submission record (D-T77-4).
- `contracts` 0.30.5 and `kernel` 0.4.1 are additive. No peer range moves. The validator's private alias is renamed (`CheckEngine`), because `Engine` is now a seam name homed at `./engine`.

## Alternatives considered

- **The breaking header move now** (`contracts` 0.31.0). The coordinator refused it (ruling 1). It also needs the store-wide index this ticket has no seam for.
- **A receipt kind on the system stream.** No such kind is registered (X1r1's census), and a kind is never invented.
- **Per-method params and results as registered sources.** That would add about 38 registered types, admissions and reprint risk. Instead they are nested schemas, serialised into the bundle, with the client printing their types.
- **Authority denials as `refused-before-mutation` result values.** That would contradict U4's error table (`engine/forbidden`). The error states the class instead.

## Revisit trigger

Reopen at T79 if a C0 method needs a member these schemas lack. Reopen at T94 when the ledger-backed journal binds (D-T77-4). Reopen at REC.2 for the four readings marked here. Reopen when the first wire binding (C1) replays the transcript.
