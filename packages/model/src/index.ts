/**
 * `@heniochos/model`, its first slice (spec §6.1; K4 §3): everything that is pure data and pure
 * functions, before any backend. The Anthropic Messages dialect tables over the backend-neutral raw
 * facts (SD-081), usage from raw usage, pricing and the pre-call estimate (SD-082), capability checks
 * and the run's price and capability snapshots (SD-083), and the `model.call.*` payload builders
 * (SD-084). The model part is the sole writer of model attempts and of their usage and cost records.
 * `createModelClient` and the wire backend are T44's, the AI SDK backend T45's. No import has a side effect.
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
export { type BoundSnapshots, type CapabilityCheck, type CapabilityNeed, bindSnapshots, capabilitySnapshotDigest, checkNeeds, checkRequest } from "./capabilities.js";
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
  requestedDraft,
  structuralArtifact,
} from "./records.js";
