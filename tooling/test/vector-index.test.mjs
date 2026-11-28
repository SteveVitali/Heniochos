// T90b deliverable 4 (T90 AC5 (moved); REQ-POS-1308; ADR-289): the no-vector-index check passes on the
// clean tree, before and after the seeded runs, and fails on each of three seeds in a C0 package, each
// in a per-test temporary copy that holds only what the check and `readInputs` read: a direct
// dependency, a package reached only through the seeded lock's runtime closure, and a module. A seed
// in a non-C0 package, or a listed package in devDependencies only, yields no finding; with its clause
// removed, each seed goes unfound. Nothing is written in the real tree.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import registry from "../lv11/registry.mjs";
import {
  CODES,
  VECTOR_PACKAGES,
  checkVectorIndex,
  exportedNames,
  vectorIndexCheck,
} from "../scan/vector-index.mjs";
import { fixtureWorkspace } from "./helpers.mjs";

const manifest = (name, more = {}) => ({ name: `@heniochos/${name}`, version: "0.0.0", ...more });
/** A lock with the importers' dependencies (`[path, kind, name, version]`) and the packages' snapshots. */
function lock(importers, snapshots = {}) {
  const lines = ["lockfileVersion: '9.0'", "", "importers:", "", "  .: {}", ""];
  const byPath = Object.groupBy(importers, ([path]) => path);
  for (const [path, deps] of Object.entries(byPath)) {
    lines.push(`  ${path}:`);
    for (const [kind, list] of Object.entries(Object.groupBy(deps, ([, k]) => k))) {
      lines.push(`    ${kind}:`);
      for (const [, , name, version] of list) {
        lines.push(
          `      ${name}:`,
          `        specifier: ${version}`,
          `        version: ${version}`,
        );
      }
    }
    lines.push("");
  }
  const keys = Object.keys(snapshots).sort();
  lines.push("packages:", "", ...keys.flatMap((k) => [`  ${k}: {}`, ""]), "snapshots:", "");
  for (const k of keys) {
    const deps = Object.entries(snapshots[k]);
    lines.push(
      deps.length ? `  ${k}:` : `  ${k}: {}`,
      ...(deps.length ? ["    dependencies:", ...deps.map(([n, v]) => `      ${n}: ${v}`)] : []),
      "",
    );
  }
  return lines.join("\n");
}
/** A temporary workspace over the real graph: a root manifest, `files`, and an empty lock unless given. */
const seeded = (files) =>
  fixtureWorkspace({
    "package.json": { name: "fixture", private: true },
    "packages/kernel/package.json": manifest("kernel"),
    "packages/kernel/src/index.ts": "export const kernel = 1;\n",
    "pnpm-lock.yaml": lock([]),
    ...files,
  });
const codes = (root, clauses) =>
  checkVectorIndex(root, clauses).findings.map((f) => [f.path, f.code, f.line !== null]);
const INDEX = VECTOR_PACKAGES[0].name;

describe("the no-vector-index check (REQ-POS-1308)", () => {
  it("passes on the clean tree with no finding, and is registered on LV-11 with REQ-POS-1308", async () => {
    const r = await vectorIndexCheck.run({ root: REPO_ROOT });
    expect(r.findings).toEqual([]);
    expect(r.details.members).toBeGreaterThan(0);
    const entry = registry.find((e) => e.id === "pos-1308.no-code-vector-index");
    expect(entry?.requirements).toEqual(["REQ-POS-1308"]);
    expect(registry.at(-1)).toBe(entry);
  });

  it("fails on a direct vector-index dependency in a C0 package's manifest", () => {
    const root = seeded({
      "packages/kernel/package.json": manifest("kernel", { dependencies: { [INDEX]: "3.0.0" } }),
    });
    expect(codes(root)).toEqual([["packages/kernel/package.json", CODES.dependency, true]]);
    expect(codes(root, ["lock", "module"])).toEqual([]);
  });

  it("fails on a vector-index package reached only through the seeded lock's runtime closure", () => {
    const root = seeded({
      "packages/tools/package.json": manifest("tools", { dependencies: { "left-pad": "1.3.0" } }),
      "pnpm-lock.yaml": lock([["packages/tools", "dependencies", "left-pad", "1.3.0"]], {
        "left-pad@1.3.0": { [INDEX]: "3.0.0" },
        [`${INDEX}@3.0.0`]: {},
      }),
    });
    expect(codes(root)).toEqual([["pnpm-lock.yaml", CODES.dependency, true]]);
    expect(codes(root, ["manifest", "module"])).toEqual([]);
  });

  it("fails on a vector-index module in a C0 package's product source: its file name, its import and its exported name", () => {
    const root = seeded({
      "packages/context/package.json": manifest("context"),
      "packages/context/src/vector-store.ts": `import type { Index } from "${INDEX}";\nexport function createVectorIndex(): Index | undefined {\n  return undefined;\n}\n`,
      "packages/context/src/vector-store.test.ts": "export const createVectorStore = 1;\n",
    });
    const path = "packages/context/src/vector-store.ts";
    expect(codes(root)).toEqual([
      [path, CODES.module, true],
      [path, CODES.module, true],
      [path, CODES.module, true],
    ]);
    expect(codes(root, ["manifest", "lock"])).toEqual([]);
  });

  it("yields no finding for a seed in a package whose row is not C0, or a listed package in devDependencies only", () => {
    const root = seeded({
      "packages/documents/package.json": manifest("documents", {
        dependencies: { [INDEX]: "3.0.0" },
      }),
      "packages/documents/src/vector-index.ts": "export const createVectorIndex = 1;\n",
      "packages/kernel/package.json": manifest("kernel", { devDependencies: { [INDEX]: "3.0.0" } }),
      "pnpm-lock.yaml": lock(
        [
          ["packages/kernel", "devDependencies", INDEX, "3.0.0"],
          ["packages/documents", "dependencies", INDEX, "3.0.0"],
        ],
        { [`${INDEX}@3.0.0`]: {} },
      ),
    });
    expect(codes(root)).toEqual([]);
  });

  it("matches none of the vectors already in C0 product source", () => {
    const names = exportedNames(
      "export const CAPABILITY_VECTORS = [];\nexport type AccountVector = {};\nexport interface BudgetVector {}\nexport const boundedVector = 1, vector = 2;\nexport { vector as hostVector };\n",
      "vectors.ts",
    ).map((n) => n.name);
    expect(names).toEqual([
      "CAPABILITY_VECTORS",
      "AccountVector",
      "BudgetVector",
      "boundedVector",
      "vector",
      "hostVector",
    ]);
    const root = seeded({
      "packages/testkit/package.json": manifest("testkit"),
      "packages/testkit/src/vectors.ts":
        "export const EFFECT_VECTORS = [];\nexport type HostVector = {};\n",
    });
    expect(checkVectorIndex(root).members).toBe(2);
    expect(codes(root)).toEqual([]);
  });

  it("reports the same empty result on the real tree after the seeded runs", () => {
    expect(checkVectorIndex(REPO_ROOT).findings).toEqual([]);
  });
});
