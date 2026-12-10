// The reference agent's public entry point (SD-166; REQ-DX-300). It is built only on `sdk`'s public
// entry point (Q-21 G1-3), and importing it does nothing.
export {
  type ReferenceBindings,
  type ReferenceConfig,
  type ReferenceConnection,
  type ReferenceEngine,
  createReferenceEngine,
} from "./engine.js";
export {
  type CommandNode,
  type DefinitionEntry,
  ROOT_COMMAND,
  commandAt,
  commandTree,
  definitionEntry,
} from "./commands.js";
export {
  FLOWS,
  VIEW_FLOWS,
  type FlowEntry,
  type FlowRegistration,
  type FlowTier,
  type FlowTierName,
  type FlowUnavailable,
  type GovernanceCall,
  type OperationDeclaration,
  flowIssues,
  flowUnavailable,
  registerFlows,
} from "./call-map.js";
export { type EngineHealth, type FlowHost, type FlowRequests, requestFlow } from "./flows.js";
export { type DiffEffect, type DiffPath, type DiffView, diffLines, diffView } from "./diff-view.js";
export {
  type EgressRow,
  type InstallRequest,
  type InstallSummary,
  type PresetRefused,
  type RunEnforcement,
  installLines,
  installSummary,
} from "./install-summary.js";
export {
  type ConversationState,
  type ConversationView,
  type LineageEntry,
  type ProbeView,
  type RunControl,
  conversationLines,
  conversationOfRecords,
  conversationView,
  listRuns,
} from "./conversation-view.js";
export { type PreflightInput, type PreflightReport, preflight } from "./preflight.js";
export {
  TARGET_DECLARATION,
  TARGET_DECLARATION_DIGEST,
  type TargetDeclaration,
  type TerminalCell,
} from "./target-manifest.js";
export {
  type Onboarded,
  type Onboarding,
  type OnboardingAnswers,
  type OnboardingRequest,
} from "./onboarding.js";
