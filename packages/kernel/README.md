# @heniochos/kernel

The kernel is an optional composition: the loop driver of a native run. It implements the `Participant` seam from `@heniochos/contracts/harness` with class `native`. No part depends on it, and it links no model provider, sandbox or store. Every part it drives is injected.

This is the C0 driver core (T51; ADR-191 to ADR-193):

- `createKernel(definition, deps)` takes the definition's `PlanBinding`, strategy binding, execution envelope and model. Each run opens through the injected `Ledger` seam. Its header group is `ledger.run.created`, then `compose.plan.bound` at seq 2, then `kernel.strategy.bound`, then `ledger.run.started`.
- The turn and step loop. The pure strategy decides on typed observations. budget's `ExecutionGuard` admits every turn, step and model call before the model is pulled. Only the model call is stochastic.
- `HANDLING`, the exhaustive handling table. It maps every fact class to a transition or to one typed terminal outcome. An unmapped fact ends the run `failed/internal`.
- The four C0 host seams: `prepareRequest`, `finishTurn`, `decideRetry` and `afterOutcome`. Each has a default, and a throw or a malformed return ends the run `failed/seam_fault` with the seam's id.

Admission and budget enforcement are T64's. Cancellation, steering and stop conditions are T65's, and resume is T78's. The binder `createKernelFromAssembly`, the census and the docs page are T90's.
