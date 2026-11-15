# ADR-161: The Resumer API: its procedure, refusals, code identity, park and unpark

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T41
- **Requirement ids:** REQ-RUN-400, REQ-RUN-401, REQ-RUN-402, REQ-RUN-404, REQ-RUN-406, REQ-RUN-415, REQ-RUN-114, REQ-RUN-307, REQ-RUN-336, REQ-POS-603, REQ-POS-800, REQ-POS-817 (shared decision SD-073; consumers T42, T73, T78, T95; consumes SD-061, SD-068, SD-069, SD-070, SD-072, SD-194, SD-195)
- **Spec:** §5.2 (the `effects` part and its replay subpath); §2.5 invariant 2 and "durable before visible"; §3.4.2 (INJ-02i, INJ-02l, INJ-02n, HOST-01v as the 2026-11-12 erratum re-targets it); R4 §3.3, §3.4, §3.8, §3.10; the SR-11 records for REQ-POS-800 and REQ-POS-817

## Context

R4 §3.3 orders resume as one procedure over pieces other tickets built:
- T38's fold and the replay-mode table;
- T24's chain;
- T25's `Ledger.acquire`, which already commits `ledger.run.resumed { fence, previousFence, reason, previous, holder, operator? }` and refuses a live lease as `held`;
- T39's `EffectGate.recover`, which fences compute, folds and acts per effect;
- T40's settlement and closing group.

`effects` depends on `contracts` alone, so the resumer takes the ledger, the gate and `model`'s builder injected. Neither the kernel (T78) nor `model` can import `effects`.

## Decision

1. **The API.** `createResumer(config, deps)` in `@heniochos/effects/replay` returns `resume`, `unpark`, `cancel` and `suspended`.
   - **Deps.** `ledger` (`reader` and `acquire`), `producers`, `effects` (the composer's gate factory over a taken-over writer), `verify` (the chain check, from genesis or an anchor), `versions` (`decode`, which is `ledger`'s `decodeEvent` over the registry, and the supported stamps) and `callFailed` (ADR-162).
   - **Config.** `maxResumesWithoutProgress` (default 5) and `leaseMs`.
   - **Options.** The running `CodeIdentity`, the recovery inputs `recover` takes (placements, decision context, actions), `onRefusal`, the participant's `fold` and other projections, an optional snapshot, and a `trace` hook called as each step starts.
   - **The API types live in `effects/replay`.** `contracts/run` holds only the records and the shared seam types: `CodeIdentity`, `ResumeFacts`, `ResumeRefusal` with `RESUME_REFUSALS`, `RESUME_STEPS`, the parked and unparked bodies, `LeaseRequest.resume` and `.unpark`, `RecoveryRequest.guard`, and ADR-162's builder type.
2. **The order.** The steps are `RESUME_STEPS`: read, admit, acquire, fence, guard, effects, model, approvals, context, children, handoff.
   - **Read and admit** append nothing and take no fence.
   - **Fence, guard and effects** are one call to the gate's `recover`. Its new optional `guard` runs after the fence and before the fold, and the resumer's crash-loop guard is that guard. When the guard returns `false`, recover returns `halted: 'guard'` with nothing acted on. This keeps REQ-RUN-400's order without re-implementing T39's fence.
   - **Nothing is visible before the takeover.** The state is handed over only at the handoff, after the takeover group has committed.
3. **The refusals, in admission order.**
   - **The order:** `closed` (a terminal event); `parked` (a park after the last progress fact or unpark, unless this is an unpark); `history_unavailable` (the readable stream starts after position 1 and no valid base snapshot covers the gap); `schema_version_unsupported` (the first event `versions.decode` refuses: a newer spec version, or a newer schema version of a kind); `resume_code_mismatch`; then `held`, from `acquire`.
   - **History before versions and code.** `history_unavailable` comes before the version and code checks, because the identity recorded at start is in the missing prefix. This deviates from R4's listed order (which puts it last), and changes nothing when only one refusal applies.
   - **`held` comes last.** The `Ledger` seam has no read-only lease probe, and its `acquire` refusal writes nothing.
   - **Nothing appended.** Every refusal appends nothing.
   - **`onRefusal: 'close'`** applies only to the two codes with a terminal reason, `schema_version_unsupported` and `resume_code_mismatch`. It takes the fence, then writes T40's closing group ending in `ledger.run.refused { by: 'kernel', reason, cause: 'infrastructure' }`.
4. **The resumed record.** `ResumeFacts` (`heniochos/resume-facts@1`) rides `LeaseRequest.resume`, and `ledger.run.resumed` records it under `resume`. It holds:
   - the snapshot used, `{ seq, digest }`;
   - `code: { check: 'pinned', result, identity }`, where `result` is `equal`, `recorded` (an identity pinned on this resume) or `mismatch` (only on a takeover that closes the run);
   - `resumesWithoutProgress`, counting this resume.

   The facts are nested under `resume` rather than spread at the top level as R4 sketches. They are one registered source, composed into both records.
5. **Code identity (pinned; REQ-RUN-404, REQ-POS-817).** The recorded identity is the first `compose.plan.bound`'s `planDigest` and the first `kernel.strategy.bound`'s `{ id, version, knobsHash }`. Absence must match too.
   - **Hand-rolled loops and participants.** A hand-rolled loop's `codeIdentity`, or a hosted participant's package and version, is recorded on the run's first resume, as R4 §3.4 says, and must equal it after that.
   - **The recorded version.** The reader's version check is the spec version on `ledger.run.created` together with each event's schema version.
   - **SR-11.** REQ-POS-817's "unless an explicit migration is declared" is superseded by REQ-RUN-404 at C0. No migration path exists, and replay-checked resume is C1 (REQ-RUN-405).
6. **The crash-loop park (REQ-RUN-406).**
   - **Progress facts.** These are `ledger.step.closed`, `ledger.turn.closed`, `ledger.input.received`, and an `effects.effect.settled` whose outcome is not `unknown`.
   - **The count.** It is the number of `ledger.run.resumed` records since the later of the last progress fact or unpark. The guard reads it back from the ledger, never from memory.
   - **Parking.** When the count reaches the limit, the guard appends `ledger.run.parked { resumesWithoutProgress, maxResumesWithoutProgress, lastProgress? }` under the ledger producer, releases the lease, and the resume returns `{ parked }`.
   - **Unpark.** `unpark(run, { by, operation })` resumes with `LeaseRequest.unpark`. The ledger commits `ledger.run.unparked { by, operation }` first in the takeover group, and the count starts again from one. A repeat with the same operation id, once the run has left the park, returns the recorded unpark and appends nothing. An unpark of a run that is not parked is refused `not_parked`.
   - **Cancel.** `cancel(run, terminal)` takes the run over and writes the closing group, with no recovery.
   - **The automatic resumer.** `suspended(candidates, { parked })` filters candidate runs. The candidates come from the composer, such as P-search or T42's sweep, because no `contracts` seam lists a store's runs.
7. **Approvals, permits and deadlines (REQ-RUN-307, -336, REQ-POS-603).**
   - **Permits.** T39's table already dispatches a permitted effect, re-validated through the revalidate seam. So the permit half of R4 step 7 runs inside the effects step, and the approvals step reports it.
   - **The digest-mismatch abandon.** The one change to the gate is in `resume`: a never-dispatched permit presented with arguments other than its recorded digest now settles `abandoned{recheck_denied}`, as a denied re-check does. Before, T40 left it unsettled. T40's B1b test expectation moves from `permitted` to `abandoned`.
   - **Expired approvals.** An approval whose recorded deadline has passed at resume settles `abandoned{approval_expired}` through the gate's `settle`, which checks the deadline (T40). That is the typed default deny. An unexpired approval stays pending. The approval deadline is the instant REQ-ARCH-220's C0 slice (A-17) uses as the acceptance TTL, which T42 consumes.
   - **No comparison evidence.** The resume appends no authority record and no comparison of the presented call.
   - **Attempt deadlines.** Each interrupted attempt's recorded deadline is reported as passed or not, compared as instants.
   - **Heartbeats.** `inactivity(timeoutMs, deadline)` is the heartbeat timer. A beat resets only the inactivity timeout, in memory.
8. **The replay journal (REQ-RUN-114, REQ-POS-800, REQ-RUN-200).** The journal holds the participant's own recorded intents (those with no `parent`), by run-local ordinal.
   - **`next({ name, kind })`.** It compares the tool name and the effect class with the intent at the next ordinal. A settled effect is served from the record, an open one answers `live`, and a call past the recorded prefix answers `live` with the next ordinal.
   - **A mismatch** is a typed `nondeterminism` answer that repeats on every later call. The run ends `failed/nondeterminism` through the closing group, and nothing is re-executed.
   - **"Kind" is the effect class,** since every effect intent shares one event kind.
   - **SR-11.** REQ-POS-800's "stable name" and reused-name divergence are superseded by REQ-RUN-114 and REQ-RUN-200: one name at two ordinals replays without error.
9. **C0 slices.**
   - **Snapshots.** C0 writes none, and its resume is a full replay. A snapshot offered to a resume is used only when its format, fold implementation digest, anchor hash and state digest all check (SN4), and then only for the participant's per-run fold. The resumer's own tables are always folded from the readable stream.
   - **Children** are C1 (REQ-RUN-407), and the children step reports none.
   - **The fold's events.** Events committed between the read and the takeover are folded after the takeover. The recorded count is the admission-time count, and the guard decides on the count it reads back.

## Consequences

- `contracts` moves to 0.22.0, and every peer range to `^0.22.0`. `ledger` moves to 0.7.0: `acquire` records the resume facts and the unpark, and two kinds are stated. `effects` moves to 0.4.0.
- The kernel (T78) supplies the fold and receives the handed-over state. The CLI (T95, T96) relays the refusal values unchanged. T42's sweep feeds `suspended`. T73's kit takes `EFFECTS_RESUME_CASES`.
- The live legs (LV-01, LV-02 with INJ-02i, -02l and -02n; HOST-01v and HOST-02f) are owed to T101, T103 and T121, in D-T41-1 and D-T41-2.

## Alternatives considered

- **The guard before the fence**, with recover called afterwards. This would break REQ-RUN-400's order, and parking would leave the previous holder unfenced.
- **The resumer's own fence and fold.** That re-implements T39, which the ticket rules out.
- **Writing the unpark as its own group after the takeover.** A crash between the two groups would leave the run parked with an unrecorded unpark. One group keeps the two together.
- **`not_parked` as a seventh `ResumeRefusal`.** REQ-RUN-401's set is exact, so it is a separate code.
- **The API types in `contracts`.** No second package consumes them yet. Revisit when the kernel needs the seam by name.

## Revisit trigger

- C1's replay-checked resume (REQ-RUN-405), snapshots (REQ-RUN-410 to -413) or tree resume (REQ-RUN-407).
- A `contracts` seam that lists a store's runs.
- The kernel or the Engine needing the `Resumer` interface in `contracts`.
- T63's revalidate implementation reading a stored approval decision differently.
