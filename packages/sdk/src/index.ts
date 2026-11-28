/**
 * `@heniochos/sdk`, T93's slice (SD-165; spec §12.1, §4.2; U2 §3.2; K7 §5.8): the default coding
 * definition as data, ahead of the composition that re-exports the parts and census-checks it (T94).
 * It holds the reference coding definition's plan over the parts' public exports, its `RunSettings`
 * with the `default@1` execution envelope, its authority mode, its compaction values, its debt records
 * with their calibration obligations, and its ablation overlays A1 and A3. T93a adds the definition's
 * verification binding (its task contract and the completion gate's pairing at compile) and the
 * explicitly unverified conversation definition. The definitions live under `src/defaults/`, and this
 * entry point only re-exports them. Importing it does nothing.
 */
export {
  CODING_COMPONENTS,
  CODING_DEFINITION,
  CODING_MODE,
  CODING_SETTINGS,
  type CodingDefinition,
  type CodingInputs,
  DECLARATION_VERSION,
  READONLY_COMMAND_RULES,
  referenceCodingDefinition,
} from "./defaults/coding.js";
export {
  type CompiledDefinition,
  type CompletionGateFactory,
  type CompletionInputs,
  pairCompletionGate,
} from "./defaults/completion.js";
export {
  CONVERSATION_DEFINITION,
  type ConversationDefinition,
  referenceConversationDefinition,
} from "./defaults/conversation.js";
export {
  CODING_DEBT,
  type CalibrationObligation,
  type DebtRecord,
  valueAt,
  valuePaths,
} from "./defaults/debt.js";
export {
  ABLATE_COMPACTION,
  ABLATE_VALIDATOR,
  CODING_OVERLAYS,
  type DefinitionOverlay,
} from "./defaults/overlays.js";
export {
  CODING_VALUES,
  COMPACTION_KNOBS,
  type CodingValues,
  U2_COMPACTION_VALUES,
} from "./defaults/values.js";
export { type CodingTaskFields, VERIFICATION_POLICIES, bindCodingTask } from "./defaults/task.js";
