// Shared fixtures for the T15 supply tests: T14's fictitious workspace, a registry key generated per
// test run (never committed), and the trusted policy with that key pinned in place of the registry's,
// under its own trusted digest. Readings and records are built at T14's synthetic instant. Nothing
// here reaches the network.
import { generateKeyPairSync, sign } from "node:crypto";
import { jsonDigest } from "../lib/canonical.mjs";
import { COLLECTOR, bundleOf } from "../admission/collectors.mjs";
import { resolveClosure } from "../admission/closure.mjs";
import { admitDistribution } from "../admission/evaluate.mjs";
import { keyFingerprint, signedMessage } from "../admission/supply.mjs";
import { IDS } from "../admission/schemas.mjs";
import {
  AT,
  D,
  before,
  fixtureRoot,
  policy as trustedPolicy,
  reading,
} from "./admission-fixtures.mjs";

export { AT, D, before, fixtureRoot, reading };
export const SLSA = "https://slsa.dev/provenance/v1";
const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
export const KEY = publicKey.export({ format: "der", type: "spki" }).toString("hex");
export const KEYID = keyFingerprint(KEY);
export const signWith = (key, message) => sign("sha256", Buffer.from(message), key).toString("hex");

/** The trusted policy with the fixture key pinned, after `edit`, re-identified: { policy, digest }. */
export function fixturePolicy(edit = (rules) => rules) {
  const p = structuredClone(trustedPolicy());
  p.rules.supply.signatures.trustedKeys = [KEYID];
  p.rules = edit(p.rules);
  p.identity = { ...p.identity, digest: jsonDigest({ scope: p.scope, rules: p.rules }) };
  return { policy: p, digest: jsonDigest(p) };
}

export const closure = resolveClosure(fixtureRoot());
export const byName = (n) => closure.artifacts.find((a) => a.name === n);
export const DIRECT = closure.direct.map((d) => `npm:${d.name}@${d.version.split("(")[0]}`);
const base = {
  origin: "https://registry.npmjs.org",
  sourceDigest: D("0"),
  collectedAt: before(3_600_000),
  collector: COLLECTOR,
  error: null,
};
export const identity = (a) => ({
  repository: `https://example.invalid/${a.name}`,
  workflow: ".github/workflows/release.yml",
  builder: "https://example.invalid/builder",
});
export const statement = (a, x = {}) => ({
  predicateType: SLSA,
  subjectDigest: a.integrity,
  ...identity(a),
  ...x,
});
export const provenanceReading = (a, st = statement(a), x = {}) => ({
  schema: IDS.provenanceReading,
  artifact: a.id,
  basis: "origin-tls",
  ...base,
  statement: st,
  ...x,
});
export const signatureReading = (a, x = {}) => ({
  schema: IDS.signatureReading,
  artifact: a.id,
  integrity: a.integrity,
  ...base,
  signatures: [{ keyid: KEYID, sig: signWith(privateKey, signedMessage(a)) }],
  ...x,
});
export const keysReading = (x = {}) => ({
  schema: IDS.registryKeys,
  ...base,
  keys: [{ keyid: KEYID, publicKey: KEY, expiresAt: null }],
  ...x,
});
export const snapshot = (advisories = {}, x = {}) => ({
  schema: IDS.feedSnapshot,
  feed: "osv",
  ...base,
  origin: "https://api.osv.dev",
  entries: closure.artifacts
    .filter((a) => a.ecosystem === "npm")
    .map((a) => ({ artifact: a.id, advisories: advisories[a.id] ?? [] })),
  ...x,
});

/** Every reading of a complete, passing supply bundle: T14's publish readings, provenance for each direct dependency, signatures, keys and a clean snapshot. */
export const readings = () => [
  ...closure.artifacts.map((a) => reading(a, before(30 * 86_400_000))),
  ...closure.artifacts.filter((a) => DIRECT.includes(a.id)).map((a) => provenanceReading(a)),
  ...closure.artifacts.filter((a) => a.ecosystem === "npm").map((a) => signatureReading(a)),
  keysReading(),
  snapshot(),
];

/** A bundle of `edit(readings())` at AT for the fixture policy, naming `expectations` and `records` by digest. */
export function supplyBundle({
  edit = (r) => r,
  expectations = null,
  records = [],
  policyDigest = fixturePolicy().digest,
  evaluatedAt = AT,
} = {}) {
  return bundleOf({
    closure,
    readings: edit(readings()),
    policyDigest,
    evaluatedAt,
    expectationsDigest: expectations ? jsonDigest(expectations) : null,
    reviews: records.map(jsonDigest),
  });
}

/** Replaces the reading of `schema` for artifact `a` (or the closure-wide one when `a` is null) with `next` (dropped when null). */
export const swap = (schema, a, next) => (list) =>
  list.flatMap((r) =>
    r.schema === schema && (a == null || r.artifact === a.id) ? (next ? [next] : []) : [r],
  );

/** The supply admission of a bundle under the fixture policy (or `fp`), with the records it may cite. */
export const admitSupply = (b, { expectations = null, records = [], fp = fixturePolicy() } = {}) =>
  admitDistribution(b, fp.policy, {
    trustedPolicyDigest: fp.digest,
    reviews: records,
    expectations,
    supply: true,
  });

export const human = {
  reviewer: "a fixture reviewer",
  reviewedAt: before(7_200_000),
  interactive: true,
};
export const subject = (a, x = {}) => ({
  name: a.name,
  version: a.version,
  integrity: a.integrity,
  ...x,
});
export const waiver = (a, x = {}) => ({
  schema: IDS.provenanceAbsence,
  subject: subject(a),
  review: human,
  explanation: "published without provenance; reviewed",
  replacementPlan: "adopt the release that ships provenance",
  ...x,
});
export const expectationsFor = (list) => ({
  schema: IDS.expectations,
  expectations: list
    .map((a) => ({ name: a.name, provenance: identity(a), fixedBy: a.id }))
    .sort((x, y) => (x.name < y.name ? -1 : 1)),
  supersedes: null,
});
