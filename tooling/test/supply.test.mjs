// T15 AC1–AC3: provenance expectations and waivers, registry signatures and the malware and
// vulnerability feed, and the release-blocking outcomes, over T14's wrapper and one evaluator. Every
// input is a fixture: T14's fictitious workspace, a key generated per run, readings built here; the
// collector reads recorded responses, and the evaluation runs once more with the network denied.
import { generateKeyPairSync } from "node:crypto";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, readJson, run } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import { TRUSTED_POLICY_DIGEST } from "../admission/admit.mjs";
import { writeAudit } from "../admission/audit.mjs";
import { DEFAULT_LIMITS, collectSupply, statementOf } from "../admission/collectors.mjs";
import { releaseGate } from "../admission/evaluate.mjs";
import { checkReconsent, checkVulnerabilityReview } from "../admission/records.mjs";
import { IDS, SCHEMAS } from "../admission/schemas.mjs";
import { signedMessage } from "../admission/supply.mjs";
import {
  AT,
  D,
  DIRECT,
  KEY,
  KEYID,
  SLSA,
  admitSupply,
  before,
  byName,
  closure,
  expectationsFor,
  fixturePolicy,
  fixtureRoot,
  human,
  identity,
  keysReading,
  provenanceReading,
  signWith,
  signatureReading,
  snapshot,
  statement,
  subject,
  supplyBundle,
  swap,
  waiver,
} from "./supply-fixtures.mjs";
import { childEnv } from "./repo.mjs";

const C = await import(join(REPO_ROOT, "packages/contracts/dist/index.js"));
const DAY = 86_400_000;
const RUNTIME = byName("fixture-runtime");
const DEV = byName("fixture-dev");
const PEER = byName("fixture-peer");
const decision = (r) => r.value.admission.decision;
const result = (r, kind, a) =>
  r.value.supply.results.find((x) => x.kind === kind && x.artifact === a.id);
const directs = closure.artifacts.filter((a) => DIRECT.includes(a.id));

describe("AC1 — expected provenance, absence waivers and re-consent (REQ-PLAT-211)", () => {
  it("fixes provenance at first admission, then admits a direct dependency matching its fixed expectation", () => {
    const first = admitSupply(supplyBundle());
    expect(decision(first)).toBe("admit");
    expect(directs.map((a) => result(first, "provenance", a).code)).toEqual(
      directs.map(() => "provenance-fixed"),
    );
    expect(first.value.supply.expectations).toEqual({
      ...expectationsFor(directs),
      supersedes: null,
    });
    // Transitive provenance is not required by default: no provenance item, and no fabricated pass.
    expect(result(first, "provenance", PEER)).toBeUndefined();
    const expectations = first.value.supply.expectations;
    const later = admitSupply(supplyBundle({ expectations }), { expectations });
    expect(decision(later)).toBe("admit");
    expect(result(later, "provenance", RUNTIME)).toMatchObject({
      result: "pass",
      code: "provenance-expected",
    });
    expect(later.value.supply.expectations).toBeNull();
    expect(later.value.admission.expectationsDigest).toBe(jsonDigest(expectations));
    // The expectations a bundle names must be the ones supplied.
    expect(admitSupply(supplyBundle({ expectations }))).toMatchObject({
      ok: false,
      error: { code: "supply-chain/expectations-mismatch" },
    });
  });

  it("refuses a direct dependency with provenance absent and no waiver; a waiver admits only the exact artifact it names", () => {
    const absent = (records = []) =>
      admitSupply(
        supplyBundle({
          edit: swap(IDS.provenanceReading, RUNTIME, provenanceReading(RUNTIME, null)),
          records,
        }),
        { records },
      );
    expect(result(absent(), "provenance", RUNTIME)).toMatchObject({
      result: "fail",
      code: "provenance-absent",
    });
    expect(decision(absent())).toBe("reject");
    const w = waiver(RUNTIME);
    const waived = absent([w]);
    expect(result(waived, "provenance", RUNTIME)).toMatchObject({
      result: "pass",
      code: "provenance-absence-waived",
    });
    expect(waived.value.admission).toMatchObject({
      decision: "admit",
      reviewRefs: [jsonDigest(w)],
    });
    expect(
      waived.value.supply.expectations.expectations.find((e) => e.name === "fixture-runtime"),
    ).toEqual({ name: "fixture-runtime", provenance: null, fixedBy: RUNTIME.id });
    // The same waiver for another digest, another version or another package admits nothing.
    for (const x of [
      { subject: subject(RUNTIME, { integrity: `sha512:${"ab".repeat(64)}` }) },
      { subject: subject(RUNTIME, { version: "1.0.1" }) },
      { subject: subject(DEV) },
    ]) {
      expect(decision(absent([waiver(RUNTIME, x)]))).toBe("reject");
    }
    // An incomplete or unreferenced waiver is not applied.
    expect(decision(absent([waiver(RUNTIME, { replacementPlan: " " })]))).toBe("reject");
    const unreferenced = admitSupply(
      supplyBundle({
        edit: swap(IDS.provenanceReading, RUNTIME, provenanceReading(RUNTIME, null)),
      }),
      { records: [w] },
    );
    expect(decision(unreferenced)).toBe("reject");
    // A missing reading is not an absence: it is missing evidence.
    expect(
      result(
        admitSupply(supplyBundle({ edit: swap(IDS.provenanceReading, RUNTIME, null) })),
        "provenance",
        RUNTIME,
      ),
    ).toMatchObject({ result: "absent", code: "provenance-evidence-missing" });
  });

  it("refuses a provenance downgrade until a recorded re-consent names the change", () => {
    const expectations = expectationsFor(directs);
    const other = provenanceReading(
      RUNTIME,
      statement(RUNTIME, { builder: "https://example.invalid/another-builder" }),
    );
    const changes = [
      {
        field: "builder",
        from: identity(RUNTIME).builder,
        to: "https://example.invalid/another-builder",
      },
    ];
    const consent = (x = {}) => ({
      schema: IDS.reconsent,
      subject: subject(RUNTIME),
      expectationsDigest: jsonDigest(expectations),
      changes,
      review: human,
      ...x,
    });
    const run = (r, records = []) =>
      admitSupply(
        supplyBundle({ edit: swap(IDS.provenanceReading, RUNTIME, r), expectations, records }),
        { expectations, records },
      );
    expect(result(run(other), "provenance", RUNTIME)).toMatchObject({
      result: "fail",
      code: "provenance-downgrade",
    });
    expect(
      run(other).value.materialization.evidence.find(
        (e) => e.kind === "provenance" && e.result === "fail",
      ).details.changes,
    ).toEqual(changes);
    const c = consent();
    expect(checkReconsent(c)).toEqual([]);
    const ok = run(other, [c]);
    expect(result(ok, "provenance", RUNTIME)).toMatchObject({
      result: "pass",
      code: "provenance-reconsented",
    });
    expect(
      ok.value.supply.expectations.expectations.find((e) => e.name === "fixture-runtime").provenance
        .builder,
    ).toBe("https://example.invalid/another-builder");
    expect(ok.value.supply.expectations.supersedes).toBe(jsonDigest(expectations));
    // A re-consent for other changes, other expectations, another artifact or without a human review does not apply.
    for (const x of [
      { changes: [{ ...changes[0], to: "https://example.invalid/third" }] },
      { expectationsDigest: D("9") },
      { subject: subject(DEV) },
      { review: { ...human, interactive: false } },
    ]) {
      expect(decision(run(other, [consent(x)]))).toBe("reject");
    }
    expect(checkReconsent(consent({ changes: [] }))).toEqual(["changes"]);
    // Losing an attestation that existed is a downgrade too: it needs the re-consent and an absence waiver.
    const lost = [
      { field: "repository", from: identity(RUNTIME).repository, to: null },
      { field: "workflow", from: identity(RUNTIME).workflow, to: null },
      { field: "builder", from: identity(RUNTIME).builder, to: null },
    ];
    const gone = provenanceReading(RUNTIME, null);
    expect(result(run(gone), "provenance", RUNTIME).code).toBe("provenance-downgrade");
    expect(result(run(gone, [consent({ changes: lost })]), "provenance", RUNTIME).code).toBe(
      "provenance-absent",
    );
    expect(
      result(run(gone, [consent({ changes: lost }), waiver(RUNTIME)]), "provenance", RUNTIME),
    ).toMatchObject({ result: "pass", code: "provenance-absence-waived" });
  });

  it("refuses an attestation that does not verify: another digest, an unaccepted basis or predicate, a missing identity field", () => {
    const bad = (r) =>
      result(
        admitSupply(supplyBundle({ edit: swap(IDS.provenanceReading, RUNTIME, r) }), {
          records: [waiver(RUNTIME)],
        }),
        "provenance",
        RUNTIME,
      );
    for (const r of [
      provenanceReading(RUNTIME, statement(RUNTIME, { subjectDigest: DEV.integrity })),
      provenanceReading(RUNTIME, statement(RUNTIME), { basis: "publish-instant-unauthenticated" }),
      provenanceReading(
        RUNTIME,
        statement(RUNTIME, { predicateType: "https://example.invalid/other" }),
      ),
      provenanceReading(RUNTIME, statement(RUNTIME, { workflow: null })),
    ]) {
      expect(bad(r)).toMatchObject({ result: "fail", code: "provenance-unverified" });
    }
    expect(
      bad(
        provenanceReading(RUNTIME, statement(RUNTIME), { error: "unavailable", statement: null }),
      ),
    ).toMatchObject({ result: "unavailable", code: "provenance-unavailable" });
  });
});

/** Recorded registry and OSV responses for the fixture closure: packument documents (name, document) and response bodies by URL. */
function recorded() {
  const b64 = (hex) => Buffer.from(hex, "hex").toString("base64");
  const npmKeyid = `SHA256:${b64(KEYID.slice(7)).replace(/=+$/, "")}`;
  const docs = new Map();
  const bodies = {};
  for (const a of closure.artifacts.filter((x) => x.ecosystem === "npm")) {
    const doc = docs.get(a.name) ?? { name: a.name, versions: {} };
    const attested = DIRECT.includes(a.id) && a !== DEV;
    const url = `https://registry.npmjs.org/-/npm/v1/attestations/${a.name}@${a.version}`;
    doc.versions[a.version] = {
      dist: {
        integrity: `sha512-${b64(a.integrity.slice(7))}`,
        signatures: [{ keyid: npmKeyid, sig: b64(signatureReading(a).signatures[0].sig) }],
        ...(attested ? { attestations: { url } } : {}),
      },
    };
    docs.set(a.name, doc);
    const payload = {
      subject: [
        { name: `pkg:npm/${a.name}@${a.version}`, digest: { sha512: a.integrity.slice(7) } },
      ],
      predicateType: SLSA,
      predicate: {
        buildDefinition: {
          externalParameters: {
            workflow: {
              repository: identity(a).repository,
              path: identity(a).workflow,
              ref: "refs/tags/v1",
            },
          },
        },
        runDetails: { builder: { id: identity(a).builder } },
      },
    };
    if (attested) {
      bodies[url] = JSON.stringify({
        attestations: [
          {
            predicateType: "https://github.com/npm/attestation/tree/main/specs/publish/v0.1",
            bundle: {},
          },
          {
            predicateType: SLSA,
            bundle: {
              dsseEnvelope: { payload: Buffer.from(JSON.stringify(payload)).toString("base64") },
            },
          },
        ],
      });
    }
  }
  bodies["https://registry.npmjs.org/-/npm/v1/keys"] = JSON.stringify({
    keys: [{ keyid: npmKeyid, key: b64(KEY), expires: null }],
  });
  bodies["https://api.osv.dev/v1/querybatch"] = JSON.stringify({
    results: closure.artifacts
      .filter((a) => a.ecosystem === "npm")
      .map((a) => (a === PEER ? { vulns: [{ id: "GHSA-0000-0000-0003" }] } : {})),
  });
  bodies["https://api.osv.dev/v1/vulns/GHSA-0000-0000-0003"] = JSON.stringify({
    id: "GHSA-0000-0000-0003",
    database_specific: { severity: "MODERATE" },
  });
  return { documents: [...docs], bodies };
}

describe("AC2 — registry signatures, the malware feed and the scoped vulnerability review (REQ-PLAT-212)", () => {
  const one = (edit, opts) => admitSupply(supplyBundle({ edit, ...opts }), opts);
  it("verifies each npm artifact's registry signature under a pinned key, and refuses a missing or invalid one", () => {
    const ok = admitSupply(supplyBundle());
    expect(
      closure.artifacts
        .filter((a) => a.ecosystem === "npm")
        .every((a) => result(ok, "signature", a)?.code === "signature-verified"),
    ).toBe(true);
    // The policy requires signatures for npm only: a toolchain archive has none to verify.
    expect(ok.value.supply.results.filter((x) => x.artifact.startsWith("toolchain:"))).toEqual([]);
    const { privateKey: stranger, publicKey: strangerPublic } = generateKeyPairSync("ec", {
      namedCurve: "prime256v1",
    });
    const sig = (x) => signatureReading(RUNTIME, x);
    const cases = {
      "signature-missing": [sig({ signatures: [] }), sig({ error: "absent", signatures: [] })],
      "signature-invalid": [
        sig({ signatures: [{ keyid: KEYID, sig: signWith(stranger, signedMessage(RUNTIME)) }] }),
        sig({ signatures: [{ keyid: KEYID, sig: signWith(stranger, signedMessage(DEV)) }] }),
      ],
      "signature-digest-mismatch": [sig({ integrity: DEV.integrity })],
    };
    for (const [code, readings] of Object.entries(cases)) {
      for (const r of readings) {
        expect(
          result(one(swap(IDS.signatureReading, RUNTIME, r)), "signature", RUNTIME),
          code,
        ).toMatchObject({ result: "fail", code });
      }
    }
    expect(
      result(one(swap(IDS.signatureReading, RUNTIME, null)), "signature", RUNTIME),
    ).toMatchObject({ result: "absent", code: "signature-evidence-missing" });
    expect(decision(one(swap(IDS.signatureReading, RUNTIME, sig({ signatures: [] }))))).toBe(
      "reject",
    );
    // A key the policy does not pin, a served key whose bytes do not match its id, and a key expired before publication.
    const unpinned = admitSupply(
      supplyBundle({
        policyDigest: fixturePolicy((r) => ({
          ...r,
          supply: { ...r.supply, signatures: { ...r.supply.signatures, trustedKeys: [D("8")] } },
        })).digest,
      }),
      {
        fp: fixturePolicy((r) => ({
          ...r,
          supply: { ...r.supply, signatures: { ...r.supply.signatures, trustedKeys: [D("8")] } },
        })),
      },
    );
    expect(result(unpinned, "signature", RUNTIME).code).toBe("signature-invalid");
    // Another key served under the pinned id, signing for itself: its bytes do not hash to the id.
    const otherBytes = strangerPublic.export({ format: "der", type: "spki" }).toString("hex");
    const substituted = (list) =>
      swap(
        IDS.signatureReading,
        RUNTIME,
        sig({ signatures: [{ keyid: KEYID, sig: signWith(stranger, signedMessage(RUNTIME)) }] }),
      )(
        swap(
          IDS.registryKeys,
          null,
          keysReading({ keys: [{ keyid: KEYID, publicKey: otherBytes, expiresAt: null }] }),
        )(list),
      );
    expect(result(one(substituted), "signature", RUNTIME).code).toBe("signature-invalid");
    expect(
      result(
        one(
          swap(
            IDS.registryKeys,
            null,
            keysReading({ keys: [{ keyid: KEYID, publicKey: KEY, expiresAt: before(31 * DAY) }] }),
          ),
        ),
        "signature",
        RUNTIME,
      ).code,
    ).toBe("signature-invalid");
    expect(
      result(
        one(
          swap(
            IDS.registryKeys,
            null,
            keysReading({ keys: [{ keyid: KEYID, publicKey: KEY, expiresAt: before(29 * DAY) }] }),
          ),
        ),
        "signature",
        RUNTIME,
      ).code,
    ).toBe("signature-verified");
    expect(
      decision(one(swap(IDS.registryKeys, null, keysReading({ error: "unavailable", keys: [] })))),
    ).toBe("hold");
  });

  it("rejects a malware-flagged artifact, and holds or refuses on a stale, failed or partial snapshot", () => {
    const mal = one(
      swap(
        IDS.feedSnapshot,
        null,
        snapshot({ [PEER.id]: [{ id: "MAL-2001-1", severity: "UNKNOWN" }] }),
      ),
    );
    expect(result(mal, "malware", PEER)).toMatchObject({ result: "fail", code: "malware-flagged" });
    expect(mal.value.admission).toMatchObject({
      decision: "reject",
      reasons: expect.arrayContaining([{ code: "malware-flagged", artifact: PEER.id }]),
    });
    const stale = one(
      swap(IDS.feedSnapshot, null, snapshot({}, { collectedAt: before(DAY + 1000) })),
    );
    expect(decision(stale)).toBe("hold");
    expect(stale.value.materialization.reasons.map((x) => x.code)).toContain("malware.feed-stale");
    expect(
      decision(one(swap(IDS.feedSnapshot, null, snapshot({}, { collectedAt: before(DAY) })))),
    ).toBe("admit");
    expect(
      decision(
        one(swap(IDS.feedSnapshot, null, snapshot({}, { error: "unavailable", entries: [] }))),
      ),
    ).toBe("hold");
    expect(
      result(one(swap(IDS.feedSnapshot, null, snapshot({}, { entries: [] }))), "malware", PEER),
    ).toMatchObject({ result: "absent", code: "feed-not-covering" });
    expect(result(one(swap(IDS.feedSnapshot, null, null)), "vulnerability", PEER)).toMatchObject({
      result: "absent",
      code: "feed-evidence-missing",
    });
  });

  it("blocks a high, critical or unknown-severity advisory unless a review scoped to this closure, artifact and advisory clears it", () => {
    const advisory = (severity) =>
      swap(
        IDS.feedSnapshot,
        null,
        snapshot({ [RUNTIME.id]: [{ id: "GHSA-0000-0000-0001", severity }] }),
      );
    for (const s of ["HIGH", "critical", "UNKNOWN"]) {
      expect(result(one(advisory(s)), "vulnerability", RUNTIME), s).toMatchObject({
        result: "fail",
        code: "vulnerability-unreviewed",
      });
    }
    for (const s of ["MODERATE", "LOW"]) {
      expect(result(one(advisory(s)), "vulnerability", RUNTIME), s).toMatchObject({
        result: "pass",
        code: "vulnerability-clear",
      });
    }
    const review = (x = {}) => ({
      schema: IDS.vulnerabilityReview,
      closureDigest: jsonDigest(closure),
      artifact: RUNTIME.id,
      advisory: "GHSA-0000-0000-0001",
      decision: "not-reachable",
      rationale: "the affected parser is never called",
      review: human,
      expiresAt: new Date(Date.parse(AT) + DAY).toISOString(),
      ...x,
    });
    expect(checkVulnerabilityReview(review())).toEqual([]);
    const reviewed = one(advisory("HIGH"), { records: [review()] });
    expect(result(reviewed, "vulnerability", RUNTIME)).toMatchObject({
      result: "pass",
      code: "vulnerability-reviewed",
    });
    expect(reviewed.value.admission).toMatchObject({
      decision: "admit",
      reviewRefs: [jsonDigest(review())],
    });
    // Scoped: another closure, artifact or advisory, an expired review or a bare severity dismissal clears nothing.
    for (const x of [
      { closureDigest: D("a") },
      { artifact: DEV.id },
      { advisory: "GHSA-0000-0000-0002" },
      { expiresAt: AT },
      { decision: "low-severity" },
      { rationale: "" },
    ]) {
      expect(decision(one(advisory("HIGH"), { records: [review(x)] })), JSON.stringify(x)).toBe(
        "reject",
      );
    }
  });

  it("collects keys, signatures, provenance statements and one OSV snapshot from recorded responses, read-only, with one POST to the feed", async () => {
    const { documents, bodies } = recorded();
    const scoped = closure.artifacts.filter((a) => a.ecosystem === "npm");
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({
        url,
        method: init.method,
        body: init.body,
        credentials: init.credentials,
        redirect: init.redirect,
      });
      return bodies[url] === undefined
        ? new Response("not found", { status: 404 })
        : new Response(bodies[url]);
    };
    const fp = fixturePolicy();
    const supply = await collectSupply(closure, fp.policy, {
      documents: new Map(documents),
      fetchImpl,
      now: () => new Date(Date.parse(before(3_600_000))),
    });
    for (const r of supply) {
      expect(C.validator(SCHEMAS[r.schema])(r).ok, r.schema).toBe(true);
    }
    expect(supply.find((r) => r.schema === IDS.registryKeys).keys).toEqual([
      { keyid: KEYID, publicKey: KEY, expiresAt: null },
    ]);
    expect(
      supply.find((r) => r.schema === IDS.provenanceReading && r.artifact === RUNTIME.id).statement,
    ).toEqual(statement(RUNTIME));
    expect(
      supply.find((r) => r.schema === IDS.provenanceReading && r.artifact === DEV.id),
    ).toMatchObject({ statement: null, error: null });
    expect(
      supply.find((r) => r.schema === IDS.feedSnapshot).entries.find((e) => e.artifact === PEER.id)
        .advisories,
    ).toEqual([{ id: "GHSA-0000-0000-0003", severity: "MODERATE" }]);
    expect(calls.filter((c) => c.method === "POST").map((c) => c.url)).toEqual([
      "https://api.osv.dev/v1/querybatch",
    ]);
    expect(JSON.parse(calls.find((c) => c.method === "POST").body).queries).toHaveLength(
      scoped.length,
    );
    expect(
      calls.every(
        (c) =>
          ["GET", "POST"].includes(c.method) && c.credentials === "omit" && c.redirect === "error",
      ),
    ).toBe(true);
    const records = [waiver(DEV)];
    const r = admitSupply(
      supplyBundle({
        edit: (list) => [...list.filter((x) => x.schema === IDS.reading), ...supply],
        records,
      }),
      { records },
    );
    expect(decision(r)).toBe("admit");
    // A budget too small for the feed's follow-up reads types the snapshot over-bound.
    const small = await collectSupply(closure, fp.policy, {
      documents: new Map(documents),
      fetchImpl,
      now: () => new Date(0),
      limits: { ...DEFAULT_LIMITS, maxRequests: 1 + directs.length },
    });
    expect(small.find((x) => x.schema === IDS.feedSnapshot)).toMatchObject({
      error: "over-bound",
      entries: [],
    });
    expect(
      statementOf({ attestations: [{ predicateType: "x" }] }, ["https://slsa.dev/provenance/v1"]),
    ).toBeNull();
  });

  it("collects from recorded responses and evaluates with the network, files, clock and environment denied to the process", () => {
    const fp = fixturePolicy();
    const records = [waiver(DEV)];
    const { documents, bodies } = recorded();
    const publish = supplyBundle().evidence.filter((r) => r.schema === IDS.reading);
    const script = `const { admitDistribution } = await import(${JSON.stringify(new URL("../admission/evaluate.mjs", import.meta.url).href)});
      const { bundleOf, collectSupply } = await import(${JSON.stringify(new URL("../admission/collectors.mjs", import.meta.url).href)});
      const [closure, policy, digest, records, documents, bodies, publish, at] = JSON.parse(process.argv[1]);
      const fetchImpl = async (url) => (bodies[url] === undefined ? new Response("not found", { status: 404 }) : new Response(bodies[url]));
      const supply = await collectSupply(closure, policy, { documents: new Map(documents), fetchImpl, now: () => new Date(Date.parse(at) - 3600000) });
      const b = bundleOf({ closure, readings: [...publish, ...supply], policyDigest: digest, evaluatedAt: at, reviews: records.map((r) => r.digest) });
      const r = admitDistribution(b, policy, { trustedPolicyDigest: digest, reviews: records.map((r) => r.record), supply: true });
      const report = globalThis.__ambient.restore();
      console.log(JSON.stringify({ report, decision: r.value.admission.decision, n: r.value.supply.results.length }));`;
    const args = [
      closure,
      fp.policy,
      fp.digest,
      records.map((r) => ({ record: r, digest: jsonDigest(r) })),
      documents,
      bodies,
      publish,
      AT,
    ];
    const out = run(
      process.execPath,
      [
        "--import",
        join(REPO_ROOT, "packages/contracts/test/fixtures/deny-ambient.mjs"),
        "--input-type=module",
        "-e",
        script,
        JSON.stringify(args),
      ],
      { env: childEnv() },
    );
    expect(out.status, out.stderr).toBe(0);
    expect(JSON.parse(out.stdout)).toEqual({
      report: { touched: [], added: [], listeners: [] },
      decision: "admit",
      n: admitSupply(supplyBundle({ records }), { records }).value.supply.results.length,
    });
  });

  it("names one public feed with no account in the trusted policy, read only by the bounded collector", () => {
    const { rules } = readJson(join(REPO_ROOT, "tooling/admission/policy/distribution.json"));
    expect(rules.supply.feed).toMatchObject({
      id: "osv",
      origin: DEFAULT_LIMITS.origins.osv,
      ecosystems: ["npm"],
      maxAgeSeconds: 86_400,
    });
    expect(rules.supply.signatures.trustedKeys.every((k) => /^sha256:[0-9a-f]{64}$/.test(k))).toBe(
      true,
    );
  });
});

describe("AC3 — CI consent, stale required evidence and an unknown critical schema block the release (REQ-PLAT-220)", () => {
  const gate = (b, { fp = fixturePolicy(), at = AT, records = [] } = {}) =>
    releaseGate(b, fp.policy, { trustedPolicyDigest: fp.digest, reviews: records, at });
  it("admits a complete, fresh, admitted bundle and nothing else", () => {
    expect(gate(supplyBundle())).toMatchObject({ outcome: "release-admitted", cause: null });
    expect(gate(supplyBundle(), { at: new Date(Date.parse(AT) + DAY).toISOString() }).outcome).toBe(
      "release-admitted",
    );
  });

  it("blocks on CI consent", () => {
    const fp = fixturePolicy((r) => ({ ...r, onFail: { vulnerability: "consent" } }));
    const b = supplyBundle({
      policyDigest: fp.digest,
      edit: swap(
        IDS.feedSnapshot,
        null,
        snapshot({ [RUNTIME.id]: [{ id: "GHSA-0000-0000-0001", severity: "HIGH" }] }),
      ),
    });
    expect(admitSupply(b, { fp }).value.verdict.verdict).toBe("consent");
    expect(gate(b, { fp })).toMatchObject({ outcome: "release-blocked", cause: "ci-consent" });
  });

  it("blocks on stale required evidence: an old feed snapshot, an old bundle, a missing feed", () => {
    expect(
      gate(
        supplyBundle({
          edit: swap(IDS.feedSnapshot, null, snapshot({}, { collectedAt: before(DAY + 1000) })),
        }),
      ),
    ).toMatchObject({
      outcome: "release-blocked",
      cause: "evidence-held",
      reasons: expect.arrayContaining([expect.objectContaining({ code: "malware.feed-stale" })]),
    });
    expect(
      gate(supplyBundle(), { at: new Date(Date.parse(AT) + DAY + 1000).toISOString() }),
    ).toMatchObject({ outcome: "release-blocked", cause: "evidence-stale" });
    expect(gate(supplyBundle(), { at: before(1000) })).toMatchObject({
      outcome: "release-blocked",
      cause: "evidence-stale",
    });
    expect(gate(supplyBundle(), { at: "now" })).toMatchObject({
      outcome: "release-blocked",
      cause: "evidence-stale",
    });
    expect(gate(supplyBundle({ edit: swap(IDS.feedSnapshot, null, null) }))).toMatchObject({
      outcome: "release-blocked",
      cause: "rejected",
    });
    // T14's bundle without any supply readings cannot be released.
    expect(
      gate(supplyBundle({ edit: (l) => l.filter((r) => r.schema === IDS.reading) })),
    ).toMatchObject({ outcome: "release-blocked", cause: "rejected" });
  });

  it("blocks on an unknown critical schema: a bundle, an evidence item or a field it does not know", () => {
    const b = supplyBundle();
    for (const bad of [
      { ...b, schema: "heniochos/distribution-evidence@2" },
      { ...b, critical: true },
      {
        ...b,
        evidence: [
          ...b.evidence,
          { ...b.evidence.at(-1), schema: "heniochos/supply-chain/feed-snapshot@2" },
        ],
      },
      { ...b, evidence: [...b.evidence, { schema: "heniochos/supply-chain/attestation@1" }] },
    ]) {
      expect(gate(bad)).toMatchObject({
        outcome: "release-blocked",
        cause: "evidence-refused",
        code: "supply-chain/bundle-unrecognised",
      });
    }
    expect(gate(b, { fp: { ...fixturePolicy(), digest: D("7") } })).toMatchObject({
      outcome: "release-blocked",
      cause: "evidence-refused",
      code: "supply-chain/policy-untrusted",
    });
    // The `release` command: blocked, exit 1, with no bundle and with one the trusted policy's pinned key does not verify.
    const root = fixtureRoot();
    const cli = () =>
      run(
        process.execPath,
        [join(REPO_ROOT, "tooling/admission/admit.mjs"), "release", "--root", root],
        { env: childEnv(), cwd: root },
      );
    expect([cli().status, cli().stdout.trim()]).toEqual([
      1,
      "release: release-blocked (no evidence bundle for this closure; collect it first)",
    ]);
    for (const r of [closure, supplyBundle({ policyDigest: TRUSTED_POLICY_DIGEST })]) {
      expect(writeAudit(root, r).ok).toBe(true);
    }
    expect([cli().status, cli().stdout.split(";")[0]]).toEqual([
      1,
      "release: release-blocked (evidence-stale supply-chain/evidence-older-than-bound)",
    ]);
    // Every outcome is one of two values: no warning.
    expect(new Set([gate(b), gate({ ...b, critical: true })].map((g) => g.outcome))).toEqual(
      new Set(["release-admitted", "release-blocked"]),
    );
  });
});
