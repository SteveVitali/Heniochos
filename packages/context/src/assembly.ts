/**
 * `contextFromAssembly` (SD-145; REQ-DX-146; U1 §5.4; K7 §3.3): the context slots of an `Assembly` as
 * the context part's runtime objects, so the kernel, a hand-rolled loop and an experiment cell read them
 * the same way. Pure: it reads `context/assemble@1`, `context/compact@1` and `context/notice@1` once.
 */
import { type Assembly, SLOT_KEYS } from "@heniochos/contracts/compose";
import { type NoticeProvider, assemble } from "./assemble.js";
import type { CompactionStrategy } from "./compact.js";

/** The `context/assemble@1` filler: a step's request assembler; the part's `assemble` when none is bound. */
export type ContextAssembler = typeof assemble;
/** The context slots, bound: the assembler, the compaction strategies and the notice providers. */
export interface AssembledContext {
  readonly assemble: ContextAssembler;
  /** The `context/compact@1` strategies in plan order, for `createCompactionChain`. */
  readonly compaction: readonly CompactionStrategy[];
  /** The `context/notice@1` providers, for the assembler's `notices`. */
  readonly notices: readonly NoticeProvider[];
}

/** The context part's objects from `assembly` (REQ-DX-146). */
export function contextFromAssembly(assembly: Assembly): AssembledContext {
  const assembler = assembly.slot<ContextAssembler>(SLOT_KEYS.contextAssemble) as
    ContextAssembler | undefined;
  return {
    assemble: assembler ?? assemble,
    compaction: assembly.slot<CompactionStrategy>(
      SLOT_KEYS.contextCompact,
    ) as readonly CompactionStrategy[],
    notices: assembly.slot<NoticeProvider>(SLOT_KEYS.contextNotice) as readonly NoticeProvider[],
  };
}
