// T95 AC1 (REQ-DX-300; SD-166; Q-21 G1-3): T8's graph gate over the reference agent's package. Its row
// is a C0 composition of part `reference-agent` in the Surfaces layer whose one edge is `sdk`, and no
// package depends on it; with it the graph stays acyclic and tier-monotone. Fixture packages, never
// product code, show the gate failing a reference agent that imports a part's internal path, or that
// declares and imports a part directly; the `contracts` peer every package declares passes (REQ-DX-102,
// REQ-DX-108; ADR-369); the real package passes the per-package rules.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { gateInputs, packageFindings } from "../graph/gate.mjs";
import {
  checkGraphFile,
  cycleMembers,
  loadGraph,
  readPartMap,
  tierIndex,
} from "../graph/graph.mjs";
import { S, at, base, codes, manifest } from "./graph-fixtures.mjs";

const PARTS = readPartMap(REPO_ROOT);
const AGENT = "reference-agent";
/** The reference agent's manifest: `contracts` and `sdk` as its peers, each with a dev link. */
const agentManifest = (extra = {}) =>
  manifest(AGENT, {
    peerDependencies: { [S("contracts")]: "^0", [S("sdk")]: "^0" },
    devDependencies: { [S("contracts")]: "workspace:*", [S("sdk")]: "workspace:*" },
    ...extra,
  });
/**
 * A fixture workspace with `sdk` and a reference agent whose source entry is `text`. Its built entry
 * stays the fixture's empty module: the gate's import probe cannot resolve `sdk` in a fixture.
 */
const withAgent = (text, agentManifestOverride) =>
  base({
    sdk: {},
    [AGENT]: {
      manifest: agentManifestOverride ?? agentManifest(),
      files: { "src/index.ts": text },
    },
  });
const isTierMonotone = (graph, edge) =>
  tierIndex(graph.row(edge.to)?.tier) <= tierIndex(edge.tier ?? graph.row(edge.from)?.tier);

describe("the reference agent's row in the graph file (AC1)", () => {
  it("reads reference-agent as a C0 Surfaces composition whose one edge is sdk, and which no package depends on", () => {
    const graph = loadGraph(REPO_ROOT);
    expect(graph.row(AGENT)).toMatchObject({
      part: AGENT,
      layer: "Surfaces",
      kind: "core",
      adoption_class: "composition",
      tier: "C0",
      deps: "sdk",
    });
    expect(graph.edges.filter((e) => e.from === AGENT).map((e) => e.to)).toEqual(["sdk"]);
    expect(graph.edges.filter((e) => e.to === AGENT)).toEqual([]);
  });

  it("passes R0–R8 with the row, acyclic and tier-monotone at its edge", () => {
    const graph = loadGraph(REPO_ROOT);
    expect(checkGraphFile(graph, PARTS)).toEqual([]);
    expect([
      ...cycleMembers(
        graph.rows.map((r) => r.package),
        graph.edges,
      ),
    ]).toEqual([]);
    const touching = graph.edges.filter((e) => e.from === AGENT || e.to === AGENT);
    expect(touching.every((e) => isTierMonotone(graph, e))).toBe(true);
  });
});

describe("the AdoptionGraph gate over a reference agent package (AC1)", () => {
  it("passes a fixture reference agent that imports sdk's entry point only, with the contracts peer its row leaves implicit", () => {
    expect(codes(withAgent('export * from "@heniochos/sdk";\n'))).toEqual([]);
  });

  it.each([
    ["a part's internal path", "@heniochos/sdk/dist/defaults/live.js"],
    ["a path that leaves the package", "../../sdk/src/index.js"],
  ])("fails a fixture reference agent that imports %s, at the import", (_name, specifier) => {
    const root = withAgent(`export * from "${specifier}";\n`);
    expect(codes(root)).toEqual([`deep-import packages/${AGENT}/src/index.ts:1`]);
  });

  it("fails a fixture reference agent that declares and imports a part directly, at the declaration", () => {
    const kernel = 'export * from "@heniochos/kernel";\n';
    const declared = agentManifest({
      peerDependencies: { [S("contracts")]: "^0", [S("sdk")]: "^0", [S("kernel")]: "^0" },
    });
    const root = withAgent(kernel, declared);
    const k = at(root, AGENT, "peerDependencies", S("kernel"));
    expect(codes(root)).toEqual([`r0.edge-not-in-graph ${k}`]);
  });

  it("passes the real reference agent package under the per-package rules", () => {
    const inputs = gateInputs(REPO_ROOT);
    const member = inputs.members.find((m) => m.name === S(AGENT));
    expect(member?.rel).toBe(`packages/${AGENT}`);
    const row = inputs.graph.row(AGENT);
    expect(packageFindings(REPO_ROOT, member, row, inputs).findings).toEqual([]);
  });
});
