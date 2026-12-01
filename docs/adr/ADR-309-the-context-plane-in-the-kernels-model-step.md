# ADR-309: The context plane in the kernel's model step

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94g
- **Requirement ids:** REQ-DX-110, as a part: the kernel's half of the composed run's context plane, the member a composition binds, with no `sdk` mechanism added. Bound here but not stamped (each landed at its own owner): REQ-KRN-519, REQ-KRN-520 and REQ-KRN-521 (T75's); REQ-KRN-523 (T76a's: the summariser's call); REQ-POS-300 (T51's: the projection as an injected seam); REQ-KRN-317 (the model part's: what a call records).
- **Spec:** K1 §6.3 row 8; K2 §4.3 (the three commit groups), §4.4 and :706–711 (the summariser and its nudge). Amends ADR-193 (`KernelDeps`, `MessageProjection`) and ADR-260 (the resumed step's call). Follows ADR-287's binder rule. Builds on ADR-251, ADR-252, ADR-253 and ADR-254, ADR-302 (decision 8, the capture member) and ADR-307 (decision 4, `headerProducers`).

## Context

T94g came from T94 ruling 1 and was re-lettered by ruling 0 for T94c. The coordinator's rulings 0 to 3 for T94g cut its scope:
- `2026-11-30-T94g-ruling-0.txt`, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`;
- `2026-11-30-T94g-ruling-1.txt`, SHA256 `7a07f7130e786c0367a4edf12aebe4ba91626cc3c85648a97da371a202562df8`;
- `2026-11-30-T94g-ruling-2.txt`, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`;
- `2026-12-01-T94g-ruling-3.txt`, SHA256 `8d992cd59e0bb2a8e04ea2caa320e06456b333f562f9b9cab3652b6ad7180b64`.

All are under `docs/planning/work/_coordinator/`. The worker's plan check sized the rest at about 2,585 lines raw, against a read budget of about 1,750. The coordinator's worker ruling 1 for T94g (`2026-12-01-T94g-worker-ruling-1.txt`, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`) then cut at the package boundary:
- T94g keeps deliverable 1, the `kernel` change.
- Deliverables 2 to 6 move to a new insert, T94g.1, placed directly after T94g: the projection, revision 2, the chain and the state port on the composed run, the instruction set and the resumed run. The stand-in removal, the composed ADR's content and AC2's stop item go with them.

So the composition keeps its stand-in projection and binds no chain, and a composed run behaves as it did at e07b6a6.

The coordinator's worker ruling 2 for T94g (`2026-12-01-T94g-worker-ruling-2.txt`, SHA256 `ac24e9d91a0f32c4f2634fe6535737874763e367a9e1ea0e2f788114983a835a`) added two `kernel` points that T94g.1's drafter found at `ac6d098`:
- **Point 1, the summariser's empty `allowedTools`.** The contract read it as `toolChoice: 'none'`, but `model`'s wire check refuses every tool choice except `auto` (`checkAnthropicRequest`, `model/src/wire.ts:102–103`, `tool_choice_unrecorded`). So every real summariser call would be refused.
- **Point 2, the calls the kernel rejects itself.** The kernel answers three kinds of call with an outcome and no record, and none of them reaches `ToolPlane`, so no ledger projection can answer them:
  - a truncated call's `truncated_arguments` (`kernel.ts:1526–1534`);
  - an unknown or mode-filtered tool's `unknown_tool` (`:1675–1677`);
  - a malformed call's `unparseable` (`:1678–1681`).

**The gap at e07b6a6** (T94f's close; this ticket's base `ac6d098` holds the same code):
- The kernel called `deps.project` synchronously (`kernel.ts:331`, `:1388`). The assembler answers a promise (`context/src/assemble.ts:832`), so it could not be the projection as typed.
- A strategy's `compact` directive maps to the `compact` transition (`table.ts:84`). The drive loop had no branch for it, so the run ended `strategy_invalid_directive` with `errorClass: 'compact_unbound'` (`kernel.ts:2328`).
- An overflow ended the run `failed/context_overflow` on row 8 (`table.ts:72`), whether it came as an error (`kernel.ts:1567–1569`) or as a `context_window_exceeded` stop (`kernel.ts:1520–1523`). REQ-KRN-519 has the kernel retry the step instead.
- Nothing ran before a `model_step`, where REQ-KRN-520 puts threshold compaction as the driver's implicit directive.
- The kernel's peers were `budget`, `contracts` and `tools`. Its graph row allows `context` (`package-graph.csv:33`), and ADR-251:59 sends "driving the chain from the kernel's step" here.

## Decision

1. **The member: form (b)** (ruling 0 for T94g, point 2). `KernelDeps.compaction?: CompactionPlane` is one optional member, typed in `kernel/src/compaction.ts` over `context`'s types:
   - `chain`: the run's `CompactionChain`, which the composition builds with `createCompactionChain(config, deps)`.
   - `observe(input)`: the observation builder. From the lineage it builds the next request's `CompactionObservation`: the folds, each live item's tokens (the last recorded request's segment counts, else the counter over stored bytes), the fixed tiers, the model's window, and `output.maxTokens`.
   - `summary(request, input)`: the summariser's request assembler. It renders `SummaryRequest.assembly` over the lineage as `RequestParts`.
   - `invariant(input & { call, attempt })`: the state check. It runs `checkStateInvariant` over the chunks the composition assembled for that call and attempt.

   `CompactionInput` is `{ run, lineage, output }`. The kernel reads the lineage itself, its own run's stream through `ledger.reader.events`, and hands the same snapshot to the member.

   The kernel builds no `context` object (ADR-287; `kernel/src/assembly.ts:1–14`). It imports `context`'s types and two pure functions, `checkCompactionBindings` and `pendingSummary`. The driver, `compactionDriver(plane, ports)`, is internal to `kernel/src/compaction.ts`. Its ports are the run's own: the lineage, `commit`, the next call ordinal, the summariser's call, and the stop to throw.

2. **How the projection's chunks, record and references reach the member.** None of them pass through the kernel:
   - **The state check** is keyed by `(call, attempt)`. The composition's projection assembled those chunks, so the composition holds them and its check reads them.
   - **The overflow fact's `inputTokens`** is computed by the kernel from the observation, as the chain measures a request: the fixed tiers plus each live item's tokens (`requestTokens`).
   - **The recorder** is given nothing new. T94g.1 states how it learns the stored assembly and chunk references.

   `MessageProjection` changes only in its awaited return, and `CallRecorder` does not change.

3. **The awaited projection** (amends ADR-193). `MessageProjection` answers the request's parts or a promise of them, and the kernel awaits it. It is declared in `api/policy.json`'s `asyncExports`. A synchronous projection, such as `kernel-run.mjs:209`'s or `sdk`'s stand-in, is still accepted.

4. **The extracted model-call path.** One attempt is `attempted(g, request, attemptOf, startedAt)`, inside the run's closure:
   - the stream under the envelope's deadlines from `startedAt`;
   - `model.call.requested` from `start`, before the next pull;
   - the terminal's normalisation and its purpose-tag check;
   - the terminal record, and the guard's `afterResponse`.

   The step's admission, its retry policy, its close and its history stay in `modelStep`, and the summariser's call shares the same path. The moved lines are unchanged apart from their indentation and the `requested` closure's parameters.

5. **K1's points and their records:**
   - **The implicit directive** (REQ-KRN-520). Before each `model_step`, the kernel runs the chain's `needs` over the observation. When a trigger fires, it runs `plan`, the summariser's calls when the plan summarises, then `finish`, and commits the record. All of this happens before the step's admission and its `ledger.step.opened`, so it is before the next main request (K2 §4.3). The record's directive is the chain's `{ kind: 'compact', reason: 'threshold', implicit: true }`. A resumed run re-entering an open step runs no implicit directive.
   - **A strategy's `compact` directive** takes the chain's `explicit`, which admits only a non-threshold reason. Its refusal ends the run `failed/strategy_invalid_directive`, with the refusal's code as `errorClass` (for example `compaction_reason_invalid`). After a compaction, the strategy decides again.
   - **Row 8** (REQ-KRN-519). Two overflows qualify: an error of class `context_overflow`, and a finish whose stop is `context_window_exceeded`. Either one is answered as follows:
     - The kernel calls `onOverflow(obs, { inputTokens, error, attempt })`. `attempt` is one more than the overflow records (records with `rejected`) since the step opened. It is read from the lineage, so a resume does not reset it.
     - The chain's model-free compaction is applied, then `kernel.retry.scheduled` is committed with `{ call, attempt: n + 1, delayMs: 0, errorClass: 'context_overflow', decision: { by: 'policy' } }`. The step's next attempt follows with purpose `retry`.
     - The host's `decideRetry` seam is not asked, because REQ-KRN-519 makes this retry the kernel's, bounded by `overflowAttempts`.
     - `onOverflow`'s `end`, or a record's `Finished.end`, is the run's terminal outcome. That covers `failed/context_overflow`, and `compaction_limit` (REQ-KRN-521). The step's close is recorded before it.
   - **The summariser's call** (ADR-254 decisions 1 and 11; D-T75-3's note of 2026-11-20):
     - **The request.** For each `SummaryRequest`, the call takes the run's next call ordinal, attempt 1, purpose `compaction`, the run's model, `output.maxTokens` equal to `maxOutputTokens`, and the rendered parts.
     - **How `allowedTools` reaches it** (worker ruling 2 for T94g, point 1). `ModelRequest` has no `allowedTools`, so the restriction is carried by the tools sent:
       - an empty `allowedTools` means no tool definitions, and never a `toolChoice`, since `model`'s wire check admits only `auto` (`model/src/wire.ts:102–103`);
       - a non-empty one keeps only the tools it names.

       A main request at C0 carries no restriction. The wire check itself runs on T94g.1's composed path.
     - **The reservation and the charge.** The call reserves through the run's guard, `beforeModelCall` with purpose `compaction`, and the kernel admits no step for it. So it is charged to model calls, tokens and cost, never to steps, and its usage is tagged `compaction`.
     - **A refused reservation** is handed to `finish` as `refused`, and the compaction evicts.
     - **The call itself** runs through `attempted`, so the recorder records it and the envelope's deadlines bound it. Its purpose keeps it out of the transcript (`TRANSCRIPT_PURPOSES`).
     - **The nudge.** After a completion, `nudge` asks for the next request (a repair nudge) or for none. `finish` is then given `pendingSummary(lineage)`.

6. **Call ordinals** (amends ADR-260). A summariser's call takes its own ordinal, so a step's call is no longer always its step number. `KernelState` gains two members:
   - `call`, the open (or last) step's call: one past the highest call any record names when the step opened;
   - `calls`, the highest call any record names.

   The fold tracks the open step's attempt by `call`, and a resume re-enters at `max(call, calls)`. A run with no summariser call numbers its calls as before (call equals step). A test kills both mutants: the old `step` keying in the fold, and the old `ks.step` at re-entry.

7. **INV-K2-1's call site and outcome.** Before each attempt of a `main`-purpose step, after the projection and `prepareRequest` and before the reservation, the kernel reads the lineage and calls `invariant`. A non-null answer is the run's end, before the request: `failed/invariant_violated` with `invariant: 'INV-K2-1'`.

8. **INV-K2-2's call site and outcome.** `checkCompactionBindings` runs over `Finished.body` before the record is appended. A refused record is never appended, and the run ends `{ kind: 'failed', reason: 'invariant_violated', cause: 'subject', invariant: 'INV-K2-2', errorClass: <code> }`, where the code is `compaction_unbound` or `state_overflow_unbound`.

9. **The member's faults.** Each of these ends the run `failed/seam_fault` with `seam: 'compaction'` and the refusal's code as `errorClass`:
   - a refusal from the chain's `needs`, `plan`, `onOverflow`, `nudge` or `finish`;
   - a refusal from the member's `summary`;
   - a throw from `observe` (`observation_failed`) or from `invariant` (`invariant_check_failed`).

   No `kernel.seam.faulted` is recorded, since that record is the host seams'.

10. **The producers.** `context.compaction.recorded` is `context`'s kind, so the run's header needs a `context` producer. `KERNEL_PRODUCERS` is unchanged. The composition supplies the producer, as it supplies `{ part: "effects" }` (D-T87a-6): T94c's `compact` instance producer through `buildRun`'s `extra`, or a part-only `{ part: "context" }` on a plan with no `compact` instance (T94g.1's A1 question). Without one, the record's append is refused `owner_mismatch`, and the run suspends `recording-degraded`. The tests add `{ part: "context" }` as a binder's `producers` would.

11. **The calls the kernel rejects itself reach the plane** (worker ruling 2 for T94g, point 2). `ToolPlane` gains one optional member, `rejected(call, outcome)`. The kernel hands it each call it rejects itself, with the outcome the model is answered with, before that outcome reaches the history:
    - a truncated call's `truncated_arguments`, at the model step. That call has no directive yet, so `call.directive` is absent;
    - an unknown or mode-filtered tool's `unknown_tool`;
    - a malformed call's `unparseable`.

    The plane records it: `tools.call.rejected@1`, owned by `tools`, already admits all three rejections. The kernel writes no record. It is the plane's member, by ADR-287's binder rule: the kernel builds no other part's object or record, and `tools`' draft is the composition's to bind, as the composed plane already records intake rejections. A fault in it ends the run as a plane call's does (`tools.dispatch_threw`).

    Without the member, a run is as before. Red-first cases cover it in `kernel/test/rejected.test.ts` (truncated and unparseable, with the order against the next projection, and the absent member) and `kernel/test/wiring.test.ts` (mode-filtered). The composed plane's implementation is T94g.1's.

12. **The `context` edge.** `kernel` takes the peer `@heniochos/context ^0.6.0`, the range `sdk` holds, and a `workspace:*` dev edge. Graph row 33 already allows the edge, so `package-graph.csv` does not change. `pnpm-lock.yaml` gains only the kernel's workspace link. The locked `packages` key set is unchanged (179 keys), and `tooling/release-age/lock-times.json`'s `lockfileSha256` is refreshed.

13. **Without the member,** a run is exactly as at e07b6a6: no compaction, row 8 ends the run, and a `compact` directive is `compact_unbound`.

14. **The version.** The semver gate found:
    - `signature-changed` four times: `MessageProjection`, `KernelDeps`, `KernelState` and `ToolPlane`;
    - `export-added` twice: `CompactionInput` and `CompactionPlane`.

    So it required a major. `kernel` is 0.10.0, the pre-1.0 major the coordinator approved (worker ruling 1 for T94g, point 4): one major for both rulings' points. `sdk`'s `@heniochos/kernel` range follows to `^0.10.0`. `sdk`'s API report does not change, so its version does not move.

15. **What the composition owes the kernel's projection** (worker ruling 1 for T94g, point 3). These are three facts at this ticket's base (`ac6d098`, the code of e07b6a6). T94g.1's drafter reads them here: earlier steps reaching the model is the context plane's purpose, and the coordinator rules the form there.
    - **A completed call's `response` holds only the normalised terminal.** `runCalls`' recorder stores `terminalOf(end)` (`sdk/src/defaults/run-model.ts:241–272`, `:280–287`): the stop, the raw stop, the response model and the counts, as canonical JSON. `CallRecorder.ended(request, end)` (`kernel/src/kernel.ts:296`, called at `:1506`) receives only the terminal event, and ADR-302 decision 7 records that "no part hands the recorder the response bytes". So the transcript item that the composed run's assembler renders for an earlier step holds none of that step's text or tool calls.
    - **`model-aisdk` keeps only `tool_result` parts in a `tool` message.** `requestParts` renders every history chunk as one text part, a tool item's under role `tool` (`context/src/assemble.ts:765`, `:771`, `:798`). `model-aisdk`'s `promptOf` maps a `tool` message's parts through `p.type === "tool_result" ? [...] : []` (`model-aisdk/src/index.ts:121–137`). So every earlier tool result is dropped from the body the model receives.
    - **A rejected call's typed error is never folded.** A call rejected at intake records only `tools.call.rejected`, and the transcript's sources (`context/src/transcript.ts:93–102`) do not include it. So a rejected call's error never reaches a later request.

    The composition also owes:
    - the composed plane's `rejected` member, recording `tools.call.rejected` (decision 11). That puts each call the kernel rejects itself on the record, as `tools`' intake already does for the calls it rejects. The transcript's fold of that kind is still the third fact above;
    - the plane's binding from the plan (`createCompactionChain` with `createStatePort`);
    - the fallback window, the dormant report and `usageLines`' compaction line;
    - the state check's chunks keyed by call and attempt;
    - the header's `context` producer (decision 10).

## Consequences

- The kernel compacts, retries an overflow and drives the summariser's call only through the injected member, so `sdk` adds no mechanism (REQ-DX-110), and the kernel builds no other part's object (ADR-287).
- Every behaviour above has a test:
  - **`packages/kernel/test/compaction.test.ts`** drives the suite's test ledger, which validates each non-model body against its committed schema, with `context`'s real chain, `summarize-oldest` and the real state port. 14 of its 15 cases were red against the base's `kernel/src`; the fifteenth, the no-member case, holds the base's behaviour. The resume case also fails under each of the ordinal fold's two mutants, and the summariser case fails under a `toolChoice: 'none'` mutant.
  - **`packages/kernel/test/rejected.test.ts`** and the new **`wiring.test.ts`** case cover the plane's `rejected` member. The three hand-over cases were red against the base's `kernel/src`; the absent-member case holds the base's behaviour.
- The composed run is unchanged until T94g.1 binds the member.
- **For REC.2:**
  - **A summariser attempt that ends without a completion** (an error, a timeout, the step deadline) is handed to `finish` as `refused`, so the compaction evicts, recorded as for a refused reservation. The chain has no other model-free input for it. A cancellation commits `kernel.interrupt.applied` and stops the drive.
  - **Its call ordinal is consumed even when its reservation is refused.** No record names that ordinal, so a resumed run's fold can reuse it. The guard's refused reservation id is never an accepted one.
  - **The summariser's request skips the host's `prepareRequest` seam.** That seam is the main request's.
  - **The implicit directive runs before every `model_step`,** a judge step's included: K2 is silent on judge steps.
  - **The lineage is read** before each `model_step` and before each main request's state check, which costs O(n) a request (as ADR-254's performance note).
  - **A strategy that keeps emitting `compact` with nothing to apply** is bounded only by the guard's no-progress window and wall clocks, because the per-turn cap counts applied compactions only (`compact.ts:897`).

## Alternatives considered

- **(a) A port typed in `kernel` over `contracts` types alone, driven by `sdk`.** Not taken. The sequencing (observe, needs, plan, the summariser's call, finish, commit) would then be `sdk` mechanism (§12.6), and every `context` type the port takes would need restating in `contracts`.
- **(c) A driver exported by `context` over `contracts`-typed seams.** Not taken. It puts K1's loop points (the step boundary, row 8, the directive table) in `context`, and changes `context`'s source.
- **`toolChoice: 'none'` for the summariser's empty `allowedTools`** (the contract's reading). Not taken: `model`'s wire check refuses it, `tool_choice_unrecorded` (worker ruling 2 for T94g, point 1).
- **A kernel-written record for the calls the kernel rejects itself.** Not taken: `tools.call.rejected` is `tools`' kind, and the kernel builds no other part's record (ADR-287). The plane's member hands the call to the plane's own recorder.
- **A `CallRecorder` change that hands the recorder the stream's events.** Not taken: the stop rule forbids it (deliverable 1), and the response's content is T94g.1's (decision 15).
- **Summariser calls numbered outside the run's call counter,** to keep call equal to step. Not taken. Any ordinal outside the counter must also never collide with a later step's call in the transcript's call map, `pendingSummary` and the guard's attempt ids. The fold's two members keep one counter.
- **The member's driver inline in `kernel.ts`.** Not taken. The sequencing lives in `compaction.ts`, over ports, and `kernel.ts` gains only the call sites and the shared attempt.

## Revisit trigger

Revisit if any of these happens:
- T94g.1 binds the member and needs a `KernelDeps` or `CompactionPlane` change beyond what this ADR names;
- a ruling gives the summariser's failed call its own record form;
- K2 states whether the implicit directive runs before judge steps;
- the lineage reads show in a measured run's time.
