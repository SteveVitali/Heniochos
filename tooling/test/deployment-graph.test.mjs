// T85 AC1 (REQ-PLAT-325; Amendment 1 item A-12; spec §2.4): T8's graph gate re-run with Amendment 1's
// `deployment` row and `sdk`'s declared edge to it. The row is a C0, standalone core package of part
// `platform` that depends on `contracts` only; with `sdk`'s edge the graph stays acyclic and
// tier-monotone (`sdk` itself is T94's and is not built). Mutated copies of the graph and fixture
// packages, never product code, show the gate failing a `deployment` that reaches the kernel, closes a
// cycle through `sdk` or moves above C0; the real package passes the per-package rules.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, parseCsvRecords } from "../lib/common.mjs";
import { gateInputs, packageFindings } from "../graph/gate.mjs";
import {
  checkGraphFile,
  cycleMembers,
  graphFrom,
  loadGraph,
  readPartMap,
  tierIndex,
} from "../graph/graph.mjs";
import { GRAPH_FILE } from "../scan/rules.mjs";
import { S, at, base, codes, manifest } from "./graph-fixtures.mjs";

const PARTS = readPartMap(REPO_ROOT);
const RECORDS = parseCsvRecords(readFileSync(join(REPO_ROOT, GRAPH_FILE), "utf8"));
/** The graph with `edit(row)` applied to the `deployment` row. */
const withDeployment = (edit) =>
  graphFrom(
    RECORDS.map(({ line, row }) => ({
      line,
      row: row.package === "deployment" ? edit({ ...row }) : row,
    })),
  );
/** Each graph-file finding as `<code> <package>`. */
const findings = (graph) => {
  const at = new Map(graph.rows.map((r) => [r.line, r.package]));
  return checkGraphFile(graph, PARTS).map((f) => `${f.code} ${at.get(f.line) ?? f.path}`);
};
const isTierMonotone = (graph, edge) =>
  tierIndex(graph.row(edge.to)?.tier) <= tierIndex(edge.tier ?? graph.row(edge.from)?.tier);

describe("the deployment row and sdk's edge in the graph file (AC1)", () => {
  it("reads deployment as a C0, standalone core package of part platform that depends on contracts only, which only sdk imports", () => {
    const graph = loadGraph(REPO_ROOT);
    expect(graph.row("deployment")).toMatchObject({
      part: "platform",
      kind: "core",
      adoption_class: "standalone",
      tier: "C0",
      deps: "contracts",
      third_party_runtime: "",
    });
    expect(graph.edges.filter((e) => e.from === "deployment").map((e) => e.to)).toEqual([
      "contracts",
    ]);
    expect(graph.edges.filter((e) => e.to === "deployment")).toEqual([
      expect.objectContaining({ from: "sdk", tier: "C0" }),
    ]);
    expect(graph.row("sdk")).toMatchObject({ adoption_class: "composition", tier: "C0" });
  });

  it("passes R0–R8 with the row and sdk's edge, acyclic and tier-monotone at every edge that touches deployment", () => {
    const graph = loadGraph(REPO_ROOT);
    expect(checkGraphFile(graph, PARTS)).toEqual([]);
    const nodes = graph.rows.map((r) => r.package);
    expect([...cycleMembers(nodes, graph.edges)]).toEqual([]);
    const touching = graph.edges.filter((e) => e.from === "deployment" || e.to === "deployment");
    expect(touching.length).toBe(2);
    expect(touching.every((e) => isTierMonotone(graph, e))).toBe(true);
  });

  it.each([
    [
      "reaches the kernel",
      (r) => ({ ...r, deps: "contracts;kernel" }),
      ["r3.part-depends-on-composition deployment"],
    ],
    [
      "closes a cycle through sdk",
      (r) => ({ ...r, deps: "contracts;sdk" }),
      ["r1.cycle sdk", "r1.cycle deployment", "r3.part-depends-on-composition deployment"],
    ],
    ["moves above C0", (r) => ({ ...r, tier: "C1" }), ["r5.edge-to-higher-tier sdk"]],
  ])("fails a deployment row that %s", (_name, edit, expected) => {
    expect(findings(withDeployment(edit)).sort()).toEqual([...expected].sort());
  });
});

describe("the AdoptionGraph gate over a deployment package (AC1)", () => {
  it("passes a fixture deployment that names contracts only", () => {
    expect(codes(base({ deployment: {} }))).toEqual([]);
  });

  it("fails a fixture deployment whose manifest and built entry import the kernel, at the import", () => {
    const root = base({
      deployment: {
        manifest: manifest("deployment", {
          peerDependencies: { [S("contracts")]: "^0", [S("kernel")]: "^0" },
        }),
        files: { "dist/index.js": 'export * from "@heniochos/kernel";\n' },
      },
    });
    const k = at(root, "deployment", "peerDependencies", S("kernel"));
    expect(codes(root)).toEqual(
      expect.arrayContaining([`r0.edge-not-in-graph ${k}`, `r3.part-depends-on-composition ${k}`]),
    );
  });

  it("fails a fixture deployment whose source and built entry import the kernel undeclared, at the import", () => {
    const kernel = 'export * from "@heniochos/kernel";\n';
    const root = base({
      deployment: { files: { "dist/index.js": kernel, "src/index.ts": kernel } },
    });
    for (const file of ["dist/index.js:1", "src/index.ts:1"]) {
      const where = `packages/deployment/${file}`;
      expect(codes(root), where).toEqual(
        expect.arrayContaining([
          `undeclared-heniochos-import ${where}`,
          `r0.edge-not-in-graph ${where}`,
          `r3.part-depends-on-composition ${where}`,
        ]),
      );
    }
  });

  it("passes the real deployment package under the per-package rules", () => {
    const inputs = gateInputs(REPO_ROOT);
    const member = inputs.members.find((m) => m.name === S("deployment"));
    expect(member?.rel).toBe("packages/deployment");
    const row = inputs.graph.row("deployment");
    expect(packageFindings(REPO_ROOT, member, row, inputs).findings).toEqual([]);
  });
});
