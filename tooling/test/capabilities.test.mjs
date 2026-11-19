// T64a AC2 (T64 AC2, moved; REQ-POS-221; ADR-221): over the committed API reports, no export outside the
// authority broker yields a capability, and testkit's stand-ins reach no part at run time. Each seeded
// export below fails the check, and a capability taken only as a parameter does not.
import { describe, expect, it } from "vitest";
import { capabilityBrokerCheck, checkCapabilities } from "../api/capabilities.mjs";
import { REPO_ROOT } from "../lib/common.mjs";
import registry from "../lv11/registry.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const report = (exports, internal = {}) => ({
  report: "heniochos/api-report@1",
  entry: ".",
  exports,
  internal,
});
const fn = (signature) => ({ kind: "function", signature: [signature] });
/** A tree of parts: each `{ name, exports, internal?, manifest? }` with its index report. */
const tree = (parts) =>
  writeTree(
    tempDir(),
    Object.fromEntries(
      parts.flatMap((p) => [
        [
          `packages/${p.dir}/package.json`,
          { name: `@heniochos/${p.dir}`, version: "0.1.0", ...p.manifest },
        ],
        [`packages/${p.dir}/api/index.api.json`, report(p.exports, p.internal)],
      ]),
    ),
  );
const codes = (root) => checkCapabilities(root).findings.map((f) => [f.code, f.path]);

describe("capabilities only from the authority broker (REQ-POS-221)", () => {
  it("passes over the committed API reports, and is registered on LV-11", async () => {
    const r = await capabilityBrokerCheck.run({ root: REPO_ROOT });
    expect(r.findings).toEqual([]);
    expect(r.details.parts).toBeGreaterThan(1);
    expect(registry.find((e) => e.id === "pos-221.capability-broker")?.requirements).toEqual([
      "REQ-POS-221",
    ]);
  });

  it("fails a seeded export that yields a capability outside authority, directly or through its own declarations", () => {
    const root = tree([
      { dir: "authority", exports: { mint: fn("function mint(): Authorization;") } },
      {
        dir: "gadgets",
        exports: {
          mint: fn("function mint(): Authorization;"),
          make: fn("function make(): Holder;"),
          take: fn("function take(a: Authorization, p: DecisionPoint): void;"),
          Holder: {
            kind: "interface",
            signature: ["interface Holder {", "    readonly inner: Inner;", "}"],
          },
          issue: { kind: "const", signature: ["const issue: (q: Request) => Promise<Decision>;"] },
        },
        internal: { Inner: ["interface Inner extends DecisionPoint {", "}"] },
      },
    ]);
    expect(codes(root)).toEqual([
      ["capability-outside-broker", "packages/gadgets/api/index.api.json#mint"],
      ["capability-outside-broker", "packages/gadgets/api/index.api.json#make"],
      ["capability-outside-broker", "packages/gadgets/api/index.api.json#issue"],
    ]);
  });

  it("allows testkit's stand-ins only while no part depends on testkit at run time", () => {
    const parts = [
      {
        dir: "testkit",
        exports: { createStandIn: fn("function createStandIn(): { mint(): Authorization };") },
      },
      {
        dir: "ledger",
        exports: {},
        manifest: { devDependencies: { "@heniochos/testkit": "workspace:*" } },
      },
    ];
    expect(codes(tree(parts))).toEqual([]);
    expect(
      codes(
        tree([
          parts[0],
          { ...parts[1], manifest: { peerDependencies: { "@heniochos/testkit": "^0.8.0" } } },
        ]),
      ),
    ).toEqual([["stand-in-runtime-edge", "packages/ledger/package.json"]]);
  });
});
