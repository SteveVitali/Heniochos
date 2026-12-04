# @heniochos/kernel

The kernel is an optional composition: the loop driver of a native run. It implements the `Participant` seam from `@heniochos/contracts/harness` with class `native`. No part depends on it, and it links no model provider, sandbox or store. Every part it drives is injected.

This is the C0 driver core (T51; ADR-191 to ADR-193):

- `createKernel(definition, deps)` takes the definition's `PlanBinding`, strategy binding, execution envelope and model. Each run opens through the injected `Ledger` seam. Its header group is `ledger.run.created`, then `compose.plan.bound` at seq 2, then `kernel.strategy.bound`, then `ledger.run.started`.
- The turn and step loop. The pure strategy decides on typed observations. budget's `ExecutionGuard` admits every turn, step and model call before the model is pulled. Only the model call is stochastic.
- `HANDLING`, the exhaustive handling table. It maps every fact class to a transition or to one typed terminal outcome. An unmapped fact ends the run `failed/internal`.
- The four C0 host seams: `prepareRequest`, `finishTurn`, `decideRetry` and `afterOutcome`. Each has a default, and a throw or a malformed return ends the run `failed/seam_fault` with the seam's id.

## Admission and budget enforcement

Run admission is T64's (SD-128; ADR-220). Before the header commits, the kernel checks four things, and a failed check ends the header with a typed refusal:

- **The strategy's declared requirements.** The C0 kernel drives no child, sub-call, code isolate, strategy-declared structured output or validator. A strategy that declares one is refused `refused/unsupported_requirement`, and no other strategy runs. Tools (`any`, `exec` and the deprecated `non-exec`) need the bound tools plane and decision inputs, and `exec` needs an `ExecHandle`. An execution envelope that declares a final output needs the output check bound.
- **The execution envelope.** Every budget dimension is a value or `not-enforced`. A composition that removes a C0-required ceiling is refused `refused/definition_invalid`.
- **Unpriced spend.** A cost ceiling over a model with no tariff is refused `refused/budget_unpriced`, unless the definition records an operator override.
- **The closure.** `admitClosure` derives each closing transition's maximum from the generated kind table and the store's record limit, and calls `evaluateClosure` once. A closure the reserve cannot cover is refused `refused/budget_insufficient`.

`ledger.run.created` records `effectiveEnvelope`: every dimension, every guard, and where each limit is checked around a tool batch. The guard is built from that execution envelope. It is consulted before every model call, ahead of any wrapper the model client carries, and again after each response. Unpriced spend mid-run ends `failed/budget_unpriced`, and it is never counted as zero.

Where each limit is checked (`LIMIT_CHECKS`). `before`: a batch that would pass the limit never starts. `after`: the limit is checked on the batch's outcomes or at the next model call. `both`: the guard's clock check runs before each call is admitted and again before the next decision.

| limit | tool batch | checked at |
|---|---|---|
| `steps` | before | each model step's admission |
| `model_calls` | after | the next model call's reservation |
| `input_tokens` | after | the next model call's reservation, and each response |
| `output_tokens` | after | the next model call's reservation, and each response |
| `total_tokens` | after | the next model call's reservation, and each response |
| `cost_usd` | after | the next model call's reservation, and each response |
| `turn_wall_ms` | both | each call's admission, and before the next decision |
| `run_wall_ms` | both | each call's admission, and before the next decision |
| `sandbox_ms` | after | each call's outcome |
| `tool_calls` | before | the batch's admission |
| `spawns` | before | a spawn's admission (none at C0) |
| `recursion_depth` | before | a spawn's admission (none at C0) |
| `ledger_events` | after | not enforced at C0 |
| `maxConsecutiveMalformed` | after | each call's outcome |
| `maxConsecutiveToolErrors` | after | each call's outcome |
| `maxIdenticalToolErrors` | after | each call's outcome |
| `noProgressMs` | both | each call's admission, and before the next decision |
| `maxParallelCalls` | before | each model call's admission |

## Authority and the sandbox

The kernel holds no authority and builds no sandbox profile (T64a; ADR-221). Everything it uses from `authority`, `sandbox`, `effects` and `ledger` is injected, typed in `contracts`, and the composition binds it (T94):

- **The admission seam** (`KernelAdmission`). After the unpriced check and before the closure, the kernel calls it once per run with the run, its spec, its mode and the run's part sink. It answers with the probe reports and the `authority.grants.bound` body, never a profile. An `exec` strategy is refused `refused/enforcement_unavailable` when no probe is reported, or one reports none. The same judgement, made once before the header commits, decides whether an `any` strategy's run is admitted with enforcement; an `any` run is never refused at admission for it. Grants past `GRANTS_BOUND_LIMITS` are refused `refused/definition_invalid` with code `bounds_exceeded`. Authority's own refusal ends the header by its reason. Otherwise the header records `authority.grants.bound` after `compose.plan.bound`, and `recorded` receives the committed record.
- **Effects** (`ToolPlane`, `DecisionInputs`). The plane proposes each call's effect. The kernel decides it through `RunEnv.decide`, with the context the decision inputs give and the proposal's facts, its command among them. A deny is the call's typed `denied` outcome. Only a permit runs, through the plane's `execute`. The permit carries the run's `ExecHandle`, with the `Authorization` on every command, for an `exec` strategy, and for an `any` strategy only when its run's placement is admitted with enforcement and the run binds the handle. Otherwise an `any` run's first call on the command path (a named command, or an `exec`, `fs.read` or `fs.write` requirement) ends it `refused/enforcement_unavailable`, by `sandbox`, cause `infrastructure`, before it is decided. A resumed `any` run reads its placements' probe reports through `ResumeBinding.probes` and fails closed without them. A `non-exec` or `none` strategy is offered no handle (ADR-288). Each command's `ExecCompletion.ms` is charged as sandbox time. A decision point that throws or answers no typed decision ends the run `failed/seam_fault` with cause `infrastructure`.
- **An `ask`** dispatches nothing until the decision point answers it (see the approval wait below).
- **No weaker sandbox mode.** A call that needs `sandbox.weaken`, a command outside the sandbox included, is never dispatched, granted or not. Its typed result names the missing presence verifier.
- **The workspace.** The `Materialize` hook runs once, before the placement's first command, and a refusal from it holds every command.
- **The part sink.** It appends the sandbox's own kinds on the run's stream, after the header and before the terminal, so the composition can bind the fence's recorder to it.

## The read-only and plan mode

A run admitted with `mode: "read-only"` or `mode: "plan"` is the minimal C0 structural mode of REQ-POS-1306 (Amendment 1, A-11; ADR-222). Its tool set is the registry's tools at or below `observe` (`effectClassToolset`). The model's request keeps only those tools, after every seam. A call to any other tool is answered `unknown_tool`, and is never proposed, decided or run. The mode is recorded on `kernel.strategy.bound` and handed to the admission seam, so the composition's sandbox binding runs every command under the read-only-workspace profile. It is never built from prompt text or a command list.

## Loop control

Loop control is T65's (SD-129, SD-130; ADR-223 to ADR-225). Every policy below is injected or switchable off, and every wait runs on the injected `Timer` over the run's clock.

- **Retry** (SD-129). The `decideRetry` seam's default is `policyRetry`, over the execution envelope's `RetryPolicy`. Only a listed error class retries, up to `maxAttempts`, after a jittered exponential backoff drawn from the injected randomness. A provider's retry-after is honoured up to `DEFAULT_RETRY_LIMITS.retryAfterCapMs` (15 minutes), and at most one retry follows a timeout, counted apart from the others. `noRetry` switches retry off. Each attempt is its own `model.call.requested` and `.failed`, charged on the guard. Each decision is `kernel.retry.scheduled` or `.abandoned`, revision 2, which records whether the policy or a host hook decided, with the policy's own decision beside a hook's. A tool call is never retried.
- **Deadlines** (K1 §5.8). `modelFirstChunkMs` and `modelCallMs` abort the stream through its signal, giving a `timeout` the policy may retry. `stepMs` ends the step, with no retry, and the strategy decides on it. `toolCallMs`, or a registry tool's own declared timeout, bounds each call. At its deadline the call is stopped cooperatively, then, past `stopGraceMs`, its commands are killed through `ExecHandle`. Its outcome is the typed `timeout`, with a `hard` or `cooperative` stop, and `kernel.interrupt.applied` records the stop.
- **Output validation** (K1 §5.9). A length-truncated response executes none of its calls, each answered `truncated_arguments`. An unparseable call is answered `unparseable` and never proposed. A final output the execution envelope declares is checked by the injected `OutputCheck`, with at most `maxRepairAttempts` repair steps of purpose `validation`. Each failure reaches the model as a typed rejection, and counts toward the consecutive-malformed guard.
- **Principal input** (SD-130). `send(input, operation, { whenBusy })` admits an input once per operation id, as `ledger.input.received`, with the input captured by reference through the `InputPort`. A resubmission is answered from that record, replayed. A steer is recorded as `ledger.input.steered` and applied at the next step boundary, before the next model request. A follow-up opens the next turn. The loop reads every input from the run's record. An input is content only: it changes no execution envelope, strategy, tool set or authority, and a record with any other member is refused.
- **Cancellation** (K1 §5.10). `cancel(reason, by)` is drained at every directive boundary. It aborts the in-flight stream, stops each running call cooperatively and then by the sandbox kill, and cancels each child the run spawned, bottom-up, before the parent's own terminal. Each step is `kernel.interrupt.applied`, and the run ends `cancelled` with its reason captured by reference.
- **The turn interrupt** (T94m.2; ADR-330). `interrupt(turn)` stops only the open turn it names, through the same stops: the in-flight stream or tool call is recorded as `kernel.interrupt.applied`, a call of the turn not yet run is answered `cancelled`, and the turn closes `awaiting_input`, the run going on. It takes no reason, reaches no child, never throws, and is inert for any other turn or once the run is cancelled, stopped or ended. A cancel's or a host stop's cut keeps its own end over the aborted call's `budget_unpriced` verdict; an interrupt's does not.
- **The approval wait** (D-T57-5's kernel half). An `ask` closes the turn `awaiting_decision` and suspends the run, committing `ledger.run.suspended` over stage A's wait in the same group. With the `ApprovalWaits` wake bound, the kernel continues in place once woken or at the approval's deadline. Only the decision point answers it, through the injected `Revalidator`. Nothing before the wait runs again, and the call is dispatched or denied in a turn opened to continue. Without a wake the run stays suspended until its resume. A run with no approval waits bound denies the call: a call site that cannot obtain approval denies.

## Durability and resume

Durability is T78's (ADR-260). Harness state is a projection of the run's ledger, never a store of its own:

- **Driver stops** (REQ-KRN-131). Losing the writer fence (`superseded`), an eviction or a host shutdown (`stop()` on the run's handle), an unavailable ledger and a process crash each leave the run suspended, never terminal. A stop the ledger can take is recorded: the open step closed, the turn closed `suspended`, then `ledger.run.suspended` with its `run.driver-stop@1` value, and the lease released. A failed append surfaces `recording-degraded` to the caller at once (REQ-POS-706). That stop, like every stop nobody could record, is recorded in the first group after the next takeover, as `ledger_unavailable` or, after a process loss, `crashed`, with the interval it cannot account for as `uncertain`.
- **`KernelState`** (`kernelState`, the `P-replay` projection). The live loop folds every commit through it, and `replay(run)` refolds the whole record, model-free and appending nothing. An event that does not hold the next position or name the one before it is the typed divergence `replay_diverged` (REQ-POS-406).
- **`resume(run, env)` and `unpark(run, request, env)`.** Both go through the injected resume binding (`ResumeBinding`): T41's resumer takes the fenced claim through the lease, applies the crash-loop guard and recovers each effect by its recorded plan. A closed run, a broken sequence, a held lease and a parked run are each refused typed (`resume_refused`, or `parked`), and appending is left to the resumer. An unknown its policy cannot answer is never crossed, and a pending approval keeps the run suspended. Then the guard reconciles every crashed reservation before any model call (REQ-KRN-136), and the run continues from its refold.
- **The restored calls** (T94n.2a; ADR-340; REQ-KRN-415). Where a resume finds no step open and the last close proposed calls its strategy decides on, the binding's optional `proposed` member, handed that step's own `model.call.completed` alone, answers the stored calls and the ids the record already answers. No answered call is dispatched again. Under a turn the record keeps open the strategy dispatches the rest; under a turn it closed, the kernel answers them as one batch at the resumed turn's first boundary, a permitted call `cancelled` and never run, an ask taking its landed wait. An answer the record does not hold suspends the run `ledger_unavailable`, and without the member nothing is restored.
- **Stream recovery** (REQ-KRN-118). Under `retry_step`, a stream cut before its terminal is retried as the next attempt, and an interrupted step is re-entered at the attempt after every one a record names, so no reservation id is reused. Each attempt is charged. A call that completed or may have run is not sent again: its step closes `error`. `continue_from_partial` is refused at C0.
- **The effect seam** (REQ-POS-208). A permitted call above `pure` runs only with `RunEnv.effects` bound, which the permit hands to the plane's executor, so its intent and class are durable before it is dispatched. Without the seam the call is refused, typed, and never run.
- **`fork(source, before, spec, env)`** opens a new run whose `ledger.run.created` carries `forkOf`.

The engine's `runs/resume` and `runs/unpark` handlers over these entry points are `resumeHandlers` (below). The binder `createKernelFromAssembly`, the census and the docs page are T90's.

## The in-process engine

`createEngine(config, deps)` is T77's (SD-141; ADR-256): the optional in-process engine, the C0 binding of the one operation set that `@heniochos/contracts/engine` declares (`heniochos/engine@1`, JSON-RPC 2.0). Every surface reaches the kernel through it and through no other part.

- **The router** (REQ-DX-244). Only an exact registered method admits. Before a method runs, the router asks the injected `EngineAuthority` (T31's local identity) for the principal subject of the method's action, and a denied method never runs. An auth session's ceiling only caps what it may ask. The two discovery methods, `session/hello` and `server/discover`, declare no action.
- **Receipts** (REQ-DX-204, REQ-POS-306). A mutating method carries its client-chosen `operationId`, which its handler records on the event the operation produces. An identical retry is answered with the original receipt and `replayed: true`, and the same id with another request is refused before any mutation. The receipts live in the injected `ReceiptJournal`, so a retry after a restart is answered too, and one operation runs at a time per id. `runs/receipts` lists the principal's receipts within the horizon (`RECEIPT_HORIZON`); a retry past it is `outcome-unknown`.
- **Result classes** (REQ-POS-316). Each mutation answers exactly one of `success`, `refused-before-mutation` and `unavailable` (both not accepted), or `outcome-unknown`, which the engine never retries.
- **`resumeHandlers(deps)`** (ADR-261) gives `createEngine`'s `methods` the `runs/resume` and `runs/unpark` handlers, which wrap the kernel's `resume` and `unpark`. A stale `expectedHead` is refused `conflict` and an unknown run `not_found`, before any mutation. Each handler answers once its result class is settled, read from the run's committed records, and never waits for the run's exit: an unpark at its own `ledger.run.unparked`, a resume at the first record of the kernel's loop after its takeover, or at the park. A refusal before the takeover is `refused-before-mutation` with the kernel's code. The host holds the run's handle (`hold`), and the run drives on after the answer. The handlers re-read the record at each `wake(run, after)` hint and at the run's exit.
- **Presentation** (REQ-ARCH-230). Results are metadata by default. Content is presented only when the request sets the method's explicit flag and the router authorized its action for the principal as the recipient. A value outside the method's declared result is never presented.

The engine has no UI and no private import.

## The C0 methods

`c0Methods(...)` assembles every C0 handler for `createEngine`'s `methods`, `resumeHandlers`' two among them unchanged, and refuses a set that leaves a registered method unserved (ADR-262). Each handler runs behind the router, and each part the kernel has no edge to (`compose`, `authority`, `ledger`) is injected in that part's own shape.

- **`runMethods(deps)`** (REQ-DX-203, REQ-DX-216). `runs/start` takes a definition by digest, by tag name or inline. An inline definition is stored first. `memoryDefinitions()` keeps each definition under the `sha256` digest of its JCS form and never replaces its stored text, and a name moves only by compare-and-set. The run is started through the injected `launch`, and the answer comes only once its header group has committed, with the header cursor and the definition digest the run's plan binding records. `runs/send`, `runs/cancel`, `runs/get`, `runs/list` and `runs/events` act on the held handle (`runHost()`) or read the committed record. `runs/close` refuses `not_keep_open`, because idle activation is C1.
- **`createStreams(config, deps)`** (REQ-DX-208, REQ-POS-309). `runs/subscribe`, `runs/watch` and `approvals/watch` open a subscription, and the in-process host pulls its frames (`frames`). An `event` frame is read only from the committed record, so nothing is shown before its commit. A delta names the cursor it follows. Each subscription holds a bounded queue (`STREAM_QUEUE` by default): past half of it the client is sent `slow`, and on overflow it is sent `evicted` with the cursor of the last event it was delivered, from which a new subscription replays the rest.
- **`approvalMethods(deps)`** (REQ-DX-210, REQ-POS-412). Approvals are listed and pushed with an `eligible` flag for the asking principal, and answered with their binding digest through each run's `ApprovalMediator`, which decides every answer. The engine sends no server-initiated request.
- **`contentMethods(deps)`** (REQ-DX-213, REQ-DX-214, REQ-ARCH-809, REQ-POS-215). The owner reads with no per-read decision; another principal's denied read answers `denied` with its decision; erased, redacted, expired and missing content passes through; and bytes are decrypted only in this process and returned only on an explicit request. An export goes only to an explicitly configured destination (none by default). It is always the content release's recorded `content.export` decision, reference-only unless the call says `plaintext: true`, re-checked before each decrypt, enqueue and handoff, and recorded with its destination through the injected provenance recorder.
- **`credentialed(authority)`** wraps the router's authority and holds each authorized auth session's credential in memory only, so a handler can call the mediator and the release as the principal. The credential is never recorded, logged, serialized or returned, and it is dropped once the authority no longer authorizes it or `drop` names its auth session.

## Building the kernel from an assembly

`createKernelFromAssembly(binding, assembly, deps)` (T90; SD-145; ADR-287; REQ-DX-146) builds the kernel from `contracts`' one `Assembly` type over the run's `PlanBinding`. It reads only the five slots the kernel owns: `kernel/control-strategy@1`, `kernel/decision-prepare-request@1`, `kernel/decision-finish-turn@1`, `kernel/decision-retry@1` and the `kernel/observe-outcome@1` observers, called in plan order. A decision left unfilled keeps the kernel's default. An assembly of another plan is refused `digest_mismatch`, and one with no strategy filler `seam_missing`. The binder does no I/O.

Every other slot's object comes from the part that owns the slot, through that part's own pure binder, and reaches the kernel in `deps` (`AssemblyDeps`). The kernel imports none of them:

| part | binder | what it returns |
|---|---|---|
| `context` | `contextFromAssembly` | the assembler, the compaction strategies and the notice providers |
| `tools` | `toolsFromAssembly` | the providers' tools in one registry, the argument chain and the output strategy |
| `model` | `withRequestChain` | the model client with the `model/request@1` chain in front of each stream |
| `verify` | `validatorsFromAssembly` | the validators, for the completion gate |
| `instructions` | `instructionsFromAssembly` | the bound instruction sets |

`AssemblyDeps` also carries what a composition of the completion gate needs. `completion` is the gate's factory, which a composition binds to `verify`'s `createCompletionGate` with its one validator, the run's head reader, the run's ledger reader as `history`, and its clock. `producers` adds producers to every run's header beside `KERNEL_PRODUCERS`, such as `{ part: "effects" }` for the validator's effect records. `opened` is handed each run's writer once its header commits, so a validation record appends through the writer and never through the part sink, which waits on the completion section. The composed run that binds all three is T94's.

```ts
import type { Assembly } from "@heniochos/contracts/compose";
import type { PlanBinding } from "@heniochos/contracts/run";
import { type AssemblyDeps, type Kernel, createKernelFromAssembly } from "@heniochos/kernel";

/** A composition's kernel: its plan's binding, its assembly, and each other part's binder output in `deps`. */
export function kernelOf(binding: PlanBinding, assembly: Assembly, deps: AssemblyDeps): Kernel {
  return createKernelFromAssembly(binding, assembly, {
    ...deps,
    // The validator's effect records land on the run under `effects` (D-T87a-6).
    producers: [...(deps.producers ?? []), { part: "effects" }],
  });
}
```

Each claim here is `fixture-verified`: by the kernel's own suite over stand-ins of `contracts` types, and by `tooling/test/binders.test.mjs`, where one assembly from `compose` builds the kernel, a hand-rolled loop and an experiment cell. The kernel's composition census (`test/census.ts`) runs under `krn-224.composition-census`, and each of its missing-binder mutants fails. REQ-DX-146's CI-11b leg on LV-11 is owed to T106 at GATE-LIVE-0, then T121 at GATE-LIVE-1.
