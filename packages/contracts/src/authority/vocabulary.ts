/**
 * The closed vocabularies of the authority seams (SD-035, SD-037; ADR-057, ADR-059), each spelled
 * once and read by the schema sources. `capability@2`, `sandbox.weaker-mode@1` and
 * `authority.basis@1` are adopted registry domains (spec Appendix D.2; S3 §3.3); the tests hold each
 * equal to the generated registry.
 */

/** `heniochos/capability@2` (S3 §3.3; XR-07): closed and versioned, so an unknown kind is denied. A new kind needs a new revision. */
export const CAPABILITY_KINDS = [
  "fs.read",
  "fs.write",
  "exec",
  "sandbox.weaken",
  "net.fetch",
  "net.connect",
  "net.search",
  "browser",
  "mcp.call",
  "model.call",
  "secret.use",
  "principal.ask",
  "spawn",
  "code.exec",
  "state.write",
  "budget.extend",
] as const;

/** `sandbox.weaker-mode@1`: each a named weakening that needs separately offered current authority. */
export const WEAKER_MODES = ["none", "network-direct", "write-outside-roots", "unix-socket", "nested-weaker"] as const;

/** X1's candidate capabilities (XR-07): each needs a new revision, and no existing grant implies one. */
export const CANDIDATE_CAPABILITIES = ["net.listen", "secret.use:selector-fill"] as const;

/** `authority.basis@1`: why a decision was reached. A basis never replaces the verdict or the authorization. */
export const DECISION_BASES = [
  "no-requirement",
  "grant",
  "default-ask",
  "default-deny",
  "no-approver",
  "floor",
  "forbid",
  "budget-exhausted",
  "fidelity",
  "approval",
  "deadline",
  "revalidated",
  "revalidation-failed",
  "monitor-fault",
  "unknown-kind",
] as const;

/** Who may answer an ask (S3 §3.5 `ApprovalClass`). */
export const APPROVAL_CLASSES = ["routine", "principal", "human-interactive"] as const;

/** X1 §4.1: an admission's lifecycle. `held` is operational state, never a trust verdict. */
export const ADMISSION_STATES = ["proposed", "held", "admitted", "superseded", "revoked", "quarantined"] as const;

/**
 * The placement refusals REQ-SEC-301 reserves (SD-051; ADR-108; S6 §3.6 `TrustIssue`), spelled
 * exactly: no admission that covers the placement, an installed digest that differs from the
 * admitted one, a revoked or quarantined admission, and an admission whose scope does not cover the
 * run. `compose` returns them as compile issues and never moves a placement instead. A later trust
 * code joins this list when its owner lands.
 */
export const TRUST_REFUSAL_CODES = ["trust/not_admitted", "trust/digest_mismatch", "trust/revoked", "trust/scope"] as const;

/** The approval family's schema and negotiated feature, exactly as adopted (spec §0.1 item 1). */
export const APPROVAL_REVISION = "heniochos/approval-continuation@4";
export const APPROVAL_FEATURE = "approvals/continuation@4";

/** Each approval event identity and the schema id of its exact body (`approval-event-overlays.csv`): ten overlays, no new identity. */
export const APPROVAL_EVENT_BODIES = {
  "authority.approval.resolved": "heniochos/approval-continuation/resolution-body@1",
  "authority.issuance.pending": "heniochos/approval-continuation/pending-issuance@1",
  "authority.issuance.issued": "heniochos/approval-continuation/issued@1",
  "authority.issuance.refused": "heniochos/approval-continuation/issuance-refusal@1",
  "authority.authorization.use_refused": "heniochos/approval-continuation/use-refusal-body@1",
  "authority.decision.recorded": "heniochos/approval-continuation/decision-body@1",
  "authority.grant.issued": "heniochos/approval-continuation/grant-issued-body@1",
  "effects.effect.dispatched": "heniochos/approval-continuation/dispatch-body@1",
  "approval.presence.consumed": "heniochos/approval-continuation/presence-consumed-body@1",
  "authority.grants.bound": "heniochos/approval-continuation/grants-bound-body-v4@1",
} as const;

/** The vocabularies a v4 grant-set header names (S3's `GrantSetView.vocabularies`); policy and floor are T30's. */
export const GRANT_SET_VOCABULARIES = { capability: "heniochos/capability@2", policy: "heniochos/policy@1", floor: "heniochos/floor@1" } as const;

/** The scopes an approval may offer (S3 §3.9 `offeredScopes`, §4.7 table): once, the run, or standing. */
export const APPROVAL_SCOPES = ["once", "run", "standing"] as const;

/**
 * Why a grant left the grant set (S3 §3.9 `authority.grant.revoked`; §3.10): revocation, expiry or use
 * exhaustion, and a run's own narrowing (S3 §5.4 drops grants, and every drop is recorded; ADR-133).
 */
export const REVOCATION_CAUSES = ["operator", "parent_revoked", "expired", "exhausted", "participant_fidelity", "self-narrowing"] as const;

/** The most grants one `authority.grant.revoked` names in its cascade (S7 §3.4: 256 entries per set); a longer cascade takes more records. */
export const GRANT_CASCADE_LIMIT = 256;

/** The two normative credential read-forbid lists (spec Appendix D.2), by name; each backend expands them. */
export const CREDENTIAL_LISTS = ["heniochos/credential-stores@1", "heniochos/credential-files@1"] as const;

/**
 * S5 §4.1's integrity levels (SD-038; ADR-076), from most to least trusted: `endorsed` means endorsed
 * for a bounded use, never true or privileged; `unknown` is the least trusted and suits no rule that
 * needs endorsement. A join takes the later of two positions.
 */
export const FLOW_INTEGRITY = ["endorsed", "untrusted", "unknown"] as const;
