// AC1 (REQ-DX-123, REQ-DX-113): the declaration census and the contracts entry rule.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, readJson, sha256 } from "../lib/common.mjs";
import {
  ADMISSIONS,
  checkCensus,
  checkEntryRule,
  contractsEntryCheck,
  contractsTypeNames,
  declarationCensusCheck,
  dependencyClosure,
} from "../api/census.mjs";
import { generateApi } from "../api/report.mjs";
import { readGraph } from "../scan/rules.mjs";
import { fixtureWorkspace } from "./helpers.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const rows = readGraph(REPO_ROOT);
const names = new Map(
  ["EventSink", "Turn", "Quantity"].map((n) => [
    n,
    { path: "packages/contracts/api/run.api.json", line: 3 },
  ]),
);
const rule = (admitted, baseline = []) =>
  checkEntryRule({
    names,
    admissions: { admitted, baseline },
    rows,
    baselineSha256: sha256([...baseline].sort().join("\n")),
  });
const codes = (fs) => fs.map((f) => f.code);

describe("the declaration census (REQ-DX-123)", () => {
  it("fails a contracts type name declared again in another package, of any kind, and only there", async () => {
    const root = fixtureWorkspace({
      "packages/contracts/package.json": {
        name: "@heniochos/contracts",
        version: "0.1.0",
        type: "module",
        exports: { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } },
      },
      "packages/contracts/dist/index.d.ts":
        'export interface EventSink { append(): void }\nexport type Turn = { readonly n: number };\nexport type Mode = "a";\nexport declare function digest(): string;\n',
      "packages/ledger/package.json": { name: "@heniochos/ledger", version: "0.1.0" },
      "packages/ledger/src/index.ts":
        "export interface EventSink { append(): void }\nconst Turn = 1;\nexport function digest(): string { return String(Turn); }\nexport type Own = string;\nexport namespace Mode { export const a = 1; }\n",
      "packages/ledger/src/index.test.ts": "type Turn = number;\n",
    });
    const found = contractsTypeNames(
      (await generateApi(root)).surfaces.get("@heniochos/contracts"),
    );
    expect([...found.keys()].sort()).toEqual(["EventSink", "Mode", "Turn"]);
    expect(checkCensus(root, found)).toEqual([
      {
        rule: "REQ-DX-123",
        code: "contracts-name-redeclared",
        path: "packages/ledger/src/index.ts",
        line: 1,
        column: 18,
      },
      {
        rule: "REQ-DX-123",
        code: "contracts-name-redeclared",
        path: "packages/ledger/src/index.ts",
        line: 2,
        column: 7,
      },
      {
        rule: "REQ-DX-123",
        code: "contracts-name-redeclared",
        path: "packages/ledger/src/index.ts",
        line: 5,
        column: 18,
      },
    ]);
  });

  it(
    "passes over the real tree",
    async () => {
      expect((await declarationCensusCheck.run({ root: REPO_ROOT })).findings).toEqual([]);
    },
    WHOLE_TREE_TIMEOUT_MS,
  );
});

describe("the contracts entry rule (REQ-DX-113)", () => {
  it("reads transitive dependencies from the graph", () => {
    const c = dependencyClosure(rows);
    expect(c.get("ledger-postgres")).toEqual(new Set(["ledger", "contracts"]));
    expect(c.get("kernel").has("tools")).toBe(true);
    expect(c.get("compose").has("documents")).toBe(true);
  });

  it("admits a type two independent packages use, and refuses one user or a dependent pair", () => {
    expect(
      rule([{ name: "EventSink", users: ["ledger", "trace"], use: "seam" }], ["Turn", "Quantity"]),
    ).toEqual([]);
    expect(
      codes(rule([{ name: "EventSink", users: ["ledger"], use: "seam" }], ["Turn", "Quantity"])),
    ).toEqual(["admission-one-user"]);
    expect(
      codes(
        rule(
          [{ name: "EventSink", users: ["ledger", "ledger-postgres"], use: "ledger-payload" }],
          ["Turn", "Quantity"],
        ),
      ),
    ).toEqual(["admission-users-dependent"]);
    expect(
      codes(
        rule([{ name: "EventSink", users: ["sdk", "tools"], use: "seam" }], ["Turn", "Quantity"]),
      ),
    ).toEqual(["admission-users-dependent"]);
    expect(
      codes(
        rule(
          [{ name: "EventSink", users: ["contracts", "ledger"], use: "seam" }],
          ["Turn", "Quantity"],
        ),
      ),
    ).toEqual(["admission-one-user"]);
  });

  it("refuses a missing, stale, duplicate or malformed record, and a changed baseline", () => {
    expect(codes(rule([], ["Turn", "Quantity"]))).toEqual(["admission-missing"]);
    expect(rule([], ["Turn", "Quantity"])[0]).toMatchObject({
      path: "packages/contracts/api/run.api.json",
      line: 3,
    });
    expect(
      codes(
        rule(
          [
            { name: "EventSink", users: ["ledger", "trace"], use: "seam" },
            { name: "Gone", users: ["ledger", "trace"], use: "document" },
          ],
          ["Turn", "Quantity"],
        ),
      ),
    ).toEqual(["admission-stale"]);
    expect(
      codes(
        rule(
          [
            { name: "Turn", users: ["ledger", "trace"], use: "seam" },
            { name: "EventSink", users: ["ledger", "nowhere"], use: "wire" },
          ],
          ["Turn", "Quantity"],
        ),
      ),
    ).toEqual([
      "admission-duplicate",
      "admission-use-invalid",
      "admission-user-unknown",
      "admission-one-user",
    ]);
    const changed = checkEntryRule({
      names,
      admissions: {
        admitted: [{ name: "EventSink", users: ["ledger", "trace"], use: "seam" }],
        baseline: ["Turn", "Quantity"],
      },
      rows,
    });
    expect(codes(changed)).toEqual(["admission-baseline-changed"]);
  });

  it(
    "passes over the real tree, whose baseline is the pinned one",
    async () => {
      expect((await contractsEntryCheck.run({ root: REPO_ROOT })).findings).toEqual([]);
      // The baseline is a closed, digest-pinned artifact (ADR-041), so naming members of it is no living-record pin.
      expect(readJson(join(REPO_ROOT, ADMISSIONS)).baseline).toEqual(
        expect.arrayContaining(["HeniochosError", "EventEnvelope", "OutcomeRecord", "KindSpec"]),
      );
    },
    WHOLE_TREE_TIMEOUT_MS,
  );
});
