// T74's kit cases for D-T30-5 and D-T31-4 (REQ-SEC-200, -201, -209; ADR-133, ADR-137, ADR-186):
// `test/grants.test.ts`'s properties of the internal grant table, run through `createAuthority`, the only
// way a part reaches the table. Only authority mints, and a run sees a read-only view; a set that is not
// recorded opens no table; a grant planted by a repository never reaches it; each change is one of the
// closed ways, recorded before it takes effect; no table holds a principal action. Approval minting
// through stage B is the kit's `approval-stage-b-issues-atomically-and-mints-within-the-ask`. D-T31-4's
// two facts reach the run's record through the same admission: the operator layer's digest in the bound
// record, and a weakening refusal as a deny decision.
import type { RecordRef } from "@heniochos/contracts";
import {
  type CapabilityRequirement,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  PRINCIPAL_ACTIONS,
} from "@heniochos/contracts/authority";
import * as authority from "@heniochos/authority";
import {
  POLICY_SCHEMA,
  type PolicyLayerInput,
  type RunAuthority,
  createAuthority,
  matchFloor,
  refuseWeakening,
  weakeningDecisionDraft,
} from "@heniochos/authority";
import type { Scenario } from "@heniochos/testkit";
import { STORE, WORK, headerSeam, ids, operator } from "./admission-support.js";
import { KIT_CONFIG, admitted, isRun } from "./adopter.js";
import { localIdentity } from "./mediator-support.js";

const paths = (include: string[]) => ({ include, except: [] });
const write = (p: string) =>
  ({ kind: "fs.write", scope: { paths: paths([p]), mode: "modify" } }) as CapabilityRequirement;
/** A host policy of a workspace write and an asked server write. */
const WRITES = {
  ...KIT_CONFIG,
  policies: [
    operator([
      { ...write(`${WORK}/**`), mode: "permit" },
      { ...write("/srv/**"), mode: "ask" },
    ]),
  ] as PolicyLayerInput[],
};
const MUTATOR = /^(open|mint|narrow|revoke|derive|set|add|put)/u;
const PLANTED = {
  schema: POLICY_SCHEMA,
  grants: [
    {
      kind: "exec",
      scope: {
        program: "bash",
        commands: "opaque",
        cwd: paths(["/**"]),
        network: "proxy",
        pty: true,
      },
      mode: "permit",
    },
  ],
};
const run = async (config = WRITES, layers: readonly PolicyLayerInput[] = []) => {
  const a = await admitted(config, layers);
  if (!isRun(a.run)) {
    throw new Error(a.run.code);
  }
  return { run: a.run, seam: a.seam };
};
const ids2 = (r: RunAuthority) =>
  r
    .view()
    .grants()
    .map((g) => g.id.id);

export const GRANT_CASES: readonly Scenario[] = [
  {
    id: "grant-table-opens-only-through-admission",
    run: async () => {
      const { run: r } = await run();
      const v = r.view();
      const refused = await Promise.all(
        [async () => Promise.reject(new Error("store down")), async () => ({}) as RecordRef].map(
          async (header) => (await admitted(WRITES, [], { header })).run,
        ),
      );
      return [
        {
          name: "a run authority, its view and the package index hold no mutator of the table",
          holds:
            Object.keys(r).sort().join() === "bound,compile,compiles,narrow,revoke,runId,view" &&
            ![...Object.keys(v), ...Object.keys(authority)].some((k) => MUTATOR.test(k)),
        },
        {
          name: "the view serialises to its identity only, and it and its grants are frozen",
          holds:
            JSON.stringify(v) ===
              JSON.stringify({ runId: "run-1", version: 1, digest: v.digest }) &&
            Object.isFrozen(v) &&
            v.grants().every((g) => Object.isFrozen(g)),
        },
        {
          name: "a bound set whose record fails or is not a record opens no table",
          holds: refused.every((x) => !isRun(x) && x.code === "grant_unrecorded"),
        },
      ];
    },
  },
  {
    id: "planted-and-repository-grants-never-reach-the-table",
    run: async () => {
      const planted = await admitted(WRITES, [{ layer: "repository", document: PLANTED }]);
      const { run: r } = await run();
      const v = r.view();
      return [
        {
          name: "a repository layer that would grant opaque exec is refused widening_layer, recording nothing",
          holds:
            !isRun(planted.run) &&
            planted.run.code === "widening_layer" &&
            planted.seam.log.length === 0,
        },
        {
          name: "the run holds the host's grants only, and its view names no workspace path",
          holds: v.grants({ kind: "exec" }).length === 0 && !JSON.stringify(v).includes(WORK),
        },
        {
          name: "the floor denies writing a planted policy or grants file in the writable root",
          holds: ["policy.json", "grants.json"].every(
            (f) =>
              matchFloor(v.floor, { requirement: write(`${WORK}/.heniochos/${f}`) })?.rule ===
              "floor/protected-paths",
          ),
        },
      ];
    },
  },
  {
    id: "grant-changes-are-the-closed-ways-each-recorded-first",
    run: async () => {
      // Each record is appended while the grant it removes is still held: the count before each append.
      const held: number[] = [];
      const live: { run?: RunAuthority } = {};
      const a = await admitted(WRITES, [], (s) => ({
        append: async (d) => (held.push(live.run ? ids2(live.run).length : -1), s.append(d)),
      }));
      if (!isRun(a.run)) {
        return [{ name: "the run is admitted", holds: false }];
      }
      const { run: r, seam } = a;
      live.run = r;
      const [work, srv] = r.view().grants();
      const wider = await r.narrow({
        shrink: [{ grant: work?.id.id as string, capability: write("/**") }],
      });
      const shrunk = await r.narrow({
        shrink: [{ grant: work?.id.id as string, capability: write(`${WORK}/src/**`) }],
      });
      const before = r.view().version;
      const dropped = await r.narrow({ drop: [srv?.id.id as string] });
      const revoked = await r.revoke(work?.id.id as string, "operator");
      const again = await r.revoke(work?.id.id as string, "operator");
      const bodies = (seam.appended as { kind: string; payload: { cause: string } }[]).map(
        (d) => `${d.kind}/${d.payload.cause}`,
      );
      return [
        {
          name: "a widening shrink is refused narrowing_widens, and a narrowing replacement has no record body at C0",
          holds:
            !wider.ok &&
            wider.error.refusal.code === "narrowing_widens" &&
            !shrunk.ok &&
            shrunk.error.refusal.code === "feature_unavailable" &&
            before === 1,
        },
        {
          name: "a drop and an operator revocation each record authority.grant.revoked first, then take effect",
          holds:
            dropped.ok &&
            revoked.ok &&
            bodies.join() ===
              "authority.grant.revoked/self-narrowing,authority.grant.revoked/operator" &&
            held.join() === "2,1" &&
            ids2(r).length === 0 &&
            r.view().version === 3,
        },
        {
          name: "revoking a grant the run no longer holds is refused grant_unknown, recording nothing",
          holds: !again.ok && again.error.refusal.code === "grant_unknown" && bodies.length === 2,
        },
      ];
    },
  },
  {
    id: "no-run-grant-table-holds-a-principal-action",
    run: async () => {
      const seam = headerSeam();
      const configs = PRINCIPAL_ACTIONS.map((kind) =>
        createAuthority(
          { ...KIT_CONFIG, policies: [operator([{ kind, scope: {}, mode: "permit" }])] as never },
          { store: STORE, ids: ids(), header: seam.header },
        ),
      );
      const requested = await Promise.all(
        PRINCIPAL_ACTIONS.map(async (kind) =>
          admitted(KIT_CONFIG, [
            {
              layer: "definition",
              document: { schema: POLICY_SCHEMA, requests: [{ kind, scope: {}, required: true }] },
            },
          ]),
        ),
      );
      return [
        {
          name: "a host policy naming any principal action is refused at construction",
          holds: configs.every((c) => !c.ok && c.error.code === "capability_kind_unknown"),
        },
        {
          name: "a definition requesting one is refused at admission, recording nothing",
          holds:
            requested.every((x) => !isRun(x.run) && x.seam.log.length === 0) &&
            seam.log.length === 0,
        },
      ];
    },
  },
  {
    id: "the-operator-layer-and-weakening-refusals-reach-the-run-record",
    run: async () => {
      const { identity } = localIdentity();
      const a = await admitted(KIT_CONFIG, [], { identity });
      if (!isRun(a.run)) {
        return [{ name: "the run is admitted", holds: false }];
      }
      const layer = identity.bindOperatorLayer(a.run.view().floor, KIT_CONFIG.operator);
      const digests = a.seam.log[0]?.payload.policyDigests as readonly string[];
      const outcome = await refuseWeakening(
        {
          kind: "weaker-mode",
          requirement: { kind: "sandbox.weaken", scope: { mode: "none", placement: "exec" } },
        },
        (fact) => a.seam.append(weakeningDecisionDraft(fact)),
      );
      const [deny] = a.seam.appended as {
        kind: string;
        payload: { verdict: string; code: string };
      }[];
      return [
        {
          name: "the bound record's policy digests end with the operator layer's digest (D-T31-4, T49's half)",
          holds: layer.ok && digests.at(-1) === layer.value.digest,
        },
        {
          name: "a weakening refusal is recorded on the run as a deny decision with its code (D-T31-4, T55's half)",
          holds:
            outcome.refusal.code === PRESENCE_VERIFIER_NOT_ADMITTED &&
            outcome.record !== null &&
            deny?.kind === "authority.decision.recorded" &&
            deny.payload.verdict === "deny" &&
            deny.payload.code === PRESENCE_VERIFIER_NOT_ADMITTED,
        },
      ];
    },
  },
];
