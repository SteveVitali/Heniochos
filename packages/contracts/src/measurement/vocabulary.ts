/**
 * The measurement records' closed vocabularies (SD-159; ADR-281; spec §11.2, Appendix D.2's
 * Amendment 1 item A-01). The not-scorable reasons are registry data: `outcome.not-scorable-reason@1`
 * as `reserved-values-amendment-1.csv` adopts it, restated here so its record has one schema, and a
 * test holds the two equal. No value or domain is added here.
 */

/** REQ-EVAL-100's scale kinds (E1:630). */
export const SCALE_KINDS = ["binary", "ordinal", "numeric", "categorical"] as const;
/** Which way a score improves; `unordered` is a categorical scale's only direction. */
export const SCORE_DIRECTIONS = ["higher", "lower", "unordered"] as const;
/** REQ-EVAL-106: how a validator handles not-scorable. No value passes it. */
export const NOT_SCORABLE_HANDLING = ["block", "retry", "escalate"] as const;

/** The registered domain id (A-01; the operator confirmed the spelling). */
export const NOT_SCORABLE_REASON_DOMAIN = "outcome.not-scorable-reason@1";
/**
 * The domain's 18 values, each qualified by its declaring note: K6:257's ten, whose cause is
 * recorded apart, and E3's eight reward-file reasons with the cause their source declares
 * (E3:463 instrument, E3:464 infrastructure). `verifier_timeout` occurs once per note, and the two
 * stay distinct records.
 */
export const NOT_SCORABLE_REASONS = [
  { value: "unsupported", qualifier: "K6" },
  { value: "inconclusive", qualifier: "K6" },
  { value: "evidence_stale", qualifier: "K6" },
  { value: "evidence_missing", qualifier: "K6" },
  { value: "evidence_incomplete", qualifier: "K6" },
  { value: "evidence_tampered", qualifier: "K6" },
  { value: "content_erased", qualifier: "K6" },
  { value: "scope_mismatch", qualifier: "K6" },
  { value: "oracle_unavailable", qualifier: "K6" },
  { value: "verifier_timeout", qualifier: "K6" },
  { value: "verifier_timeout", qualifier: "E3", cause: "instrument" },
  { value: "reward_missing", qualifier: "E3", cause: "instrument" },
  { value: "reward_invalid", qualifier: "E3", cause: "instrument" },
  { value: "reward_non_finite", qualifier: "E3", cause: "instrument" },
  { value: "reward_key_missing", qualifier: "E3", cause: "instrument" },
  { value: "stale_clear_failed", qualifier: "E3", cause: "instrument" },
  { value: "verifier_infrastructure", qualifier: "E3", cause: "infrastructure" },
  { value: "sandbox_unavailable", qualifier: "E3", cause: "infrastructure" },
] as const;

/**
 * The verifier contract (REQ-EVAL-304; E3:452–464; SD-162; T91): a reserved id, not a schema id, so
 * it is stated here as data, and its one C0 kind, the reward-file verifier.
 */
export const VERIFIER_CONTRACT = "heniochos/verifier@1";
export const VERIFIER_KINDS = ["reward-file"] as const;
