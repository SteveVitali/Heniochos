/**
 * The egress part's typed refusals (SD-099; ADR-181). Every code is a `heniochos/refusal@1`
 * snake_case code, and codes another part already spells are reused exactly: T30's `policy_invalid`,
 * `widening_layer` and `layer_unknown`; the sandbox's `config_invalid` and `enforcement_unavailable`;
 * T40's `digest_mismatch`; and `feature_unavailable`, the code part of the reserved `engine/*` error
 * that T31 uses for a C1 feature. Each is permanent: a refused egress record does not change on retry,
 * except T59's `egress_unavailable` (S4 §4.10), which a broker restart can clear.
 */
import { type Refusal, refusal } from "@heniochos/contracts";

export const EGRESS_REFUSALS = Object.freeze({
  policy_invalid: "permanent",
  config_invalid: "permanent",
  widening_layer: "permanent",
  layer_unknown: "permanent",
  preset_unknown: "permanent",
  digest_mismatch: "permanent",
  feature_unavailable: "permanent",
  enforcement_unavailable: "permanent",
  egress_unavailable: "transient",
} as const);
export type EgressRefusalCode = keyof typeof EGRESS_REFUSALS;

/** Whether a refusal may succeed on retry: only `egress_unavailable`, and a code this table does not know reads as permanent. */
export const refusalClass = (r: Pick<Refusal, "code">): "transient" | "permanent" => (Object.hasOwn(EGRESS_REFUSALS, r.code) ? EGRESS_REFUSALS[r.code as EgressRefusalCode] : "permanent");

export const refuse = (code: EgressRefusalCode, reason: string, path: readonly (string | number)[] = []): Refusal => refusal(code, reason, path);

/** Freezes a record and everything in it. */
export const deepFreeze = <T>(v: T): T => (typeof v === "object" && v !== null ? (Object.values(v).forEach(deepFreeze), Object.freeze(v)) : v);
