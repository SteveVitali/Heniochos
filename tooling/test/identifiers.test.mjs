// REQ-DX-132 (SD-153): the identifier lint over product source, with the grammars from the built contracts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, parseCsv } from "../lib/common.mjs";
import { checkIdentifiers, identifiersCheck, literalIdentifiers } from "../scan/identifiers.mjs";
import { GRAPH_FILE } from "../scan/rules.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";

const { validateIdentifier } = await import(
  pathToFileURL(`${REPO_ROOT}/packages/contracts/dist/index.js`).href
);

describe("identifier lint (REQ-DX-132)", () => {
  // The registries are frozen, reserved artifacts (hand-off §4.8), so this asserts over fixed inputs, not a living record.
  it.each([
    "docs/design/X1_artifacts/event-registry.csv",
    "docs/design/X1r1_artifacts/canonical-event-registry.csv",
  ])("accepts every registered event kind in %s as first-party", (file) => {
    const names = parseCsv(readFileSync(join(REPO_ROOT, file), "utf8")).map((r) => r.name);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => !validateIdentifier("eventKind", n, "first-party").ok)).toEqual([]);
  });

  it("passes on the clean tree, through the registered check", async () => {
    expect(await identifiersCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
  });

  it("finds error codes, schema ids and deprecation codes, and flags each one off its grammar", () => {
    const source = [
      'throw new HeniochosError("ledger/closed", "m");',
      'throw new ContractViolation("Ledger.Closed", "rule", "m");',
      'const s = Type.Object({}, { $id: "heniochos/refusal@1" });',
      'const t = Type.Object({}, { "$id": "acme/thing" });',
      'emitDeprecation("HENIOCHOS_DEP_0001", "m"); emitDeprecation("HENIOCHOS_DEP_1", "m");',
      'throw new HeniochosError("_acme/quota", "m");',
      "throw new HeniochosError(code, `dynamic ${x}`);",
    ].join("\n");
    expect(literalIdentifiers(source, "x.ts").map((i) => `${i.kind}:${i.value}:${i.line}`)).toEqual(
      [
        "errorCode:ledger/closed:1",
        "errorCode:Ledger.Closed:2",
        "schemaId:heniochos/refusal@1:3",
        "schemaId:acme/thing:4",
        "deprecationCode:HENIOCHOS_DEP_0001:5",
        "deprecationCode:HENIOCHOS_DEP_1:5",
        "errorCode:_acme/quota:6",
      ],
    );
    const root = writeTree(copyFromRepo(tempDir(), GRAPH_FILE), {
      "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
      "packages/ledger/package.json": { name: "@heniochos/ledger", version: "0.0.0" },
      "packages/ledger/src/index.ts": source,
      "packages/not-a-part/package.json": { name: "@heniochos/not-a-part", version: "0.0.0" },
      "packages/not-a-part/src/index.ts": 'throw new HeniochosError("Bad", "m");',
    });
    expect(
      checkIdentifiers(root, validateIdentifier).map((f) => `${f.code}@${f.path}:${f.line}`),
    ).toEqual([
      "errorCode-grammar-mismatch@packages/ledger/src/index.ts:2",
      "schemaId-grammar-mismatch@packages/ledger/src/index.ts:4",
      "deprecationCode-grammar-mismatch@packages/ledger/src/index.ts:5",
      "errorCode-reserved-prefix@packages/ledger/src/index.ts:6",
    ]);
  });
});
