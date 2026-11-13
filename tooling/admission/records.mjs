// The Q-47 floor-exception record and the provenance-absence record, two distinct types (SD-012;
// REQ-DX-511, REQ-PLAT-210, REQ-PLAT-615; ADR-082). A floor exception binds one exact reviewed
// security-fix artifact; each missing binding is named. Pure and dependency-free.
import { EXACT_VERSION, IDS, INSTANT_PATTERN, INTEGRITY_PATTERN } from "./schemas.mjs";

const DIGEST = /^sha256:[0-9a-f]{64}$/;
const INSTANT = new RegExp(INSTANT_PATTERN);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const https = (v) => typeof v === "string" && /^https:\/\/\S+$/.test(v);
const exactSubject = (s) => text(s?.name) && EXACT_VERSION.test(s?.version ?? "") && new RegExp(INTEGRITY_PATTERN).test(s?.integrity ?? "");
const humanReview = (h) => text(h?.reviewer) && INSTANT.test(h?.reviewedAt ?? "") && h?.interactive === true;

/** Q-47's bindings: each is a predicate over a `security-floor-review@1` record. */
export const FLOOR_REVIEW_BINDINGS = {
  "exact-artifact": (r) => exactSubject(r.subject),
  "independent-advisory": (r) => text(r.independentAdvisory?.id) && https(r.independentAdvisory?.url),
  "release-notes": (r) => https(r.releaseNotes?.url),
  "integrity-and-signature": (r) => DIGEST.test(r.integrityEvidence ?? "") && DIGEST.test(r.registrySignatureEvidence ?? ""),
  "human-review": (r) => humanReview(r.humanInteractiveReview),
  "unchanged-provenance": (r) => DIGEST.test(r.unchangedProvenanceExpectations ?? "") && DIGEST.test(r.provenanceEvidence ?? ""),
  "capability-summary": (r) => DIGEST.test(r.capabilitySummaryDigest ?? ""),
  expiry: (r) => INSTANT.test(r.expiresAt ?? ""),
};

/** The bindings a floor exception lacks (empty when complete); a record of another type lacks its type. */
export function checkFloorReview(r) {
  if (r?.schema !== IDS.floorReview) return ["record-type"];
  return Object.entries(FLOOR_REVIEW_BINDINGS).filter(([, ok]) => !ok(r)).map(([b]) => b);
}

/** The fields a provenance-absence decision lacks: the exact artifact, a human review, the explanation and the replacement plan. */
export function checkProvenanceAbsence(r) {
  if (r?.schema !== IDS.provenanceAbsence) return ["record-type"];
  const checks = { "exact-artifact": exactSubject(r.subject), "human-review": humanReview(r.review), explanation: text(r.explanation), "replacement-plan": text(r.replacementPlan) };
  return Object.entries(checks).filter(([, ok]) => !ok).map(([b]) => b);
}
