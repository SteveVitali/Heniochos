/**
 * The component seams (SD-040; ADR-064, ADR-121; spec §4.2; K7 §3.3, §3.6, U1 §5.4): a component's
 * pure factory, what it returns, and the `Assembly` the kernel, a hand-rolled loop or an experiment
 * cell reads its slots from. They live in `contracts`, so no consumer imports `compose`; `compose`
 * builds the assembly (T26).
 */
import type { CallOptions, CommonCallOptions } from "../cancellation.js";
import type { ComponentDeclaration, Digest, Refusal, SlotKey } from "../generated/types.js";
import type { RunEnv } from "../harness/seams.js";
import type { JsonObject, JsonValue } from "../json.js";
import type { Result } from "../result.js";

/** What a component's factory returns (REQ-KRN-219): its slot filler, and its own disposer, which the assembly runs once at teardown in reverse creation order. */
export interface CreatedComponent<C> {
  readonly value: C;
  dispose(): void | Promise<void>;
}

/** A component: its declaration as plain data, and a factory with no I/O that takes only the seams the declaration `needs` and returns its filler with its disposer. */
export interface Component<C> {
  readonly declaration: ComponentDeclaration;
  create(config: JsonObject, deps: Partial<RunEnv>): CreatedComponent<C>;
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

/**
 * The YAML parse seam (SD-053; REQ-KRN-209, REQ-DX-106; K7 §5.3): one YAML 1.2 document, read under
 * the core schema, to plain JSON data. Parsing evaluates nothing. A tag, an anchor, an alias, a merge
 * key or a duplicate key is refused, and so is input over the implementation's size, nesting, node or
 * time bounds. Every value is a literal: null, a boolean, a finite number, a string, a sequence, or a
 * mapping with string keys. A refusal's code is one of `YAML_REFUSAL_CODES`; its reason never carries
 * the input, and its path locates the place by positions and plain field-name keys only. The
 * `documents-yaml` satellite implements it and a composition injects it; no core part imports an
 * implementation (AdoptionGraph invariant 4). On abort the call rejects with the caller's
 * `signal.reason`.
 */
export interface YamlParser {
  parse(text: string, options?: CallOptions): Promise<Result<JsonValue, Refusal>>;
}
