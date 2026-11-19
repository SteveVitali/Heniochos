// The supply layer of the offline wrapper (T15; REQ-PLAT-211, REQ-PLAT-212; ADR-084, ADR-085): per
// artifact, at the bundle's explicit instant, it materializes provenance (direct dependencies, against
// the expectations in force), registry signatures (where the policy requires them, under pinned keys),
// and the malware and vulnerability verdicts of one feed snapshot, as T11 `verification-evidence@1`
// items for T14's one evaluator. Pure: no clock, network, file or environment; every input is an
// argument. A reviewed record applies only when the bundle references its digest and it names the
// exact artifact (and, for a vulnerability review, the exact closure).
import { createHash, createPublicKey, verify } from "node:crypto";
import { jsonDigest } from "../lib/canonical.mjs";
import { checkProvenanceAbsence, checkReconsent, checkVulnerabilityReview } from "./records.mjs";
import { IDS, INSTANT_PATTERN, SCHEMAS } from "./schemas.mjs";

const INSTANT = new RegExp(INSTANT_PATTERN);
const ms = (t) => Date.parse(t);
const FIELDS = ["repository", "workflow", "builder"];
const schemaRef = (id) => ({ id, digest: jsonDigest(SCHEMAS[id]) });
const ref = (id, value) => ({ schema: schemaRef(id), digest: jsonDigest(value) });
const refused = (code, reason) => ({
  ok: false,
  error: { kind: "refused", code: `supply-chain/${code}`, reason },
});
/** The registry's SRI form of a record's hex digest (`sha512:<hex>` to `sha512-<base64>`). */
export const sriOf = (integrity) =>
  `${integrity.split(":")[0]}-${Buffer.from(integrity.split(":")[1], "hex").toString("base64")}`;
/** A public key's SHA-256 fingerprint over its DER SubjectPublicKeyInfo, as a record digest. */
export const keyFingerprint = (keyHex) =>
  `sha256:${createHash("sha256").update(Buffer.from(keyHex, "hex")).digest("hex")}`;
/** The registry's signed message for an artifact (npm: `<name>@<version>:<integrity>`). */
export const signedMessage = (a) => `${a.name}@${a.version}:${sriOf(a.integrity)}`;
const verifies = (keyHex, message, sigHex) => {
  try {
    return verify(
      "sha256",
      Buffer.from(message),
      createPublicKey({ key: Buffer.from(keyHex, "hex"), format: "der", type: "spki" }),
      Buffer.from(sigHex, "hex"),
    );
  } catch {
    return false;
  }
};
const subjectOf = (a) =>
  ref(IDS.artifact, {
    ecosystem: a.ecosystem,
    name: a.name,
    version: a.version,
    integrity: a.integrity,
  });
const exact = (s, a) =>
  s?.name === a.name && s?.version === a.version && s?.integrity === a.integrity;

/** The supply inputs a bundle needs before its evidence is assessed; a refusal when any fails. */
export function checkSupplyInputs(bundle, policy, expectations) {
  const s = policy.rules?.supply;
  if (!s?.provenance || !s.signatures || !s.feed || !s.release) {
    return refused(
      "policy-supply-rules-missing",
      "the policy states no provenance, signature, feed or release rules",
    );
  }
  if (
    (expectations ? jsonDigest(expectations) : null) !== bundle.expectationsDigest ||
    (expectations && expectations.schema !== IDS.expectations)
  ) {
    return refused(
      "expectations-mismatch",
      "the expectations supplied are not the ones the bundle names",
    );
  }
  const at = ms(bundle.evaluatedAt);
  const supply = bundle.evidence.filter((r) => r.schema !== IDS.reading);
  if (supply.some((r) => !INSTANT.test(r.collectedAt ?? "") || ms(r.collectedAt) > at)) {
    return refused(
      "reading-after-instant",
      "a supply reading has no valid collection instant at or before the evaluation instant",
    );
  }
  for (const id of [IDS.registryKeys, IDS.feedSnapshot]) {
    if (supply.filter((r) => r.schema === id).length > 1) {
      return refused("supply-reading-duplicate", `the bundle holds more than one ${id} reading`);
    }
  }
  for (const id of [IDS.provenanceReading, IDS.signatureReading]) {
    if (
      new Set(supply.filter((r) => r.schema === id).map((r) => r.artifact)).size !==
      supply.filter((r) => r.schema === id).length
    ) {
      return refused("supply-reading-duplicate", `an artifact has more than one ${id} reading`);
    }
  }
  return null;
}

/** REQ-PLAT-211 for one direct dependency: verified expected provenance, or an exact-artifact absence waiver, and a re-consent for any downgrade. */
function provenance(a, r, expected, ctx) {
  const rules = ctx.rules.provenance;
  if (!r) {
    return { result: "absent", code: "provenance-evidence-missing" };
  }
  if (r.error === "unavailable" || r.error === "over-bound") {
    return { result: "unavailable", code: "provenance-unavailable", source: r };
  }
  const st = r.error === "absent" ? null : r.statement;
  if (
    st &&
    !(
      rules.acceptedBases.includes(r.basis) &&
      rules.predicateTypes.includes(st.predicateType) &&
      st.subjectDigest === a.integrity &&
      FIELDS.every((f) => typeof st[f] === "string" && st[f].length)
    )
  ) {
    return { result: "fail", code: "provenance-unverified", source: r };
  }
  const now = st ? Object.fromEntries(FIELDS.map((f) => [f, st[f]])) : null;
  const prior = expected?.provenance ?? null;
  // A missing attestation where one existed, or a different source, workflow or builder, is a downgrade (S6 REQ-SEC-306).
  const changes = prior
    ? FIELDS.filter((f) => (now?.[f] ?? null) !== prior[f]).map((f) => ({
        field: f,
        from: prior[f],
        to: now?.[f] ?? null,
      }))
    : [];
  const applied = [];
  if (changes.length) {
    const c = ctx.find(
      IDS.reconsent,
      (x) =>
        checkReconsent(x).length === 0 &&
        exact(x.subject, a) &&
        x.expectationsDigest === ctx.bundle.expectationsDigest &&
        jsonDigest(x.changes) === jsonDigest(changes),
    );
    if (!c) {
      return { result: "fail", code: "provenance-downgrade", source: r, details: { changes } };
    }
    applied.push(c);
  }
  if (!now) {
    const w = ctx.find(
      IDS.provenanceAbsence,
      (x) => checkProvenanceAbsence(x).length === 0 && exact(x.subject, a),
    );
    if (!w) {
      return { result: "fail", code: "provenance-absent", source: r };
    }
    applied.push(w);
  }
  const unchanged = prior ? "provenance-expected" : "provenance-fixed";
  const code = !now
    ? "provenance-absence-waived"
    : changes.length
      ? "provenance-reconsented"
      : unchanged;
  return {
    result: "pass",
    code,
    source: r,
    applied,
    fixed: { name: a.name, provenance: now, fixedBy: a.id },
  };
}

/** REQ-PLAT-212's signature rule for one artifact: a valid signature over its exact identity by a pinned, matching, unexpired registry key. */
function signature(a, r, keys, ctx) {
  if (!r) {
    return { result: "absent", code: "signature-evidence-missing" };
  }
  if (r.error === "absent") {
    return { result: "fail", code: "signature-missing", source: r };
  }
  if (r.error) {
    return { result: "unavailable", code: "signature-unavailable", source: r };
  }
  if (!keys || keys.error) {
    return { result: "unavailable", code: "registry-keys-unavailable", source: keys ?? r };
  }
  if (r.integrity !== a.integrity) {
    return { result: "fail", code: "signature-digest-mismatch", source: r };
  }
  if (!r.signatures.length) {
    return { result: "fail", code: "signature-missing", source: r };
  }
  const published = ctx.publishedAt.get(a.id);
  const good = r.signatures.some((s) =>
    keys.keys.some(
      (k) =>
        k.keyid === s.keyid &&
        ctx.rules.signatures.trustedKeys.includes(k.keyid) &&
        keyFingerprint(k.publicKey) === k.keyid &&
        (k.expiresAt == null || (published != null && ms(published) < ms(k.expiresAt))) &&
        verifies(k.publicKey, signedMessage(a), s.sig),
    ),
  );
  return good
    ? { result: "pass", code: "signature-verified", source: r }
    : { result: "fail", code: "signature-invalid", source: r };
}

/** REQ-PLAT-212's feed rules for one artifact: a fresh snapshot, no malware advisory, and every blocking vulnerability reviewed for this closure. */
function feed(a, f, ctx) {
  const rules = ctx.rules.feed;
  const scoped = a.categories.some((c) => rules.scope.includes(c));
  const entry = f?.entries.find((e) => e.artifact === a.id);
  // An outage, a stale snapshot or one that does not cover the artifact fails closed for both verdicts.
  // A collected feed that answers: stale past the age bound, or not covering the entry.
  const unusable = (feed) =>
    ctx.at - ms(feed.collectedAt) > rules.maxAgeSeconds * 1000
      ? { result: "stale", code: "feed-stale", source: feed }
      : !entry
        ? { result: "absent", code: "feed-not-covering", source: feed }
        : null;
  const bad = !f
    ? { result: "absent", code: "feed-evidence-missing" }
    : f.error
      ? { result: "unavailable", code: "feed-unavailable", source: f }
      : unusable(f);
  if (bad) {
    return { malware: bad, vulnerability: scoped ? bad : null };
  }
  const out = {};
  const mal = entry.advisories.filter((x) => x.id.startsWith("MAL-"));
  out.malware = mal.length
    ? {
        result: "fail",
        code: "malware-flagged",
        source: f,
        details: { advisories: mal.map((x) => x.id) },
      }
    : { result: "pass", code: "malware-clear", source: f };
  if (scoped) {
    const blocking = entry.advisories.filter(
      (x) =>
        !x.id.startsWith("MAL-") && rules.blockingSeverities.includes(x.severity.toUpperCase()),
    );
    const reviews = blocking.map((x) =>
      ctx.find(
        IDS.vulnerabilityReview,
        (v) =>
          checkVulnerabilityReview(v).length === 0 &&
          v.closureDigest === ctx.closureDigest &&
          v.artifact === a.id &&
          v.advisory === x.id &&
          ctx.at < ms(v.expiresAt),
      ),
    );
    const open = blocking.filter((_, i) => !reviews[i]).map((x) => x.id);
    out.vulnerability = open.length
      ? {
          result: "fail",
          code: "vulnerability-unreviewed",
          source: f,
          details: { advisories: open },
        }
      : {
          result: "pass",
          code: blocking.length ? "vulnerability-reviewed" : "vulnerability-clear",
          source: f,
          applied: reviews,
        };
  }
  return out;
}

/**
 * The supply assessment of a bundle: per-artifact results and the evidence they materialize to, the
 * reviewed records applied, and the next provenance expectations (null when unchanged). `publishedAt`
 * maps artifact ids to T14's governing publish instant; `reviews` are the records the bundle may reference.
 */
export function assessSupply(
  bundle,
  policy,
  { expectations = null, reviews = [], publishedAt = new Map() } = {},
) {
  const rules = policy.rules.supply;
  const of = (id) => bundle.evidence.filter((r) => r.schema === id);
  const ctx = {
    bundle,
    rules,
    publishedAt,
    at: ms(bundle.evaluatedAt),
    closureDigest: jsonDigest(bundle.closure),
    find: (schema, ok) =>
      reviews.find(
        (x) => x?.schema === schema && bundle.reviews.includes(jsonDigest(x)) && ok(x),
      ) ?? null,
  };
  const [keys] = of(IDS.registryKeys);
  const [snapshot] = of(IDS.feedSnapshot).filter((f) => f.feed === rules.feed.id);
  const direct = new Set(
    bundle.closure.direct
      .filter((d) => !d.version.startsWith("link:"))
      .map((d) => `npm:${d.name}@${d.version.split("(")[0]}`),
  );
  const results = [];
  const evidence = [];
  const applied = new Map();
  const fixed = [];
  const add = (a, kind, x) => {
    if (!x) {
      return;
    }
    results.push({ artifact: a.id, kind, result: x.result, code: x.code });
    const source = x.source ? ref(x.source.schema, x.source) : ref(IDS.closure, bundle.closure);
    evidence.push({
      subject: subjectOf(a),
      kind,
      result: x.result,
      source,
      collectedAt: x.source?.collectedAt ?? bundle.evaluatedAt,
      details: { code: x.code, ...x.details },
    });
    for (const r of (x.applied ?? []).filter(Boolean)) {
      applied.set(jsonDigest(r), r);
      evidence.push({
        subject: subjectOf(a),
        kind: "review",
        result: "pass",
        source: ref(r.schema, r),
        collectedAt: r.review.reviewedAt,
        details: { code: x.code },
      });
    }
  };
  for (const a of bundle.closure.artifacts) {
    if (direct.has(a.id)) {
      const p = provenance(
        a,
        of(IDS.provenanceReading).find((r) => r.artifact === a.id),
        (expectations?.expectations ?? []).find((e) => e.name === a.name),
        ctx,
      );
      add(a, "provenance", p);
      if (p.fixed) {
        fixed.push(p.fixed);
      }
    }
    if (rules.signatures.ecosystems.includes(a.ecosystem)) {
      add(
        a,
        "signature",
        signature(
          a,
          of(IDS.signatureReading).find((r) => r.artifact === a.id),
          keys,
          ctx,
        ),
      );
    }
    if (rules.feed.ecosystems.includes(a.ecosystem)) {
      const f = feed(a, snapshot, ctx);
      add(a, "malware", f.malware);
      add(a, "vulnerability", f.vulnerability);
    }
  }
  const prior = new Map((expectations?.expectations ?? []).map((e) => [e.name, e]));
  const changed = fixed.filter(
    (e) =>
      !prior.has(e.name) || jsonDigest(e.provenance) !== jsonDigest(prior.get(e.name).provenance),
  );
  for (const e of changed) {
    prior.set(e.name, e);
  }
  const next = changed.length
    ? {
        schema: IDS.expectations,
        expectations: [...prior.values()].sort((x, y) => (x.name < y.name ? -1 : 1)),
        supersedes: bundle.expectationsDigest,
      }
    : null;
  return { results, evidence, applied: [...applied.keys()].sort(), expectations: next };
}
