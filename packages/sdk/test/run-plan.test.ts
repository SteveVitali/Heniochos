import "./no-network.js";
// T94o AC1 (deliverable 1; REQ-SEC-342; ADR-365): a fresh start's plan resolution, called directly
// over plans compiled with `compileDefinition`'s options and the host's digests of the installed
// packages. A third-party tools provider placed `in-process`, carrying its own code digest, is
// resolved under the reader's current admission of that digest; a shipped cell is first-party
// throughout; an unidentified plan keeps `compileDefinition`'s resolution. The reader is a stand-in
// over fixture admissions.
import type { Digest, Issue, Result } from "@heniochos/contracts";
import type { AdmissionReader, AdmittedSubject } from "@heniochos/contracts/authority";
import { type PlanResolution, toPlan } from "@heniochos/compose";
import { describe, expect, it } from "vitest";
import {
  type CompiledPlan,
  compileDefinition,
  compileOptionsOf,
} from "../src/defaults/assembly.js";
import { referenceCodingDefinition } from "../src/defaults/coding.js";
import { resolveRunPlan } from "../src/defaults/run-plan.js";
import { MODEL, install, runOf } from "./composed-support.js";
import { world } from "./live-support.js";

const THIRD = "@acme/tools#remoteTools";
const CODE = `sha256:${"7".repeat(64)}` as Digest;
const RUN = runOf(1);
const H = (c: string) => `sha256:${c.repeat(64)}`;
const coding = () => referenceCodingDefinition({ model: MODEL });
const KINDS = coding().plan.components.map((c) => c.declaration.kind);
const TOOLS = coding().plan.components.findIndex((c) => c.name === "coding-tools");
/**
 * The reference definition with its coding tools replaced by a third-party provider, in process.
 */
function thirdParty() {
  const d = coding();
  const components = d.plan.components.map((c, i) =>
    i === TOOLS ? { ...c, declaration: { ...c.declaration, kind: THIRD } } : c,
  );
  return { ...d, plan: { ...d.plan, components } } as typeof d;
}
/**
 * An active admission `id` of the provider's code, in the run's scope, carrying the tcb statement.
 */
const admitted = (id: string, extra: object = {}) =>
  ({
    scope: RUN.scope,
    admission: id,
    subject: { kind: "executable", closure: H("c"), installedTree: CODE, transport: H("e") },
    evidence: H("a"),
    policy: H("f"),
    state: "admitted",
    tcb: { inProcess: true, keys: "in-memory-reachable" },
    ...extra,
  }) as unknown as AdmittedSubject;
const readerOf = (current?: AdmittedSubject): AdmissionReader => ({
  current: async (subject) => (subject === CODE ? current : undefined),
});
const compiled = (r: Result<CompiledPlan, readonly Issue[]>): CompiledPlan => {
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return r.value;
};
const codesOf = (r: Result<PlanResolution, readonly Issue[]>) =>
  r.ok ? [] : r.error.map((i) => [i.code, i.path]);

/**
 * The host's digests of the installed packages, over a per-test world, and the resolution over
 * them.
 */
function host() {
  const w = world("run-plan");
  install(w, KINDS);
  const digests = w.host.implDigests(KINDS).digests;
  const firstParty = Object.values(digests);
  return {
    digests,
    resolve: (plan: CompiledPlan, current?: AdmittedSubject) =>
      resolveRunPlan(plan, { run: RUN, options: {}, firstParty, reader: readerOf(current) }),
    third: () =>
      compiled(compileDefinition(thirdParty(), { implDigests: { ...digests, [THIRD]: CODE } })),
  };
}

describe("the fresh start's plan resolution (T94o AC1)", () => {
  it("lists an in-process placement's active admission beside toPlan's digest, and a second id in its place", async () => {
    const { resolve, third } = host();
    const plan = third();
    expect(plan.plan.identified).toBe(true);
    const own = toPlan(plan.source, compileOptionsOf({}));
    for (const id of ["adm-remote-1", "adm-remote-2"]) {
      const r = await resolve(plan, admitted(id));
      expect(r.ok && [r.value.planDigest, r.value.binding.trust]).toEqual([
        own.ok && own.value.planDigest,
        { admissions: [id], domains: [] },
      ]);
    }
  });

  it("refuses the placement with no admission trust/not_admitted, and under a revoked one trust/revoked", async () => {
    const { resolve, third } = host();
    const at = ["components", TOOLS, "placement"];
    expect(codesOf(await resolve(third()))).toEqual([["trust/not_admitted", at]]);
    const revoked = admitted("adm-remote-1", { state: "revoked" });
    expect(codesOf(await resolve(third(), revoked))).toEqual([["trust/revoked", at]]);
  });

  it("resolves a shipped cell to toPlan's binding exactly, and answers an unidentified plan's own resolution", async () => {
    const { digests, resolve } = host();
    const shipped = compiled(compileDefinition(coding(), { implDigests: digests }));
    const r = await resolve(shipped);
    expect(r.ok && r.value.binding).toEqual(shipped.resolution.binding);
    expect(r.ok && Object.hasOwn(r.value.binding, "trust")).toBe(false);
    const unidentified = compiled(compileDefinition(coding()));
    expect(unidentified.plan.identified).toBe(false);
    const u = await resolve(unidentified);
    expect(u.ok && u.value).toBe(unidentified.resolution);
  });
});
