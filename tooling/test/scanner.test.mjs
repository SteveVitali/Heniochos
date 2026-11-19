// AC7 (REQ-PLAT-101): the import and API scanner over core-package fixtures and the clean tree.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { packageOf, scanSource } from "../scan/imports.mjs";
import { GRAPH_FILE, checkCoreImports, curatedPackages, readGraph } from "../scan/rules.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";

const CLEAN = [
  'import { createHash } from "node:crypto";',
  'import type { TSchema } from "typebox";',
  'import { Type } from "typebox/type";',
  'export * from "./local.js";',
  'export const digest = (s: string) => createHash("sha256").update(s).digest("hex");',
  'export const u = new URL("https://example.invalid"); export const t = new TextEncoder();',
  "export const o = { Bun: 1 }; export type T = TSchema | typeof Type;",
].join("\n");

/** A workspace with `contracts` (core, curates typebox) and `model-aisdk` (a satellite). */
function workspace(contractsSource, extra = {}) {
  return writeTree(copyFromRepo(tempDir(), GRAPH_FILE), {
    "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
    "packages/contracts/package.json": { name: "@heniochos/contracts", version: "0.0.0" },
    "packages/contracts/src/index.ts": contractsSource,
    "packages/contracts/src/local.ts": "export const local = 1;\n",
    "packages/contracts/src/index.test.ts":
      'import { it } from "vitest"; import fs from "fs"; it("x", () => {});\n',
    "packages/model-aisdk/package.json": { name: "@heniochos/model-aisdk", version: "0.0.0" },
    "packages/model-aisdk/src/index.ts":
      'import { anthropic } from "@ai-sdk/anthropic";\nexport const b = typeof Bun;\nexport { anthropic };\n',
    ...extra,
  });
}
const codes = (root) => checkCoreImports(root).map((f) => `${f.code}@${f.path}:${f.line}`);

describe("core import scanner (REQ-PLAT-101)", () => {
  it("passes on the clean tree and on a clean core package", () => {
    expect(checkCoreImports(REPO_ROOT)).toEqual([]);
    expect(codes(workspace(CLEAN))).toEqual([]);
  });

  it.each([
    ['Bun.spawn(["ls"]);', "runtime-specific-api"],
    ['export const e = Deno.env.get("X");', "runtime-specific-api"],
    ["export const g = globalThis.Bun;", "runtime-specific-api"],
    ['export const g = globalThis["Deno"];', "runtime-specific-api"],
    ['import fs from "fs";', "non-node-builtin"],
    ['import { join } from "path/posix";', "non-node-builtin"],
    ['import x from "node:not-a-builtin";', "unknown-builtin"],
    ['import { z } from "zod";', "uncurated-package"],
    ['export const m = await import("lodash");', "uncurated-package"],
    ['const r = require("left-pad");', "uncurated-package"],
    ['import { Database } from "bun:sqlite";', "non-package-specifier"],
    ['export const m = await import(process.env.X ?? "");', "non-literal-specifier"],
    ['import { x } from "@heniochos/not-a-row";', "unknown-first-party"],
    ['import { y } from "../../model-aisdk/src/index.js";', "relative-import-leaves-package"],
  ])("fails on an injected %s", (line, code) => {
    expect(codes(workspace(`${CLEAN}\n${line}\n`))).toEqual([
      `${code}@packages/contracts/src/index.ts:8`,
    ]);
  });

  it("reads curated packages from the graph's third_party_runtime column", () => {
    const rows = new Map(readGraph(REPO_ROOT).map((r) => [r.package, r]));
    // package-graph.csv is a frozen spec artifact (SHA256-pinned by the manifest), so these rows are fixed.
    expect([...curatedPackages(rows.get("contracts"))]).toEqual(["typebox"]);
    expect([...curatedPackages(rows.get("documents-yaml"))]).toEqual(["yaml"]);
    expect([...curatedPackages(rows.get("sandbox-local"))]).toEqual([]);
  });

  it("locates references and ignores member names that only look like runtime APIs", () => {
    const { imports, runtimeApis } = scanSource(
      'import a from "a";\nconst x = { Bun: 1 }; x.Deno;\nexport type Q = import("q").T;\nBun.x;\n',
      "f.ts",
    );
    expect(imports).toEqual([
      { specifier: "a", line: 1, column: 15 },
      { specifier: "q", line: 3, column: 24 },
    ]);
    expect(runtimeApis).toEqual([{ line: 4, column: 1 }]);
    expect(["@a/b/c", "d/e", "./f", "node:fs", "bun:x"].map(packageOf)).toEqual([
      "@a/b",
      "d",
      null,
      null,
      null,
    ]);
  });
});
