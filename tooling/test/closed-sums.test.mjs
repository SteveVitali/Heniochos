// AC3 (REQ-SCOPE-312; ADR-023): a closed sum has one canonical spelling per member. The lint fails
// on an injected two-spelling sum in a generated schema and in product source, and passes on the
// real tree.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  checkClosedSums,
  closedSumsCheck,
  schemaSums,
  sourceSums,
  twoSpellings,
} from "../schema/sums.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

describe("closed-sum spelling lint (REQ-SCOPE-312)", () => {
  it("reads two spellings of one member, and not two members", () => {
    for (const s of [
      ["budget_exhausted", "budget-exhausted"],
      ["notScorable", "not-scorable"],
      ["Completed", "completed"],
      ["a.b", "ab"],
    ]) {
      expect(twoSpellings(s), s.join()).toBe(true);
    }
    for (const s of [
      ["completed", "failed"],
      ["not-run", "passed"],
      ["x", "x"],
    ]) {
      expect(twoSpellings(s), s.join()).toBe(false);
    }
  });

  it("finds enums, const unions and discriminant tags in a schema, and string-literal unions in source", () => {
    const schema = {
      anyOf: [
        { type: "object", properties: { kind: { const: "run" }, n: { type: "number" } } },
        { type: "object", properties: { kind: { const: "control" } } },
      ],
      $defs: { e: { enum: ["a", "b"] }, c: { anyOf: [{ const: "x" }, { const: "y" }] } },
    };
    expect(schemaSums(schema)).toEqual(
      expect.arrayContaining([
        ["run", "control"],
        ["a", "b"],
        ["x", "y"],
      ]),
    );
    expect(
      sourceSums('type T = "a" | "b";\nlet x: "c" | number;\n', "x.ts").map((s) => s.members),
    ).toEqual([["a", "b"]]);
  });

  it("fails on injected two-spelling sums, in a generated schema and in product source", () => {
    const root = writeTree(tempDir(), {
      "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
      "packages/p/package.json": { name: "@heniochos/p" },
      "packages/p/schemas/outcome.1.json": {
        $id: "heniochos/outcome@1",
        anyOf: [
          { const: "completed" },
          { const: "budget_exhausted" },
          { const: "budget-exhausted" },
        ],
      },
      "packages/p/schemas/state.1.json": { $id: "heniochos/state@1", enum: ["open", "Open"] },
      "packages/p/schemas/fine.1.json": { $id: "heniochos/fine@1", enum: ["open", "closed"] },
      "packages/p/src/index.ts":
        'export type Outcome = "completed" | "not_scorable" | "not-scorable";\nexport type Fine = "a" | "b";\n',
    });
    expect(
      checkClosedSums(root)
        .map((f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`)
        .sort(),
    ).toEqual([
      "closed-sum-two-spellings packages/p/schemas/outcome.1.json",
      "closed-sum-two-spellings packages/p/schemas/state.1.json",
      "closed-sum-two-spellings packages/p/src/index.ts:1",
    ]);
  });

  it("passes on the real tree, through the registered check", async () => {
    expect(await closedSumsCheck.run({ root: REPO_ROOT })).toEqual({ findings: [] });
  });
});
