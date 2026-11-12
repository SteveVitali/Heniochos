// AC13 (REQ-DX-108, SD-149): the caret-major peer check over workspace and packed manifests.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { checkContractsPeers, checkPeerRanges, isCaretMajor } from "../peers/contracts-major.mjs";
import { readGraph } from "../scan/rules.mjs";

const graph = readGraph(REPO_ROOT);
const pkg = (name, extra = {}) => ({ manifest: { name: `@heniochos/${name}`, version: "0.0.0", ...extra }, where: `packages/${name}/package.json` });
const contracts = pkg("contracts");
const peers = (ranges) => ({ peerDependencies: ranges, devDependencies: Object.fromEntries(Object.keys(ranges).map((k) => [k, "workspace:*"])) });
const codes = (entries) => checkPeerRanges(entries, graph).map((f) => `${f.code}@${f.where ?? f.path}`);

describe("contracts major peer check (REQ-DX-108)", () => {
  it("passes on the clean tree", () => {
    expect(checkContractsPeers(REPO_ROOT)).toEqual([]);
  });

  it.each([["^0", 0, true], ["^0.x", 0, true], ["^0.0.0", 0, false], ["^0.1", 0, false], ["^1", 1, true], ["^1.4.2", 1, true], ["^1.x.x", 1, true], ["^2", 1, false], ["~1.0.0", 1, false], [">=1", 1, false], ["*", 1, false], ["workspace:^", 0, false], ["1.x", 1, false], ["^1.0.0-rc.1", 1, false], [undefined, 0, false]])(
    "isCaretMajor(%j, %i) is %s", (range, major, expected) => expect(isCaretMajor(range, major)).toBe(expected),
  );

  it("passes a package and a satellite that peer at the caret major", () => {
    expect(codes([contracts, pkg("model", peers({ "@heniochos/contracts": "^0" })), pkg("model-aisdk", peers({ "@heniochos/contracts": "^0", "@heniochos/model": "^0" }))])).toEqual([]);
  });

  it.each([
    ["contracts outside a caret-major peer range", pkg("ledger", peers({ "@heniochos/contracts": ">=0.0.0" })), ["contracts-peer-not-caret-major"]],
    ["contracts narrowed below the major", pkg("ledger", peers({ "@heniochos/contracts": "^0.0.0" })), ["contracts-peer-not-caret-major"]],
    ["contracts as a regular dependency only", pkg("ledger", { dependencies: { "@heniochos/contracts": "^0" } }), ["contracts-regular-dependency", "contracts-peer-missing"]],
    ["no contracts declaration", pkg("ledger"), ["contracts-peer-missing"]],
  ])("fails a fixture package with %s", (_case, entry, expected) => {
    expect(codes([contracts, entry])).toEqual(expected.map((c) => `${c}@${entry.where}`));
  });

  it.each([
    ["no peer on its core package", peers({ "@heniochos/contracts": "^0" }), ["core-peer-missing"]],
    ["its core package as a regular dependency", { ...peers({ "@heniochos/contracts": "^0" }), dependencies: { "@heniochos/model": "^0" } }, ["core-regular-dependency", "core-peer-missing"]],
    ["its core package outside the caret major", peers({ "@heniochos/contracts": "^0", "@heniochos/model": "~0.0.0" }), ["core-peer-not-caret-major"]],
  ])("fails a fixture satellite with %s", (_case, extra, expected) => {
    const satellite = pkg("model-aisdk", extra);
    expect(codes([contracts, pkg("model", peers({ "@heniochos/contracts": "^0" })), satellite])).toEqual(expected.map((c) => `${c}@${satellite.where}`));
  });

  it("asks no core peer of a satellite whose graph row lists no edge to its part's core (documents-yaml)", () => {
    expect(codes([contracts, pkg("documents-yaml", peers({ "@heniochos/contracts": "^0" }))])).toEqual([]);
  });

  it("checks the packed manifests of a composed build too", () => {
    const art = (name, extra) => ({ file: `heniochos-${name}-0.0.0.tgz`, manifest: { name: `@heniochos/${name}`, version: "0.0.0", ...extra } });
    const findings = checkContractsPeers(REPO_ROOT, [art("contracts", {}), art("ledger", { peerDependencies: { "@heniochos/contracts": "0.0.0" } })]);
    expect(findings.map((f) => `${f.code}@${f.path}`)).toEqual(["contracts-peer-not-caret-major@heniochos-ledger-0.0.0.tgz"]);
  });
});
