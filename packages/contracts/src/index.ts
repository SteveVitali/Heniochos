/**
 * `@heniochos/contracts`: inert types, schemas, the public-API conventions every part follows and
 * the pure contract functions (spec §4.1; U1 Part U1-B and §3.5). No I/O and no import-time
 * effects: each module's top level only defines values. Later tickets add the plane subpaths of
 * `contractsSubpaths`, each from `src/<subpath>/index.ts` (ADR-012, ADR-022).
 */
export { type Issue, type Result, err, ok } from "./result.js";
export { type JsonObject, type JsonPrimitive, type JsonSchema, type JsonValue, checkIJson } from "./json.js";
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
export { type CallOptions, abortable, callSignal, settleOnAbort } from "./cancellation.js";
export { type ByteStream, type Closable, type EventStream, closable } from "./streams.js";
export { type DeprecationCode, type Diagnostic, type DiagnosticsCallback, emitDeprecation, report } from "./diagnostics.js";
export { type IdentifierKind, type IdentifierOrigin, identifierPatterns, isIdentifier, validateIdentifier } from "./identifiers.js";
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
export type {
  AuthSession,
  BeliefClaim,
  CodeCell,
  Connection,
  ContentDigest,
  ContentRef,
  ControlRef,
  Conversation,
  CredentialPatternSet,
  Digest,
  EventRef,
  EventSeq,
  EvidenceOutcome,
  ExperimentCell,
  Head,
  ImmutableRef,
  Instant,
  MutationOutcome,
  OpenSubject,
  Ordinal,
  OriginBytes,
  OriginEvent,
  PromotionClaim,
  Quantity,
  ReadOnlyIndex,
  RecordRef,
  RecoveryRef,
  RequestCommitment,
  RunClass,
  RunIdentity,
  RunRef,
  SchemaRef,
  Step,
  StoreScope,
  StreamRef,
  TerminalSubject,
  Trial,
  Turn,
  WriterFence,
} from "./generated/types.js";
