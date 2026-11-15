# ADR-162: The reconstructed model call is written through `model`'s injected builder

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T41
- **Requirement ids:** REQ-RUN-403, REQ-RUN-318, REQ-ARCH-918 (shared decision SD-079; consumer T78; consumes SD-055's `KindSpec.owner` enforcement and SD-084's builders; gap MAP-RUN G-2, class 2)
- **Spec:** §5.2 (model calls stay outside effects; a request enabling provider-executed tools records its `effectCeiling` and is never re-sent after a crash mid-stream); §4.1 (REQ-ARCH-918); §3.4.2 (REQ-RUN-318's binding to LV-02's mid-step kill); R4 §3.3 step 6, §3.10; X3 ADR-06; ADR-103, ADR-150; precedents ADR-145, ADR-152, ADR-156

## Context

`model` is the sole writer of model attempts. T21 refuses an append of a `model.*` kind by any other first-party part's producer (`owner_mismatch`, ADR-103). A resumer that finds a `model.call.requested` with no terminal record must close it with `model.call.failed { error.class: 'aborted', reconstructed: { reason: 'driver_stop' } }` before any new request. But `effects` and `model` each depend only on `contracts`, and so does the kernel (T78), which closes calls in its own durability.

Two pieces were missing:
- **Request.** `model.call.requested` had no `effectCeiling`.
- **Failure.** `model.call.failed` had no `providerEffects`.

## Decision

1. **The seam type is in `contracts/run`.** `ReconstructedCallInput` is `{ call, attempt, error, reconstructed: 'driver_stop', providerEffects?, step? }`. `ReconstructedCallBuilder` is a function from that input to a `Result` holding a draft and its structural artifacts. `model`'s `failedDraft` is one, so the composer passes it in as `ResumerDeps.callFailed`. `effects` never imports `model`.
2. **The resumer appends the builder's draft under the run's producers.** The ledger attributes `model.call.failed` to `model`'s producer, so the composer's producers must name `model`. Without it the append is refused `owner_mismatch`, and the resume fails `append_refused` with that cause and writes no failure.
   - **No partial accounting.** A reconstruction carries none. A builder that returns artifacts, or another kind, is refused `reconstruction_invalid`.
3. **The bodies (same ids, extended; `contracts` 0.22.0).**
   - **The request.** `model.call.requested` gains an optional `effectCeiling`, the highest `EffectClass` among the provider-executed tools the request enables. `requestedDraft` records it.
   - **The failure.** `model.call.failed` gains an optional `providerEffects: 'may_have_run'`. `failedDraft` accepts it only on a reconstruction.
   - **The model package.** It moves to 0.2.0, and the two schema digests in `MODEL_EVENT_SCHEMAS` follow the files.
4. **Re-sending.**
   - **At or below `observe`.** A cut-off call whose recorded ceiling is at most `observe`, or which recorded none, is reported `resend: 'retry_policy'`. Only the kernel's retry policy may send it again, as a new charged attempt (K1 §5.7).
   - **Above `observe`.** The reconstruction carries `providerEffects: 'may_have_run'`, and the call is reported `resend: 'never'`. It reaches the strategy as a typed observation `{ kind: 'may_have_run', call, attempt }`.
   - **The resumer itself never calls a model.**
5. **Where the real builder is tested.** The graph admits no `effects → model` edge and no `model → effects` edge, not even as a devDependency (ADR-048's store exception covers only the `effects` and `budget` suites' ledger stores). So the pairing is split by these precedents:
   - **`model`'s suite holds the real builder to the seam** (`test/reconstructed.test.ts`). The assignment `const builder: ReconstructedCallBuilder = failedDraft` fails to compile if the two drift. The test also checks the draft it builds against the committed schema. This follows ADR-156: a case runs in the suite whose dependencies host it.
   - **`effects`' suite uses a stand-in of the same seam type** (`test/fixtures/resume.fixture.ts`, `callFailed`), whose appended payloads it checks against the committed `model.call.failed` schema. It proves the owner check through the real ledger: under `model`'s producer the append commits, and without it it is refused. This follows ADR-145's test-only port, which stands in for a part a package cannot reach.
   - **The kit.** These cases stay out of the kit (ADR-152, D-T28-3).
   - **The composed pairing.** The real builder and the resumer first meet on the composed run (T94; LV-02, D-T41-2).
6. **Model calls stay in the `model` family** (REQ-RUN-318). The resumer writes no `effects.*` record for a call, and the effect fold never reads one. A call recovers as `observe` (the reconstruction, then the retry policy), except above the ceiling.

## Consequences

- The kernel (T78) closes calls the same way, with the same injected builder.
- REQ-ARCH-918 closes at the fixture layer in round 1 (NONE, later). No round-1 leg enables provider-executed tools, so it is listed as not live-verified and goes live in the round that does (AC7).
- REQ-RUN-318's crash-mid-stream clause is evidenced on LV-02's mid-step kill (Amendment 1 binding), owed to T103 and T121 (D-T41-2).

## Alternatives considered

- **The resumer builds the `model.call.failed` body itself.** That would make `effects` a second writer of `model`'s body, which SD-079 rules out, and the owner check would refuse it under `effects`' producer anyway.
- **An `effects → model` devDependency for the pairing test.** That edge is not in the graph and fails `r0.edge-not-in-graph` (ADR-048).
- **A test in `tooling/`.** ADR-145 rejected it: the tooling suite is not a part's suite and hides a cross-part pairing from both kits.

## Revisit trigger

- The graph gains a test-only edge column.
- A composition package's suite lands that loads both `effects` and `model` (T94), whose pairing test then supersedes the split.
- T44 changes `failedDraft`'s input.
