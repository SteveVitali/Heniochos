# @heniochos/kernel

The kernel is an optional composition: the loop driver of a native run. It implements the `Participant` seam from `@heniochos/contracts/harness` with class `native`. No part depends on it, and it links no model provider, sandbox or store. Every part it drives is injected.

This is the C0 driver core (T51; ADR-191 to ADR-193):

- `createKernel(definition, deps)` takes the definition's `PlanBinding`, strategy binding, execution envelope and model. Each run opens through the injected `Ledger` seam. Its header group is `ledger.run.created`, then `compose.plan.bound` at seq 2, then `kernel.strategy.bound`, then `ledger.run.started`.
- The turn and step loop. The pure strategy decides on typed observations. budget's `ExecutionGuard` admits every turn, step and model call before the model is pulled. Only the model call is stochastic.
- `HANDLING`, the exhaustive handling table. It maps every fact class to a transition or to one typed terminal outcome. An unmapped fact ends the run `failed/internal`.
- The four C0 host seams: `prepareRequest`, `finishTurn`, `decideRetry` and `afterOutcome`. Each has a default, and a throw or a malformed return ends the run `failed/seam_fault` with the seam's id.

## Admission and budget enforcement

Run admission is T64's (SD-128; ADR-220). Before the header commits, the kernel checks four things, and a failed check ends the header with a typed refusal:

- **The strategy's declared requirements.** The C0 kernel drives no child, sub-call, code isolate, declared final output or validator. A strategy that declares one is refused `refused/unsupported_requirement`, and no other strategy runs. Tools need the bound dispatch, and exec needs an `ExecHandle`.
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

Cancellation, steering and stop conditions are T65's, and resume is T78's. The binder `createKernelFromAssembly`, the census and the docs page are T90's.
