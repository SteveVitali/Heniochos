// T94i (deliverable 4; ADR-314): `sdk`'s S0 stage, the half of its kit plan (`STAGE_TABLE.sdk`) this
// ticket lands; the census is T94k's. testkit's `runStandalone` refuses a composition and krn-221's
// `partsOf` skips one, so `sdk`'s S0 is `staticStage`, the S0 a part runs: its package's AdoptionGraph
// findings and its core-import findings. Over the real tree it reads `s0.static-isolation` passed; over
// a workspace fixture whose `sdk` imports a package outside row 52's edges, it fails. Static: no child.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { gateInputs } from "../graph/gate.mjs";
import { partsOf, staticStage } from "../kits/standalone.mjs";
import { manifest, workspace } from "./graph-fixtures.mjs";

const HEAVY = 120_000;
/** `sdk`'s one member over `inputs`, with its graph row, as `partsOf` gives a part's members. */
const sdkOf = (inputs) => {
  const m = inputs.members.find((x) => x.name === "@heniochos/sdk");
  return [{ ...m, row: inputs.graph.row("sdk") }];
};

describe("sdk's S0 stage (T94i, deliverable 4)", () => {
  it(
    "reads s0.static-isolation passed over sdk's package, which krn-221's partsOf skips as a composition",
    () => {
      const inputs = gateInputs(REPO_ROOT);
      expect(partsOf(inputs).has("sdk")).toBe(false);
      const [member] = sdkOf(inputs);
      expect(member.row?.adoption_class ?? member.row?.adoption).toMatch(/composition/u);
      expect(staticStage(REPO_ROOT, sdkOf(inputs), inputs)).toEqual([
        { name: "s0.static-isolation", outcome: "passed" },
      ]);
    },
    HEAVY,
  );

  it(
    "fails a workspace whose sdk source imports a package outside row 52's edges",
    () => {
      const sdk = (extra = {}, source = "export {};\n") => ({
        manifest: manifest("sdk", extra),
        files: { "src/index.ts": source },
      });
      const clean = workspace({ contracts: {}, sdk: sdk() });
      expect(staticStage(clean, sdkOf(gateInputs(clean)))).toEqual([
        { name: "s0.static-isolation", outcome: "passed" },
      ]);
      const bad = workspace({
        contracts: {},
        server: {},
        sdk: sdk(
          {
            peerDependencies: { "@heniochos/contracts": "^0", "@heniochos/server": "^0" },
            devDependencies: {
              "@heniochos/contracts": "workspace:*",
              "@heniochos/server": "workspace:*",
            },
          },
          'export * from "@heniochos/server";\n',
        ),
      });
      const r = staticStage(bad, sdkOf(gateInputs(bad)));
      expect(r.length).toBeGreaterThan(0);
      expect(r.every((a) => a.outcome === "failed" && a.name.startsWith("s0 "))).toBe(true);
      expect(r.some((a) => a.name.startsWith("s0 packages/sdk/"))).toBe(true);
    },
    HEAVY,
  );
});
