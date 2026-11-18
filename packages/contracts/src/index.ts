/**
 * `@heniochos/contracts`: inert types, schemas and the public-API conventions every part follows
 * (spec §4.1; U1 Part U1-B). No I/O and no import-time effects: each module's top level only
 * defines values. Later tickets add per-plane subpaths (`./run`, `./engine`, `./compute`,
 * `./compose`, `./authority`), each from `src/<subpath>/index.ts` (ADR-012).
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
