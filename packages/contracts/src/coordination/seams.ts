/**
 * The `Spawner` seam (SD-041; ADR-066; spec §4.1; A3 §5.2, W1 §3.3), C0 typing of the C1
 * `subagents` part: a child run starts only through it, with capabilities and budget attenuated
 * from the parent's, and a missing required seam refuses rather than running inline.
 */
import type { CommonCallOptions } from "../cancellation.js";
import type { OperationRef, Refusal, RunRef, SpawnRequest } from "../generated/types.js";
import type { RunHandle } from "../harness/seams.js";

export interface Spawner {
  spawn(
    request: SpawnRequest,
    operation: OperationRef,
    options?: CommonCallOptions,
  ): Promise<RunHandle | Refusal>;
  /** Re-attaches to a child after the parent resumes. */
  attach(child: RunRef, options?: CommonCallOptions): Promise<RunHandle | Refusal>;
}
