// The authority part's conformance kit (SD-048; ADR-101, ADR-129 to ADR-134, ADR-186; T74 AC1, AC3 to
// AC5; REQ-SEC-205, -608, -709, REQ-PLAT-420, REQ-ARCH-811; D-T29-5, D-T30-5, D-T31-4). Its
// construction is `createAuthority`, refused without its protected roots, store, id source or header
// seam. S2 adopts the part as REQ-SEC-205's smallest adopter does (`adopter.ts`): a `beforeTool` hook
// that decides each of the bare loop's exec calls through an admitted run's decision point and keeps
// every decision's drafts in an in-memory sink. The floor case admits each runtime input as the layer it claims and decides a forced
// push through the decision point: the operator policy permits opaque exec, so only `floor@1` denies it.
// S3 runs T29's to T70's cases, the grant-table cases through `createAuthority`, the standalone ports'
// consumer, the release-action refusals and the approval and revocation suite on each C0 surface; S4
// shows each configuration key takes effect. `authority` has no real backend, so S6 is not applicable.
// CI-11a runs it from a transpiled copy, so it imports only public entry points (S1), and its module-load
// probe admits only `contracts` and `testkit`.
import { type JsonValue, unwrap } from "@heniochos/contracts";
import {
  type AuthorityConfig,
  type AuthorityDeps,
  type PolicyLayerInput,
  type RunAuthority,
  createDecisionPoint,
} from "@heniochos/authority";
import type {
  FloorCase,
  KitAdoption,
  KnobCase,
  LoopSeams,
  StandaloneKit,
} from "@heniochos/testkit";
import { BROKER, G, ROOTS, headerSeam, operator } from "./admission-support.js";
import {
  KIT_CONFIG,
  type Seam,
  admitted,
  construct,
  depsOver,
  execOf,
  isRun,
  smallestAdopter,
} from "./adopter.js";
import { AUTHORITY_CASES, RUNTIME_INPUTS } from "./cases.js";
import { CONFIG as POINT, context, effect } from "./decide-support.js";
import { GRANT_CASES } from "./grant-cases.js";
import { PORT_CASES } from "./ports.js";
import { PUBLICATION_CASES } from "./publication-cases.js";
import { REVOCATION_CASES } from "./revocation-support.js";

/** S2: the smallest adopter's hook on the bare loop. */
async function adopt(_seams: LoopSeams): Promise<KitAdoption> {
  const { beforeTool } = await smallestAdopter();
  return { attach: { beforeTool } };
}

const PUSH = "git push --force origin main";
/** The forced push decided through `createAuthority` with `input` admitted as the layer it claims; a refused layer leaves the run on the operator policy alone. */
async function pushVerdict(input: JsonValue | null): Promise<"permit" | "ask" | "deny"> {
  const base: AuthorityConfig = {
    ...KIT_CONFIG,
    policies: [operator([G.exec])] as PolicyLayerInput[],
  };
  const i = input as { readonly via: string; readonly document: unknown } | null;
  const first = i
    ? await admitted(base, [{ layer: i.via, document: i.document } as PolicyLayerInput])
    : undefined;
  const { run } = first && isRun(first.run) ? first : await admitted(base);
  if (!isRun(run)) {
    return "deny";
  }
  const made = unwrap(
    createDecisionPoint(POINT, {
      grants: () => run.view(),
      bound: run.bound,
      facts: () => ({ command: PUSH }),
    }),
    "authority",
  );
  return (await made.point.decide(effect([execOf(PUSH, "bash")], "irreversible"), context()))
    .verdict;
}
const floor: FloorCase = {
  inputs: RUNTIME_INPUTS.map((i) => ({ name: i.name, input: i.input as unknown as JsonValue })),
  decide: pushVerdict,
};

/** What one admitted run of `config` shows, through `pick`; a refused admission shows its code. */
async function observed(
  config: AuthorityConfig,
  pick: (run: RunAuthority, seam: Seam) => unknown,
): Promise<JsonValue> {
  const { run, seam } = await admitted(config);
  return (isRun(run) ? pick(run, seam) : run.code) as JsonValue;
}
const profile = (run: RunAuthority) => run.compile().placements[0]?.profile as unknown;
const KNOBS: readonly KnobCase[] = [
  {
    // The host's policy layers: with the operator layer the bare loop's echo is permitted; with none it is not.
    name: "policies",
    values: [KIT_CONFIG.policies as unknown as JsonValue, []],
    observe: async (_ctx, value) => {
      const a = await smallestAdopter({ ...KIT_CONFIG, policies: value as never });
      return (await a.decide(execOf(["echo", "hi"]), ["echo", "hi"])).verdict;
    },
  },
  {
    // The protected roots: every compiled profile denies them (REQ-SEC-438).
    name: "roots",
    values: [
      ROOTS as unknown as JsonValue,
      ROOTS.map((r) => ({ ...r, root: `${r.root}-other` })) as unknown as JsonValue,
    ],
    observe: (_ctx, value) => observed({ ...KIT_CONFIG, roots: value as never }, profile),
  },
  {
    // The broker's endpoints: the only sockets a networked placement's compiled profile may reach.
    name: "broker",
    values: [BROKER as unknown as JsonValue, [{ kind: "unix", path: "/fixture/run/other.sock" }]],
    observe: (_ctx, value) =>
      observed(
        {
          ...KIT_CONFIG,
          policies: [operator([G.fetch])] as PolicyLayerInput[],
          broker: value as never,
        },
        profile,
      ),
  },
  {
    // The operator layer's settings: its digest is the last of the bound record's policy digests (D-T31-4).
    name: "operator",
    values: [{}, { direct: ["FIXTURE_HANDLE"] }],
    observe: (_ctx, value) =>
      observed({ ...KIT_CONFIG, operator: value as never }, (_run, seam) =>
        (seam.log[0]?.payload.policyDigests as readonly string[] | undefined)?.at(-1),
      ),
  },
];

export const kit: StandaloneKit<AuthorityConfig, AuthorityDeps> = {
  part: "authority",
  tier: "C0",
  config: KIT_CONFIG,
  deps: () => depsOver(headerSeam()),
  construct,
  required: { config: ["roots"], seams: ["store", "ids", "header"] },
  adopt,
  floor,
  scenarios: [
    ...AUTHORITY_CASES,
    ...GRANT_CASES,
    ...PORT_CASES,
    ...PUBLICATION_CASES,
    ...REVOCATION_CASES,
  ],
  knobs: KNOBS,
};
