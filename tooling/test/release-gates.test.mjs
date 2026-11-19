// AC7 (REQ-PLAT-411): each release gate with a passing and a failing fixture, and not-run (never a
// pass) while nothing it covers has landed.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { writeApi } from "../api/report.mjs";
import {
  abortCovered,
  checkAbortCleanup,
  checkErrorBrands,
  checkExamples,
  checkGeneratedDrift,
  checkUntrustedSchemas,
} from "../release-gates/gates.mjs";
import { fixtureWorkspace } from "./helpers.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const manifest = (
  name,
  exports = { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } },
) => ({ name: `@heniochos/${name}`, version: "0.1.0", type: "module", exports });
const codes = (r) => r.findings.map((f) => [f.code, f.path, f.line]);

describe("generated-artifact drift (REQ-PLAT-411)", () => {
  it(
    "passes over the real tree, with each generator's state",
    async () => {
      const r = await checkGeneratedDrift(REPO_ROOT);
      expect(r.findings).toEqual([]);
      expect(r.details.generators).toEqual({
        schemas: "pass",
        registry: "pass",
        "api-reports": "pass",
        docs: "not-run: no-docs-generator-landed",
      });
    },
    WHOLE_TREE_TIMEOUT_MS,
  );

  it("fails on a drifted generated file, and is not-run with nothing to cover", async () => {
    const root = fixtureWorkspace({
      "packages/ledger/package.json": manifest("ledger"),
      "packages/ledger/dist/index.d.ts": "export declare const x: 1;\n",
    });
    await writeApi(root);
    const path = join(root, "packages/ledger/api/index.api.json");
    writeFileSync(path, readFileSync(path, "utf8").replace('"const"', '"let"'));
    expect(codes(await checkGeneratedDrift(root))).toEqual([
      ["api-report-drift", "packages/ledger/api/index.api.json", null],
    ]);
    expect(await checkGeneratedDrift(fixtureWorkspace({}))).toMatchObject({
      notRun: "no-generator-armed",
    });
  });
});

describe("examples on public exports only (REQ-PLAT-411)", () => {
  const base = {
    "packages/contracts/package.json": manifest("contracts", {
      ".": { types: "./dist/index.d.ts" },
      "./run": { types: "./dist/run/index.d.ts" },
      "./package.json": "./package.json",
    }),
  };
  it("passes public imports and fails deep, relative, unknown and unresolvable ones", () => {
    const good = fixtureWorkspace({
      ...base,
      "examples/minimal/main.ts":
        'import { ok } from "@heniochos/contracts";\nimport type { EventSink } from "@heniochos/contracts/run";\nimport { readFileSync } from "node:fs";\nimport { helper } from "./helper.js";\n',
      "examples/minimal/helper.ts": "export const helper = 1;\n",
    });
    expect(checkExamples(good)).toEqual({ findings: [], details: { examples: 2 } });
    const bad = fixtureWorkspace({
      ...base,
      "packages/contracts/examples/use.ts":
        'import { x } from "@heniochos/contracts/dist/errors.js";\nimport { y } from "../src/errors.js";\nimport { z } from "@heniochos/nowhere";\nconst m = await import(name);\n',
    });
    expect(codes(checkExamples(bad))).toEqual([
      ["example-non-public-import", "packages/contracts/examples/use.ts", 1],
      ["example-relative-import", "packages/contracts/examples/use.ts", 2],
      ["example-package-unknown", "packages/contracts/examples/use.ts", 3],
      ["example-import-unresolvable", "packages/contracts/examples/use.ts", 4],
    ]);
  });

  it("is not-run until an example lands (the real tree has none yet)", () => {
    expect(checkExamples(fixtureWorkspace(base))).toEqual({
      notRun: "no-example-landed",
      details: { examples: 0 },
    });
  });
});

describe("duplicate error brands (REQ-PLAT-411)", () => {
  it("passes over the real tree", () => {
    expect(checkErrorBrands(REPO_ROOT).findings).toEqual([]);
  });

  it("fails two brands for one code, a second brand, and an error class outside the family", () => {
    const src = [
      'import { ContractViolation, HeniochosError, RefusedError, refusal } from "@heniochos/contracts";',
      'export const a = () => new RefusedError("ledger", refusal("bad_config", "r"));',
      'export const b = () => new ContractViolation("ledger/bad_config", "rule", "m");',
      "export class StoreError extends HeniochosError {}",
      'export const c = () => new StoreError("ledger/torn", "m");',
      'export const d = () => new HeniochosError("ledger/torn", "m");',
      "export class LedgerError extends Error {}",
      'const BRAND = Symbol.for("ledger.error");',
    ].join("\n");
    const root = fixtureWorkspace({
      "packages/ledger/package.json": manifest("ledger"),
      "packages/ledger/src/index.ts": src,
    });
    expect(codes(checkErrorBrands(root))).toEqual([
      ["error-class-outside-family", "packages/ledger/src/index.ts", 7],
      ["duplicate-error-brand", "packages/ledger/src/index.ts", 3],
      ["duplicate-error-brand", "packages/ledger/src/index.ts", 6],
      ["second-error-brand", "packages/ledger/src/index.ts", 8],
    ]);
    expect(checkErrorBrands(fixtureWorkspace({}))).toMatchObject({
      notRun: "no-product-package-landed",
    });
  });
});

describe("cleanup on abort (REQ-PLAT-411)", () => {
  const scenarios = (body) =>
    fixtureWorkspace({
      "packages/ledger/package.json": manifest("ledger"),
      "packages/ledger/test/release-gates/abort.mjs": body,
    });
  const stream = (
    loop,
    released = "!open",
  ) => `export const abortScenarios = [{ name: "s", open: (signal) => { let open = true;
    async function* gen() { try { ${loop} } finally { open = false; } }
    return { stream: gen(), released: () => ${released} }; } }];\n`;

  it("passes a stream that ends and releases on abort", async () => {
    expect(
      await checkAbortCleanup(
        scenarios(
          stream(
            "while (!signal.aborted) { yield 1; await new Promise((r) => setTimeout(r, 5)); }",
          ),
        ),
      ),
    ).toEqual({ findings: [], details: { covered: 1, scenarios: 1 } });
    expect(
      (
        await checkAbortCleanup(
          scenarios(
            'export const abortScenarios = [];\nexport const noAbortScenario = "no cancellable operation";\n',
          ),
        )
      ).findings,
    ).toEqual([]);
  });

  it("fails a stream left open after abort, a held resource, and a missing or empty scenario module", async () => {
    expect(codes(await checkAbortCleanup(scenarios(stream("while (true) yield 1;"))))).toEqual([
      ["stream-open-after-abort", "packages/ledger/test/release-gates/abort.mjs", null],
    ]);
    expect(
      codes(
        await checkAbortCleanup(scenarios(stream("yield 1; await new Promise(() => {});"))),
      )[0][0],
    ).toBe("stream-open-after-abort");
    expect(
      codes(
        await checkAbortCleanup(
          scenarios(
            stream(
              "while (!signal.aborted) { yield 1; await new Promise((r) => setTimeout(r, 5)); }",
              "false",
            ),
          ),
        ),
      )[0][0],
    ).toBe("resource-held-after-abort");
    expect(
      codes(await checkAbortCleanup(scenarios("export const abortScenarios = [];\n")))[0][0],
    ).toBe("abort-scenarios-empty");
    expect(
      codes(
        await checkAbortCleanup(
          fixtureWorkspace({ "packages/ledger/package.json": manifest("ledger") }),
        ),
      )[0][0],
    ).toBe("abort-scenario-missing");
  });

  it("is not-run until a covered C0 part lands (contracts and C1 packages are not covered)", async () => {
    const root = fixtureWorkspace({
      "packages/contracts/package.json": manifest("contracts"),
      "packages/trace/package.json": manifest("trace"),
    });
    expect(await checkAbortCleanup(root)).toEqual({
      notRun: "no-covered-package-landed",
      details: { covered: 0 },
    });
  });

  it("on the tree, is not-run exactly when no covered C0 part has landed, and otherwise runs each covered part's scenarios", async () => {
    const covered = abortCovered(REPO_ROOT).length;
    expect(await checkAbortCleanup(REPO_ROOT)).toMatchObject(
      covered ? { findings: [], details: { covered } } : { notRun: "no-covered-package-landed" },
    );
  });
});

describe("untrusted-schema execution (REQ-PLAT-411)", () => {
  it("passes contracts' scenarios over the hostile schemas under the code-generation trap", () => {
    expect(checkUntrustedSchemas(REPO_ROOT)).toEqual({
      findings: [],
      details: { covered: 1, scenarios: 3 },
    });
  });

  it("fails a scenario that reaches a code generator, a missing contracts scenario, and is not-run with nothing covered", () => {
    const root = fixtureWorkspace({
      "packages/tools/package.json": manifest("tools"),
      "packages/tools/test/release-gates/untrusted-schema.mjs":
        'export const untrustedSchemaScenarios = [{ name: "compile", run: (schema) => new Function("s", "return s")(schema) }];\n',
      "packages/contracts/package.json": manifest("contracts"),
    });
    expect(codes(checkUntrustedSchemas(root))).toEqual([
      [
        "untrusted-schema-scenario-missing",
        "packages/contracts/test/release-gates/untrusted-schema.mjs",
        null,
      ],
      ["untrusted-schema-codegen", "packages/tools/test/release-gates/untrusted-schema.mjs", null],
    ]);
    const plain = fixtureWorkspace({
      "packages/tools/package.json": manifest("tools"),
      "packages/tools/test/release-gates/untrusted-schema.mjs":
        'export const untrustedSchemaScenarios = [{ name: "read", run: (schema) => JSON.stringify(schema) }];\n',
    });
    expect(checkUntrustedSchemas(plain)).toEqual({
      findings: [],
      details: { covered: 1, scenarios: 1 },
    });
    expect(
      checkUntrustedSchemas(
        fixtureWorkspace({ "packages/ledger/package.json": manifest("ledger") }),
      ),
    ).toEqual({ notRun: "no-covered-package-landed", details: { covered: 0 } });
  });
});
