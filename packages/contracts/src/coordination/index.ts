/**
 * `@heniochos/contracts/coordination`: the `Spawner` seam with its spawn request, and W4's
 * `DelegationTaskContract`, which is never the verification `TaskContract` (SD-041; ADR-066,
 * ADR-067; spec §4.1; U1 §3.5; X1 §8 and §10). Types only; `subagents` implements them (C1).
 */
export type { Spawner } from "./seams.js";
export type { DelegationTaskContract, SpawnRequest } from "../generated/types.js";
