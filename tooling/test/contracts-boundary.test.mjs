// AC1 (REQ-ARCH-113; ADR-022): the contracts subpath list is committed and exported; the CI check
// fails when a cross-plane seam type is declared outside `contracts` (or outside its home subpath)
// and when `contracts` gains an I/O import or an unlisted export subpath, each injected in a fixture.
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  checkContractsBoundary,
  contractsBoundaryCheck,
  declarations,
} from "../scan/contracts-boundary.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const { contractsSubpaths, seamTypeHomes } = await import(
  pathToFileURL(`${REPO_ROOT}/packages/contracts/dist/index.js`).href
);
const lists = { subpaths: contractsSubpaths, homes: seamTypeHomes };
const exportsMap = {
  ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
  "./run": { types: "./dist/run/index.d.ts", default: "./dist/run/index.js" },
  "./package.json": "./package.json",
};

function tree(extra = {}) {
  return writeTree(tempDir(), {
    "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
    "packages/contracts/package.json": { name: "@heniochos/contracts", exports: exportsMap },
    "packages/contracts/src/index.ts":
      'import { Type } from "typebox";\nimport { Check } from "typebox/schema";\nimport { createHash } from "node:crypto";\nexport * from "./run/index.js";\nexport type Id = string;\n',
    "packages/contracts/src/run/index.ts":
      "export interface EventSink { append(): Promise<void> }\nexport interface LedgerReader {}\n",
    "packages/contracts/src/identity.ts":
      "export interface StorageConnection { readonly scope: unknown }\n",
    "packages/ledger/package.json": { name: "@heniochos/ledger" },
    "packages/ledger/src/index.ts":
      'import type { EventSink } from "@heniochos/contracts/run";\nimport { readFileSync } from "node:fs";\nexport class SqliteLedger implements EventSink { async append() {} }\n',
    "packages/ledger/test/fake.test.ts": "interface EventSink {}\n",
    ...extra,
  });
}
const codes = (root) =>
  checkContractsBoundary(root, lists).map(
    (f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`,
  );

describe("contracts boundary (REQ-ARCH-113)", () => {
  it("commits and exports the subpath list, with §2.2's five plane subpaths, and a home for every seam type", () => {
    expect(contractsSubpaths).toEqual(
      expect.arrayContaining([".", "./run", "./engine", "./compute", "./compose", "./authority"]),
    );
    expect(new Set(contractsSubpaths).size).toBe(contractsSubpaths.length);
    for (const seam of [
      "EventSink",
      "LedgerReader",
      "EffectGate",
      "ModelClient",
      "ExecHandle",
      "DecisionPoint",
      "BudgetMeter",
      "Participant",
      "Spawner",
      "Scorer",
    ]) {
      expect(contractsSubpaths).toContain(seamTypeHomes[seam]);
    }
  });

  it("passes on a clean fixture: seams in their home subpaths, contracts importing only TypeBox and node:crypto, a part using a seam it does not declare", () => {
    expect(codes(tree())).toEqual([]);
  });

  it("fails when a cross-plane seam type is declared outside contracts", () => {
    expect(
      codes(
        tree({
          "packages/ledger/src/seams.ts":
            "export interface EventSink { append(): void }\nexport type Scorer = () => number;\n",
        }),
      ),
    ).toEqual([
      "seam-type-outside-contracts packages/ledger/src/seams.ts:1",
      "seam-type-outside-contracts packages/ledger/src/seams.ts:2",
    ]);
  });

  it("fails when contracts declares a seam type outside its home subpath", () => {
    expect(
      codes(tree({ "packages/contracts/src/model.ts": "export interface ModelClient {}\n" })),
    ).toEqual(["seam-type-outside-home-subpath packages/contracts/src/model.ts:1"]);
  });

  it("fails when contracts gains an I/O import, of any form", () => {
    const io =
      'import { readFileSync } from "node:fs";\nexport { request } from "node:http";\nconst net = await import("node:net");\nconst x = await import(name);\nimport "../../ledger/src/index.js";\n';
    expect(codes(tree({ "packages/contracts/src/io.ts": io }))).toEqual(
      [1, 2, 3, 4, 5].map((l) => `contracts-io-import packages/contracts/src/io.ts:${l}`),
    );
  });

  it("fails when contracts/compose imports the compose part (T12 AC4, REQ-ARCH-213)", () => {
    const text =
      'import type { Plan } from "@heniochos/compose";\nexport { resolve } from "@heniochos/compose/resolve";\nexport interface Assembly {}\n';
    expect(codes(tree({ "packages/contracts/src/compose/index.ts": text }))).toEqual(
      [1, 2].map((l) => `contracts-io-import packages/contracts/src/compose/index.ts:${l}`),
    );
  });

  it("fails when the contracts export map names a subpath outside the list", () => {
    const manifest = {
      name: "@heniochos/contracts",
      exports: { ...exportsMap, "./internal": "./dist/internal.js" },
    };
    expect(codes(tree({ "packages/contracts/package.json": manifest }))).toEqual([
      "unlisted-contracts-subpath packages/contracts/package.json",
    ]);
  });

  it("reads top-level declarations of every kind", () => {
    const text =
      "export interface A {}\ntype B = 1;\nclass C {}\nenum D { x }\nfunction E() {}\nexport const F = 1, G = 2;\nfunction outer() { interface Inner {} }\n";
    expect(declarations(text, "x.ts").map((d) => d.name)).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "outer",
    ]);
  });

  it("passes on the real tree, through the registered check", async () => {
    expect(await contractsBoundaryCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
  });
});
