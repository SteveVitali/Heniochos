/**
 * `@heniochos/contracts/compute`, C0 slice: the `ComputeFence` seam (SD-032; ADR-051; U1 §3.5 and
 * §5.9; X1 §5), which `sandbox` and `hosting` implement and recovery calls before acting on an
 * in-doubt effect after a takeover; and the `ExecHandle` seam with its capability record and the
 * spawn-environment contract with `PlacementCredentials` (SD-034, SD-176; ADR-054, ADR-055); and
 * the egress enforcer's per-mode enforcement report (SD-099; ADR-181) and the broker's four C0 record
 * bodies (SD-100; T59); and the secret broker's records and vocabularies (SD-101, SD-102; T60); and the workspace manifest
 * with its materialised record (SD-092; ADR-184, ADR-185); and the probe report with its dimension,
 * prerequisite and custody-target vocabularies (SD-090, SD-113; ADR-188); and the local fence's
 * `sandbox.fence.applied` body (SD-097; T61); and the `InteractiveExec` seam for long-lived
 * commands such as an MCP stdio server (T82; ADR-270).
 */
import type { CallOptions } from "../cancellation.js";
import type { FenceTarget, HolderGeneration, StopResult } from "../generated/types.js";

export type { FenceTarget, HolderGeneration } from "../generated/types.js";
export type {
  ExecHandle,
  ExecResult,
  InteractiveCommand,
  InteractiveExec,
  InteractiveStart,
  ReadFileResult,
  SpawnGuard,
  SpawnGuardContext,
  WriteFileResult,
} from "./seams.js";
export {
  CUSTODY_TARGETS,
  type CustodyTarget,
  PREREQUISITES,
  PROBE_DIMENSIONS,
  type Prerequisite,
  type ProbeDimension,
  SECRET_CLASSES,
  SECRET_CUSTODY_KINDS,
  SECRET_LIMITS,
  SECRET_NAME_PATTERN,
} from "./vocabulary.js";
export type {
  Command,
  CredentialBinding,
  DimensionProbe,
  EgressBrokerLifecycleBody,
  EgressEnforcementReport,
  EgressJournalGapBody,
  EgressPolicyLoadedBody,
  EgressRequestDecidedBody,
  ExecCompletion,
  ExecRequest,
  FileEntry,
  PlacementCredentials,
  ProbeReport,
  RunCustodyReport,
  SandboxCapabilities,
  SandboxFenceAppliedBody,
  SandboxProbeRecordedBody,
  SandboxSessionCreatedBody,
  SecretRef,
  SecretsBindingsBoundBody,
  SecretsBindingsBoundBodyV2,
  SecretsPlacementMintedBody,
  SecretsPlacementRevokedBody,
  SecretsReflectionScrubbedBody,
  SpawnEnvironment,
  SpawnEnvironmentRecord,
  SpawnGuardVerdict,
  WorkspaceManifest,
  WorkspaceMaterializedBody,
  WorkspacePath,
  WriteSet,
} from "../generated/types.js";

/**
 * Stops a previous holder generation's executions on the target's placements. A kill request or
 * its acknowledgement is not a stop: the result is `confirmed` only with observed `StopEvidence`,
 * `held` when a descendant or key holder is unaccounted for, and `unsupported` otherwise. Reaching
 * `target.deadline` ends the attempt; it never confirms a stop.
 */
export interface ComputeFence {
  stop(previous: HolderGeneration, target: FenceTarget, options?: CallOptions): Promise<StopResult>;
}
