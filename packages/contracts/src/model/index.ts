/**
 * `@heniochos/contracts/model`, C0 slice: the model seam and the model-plane records (SD-033,
 * SD-039; ADR-053, ADR-063; spec §4.1, §6.1; U1 §3.5; K4 §3.3–§3.7, X1 §6 and §8). `ModelClient`
 * with its request, its per-call options (separate from the common ones) and its normalized events;
 * `heniochos/stop@1`, the closed `heniochos/model-error@1` and the classified `ModelError`; the one
 * `UsageRecord` that serves model calls and hosted participants alike, `CostRecord`, pricing,
 * `CallEstimate` and the explicit per-model facts of `ModelCapabilities`. `model` implements and
 * produces them; `budget`, `trace` and the loop read them. T34 adds the canonical usage semantics over
 * them as pure functions (SD-065; ADR-146): normalization, provenance, the purpose domain, valuation
 * rules and request-parameter provenance. T35 adds the endpoint classes, the dialects and the
 * `model.call.failed` and `model.call.delta` bodies (SD-084; ADR-150); `model` builds the records.
 * T44 adds the credential handle and mode, the call's content port, and the response model on
 * `finish` (SD-085, SD-086; ADR-167, ADR-168). T54 adds the `tools.surface.recorded` body, beside the tool
 * declaration and `ToolObservability`, with the strict state and surface reason (SD-135; ADR-201).
 */
export type {
  CallContent,
  CredentialHandle,
  CredentialMode,
  DirectSecret,
  ModelCallOptions,
  ModelClient,
  ModelEvent,
} from "./seams.js";
export {
  DEFAULT_RETRYABLE_CLASSES,
  ENDPOINT_CLASSES,
  MODEL_DIALECTS,
  MODEL_ERROR_CLASSES,
  STOP_REASONS,
  USAGE_PURPOSES,
} from "./vocabulary.js";
export {
  type InputInclusion,
  type NormalizedInput,
  type RawInputUsage,
  type UsageBreakdown,
  type UsageCharge,
  type UsageProvenance,
  checkCost,
  checkPurpose,
  combineIterations,
  normalizeInput,
  purposeLines,
  usageBreakdown,
  usageCharge,
  usageProvenance,
} from "./usage.js";
export {
  type CallMetadata,
  type CallMetadataInput,
  callMetadata,
  callTiming,
  captureReceipt,
} from "./requests.js";
export type {
  CacheDirective,
  CallEstimate,
  CostRecord,
  ModelCallCompletedBody,
  ModelCallDeltaBody,
  ModelCallFailedBody,
  ModelCallParams,
  ModelCallRequestedBody,
  ModelCallRequestedBodyV2,
  ModelCallTiming,
  ModelCapabilities,
  ModelEndpoint,
  ModelError,
  ModelErrorClass,
  ModelRef,
  ModelRequest,
  PriceRecord,
  PriceTable,
  ReasoningBlock,
  StopReason,
  StrictState,
  SurfaceReason,
  ToolDeclaration,
  ToolObservability,
  ToolsSurfaceRecordedBody,
  UsagePurpose,
  UsageRecord,
} from "../generated/types.js";
