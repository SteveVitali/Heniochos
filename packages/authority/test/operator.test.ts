// T31 AC7 (REQ-ARCH-1500; OQ-07 #3): the machine operator is the C0 operator-scope holder, a
// host-configured identity outside the workspace and every run credential; the floor, `workspace.include`
// and a `direct` credential handle are taken only at admission and appear in the run's admission record
// (the grant table's bound record); a mid-run change is refused with a typed reason. The grant table is
// internal to `authority`, so this suite opens it from source, as T30's does.
import { type RecordRef, type StoreScope, fakeCredential } from "@heniochos/contracts";
import {
  type LocalIdentity,
  POLICY_SCHEMA,
  bootstrapLocalIdentity,
  changeOperatorLayer,
  resolvePolicy,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { type GrantChange, openGrantTable } from "../src/grants.js";

const STORE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 0,
} as StoreScope;
const ref = (seq: number): RecordRef =>
  ({
    stream: { kind: "run", ref: { scope: STORE, run: "run-1" } },
    seq,
    hash: `sha256:${seq.toString(16).padStart(64, "0")}`,
  }) as RecordRef;
const identity = (): LocalIdentity => {
  let n = 0;
  const i = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: `sha256:${"a".repeat(64)}`,
      operator: "operator-fixture",
      ids: () => `fixture-id-${(n += 1)}`,
    },
    {
      stores: [{ store: "store-1", storeEpoch: 0 }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
    },
  );
  if (!i.ok) {
    throw new Error(i.error.code);
  }
  return i.value;
};
const OPERATOR = {
  schema: POLICY_SCHEMA,
  grants: [
    {
      kind: "exec",
      scope: {
        program: "git",
        commands: "opaque",
        cwd: { include: ["/work/**"], except: [] },
        network: "none",
        pty: false,
      },
      mode: "permit",
    },
  ],
  floor: { lift: ["floor/git-push"] },
};
const admission = () => {
  const r = resolvePolicy([{ layer: "operator", document: OPERATOR }], {
    mode: "interactive",
    channel: true,
    principal: "fixture-id-3",
    writableRoots: ["/work"],
  });
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
};
const SETTINGS = {
  workspaceInclude: ["/work/config/example.env", "/work/.netrc.sample"],
  direct: ["model-direct-handle"],
};

describe("the operator layer, taken only at admission (AC7; REQ-ARCH-1500, OQ-07 #3)", () => {
  it("records the floor, workspace.include and the direct handle in the run's admission record", async () => {
    const id = identity();
    const resolution = admission();
    const layer = id.bindOperatorLayer(resolution.floor, SETTINGS);
    if (!layer.ok) {
      throw new Error(layer.error.code);
    }
    const log: GrantChange[] = [];
    let n = 0;
    const table = await openGrantTable(resolution, {
      runId: "run-1",
      store: STORE,
      record: async (c) => (log.push(c), ref(log.length)),
      ids: () => `g-${(n += 1)}`,
      operator: layer.value,
    });
    expect(table.ok).toBe(true);
    const bound = log[0] as Extract<GrantChange, { op: "bound" }>;
    expect(bound.op).toBe("bound");
    expect(bound.floorDigest).toBe(resolution.floor.digest);
    expect(bound.operator).toEqual(layer.value);
    expect(bound.operator?.floor).toEqual({
      digest: resolution.floor.digest,
      lifted: [
        {
          rule: "floor/git-push",
          by: "operator",
          policyDigest: resolution.policyDigests[0]?.digest,
        },
      ],
    });
    expect([bound.operator?.workspaceInclude, bound.operator?.direct]).toEqual([
      [...SETTINGS.workspaceInclude].sort(),
      SETTINGS.direct,
    ]);
    expect(bound.operator?.holder).toEqual({ kind: "machine-operator", id: "operator-fixture" });
    expect(bound.operator?.digest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    const other = id.bindOperatorLayer(resolution.floor, { ...SETTINGS, direct: [] });
    expect(other.ok && other.value.digest).not.toBe(layer.value.digest);
  });

  it("refuses a mid-run change to each setting, and leaves the bound layer frozen", () => {
    const id = identity();
    const layer = id.bindOperatorLayer(admission().floor, SETTINGS);
    if (!layer.ok) {
      throw new Error(layer.error.code);
    }
    for (const setting of ["floor", "workspaceInclude", "direct"]) {
      expect(changeOperatorLayer(layer.value, { setting, value: [] }), setting).toMatchObject({
        ok: false,
        error: { code: "operator_setting_mid_run", path: ["change", setting] },
      });
    }
    expect(changeOperatorLayer(layer.value, "anything")).toMatchObject({
      ok: false,
      error: { code: "operator_setting_mid_run" },
    });
    expect(
      Object.isFrozen(layer.value) &&
        Object.isFrozen(layer.value.direct) &&
        Object.isFrozen(layer.value.floor.lifted),
    ).toBe(true);
    expect(() => (layer.value.direct as string[]).push("x")).toThrow();
  });

  it("refuses a layer bound over another admission's floor, and settings that are malformed or carry a value", async () => {
    const id = identity();
    const resolution = admission();
    const elsewhere = resolvePolicy(
      [{ layer: "operator", document: { ...OPERATOR, floor: { lift: [] } } }],
      { mode: "interactive", channel: true, principal: "fixture-id-3", writableRoots: ["/work"] },
    );
    if (!elsewhere.ok) {
      throw new Error(elsewhere.error.code);
    }
    const stale = id.bindOperatorLayer(elsewhere.value.floor, SETTINGS);
    if (!stale.ok) {
      throw new Error(stale.error.code);
    }
    const log: GrantChange[] = [];
    const t = await openGrantTable(resolution, {
      runId: "run-1",
      store: STORE,
      record: async (c) => (log.push(c), ref(1)),
      ids: () => "g-1",
      operator: stale.value,
    });
    expect(t).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["deps", "operator"] },
    });
    expect(log).toEqual([]);
    expect(id.bindOperatorLayer(undefined as never, SETTINGS)).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["floor"] },
    });
    for (const bad of [
      { workspaceInclude: ["relative/path"] },
      { workspaceInclude: ["/work/../etc"] },
      { direct: [fakeCredential("anthropic-api-key", 4)] },
      { direct: ["has space"] },
      { network: "direct" },
    ]) {
      expect(
        id.bindOperatorLayer(resolution.floor, bad as never),
        JSON.stringify(Object.keys(bad)),
      ).toMatchObject({ ok: false, error: { code: "config_invalid" } });
    }
  });

  it("keeps the holder outside every principal, the workspace and every run credential", () => {
    const id = identity();
    expect(id.operator).toEqual({ kind: "machine-operator", id: "operator-fixture" });
    expect(id.records().some((r) => r.id === id.operator.id)).toBe(false);
    expect(
      id
        .records()
        .some(
          (r) =>
            "principal" in r && (r.principal as { principal: string }).principal === id.operator.id,
        ),
    ).toBe(false);
    expect(id.scope(id.operator, "store-1")).toMatchObject({
      ok: false,
      error: { code: "not_authenticated" },
    });
    expect(
      id.authorize(id.operator, { method: "runs.control", action: "run.control" }),
    ).toMatchObject({ ok: false, error: { code: "not_authenticated" } });
    expect(
      id.authorize(
        { kind: "run", run: { scope: id.stores[0], run: "run-1" } },
        { method: "runs.control", action: "run.control" },
      ),
    ).toMatchObject({ ok: false, error: { code: "forbidden" } });
    const facts = {
      mode: "interactive",
      channel: true,
      principal: "fixture-id-3",
      writableRoots: ["/work"],
    } as const;
    for (const layer of ["user", "definition", "repository"]) {
      expect(
        resolvePolicy(
          [
            { layer: "operator", document: OPERATOR },
            { layer, document: { schema: POLICY_SCHEMA, floor: { lift: ["floor/git-push"] } } },
          ],
          facts,
        ),
        layer,
      ).toMatchObject({ ok: false, error: { code: "widening_layer" } });
      for (const member of ["workspaceInclude", "direct", "operator"]) {
        expect(
          resolvePolicy(
            [
              { layer: "operator", document: OPERATOR },
              { layer, document: { schema: POLICY_SCHEMA, [member]: [] } },
            ],
            facts,
          ),
          `${layer} ${member}`,
        ).toMatchObject({ ok: false, error: { code: "policy_unknown_field" } });
      }
    }
  });
});
