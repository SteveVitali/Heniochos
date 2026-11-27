/**
 * `instructionsFromAssembly` (SD-145; REQ-DX-146; K7 §3.3): the `instructions/source@1` fillers of an
 * `Assembly` as the instructions part's bound sets, in plan order. Pure: it reads the slot once.
 */
import { type Assembly, SLOT_KEYS } from "@heniochos/contracts/compose";
import type { BoundInstructions } from "./compile.js";

/** The bound instruction sets `assembly` provides (REQ-DX-146). */
export function instructionsFromAssembly(assembly: Assembly): readonly BoundInstructions[] {
  return assembly.slot<BoundInstructions>(
    SLOT_KEYS.instructionsSource,
  ) as readonly BoundInstructions[];
}
