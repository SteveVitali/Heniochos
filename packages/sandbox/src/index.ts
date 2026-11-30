/**
 * `@heniochos/sandbox`, the backend-neutral core, C0 slice (SD-090, SD-091, SD-093, SD-094, SD-189;
 * REQ-SEC-500, -501, -101, -107, -112, REQ-POS-503, -604, -605, -623, -811, REQ-ARCH-1005, -1203,
 * REQ-SCOPE-111, -310): `createSandbox` over T10's `ExecHandle` seam and the local slice of the
 * `SandboxProvider` interface; admission against each backend's capability record and a
 * per-dimension probe under the real profile; typed refusals, each transient or permanent; narrow-only
 * settings layers; the support statement and platform dispatch; the two credential path lists as
 * data; the `ExecHandle` crash and timeout seam; and the workspace manifest's C0 slice with its one
 * materialise effect through the `EffectGate` (SD-092; REQ-SEC-516, -517, -518). The macOS backend and its
 * process-group fence are the `./macos` subpath (T61; ADR-215), outside these modules; the Linux helper is a
 * satellite (T108, T109).
 */
export {
  CREDENTIAL_PATH_LISTS,
  type CredentialListId,
  type CredentialRoots,
  HENIOCHOS_STORES,
  matchesCredentialList,
} from "./credentials.js";
export {
  type ExecFault,
  type InjectedExecHandle,
  type InjectedFault,
  KILL_BOUNDARIES,
  injectExecFaults,
} from "./inject.js";
export {
  MATERIALIZE_SPEC,
  MATERIALIZE_TOOL,
  type MaterializeDeps,
  type MaterializeIntent,
  type MaterializeRequest,
  materializationKey,
  materializeWorkspace,
  rematerialize,
} from "./materialize.js";
export {
  SETTINGS_SCOPES,
  type SandboxSettings,
  type SettingsInput,
  type SettingsLayer,
  narrowProfile,
  resolveSettings,
} from "./layers.js";
export {
  type BackendPolicy,
  type DimensionProbe,
  type PlacementHandle,
  PROBE_DIMENSIONS,
  type ProbeDimension,
  type ProbeReport,
  type SandboxCreateRequest,
  type SandboxProvider,
  type SandboxSessionRef,
  capabilitiesDigest,
  checkBackend,
  checkProbe,
  checkProfile,
  profileDigest,
} from "./provider.js";
export { SANDBOX_RECORD_SCHEMAS, probeRecordedDraft, placementCreatedDraft } from "./records.js";
export {
  PREREQUISITES,
  type Prerequisite,
  SANDBOX_REASONS,
  SANDBOX_REFUSALS,
  type SandboxRefusalCode,
  refusalClass,
} from "./refusals.js";
export {
  type AdmitOptions,
  type FeatureAnswer,
  type OperatorBinding,
  SANDBOX_FEATURES,
  type Sandbox,
  type SandboxAdmission,
  type SandboxConfig,
  type SandboxDeps,
  type SandboxFact,
  type SandboxHandle,
  type SandboxRecorder,
  createSandbox,
} from "./sandbox.js";
export {
  type LegEvidence,
  type PlatformFacts,
  type PlatformSupport,
  type SupportStatement,
  dispatchPlatform,
  platformsClaimed,
  supportStatement,
} from "./support.js";
export {
  C0_ENTRY_KINDS,
  type LoadedWorkspace,
  type ReadForbid,
  type ScanOptions,
  WORKSPACE_LAYERS,
  WORKSPACE_MANIFEST_SCHEMA,
  type WorkspaceLayer,
  type WorkspaceScan,
  bindProfile,
  loadWorkspaceManifest,
  narrowWorkspace,
  scanWorkspace,
} from "./workspace.js";
