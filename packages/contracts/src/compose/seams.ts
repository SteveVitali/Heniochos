/**
 * The component seams (SD-040; ADR-064; spec §4.2; K7 §3.3, U1 §5.4): a component's pure factory
 * and the `Assembly` the kernel, a hand-rolled loop or an experiment cell reads its slots from.
 * They live in `contracts`, so no consumer imports `compose`; `compose` builds the assembly (T26).
 */
import type { CommonCallOptions } from "../cancellation.js";
import type { ComponentDeclaration, Digest, SlotKey } from "../generated/types.js";
import type { RunEnv } from "../harness/seams.js";
import type { JsonObject } from "../json.js";

/** A component: its declaration as plain data, and a factory with no I/O that takes only the seams the declaration `needs`. */
export interface Component<C> {
  readonly declaration: ComponentDeclaration;
  create(config: JsonObject, deps: Partial<RunEnv>): C;
}

/** An assembled plan: the slot fillers, the pre-composed chains, and a sequential reverse-order teardown. */
export interface Assembly {
  readonly planDigest: Digest;
  /** A one-filler slot's filler, or a many slot's fillers in plan order. */
  slot<C>(key: SlotKey): C | readonly C[];
  /** A chain slot's interceptors composed in their sorted order. */
  chain<I, O>(key: SlotKey): (input: I, options?: CommonCallOptions) => Promise<O>;
  stop(): Promise<void>;
}
