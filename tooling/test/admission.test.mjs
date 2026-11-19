// T14 AC1–AC6: the candidate closure, release age at the floor, newer in-floor versions, the pinned
// resolver, the Q-47 and provenance-absence records, and the offline wrapper over the one evaluator.
// Every input is a recorded fixture: the fictitious workspace in fixtures/admission and readings built
// here; no test reaches the network. Instants are synthetic.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { canonicalJson, jsonDigest } from "../lib/canonical.mjs";
import { TRUSTED_POLICY_DIGEST } from "../admission/admit.mjs";
import { buildClosure, checkClosure, readInputs } from "../admission/closure.mjs";
import {
  admitDistribution,
  admitExtension,
  evaluate,
  materialize,
} from "../admission/evaluate.mjs";
import {
  FLOOR_REVIEW_BINDINGS,
  checkFloorReview,
  checkProvenanceAbsence,
} from "../admission/records.mjs";
import { CATEGORIES, IDS, INTEGRITY_PATTERN } from "../admission/schemas.mjs";
import { AT, D, before, bundle, fixtureRoot, policy, reading } from "./admission-fixtures.mjs";
import { childEnv } from "./repo.mjs";

const DAY = 86_400_000;
const FLOOR = 604_800_000;
const admit = (b, opts = {}) =>
  admitDistribution(b, policy(), { trustedPolicyDigest: TRUSTED_POLICY_DIGEST, ...opts });
const resultOf = (r, id) => r.value.admission.artifacts.find((x) => x.artifact === id);

const closure = buildClosure(readInputs(fixtureRoot()));
const byName = (n) => closure.artifacts.find((a) => a.name === n);
const RUNTIME = byName("fixture-runtime");

describe("AC1 — the candidate closure (REQ-PLAT-206, REQ-DX-510)", () => {
  it("records every closure category, each artifact with its identity, digest and selecting targets", () => {
    const root = fixtureRoot();
    const inputs = readInputs(root);
    expect(checkClosure(inputs, closure)).toEqual([]);
    for (const c of CATEGORIES) {
      expect(
        closure.artifacts.some((a) => a.categories.includes(c)),
        c,
      ).toBe(true);
    }
    const cats = (n) => byName(n).categories;
    expect(cats("fixture-runtime")).toEqual(["runtime"]);
    expect(cats("fixture-transitive")).toEqual(["runtime"]);
    expect(cats("fixture-native-darwin-arm64")).toEqual(["native", "optional", "runtime"]);
    expect(cats("fixture-peer")).toEqual(["build", "dev", "peer"]);
    expect(cats("fixture-dev")).toEqual(["dev"]);
    expect(cats("fixture-config")).toEqual(["config"]);
    expect(closure.artifacts.find((a) => a.id === "toolchain:node@24.22.2").categories).toEqual([
      "build",
      "native",
    ]);
    for (const a of closure.artifacts) {
      expect(
        [a.id, a.name, a.version].every(Boolean) && new RegExp(INTEGRITY_PATTERN).test(a.integrity),
        a.id,
      ).toBe(true);
    }
    expect(canonicalJson(closure.artifacts)).not.toMatch(/sha(1|256|384|512)-/); // digests in hex only (ADR-080)
    // Target-specific: the advertised targets are darwin/arm64, so the linux glibc binary selects none.
    expect(byName("fixture-native-darwin-arm64").targets).toEqual(closure.targets.map((t) => t.id));
    expect(byName("fixture-native-linux-x64-gnu").targets).toEqual([]);
    expect(closure.edges).toContainEqual({
      from: "npm:fixture-transitive@1.2.0",
      to: "npm:fixture-native-linux-x64-gnu@1.0.0",
      kind: "optional",
    });
    expect(closure.edges).toContainEqual({
      from: "npm:fixture-build-tool@3.0.0",
      to: "npm:fixture-peer@1.1.0",
      kind: "peer",
    });
    expect(closure.direct.map((d) => `${d.importer} ${d.name} ${d.specifier}`)).toContain(
      ". fixture-config 1.0.0+sha512-4rZVAe1hXJu2CBGHm4SrZFxnAvqAJU4G41p2BGjZJPuhVaVlI+YjCLel8tLhw1bRATAaknxmAunyvNvkR3Tgcw==",
    );
  });

  it("fails completeness when a transitive optional or a config dependency is dropped", () => {
    const inputs = readInputs(fixtureRoot());
    for (const name of ["fixture-native-linux-x64-gnu", "fixture-config"]) {
      const dropped = { ...closure, artifacts: closure.artifacts.filter((a) => a.name !== name) };
      const codes = checkClosure(inputs, dropped).map((f) => f.code);
      expect(codes, name).toContain("closure-artifact-missing");
    }
    const lost = checkClosure(inputs, {
      ...closure,
      artifacts: closure.artifacts.filter((a) => a.name !== "fixture-native-linux-x64-gnu"),
    });
    expect(lost.find((f) => f.code === "closure-artifact-missing")).toMatchObject({
      path: "pnpm-lock.yaml",
      line: 41,
    });
  });

  it("fails an inexact direct pin, an artifact without a digest and an unreached lock entry", () => {
    const root = fixtureRoot();
    const lock = readFileSync(join(root, "pnpm-lock.yaml"), "utf8");
    writeFileSync(
      join(root, "pnpm-lock.yaml"),
      lock
        .replace("specifier: 2.0.0", "specifier: ^2.0.0")
        .replace(
          /fixture-dev@2\.0\.0:\n {4}resolution: \{integrity: [^}]+\}/,
          "fixture-dev@2.0.0:\n    resolution: {tarball: https://example.invalid/x.tgz}",
        ),
    );
    const inputs = readInputs(root);
    expect(
      checkClosure(inputs, buildClosure(inputs))
        .map((f) => f.code)
        .sort(),
    ).toEqual(["artifact-digest-missing", "direct-pin-not-exact"]);
    const stray = `\n  fixture-stray@9.9.9:\n    resolution: {integrity: sha512-${"A".repeat(86)}==}\n`;
    writeFileSync(
      join(root, "pnpm-lock.yaml"),
      `${lock}\n  fixture-stray@9.9.9: {}\n`.replace("packages:\n", `packages:\n${stray}`),
    );
    const strayInputs = readInputs(root);
    expect(checkClosure(strayInputs, buildClosure(strayInputs)).map((f) => f.code)).toEqual([
      "artifact-category-unknown",
    ]);
  });

  it("passes over the committed workspace", () => {
    const inputs = readInputs(REPO_ROOT);
    expect(checkClosure(inputs, buildClosure(inputs))).toEqual([]);
  });
});

describe("AC2 — authenticated release age at the floor (REQ-PLAT-207, REQ-ARCH-1105, REQ-DX-510)", () => {
  const one = (readings) => admit(bundle(closure, { [RUNTIME.id]: readings }));
  it("refuses an artifact 604799 s old and admits one 604800 s old, recording its floor-clear instant", () => {
    const young = one([reading(RUNTIME, before(FLOOR - 1000))]);
    expect(resultOf(young, RUNTIME.id)).toMatchObject({
      result: "fail",
      code: "inside-release-age-floor",
      ageSeconds: 604799,
      floorClearsAt: new Date(Date.parse(AT) + 1000).toISOString(),
    });
    expect(young.value.admission.decision).toBe("reject");
    const cleared = one([reading(RUNTIME, before(FLOOR))]);
    expect(resultOf(cleared, RUNTIME.id)).toMatchObject({
      result: "pass",
      code: "floor-cleared",
      ageSeconds: 604800,
      publishedAt: before(FLOOR),
      floorClearsAt: AT,
    });
    expect(cleared.value.admission.decision).toBe("admit");
    expect(cleared.value.admission.artifacts.every((r) => r.floorClearsAt && r.publishedAt)).toBe(
      true,
    );
  });

  it("fails closed on a missing, future, unknown, conflicting or unauthenticated instant", () => {
    const cases = {
      "publish-instant-missing": [
        [],
        [reading(RUNTIME, null)],
        [reading(RUNTIME, null, { error: "absent" })],
      ],
      "publish-instant-future": [
        [reading(RUNTIME, before(-1000))],
        [reading(RUNTIME, before(1000), { collectedAt: before(2000) })],
      ],
      "publish-instant-unknown": [
        [reading(RUNTIME, "last week")],
        [reading(RUNTIME, "2001-13-45T00:00:00Z")],
      ],
      "publish-instant-conflicting": [
        [reading(RUNTIME, before(30 * DAY)), reading(RUNTIME, before(30 * DAY - 301_000))],
        [reading(RUNTIME, before(30 * DAY), { createdAt: before(29 * DAY) })],
        [reading(RUNTIME, before(30 * DAY), { modifiedAt: before(31 * DAY) })],
      ],
      "publish-instant-unauthenticated": [
        [reading(RUNTIME, before(30 * DAY), { basis: "recorded" })],
      ],
      "reading-digest-mismatch": [
        [reading(RUNTIME, before(30 * DAY), { integrity: closure.artifacts[0].integrity })],
      ],
      "reading-after-instant": [[reading(RUNTIME, before(30 * DAY), { collectedAt: before(-1) })]],
    };
    for (const [code, variants] of Object.entries(cases)) {
      for (const readings of variants) {
        const r = one(readings);
        expect(resultOf(r, RUNTIME.id).code, code).toBe(code);
        expect(resultOf(r, RUNTIME.id).result).not.toBe("pass");
        expect(r.value.admission.decision).toBe("reject");
      }
    }
    // Two authenticated readings within the tolerance agree; the younger one governs.
    expect(
      resultOf(
        one([reading(RUNTIME, before(FLOOR + 200_000)), reading(RUNTIME, before(FLOOR + 400_000))]),
        RUNTIME.id,
      ),
    ).toMatchObject({ result: "pass", publishedAt: before(FLOOR + 200_000) });
  });

  it("holds, never admits, when the registry was unavailable", () => {
    const r = one([reading(RUNTIME, null, { error: "unavailable" })]);
    expect(r.value.admission.decision).toBe("hold");
    expect(r.value.materialization).toMatchObject({
      kind: "hold",
      reasons: [{ code: "release-age.registry-unavailable" }],
    });
  });

  it("keeps every dependency artifact under the gate: config, native optional, build and toolchain alike (REQ-PLAT-615)", () => {
    for (const a of [
      byName("fixture-config"),
      byName("fixture-native-linux-x64-gnu"),
      byName("fixture-build-tool"),
      closure.artifacts.find((x) => x.ecosystem === "toolchain"),
    ]) {
      const r = admit(bundle(closure, { [a.id]: [reading(a, before(DAY))] }));
      expect(resultOf(r, a.id).code, a.id).toBe("inside-release-age-floor");
      expect(r.value.admission.decision).toBe("reject");
    }
  });
});

describe("AC3 — a newer version inside the floor is reported, not adopted (REQ-ARCH-1105)", () => {
  it("reports the in-floor newer versions only and keeps the admitted version", () => {
    const versions = [
      { version: "1.0.1", publishedAt: before(DAY) },
      { version: "1.1.0", publishedAt: before(10 * DAY) },
      { version: "2.0.0-rc.1", publishedAt: before(DAY) },
      { version: "0.9.0", publishedAt: before(DAY) },
    ];
    const r = admit(
      bundle(closure, { [RUNTIME.id]: [reading(RUNTIME, before(30 * DAY), { versions })] }),
    );
    expect(r.value.admission.decision).toBe("admit");
    expect(r.value.admission.newerInFloor).toEqual([
      {
        artifact: RUNTIME.id,
        version: "1.0.1",
        publishedAt: before(DAY),
        floorClearsAt: new Date(Date.parse(before(DAY)) + FLOOR).toISOString(),
      },
    ]);
    expect(resultOf(r, RUNTIME.id)).toMatchObject({
      artifact: "npm:fixture-runtime@1.0.0",
      result: "pass",
    });
    expect(r.value.admission.closureDigest).toBe(jsonDigest(closure));
  });
});

describe("AC4 — the pinned resolver and its explicit floor (REQ-PLAT-208)", () => {
  it("records pnpm by exact version and verified digest, and fails an unpinned, unverified or implicit-floor resolver", () => {
    expect(closure.resolver).toMatchObject({
      name: "pnpm",
      version: "10.32.1",
      floorMinutes: 10080,
    });
    expect(closure.resolver.integrity).toMatch(/^sha512:[0-9a-f]{128}$/);
    const mutate = (file, edit) => {
      const root = fixtureRoot();
      writeFileSync(join(root, file), edit(readFileSync(join(root, file), "utf8")));
      const i = readInputs(root);
      return checkClosure(i, buildClosure(i)).map((f) => f.code);
    };
    expect(mutate("package.json", (t) => t.replace("pnpm@10.32.1", "pnpm@^10.32.1"))).toEqual([
      "package-manager-unpinned",
    ]);
    expect(mutate("package.json", (t) => t.replace("pnpm@10.32.1", "pnpm@10.32.2"))).toEqual([
      "package-manager-unverified",
    ]);
    expect(
      mutate("pnpm-workspace.yaml", (t) => t.replace("minimumReleaseAge: 10080\n", "")),
    ).toEqual(["resolver-floor-not-explicit"]);
    expect(
      mutate("pnpm-workspace.yaml", (t) =>
        t.replace("minimumReleaseAge: 10080", "minimumReleaseAge: 60"),
      ),
    ).toEqual(["resolver-floor-not-explicit"]);
  });
});

/** A complete Q-47 review of `a`, expiring at its floor-clear instant (published one day before AT). */
const floorReview = (a, x = {}) => ({
  schema: IDS.floorReview,
  subject: { name: a.name, version: a.version, integrity: a.integrity },
  independentAdvisory: { id: "FIXTURE-ADVISORY-1", url: "https://advisories.example.invalid/1" },
  releaseNotes: { url: "https://notes.example.invalid/1.0.0" },
  integrityEvidence: D("1"),
  registrySignatureEvidence: D("2"),
  humanInteractiveReview: {
    reviewer: "a fixture reviewer",
    reviewedAt: before(3_600_000),
    interactive: true,
  },
  unchangedProvenanceExpectations: D("3"),
  provenanceEvidence: D("4"),
  capabilitySummaryDigest: D("5"),
  expiresAt: new Date(Date.parse(before(DAY)) + FLOOR).toISOString(),
  ...x,
});

describe("AC5 — Q-47 floor exceptions and provenance-absence decisions (REQ-DX-511, REQ-PLAT-210, REQ-PLAT-615)", () => {
  const young = (a) => [reading(a, before(DAY))];
  const withReviews = (reviews, overrides = { [RUNTIME.id]: young(RUNTIME) }) =>
    admit(
      bundle(closure, overrides, { expectationsDigest: D("3"), reviews: reviews.map(jsonDigest) }),
      { reviews },
    );

  it("admits exactly the reviewed artifact and nothing else", () => {
    const review = floorReview(RUNTIME);
    expect(checkFloorReview(review)).toEqual([]);
    const r = withReviews([review]);
    expect(resultOf(r, RUNTIME.id)).toMatchObject({
      result: "pass",
      code: "q47-exception",
      exception: jsonDigest(review),
    });
    expect(r.value.admission).toMatchObject({
      decision: "admit",
      reviewRefs: [jsonDigest(review)],
    });
    expect(r.value.materialization.evidence.filter((e) => e.kind === "review")).toHaveLength(1);
    const dev = byName("fixture-dev");
    const both = withReviews([review], { [RUNTIME.id]: young(RUNTIME), [dev.id]: young(dev) });
    expect(both.value.admission.decision).toBe("reject");
    expect(resultOf(both, dev.id).code).toBe("inside-release-age-floor");
  });

  it("refuses an exception missing any one binding, or bound to another artifact, expiry or provenance", () => {
    const strip = {
      "exact-artifact": { subject: { name: RUNTIME.name, version: RUNTIME.version } },
      "independent-advisory": { independentAdvisory: { id: "X" } },
      "release-notes": { releaseNotes: {} },
      "integrity-and-signature": { registrySignatureEvidence: undefined },
      "human-review": {
        humanInteractiveReview: { reviewer: "x", reviewedAt: before(1), interactive: false },
      },
      "unchanged-provenance": { unchangedProvenanceExpectations: undefined },
      "capability-summary": { capabilitySummaryDigest: "none" },
      expiry: { expiresAt: "never" },
    };
    expect(Object.keys(strip).sort()).toEqual(Object.keys(FLOOR_REVIEW_BINDINGS).sort());
    for (const [binding, change] of Object.entries(strip)) {
      const review = JSON.parse(JSON.stringify(floorReview(RUNTIME, change)));
      expect(checkFloorReview(review), binding).toEqual([binding]);
      expect(resultOf(withReviews([review]), RUNTIME.id).code, binding).toBe(
        "inside-release-age-floor",
      );
    }
    const unapplied = [
      floorReview(RUNTIME, {
        subject: { name: RUNTIME.name, version: "1.0.1", integrity: RUNTIME.integrity },
      }),
      floorReview(RUNTIME, {
        subject: {
          name: RUNTIME.name,
          version: RUNTIME.version,
          integrity: byName("fixture-dev").integrity,
        },
      }),
      floorReview(RUNTIME, { expiresAt: AT }),
      floorReview(RUNTIME, {
        expiresAt: new Date(Date.parse(before(DAY)) + FLOOR + 1000).toISOString(),
      }),
      floorReview(RUNTIME, { unchangedProvenanceExpectations: D("9") }),
    ];
    for (const review of unapplied) {
      expect(resultOf(withReviews([review]), RUNTIME.id).code).toBe("inside-release-age-floor");
    }
    // A complete review the bundle does not reference is not evidence.
    const r = admit(
      bundle(closure, { [RUNTIME.id]: young(RUNTIME) }, { expectationsDigest: D("3") }),
      { reviews: [floorReview(RUNTIME)] },
    );
    expect(resultOf(r, RUNTIME.id).code).toBe("inside-release-age-floor");
  });

  it("keeps the provenance-absence decision a distinct record that never stands in for age", () => {
    const absence = {
      schema: IDS.provenanceAbsence,
      subject: { name: RUNTIME.name, version: RUNTIME.version, integrity: RUNTIME.integrity },
      review: { reviewer: "a fixture reviewer", reviewedAt: before(3_600_000), interactive: true },
      explanation: "the publisher offers no provenance",
      replacementPlan: "replace at the next release",
    };
    expect(checkProvenanceAbsence(absence)).toEqual([]);
    expect(checkProvenanceAbsence({ ...absence, replacementPlan: "" })).toEqual([
      "replacement-plan",
    ]);
    expect(checkFloorReview(absence)).toEqual(["record-type"]);
    expect(checkProvenanceAbsence(floorReview(RUNTIME))).toEqual(["record-type"]);
    expect(IDS.provenanceAbsence).not.toBe(IDS.floorReview);
    expect(resultOf(withReviews([absence]), RUNTIME.id).code).toBe("inside-release-age-floor");
  });
});

describe("AC6 — the deterministic offline wrapper over one evaluator (REQ-PLAT-218, REQ-PLAT-219)", () => {
  it("gives the same decision for the same evidence, policy digest and instant", () => {
    const b = bundle(closure);
    expect(canonicalJson(admit(b).value)).toBe(canonicalJson(admit(structuredClone(b)).value));
    expect(canonicalJson(admit(b).value)).not.toBe(
      canonicalJson(admit({ ...b, evaluatedAt: before(-1000) }).value),
    );
  });

  it("reads no clock, network, file system, environment or randomness (asserted under ambient denial)", () => {
    const b = bundle(closure, { [RUNTIME.id]: [reading(RUNTIME, before(DAY))] });
    const script = `const { admitDistribution } = await import(${JSON.stringify(new URL("../admission/evaluate.mjs", import.meta.url).href)});
      const [b, p, d] = JSON.parse(process.argv[1]);
      const out = admitDistribution(b, p, { trustedPolicyDigest: d });
      const report = globalThis.__ambient.restore();
      console.log(JSON.stringify({ report, out }));`;
    const preload = join(REPO_ROOT, "packages/contracts/test/fixtures/deny-ambient.mjs");
    const r = run(
      process.execPath,
      [
        "--import",
        preload,
        "--input-type=module",
        "-e",
        script,
        JSON.stringify([b, policy(), TRUSTED_POLICY_DIGEST]),
      ],
      { env: childEnv() },
    );
    expect(r.status, r.stderr).toBe(0);
    const { report, out } = JSON.parse(r.stdout);
    expect(report).toEqual({ touched: [], added: [], listeners: [] });
    expect(canonicalJson(out)).toBe(canonicalJson(admit(b)));
  });

  it("keeps distribution and user-extension policies separate, and trusts only the pinned policy digest", () => {
    const b = bundle(closure);
    const ext = {
      ...policy(),
      scope: "operator-extension",
      identity: {
        schema: { id: "heniochos/trust-policy/extension@1", digest: D("6") },
        digest: "",
      },
      rules: { ...policy().rules, onFail: { licence: "record" } },
    };
    ext.identity.digest = jsonDigest({ scope: ext.scope, rules: ext.rules });
    const code = (r) => (r.ok ? "ok" : r.error.code);
    expect(code(admitDistribution(b, ext, { trustedPolicyDigest: jsonDigest(ext) }))).toBe(
      "supply-chain/policy-scope-mismatch",
    );
    expect(code(admitExtension(b, policy(), { trustedPolicyDigest: TRUSTED_POLICY_DIGEST }))).toBe(
      "supply-chain/policy-scope-mismatch",
    );
    expect(
      code(
        admitExtension({ ...b, policyDigest: jsonDigest(ext) }, ext, {
          trustedPolicyDigest: jsonDigest(ext),
        }),
      ),
    ).toBe("ok");
    expect(code(admitDistribution(b, policy(), { trustedPolicyDigest: D("7") }))).toBe(
      "supply-chain/policy-untrusted",
    );
    expect(code(admit({ ...b, policyDigest: D("7") }))).toBe("supply-chain/bundle-policy-mismatch");
    expect(code(admit({ ...b, extra: true }))).toBe("supply-chain/bundle-unrecognised");
    expect(code(admit({ ...b, evaluatedAt: "now" }))).toBe("supply-chain/instant-invalid");
    const weak = { ...policy(), rules: { ...policy().rules, floorSeconds: 86_400 } };
    weak.identity = {
      ...weak.identity,
      digest: jsonDigest({ scope: weak.scope, rules: weak.rules }),
    };
    expect(
      code(
        admitDistribution({ ...b, policyDigest: jsonDigest(weak) }, weak, {
          trustedPolicyDigest: jsonDigest(weak),
        }),
      ),
    ).toBe("supply-chain/policy-floor-weakened");
    // One engine, two owners: the same licence failure rejects under the distribution policy and is recorded under the operator's.
    const evidence = [
      ...materialize(b, policy()).evidence,
      {
        ...materialize(b, policy()).evidence[0],
        kind: "licence",
        result: "fail",
        details: { code: "licence-denied" },
      },
    ];
    expect(evaluate(evidence, policy())).toMatchObject({
      verdict: "reject",
      reasons: [{ code: "licence.licence-denied" }],
    });
    expect(evaluate(evidence, ext)).toEqual({ verdict: "admit", reasons: [] });
    expect(
      evaluate([{ ...evidence[0], kind: "integrity", result: "pass" }], policy()).reasons.map(
        (x) => x.code,
      ),
    ).toEqual(["release-age.missing"]);
  });
});
