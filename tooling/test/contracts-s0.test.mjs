// T7 AC2 (REQ-ARCH-913; spec §2.4 invariants 1 and 5; ADR-045): contracts S0, run from the CI side,
// passes on the tree and fails on each injected fixture: an I/O import, a second runtime dependency,
// and a module with an import side effect, found in source or by the import probe.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  builtModules,
  contractsS0Check,
  probeImports,
  runContractsS0,
} from "../kits/contracts-s0.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const P = "packages/contracts";
const clean = {
  [`${P}/package.json`]: {
    name: "@heniochos/contracts",
    version: "0.0.0",
    dependencies: { typebox: "1.4.4" },
    devDependencies: { "@standard-schema/spec": "1.1.0" },
  },
  [`${P}/src/index.ts`]: [
    'import { Type } from "typebox";',
    'import { Check } from "typebox/schema";',
    'import { createHash } from "node:crypto";',
    'export * from "./ids.js";',
    "export const Id = Type.String();",
    'export const digest = (s: string): string => createHash("sha256").update(s).digest("hex");',
    'export class Brand extends Error { static { Object.defineProperty(this.prototype, "name", { value: "Brand" }); this.tag = 1; } static readonly limit = Check.length; }',
    "export enum Kind { A = 1 }",
    "export const lazy = () => { globalThis.later = 1; };",
    "",
  ].join("\n"),
  [`${P}/src/ids.ts`]:
    "export type RunId = string;\nexport const pattern = /^[a-z]+$/u;\nexport const table = Object.freeze({ a: 1 });\n",
  [`${P}/test/io.test.ts`]: 'import { readFileSync } from "node:fs";\nglobalThis.x = 1;\n',
  [`${P}/dist/index.js`]:
    'export * from "./ids.js";\nexport const Id = Object.freeze({ type: "string" });\n',
  [`${P}/dist/ids.js`]:
    "export const pattern = /^[a-z]+$/u;\nexport const table = Object.freeze({ a: 1 });\n",
};
const tree = (extra = {}) => writeTree(tempDir(), { ...clean, ...extra });
const codes = (root) =>
  runContractsS0(root, join(root, P)).findings.map(
    (f) => `${f.code} ${f.path.replace(`${P}/`, "")}${f.line ? `:${f.line}` : ""}`,
  );

describe("contracts S0 (REQ-ARCH-913)", () => {
  it("passes on the tree: TypeBox the one runtime dependency, no I/O import, nothing done at import", () => {
    const { findings, details } = contractsS0Check.run({ root: REPO_ROOT });
    expect(findings).toEqual([]);
    expect(details).toMatchObject({ stage: "S0", part: "contracts" });
    expect(details.modules).toBeGreaterThan(0);
  });

  it("probes every export-map entry's built module, so each subpath's types join the stage (T9's run and compute among them)", () => {
    const dir = join(REPO_ROOT, "packages", "contracts");
    const { exports } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const probed = new Set(builtModules(dir).order);
    const entries = Object.values(exports).flatMap((v) =>
      typeof v === "object" ? [resolve(dir, v.default)] : [],
    );
    expect(entries.length).toBeGreaterThan(1);
    for (const e of entries) {
      expect(probed.has(e), e).toBe(true);
    }
  });

  it("passes a clean fixture: TypeBox, node:crypto, pure initializers, a class configuring itself, deferred bodies and test files", () => {
    expect(codes(tree())).toEqual([]);
  });

  it("fails on each I/O import (node:fs, node:net, node:child_process, a bare built-in) and on any other import it cannot admit", () => {
    const io = [
      'import { readFileSync } from "node:fs";',
      'export { connect } from "node:net";',
      'export const spawn = () => import("node:child_process");',
      'import os from "os";',
      "export const load = (name: string) => import(name);",
      'import { z } from "zod";',
      'import type { Kit } from "@heniochos/testkit";',
      'import "../../ledger/src/index.js";',
      "",
    ].join("\n");
    expect(codes(tree({ [`${P}/src/io.ts`]: io }))).toEqual([
      "io-import src/io.ts:1",
      "io-import src/io.ts:2",
      "io-import src/io.ts:3",
      "io-import src/io.ts:4",
      "non-literal-import src/io.ts:5",
      "dependency-import src/io.ts:6",
      "dependency-import src/io.ts:7",
      "relative-import-leaves-package src/io.ts:8",
    ]);
  });

  it("fails on a second runtime dependency, in any runtime field", () => {
    const manifest = {
      name: "@heniochos/contracts",
      dependencies: { typebox: "1.4.4", zod: "4.0.0" },
      peerDependencies: { "@heniochos/testkit": "^0" },
      optionalDependencies: { fsevents: "2.3.3" },
      bundleDependencies: true,
    };
    expect(codes(tree({ [`${P}/package.json`]: manifest }))).toEqual([
      "runtime-dependency-beyond-typebox package.json:5",
      "runtime-dependency-beyond-typebox package.json:11",
      "runtime-dependency-beyond-typebox package.json:8",
      "runtime-dependency-beyond-typebox package.json:13",
    ]);
  });

  it("fails on a module whose source does something at import, at each statement or expression", () => {
    const effects = [
      '"use strict";',
      "export const a = 1;",
      "globalThis.x = 1;",
      "if (a) console.log(a);",
      "export const b = (globalThis.y = 2);",
      "export const c = await Promise.resolve(1);",
      "export class K { static n = (Error.stackTraceLimit = 0); static { delete globalThis.z; } }",
      "let n = 0;",
      "export const d = [n++];",
      "namespace Ns { console.log(1); }",
      "",
    ].join("\n");
    expect(codes(tree({ [`${P}/src/effects.ts`]: effects }))).toEqual(
      [3, 4, 5, 6, 7, 7, 9, 10].map((l) => `import-side-effect src/effects.ts:${l}`),
    );
  });

  it("fails, through the import probe, on effects hidden in initializers: the clock, a global, an active handle, a built-in prototype, ending the process, and a failing import", () => {
    const modules = {
      clock: "export const started = Date.now();\n",
      global: 'export const g = Object.defineProperty(globalThis, "seen", { value: 1 });\n',
      timer: "export const t = setInterval(() => {}, 60_000);\n",
      proto: "export const p = Object.assign(Array.prototype, { extra() { return 1; } });\n",
      exit: "export const bye = process.exit(0);\n",
    };
    const files = {
      [`${P}/dist/index.js`]: `${Object.keys(modules)
        .map((m) => `export * from "./${m}.js";`)
        .join("\n")}\nexport * from "./ids.js";\n`,
      [`${P}/dist/broken.js`]: 'throw new Error("at import");\n',
    };
    for (const [m, text] of Object.entries(modules)) {
      Object.assign(files, { [`${P}/src/${m}.ts`]: text, [`${P}/dist/${m}.js`]: text });
    }
    expect(codes(tree(files)).sort()).toEqual(
      [
        "import-failed dist/broken.js",
        ...Object.keys(modules).map((m) => `import-side-effect src/${m}.ts`),
      ].sort(),
    );
  });

  it("is an error, never a pass, when contracts is not built or the preload is missing", () => {
    expect(() =>
      contractsS0Check.run({
        root: writeTree(tempDir(), { [`${P}/package.json`]: clean[`${P}/package.json`] }),
      }),
    ).toThrow("contracts is not built");
    expect(() => probeImports(REPO_ROOT, [], { trap: join(tempDir(), "absent.mjs") })).toThrow(
      "the ambient-denial preload is missing",
    );
  });
});
