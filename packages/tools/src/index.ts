/**
 * `@heniochos/tools`: its C0 registry and surface compiler (T54; SD-135; ADR-201, ADR-202; K3 §3, §5,
 * §7.7), and its call pipeline (T68; SD-136 to SD-138; ADR-235 to ADR-237; K3 §4, §9.3): intake with the
 * named repairs, the typed rejections and outcomes, the final-output check, the concurrency planner,
 * the approval preview and the dispatch path a hand-rolled loop runs. It imports `@heniochos/contracts`
 * only (REQ-KRN-405). The built-in tools and the tools kit are T69's, and the MCP client T82's.
 */
export {
  type McpListedTool,
  MCP_SERVER_ID,
  type RegisteredTool,
  type ToolAuthoritySpec,
  type ToolDefinition,
  type ToolEffectSpec,
  type ToolProvenance,
  type ToolRegistry,
  type ToolSource,
  checkEffectSpec,
  createToolRegistry,
  mcpTool,
  mcpToolId,
} from "./definition.js";
export {
  EXCLUSIVE,
  type Plannable,
  classifyConcurrency,
  conflicts,
  planBatches,
  runBatches,
  startsEarly,
} from "./concurrency.js";
export {
  type CallRecord,
  type DispatchSeams,
  ESCALATION_OUTCOMES,
  type EffectRefs,
  type EscalationOutcome,
  type Resolved,
  type ToolExecutor,
  type ToolRun,
  dispatch,
  dispatchAll,
  escalationOf,
  outcomeText,
} from "./dispatch.js";
export {
  type CallClass,
  type ClassifierWarning,
  EFFECT_CLASS_VOCABULARY,
  cautionRank,
  clampClass,
  classifyCall,
  consumerClass,
  effectClassToolset,
} from "./effect.js";
export {
  PART,
  SURFACE_TOOL_LIMIT,
  TOOLS_KINDS,
  TOOLS_REFUSALS,
  TOOLS_SCHEMAS,
  type ToolsKind,
  type ToolsRefusalCode,
  callRejectedDraft,
  mcpConnectedDraft,
  mcpRefusedDraft,
} from "./kinds.js";
export {
  type ApprovalPreview,
  type IntakeContext,
  type ModelRepair,
  type ModelRepairRequest,
  NESTING_LIMIT,
  type PreparedCall,
  type PreparedRejected,
  type PreparedValid,
  type ProposedCall,
  type RejectedOutcome,
  countRepairs,
  intake,
  intakeNested,
  rejectedDraft,
  rejectionText,
  resolveName,
} from "./intake.js";
export { lintToolSchema } from "./lint.js";
export { type FinalOutputCheck, type OutputCheckDeps, createOutputCheck } from "./output.js";
export {
  DEFAULT_REPAIRS,
  REPAIR_RULES,
  REPAIR_RULE_SET,
  type RepairRule,
  type RepairStage,
  editDistance,
  schemaRepair,
  syntaxRepair,
} from "./repair.js";
export {
  fsRead,
  fsWrite,
  mcpCall,
  netFetch,
  requirementsFor,
  resolvePath,
} from "./requirements.js";
export {
  type StrictEchoCheck,
  type SurfaceRequest,
  type SurfaceTool,
  TOOLS_KNOBS,
  type ToolSurface,
  checkStrictEcho,
  compileSurface,
  lastSurface,
  mangle,
  readSurfaceArtifact,
  recordSurface,
  strictRepresentable,
  surfaceArtifact,
} from "./surface.js";
export { ARG_ERROR_LIMIT, type Validators, argErrors, jsonKind, validators } from "./validate.js";
