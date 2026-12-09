/**
 * `@heniochos/sdk` (SD-164, SD-165; REQ-DX-110, REQ-KRN-231; spec §12.6, §12.1, §4.2; U1 P10; U2 §3.2;
 * K7 §5.8): the round-1 composition's re-exports and default compositions. It re-exports every C0
 * part and satellite of its `package-graph.csv` row, each entry point as one namespace that is that
 * entry point itself. It also exports the default compositions:
 * - the reference coding definition as data, with its `RunSettings`, debt records and overlays (T93);
 * - its verification binding and the conversation definition (T93a);
 * - the assembly code that compiles each shipped cell and builds the components filling each
 *   declared kind (T94);
 * - the custody and broker sidecar's starter, the placement table of the authority-bearing
 *   components, and the policy-file reader (T94a). The sidecar's executable entry is
 *   `child/sidecar.mjs`, outside `src/`;
 * - the `LiveCoreComposition` assembly, its start order through the deployment supervisor, the
 *   production host port and the macOS backend's per-run wiring (T94b).
 * The definitions and the assembly code live under `src/defaults/`. This entry point only re-exports,
 * so `sdk` adds no mechanism, and importing it does nothing.
 */
export * as contracts from "@heniochos/contracts";
export * as contractsAuthority from "@heniochos/contracts/authority";
export * as contractsCompose from "@heniochos/contracts/compose";
export * as contractsCompute from "@heniochos/contracts/compute";
export * as contractsCoordination from "@heniochos/contracts/coordination";
export * as contractsEngine from "@heniochos/contracts/engine";
export * as contractsHarness from "@heniochos/contracts/harness";
export * as contractsMeasurement from "@heniochos/contracts/measurement";
export * as contractsModel from "@heniochos/contracts/model";
export * as contractsRun from "@heniochos/contracts/run";
export * as authority from "@heniochos/authority";
export * as budget from "@heniochos/budget";
export * as compose from "@heniochos/compose";
export * as context from "@heniochos/context";
export * as deployment from "@heniochos/deployment";
export * as documentsYaml from "@heniochos/documents-yaml";
export * as effects from "@heniochos/effects";
export * as effectsReplay from "@heniochos/effects/replay";
export * as egress from "@heniochos/egress";
export * as evals from "@heniochos/evals";
export * as instructions from "@heniochos/instructions";
export * as kernel from "@heniochos/kernel";
export * as keystore from "@heniochos/keystore";
export * as ledger from "@heniochos/ledger";
export * as ledgerSqlite from "@heniochos/ledger/sqlite";
export * as model from "@heniochos/model";
export * as modelWire from "@heniochos/model/wire";
export * as modelAisdk from "@heniochos/model-aisdk";
export * as sandbox from "@heniochos/sandbox";
export * as sandboxMacos from "@heniochos/sandbox/macos";
export * as strategies from "@heniochos/strategies";
export * as tools from "@heniochos/tools";
export * as toolsMcp from "@heniochos/tools-mcp";
export * as verify from "@heniochos/verify";
export {
  type CompiledPlan,
  type DefinitionCompileOptions,
  type DefinitionFillers,
  type PublishedComponent,
  type PublishedDefinition,
  type ShippedCell,
  compileDefinition,
  compileShipped,
  definitionComponents,
} from "./defaults/assembly.js";
export {
  type ComposedRun,
  type ComposedRunCensus,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type ComposedRunSeams,
  startCensusRun,
  startComposedRun,
} from "./defaults/composed-run.js";
export { composedSweeper, resumeComposedRun } from "./defaults/composed-resume.js";
export type {
  LiveClient,
  LiveRunInputs,
  LiveRunLaunch,
  LiveRuns,
} from "./defaults/composed-engine.js";
export type { EvalRequest } from "./defaults/eval-path.js";
export type { ExportDestination } from "./defaults/engine-content.js";
export type { RestoreSources } from "./defaults/engine-governance.js";
export {
  type CompositionHost,
  type CompositionRoots,
  type HostReaders,
  type ImplementationDigests,
  compositionRoots,
  createCompositionHost,
} from "./defaults/host.js";
export {
  type LiveCoreComposition,
  type LiveCoreConfig,
  type LiveCoreDeps,
  createLiveCoreComposition,
} from "./defaults/live.js";
export {
  type DirectModelRoute,
  MODEL_ROUTE,
  type ModelRoute,
  type ModelRouteRequest,
  modelRoutePolicy,
} from "./defaults/model-route.js";
export type { LiveEngine, LiveStore } from "./defaults/roles.js";
export type { RunSandbox, RunSandboxRequest } from "./defaults/run-sandbox.js";
export type { ComposedToolPlane } from "./defaults/run-tools.js";
export { type ComposedRunView, inspectComposedRun } from "./defaults/run-views.js";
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
export { AUTHORITY_PLACEMENTS, type AuthorityPlacement } from "./defaults/placement.js";
export {
  type HostPolicies,
  type HostPolicyLayer,
  type PolicyFile,
  type PolicyFileDeps,
  type PolicyFileOptions,
  readPolicyFiles,
} from "./defaults/policy-files.js";
export {
  type CustodySidecar,
  type CustodySidecarOptions,
  type SidecarChannel,
  startCustodySidecar,
} from "./defaults/sidecar.js";
export {
  CODING_VALUES,
  COMPACTION_KNOBS,
  type CodingValues,
  U2_COMPACTION_VALUES,
} from "./defaults/values.js";
export { type CodingTaskFields, VERIFICATION_POLICIES, bindCodingTask } from "./defaults/task.js";
