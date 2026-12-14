/**
 * `@heniochos/model`, its first slice (spec §6.1; K4 §3): everything that is pure data and pure
 * functions, before any backend. The Anthropic Messages dialect tables over the backend-neutral raw
 * facts (SD-081), usage from raw usage, pricing and the pre-call estimate (SD-082), capability checks
 * and the run's price and capability snapshots (SD-083), and the `model.call.*` payload builders
 * (SD-084). The model part is the sole writer of model attempts and of their usage and cost records.
 * T44 adds `createModelClient`, its stream normalization and dispatch gate over a backend plug-in point
 * (SD-085), the declared-knob registry (SD-087), the recorded-exchange format with its replay, recorder
 * and table cross-check (SD-088), and the scripted-response wrapper (SD-188); its Anthropic Messages
 * wire backend is `@heniochos/model/wire`. T45 adds the offline plan's C0 slice (`bindOfflinePlan`,
 * `offlineTransport`); the AI SDK backend is the `@heniochos/model-aisdk` satellite. T94m adds a request
 * body's pre-call estimate (ADR-328). No import has a side effect.
 */
export {
  ANTHROPIC_MESSAGES,
  type DialectTable,
  DIALECT_TABLES,
  type GatewayErrorTable,
  type MappedStop,
  type ModelDialect,
  type RawCallFacts,
  type RawFailure,
  type UsageContext,
  cacheMarkers,
  classifyError,
  dialectTable,
  mapStopReason,
  usageFromRaw,
} from "./dialects.js";
export {
  type PriceModifiers,
  type UnpricedReason,
  checkPriceTable,
  costDivergence,
  effectiveCost,
  estimate,
  priceCall,
  priceRecordDigest,
  priceTableDigest,
  selectPrice,
} from "./pricing.js";
export { type BodyEstimate, estimateBody } from "./body.js";
export {
  type BoundSnapshots,
  type CapabilityCheck,
  type CapabilityNeed,
  bindSnapshots,
  capabilitySnapshotDigest,
  checkNeeds,
  checkRequest,
} from "./capabilities.js";
export {
  type CompletedInput,
  type DeltaFrame,
  type FailedInput,
  MODEL_EVENT_SCHEMAS,
  type ModelKind,
  type RequestedInput,
  type StructuralArtifact,
  type TerminalRecord,
  abortedError,
  completedDraft,
  deltaFrame,
  failedDraft,
  requestedAssemblyDraft,
  requestedDraft,
  responseOf,
  structuralArtifact,
} from "./records.js";
export {
  type BackendContext,
  type BackendPart,
  type ModelBackend,
  NO_KNOBS,
  readProviderOptions,
} from "./backend.js";
export {
  type CallIdentity,
  type EndpointConfig,
  MODEL_EVENT_TYPES,
  type ModelClientConfig,
  type ModelClientDeps,
  TERMINAL_EVENT_TYPES,
  checkEventStream,
  createModelClient,
  parseToolArguments,
} from "./client.js";
export {
  CREDENTIAL_HEADERS,
  EXCHANGE_FORMAT,
  RECORDED_RESPONSE_HEADERS,
  type RecordedExchange,
  type ReplayFetch,
  type ReplayedRequest,
  type TableGaps,
  checkExchange,
  eventChunks,
  recordExchanges,
  replayExchanges,
  tableGaps,
} from "./exchange.js";
export {
  type ScriptModelOptions,
  type ScriptStep,
  scriptModelClient,
  scriptedToolCall,
} from "./scripted.js";
export {
  type AdmittedSnapshots,
  type OfflinePlan,
  type OfflineServing,
  bindOfflinePlan,
  offlineTransport,
} from "./offline.js";
export { withRequestChain } from "./assembly.js";
