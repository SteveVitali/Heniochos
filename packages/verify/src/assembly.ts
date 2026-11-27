/**
 * `validatorsFromAssembly` (SD-145; REQ-DX-146; U1 §5.4; K7 §3.3): the `verify/validator@1` fillers of
 * an `Assembly` as the verify part's validators, in plan order. Pure: it reads the slot once. A
 * composition passes the one C0 validator to `createCompletionGate` as its `validator` (D-T87a-6).
 */
import { type Assembly, SLOT_KEYS } from "@heniochos/contracts/compose";
import type { TaskValidator } from "./verdict.js";

/** The validators `assembly` binds (REQ-DX-146). */
export function validatorsFromAssembly(assembly: Assembly): readonly TaskValidator[] {
  return assembly.slot<TaskValidator>(SLOT_KEYS.verifyValidator) as readonly TaskValidator[];
}
