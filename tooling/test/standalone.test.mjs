// T19 (SD-048; ADR-101): CI-11a, the CI side of the conformance kits. AC3: S0 fails an injected graph
// violation through T8's rules, S1 a kit that reaches a non-public export, and S2's module-load probe a
// part that loads a kernel module. AC6: the standalone-set check fails a C0 standalone-required part with
// no kit or no smallest adopter, or one whose adopter loads a kernel, composer or server. AC9: testkit's
// own kit passes through its own runner. Fixture parts are fixture packages, never product code. T76a
// (ADR-255): a kit's child runs under its own cap, and examples and censuses keep the default. ADR-263:
// a failed kit names each failed case in the check's details and in the krn-221 case's message.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { CHILD_TIMEOUT_MS, KIT_CHILD_TIMEOUT_MS } from "../graph/example-run.mjs";
import { gateInputs } from "../graph/gate.mjs";
import { loadTestkit } from "../kits/evidence.mjs";
import {
  KIT,
  conformanceKitsCheck,
  forbiddenModules,
  kitOutcome,
  partsOf,
  publicApiFindings,
  runKit,
  staticStage,
  standaloneSetCheck,
} from "../kits/standalone.mjs";
import { manifest, workspace } from "./graph-fixtures.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const T = await loadTestkit(REPO_ROOT);
/** A built fixture package whose entry exports `attach`, which loads `load` (a computed specifier) when given. */
const part = (load = null, extra = {}) => ({
  ...extra,
  files: {
    "dist/index.js": `export async function attach() { ${load ? `await import(["@heniochos", ${JSON.stringify(load)}].join("/"));` : ""} return {}; }\n`,
    "dist/index.d.ts": "export declare function attach(): Promise<{}>;\n",
    ...extra.files,
  },
});
const KIT_FILE = (pkg) =>
  `import { attach } from "@heniochos/${pkg}";\nexport const kit = { part: "${pkg}", tier: "C0" as const, adopt: () => attach() };\n`;
const kitAt = (pkg) => ({ [KIT]: KIT_FILE(pkg) });
const INDEX = "part,example,packages,tier,status\n";
const codes = (r) => r.findings.map((f) => `${f.code} ${f.path}`);
/** Every failed kit case the check's details name, as `part stage name: reason` (ADR-263). */
const failedCases = (result) =>
  Object.entries(result.details?.parts ?? {})
    .flatMap(([p, s]) => (s.failed ?? []).map((c) => `${p} ${c.stage} ${c.name}: ${c.reason}`))
    .join("; ");
/** A part run, a child process and the gate's import probes: seconds under the parallel suite. */
const HEAVY = 120_000;

describe("testkit's own kit through its own runner (AC9) and CI-11a over the tree", () => {
  it(
    "passes testkit's kit: S0 and S1 from the CI side, S2 with the module-load probe, S3 over the bounded fake part kit",
    () => {
      const r = runKit({ root: REPO_ROOT, part: "testkit", file: `packages/testkit/${KIT}` });
      expect(r.status).toBe("ran");
      expect(T.validateConformanceReport(r.report).ok).toBe(true);
      expect(r.report.summary).toEqual({ status: "passed", required: ["S0", "S1"] });
      for (const s of ["S0", "S1", "S2", "S3"]) {
        expect(r.report.stages[s].outcome, s).toBe("passed");
      }
      expect(r.report.stages.S2.details.at(-1)).toEqual({
        name: "s2.module-load",
        outcome: "passed",
      });
      expect(r.report.implDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    },
    HEAVY,
  );

  it(
    "krn-221.conformance-kits: no landed part's kit fails, contracts records its S0, and the check passes only when every part's report passed",
    async () => {
      // Invariants of the real tree, whichever parts have landed (BM-TEST-01).
      const result = await conformanceKitsCheck.run({ root: REPO_ROOT });
      expect(result.findings ?? [], failedCases(result)).toEqual([]);
      const parts = result.details.parts;
      expect(parts.contracts).toMatchObject({ status: "passed", required: ["S0"] });
      expect(parts.testkit.plan).toEqual({
        digest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/),
      });
      for (const [p, s] of Object.entries(parts)) {
        expect(["passed", "not-run", "blocked", "unavailable", "skipped"], p).toContain(s.status);
      }
      expect(result.notRun).toBe(
        Object.values(parts).every((s) => s.status === "passed") ? undefined : "kit-not-run",
      );
    },
    WHOLE_TREE_TIMEOUT_MS,
  );
});

describe("a failed kit names its cases (ADR-263)", () => {
  it(
    "puts an injected failing S3 case's stage, name and reason in the part's details and in the krn-221 message, with the finding's shape unchanged",
    () => {
      const kit = `import { attach } from "@heniochos/ledger";\nexport const kit = { part: "ledger", tier: "C0" as const, adopt: () => attach(), scenarios: [{ id: "s3.injected-failure", run: async () => [{ name: "held", holds: false }] }] };\n`;
      const root = workspace({ contracts: {}, ledger: part(null, { files: { [KIT]: kit } }) });
      const where = `packages/ledger/${KIT}`;
      const r = runKit({ root, part: "ledger", file: where, workspace: REPO_ROOT });
      expect(r.status).toBe("ran");
      const { findings, entry } = kitOutcome(T, r.report, where);
      expect(findings).toContainEqual({
        rule: "REQ-KRN-222",
        code: "kit.s3-failed",
        path: where,
        line: null,
        column: null,
      });
      expect(entry.stages.S3).toBe("failed");
      expect(entry.failed).toContainEqual({
        stage: "S3",
        name: "s3.injected-failure",
        reason: "scenario-assertion-failed",
      });
      const result = { findings, details: { parts: { ledger: entry } } };
      expect(() => expect(result.findings, failedCases(result)).toEqual([])).toThrow(
        /ledger S3 s3\.injected-failure: scenario-assertion-failed/u,
      );
    },
    HEAVY,
  );
});

describe("the CI-side stages (AC3)", () => {
  it(
    "S0 fails an injected graph violation through T8's rules, and passes a clean part",
    () => {
      const bad = workspace({
        contracts: {},
        kernel: {},
        ledger: {
          manifest: manifest("ledger", { dependencies: { "@heniochos/kernel": "workspace:*" } }),
        },
      });
      const inputs = gateInputs(bad);
      expect(
        staticStage(bad, partsOf(inputs).get("ledger"), inputs).map((a) => a.reason),
      ).toContain("r3.part-depends-on-composition");
      const good = workspace({ contracts: {}, ledger: {} });
      expect(staticStage(good, partsOf(gateInputs(good)).get("ledger"))).toEqual([
        { name: "s0.static-isolation", outcome: "passed" },
      ]);
    },
    HEAVY,
  );

  it("S1 fails a kit that reaches a non-public export: a deep import, a relative import out of its directory, an unexported name, a computed import", () => {
    const root = workspace({
      contracts: {},
      ledger: {
        files: {
          "api/index.api.json": { exports: { open: {} } },
          [KIT]:
            'import { open } from "@heniochos/ledger";\nimport "@heniochos/ledger/internal";\nimport { x } from "../src/index.js";\nimport { close } from "@heniochos/ledger";\nconst name = "x";\nawait import(name);\nexport { open, x, close };\n',
        },
      },
    });
    const kit = join(root, "packages/ledger", KIT);
    expect(
      publicApiFindings(
        root,
        kit,
        join(root, "packages/ledger/test"),
        gateInputs(root).members,
      ).map((f) => `${f.code} ${f.line}`),
    ).toEqual([
      "s1.deep-import 2",
      "s1.relative-import-leaves-kit 3",
      "s1.not-exported 4",
      "s1.non-literal-import 6",
    ]);
    const clean = workspace({
      contracts: {},
      ledger: {
        files: {
          "api/index.api.json": { exports: { open: {} } },
          [KIT]: 'import { open } from "@heniochos/ledger";\nexport { open };\n',
        },
      },
    });
    expect(
      publicApiFindings(
        clean,
        join(clean, "packages/ledger", KIT),
        join(clean, "packages/ledger/test"),
        gateInputs(clean).members,
      ),
    ).toEqual([]);
  });

  it(
    "S2's module-load probe fails a part that loads a kernel module, and passes one that loads none",
    () => {
      const tree = (load) =>
        workspace({ contracts: {}, kernel: {}, ledger: part(load, { files: kitAt("ledger") }) });
      const loads = runKit({
        root: tree("kernel"),
        part: "ledger",
        file: `packages/ledger/${KIT}`,
        workspace: REPO_ROOT,
      });
      expect(loads.status).toBe("ran");
      expect(loads.report.stages.S2.details).toContainEqual({
        name: "s2.module-load",
        outcome: "failed",
        reason: "kernel-module-loaded",
      });
      expect(loads.report.stages.S2.outcome).toBe("failed");
      const clean = runKit({
        root: tree(null),
        part: "ledger",
        file: `packages/ledger/${KIT}`,
        workspace: REPO_ROOT,
      });
      expect(clean.report.stages.S2.details).toEqual([
        { name: "s2.bare-loop", outcome: "passed" },
        { name: "s2.module-load", outcome: "passed" },
      ]);
    },
    HEAVY,
  );

  it("the probe refuses the kernel, an undeclared compose, a composition and an undeclared part, and allows the part's own graph closure", () => {
    const root = workspace({
      contracts: {},
      kernel: {},
      compose: {},
      sdk: {},
      budget: {},
      ledger: {},
      testkit: {},
    });
    const inputs = gateInputs(root);
    const codes = forbiddenModules(inputs, partsOf(inputs).get("ledger"))
      .map((f) => [f.prefix.split("/packages/")[1], f.code])
      .sort();
    expect(codes).toEqual([
      ["budget/", "undeclared-part-loaded"],
      ["compose/", "composer-module-loaded"],
      ["kernel/", "kernel-module-loaded"],
      ["sdk/", "composition-module-loaded"],
    ]);
  });

  it("admits the ledger store only in effects' probe, and only beside its SD-080 devDependency (ADR-247)", () => {
    const dev = {
      devDependencies: {
        "@heniochos/contracts": "workspace:*",
        "@heniochos/ledger": "workspace:*",
      },
    };
    const forbidden = (packages, part) => {
      const inputs = gateInputs(workspace({ contracts: {}, ledger: {}, testkit: {}, ...packages }));
      return forbiddenModules(inputs, partsOf(inputs).get(part))
        .map((f) => [f.prefix.split("/packages/")[1], f.code])
        .sort();
    };
    expect(
      forbidden({ effects: { manifest: manifest("effects", dev) }, budget: {} }, "effects"),
    ).toEqual([["budget/", "undeclared-part-loaded"]]);
    expect(forbidden({ effects: {} }, "effects")).toEqual([["ledger/", "undeclared-part-loaded"]]);
    expect(forbidden({ budget: { manifest: manifest("budget", dev) } }, "budget")).toEqual([
      ["ledger/", "undeclared-part-loaded"],
    ]);
  });
});

describe("the standalone-set check (AC6)", () => {
  it(
    "fails a C0 standalone-required part with no kit, one with no smallest adopter, and adopters that load a kernel, composer or server",
    async () => {
      const example = (pkg) =>
        `import { attach } from "@heniochos/${pkg}";\nexport const adopt = () => attach();\n`;
      const root = workspace(
        {
          contracts: {},
          kernel: {},
          compose: {},
          server: {},
          ledger: part(),
          budget: part(null, { files: kitAt("budget") }),
          effects: part("kernel", { files: kitAt("effects") }),
          model: part("compose", { files: kitAt("model") }),
          sandbox: part("server", { files: kitAt("sandbox") }),
          strategies: part(null, { files: kitAt("strategies") }),
        },
        {
          files: {
            "package.json": { type: "module" },
            "examples/index.csv": `${INDEX}ledger,examples/ledger.ts,ledger,C0,\nbudget,,budget,C0,planned\neffects,examples/effects.ts,effects,C0,\nmodel,examples/model.ts,model,C0,\nsandbox,examples/sandbox.ts,sandbox,C0,\nstrategies,examples/strategies.ts,strategies,C0,\n`,
            ...Object.fromEntries(
              ["ledger", "effects", "model", "sandbox", "strategies"].map((p) => [
                `examples/${p}.ts`,
                example(p),
              ]),
            ),
          },
        },
      );
      const result = await standaloneSetCheck.run({ root, workspace: REPO_ROOT });
      expect(codes(result).sort()).toEqual([
        "adopter-loads-composer examples/model.ts",
        "adopter-loads-kernel examples/effects.ts",
        "adopter-loads-server examples/sandbox.ts",
        "adopter-missing examples/index.csv",
        "kit-missing packages/ledger/package.json",
      ]);
      expect(result.details.parts).toMatchObject({
        ledger: "fail",
        budget: "fail",
        effects: "fail",
        model: "fail",
        sandbox: "fail",
        strategies: "pass",
        authority: "not-landed",
        keystore: "not-landed",
        evals: "not-landed",
        documents: "not-landed",
      });
      expect(result.details.nextTier).toEqual(["context", "tools", "instructions", "verify"]);
    },
    HEAVY,
  );

  it(
    "is not-run, never a pass, while a C0 standalone-required part has not landed; the real tree has none failing",
    async () => {
      const root = workspace(
        { contracts: {}, strategies: part(null, { files: kitAt("strategies") }) },
        {
          files: {
            "package.json": { type: "module" },
            "examples/index.csv": `${INDEX}strategies,examples/s.ts,strategies,C0,\n`,
            "examples/s.ts":
              'import { attach } from "@heniochos/strategies";\nexport const adopt = () => attach();\n',
          },
        },
      );
      expect(await standaloneSetCheck.run({ root, workspace: REPO_ROOT })).toEqual({
        notRun: "standalone-part-not-landed",
        details: expect.objectContaining({
          parts: expect.objectContaining({ strategies: "pass", ledger: "not-landed" }),
        }),
      });
      const real = await standaloneSetCheck.run({ root: REPO_ROOT });
      expect(real.findings ?? []).toEqual([]);
      for (const [p, s] of Object.entries(real.details.parts)) {
        expect(["pass", "not-landed"], p).toContain(s);
      }
    },
    WHOLE_TREE_TIMEOUT_MS,
  );
});

describe("the kit child's cap (ADR-255)", () => {
  // The operator's answer of 2026-11-20T22:40:47Z: kits run under 180 s; examples and censuses keep 60 s.
  const calls = (file, fn) => {
    const sf = ts.createSourceFile(file, readFileSync(join(REPO_ROOT, file), "utf8"), 99, true);
    const out = [];
    const visit = (n) => {
      const inside = ts.findAncestor(n, (a) => ts.isFunctionDeclaration(a) && a.name?.text === fn);
      if (ts.isCallExpression(n) && n.expression.getText() === "runInChild" && inside) {
        const member = n.arguments[0].properties.find((m) => m.name?.getText() === "timeout");
        out.push(member ? member.initializer.getText() : "default");
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    return out;
  };
  it("runs every kit under KIT_CHILD_TIMEOUT_MS, and examples and censuses under the default", () => {
    expect(KIT_CHILD_TIMEOUT_MS).toBe(3 * CHILD_TIMEOUT_MS);
    expect(calls("tooling/kits/standalone.mjs", "runKit")).toEqual(["KIT_CHILD_TIMEOUT_MS"]);
    expect(calls("tooling/graph/example-run.mjs", "runExampleOnBareLoop")).toEqual(["default"]);
    expect(calls("tooling/kits/census.mjs", "runCompositionCensus")).toEqual(["default"]);
  });
});
