/**
 * `toolsFromAssembly` (SD-145; REQ-DX-146; U1 §5.4; K7 §3.3): the tools slots of an `Assembly` as the
 * tools part's runtime objects, so the kernel, a hand-rolled loop and an experiment cell read them the
 * same way. Pure: it reads `tools/provider@1`, `tools/args@1` and `tools/output@1` once and admits the
 * providers' tools into one registry; nothing runs until the composition calls what it returns.
 */
import { type CommonCallOptions, type Refusal, type Result, err, ok } from "@heniochos/contracts";
import { type Assembly, SLOT_KEYS } from "@heniochos/contracts/compose";
import { type ToolRegistry, type ToolSource, createToolRegistry } from "./definition.js";
import type { ProposedCall } from "./intake.js";
import { present } from "./spill.js";

/** The `tools/output@1` filler: a tool output's presentation within its budget; the part's `present` when none is bound. */
export type ToolOutputStrategy = typeof present;
/** The tools slots, bound: the registry, the argument chain and the output strategy. */
export interface AssembledTools {
  /** Every `tools/provider@1` filler's tools, admitted into one registry in provider order. */
  readonly registry: ToolRegistry;
  /** The `tools/args@1` stages over a proposed call, in their sorted order; with none bound, the call as proposed. */
  readonly args: (call: ProposedCall, options?: CommonCallOptions) => Promise<ProposedCall>;
  readonly output: ToolOutputStrategy;
}

/** The tools part's objects from `assembly` (REQ-DX-146), or the registry's refusal of its providers' tools. */
export function toolsFromAssembly(assembly: Assembly): Result<AssembledTools, Refusal> {
  const sources = assembly.slot<ToolSource>(SLOT_KEYS.toolsProvider) as readonly ToolSource[];
  const registry = createToolRegistry(sources);
  if (!registry.ok) {
    return err(registry.error);
  }
  const output = assembly.slot<ToolOutputStrategy>(SLOT_KEYS.toolsOutput) as
    ToolOutputStrategy | undefined;
  return ok({
    registry: registry.value,
    args: assembly.chain<ProposedCall, ProposedCall>(SLOT_KEYS.toolsArgs),
    output: output ?? present,
  });
}
