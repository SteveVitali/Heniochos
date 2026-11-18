/**
 * `@heniochos/contracts/model`, C0 slice so far: the model-plane accounting and pricing records
 * (SD-033; ADR-053; U1 §3.5; K4 §3.5–§3.7, X1 §6). The one `UsageRecord` serves model calls and
 * hosted participants alike. `model` produces them, `budget` and `trace` read them; the
 * `ModelClient` seam joins this subpath with T12.
 */
export type { CallEstimate, CostRecord, ModelCapabilities, ModelRef, PriceRecord, PriceTable, UsagePurpose, UsageRecord } from "../generated/types.js";
