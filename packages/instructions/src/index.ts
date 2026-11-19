/**
 * `@heniochos/instructions` (spec §9.2; K5 Part A and §7): the instructions part, its C0 core (T53;
 * SD-134, SD-198; ADR-198 to ADR-200). The ordered instruction set a run binds, with every source's
 * exact version and content reference, scope, trust, byte count and inclusion state; scope selection by
 * explicit root, action and every target, refusing ambiguity; repository instructions captured as
 * labelled, encrypted, untrusted content; reveal of pre-bound bytes only, pending-next-run changes and
 * immediate suppression; compile-time version bindings re-folded on resume; and prompt accounting with
 * deterministic exclusions, static asset budgets and the one static-prefix consistency check. It
 * imports `contracts` only. Agent Skills and the instructions kit are T81's.
 */
export {
  type InstructionFold,
  foldInstructions,
  observeChanges,
  resumeInstructions,
  revealInstruction,
  suppressInstruction,
} from "./binding.js";
export {
  C0_CAPS,
  type Candidate,
  INSTRUCTION_WRAPPER,
  type InstructionAccounting,
  type InstructionBudget,
  PENDING_NOTICE,
  STATIC_ASSETS,
  type SegmentAccount,
  type StaticAsset,
  type StaticPrefixReport,
  type TokenCounter,
  checkStaticAssets,
  checkStaticPrefix,
  selectWithinBudget,
  wrapInstruction,
} from "./budget.js";
export {
  type BoundInstructions,
  type BoundRoot,
  type BoundSource,
  type ChannelResolver,
  type CompileDeps,
  type ContentPort,
  INSTRUCTIONS_SLOT,
  type InstructionEntry,
  type InstructionSelection,
  NATIVE_PROFILE,
  type PrincipalInstruction,
  type VersionRequest,
  type VersionSubject,
  type WorkspaceRoot,
  compileInstructions,
  sourceConfiguration,
} from "./compile.js";
export {
  type EntryKind,
  type InstructionFiles,
  type ListedEntry,
  foldName,
  nodeFiles,
  segments,
} from "./files.js";
export {
  EXCLUSION_REASON,
  INSTRUCTION_KINDS,
  INSTRUCTION_REASONS,
  INSTRUCTION_REFUSALS,
  INSTRUCTION_SCHEMAS,
  type InstructionKind,
  type InstructionRefusalCode,
} from "./kinds.js";
export { type Applicable, type InstructionAction, type Target, forAction } from "./scope.js";
