/**
 * `@heniochos/contracts/harness`, C0 slice: the participation and context seams (SD-039, SD-041,
 * SD-134; ADR-063, ADR-066 to ADR-068; spec §4.1; U1 §3.5; A3 §5.2, K1 §3.3, X1 §8, K5, K6).
 * `Participant` and its engine ports (`RunEnv`, `RunHandle`, `RunSpec`, `PrincipalInput`); the
 * C0 subset of `ContextControl` with its exact item, position, edit and receipt; the
 * instruction-manifest and skills-index items; and the verification `TaskContract` with its pure
 * binder-set check. Types and pure functions only.
 */
export type { ContextControl, Participant, RunEnv, RunHandle } from "./seams.js";
export { checkTaskContract, repairRounds } from "./rules.js";
export type {
  ContextEdit,
  ContextEditReceipt,
  ContextItemRef,
  ContextPosition,
  InstructionItem,
  PrincipalInput,
  RunSpec,
  SkillIndexItem,
  TaskContract,
} from "../generated/types.js";
