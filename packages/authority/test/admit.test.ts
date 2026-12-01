// T49 AC1, AC4 and AC5 (SD-112; REQ-POS-518, REQ-SEC-240; D-T30-5, D-T31-4): `admit` records
// `authority.grants.bound` through the header seam only after the bound version compiled and passed
// the enforceability check, with a body valid against the committed v4 schema; invalid input is a
// typed refusal. Path rules beside an unconfined exec, and a capability whose backend comes from a
// factory, are refused at configuration time; a missing backend refuses exec, and the fallbacks are
// refused. The ledger's header order for the kind is held in packages/ledger/test/header.test.ts.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check, digest } from "@heniochos/contracts";
import {
  ADMISSION_SCHEMAS,
  POLICY_SCHEMA,
  type RunAdmission,
  createAuthority,
} from "@heniochos/authority";
import { bootstrapLocalIdentity } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import {
  CAPABILITIES,
  EXEC,
  FACTS,
  G,
  STORE,
  config,
  fakeBackend,
  headerSeam,
  ids,
  missing,
  withEnforcement,
} from "./admission-support.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const authority = (grants: readonly object[], seam = headerSeam(), extra = {}) => {
  const a = createAuthority(config(grants), {
    store: STORE,
    ids: ids(),
    header: seam.header,
    append: seam.append,
    ...extra,
  });
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  return a.value;
};
const admission = (
  o: { readonly [K in keyof RunAdmission]?: RunAdmission[K] | undefined } = {},
): RunAdmission =>
  ({
    runId: "run-1",
    facts: FACTS,
    placements: [EXEC],
    backend: fakeBackend(),
    ...o,
  }) as RunAdmission;

describe("createAuthority and admit (AC1; SD-112)", () => {
  it("records authority.grants.bound once, valid against the committed v4 body, and returns a RunAuthority", async () => {
    const seam = headerSeam();
    const run = await authority([G.read, G.exec], seam).admit(admission());
    expect(run.ok).toBe(true);
    if (!run.ok) {
      return;
    }
    expect(seam.log).toHaveLength(1);
    const [entry] = seam.log;
    expect(entry?.schema).toEqual(ADMISSION_SCHEMAS["authority.grants.bound"]);
    // Revision 2 since T94f (ADR-306): the v4 body with the run's grant set inline.
    const file = schema("approval-continuation/grants-bound-body-v4.2.json");
    expect([file.$id, digest(file).ok && (digest(file) as { value: string }).value]).toEqual([
      ADMISSION_SCHEMAS["authority.grants.bound"].id,
      ADMISSION_SCHEMAS["authority.grants.bound"].digest,
    ]);
    expect(check(file, entry?.payload).ok).toBe(true);
    const compiled = run.value.compile();
    expect(entry?.payload).toMatchObject({
      grantSetDigest: run.value.view().digest,
      version: 1,
      mode: "interactive",
      enforcement: {
        profileDigest: compiled.profileDigest,
        egressDigest: compiled.egressDigest,
        probe: { schema: ADMISSION_SCHEMAS.probe },
      },
    });
    expect(run.value.bound).toMatchObject({ seq: 1 });
    expect(
      run.value
        .view()
        .grants()
        .map((g) => g.kind),
    ).toEqual(["fs.read", "exec"]);
  });

  it("names the probe and preset schemas by the digests of their committed files", () => {
    for (const [key, path] of [
      ["probe", "probe-report.1.json"],
      ["preset", "egress-preset.1.json"],
    ] as const) {
      const file = schema(path);
      expect([file.$id, (digest(file) as { value: string }).value], key).toEqual([
        ADMISSION_SCHEMAS[key].id,
        ADMISSION_SCHEMAS[key].digest,
      ]);
    }
  });

  it("names the operator layer's digest in policyDigests (D-T31-4)", async () => {
    const seam = headerSeam();
    const identity = bootstrapLocalIdentity(
      {
        channel: "in-process",
        installation: `sha256:${"a".repeat(64)}`,
        operator: "operator-fixture",
        ids: ids(),
      },
      {
        stores: [{ store: "store-t49", storeEpoch: 0 }],
        reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
      } as never,
    );
    if (!identity.ok) {
      throw new Error(identity.error.code);
    }
    const run = await authority([G.read], seam, { identity: identity.value }).admit(admission());
    expect(run.ok).toBe(true);
    const digests = seam.log[0]?.payload.policyDigests as string[];
    const layer = identity.value.bindOperatorLayer(
      (run.ok ? run.value.view().floor : null) as never,
    );
    expect(layer.ok && digests.includes(layer.value.digest)).toBe(true);
  });

  it("refuses an invalid configuration and invalid admissions with typed refusals, recording nothing", async () => {
    const seam = headerSeam();
    const deps = { store: STORE, ids: ids(), header: seam.header };
    expect(createAuthority({ ...config([G.read]), roots: [] }, deps)).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["roots"] },
    });
    expect(
      createAuthority(
        {
          ...config([]),
          policies: [
            {
              layer: "operator",
              document: {
                schema: POLICY_SCHEMA,
                grants: [{ kind: "fs.read", scope: "/etc", mode: "permit" }],
              },
            },
          ],
        },
        deps,
      ),
    ).toMatchObject({ ok: false, error: { code: "scope_free_text" } });
    expect(
      createAuthority(
        { ...config([]), policies: [{ layer: "definition", document: { schema: POLICY_SCHEMA } }] },
        deps,
      ),
    ).toMatchObject({ ok: false, error: { code: "config_invalid" } });
    const a = authority([G.read], seam);
    expect(
      await a.admit(
        admission({ layers: [{ layer: "operator", document: { schema: POLICY_SCHEMA } }] }),
      ),
    ).toMatchObject({ ok: false, error: { refusal: { code: "layer_unknown" } } });
    expect(
      await a.admit(
        admission({
          layers: [
            {
              layer: "repository",
              document: { schema: POLICY_SCHEMA, grants: [{ ...G.write, mode: "ask" }] },
            },
          ],
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: {
        refusal: { code: "widening_layer" },
        cause: "definition_invalid",
        issues: [{ code: "widening_layer" }],
      },
    });
    expect(
      await a.admit(
        admission({ placements: [{ id: "h-1", kind: "hosted-participant" as never }] }),
      ),
    ).toMatchObject({ ok: false, error: { refusal: { code: "feature_unavailable" } } });
    expect(seam.log).toHaveLength(0);
  });
});

describe("configuration-time refusal (AC4; REQ-POS-518, OQ-03 item 1)", () => {
  it("refuses path rules granted beside an unconfined exec, naming the competing grant", async () => {
    const seam = headerSeam();
    const unconfined = fakeBackend({
      capabilities: withEnforcement({
        fsRead: { roots: false, denyBelowRoot: false },
        fsWrite: { roots: false, protectedPaths: false },
      }),
    });
    const r = await authority([G.read, G.write, G.exec], seam).admit(
      admission({ backend: unconfined }),
    );
    expect(r.ok).toBe(false);
    if (r.ok) {
      return;
    }
    const bounds = r.error.issues.filter((i) => i.code === "unenforceable_bound");
    expect(bounds.map((i) => i.dimension).sort()).toEqual(["fsRead", "fsWrite"]);
    expect(bounds.every((i) => i.competing?.kind === "exec")).toBe(true);
    expect(seam.log).toHaveLength(0);
  });

  it("judges a backend supplied through a factory exactly as one supplied as a value", async () => {
    const noBroker = () =>
      fakeBackend({ capabilities: withEnforcement({ net: { denyAll: true, brokerHop: "none" } }) });
    const asValue = await authority([G.fetch, G.exec]).admit(admission({ backend: noBroker() }));
    const asFactory = await authority([G.fetch, G.exec]).admit(
      admission({ backend: async () => noBroker() }),
    );
    const codes = (r: typeof asValue) =>
      r.ok ? [] : r.error.issues.map((i) => `${i.code}:${i.rule}`);
    expect(asValue.ok || asFactory.ok).toBe(false);
    expect(codes(asFactory)).toEqual(codes(asValue));
    expect(codes(asValue)).toContain("unenforceable_bound:g-1");
    const throwing = await authority([G.exec]).admit(
      admission({ backend: () => Promise.reject(new Error("gone")) }),
    );
    expect(throwing).toMatchObject({
      ok: false,
      error: { refusal: { code: "backend_dimension_missing" }, cause: "enforcement_unavailable" },
    });
  });
});

describe("a missing backend and the fallbacks (AC5; REQ-SEC-240)", () => {
  it.each([
    ["macOS with /usr/bin/sandbox-exec absent", "helper_missing"],
    ["Windows with no helper", "os_unsupported"],
  ] as const)("refuses exec on %s", async (_name, prerequisite) => {
    const seam = headerSeam();
    const r = await authority([G.exec], seam).admit(
      admission({ backend: fakeBackend(missing(prerequisite)) }),
    );
    expect(r).toMatchObject({
      ok: false,
      error: { refusal: { code: "backend_dimension_missing" }, cause: "enforcement_unavailable" },
    });
    expect(
      !r.ok &&
        r.error.issues
          .filter((i) => i.code === "backend_dimension_missing")
          .map((i) => i.dimension),
    ).toEqual(["fsRead", "fsWrite", "net", "proc", "env"]);
    expect(seam.log).toHaveLength(0);
  });

  it("refuses exec with no backend bound at all, and admits a run with no placement", async () => {
    expect(await authority([G.exec]).admit(admission({ backend: undefined }))).toMatchObject({
      ok: false,
      error: { refusal: { code: "backend_dimension_missing" } },
    });
    expect(
      (await authority([G.read]).admit(admission({ placements: [], backend: undefined }))).ok,
    ).toBe(true);
  });

  it("refuses the human-interactive fallback as unavailable at C0, and the remote and VM fallbacks as not built", async () => {
    const a = authority([G.exec]);
    expect(await a.admit(admission({ fallback: "human-interactive" }))).toMatchObject({
      ok: false,
      error: {
        refusal: { code: "presence_verifier_not_admitted" },
        cause: "unsupported_requirement",
      },
    });
    for (const fallback of ["remote", "local-vm"] as const) {
      expect(await a.admit(admission({ fallback }))).toMatchObject({
        ok: false,
        error: { refusal: { code: "feature_unavailable" } },
      });
    }
  });

  it("refuses an exec grant without network on a backend that cannot deny all network", async () => {
    const r = await authority([G.exec]).admit(
      admission({
        backend: fakeBackend({
          capabilities: withEnforcement({ net: { denyAll: false, brokerHop: "unix" } }),
        }),
      }),
    );
    expect(r).toMatchObject({
      ok: false,
      error: {
        refusal: { code: "unenforceable_bound" },
        issues: [{ code: "unenforceable_bound", dimension: "net" }],
      },
    });
    expect(CAPABILITIES.enforcement.net.denyAll).toBe(true);
  });
});
