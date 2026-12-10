// T95c AC4 (REQ-DX-309; ADR-373): the reference agent's release admission, with admission's own
// modules (ADR-079) and fixture bundles, never a fetch: the real lock's evidence is T106's.
// - **The exact closure** is built from the tree's lock and manifests at test time: `reference-agent`
//   and each workspace package its `dependencies` and `peerDependencies` reach (a `link:` followed to
//   its own importer by name, since the lock records the links under `devDependencies`), and every
//   third-party artifact those importers reach through `buildClosure`'s prod, optional and peer edges,
//   never a dev edge. `checkClosure` answers no finding over the whole record, and the release closure
//   equals the target manifest's dependency manifest by this test's own comparison, since
//   `checkClosure` reports a missing artifact but never an added one.
// - **The gate** is T15's `releaseGate` under `fixturePolicy()`: the committed policy with only its
//   pinned registry key replaced by the per-run fixture key, at its own digest. The same readings
//   re-bound to the unaltered committed policy at `TRUSTED_POLICY_DIGEST` are rejected for
//   `signature-invalid` alone, so the fixture key is trusted only inside this test.
// - **The terminal matrix:** the plain and headless paths on each advertised target; each
//   assistive-technology cell is listed and not claimed (OBS-U2-002), and a claimed one is refused.
// The target manifest is read from `reference-agent`'s source, never `dist/` (`//#test:tooling` builds
// only `contracts` and `testkit`), which its module allows by importing nothing.
// - **The mutants:** exactness weakened to a subset check, the matrix check removed, and, as reverted
//   edits of T15's evaluator, the pinned-key condition skipped and each policy-digest check skipped.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { jsonDigest } from "../lib/canonical.mjs";
import { REPO_ROOT, readJson } from "../lib/common.mjs";
import { TRUSTED_POLICY_DIGEST } from "../admission/admit.mjs";
import { buildClosure, checkClosure, readInputs } from "../admission/closure.mjs";
import { bundleOf } from "../admission/collectors.mjs";
import { releaseGate } from "../admission/evaluate.mjs";
import { AT, before, policy as committedPolicy } from "./admission-fixtures.mjs";
import {
  fixturePolicy,
  keysReading,
  provenanceReading,
  reading,
  signatureReading,
  snapshot,
} from "./supply-fixtures.mjs";

const SOURCE = join(REPO_ROOT, "packages/reference-agent/src/target-manifest.ts");
const { TARGET_DECLARATION } = await import(pathToFileURL(SOURCE).href);
const DAY = 86_400_000;
const AGENT = "@heniochos/reference-agent";

/** The reference agent's release closure in `inputs`: its workspace packages, its third-party artifacts and their closure record. */
function releaseClosure(inputs, whole) {
  const pathOf = new Map(Object.entries(inputs.importerManifests).map(([p, m]) => [m.name, p]));
  const workspace = new Set();
  const queue = [AGENT];
  while (queue.length) {
    const name = queue.shift();
    if (!workspace.has(name)) {
      workspace.add(name);
      const m = inputs.importerManifests[pathOf.get(name)];
      queue.push(
        ...[m.dependencies, m.peerDependencies]
          .flatMap((f) => Object.keys(f ?? {}))
          .filter((d) => pathOf.has(d)),
      );
    }
  }
  const importers = new Set([...workspace].map((n) => pathOf.get(n)));
  const from = new Set([...importers].map((p) => `importer:${p}`));
  const runtime = whole.edges.filter((e) => e.kind !== "dev");
  const ids = new Set();
  const reach = runtime.filter((e) => from.has(e.from));
  for (let e = reach.shift(); e; e = reach.shift()) {
    if (!ids.has(e.to)) {
      ids.add(e.to);
      reach.push(...runtime.filter((x) => x.from === e.to));
    }
  }
  const closure = {
    ...whole,
    artifacts: whole.artifacts.filter((a) => ids.has(a.id)),
    edges: runtime.filter((e) => (from.has(e.from) || ids.has(e.from)) && ids.has(e.to)),
    direct: whole.direct.filter((d) => importers.has(d.importer) && d.kind !== "devDependencies"),
  };
  return { workspace: [...workspace].sort(), closure };
}

/** A closure's dependency manifest, in the target manifest's form. */
const manifestOf = ({ workspace, closure }) => ({
  workspace,
  thirdParty: Object.fromEntries(closure.artifacts.map((a) => [a.id, a.integrity])),
});
/** Each difference between `candidate`'s dependency manifest and `declared`: exact, never a subset. */
function notExact(candidate, declared) {
  const c = manifestOf(candidate);
  const diff = (a, b) => a.filter((x) => !b.includes(x));
  const pairs = (o) => Object.entries(o).map(([id, integrity]) => `${id} ${integrity}`);
  return [
    ...diff(c.workspace, declared.workspace).map((x) => `added ${x}`),
    ...diff(declared.workspace, c.workspace).map((x) => `dropped ${x}`),
    ...diff(pairs(c.thirdParty), pairs(declared.thirdParty)).map((x) => `added ${x}`),
    ...diff(pairs(declared.thirdParty), pairs(c.thirdParty)).map((x) => `dropped ${x}`),
  ];
}

const TARGETS = readJson(join(REPO_ROOT, "tooling/pack/targets.json")).targets;
/** C0's terminal matrix: the plain and headless paths on each advertised target, and the assistive-technology cells, which C0 does not claim. */
const MATRIX = {
  supported: TARGETS.flatMap((t) => ["plain", "headless"].map((path) => `${path} ${t.id}`)),
  assistive: TARGETS.map((t) => `screen-reader ${t.id}`),
};
/** Each claimed cell the matrix does not support: one outside it, or an assistive-technology cell. */
const outsideMatrix = (terminal) =>
  terminal.claimed
    .map((c) => `${c.path} ${c.target}`)
    .filter((c) => !MATRIX.supported.includes(c) || MATRIX.assistive.includes(c));

/** The release admission: the exact closure and the terminal matrix, then T15's release gate over `bundle`. */
function admitRelease(candidate, declaration, bundle, policy, trustedPolicyDigest) {
  const differences = notExact(candidate, declaration.dependencies);
  if (differences.length > 0) {
    return { outcome: "release-blocked", cause: "closure-not-exact", differences };
  }
  const cells = outsideMatrix(declaration.terminal);
  if (cells.length > 0) {
    return { outcome: "release-blocked", cause: "terminal-matrix", cells };
  }
  return releaseGate(bundle, policy, { trustedPolicyDigest, at: AT });
}

/** A complete, passing fixture bundle over `closure`: publish readings outside the floor, provenance for each direct third-party package, a signature by the fixture key for each, the keys and a clean feed. */
function bundleFor(closure, policyDigest, published = () => before(30 * DAY)) {
  const direct = new Set(
    closure.direct
      .filter((d) => !d.version.startsWith("link:"))
      .map((d) => `npm:${d.name}@${d.version.split("(")[0]}`),
  );
  const npm = closure.artifacts.filter((a) => a.ecosystem === "npm");
  return bundleOf({
    closure,
    readings: [
      ...closure.artifacts.map((a) => reading(a, published(a))),
      ...closure.artifacts.filter((a) => direct.has(a.id)).map((a) => provenanceReading(a)),
      ...npm.map((a) => signatureReading(a)),
      keysReading(),
      snapshot({}, { entries: npm.map((a) => ({ artifact: a.id, advisories: [] })) }),
    ],
    policyDigest,
    evaluatedAt: AT,
  });
}

const inputs = readInputs(REPO_ROOT);
const whole = buildClosure(inputs);
const release = releaseClosure(inputs, whole);
const fp = fixturePolicy();

describe("the reference agent's release admission (T95c AC4, REQ-DX-309)", () => {
  it("builds the exact closure from the lock, checked clean and equal to the target manifest's", () => {
    expect(checkClosure(inputs, whole)).toEqual([]);
    expect(notExact(release, TARGET_DECLARATION.dependencies)).toEqual([]);
    expect(release.workspace).toHaveLength(23);
    expect(release.closure.artifacts.every((a) => a.ecosystem === "npm")).toBe(true);
    // The five direct third-party packages, each with its provenance reading in the bundle.
    expect(release.closure.direct.map((d) => d.name).sort()).toEqual([
      "@ai-sdk/anthropic",
      "@ai-sdk/provider",
      "@modelcontextprotocol/client",
      "typebox",
      "yaml",
    ]);
    // The target manifest is data in the package's source, importing nothing.
    expect(readFileSync(SOURCE, "utf8")).not.toMatch(/^\s*import\b/mu);
    expect(TARGET_DECLARATION.targets.advertised).toEqual(TARGETS);
  });

  it("admits the exact closure under the fixture policy, and the committed policy rejects the fixture key", () => {
    const admitted = admitRelease(
      release,
      TARGET_DECLARATION,
      bundleFor(release.closure, fp.digest),
      fp.policy,
      fp.digest,
    );
    expect(admitted).toMatchObject({ outcome: "release-admitted", cause: null });
    // The same readings re-bound to the unaltered committed policy at its trusted digest.
    expect(jsonDigest(committedPolicy())).toBe(TRUSTED_POLICY_DIGEST);
    const committed = admitRelease(
      release,
      TARGET_DECLARATION,
      bundleFor(release.closure, TRUSTED_POLICY_DIGEST),
      committedPolicy(),
      TRUSTED_POLICY_DIGEST,
    );
    expect(committed).toMatchObject({ outcome: "release-blocked", cause: "rejected" });
    const expected = release.closure.artifacts.map((a) => `signature-invalid ${a.id}`).sort();
    expect(committed.reasons.map((r) => `${r.code} ${r.artifact}`).sort()).toEqual(expected);
    // At that digest, the fixture policy is untrusted, and the fixture-bound bundle is another policy's.
    const refusedAt = (bundle, policy) =>
      admitRelease(release, TARGET_DECLARATION, bundle, policy, TRUSTED_POLICY_DIGEST);
    expect(refusedAt(bundleFor(release.closure, TRUSTED_POLICY_DIGEST), fp.policy)).toEqual({
      outcome: "release-blocked",
      cause: "evidence-refused",
      code: "supply-chain/policy-untrusted",
    });
    expect(refusedAt(bundleFor(release.closure, fp.digest), committedPolicy())).toEqual({
      outcome: "release-blocked",
      cause: "evidence-refused",
      code: "supply-chain/bundle-policy-mismatch",
    });
  });

  it("blocks a closure with one unadmitted package", () => {
    const [young] = release.closure.artifacts;
    const bundle = bundleFor(release.closure, fp.digest, (a) =>
      a.id === young.id ? before(DAY) : before(30 * DAY),
    );
    const r = admitRelease(release, TARGET_DECLARATION, bundle, fp.policy, fp.digest);
    expect(r).toMatchObject({ outcome: "release-blocked", cause: "rejected" });
    expect(r.reasons).toEqual([{ code: "inside-release-age-floor", artifact: young.id }]);
  });

  it("refuses a closure that is not the lock's, with a package added or dropped, as not exact", () => {
    const extra = whole.artifacts.find(
      (a) => a.ecosystem === "npm" && !release.closure.artifacts.includes(a),
    );
    const [first, ...rest] = release.closure.artifacts;
    const [, ...fewer] = release.workspace;
    for (const [candidate, difference] of [
      [
        {
          ...release,
          closure: { ...release.closure, artifacts: [...release.closure.artifacts, extra] },
        },
        `added ${extra.id} ${extra.integrity}`,
      ],
      [
        { ...release, closure: { ...release.closure, artifacts: rest } },
        `dropped ${first.id} ${first.integrity}`,
      ],
      [{ ...release, workspace: fewer }, `dropped ${release.workspace[0]}`],
    ]) {
      const bundle = bundleFor(candidate.closure, fp.digest);
      expect(admitRelease(candidate, TARGET_DECLARATION, bundle, fp.policy, fp.digest)).toEqual({
        outcome: "release-blocked",
        cause: "closure-not-exact",
        differences: [difference],
      });
    }
  });

  it("lists each assistive-technology cell unclaimed, and refuses a claimed cell outside the matrix or an assistive one", () => {
    const { terminal } = TARGET_DECLARATION;
    expect(terminal.unclaimed.map((c) => `${c.path} ${c.target}`)).toEqual(MATRIX.assistive);
    expect(outsideMatrix(terminal)).toEqual([]);
    const bundle = bundleFor(release.closure, fp.digest);
    for (const cell of [
      { path: "plain", target: "linux-x64-node24" },
      { path: "screen-reader", target: TARGETS[0].id },
    ]) {
      const claimed = { ...terminal, claimed: [...terminal.claimed, cell] };
      const declaration = { ...TARGET_DECLARATION, terminal: claimed };
      expect(admitRelease(release, declaration, bundle, fp.policy, fp.digest)).toEqual({
        outcome: "release-blocked",
        cause: "terminal-matrix",
        cells: [`${cell.path} ${cell.target}`],
      });
    }
  });
});
