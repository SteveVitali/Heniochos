/**
 * `testkit` (spec §4.4): EvidenceCell execution evidence and the per-part conformance kits, staged
 * S0–S6, that every part runs against the shared bare loop. The evidence model is here: the
 * vocabulary and `validateReport`, acceptance over it, the requirement-to-cell coverage join, routed
 * obligations and the `RoundOneExit` record. The bare loop and seam fakes, the stage runner, and the
 * fixtures and oracles land beside it.
 *
 * Its one graph dependency is `contracts` (a peer at the caret major). `contracts` never depends on
 * `testkit`, so its S0 stage runs from the testkit and CI side (ADR-045). Module evaluation stays
 * free of side effects (spec §2.4 invariant 5).
 */
export {
  type CommandInput,
  DETERMINISTIC_MODES,
  EVIDENCE_LAYERS,
  type EvidenceAttempt,
  type EvidenceCell,
  type EvidenceClocks,
  type EvidenceLayer,
  type EvidenceReport,
  type EvidenceTarget,
  MODES,
  type Mode,
  NOT_RUN,
  NOT_SCORABLE,
  type NotRun,
  REASON_CODE,
  type RedactedCommand,
  SAFETY_FAILURES,
  type SafetyFailure,
  TIME_BASES,
  type TimeBasis,
  type ValidateOptions,
  redactCommand,
  validateReport,
} from "./evidence.js";
export {
  type CellStatus,
  EXPORT_CLASSES,
  type ExportClass,
  type ExportResult,
  type FlakeRecord,
  type FoldOptions,
  type NonPass,
  type QuarantineRecord,
  RETAINED_KINDS,
  type ReportFold,
  type RerunAttempt,
  type RerunBudget,
  type RetainedArtifact,
  type RetainedKind,
  type RetentionPolicy,
  cellStatus,
  commandArtifact,
  exportArtifacts,
  foldReport,
  quarantineCell,
  rerunCell,
  retain,
  safetyFailure,
} from "./acceptance.js";
export {
  CELL_KINDS,
  type CellKind,
  type CoverageCounts,
  type CoverageGap,
  type CoverageGapCode,
  type CoverageReport,
  type CoverageRow,
  type FixtureCell,
  type GateName,
  INDEX_COLUMNS,
  type IndexRow,
  type LiveBinding,
  type LiveCell,
  NONE_GROUPS,
  type NoLiveStatement,
  type NoneGroup,
  type ObligationRecord,
  type ObligationStatus,
  type Readout,
  type RequiredEvidence,
  attachReadout,
  joinCoverage,
  obligationStatus,
  openObligation,
  parseHook,
  parseRequirementIndex,
} from "./coverage.js";
export { EXIT_STATUSES, type ExitPlatform, type ExitStatus, type PlatformLegs, type RoundOneExit, renderRoundOneExit, roundOneExit } from "./exit.js";
