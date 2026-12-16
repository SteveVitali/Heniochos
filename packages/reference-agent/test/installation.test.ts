import "./no-network.js";
// FIX.11 AC5 (deliverables 5 and 6; ADR-403): `productionIdentity` over the host port's installation
// record. The identity bootstraps in process with the configured designation as its operator, the
// record's four ids first and fresh ids after, the configured scope's store, and the record's digest
// as its device binding. No designation is refused `config_invalid`, a bootstrap refusal passes
// through unchanged, and `operator: { designation }` alone hands authority no `operator` key.
import { readFileSync } from "node:fs";
import { authority, deployment } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { productionIdentity } from "../src/index.js";
import { CONFIG, type World, fakeComposition, reference, world } from "./support.js";

const DESIGNATED = { ...CONFIG, operator: { designation: "op-fix11" } };
const recordOf = (w: World) => {
  const layout = deployment.defaultLayout(w.host.facts());
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  return w.host.installation(layout.value);
};

describe("the production identity over the installation record (AC5)", () => {
  it("bootstraps in process as the designation, over the record's ids and the scope's store", () => {
    const w = world("identity");
    const identity = productionIdentity(w.host, DESIGNATED);
    const record = recordOf(w);
    if (!identity.ok || !record.ok) {
      throw new Error("refused");
    }
    expect(identity.value.operator).toEqual({ kind: "machine-operator", id: "op-fix11" });
    const { deployment: d, tenant, principal, device } = record.value.ids;
    expect(identity.value.records().map((r) => r.id)).toEqual([d, tenant, principal, device]);
    expect(identity.value.records()[3]).toMatchObject({ binding: record.value.installation });
    expect(identity.value.stores).toEqual([
      { deployment: d, tenant, store: CONFIG.scope.store, storeEpoch: CONFIG.scope.storeEpoch },
    ]);
    const sessions = [identity.value.openAuthSession(), identity.value.openAuthSession()];
    const later = sessions.map((s) => (s.ok ? s.value.session : "refused"));
    expect(new Set([d, tenant, principal, device, "op-fix11", ...later]).size).toBe(7);
    const again = productionIdentity(w.host, DESIGNATED);
    expect(again.ok && again.value.records().map((r) => r.id)).toEqual([
      d,
      tenant,
      principal,
      device,
    ]);
    const source = readFileSync(new URL("../src/installation.ts", import.meta.url), "utf8");
    expect(source).toMatch(/channel: "in-process",/u);
  });

  it("refuses no designation, and passes a bootstrap refusal through unchanged", () => {
    const w = world("identity-refused");
    for (const config of [CONFIG, { ...CONFIG, operator: { workspaceInclude: [] } }]) {
      expect(productionIdentity(w.host, config)).toMatchObject({
        ok: false,
        error: { code: "config_invalid", path: ["config", "operator", "designation"] },
      });
    }
    const bad = { ...CONFIG, operator: { designation: "not a designation" } };
    const direct = authority.bootstrapLocalIdentity(
      {
        channel: "in-process",
        installation: `sha256:${"1".repeat(64)}`,
        operator: "not a designation",
        ids: () => "x",
      },
      {
        stores: [],
        reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
      },
    );
    expect(productionIdentity(w.host, bad)).toEqual(direct);
    expect(direct).toMatchObject({ ok: false, error: { path: ["host"] } });
  });

  it("hands authority no operator key for the designation alone", async () => {
    const recorded = fakeComposition();
    await reference(world("designation"), { createComposition: recorded.create }, DESIGNATED);
    const handed = recorded.constructed[0]?.deps.runs.authority;
    expect(Object.keys(handed ?? {}).sort()).toEqual(["policies", "roots"]);
  });
});
