# @heniochos/kernel

The kernel is an optional composition: the loop driver of a native run. It implements the `Participant` seam from `@heniochos/contracts/harness` with class `native`. No part depends on it, and it links no model provider, sandbox or store. Every part it drives is injected.

This is the C0 driver core (T51; ADR-191 to ADR-193):

- `createKernel(definition, deps)` takes the definition's `PlanBinding`, strategy binding, execution envelope and model. Each run opens through the injected `Ledger` seam. Its header group is `ledger.run.created`, then `compose.plan.bound` at seq 2, then `kernel.strategy.bound`, then `ledger.run.started`.
- The turn and step loop. The pure strategy decides on typed observations. budget's `ExecutionGuard` admits every turn, step and model call before the model is pulled. Only the model call is stochastic.
- `HANDLING`, the exhaustive handling table. It maps every fact class to a transition or to one typed terminal outcome. An unmapped fact ends the run `failed/internal`.
- The four C0 host seams: `prepareRequest`, `finishTurn`, `decideRetry` and `afterOutcome`. Each has a default, and a throw or a malformed return ends the run `failed/seam_fault` with the seam's id.

## Admission and budget enforcement

Run admission is T64's (SD-128; ADR-220). Before the header commits, the kernel checks four things, and a failed check ends the header with a typed refusal:

- **The strategy's declared requirements.** The C0 kernel drives no child, sub-call, code isolate, declared final output or validator. A strategy that declares one is refused `refused/unsupported_requirement`, and no other strategy runs. Tools need the bound tools plane and decision inputs, and exec needs an `ExecHandle`.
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

- **The admission seam** (`KernelAdmission`). After the unpriced check and before the closure, the kernel calls it once per run with the run, its spec, its mode and the run's part sink. It answers with the probe reports and the `authority.grants.bound` body, never a profile. A command-requiring strategy is refused `refused/enforcement_unavailable` when no probe is reported, or one reports none. Grants past `GRANTS_BOUND_LIMITS` are refused `refused/definition_invalid` with code `bounds_exceeded`. Authority's own refusal ends the header by its reason. Otherwise the header records `authority.grants.bound` after `compose.plan.bound`, and `recorded` receives the committed record.
- **Effects** (`ToolPlane`, `DecisionInputs`). The plane proposes each call's effect. The kernel decides it through `RunEnv.decide`, with the context the decision inputs give and the proposal's facts, its command among them. A deny is the call's typed `denied` outcome. Only a permit runs, through the plane's `execute`, and a command-requiring strategy's permit carries the run's `ExecHandle` with the `Authorization` on every command. Each command's `ExecCompletion.ms` is charged as sandbox time. A decision point that throws or answers no typed decision ends the run `failed/seam_fault` with cause `infrastructure`.
- **An `ask`** dispatches nothing: the turn closes `awaiting_decision`, and the kernel stops with `awaiting_decision` until T65 makes the wait durable.
- **No weaker sandbox mode.** A call that needs `sandbox.weaken`, a command outside the sandbox included, is never dispatched, granted or not. Its typed result names the missing presence verifier.
- **The workspace.** The `Materialize` hook runs once, before the placement's first command, and a refusal from it holds every command.
- **The part sink.** It appends the sandbox's own kinds on the run's stream, after the header and before the terminal, so the composition can bind the fence's recorder to it.

## The read-only and plan mode

A run admitted with `mode: "read-only"` or `mode: "plan"` is the minimal C0 structural mode of REQ-POS-1306 (Amendment 1, A-11; ADR-222). Its tool set is the registry's tools at or below `observe` (`effectClassToolset`). The model's request keeps only those tools, after every seam. A call to any other tool is answered `unknown_tool`, and is never proposed, decided or run. The mode is recorded on `kernel.strategy.bound` and handed to the admission seam, so the composition's sandbox binding runs every command under the read-only-workspace profile. It is never built from prompt text or a command list.

Cancellation, steering and stop conditions are T65's, and resume is T78's. The binder `createKernelFromAssembly`, the census and the docs page are T90's.
