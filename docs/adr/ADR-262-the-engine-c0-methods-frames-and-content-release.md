# ADR-262: The engine's C0 methods, frames and content release

- **Status:** Accepted
- **Date:** 2026-11-25
- **Ticket:** T79
- **Requirement ids:** REQ-ARCH-809, REQ-DX-202, REQ-DX-203, REQ-DX-208, REQ-DX-210, REQ-DX-213, REQ-DX-214, REQ-DX-216, REQ-POS-215, REQ-POS-309, REQ-POS-412. Consumes SD-117, SD-119, SD-121, SD-130, SD-141 and SD-071.
- **Spec:** §9.6 (its engine method inventory and part table), §4.1, §3.4.2 (INJ-01r); U4:981–996, X2:901, P2:931, P3:1015, P4:1003. Coordinator ruling 1 for T79 (2026-11-25).

## Context

T77 declared the 19 C0 methods and built `createEngine`. Of those methods, the engine serves three itself and T78a serves two. T79 serves the other fourteen. The kernel's graph row names `contracts`, `budget`, `context` and `tools` only. So the definitions resolver (`compose`), the mediator, the content release and the identity (`authority`), and the content store and the provenance index (`ledger`) all reach the kernel as injected seams in their own shapes. Three facts shaped the design:

- `EngineCall` carries no credential, but T62's mediator and T70's release each authorize the credential again.
- T71's provenance index records only run-scoped exports.
- `content/read`'s declared result could not carry a denied read's decision.

## Decision

1. **Assembly.** `c0Methods(...groups)` merges the handler groups, T78a's `resumeHandlers` among them unchanged. It refuses a method bound twice, one the engine serves itself, and a registered method left unserved (`seam_missing`).
2. **Definitions** (REQ-DX-216). `memoryDefinitions()` stores each definition under `digest()` (`sha256` over JCS) and keeps its first stored text. A read returns a fresh deep-frozen parse. `tag(name, to, expected)` moves a name only when it points at `expected` now (`null` for a new name); a stale compare is refused `conflict`. The `definitions/*` methods are C1 (§9.6), so at C0 only `runs/start` and the embedder reach the store. The memory store is the C0 binding, and a durable one is T94's.
3. **`runs/start`** (REQ-DX-203). It resolves the definition by digest, by tag or inline (stored first), then calls the injected `launch`. That is the composition's compose resolver and kernel, which binds the digest as the plan binding's `definitionDigest`. The host holds the handle. The handler re-reads the committed record at each `wake` until the header group's last record (`ledger.run.started` or `ledger.run.refused`). It answers `success` naming that record, with `{ run, header: { run, seq }, definition }`.
   - A run whose `compose.plan.bound` records another digest is `outcome-unknown` (`definition_unrecorded`).
   - A driving exit before any header commit is `unavailable` (`ledger_unavailable`).
4. **The other run methods.**
   - `runs/send` and `runs/cancel` act on the handle the host holds (`runHost()`). A run with no live handle is refused `run_not_driven`, and an unknown run `not_found`.
   - The kernel's refusals before its commit pass through as `refused-before-mutation`.
   - `runs/cancel` answers at the run's committed terminal record. An ended run is refused `closed`.
   - `runs/get`, `runs/list` and `runs/events` read the committed record and the injected listing.
   - **`runs/close` refuses `not_keep_open`.** No C0 run is keep-open, because idle activation (`runs.start({activation: 'await_input'})`) is C1 in §9.6's inventory. The engine's refusal codes are not a closed set in `contracts` (only `engine.rpc-error@1`'s protocol codes are), so the code is snake_case and new. **For REC.2.**
5. **Frames** (REQ-DX-208, REQ-POS-309). `createStreams` opens subscriptions for `runs/subscribe`, `runs/watch` and `approvals/watch`, and the in-process host pulls each one's frames (`frames(subscription)`). `contracts`' `Engine` has no notification member, and adding one sizes as breaking, so frames stay out of `call`.
   - An `event` frame is read from the committed record only, at each commit hint. There is no volatile publication path.
   - A `delta` is the host's ephemeral metadata, tagged with the last committed cursor read.
   - `replay_complete` comes after a replay. `resync{store_changed}` is sent for a cursor past the head. `heartbeat` is sent on the host's beat (a full queue drops it). `end` follows a terminal event.
   - Each subscription holds `queue` frames (`STREAM_QUEUE` = 256). Past `slowAt` (half the queue) the client is sent `slow`. On overflow its undelivered frames are dropped, except the `slow` warning, and it is sent `evicted` with the cursor of the last event it was delivered, from which a new subscription replays the rest (INJ-01r).
   - `runs/watch` follows each visible run from its head at the time of the call. A run started later is not added. **For REC.2.**
6. **Approvals** (REQ-DX-210, REQ-POS-412). `approvalMethods` lists each run's views through its T62 mediator. It adds `eligible`, which holds when the view is pending, its approve control is on, and the injected `eligible(view, principal)` holds. T94 binds that check over T57's `eligibleAnswer` and the run's route. An answer is the v4 `AuthenticatedSubmission`, with the engine's request commitment and scope `once` by default, passed to the mediator with the principal's own credential. The engine decides nothing about it:
   - stage A checks the binding digest and eligibility, so a sandbox-widening ask is approvable only by an interactive principal, in the authority service, with the decider kind on `authority.approval.resolved`;
   - a v4 refusal's kebab-case reason becomes a snake_case refusal code (`answer-binding-mismatch` → `answer_binding_mismatch`);
   - `already-resolved` is refused `already_resolved`.

   Approvals reach an `approvals/watch` client as `delta` frames whose body is the views with `eligible`. That is a frame of the closed set, never a server-initiated request. **For REC.2:** U4's `ApprovalChange` is not one of the eight frame types.
7. **Credentials** (ruling 1, point 2). `credentialed(authority)` wraps the router's authority and keeps each authorized auth session's credential by session id in a closure. It is never recorded, logged, serialized or returned, and its own JSON is `{}`. It is dropped when the authority stops authorizing it (a closed or evicted auth session) and when `drop(session)` names it. `EngineCall` is unchanged. A test scans every frame, event body, receipt and error for a credential marker.
8. **`content/read`** (REQ-DX-213). The injected `owner(ref)` names the content's owning principal. The owner reads through the store's controlled read (`ContentResult`) with no per-read decision. Any other principal goes to the injected `decideRead` (C1's P-audit slot) before any byte; a deny answers `{ ref, state: "denied", decision }`. With no decider bound (C0's local mode), a non-owner read is refused `forbidden`. Erased, redacted, expired and missing content passes through; corrupt or unavailable content is an `engine/overloaded` fault. Bytes leave only as base64 in the explicitly presented result, and the read buffer is zero-filled. The engine now admits a presented call's value under the metadata result too (kernel `engine.ts`), so a non-available state answers a `present: true` read.
9. **`content/export`** (REQ-DX-214, REQ-ARCH-809, REQ-POS-215).
   - **Configuration.** An export goes only to an explicitly configured destination (`exports`, none by default). Otherwise it is refused `export_unconfigured` before any decision, so nothing is decided, read or delivered.
   - **Read authority.** The principal must own every selected item; a non-owner export is C1.
   - **The decision.** T70's `decide` is always called with the principal's credential, over the immutable selection, for the exact recipient (`{ id: destination, route: "content.export" }`), with finite limits and a five-minute expiry. Its record is the recorded `content.export` decision.
   - **Delivery.** It is reference-only unless the call says `plaintext: true`. A plaintext delivery opens the decision's channel and goes item by item: decrypt, enqueue in 16 KiB chunks, then handoff. Each step is re-checked by T70, and the first refusal stops the export.
   - **The record.** The export is then recorded with its destination, delivery, selection and item count through the injected `provenance` recorder, which T94 binds to T71's `data.copy.published` (ruling 1, point 3). The receipt names the provenance record, with the decision as a target. A failed provenance record is `outcome-unknown`, because plaintext may already have left.
10. **`contracts` 0.31.0, breaking** (ruling 1, point 1). Two forms were tried through `pnpm engine` and `pnpm api`, then `pnpm semver`:
    - an optional `decision` on `content/read`'s result: `major signature-changed packages/contracts/api/engine.api.json` (the generated `EngineClient`);
    - an optional `decision` on the protocol error's `data`: `major signature-changed` in `engine.api.json` (`EngineResponse`), plus minor schema changes.

    Both are breaking, so the result form is kept (U4's `ContentRead`). Every peer range moves to `^0.31.0`, with `CONTRACTS_MAJOR` and the reference-part literal at `0.31`. `kernel` is 0.6.0 (breaking-sized, with no dependents).
11. **No kind is stated.** The handlers append nothing of their own. The kinds they cause are T23's, T51's, T57's, T70's and T71's, all already stated.

## Consequences

- T94 binds the real seams: `launch` over compose and the kernel; the runs listing; `wake` to the store's commit notification; each run's mediator and `eligible` over `eligibleAnswer`; `owner` and `read` over `ledger`'s content store sealed by `keystore`; `release` over `createContentRelease`; `provenance` over `data.copy.published`; the router authority over T31's local identity with `drop` at auth-session close; and a durable definitions store (D-T79-6 to D-T79-8).
- Every package's `contracts` peer range is `^0.31.0`.
- The live legs are D-T79-1 to D-T79-5.

## Alternatives considered

- **A credential member on `EngineCall`.** It is a changed `contracts` declaration, so breaking, and ruling 1 accepted the kernel-side wrapper instead.
- **A notification member on `Engine` for frames.** Breaking, and nothing at C0 needs it: the in-process host is the only binding.
- **Delegating the export to T71's `exportRuns`.** It is run-scoped and checks T70's coverage once, not before each decrypt, enqueue and handoff (REQ-ARCH-809).
- **Encoding a denied read's decision in a refusal's `path`.** It misuses the member, and the result member is U4's form.

## Revisit trigger

Reopen at T94, when the real seams bind (D-T79-6 to D-T79-8). Reopen at the first wire binding (C1), which needs a notification channel for frames. Reopen when a keep-open run or the `definitions/*` methods land (C1). Reopen at REC.2 for the readings marked here.
