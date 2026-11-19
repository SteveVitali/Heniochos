/**
 * `@heniochos/contracts`: inert types, schemas, the public-API conventions every part follows and
 * the pure contract functions (spec §4.1; U1 Part U1-B and §3.5). No I/O and no import-time
 * effects: each module's top level only defines values. Later tickets add the plane subpaths of
 * `contractsSubpaths`, each from `src/<subpath>/index.ts` (ADR-012, ADR-022).
 */
export { type Issue, type Result, err, ok } from "./result.js";
export {
  type JsonObject,
  type JsonPrimitive,
  type JsonSchema,
  type JsonValue,
  checkIJson,
} from "./json.js";
export {
  ContractViolation,
  type ErrorCode,
  type ForeignCauseJson,
  HeniochosError,
  type HeniochosErrorJson,
  type HeniochosErrorOptions,
  type PartId,
  RefusedError,
  type Refusal,
  refusal,
  unwrap,
} from "./errors.js";
export {
  type AmbientDeps,
  type Clock,
  CONTRACTS_MAJOR,
  type IdSource,
  type RandomSource,
  ambient,
  randomIds,
  requireContractsMajor,
  requireSeams,
  systemClock,
  systemRandom,
  validateConfig,
} from "./factory.js";
export {
  type CallOptions,
  type CommonCallOptions,
  abortable,
  callSignal,
  settleOnAbort,
} from "./cancellation.js";
export { type ByteStream, type Closable, type EventStream, closable } from "./streams.js";
export {
  type DeprecationCode,
  type Diagnostic,
  type DiagnosticsCallback,
  emitDeprecation,
  report,
} from "./diagnostics.js";
export {
  type IdentifierKind,
  type IdentifierOrigin,
  identifierPatterns,
  isIdentifier,
  validateIdentifier,
} from "./identifiers.js";
export { type SchemaInput, normalizeSchema } from "./schema.js";
export { JSON_SCHEMA_2020_12, type Validate, isSchema2020, validator } from "./validator.js";
export type { StandardJSONSchemaV1, StandardSchemaV1, StandardTypedV1 } from "./standard-schema.js";
export { type CheckBounds, type CheckFailure, DEFAULT_CHECK_BOUNDS, check } from "./check.js";
export { MIN_KEY_BYTES, canonicalize, digest, keyedDigest } from "./canonical.js";
export {
  type CredentialSpan,
  FINGERPRINT_DOMAIN,
  type RegisteredFingerprints,
  credentialFingerprint,
  credentialPatterns,
  fakeCredential,
  findCredentials,
  matchFingerprint,
} from "./credentials.js";
export { type AppendTarget, type Id, type ScopedId, type StorageConnection } from "./identity.js";
export { type ContractsSubpath, contractsSubpaths, seamTypeHomes } from "./subpaths.js";
export { RESERVED_ATTRIBUTES, reserveAttributes } from "./envelope.js";
export {
  OUTCOME_KINDS,
  type OutcomeTally,
  RUN_OUTCOMES,
  isRunOutcome,
  tallyOutcomes,
} from "./outcomes.js";
export {
  admitAction,
  admitFeature,
  admitKind,
  admitMethod,
  admitReason,
  admitValue,
  checkKindName,
  kindMigrations,
  kindTable,
  partIds,
  registryEntries,
  valueEntries,
} from "./registry.js";
export { type GlossaryMode, glossary, glossaryModes } from "./glossary.js";
export {
  type MoneyBinary,
  type MoneyIn,
  type QuantityBinary,
  type QuantityComparison,
  type QuantityOf,
  RESOURCE_DIMENSIONS,
  type Value,
} from "./accounting.js";
export {
  ACCOUNTING_REFUSAL_CODES,
  ROUNDING_MODES,
  type RoundingMode,
  addDecimal,
  addMoney,
  checkDecimal,
  checkMoney,
  compareDecimal,
  compareMoney,
  convertMoney,
  divideDecimal,
  formatDecimal,
  multiplyDecimal,
  parseDecimal,
  roundDecimal,
  subtractDecimal,
  subtractMoney,
} from "./arithmetic.js";
export {
  addQuantity,
  compareQuantity,
  differenceCounts,
  foldValues,
  knownValue,
  missingValue,
  observeCount,
  subtractQuantity,
  sumCounts,
  sumMoney,
  unknownValue,
} from "./values.js";
export {
  TIMING_INTERVALS,
  type TimingInterval,
  type TimingIntervalKind,
  elapsedTotal,
  intervalDuration,
  timingOf,
} from "./timing.js";
export type {
  AccountRef,
  AuthSession,
  BeliefClaim,
  ChargeRef,
  CodeCell,
  Connection,
  ContentDigest,
  ContentRef,
  ControlRef,
  Conversation,
  CredentialPatternSet,
  Decimal,
  Digest,
  EventCorrelation,
  EventEnvelope,
  EventRef,
  EventScope,
  EventSeq,
  EvidenceOutcome,
  ExperimentCell,
  GlossaryForm,
  GlossaryTerm,
  Head,
  ImmutableRef,
  Instant,
  KindMigration,
  KindSpec,
  MaintenanceFenceReleasedBody,
  MaintenanceFenceTakenBody,
  MediaRef,
  MigrationStepAppliedBody,
  Money,
  MutationOutcome,
  OpenSubject,
  Ordinal,
  OriginBytes,
  OriginEvent,
  OutcomeRecord,
  ProducerRef,
  PromotionClaim,
  Quantity,
  ReadOnlyIndex,
  Reason,
  RecordRef,
  RecoveryRef,
  RegistryEntry,
  RequestCommitment,
  ReservedAttributes,
  ResourceDimension,
  RunClass,
  RunCreatedBody,
  RunIdentity,
  RunOutcome,
  RunParkedBody,
  RunRef,
  RunResumedBody,
  RunSuspendedBody,
  RunStartedBody,
  RunUnparkedBody,
  SchemaRef,
  Step,
  StoreScope,
  StreamRef,
  TerminalSubject,
  Trial,
  Turn,
  UInt,
  ValueEntry,
  WriterFence,
} from "./generated/types.js";
