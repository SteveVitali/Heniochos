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
  HEADLESS_FLOWS,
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
export { productionIdentity } from "./installation.js";
export { productionRun } from "./production.js";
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
export {
  CLI_REQUEST_SCHEMA,
  type CliFormat,
  type HeadlessInput,
  type HeadlessInvocation,
  type HeadlessRequest,
  INPUT_LIMIT_BYTES,
  formatOf,
  readInvocation,
} from "./headless-request.js";
export {
  CLI_RESULT_EXAMPLES,
  type CliResult,
  EXIT_TABLE,
  type ExitFacts,
  type ExitRow,
  OBSERVED,
  type Observed,
  type OperationSummary,
  type UsageSummary,
  type VerificationSummary,
  exitCodeOf,
  usageOf,
  verificationOf,
} from "./headless-exit.js";
export {
  CLI_OUTPUT_RECORD,
  CLI_OUTPUT_SCHEMA,
  type CliRecord,
  type CliRecordBody,
  type EventReference,
  OUTPUT_BOUNDS,
  OUTPUT_KINDS,
  type OutputWriters,
} from "./headless-output.js";
export { DRAIN_BUDGET_MS, type HeadlessIO, runHeadless } from "./headless.js";
export {
  type HeadlessBindings,
  type HeadlessConfiguration,
  type HeadlessEntry,
  type HeadlessPipe,
  type HeadlessProcess,
  runHeadlessProcess,
} from "./headless-entry.js";
export { PRESENTATION_CODES } from "./headless-gate.js";
export {
  PRESENTATION_DESTINATION,
  PRESENTATION_LIMIT_BYTES,
  type Presentation,
  createPresentation,
} from "./presentation.js";
export {
  type HeadlessStop,
  type HeadlessTrigger,
  type HeadlessTriggers,
} from "./headless-dispatch.js";
export {
  type ApprovalInput,
  type HeadlessApprovalSurface,
  NO_ELIGIBLE_MEDIATOR,
  approvalRecord,
  headlessApprovalSurface,
} from "./headless-approvals.js";
