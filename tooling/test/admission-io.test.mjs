// T14 AC4 and AC6–AC8, with the I/O around the pure core: the dependency-free frozen-lock gate, the
// bounded read-only collectors over recorded responses, the evaluator's placement outside the product
// graph, the content-addressed audit store, the T11 contract types, and the LV-11 registration.
// No test reaches the network: every collector read is an injected recorded response.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import YAML from "yaml";
import { REPO_ROOT, readJson, run } from "../lib/common.mjs";
import { canonicalJson, jsonDigest } from "../lib/canonical.mjs";
import { TRUSTED_POLICY_DIGEST, frozenLockGate } from "../admission/admit.mjs";
import { AUDIT_DIR, readAuditStore, writeAudit } from "../admission/audit.mjs";
import { auditStoreCheck, checkPlacement, releaseAgeCheck } from "../admission/checks.mjs";
import { resolveClosure } from "../admission/closure.mjs";
import { DEFAULT_LIMITS, collectReadings } from "../admission/collectors.mjs";
import { admitDistribution, materialize } from "../admission/evaluate.mjs";
import { IDS, SCHEMAS } from "../admission/schemas.mjs";
import { parseYaml } from "../admission/yaml.mjs";
import registry from "../lv11/registry.mjs";
import { scanSource } from "../scan/imports.mjs";
import { AT, before, bundle, fixtureRoot, policy, reading } from "./admission-fixtures.mjs";
import { tempDir, writeTree } from "./helpers.mjs";
import { childEnv } from "./repo.mjs";

const C = await import(join(REPO_ROOT, "packages/contracts/dist/index.js"));
const DAY = 86_400_000;
const contractsSchema = (p) => readJson(join(REPO_ROOT, "packages/contracts/schemas", p));
const valid = (schema, value) => C.validator(schema)(value).ok;

describe("canonical JSON and the YAML subset, dependency-free", () => {
  it("reproduces T3's golden vectors and the built contracts functions byte for byte", () => {
    const { vectors } = readJson(
      join(REPO_ROOT, "packages/contracts/test/fixtures/canonical-vectors.json"),
    );
    for (const v of vectors) {
      expect(canonicalJson(v.input), v.name).toBe(v.canonical);
      expect(jsonDigest(v.input)).toBe(v.digest);
    }
    const sample = admitDistribution(bundle(resolveClosure(fixtureRoot())), policy(), {
      trustedPolicyDigest: TRUSTED_POLICY_DIGEST,
    });
    expect(canonicalJson(sample)).toBe(C.canonicalize(sample).value);
    expect(jsonDigest(sample)).toBe(C.digest(sample).value);
    for (const bad of [
      2 ** 53,
      Number.NaN,
      { a: undefined },
      Object.assign(Array(3), { 0: 1, 2: 2 }),
      new Date(0),
      "\ud800",
    ]) {
      expect(() => canonicalJson(bad)).toThrow(TypeError);
    }
  });

  it("parses the committed lockfile and workspace exactly as the yaml package does, and refuses what it does not know", () => {
    for (const f of [
      "pnpm-lock.yaml",
      "pnpm-workspace.yaml",
      "tooling/test/fixtures/admission/workspace/pnpm-lock.yaml",
      "tooling/test/fixtures/admission/workspace/pnpm-workspace.yaml",
    ]) {
      const text = readFileSync(join(REPO_ROOT, f), "utf8");
      expect(parseYaml(text), f).toEqual(YAML.parse(text));
    }
    for (const bad of [
      "a: &x 1\n",
      "a: |\n  text\n",
      "a:\n\t- b\n",
      "a: b # note\n",
      "a: 1\na: 2\n",
      "a:\n  - b: c\n",
      "a: [b\n",
      "  a: 1\nb: 2\n",
      "__proto__:\n  a: 1\n",
    ]) {
      expect(() => parseYaml(bad), JSON.stringify(bad)).toThrow(SyntaxError);
    }
  });
});

describe("AC4 — the independent frozen-lock gate runs before any dependency (REQ-PLAT-208)", () => {
  /** The fixture workspace with a committed bundle in which fixture-runtime was published `age` before AT. */
  function gated(age) {
    const root = fixtureRoot();
    const closure = resolveClosure(root);
    const runtime = closure.artifacts.find((a) => a.name === "fixture-runtime");
    for (const r of [closure, bundle(closure, { [runtime.id]: [reading(runtime, before(age))] })]) {
      expect(writeAudit(root, r).ok).toBe(true);
    }
    return root;
  }
  const gate = (root, preload = []) =>
    run(
      process.execPath,
      [...preload, join(REPO_ROOT, "tooling/admission/admit.mjs"), "gate", "--root", root],
      { env: childEnv(), cwd: root },
    );

  it("refuses a lock entry inside the floor that pnpm's own exclude list would install", () => {
    const root = gated(DAY);
    expect(
      YAML.parse(readFileSync(join(root, "pnpm-workspace.yaml"), "utf8")).minimumReleaseAgeExclude,
    ).toEqual(["fixture-runtime@1.0.0"]);
    const r = gate(root);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain(
      "REQ-PLAT-207 release-age.inside-release-age-floor pnpm-lock.yaml:50",
    );
    expect(r.stdout).toContain("gate: reject");
    const ok = gate(gated(30 * DAY));
    expect(ok.status, ok.stdout).toBe(0);
    expect(ok.stdout).toMatch(
      /^gate: admit; closure sha256:[0-9a-f]{64}; bundle sha256:[0-9a-f]{64}; 0 newer in-floor version\(s\) reported$/m,
    );
  });

  it("fails closed when no evidence matches the frozen lock, as after any lock change", () => {
    const root = gated(30 * DAY);
    writeFileSync(
      join(root, "pnpm-lock.yaml"),
      readFileSync(join(root, "pnpm-lock.yaml"), "utf8").replace(
        "fixture-dev@2.0.0: {}",
        "fixture-dev@2.0.0:\n    optional: true",
      ),
    );
    const r = gate(root);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("no evidence bundle for this closure");
  });

  it("imports only node: built-ins and tooling files, and loads no installed dependency when run", () => {
    const seen = new Set();
    const stack = [join(REPO_ROOT, "tooling/admission/admit.mjs")];
    const bare = [];
    while (stack.length) {
      const file = stack.pop();
      if (seen.has(file)) {
        continue;
      }
      seen.add(file);
      for (const { specifier: s } of scanSource(readFileSync(file, "utf8"), file).imports) {
        if (/^\.\.?\//.test(s)) {
          stack.push(resolve(dirname(file), s));
        } else if (!s.startsWith("node:")) {
          bare.push(`${file}: ${s}`);
        }
      }
    }
    expect(bare).toEqual([]);
    expect([...seen].every((f) => f.startsWith(join(REPO_ROOT, "tooling/")))).toBe(true);
    const preload = [
      "--import",
      join(REPO_ROOT, "tooling/test/fixtures/admission/deny-node-modules.mjs"),
    ];
    const r = gate(gated(30 * DAY), preload);
    expect(r.status, r.stderr).toBe(0);
    // Control: the same preload refuses an installed dependency.
    const control = run(
      process.execPath,
      [...preload, "--input-type=module", "-e", 'await import("yaml");'],
      { env: childEnv(), cwd: REPO_ROOT },
    );
    expect(control.status).not.toBe(0);
    expect(control.stderr).toContain("a dependency was loaded before admission");
  });
});

/** The registry's SRI form of a record's hex sha512 digest. */
const sri = (hex) => `sha512-${Buffer.from(hex.slice(7), "hex").toString("base64")}`;
/** A recorded registry: one packument per fixture npm name, and the toolchain's published checksums. */
function recorded(closure, { overrides = {}, calls = [] } = {}) {
  const toolchain = readJson(join(REPO_ROOT, "tooling/toolchain/manifest.json")).assets;
  const bodies = new Map();
  for (const a of closure.artifacts.filter((x) => x.ecosystem === "npm")) {
    const url = `${DEFAULT_LIMITS.origins.npm}/${a.name.replace("/", "%2f")}`;
    const doc = bodies.get(url) ?? {
      name: a.name,
      versions: {},
      time: { created: before(400 * DAY), modified: before(DAY) },
    };
    doc.versions[a.version] = { dist: { integrity: sri(a.integrity) } };
    doc.time[a.version] = before(30 * DAY);
    bodies.set(url, doc);
  }
  for (const t of toolchain.filter((x) => x.kind !== "pnpm")) {
    bodies.set(t.checksumsUrl, `${t.checksum}  ${t.archive}\n`);
  }
  const fetchImpl = async (url, init) => {
    calls.push({ url, ...init });
    if (overrides[url]) {
      return overrides[url]();
    }
    if (init.method === "HEAD") {
      return new Response(null, {
        status: 200,
        headers: { "last-modified": new Date(Date.parse(before(30 * DAY))).toUTCString() },
      });
    }
    const body = bodies.get(url);
    return body === undefined
      ? new Response("not found", { status: 404 })
      : new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200 });
  };
  return { fetchImpl, toolchain, now: () => new Date(Date.parse(before(3_600_000))) };
}

describe("AC6 — bounded read-only collectors, apart from the offline wrapper (REQ-PLAT-219)", () => {
  const closure = resolveClosure(fixtureRoot());
  it("reads each artifact's publish instant with its basis and raw digest, through GET and HEAD only, without credentials or redirects", async () => {
    const calls = [];
    const r = await collectReadings(closure, recorded(closure, { calls }));
    expect(r.ok).toBe(true);
    expect(r.value).toHaveLength(closure.artifacts.length);
    for (const x of r.value) {
      expect(x).toMatchObject({
        schema: IDS.reading,
        basis: "origin-tls",
        error: null,
        sourceDigest: expect.stringMatching(/^sha256:/),
        collectedAt: before(3_600_000),
      });
    }
    expect(
      calls.every(
        (c) =>
          ["GET", "HEAD"].includes(c.method) &&
          c.redirect === "error" &&
          c.credentials === "omit" &&
          !("authorization" in (c.headers ?? {})),
      ),
    ).toBe(true);
    const b = {
      schema: IDS.bundle,
      closure,
      policyDigest: TRUSTED_POLICY_DIGEST,
      evaluatedAt: AT,
      evidence: r.value,
      expectationsDigest: null,
      reviews: [],
      collectorVersions: [r.value[0].collector],
    };
    expect(
      admitDistribution(b, policy(), { trustedPolicyDigest: TRUSTED_POLICY_DIGEST }).value.admission
        .decision,
    ).toBe("admit");
  });

  it("refuses a closure over the request budget and a response over the byte bound, and types every failure", async () => {
    const rec = recorded(closure);
    expect(
      await collectReadings(closure, { ...rec, limits: { ...DEFAULT_LIMITS, maxRequests: 3 } }),
    ).toMatchObject({ ok: false, error: { code: "supply-chain/collector-request-bound" } });
    const small = await collectReadings(closure, {
      ...rec,
      limits: { ...DEFAULT_LIMITS, maxResponseBytes: 64 },
    });
    expect(small.value.map((x) => x.error)).toContain("over-bound");
    const b = {
      schema: IDS.bundle,
      closure,
      policyDigest: TRUSTED_POLICY_DIGEST,
      evaluatedAt: AT,
      evidence: small.value,
      expectationsDigest: null,
      reviews: [],
      collectorVersions: [],
    };
    expect(
      admitDistribution(b, policy(), { trustedPolicyDigest: TRUSTED_POLICY_DIGEST }).value.admission
        .reasons,
    ).toContainEqual({ code: "collector-over-bound", artifact: "npm:fixture-runtime@1.0.0" });
    const runtimeUrl = `${DEFAULT_LIMITS.origins.npm}/fixture-runtime`;
    const declared = recorded(closure, {
      overrides: {
        [runtimeUrl]: () => new Response("{}", { headers: { "content-length": String(2 ** 40) } }),
      },
    });
    const errorOf = async (o) =>
      (
        await collectReadings(closure, recorded(closure, { overrides: { [runtimeUrl]: o } }))
      ).value.find((x) => x.artifact === "npm:fixture-runtime@1.0.0").error;
    expect(
      (await collectReadings(closure, declared)).value.find(
        (x) => x.artifact === "npm:fixture-runtime@1.0.0",
      ).error,
    ).toBe("over-bound");
    expect(
      await errorOf(() => {
        throw new TypeError("network");
      }),
    ).toBe("unavailable");
    expect(await errorOf(() => new Response("gone", { status: 404 }))).toBe("absent");
    expect(await errorOf(() => new Response("{not json", { status: 200 }))).toBe("unavailable");
    const offOrigin = await collectReadings(closure, {
      ...rec,
      limits: {
        ...DEFAULT_LIMITS,
        origins: {
          npm: "http://registry.npmjs.org",
          node: "https://nodejs.org",
          rust: "https://static.rust-lang.org",
        },
      },
    });
    expect(
      offOrigin.value
        .filter((x) => x.origin.startsWith("http:"))
        .every((x) => x.error === "unavailable"),
    ).toBe(true);
  });

  it("writes and reads nothing else: run under ambient denial with the recorded responses", () => {
    const script = `const { collectReadings } = await import(${JSON.stringify(new URL("../admission/collectors.mjs", import.meta.url).href)});
      const [closure, bodies] = JSON.parse(process.argv[1]);
      const fetchImpl = async (url, init) => new Response(init.method === "HEAD" ? null : bodies[url] ?? "{}", { status: bodies[url] || init.method === "HEAD" ? 200 : 404 });
      const r = await collectReadings(closure, { fetchImpl, now: () => new Date(0) });
      const report = globalThis.__ambient.restore();
      console.log(JSON.stringify({ report, ok: r.ok, n: r.value.length }));`;
    const bodies = Object.fromEntries(
      closure.artifacts
        .filter((a) => a.ecosystem === "npm")
        .map((a) => [
          `${DEFAULT_LIMITS.origins.npm}/${a.name}`,
          JSON.stringify({
            versions: { [a.version]: { dist: { integrity: sri(a.integrity) } } },
            time: { [a.version]: before(30 * DAY) },
          }),
        ]),
    );
    const r = run(
      process.execPath,
      [
        "--import",
        join(REPO_ROOT, "packages/contracts/test/fixtures/deny-ambient.mjs"),
        "--input-type=module",
        "-e",
        script,
        JSON.stringify([closure, bodies]),
      ],
      { env: childEnv() },
    );
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      report: { touched: [], added: [], listeners: [] },
      ok: true,
      n: closure.artifacts.length,
    });
  });
});

describe("AC7 — the evaluator stays outside the product graph and census (REQ-PLAT-218; OQ-06 A)", () => {
  const ws = (src, extra = {}) =>
    writeTree(tempDir(), {
      "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
      "package.json": { name: "heniochos-workspace", private: true },
      "docs/2_canonical_spec_artifacts/package-graph.csv": readFileSync(
        join(REPO_ROOT, "docs/2_canonical_spec_artifacts/package-graph.csv"),
        "utf8",
      ),
      "packages/contracts/package.json": { name: "@heniochos/contracts", version: "0.0.0" },
      "packages/contracts/src/index.ts": src,
      "tooling/admission/evaluate.mjs": "export {};\n",
      ...extra,
    });
  it("passes the committed tree and fails a product import of build tooling or a packaged evaluator", () => {
    expect(checkPlacement(REPO_ROOT)).toEqual([]);
    expect(checkPlacement(ws('export const a = 1;\nimport "node:fs";\n'))).toEqual([]);
    for (const src of [
      'import { evaluate } from "../../../tooling/admission/evaluate.mjs";\n',
      'export * from "heniochos-workspace/tooling/admission/evaluate.mjs";\n',
      'const m = await import("../../../tooling/lib/common.mjs");\n',
    ]) {
      expect(checkPlacement(ws(src)), src).toEqual([
        {
          rule: "REQ-PLAT-218",
          code: "product-imports-build-tooling",
          path: "packages/contracts/src/index.ts",
          line: 1,
          column: expect.any(Number),
        },
      ]);
    }
    expect(
      checkPlacement(
        ws("export {};\n", { "tooling/admission/package.json": { name: "admission" } }),
      ).map((f) => f.code),
    ).toEqual(["evaluator-is-package"]);
  });
});

describe("AC8 — content-addressed audit files and the C0 attachment refusal (REQ-PLAT-233; OQ-07 #1)", () => {
  it("names each decision by its content digest, keeps it once, and fails a rewrite", () => {
    const root = tempDir();
    const admission = admitDistribution(bundle(resolveClosure(fixtureRoot())), policy(), {
      trustedPolicyDigest: TRUSTED_POLICY_DIGEST,
    }).value.admission;
    const w = writeAudit(root, admission);
    expect(w).toEqual({
      ok: true,
      value: {
        digest: jsonDigest(admission),
        path: `${AUDIT_DIR}/${jsonDigest(admission).slice(7)}.json`,
        written: true,
      },
    });
    expect(readFileSync(join(root, w.value.path), "utf8")).toBe(`${canonicalJson(admission)}\n`);
    expect(writeAudit(root, structuredClone(admission)).value.written).toBe(false);
    expect(readAuditStore(root)).toEqual({
      records: [
        {
          name: `${w.value.digest.slice(7)}.json`,
          path: w.value.path,
          digest: w.value.digest,
          record: admission,
        },
      ],
      findings: [],
    });
    writeFileSync(
      join(root, w.value.path),
      `${canonicalJson({ ...admission, decision: "reject" })}\n`,
    );
    const pretty = `${JSON.stringify(admission, null, 2)}\n`;
    const prettyName = createHash("sha256").update(pretty.slice(0, -1)).digest("hex");
    writeFileSync(join(root, AUDIT_DIR, `${prettyName}.json`), pretty);
    writeFileSync(join(root, AUDIT_DIR, "notes.json"), "{}\n");
    expect(
      readAuditStore(root)
        .findings.map((f) => f.code)
        .sort(),
    ).toEqual(["audit-file-not-canonical", "audit-file-rewritten", "audit-file-unaddressed"]);
  });

  it("refuses a confidential attachment with a typed reason and writes nothing", () => {
    const root = tempDir();
    const closure = {
      ...resolveClosure(fixtureRoot()),
      attachments: [
        {
          name: "advisory capture",
          mediaType: "text/html",
          classification: "confidential",
          digest: `sha256:${"a".repeat(64)}`,
        },
      ],
    };
    expect(writeAudit(root, closure)).toEqual({
      ok: false,
      error: {
        kind: "refused",
        code: "supply-chain/attachment-confidential",
        reason: expect.any(String),
        path: ["attachments", 0],
      },
    });
    expect(existsSync(join(root, AUDIT_DIR))).toBe(false);
    expect(writeAudit(root, { schema: "heniochos/other@1" })).toMatchObject({
      ok: false,
      error: { code: "supply-chain/record-schema-unknown" },
    });
    expect(
      writeAudit(root, {
        ...closure,
        attachments: [{ ...closure.attachments[0], classification: "public" }],
      }).ok,
    ).toBe(true);
  });

  it("validates every committed record against its schema with T2's engine", async () => {
    const root = tempDir();
    mkdirSync(join(root, "packages/contracts"), { recursive: true });
    run("ln", [
      "-s",
      join(REPO_ROOT, "packages/contracts/dist"),
      join(root, "packages/contracts/dist"),
    ]);
    expect(await auditStoreCheck.run({ root })).toEqual({ notRun: "no-audit-records" });
    const closure = resolveClosure(fixtureRoot());
    writeAudit(root, closure);
    expect((await auditStoreCheck.run({ root })).findings).toEqual([]);
    writeAudit(root, {
      ...closure,
      artifacts: [{ ...closure.artifacts[0], categories: ["vendored"] }],
    });
    expect((await auditStoreCheck.run({ root })).findings.map((f) => f.code)).toEqual([
      "audit-record-invalid",
    ]);
    expect((await auditStoreCheck.run({ root: REPO_ROOT })).findings ?? []).toEqual([]);
  });
});

describe("the T11 contract types and the record schemas", () => {
  it("evaluates T11's verification-evidence, trust-policy and trust-verdict shapes, under the pinned policy digest", () => {
    const p = policy();
    expect(jsonDigest(p)).toBe(TRUSTED_POLICY_DIGEST);
    expect(valid(contractsSchema("trust-policy/project.1.json"), p)).toBe(true);
    expect(p.identity.schema.digest).toBe(
      jsonDigest(contractsSchema("trust-policy/project.1.json")),
    );
    const b = bundle(resolveClosure(fixtureRoot()), {}, {});
    const m = materialize(b, p);
    expect(valid(contractsSchema("trust-materialization.1.json"), m)).toBe(true);
    for (const e of m.evidence) {
      expect(valid(contractsSchema("verification-evidence.1.json"), e)).toBe(true);
    }
    // Each release-age item cites its reading by content digest, and its subject is the artifact's identity.
    const [a] = b.closure.artifacts;
    expect(m.evidence[0]).toMatchObject({
      kind: "release-age",
      source: {
        schema: { id: IDS.reading },
        digest: jsonDigest(b.evidence.find((x) => x.artifact === a.id)),
      },
      subject: {
        schema: { id: IDS.artifact, digest: jsonDigest(SCHEMAS[IDS.artifact]) },
        digest: jsonDigest({
          ecosystem: a.ecosystem,
          name: a.name,
          version: a.version,
          integrity: a.integrity,
        }),
      },
      collectedAt: b.evidence[0].collectedAt,
    });
    const r = admitDistribution(b, p, { trustedPolicyDigest: TRUSTED_POLICY_DIGEST }).value;
    expect(valid(contractsSchema("trust-verdict.1.json"), r.verdict)).toBe(true);
  });

  it("gives each record a valid 2020-12 schema that its fixtures satisfy", () => {
    for (const s of Object.values(SCHEMAS)) {
      expect(C.isSchema2020(s), s.$id).toBe(true);
    }
    const closure = resolveClosure(fixtureRoot());
    const b = bundle(closure);
    const r = admitDistribution(b, policy(), { trustedPolicyDigest: TRUSTED_POLICY_DIGEST }).value
      .admission;
    for (const [id, value] of [
      [IDS.closure, closure],
      [IDS.bundle, b],
      [IDS.admission, r],
      [IDS.reading, b.evidence[0]],
    ]) {
      expect(valid(SCHEMAS[id], value), id).toBe(true);
    }
    expect(valid(SCHEMAS[IDS.bundle], { ...b, unknownCritical: 1 })).toBe(false);
  });
});

describe("LV-11 registration", () => {
  it("registers the four admission checks, and the release-age gate is not-run without evidence or live reads", async () => {
    const ids = registry.map((e) => e.id);
    for (const id of [
      "plat-206.candidate-closure",
      "plat-207.release-age",
      "plat-233.audit-store",
      "plat-218.evaluator-placement",
    ]) {
      expect(ids).toContain(id);
    }
    expect(
      registry
        .filter((e) => e.module === "../admission/checks.mjs")
        .flatMap((e) => e.requirements)
        .sort(),
    ).toEqual([
      "REQ-ARCH-1105",
      "REQ-DX-510",
      "REQ-DX-510",
      "REQ-DX-511",
      "REQ-PLAT-206",
      "REQ-PLAT-207",
      "REQ-PLAT-208",
      "REQ-PLAT-208",
      "REQ-PLAT-210",
      "REQ-PLAT-218",
      "REQ-PLAT-219",
      "REQ-PLAT-233",
      "REQ-PLAT-615",
    ]);
    const root = fixtureRoot();
    expect(process.env.ADMISSION_LIVE).not.toBe("1");
    expect(await releaseAgeCheck.run({ root })).toEqual({
      notRun: "evidence-not-collected",
      details: { closureDigest: jsonDigest(resolveClosure(root)) },
    });
    const closure = resolveClosure(root);
    writeAudit(root, bundle(closure));
    expect(await releaseAgeCheck.run({ root })).toMatchObject({
      findings: [],
      details: { evidence: "committed", decision: "admit" },
    });
    expect(frozenLockGate(root).result.value.admission.decision).toBe("admit");
  });
});
