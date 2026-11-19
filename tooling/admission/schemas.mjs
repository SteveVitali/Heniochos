// The supply-chain records (SD-010, SD-012; ADR-080, ADR-082): one JSON Schema 2020-12 document per
// record, by schema id. Data only and dependency-free. The audit-store check validates every
// committed record against its schema with T2's one engine (ADR-021); the frozen-lock gate, which
// runs before that engine can be built, fails closed on any field it does not recognise.
// At C0 the `supply_chain.*` kinds are not ledger events (OQ-07 #1): each kind's payload is the
// audit record named in SUPPLY_CHAIN_PAYLOADS, addressed by its content digest.
export const IDS = {
  artifact: "heniochos/supply-chain/artifact@1",
  closure: "heniochos/supply-chain/candidate-closure@1",
  reading: "heniochos/supply-chain/publish-reading@1",
  bundle: "heniochos/distribution-evidence@1",
  admission: "heniochos/supply-chain/dependency-admission@1",
  floorReview: "heniochos/supply-chain/security-floor-review@1",
  provenanceAbsence: "heniochos/supply-chain/provenance-absence@1",
  // T15 (ADR-084, ADR-085): the supply readings a bundle carries beside the publish readings, and
  // the reviewed records the supply layer applies.
  provenanceReading: "heniochos/supply-chain/provenance-reading@1",
  signatureReading: "heniochos/supply-chain/signature-reading@1",
  registryKeys: "heniochos/supply-chain/registry-keys@1",
  feedSnapshot: "heniochos/supply-chain/feed-snapshot@1",
  expectations: "heniochos/supply-chain/provenance-expectations@1",
  reconsent: "heniochos/supply-chain/provenance-reconsent@1",
  vulnerabilityReview: "heniochos/supply-chain/vulnerability-review@1",
  // T16 (SD-014; ADR-090, ADR-091): licence classification, the scoped licence review, the notices
  // bound to a packed artifact and the copied-source ledger.
  licenceSubject: "heniochos/supply-chain/licence-subject@1",
  licenceDecision: "heniochos/supply-chain/licence-decision@1",
  licenceReview: "heniochos/supply-chain/licence-review@1",
  noticeBinding: "heniochos/supply-chain/notice-binding@1",
  copiedSourceLedger: "heniochos/supply-chain/copied-source-ledger@1",
};
/** The reading kinds a `distribution-evidence@1` bundle's `evidence` list may carry; any other schema is refused (REQ-PLAT-220). */
export const READING_IDS = [
  IDS.reading,
  IDS.provenanceReading,
  IDS.signatureReading,
  IDS.registryKeys,
  IDS.feedSnapshot,
];
export const SUPPLY_CHAIN_PAYLOADS = {
  "supply_chain.candidate.resolved": IDS.closure,
  "supply_chain.evaluation.completed": IDS.bundle,
  "supply_chain.admission.recorded": IDS.admission,
  "supply_chain.licence.classified": IDS.licenceDecision,
  "supply_chain.review.recorded": IDS.licenceReview,
};
export const CATEGORIES = ["runtime", "build", "dev", "optional", "peer", "native", "config"];
export const BASES = ["origin-tls", "transparency-log"];
/** L3 §3.1's distribution scopes and §3.2's obligation kinds (SD-014). */
export const DISTRIBUTION_SCOPES = [
  "runtime",
  "optional-satellite",
  "build-only",
  "external-peer",
  "test-fixture",
  "copied-source",
];
export const OBLIGATIONS = ["notice", "attribution", "modifications", "source", "relink", "other"];

const DIGEST_PATTERN = "^sha256:[0-9a-f]{64}$";
export const INSTANT_PATTERN = "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{1,9})?Z$";
/** Records hold digests as lower-case hex only, never an SRI's base64 (ADR-080): base64 chance-matches the confidentiality terms. */
export const INTEGRITY_PATTERN = "^(sha512:[0-9a-f]{128}|sha256:[0-9a-f]{64})$";
export const EXACT_VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

const obj = (properties, optional = []) => ({
  type: "object",
  required: Object.keys(properties).filter((k) => !optional.includes(k)),
  properties,
  additionalProperties: false,
});
const str = { type: "string", minLength: 1, maxLength: 4096 };
const digest = { type: "string", pattern: DIGEST_PATTERN };
const instant = { type: "string", pattern: INSTANT_PATTERN };
const integrity = { type: "string", pattern: INTEGRITY_PATTERN };
const nullable = (s) => ({ anyOf: [s, { type: "null" }] });
const list = (items, o = {}) => ({ type: "array", items, ...o });
const oneOf = (values) => ({ enum: values });
const https = { type: "string", pattern: "^https://[^\\s]+$", maxLength: 2048 };
const tool = obj({ name: str, version: str });
const platform = obj({
  os: nullable(list(str)),
  cpu: nullable(list(str)),
  libc: nullable(list(str)),
});
const subject = obj({
  name: str,
  version: { type: "string", pattern: EXACT_VERSION.source },
  integrity,
});
const human = obj({ reviewer: str, reviewedAt: instant, interactive: { const: true } });
const attachments = list(
  obj({ name: str, mediaType: str, classification: oneOf(["public", "confidential"]), digest }),
);
const record = (id, properties, optional = []) => ({
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: id,
  ...obj({ schema: { const: id }, ...properties, attachments }, ["attachments", ...optional]),
});

const artifact = obj({
  id: str,
  ecosystem: oneOf(["npm", "toolchain"]),
  name: str,
  version: str,
  integrity: nullable(integrity),
  categories: list(oneOf(CATEGORIES), { uniqueItems: true }),
  platform: nullable(platform),
  targets: list(str, { uniqueItems: true }),
});
const closureProps = {
  lockDigest: digest,
  resolver: obj({
    name: { const: "pnpm" },
    version: str,
    integrity: nullable(integrity),
    floorMinutes: nullable({ type: "integer" }),
  }),
  targets: list(obj({ id: str, os: str, cpu: str })),
  artifacts: list(artifact),
  edges: list(obj({ from: str, to: str, kind: oneOf(["prod", "dev", "optional", "peer"]) })),
  direct: list(
    obj({
      importer: str,
      name: str,
      specifier: str,
      version: str,
      kind: oneOf([
        "dependencies",
        "devDependencies",
        "optionalDependencies",
        "configDependencies",
      ]),
    }),
  ),
  selectedExtras: list(str),
};
const reading = obj({
  schema: { const: IDS.reading },
  artifact: str,
  integrity: nullable(integrity),
  publishedAt: nullable(str),
  createdAt: nullable(str),
  modifiedAt: nullable(str),
  basis: str,
  origin: str,
  sourceDigest: nullable(digest),
  collectedAt: instant,
  collector: tool,
  error: nullable(oneOf(["absent", "unavailable", "over-bound"])),
  versions: list(obj({ version: str, publishedAt: str })),
});
const hex = (max) => ({ type: "string", pattern: "^([0-9a-f]{2})+$", maxLength: max });
const collected = {
  origin: str,
  sourceDigest: nullable(digest),
  collectedAt: instant,
  collector: tool,
  error: nullable(oneOf(["absent", "unavailable", "over-bound"])),
};
const identity = obj({ repository: str, workflow: str, builder: str });
const supplyReadings = {
  [IDS.provenanceReading]: obj({
    schema: { const: IDS.provenanceReading },
    artifact: str,
    basis: str,
    ...collected,
    statement: nullable(
      obj({
        predicateType: str,
        subjectDigest: nullable(integrity),
        repository: nullable(str),
        workflow: nullable(str),
        builder: nullable(str),
      }),
    ),
  }),
  [IDS.signatureReading]: obj({
    schema: { const: IDS.signatureReading },
    artifact: str,
    integrity: nullable(integrity),
    ...collected,
    signatures: list(obj({ keyid: digest, sig: hex(512) })),
  }),
  [IDS.registryKeys]: obj({
    schema: { const: IDS.registryKeys },
    ...collected,
    keys: list(obj({ keyid: digest, publicKey: hex(1024), expiresAt: nullable(instant) })),
  }),
  [IDS.feedSnapshot]: obj({
    schema: { const: IDS.feedSnapshot },
    feed: str,
    ...collected,
    entries: list(obj({ artifact: str, advisories: list(obj({ id: str, severity: str })) })),
  }),
};
const artifactResult = obj({
  artifact: str,
  result: oneOf(["pass", "fail", "absent", "stale", "unavailable"]),
  code: str,
  publishedAt: nullable(instant),
  floorClearsAt: nullable(instant),
  ageSeconds: nullable({ type: "integer" }),
  exception: nullable(digest),
});

export const SCHEMAS = {
  [IDS.artifact]: {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: IDS.artifact,
    ...obj({
      ecosystem: oneOf(["npm", "toolchain"]),
      name: str,
      version: str,
      integrity: nullable(integrity),
    }),
  },
  [IDS.closure]: record(IDS.closure, closureProps),
  [IDS.reading]: {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: IDS.reading,
    ...reading,
  },
  [IDS.bundle]: record(IDS.bundle, {
    closure: obj({ schema: { const: IDS.closure }, ...closureProps }),
    policyDigest: digest,
    evaluatedAt: instant,
    evidence: list({ anyOf: [reading, ...Object.values(supplyReadings)] }),
    expectationsDigest: nullable(digest),
    reviews: list(digest),
    collectorVersions: list(tool),
  }),
  ...Object.fromEntries(
    Object.entries(supplyReadings).map(([id, s]) => [
      id,
      { $schema: "https://json-schema.org/draft/2020-12/schema", $id: id, ...s },
    ]),
  ),
  [IDS.expectations]: record(IDS.expectations, {
    expectations: list(obj({ name: str, provenance: nullable(identity), fixedBy: str })),
    supersedes: nullable(digest),
  }),
  [IDS.reconsent]: record(IDS.reconsent, {
    subject,
    expectationsDigest: digest,
    changes: list(obj({ field: str, from: nullable(str), to: nullable(str) }), { minItems: 1 }),
    review: human,
  }),
  [IDS.vulnerabilityReview]: record(IDS.vulnerabilityReview, {
    closureDigest: digest,
    artifact: str,
    advisory: str,
    decision: oneOf(["not-reachable", "mitigated"]),
    rationale: str,
    review: human,
    expiresAt: instant,
  }),
  [IDS.admission]: record(IDS.admission, {
    closureDigest: digest,
    policyDigest: digest,
    bundleDigest: digest,
    evaluatedAt: instant,
    scope: oneOf(["project-distribution", "operator-extension"]),
    decision: oneOf(["admit", "consent", "reject", "hold"]),
    reasons: list(obj({ code: str, artifact: nullable(str) })),
    expectationsDigest: nullable(digest),
    reviewRefs: list(digest),
    artifacts: list(artifactResult),
    newerInFloor: list(
      obj({ artifact: str, version: str, publishedAt: instant, floorClearsAt: instant }),
    ),
    supersedes: nullable(digest),
  }),
  [IDS.floorReview]: record(IDS.floorReview, {
    subject,
    independentAdvisory: obj({ id: str, url: https }),
    releaseNotes: obj({ url: https }),
    integrityEvidence: digest,
    registrySignatureEvidence: digest,
    humanInteractiveReview: human,
    unchangedProvenanceExpectations: digest,
    provenanceEvidence: digest,
    capabilitySummaryDigest: digest,
    expiresAt: instant,
  }),
  [IDS.provenanceAbsence]: record(IDS.provenanceAbsence, {
    subject,
    review: human,
    explanation: str,
    replacementPlan: str,
  }),
  ...licenceSchemas(),
};

function licenceSchemas() {
  const scope = oneOf(DISTRIBUTION_SCOPES);
  const obligations = list(oneOf(OBLIGATIONS), { uniqueItems: true });
  const hex64 = { type: "string", pattern: "^[0-9a-f]{64}$" };
  return {
    [IDS.licenceSubject]: record(IDS.licenceSubject, {
      identity: obj({
        name: str,
        version: str,
        digest: { anyOf: [digest, integrity] },
        target: nullable(str),
      }),
      scope,
      fileSetDigest: digest,
      declaredExpression: nullable(str),
      forgeExpression: nullable(str),
      observedTerms: list(obj({ path: str, digest, terms: nullable(str), code: nullable(str) })),
      notices: list(obj({ path: str, digest })),
      bundledSubjects: list(digest),
    }),
    [IDS.licenceDecision]: record(IDS.licenceDecision, {
      subject: digest,
      policyDigest: digest,
      verdict: oneOf(["allow", "review", "deny"]),
      code: str,
      expression: nullable(str),
      branchChoices: list(obj({ expression: str, selected: str, offeredBy: list(str) })),
      obligations,
      disagreements: list(
        obj({ source: oneOf(["forge", "manifest"]), reported: str, concluded: nullable(str) }),
      ),
      reasons: list(obj({ code: str, path: nullable(str) })),
      evidenceRefs: list(digest),
      reviewer: nullable(digest),
      artifactScope: scope,
    }),
    [IDS.licenceReview]: record(IDS.licenceReview, {
      subject: digest,
      artifactScope: scope,
      decision: oneOf(["allow", "deny"]),
      expression: str,
      obligations,
      rationale: str,
      review: human,
    }),
    [IDS.noticeBinding]: record(IDS.noticeBinding, {
      artifact: obj({ name: str, version: str, digest }),
      materials: list(
        obj({
          kind: oneOf(["licence", "notice", "attribution", "source", "relink"]),
          path: str,
          sha256: hex64,
          entry: nullable(str),
        }),
      ),
    }),
    [IDS.copiedSourceLedger]: record(IDS.copiedSourceLedger, {
      entries: list(
        obj({
          id: str,
          grant: str,
          review: nullable(digest),
          modifications: str,
          upstream: obj({
            repository: https,
            commit: nullable({ type: "string", pattern: "^[0-9a-f]{40}$" }),
            artifact: nullable(
              obj({
                name: str,
                version: { type: "string", pattern: EXACT_VERSION.source },
                integrity,
              }),
            ),
            path: str,
          }),
          notices: list(obj({ path: str, sha256: hex64 }), { minItems: 1 }),
          destination: obj({
            package: str,
            files: list(obj({ path: str, sha256: hex64 }), { minItems: 1 }),
            shipped: list(str),
          }),
        }),
      ),
    }),
  };
}
