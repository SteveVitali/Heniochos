// T7 AC1 (package-graph.csv; ADR-045): the testkit edge is one-way. testkit names only its graph
// deps (contracts, a peer with its dev link) and no third-party runtime dependency, and contracts
// takes no dependency or devDependency on testkit.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { checkTestkitDirection } from "../kits/contracts-s0.mjs";
import { fixtureWorkspace } from "./helpers.mjs";

const contracts = {
  name: "@heniochos/contracts",
  version: "0.0.0",
  dependencies: { typebox: "1.4.4" },
};
const testkit = {
  name: "@heniochos/testkit",
  version: "0.0.0",
  peerDependencies: { "@heniochos/contracts": "^0" },
  devDependencies: { "@heniochos/contracts": "workspace:*", vitest: "5.1.0" },
};
const tree = ({ c = contracts, t = testkit } = {}) =>
  fixtureWorkspace({
    "packages/contracts/package.json": c,
    ...(t ? { "packages/testkit/package.json": t } : {}),
  });
const codes = (root) =>
  checkTestkitDirection(root).map((f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`);

describe("the testkit dependency direction (REQ-ARCH-913)", () => {
  it("holds on the tree", () => {
    expect(checkTestkitDirection(REPO_ROOT)).toEqual([]);
  });

  it("passes a testkit that peers contracts with a dev link, beside a contracts with no testkit edge", () => {
    expect(codes(tree())).toEqual([]);
  });

  it("fails when contracts depends on testkit, in any dependency field (the devDependency cycle)", () => {
    for (const field of [
      "devDependencies",
      "dependencies",
      "peerDependencies",
      "optionalDependencies",
    ]) {
      expect(
        codes(
          tree({
            c: {
              ...contracts,
              [field]: { ...contracts[field], "@heniochos/testkit": "workspace:*" },
            },
          }),
        ),
      ).toEqual([
        expect.stringMatching(/^testkit-dependency-cycle packages\/contracts\/package\.json:\d+$/),
      ]);
    }
  });

  it("fails when testkit names a first-party package outside its graph deps, or a third-party runtime dependency", () => {
    expect(
      codes(
        tree({
          t: {
            ...testkit,
            devDependencies: { ...testkit.devDependencies, "@heniochos/ledger": "workspace:*" },
          },
        }),
      ),
    ).toEqual(["testkit-undeclared-edge packages/testkit/package.json:10"]);
    expect(
      codes(
        tree({
          t: {
            ...testkit,
            dependencies: { zod: "4.0.0" },
            peerDependencies: { ...testkit.peerDependencies, vitest: "5.1.0" },
          },
        }),
      ),
    ).toEqual([
      "testkit-third-party-runtime packages/testkit/package.json:13",
      "testkit-third-party-runtime packages/testkit/package.json:6",
    ]);
  });

  it("follows testkit's whole graph-dependency closure (tier qualifiers dropped), not only its direct deps", () => {
    const graph = [
      "package,part,layer,kind,adoption_class,tier,deps,third_party_runtime,owner,notes,o3_change",
      "contracts,contracts,Foundation,core,foundation,C0,,typebox,U1,,",
      "budget,budget,Run,core,standalone-required,C0,contracts,,T3,,",
      "testkit,testkit,Foundation,core,tooling-standalone,C0,budget@C0,,L7,,",
      "",
    ].join("\n");
    const root = fixtureWorkspace({
      "docs/2_canonical_spec_artifacts/package-graph.csv": graph,
      "packages/contracts/package.json": {
        ...contracts,
        devDependencies: { "@heniochos/testkit": "workspace:*" },
      },
      "packages/budget/package.json": { name: "@heniochos/budget", version: "0.0.0" },
      "packages/testkit/package.json": {
        ...testkit,
        peerDependencies: { "@heniochos/budget": "^0" },
        devDependencies: {},
      },
    });
    expect(codes(root)).toEqual(["testkit-dependency-cycle packages/contracts/package.json:8"]);
  });

  it("fails when testkit is missing", () => {
    expect(codes(tree({ t: null }))).toEqual(["testkit-missing packages/testkit/package.json"]);
  });
});
