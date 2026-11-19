// AC2 (REQ-DX-122, REQ-SCOPE-312; SD-024; ADR-023) and AC8's gate half (REQ-ARCH-218): every
// TypeBox definition in the workspace, T2's included, has a committed generated JSON Schema
// 2020-12 file and a derived public type; the drift gate fails when a definition is edited without
// regenerating, when a generated file is edited by hand, missing or orphaned, and when a definition
// is not registered. The injections run on a copy of `contracts` built in a temporary tree.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import {
  DIALECT,
  checkDrift,
  checkPairs,
  namespacedPairsCheck,
  schemaDriftCheck,
  schemaFile,
} from "../schema/pipeline.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const PIPELINE = join(REPO_ROOT, "tooling", "schema", "pipeline.mjs");
const TSC = join(REPO_ROOT, "node_modules", "typescript", "bin", "tsc");
const C = "packages/contracts";
const { isSchema2020 } = await import(pathToFileURL(`${REPO_ROOT}/${C}/dist/index.js`).href);

/** Runs the gate (or `--write`) over `root` in a fresh process, as CI does. */
const gate = (root, write = false) => {
  const r = run(process.execPath, [
    PIPELINE,
    "--root",
    root,
    "--json",
    ...(write ? ["--write"] : []),
  ]);
  return JSON.parse(r.stdout)
    .findings.map((f) => `${f.code} ${f.path}`)
    .sort();
};
const build = (root) =>
  expect(run(process.execPath, [TSC, "-p", join(root, C, "tsconfig.build.json")]).status).toBe(0);

describe("schema pipeline and drift gate (REQ-DX-122)", () => {
  it(
    "has no drift on the real tree, through the registered check",
    async () => {
      expect(await schemaDriftCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
      expect(await checkDrift(REPO_ROOT)).toEqual([]);
    },
    WHOLE_TREE_TIMEOUT_MS,
  );

  it("commits a JSON Schema 2020-12 file for every definition, T2's four included", () => {
    for (const id of [
      "heniochos/refusal@1",
      "heniochos/issue@1",
      "heniochos/error@1",
      "heniochos/diagnostic@1",
      "heniochos/identity/store-scope@1",
      "heniochos/accounting/quantity@1",
    ]) {
      const file = join(REPO_ROOT, C, schemaFile(id));
      const schema = JSON.parse(readFileSync(file, "utf8"));
      expect([schema.$schema, schema.$id, isSchema2020(schema)]).toEqual([DIALECT, id, true]);
    }
    const types = readFileSync(join(REPO_ROOT, C, "src", "generated", "types.ts"), "utf8");
    for (const name of [
      "Refusal",
      "Issue",
      "HeniochosErrorJson",
      "Diagnostic",
      "RunRef",
      "Trial",
    ]) {
      expect(types).toMatch(new RegExp(`^export type ${name} = `, "mu"));
    }
    expect(types).not.toMatch(/typebox/u);
  });

  it("maps schema ids to files and refuses other ids", () => {
    expect([
      schemaFile("heniochos/refusal@1"),
      schemaFile("heniochos/code/code-cell@2"),
      schemaFile("acme/x@1"),
      schemaFile("heniochos/x"),
    ]).toEqual(["schemas/refusal.1.json", "schemas/code/code-cell.2.json", null, null]);
  });

  describe("on a built copy of contracts", () => {
    let root;
    beforeAll(() => {
      root = copyFromRepo(
        tempDir(),
        "tsconfig.base.json",
        `${C}/package.json`,
        `${C}/tsconfig.json`,
        `${C}/tsconfig.build.json`,
        `${C}/src`,
        `${C}/schemas`,
      );
      writeTree(root, { "pnpm-workspace.yaml": "packages:\n  - packages/*\n" });
      symlinkSync(join(REPO_ROOT, "node_modules"), join(root, "node_modules"));
      symlinkSync(join(REPO_ROOT, C, "node_modules"), join(root, C, "node_modules"));
      build(root);
    }, WHOLE_TREE_TIMEOUT_MS);

    it(
      "starts clean, then fails on a definition edited without regenerating, and clears on regeneration",
      () => {
        expect(gate(root)).toEqual([]);
        const pairs = join(root, C, "src", "sources", "pairs.ts");
        writeFileSync(
          pairs,
          readFileSync(pairs, "utf8").replace(
            '["passed", "failed", "not-run"]',
            '["passed", "failed", "not-run", "skipped"]',
          ),
        );
        build(root);
        expect(gate(root)).toEqual([
          `generated-file-drift ${C}/schemas/testkit/evidence-outcome.1.json`,
          `generated-file-drift ${C}/src/generated/types.ts`,
        ]);
        expect(gate(root, true)).toEqual([]);
        expect(gate(root)).toEqual([]);
        expect(
          readFileSync(join(root, C, "schemas", "testkit", "evidence-outcome.1.json"), "utf8"),
        ).toContain('"skipped"');
      },
      WHOLE_TREE_TIMEOUT_MS,
    );

    it(
      "fails on a hand-edited generated schema or type, a missing file and an orphan",
      () => {
        const json = join(root, C, "schemas", "run-ref.1.json");
        const types = join(root, C, "src", "generated", "types.ts");
        const original = [readFileSync(json, "utf8"), readFileSync(types, "utf8")];
        writeFileSync(
          json,
          original[0].replace('"additionalProperties": false', '"additionalProperties": true'),
        );
        appendFileSync(types, "export type Extra = string;\n");
        rmSync(join(root, C, "schemas", "turn.1.json"));
        mkdirSync(join(root, C, "schemas", "old"), { recursive: true });
        writeFileSync(join(root, C, "schemas", "old", "thing.1.json"), "{}\n");
        expect(gate(root)).toEqual([
          `generated-file-drift ${C}/schemas/run-ref.1.json`,
          `generated-file-drift ${C}/src/generated/types.ts`,
          `generated-file-missing ${C}/schemas/turn.1.json`,
          `generated-file-orphaned ${C}/schemas/old/thing.1.json`,
        ]);
        expect(gate(root, true)).toEqual([]);
        expect([
          existsSync(join(root, C, "schemas", "old", "thing.1.json")),
          readFileSync(json, "utf8") === original[0],
          readFileSync(types, "utf8") === original[1],
        ]).toEqual([false, true, true]);
      },
      WHOLE_TREE_TIMEOUT_MS,
    );

    it(
      "fails on a TypeBox definition that is not registered",
      () => {
        writeFileSync(
          join(root, C, "src", "sources", "extra.ts"),
          'import { Type } from "typebox";\nexport const ExtraSchema = Type.Object({}, { $id: "heniochos/extra@1" });\n',
        );
        build(root);
        expect(gate(root)).toEqual([`schema-source-unregistered ${C}/src/sources/extra.ts`]);
        rmSync(join(root, C, "src", "sources", "extra.ts"));
      },
      WHOLE_TREE_TIMEOUT_MS,
    );
  });
});

describe("namespaced pairs (REQ-ARCH-218)", () => {
  const sources = [
    { id: "heniochos/code/code-cell@1", schema: { type: "object", properties: { effect: {} } } },
    {
      id: "heniochos/experiments/experiment-cell@1",
      schema: { type: "object", properties: { cell: {} } },
    },
    { id: "heniochos/cell@1", schema: { type: "object" } },
    { id: "heniochos/experiments/other@1", schema: { type: "object", properties: { effect: {} } } },
  ];
  it(
    "passes two registered schemas in distinct namespaces, and the real tree through the registered check",
    async () => {
      expect(
        checkPairs(
          sources,
          [["heniochos/code/code-cell@1", "heniochos/experiments/experiment-cell@1"]],
          "p",
        ),
      ).toEqual([]);
      expect(await namespacedPairsCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
    },
    WHOLE_TREE_TIMEOUT_MS,
  );

  it("fails when a pair shares one schema id, lacks a member, is not namespaced or merges into one body", () => {
    const codes = (pair) => checkPairs(sources, [pair], "p").map((f) => f.code);
    expect(codes(["heniochos/code/code-cell@1", "heniochos/code/code-cell@1"])).toEqual([
      "pair-shares-schema-id",
    ]);
    expect(codes(["heniochos/code/code-cell@1", "heniochos/coordination/missing@1"])).toEqual([
      "pair-member-unregistered",
    ]);
    expect(codes(["heniochos/code/code-cell@1", "heniochos/cell@1"])).toEqual([
      "pair-member-not-namespaced",
    ]);
    expect(codes(["heniochos/code/code-cell@1", "heniochos/experiments/other@1"])).toEqual([
      "pair-schemas-identical",
    ]);
  });
});
