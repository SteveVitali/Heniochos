// Shared fixtures for the T14 admission tests: the fictitious workspace in fixtures/admission, with
// the real toolchain pins, targets, package graph and policy, and readings and bundles built at a
// synthetic instant. Nothing here reaches the network.
import { cpSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT, readJson } from "../lib/common.mjs";
import { POLICY_FILE, TRUSTED_POLICY_DIGEST } from "../admission/admit.mjs";
import { COLLECTOR, bundleOf } from "../admission/collectors.mjs";
import { IDS } from "../admission/schemas.mjs";
import { copyFromRepo, tempDir } from "./helpers.mjs";

export const FIXTURE = "tooling/test/fixtures/admission/workspace";
export const AT = "2001-02-03T04:05:06.000Z";
export const before = (msBefore) => new Date(Date.parse(AT) - msBefore).toISOString();
export const D = (c) => `sha256:${c.repeat(64)}`;
const DAY = 86_400_000;

/** A copy of the fictitious workspace with the real toolchain pins, targets and package graph. */
export function fixtureRoot() {
  const root = copyFromRepo(
    tempDir(),
    "tooling/toolchain/manifest.json",
    "tooling/pack/targets.json",
    "docs/2_canonical_spec_artifacts/package-graph.csv",
    POLICY_FILE,
  );
  cpSync(join(REPO_ROOT, FIXTURE), root, { recursive: true });
  return root;
}
export const policy = () => readJson(join(REPO_ROOT, POLICY_FILE));
export const reading = (a, publishedAt, x = {}) => ({
  schema: IDS.reading,
  artifact: a.id,
  integrity: a.integrity,
  publishedAt,
  createdAt: null,
  modifiedAt: null,
  basis: "origin-tls",
  origin: "https://registry.npmjs.org",
  sourceDigest: D("0"),
  collectedAt: before(3_600_000),
  collector: COLLECTOR,
  error: null,
  versions: [],
  ...x,
});
/** A bundle at AT where every artifact is 30 days old, except those `overrides` replace (id → readings). */
export function bundle(closure, overrides = {}, extra = {}) {
  const readings = closure.artifacts.flatMap(
    (a) => overrides[a.id] ?? [reading(a, before(30 * DAY))],
  );
  return bundleOf({
    closure,
    readings,
    policyDigest: TRUSTED_POLICY_DIGEST,
    evaluatedAt: AT,
    ...extra,
  });
}
