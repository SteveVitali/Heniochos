// T49 AC3 (REQ-SEC-216; SD-113): each of the four enforceability issues comes from a fixture and
// refuses with its own code, at admission and after a grant-set change. The change is an approval's
// mint into the run's ask grant (the approval stages' path, T57, reached through the internal table):
// its version is compiled and the fake backend probed again under the new profile. A revocation only
// removes authority and is never refused. The widening case judges a version holding a grant no
// admitted grant contains, which no table change can make, so it is built as data for the same check.
import {
  ENFORCEABILITY_CODES,
  type EgressCheck,
  type GrantSetView,
  type RunAdmission,
  type RunAuthority,
  checkEnforceability,
  compileAuthority,
} from "@heniochos/authority";
import { POLICY_SCHEMA } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
// The table is internal (ADR-133), so this suite admits through the source module that keeps it.
import { createAuthority, tableOf } from "../src/admit.js";
import {
  BROKER,
  EXEC,
  FACTS,
  FORBID_READ,
  G,
  ROOTS,
  STORE,
  type FakeOptions,
  fakeBackend,
  headerSeam,
  ids,
  missing,
  operator,
  withEnforcement,
} from "./admission-support.js";

const egressMissingMode: EgressCheck = (policy) =>
  policy.destinations.map((d) => ({
    code: "unenforceable_bound" as const,
    rule: d.id,
    reason: "the enforcer cannot pin this tunnel's server name",
  }));
async function admit(
  grants: readonly object[],
  backend = fakeBackend(),
  egress: EgressCheck = () => [],
  forbid: readonly object[] = [],
) {
  const seam = headerSeam();
  const a = createAuthority(
    { policies: [operator(grants, forbid)], roots: ROOTS, broker: BROKER },
    { store: STORE, ids: ids(), header: seam.header, append: seam.append, egress },
  );
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  return {
    result: await a.value.admit({
      runId: "run-1",
      facts: FACTS,
      placements: [EXEC],
      backend,
    } as RunAdmission),
    seam,
  };
}
const codeOf = (r: { ok: boolean; error?: { refusal: { code: string } } }) =>
  r.ok ? "admitted" : r.error?.refusal.code;

describe("the enforceability issues (AC3; REQ-SEC-216)", () => {
  it("spells REQ-SEC-216's four codes exactly, reusing T30's widening_layer", () => {
    expect([...ENFORCEABILITY_CODES]).toEqual([
      "unenforceable_forbid",
      "unenforceable_bound",
      "backend_dimension_missing",
      "widening_layer",
    ]);
  });

  const AT_ADMISSION: readonly [
    string,
    () => Promise<{ result: Awaited<ReturnType<typeof admit>>["result"] }>,
  ][] = [
    [
      "unenforceable_forbid",
      () =>
        admit(
          [G.read, G.exec],
          fakeBackend({
            capabilities: withEnforcement({ fsRead: { roots: true, denyBelowRoot: false } }),
          }),
          () => [],
          [FORBID_READ],
        ),
    ],
    ["unenforceable_bound", () => admit([G.fetch, G.exec], fakeBackend(), egressMissingMode)],
    [
      "backend_dimension_missing",
      () =>
        admit(
          [G.exec],
          fakeBackend({
            dimensions: { net: { state: "partial", prerequisite: "user_namespaces_unavailable" } },
          }),
        ),
    ],
  ];
  it.each(AT_ADMISSION)("refuses %s at admission", async (code, run) => {
    const { result } = await run();
    expect(codeOf(result as never)).toBe(code);
    expect(!result.ok && result.error.issues.every((i) => i.code === code)).toBe(true);
  });
  it("refuses widening_layer at admission, the layer rejected whole", async () => {
    const seam = headerSeam();
    const a = createAuthority(
      { policies: [operator([G.read])], roots: ROOTS },
      { store: STORE, ids: ids(), header: seam.header },
    );
    if (!a.ok) {
      throw new Error(a.error.code);
    }
    const r = await a.value.admit({
      runId: "run-1",
      facts: FACTS,
      layers: [
        {
          layer: "repository",
          document: { schema: POLICY_SCHEMA, grants: [{ ...G.fetch, mode: "ask" }] },
        },
      ],
    } as RunAdmission);
    expect(r).toMatchObject({
      ok: false,
      error: { refusal: { code: "widening_layer" }, issues: [{ code: "widening_layer" }] },
    });
    expect(seam.log).toHaveLength(0);
  });

  // After an approval's mint the new version is compiled and the backend probed again: the backend changed since admission.
  const AFTER_CHANGE: readonly [string, FakeOptions, EgressCheck | null][] = [
    [
      "unenforceable_forbid",
      { custody: { custodyDirectory: "unreachable", keystore: "reachable" } },
      null,
    ],
    ["unenforceable_bound", {}, egressMissingMode],
    ["backend_dimension_missing", missing("helper_missing"), null],
  ];
  const mintAsk = (run: RunAuthority) => {
    const ask = run
      .view()
      .grants()
      .find((g) => g.mode === "ask");
    const resolution = {
      stream: { kind: "run", ref: { scope: STORE, run: "run-1" } },
      seq: 9,
      hash: `sha256:${"e".repeat(64)}`,
    } as never;
    return (tableOf(run) as NonNullable<ReturnType<typeof tableOf>>).mint({
      approval: "ap-1",
      resolution,
      ask: ask?.id.id as string,
      capability: { kind: "fs.read", scope: ask?.scope } as never,
      scopeKind: "run",
    });
  };
  it.each(AFTER_CHANGE)(
    "refuses %s after a grant-set change, leaving the version as it was",
    async (code, later, egressLater) => {
      const backend = fakeBackend();
      let egress: EgressCheck = () => [];
      const { result } = await admit([G.read, G.exec, G.fetch, G.ask], backend, (p) => egress(p));
      if (!result.ok) {
        throw new Error(JSON.stringify(result.error.issues));
      }
      const run: RunAuthority = result.value;
      const before = run.view();
      backend.set(later);
      if (egressLater) {
        egress = egressLater;
      }
      const r = await mintAsk(run);
      expect(r).toMatchObject({ ok: false, error: { code } });
      expect([run.view().version, run.view().digest]).toEqual([before.version, before.digest]);
    },
  );
  it("judges a clean mint, and never applies one that has no issuance record to commit with; a revocation is never refused", async () => {
    const backend = fakeBackend();
    const { result, seam } = await admit([G.read, G.exec, G.ask], backend);
    if (!result.ok) {
      throw new Error(result.error.refusal.code);
    }
    const probes = backend.seen.length;
    const before = result.value.view();
    // Its version is judged (the backend probed under the new profile), but with no record the grant never takes effect.
    expect((await mintAsk(result.value)).ok).toBe(false);
    expect([result.value.view().version, result.value.view().digest]).toEqual([
      before.version,
      before.digest,
    ]);
    expect(backend.seen.length).toBe(probes + 1);
    backend.set(missing("helper_missing"));
    const ask = result.value
      .view()
      .grants()
      .find((g) => g.mode === "ask")?.id.id as string;
    expect((await result.value.revoke(ask, "operator")).ok).toBe(true);
    expect(seam.appended).toHaveLength(1);
  });
  it("refuses widening_layer on a changed version holding a grant no admitted grant contains", async () => {
    const { result } = await admit([G.read, G.exec]);
    if (!result.ok) {
      throw new Error(result.error.refusal.code);
    }
    const v = result.value.view();
    const extra = {
      ...v.grants()[0],
      id: { scope: STORE, id: "g-wide" },
      kind: "fs.read",
      scope: { paths: { include: ["/**"], except: [] } },
    };
    const widened = {
      ...v,
      version: 2,
      grants: () => [...v.grants(), extra],
    } as unknown as GrantSetView;
    const c = compileAuthority(widened, { placements: [EXEC], roots: ROOTS, broker: BROKER });
    if (!c.ok) {
      throw new Error(c.error.code);
    }
    const issues = checkEnforceability(c.value, widened, {
      roots: ROOTS,
      approvedSockets: ["/fixture/run/broker.sock"],
      ceiling: v.grants(),
      egress: () => [],
    });
    expect(issues.filter((i) => i.code === "widening_layer").map((i) => i.rule)).toEqual([
      "g-wide",
    ]);
  });
});
