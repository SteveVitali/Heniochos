/**
 * `@heniochos/tools`: its C0 registry and surface compiler (T54; SD-135; ADR-201, ADR-202; K3 §3, §5,
 * §7.7), and its call pipeline (T68; SD-136 to SD-138; ADR-235 to ADR-237; K3 §4, §9.3): intake with the
 * named repairs, the typed rejections and outcomes, the final-output check, the concurrency planner,
 * the approval preview and the dispatch path a hand-rolled loop runs; and its C0 built-in coding tools
 * (T69; SD-139; ADR-238, ADR-239; K3 §4.7, §4.8, §6): `read`, `write`, `edit`, `glob`, `grep`, `shell`
 * and `submit` over the injected `ExecHandle`, the output budget with off-context handles, and the
 * stop kind from placement. It imports `@heniochos/contracts` only (REQ-KRN-405). The MCP client is `@heniochos/tools-mcp` (T82), whose admission mappings this registry honours.
 */
export {
  type McpListedTool,
  MCP_MAPPING_CLASSES,
  MCP_SERVER_ID,
  type McpMapping,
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
  BUILTIN_PROVIDER,
  BUILTIN_TOOLS,
  type BuiltinCall,
  type BuiltinContext,
  type BuiltinRun,
  type BuiltinTool,
  CODING_KNOBS,
  type CodingTools,
  type CodingToolsConfig,
  type CodingToolsDeps,
  codingTools,
  codingToolsWithOutput,
} from "./coding.js";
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
export {
  type Precondition,
  READ_MAX_BYTES,
  SEARCH_CAPS,
  applyEdits,
  sha256,
  workspacePath,
} from "./files.js";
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
  SHELL_PROGRAM,
  SHELL_TIMEOUT_MS,
  classifyShell,
  readOnlyForm,
  shellRequirement,
} from "./shell.js";
export {
  DEFAULT_OUTPUT_BUDGET,
  type HandlePage,
  type OutputBudget,
  type Presented,
  type SpillSeam,
  present,
  withinBudget,
} from "./spill.js";
export {
  TOOL_PLACEMENTS,
  type ToolPlacement,
  placementOf,
  stopKindOf,
  timeoutOutcome,
} from "./stop.js";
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
export { type AssembledTools, type ToolOutputStrategy, toolsFromAssembly } from "./assembly.js";
