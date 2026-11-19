// The offline wrapper and the one pure evaluator (SD-011, SD-012; REQ-PLAT-218, REQ-PLAT-219,
// REQ-ARCH-1105, REQ-PLAT-207, REQ-DX-510, REQ-DX-511, REQ-PLAT-210, REQ-PLAT-615; ADR-079, ADR-081,
// ADR-082). `evaluate(evidence, policy)` is S6's two-argument evaluator over T11's types
// (`verification-evidence@1`, `trust-policy/project@1` or `/extension@1`, `trust-verdict@1`). The
// wrapper checks the bundle and the trusted policy digest, then materializes release age from the
// bundle's explicit instant and its authenticated readings. T15 adds the supply layer (supply.mjs:
// provenance, signatures, malware and vulnerability feeds; ADR-084, ADR-085) to the same evaluation
// and the release gate (REQ-PLAT-220). Nothing here reads a clock, the network, the file system or
// the environment: every input is an argument.
import { FLOOR_SECONDS } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import { checkFloorReview } from "./records.mjs";
import { IDS, INSTANT_PATTERN, READING_IDS, SCHEMAS } from "./schemas.mjs";
import { assessSupply, checkSupplyInputs } from "./supply.mjs";

const INSTANT = new RegExp(INSTANT_PATTERN);
const BUNDLE_FIELDS = [
  "schema",
  "closure",
  "policyDigest",
  "evaluatedAt",
  "evidence",
  "expectationsDigest",
  "reviews",
  "collectorVersions",
];
const ms = (t) => Date.parse(t);
const iso = (n) => new Date(n).toISOString();
const schemaRef = (id) => ({ id, digest: jsonDigest(SCHEMAS[id]) });
const ref = (id, value) => ({ schema: schemaRef(id), digest: jsonDigest(value) });
const refused = (code, reason) => ({
  ok: false,
  error: { kind: "refused", code: `supply-chain/${code}`, reason },
});
const semver = (v) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split(".").map(Number) : null);
const newer = (x, y) => {
  const a = semver(x);
  const b = semver(y);
  return !!(a && b) && (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0;
};

/** S6's evaluator: every non-pass evidence item acts by the policy's `onFail` for its kind (default reject), and each subject needs every `required` kind. */
export function evaluate(evidence, policy) {
  const { required = [], onFail = {} } = policy?.rules ?? {};
  const reasons = [];
  const subjects = new Map();
  let verdict = "admit";
  for (const e of evidence) {
    const s = subjects.get(e.subject.digest) ?? { schema: e.subject.schema, kinds: new Set() };
    s.kinds.add(e.kind);
    subjects.set(e.subject.digest, s);
    const action = onFail[e.kind] ?? "reject";
    if (e.result === "pass" || action === "record") {
      continue;
    }
    reasons.push({
      code: `${e.kind}.${typeof e.details?.code === "string" ? e.details.code : e.result}`,
      schema: e.subject.schema,
    });
    verdict = action === "consent" && verdict !== "reject" ? "consent" : "reject";
  }
  for (const s of subjects.values()) {
    for (const k of required) {
      if (!s.kinds.has(k)) {
        reasons.push({ code: `${k}.missing`, schema: s.schema });
        verdict = "reject";
      }
    }
  }
  return { verdict, reasons };
}

/** One artifact's release age at instant `at`, from its readings, failing closed; a Q-47 exception applies only to its exact artifact. */
function releaseAge(a, readings, at, rules, bundle, reviews) {
  const out = (result, code, x = {}) => ({
    artifact: a.id,
    result,
    code,
    publishedAt: null,
    floorClearsAt: null,
    ageSeconds: null,
    exception: null,
    ...x,
  });
  if (!readings.length || readings.some((r) => r.error === "absent")) {
    return out("absent", "publish-instant-missing");
  }
  if (readings.some((r) => r.error === "over-bound")) {
    return out("fail", "collector-over-bound");
  }
  if (readings.some((r) => r.error)) {
    return out("unavailable", "registry-unavailable");
  }
  if (readings.some((r) => r.integrity !== a.integrity)) {
    return out("fail", "reading-digest-mismatch");
  }
  if (readings.some((r) => !(rules.acceptedBases ?? []).includes(r.basis))) {
    return out("fail", "publish-instant-unauthenticated");
  }
  if (readings.some((r) => r.publishedAt == null)) {
    return out("absent", "publish-instant-missing");
  }
  if (
    readings.some((r) =>
      [
        r.publishedAt,
        r.collectedAt,
        r.createdAt ?? r.publishedAt,
        r.modifiedAt ?? r.publishedAt,
      ].some((t) => !INSTANT.test(t) || Number.isNaN(ms(t))),
    )
  ) {
    return out("fail", "publish-instant-unknown");
  }
  if (readings.some((r) => ms(r.collectedAt) > at)) {
    return out("fail", "reading-after-instant");
  }
  const times = readings.map((r) => ms(r.publishedAt));
  const published = Math.max(...times);
  if (readings.some((r) => ms(r.publishedAt) > ms(r.collectedAt)) || published > at) {
    return out("fail", "publish-instant-future");
  }
  const tolerance = (rules.instantToleranceSeconds ?? 0) * 1000;
  if (
    published - Math.min(...times) > tolerance ||
    readings.some(
      (r) =>
        (r.createdAt && ms(r.createdAt) > ms(r.publishedAt)) ||
        (r.modifiedAt && ms(r.modifiedAt) < ms(r.publishedAt)),
    )
  ) {
    return out("fail", "publish-instant-conflicting");
  }
  const clears = published + rules.floorSeconds * 1000;
  const age = {
    publishedAt: iso(published),
    floorClearsAt: iso(clears),
    ageSeconds: Math.floor((at - published) / 1000),
  };
  if (at >= clears) {
    return out("pass", "floor-cleared", age);
  }
  const exception = reviews.find(
    (r) =>
      checkFloorReview(r).length === 0 &&
      r.subject.name === a.name &&
      r.subject.version === a.version &&
      r.subject.integrity === a.integrity &&
      bundle.reviews.includes(jsonDigest(r)) &&
      r.unchangedProvenanceExpectations === bundle.expectationsDigest &&
      at < ms(r.expiresAt) &&
      ms(r.expiresAt) <= clears,
  );
  return exception
    ? out("pass", "q47-exception", { ...age, exception: jsonDigest(exception) })
    : out("fail", "inside-release-age-floor", age);
}

/** Per-artifact release age, the newer versions still inside the floor, and the evidence they materialize to. */
export function assess(bundle, policy, reviews = []) {
  const at = ms(bundle.evaluatedAt);
  const rules = policy.rules;
  const floor = rules.floorSeconds * 1000;
  const artifacts = [];
  const newerInFloor = [];
  const evidence = [];
  for (const a of bundle.closure.artifacts) {
    const readings = bundle.evidence.filter((r) => r.schema === IDS.reading && r.artifact === a.id);
    const r = releaseAge(a, readings, at, rules, bundle, reviews);
    artifacts.push(r);
    const subject = ref(IDS.artifact, {
      ecosystem: a.ecosystem,
      name: a.name,
      version: a.version,
      integrity: a.integrity,
    });
    const latest = readings.reduce(
      (x, y) => (x == null || ms(y.collectedAt) > ms(x.collectedAt) ? y : x),
      null,
    );
    evidence.push({
      subject,
      kind: "release-age",
      result: r.result,
      source: latest ? ref(IDS.reading, latest) : ref(IDS.closure, bundle.closure),
      collectedAt:
        latest && INSTANT.test(latest.collectedAt) ? latest.collectedAt : bundle.evaluatedAt,
      details: {
        code: r.code,
        publishedAt: r.publishedAt,
        floorClearsAt: r.floorClearsAt,
        ageSeconds: r.ageSeconds,
        exception: r.exception,
      },
    });
    const review = r.exception && reviews.find((x) => jsonDigest(x) === r.exception);
    if (review) {
      evidence.push({
        subject,
        kind: "review",
        result: "pass",
        source: ref(IDS.floorReview, review),
        collectedAt: review.humanInteractiveReview.reviewedAt,
        details: { code: "q47-exception" },
      });
    }
    const seen = new Map();
    for (const v of readings.flatMap((x) => (Array.isArray(x.versions) ? x.versions : []))) {
      const t = INSTANT.test(v?.publishedAt ?? "") ? ms(v.publishedAt) : NaN;
      if (newer(v.version, a.version) && t <= at && at - t < floor && !(seen.get(v.version) >= t)) {
        seen.set(v.version, t);
      }
    }
    for (const [version, t] of [...seen].sort(([x], [y]) => (newer(x, y) ? 1 : -1))) {
      newerInFloor.push({
        artifact: a.id,
        version,
        publishedAt: iso(t),
        floorClearsAt: iso(t + floor),
      });
    }
  }
  return { artifacts, newerInFloor, evidence };
}

/** The materialization of an assessment: ready evidence, or an operational hold on unavailable or stale evidence (T15: of any kind). */
function materialized({ artifacts, evidence }, supply = null) {
  const held = [
    ...artifacts.map((r) => ({ ...r, kind: "release-age" })),
    ...(supply?.results ?? []),
  ].filter((r) => r.result === "unavailable" || r.result === "stale");
  return held.length
    ? {
        kind: "hold",
        reasons: held.map((r) => ({
          code: `${r.kind}.${r.code}`,
          schema: schemaRef(IDS.artifact),
        })),
      }
    : { kind: "ready", evidence: [...evidence, ...(supply?.evidence ?? [])] };
}
/** The supply layer applies when `opts.supply` forces it or the bundle carries supply readings (T15; ADR-084). */
const supplyApplies = (bundle, opts) =>
  !!opts.supply || bundle.evidence.some((r) => r.schema !== IDS.reading);
const supplyOf = (bundle, policy, reviews, assessed, opts) =>
  supplyApplies(bundle, opts)
    ? assessSupply(bundle, policy, {
        expectations: opts.expectations ?? null,
        reviews,
        publishedAt: new Map(assessed.artifacts.map((r) => [r.artifact, r.publishedAt])),
      })
    : null;
/** T11's `TrustWrapper.materialize` for a distribution bundle. */
export const materialize = (bundle, policy, reviews = [], opts = {}) => {
  const a = assess(bundle, policy, reviews);
  return materialized(a, supplyOf(bundle, policy, reviews, a, opts));
};

/** The bundle, the policy's scope and the trusted policy digest; a refusal when any fails. */
function checkInputs(scope, bundle, policy, trustedPolicyDigest) {
  if (
    bundle?.schema !== IDS.bundle ||
    BUNDLE_FIELDS.some((k) => !Object.hasOwn(bundle, k)) ||
    Object.keys(bundle).some((k) => !BUNDLE_FIELDS.includes(k))
  ) {
    return refused(
      "bundle-unrecognised",
      "the bundle is not a complete distribution-evidence@1 record with known fields only",
    );
  }
  if (
    !Array.isArray(bundle.closure?.artifacts) ||
    !Array.isArray(bundle.evidence) ||
    !Array.isArray(bundle.reviews)
  ) {
    return refused(
      "bundle-unrecognised",
      "the bundle's closure, evidence or reviews are not lists",
    );
  }
  // An evidence item of a schema this wrapper does not know is critical and unknown: refused, never skipped (REQ-PLAT-220).
  if (bundle.evidence.some((r) => !READING_IDS.includes(r?.schema))) {
    return refused("bundle-unrecognised", "an evidence item is of an unknown schema");
  }
  if (!INSTANT.test(bundle.evaluatedAt ?? "")) {
    return refused("instant-invalid", "the evaluation instant is not an RFC 3339 UTC instant");
  }
  if (policy?.scope !== scope) {
    return refused("policy-scope-mismatch", `this wrapper evaluates under a ${scope} policy only`);
  }
  if (jsonDigest(policy) !== trustedPolicyDigest) {
    return refused("policy-untrusted", "the policy's digest is not the trusted policy digest");
  }
  if (bundle.policyDigest !== trustedPolicyDigest) {
    return refused("bundle-policy-mismatch", "the bundle was collected for another policy");
  }
  if (policy.identity?.digest !== jsonDigest({ scope: policy.scope, rules: policy.rules })) {
    return refused("policy-identity-mismatch", "the policy's identity does not bind its rules");
  }
  if (
    !Number.isInteger(policy.rules?.floorSeconds) ||
    (scope === "project-distribution" && policy.rules.floorSeconds < FLOOR_SECONDS)
  ) {
    return refused("policy-floor-weakened", "the distribution floor is below 604800 seconds");
  }
  return null;
}

function admit(scope, bundle, policy, opts = {}) {
  const { trustedPolicyDigest, reviews = [], supersedes = null } = opts;
  const bad = checkInputs(scope, bundle, policy, trustedPolicyDigest);
  if (bad) {
    return bad;
  }
  const assessed = assess(bundle, policy, reviews);
  const { artifacts, newerInFloor } = assessed;
  const badSupply = supplyApplies(bundle, opts)
    ? checkSupplyInputs(bundle, policy, opts.expectations ?? null)
    : null;
  if (badSupply) {
    return badSupply;
  }
  const supply = supplyOf(bundle, policy, reviews, assessed, opts);
  const m = materialized(assessed, supply);
  const verdict = m.kind === "hold" ? null : evaluate(m.evidence, policy);
  return {
    ok: true,
    value: {
      materialization: m,
      verdict,
      admission: {
        schema: IDS.admission,
        closureDigest: jsonDigest(bundle.closure),
        policyDigest: trustedPolicyDigest,
        bundleDigest: jsonDigest(bundle),
        evaluatedAt: bundle.evaluatedAt,
        scope,
        decision: verdict?.verdict ?? "hold",
        reasons: [
          ...new Map(
            [...artifacts, ...(supply?.results ?? [])]
              .filter((r) => r.result !== "pass")
              .map((r) => [`${r.code} ${r.artifact}`, { code: r.code, artifact: r.artifact }]),
          ).values(),
        ],
        expectationsDigest: bundle.expectationsDigest,
        reviewRefs: [
          ...new Set([
            ...artifacts.map((r) => r.exception).filter(Boolean),
            ...(supply?.applied ?? []),
          ]),
        ].sort(),
        artifacts,
        newerInFloor,
        supersedes,
      },
      ...(supply ? { supply: { results: supply.results, expectations: supply.expectations } } : {}),
    },
  };
}

/** The distribution admission (L3's `evaluateDistribution`): the project policy only. */
export const admitDistribution = (bundle, policy, opts) =>
  admit("project-distribution", bundle, policy, opts);
/** A user-extension admission over the same engine: the operator's policy only, never the distribution's. */
export const admitExtension = (bundle, policy, opts) =>
  admit("operator-extension", bundle, policy, opts);

/**
 * The release gate (REQ-PLAT-220; ADR-086): the distribution admission with the supply layer always
 * applied, at the release instant `at`. Its outcome is `release-admitted` only on an admit; a refused
 * bundle (an unknown critical schema or field, an untrusted policy), evidence older than the policy's
 * bound or held as stale or unavailable, CI consent and a reject each give `release-blocked` with
 * that cause. There is no warning outcome.
 */
export function releaseGate(bundle, policy, { at, ...opts } = {}) {
  const blocked = (cause, x = {}) => ({ outcome: "release-blocked", cause, ...x });
  const r = admitDistribution(bundle, policy, { ...opts, supply: true });
  if (!r.ok) {
    return blocked("evidence-refused", { code: r.error.code });
  }
  const age = INSTANT.test(at ?? "") ? ms(at) - ms(bundle.evaluatedAt) : NaN;
  if (!(age >= 0 && age <= policy.rules.supply.release.maxEvidenceAgeSeconds * 1000)) {
    return blocked("evidence-stale", {
      code: "supply-chain/evidence-older-than-bound",
      admission: r.value.admission,
    });
  }
  const { decision, reasons } = r.value.admission;
  if (decision === "admit") {
    return { outcome: "release-admitted", cause: null, admission: r.value.admission };
  }
  const cause =
    decision === "consent" ? "ci-consent" : decision === "hold" ? "evidence-held" : "rejected";
  return blocked(cause, {
    reasons: decision === "hold" ? r.value.materialization.reasons : reasons,
    admission: r.value.admission,
  });
}
