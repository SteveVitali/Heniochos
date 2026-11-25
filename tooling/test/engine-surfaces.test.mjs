// T77 AC2 (REQ-DX-200, REQ-SCOPE-110, -313, REQ-ARCH-230; ADR-256): a surface reaches the kernel only
// through the Engine interface, and `createEngine` is exported by kernel alone. Fixture workspaces over
// the real package-graph.csv; the real tree is checked too.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { checkSurfaces } from "../engine/surfaces.mjs";
import { manifest, workspace } from "./graph-fixtures.mjs";

const surface = (dir, imports) => ({
  manifest: manifest(dir),
  files: { "src/index.ts": `${imports.map((s) => `import "${s}";`).join("\n")}\nexport {};\n` },
});
const codes = (root) => checkSurfaces(root).findings.map((f) => `${f.code} ${f.path}:${f.line}`);

describe("surface clients of the engine", () => {
  it("passes a surface that imports only the engine interface, the shared types and the sdk", () => {
    const root = workspace({
      contracts: {},
      "reference-agent": surface("reference-agent", [
        "@heniochos/contracts/engine",
        "@heniochos/contracts",
        "@heniochos/sdk",
        "node:path",
      ]),
      sdk: surface("sdk", ["@heniochos/kernel", "@heniochos/ledger"]),
    });
    expect(codes(root)).toEqual([]);
    expect(checkSurfaces(root).details.surfaces).toEqual(["@heniochos/reference-agent"]);
  });
  it("finds a surface reaching a part directly, or carrying kernel semantics", () => {
    const root = workspace({
      contracts: {},
      web: surface("web", [
        "@heniochos/ledger",
        "@heniochos/kernel",
        "@heniochos/contracts/harness",
      ]),
    });
    expect(codes(root)).toEqual([
      "surface-reaches-part packages/web/src/index.ts:1",
      "surface-kernel-semantics packages/web/src/index.ts:2",
      "surface-kernel-semantics packages/web/src/index.ts:3",
    ]);
  });
  it("finds createEngine exported by any package other than kernel", () => {
    const report = JSON.stringify({ exports: { createEngine: { kind: "function" } } });
    const root = workspace({
      contracts: {},
      kernel: { files: { "api/index.api.json": report } },
      sdk: { files: { "api/index.api.json": report } },
    });
    expect(codes(root)).toEqual([
      "create-engine-outside-kernel packages/sdk/api/index.api.json:null",
    ]);
  });
  it("holds over the real tree", () => {
    expect(checkSurfaces(REPO_ROOT).findings).toEqual([]);
  });
});
