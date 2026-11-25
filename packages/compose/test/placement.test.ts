// T22 AC7 and AC8 (SD-051; REQ-KRN-216, REQ-SEC-301, REQ-SEC-329, REQ-KRN-217; ADR-108): every
// placement of a third-party or promoted package is checked at resolve time against an active
// admission at the installed digest whose scope covers the run, and again on resume; `in-process`
// needs first-party code, the host's own, or the admission's `tcb` statement; each failure is its
// `trust/*` refusal and nothing is moved; no language-level placement class exists; a model-authored
// component is never in process and never effective in its authoring run; and C0 refuses a placement
// that needs a component host.
import { readFileSync } from "node:fs";
import { type Issue, check, unwrap } from "@heniochos/contracts";
import { TRUST_REFUSAL_CODES } from "@heniochos/contracts/authority";
import {
  COMPONENT_PLACEMENTS,
  type ComponentPlacement,
  SLOT_KEYS,
} from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import {
  C0_PLACEMENTS,
  type CodePlan,
  type PlanComponent,
  type ResolveContext,
  createPlanBinder,
  planBoundDraft,
  resolvePlan,
  toPlan,
} from "../src/index.js";
import {
  H,
  OTHER_RUN,
  REQUIRED,
  RUN,
  SCOPE,
  TCB,
  admission,
  codeOf,
  declare,
  firstPartyOf,
  plan,
  use,
} from "./fixtures/plans.fixture.js";
import { planStore } from "./fixtures/assembly.fixture.js";

const REMOTE = declare("@acme/tools#remoteTools", SLOT_KEYS.toolsProvider);
const FIRST_PARTY = firstPartyOf(plan(REQUIRED));
/** A plan with the first-party required fillers and one third-party component, `extra` applied to it. */
const third = (extra: Partial<PlanComponent> = {}): CodePlan =>
  plan([...REQUIRED, use(REMOTE, extra)]);
/** The same plan with the third-party component's code digest left out. */
const undigested = (extra: Partial<PlanComponent> = {}): CodePlan => {
  const { implDigest: _code, ...rest } = use(REMOTE, extra);
  return plan([...REQUIRED, rest]);
};
const ctx = (
  admissions: ResolveContext["admissions"] = {},
  extra: Partial<ResolveContext> = {},
): ResolveContext => ({ run: RUN, firstParty: FIRST_PARTY, admissions, ...extra });
const refused = (p: CodePlan, c: ResolveContext): readonly Issue[] =>
  ((r) => (r.ok ? [] : r.error))(resolvePlan(p, c));
const admitted = (extra: Parameters<typeof admission>[1] = {}) => ({
  [REMOTE.kind]: admission(REMOTE.kind, extra),
});

describe("placement by trust (AC7; REQ-KRN-216, REQ-SEC-301)", () => {
  it("refuses each failed admission check with its trust/* code, at its path, and moves nothing", () => {
    const cases: Record<
      (typeof TRUST_REFUSAL_CODES)[number],
      readonly [CodePlan, ResolveContext, string]
    > = {
      "trust/not_admitted": [third(), ctx(), "placement"],
      "trust/digest_mismatch": [
        third(),
        ctx(
          admitted({
            tcb: TCB,
            subject: { ...admission(REMOTE.kind).subject, installedTree: H("9") } as never,
          }),
        ),
        "implDigest",
      ],
      "trust/revoked": [third(), ctx(admitted({ tcb: TCB, state: "revoked" })), "placement"],
      "trust/scope": [
        third(),
        ctx(admitted({ tcb: TCB, scope: { ...SCOPE, store: "store-2" } as typeof SCOPE })),
        "placement",
      ],
    };
    for (const [code, [p, c, field]] of Object.entries(cases)) {
      const r = resolvePlan(p, c);
      expect(r.ok, code).toBe(false);
      expect(r.ok ? [] : r.error, code).toEqual([
        expect.objectContaining({ code, path: ["components", 2, field] }),
      ]);
      expect(p.components[2]?.placement ?? p.components[2]?.declaration.placement, code).toBe(
        "in-process",
      );
    }
    expect(Object.keys(cases).sort()).toEqual([...TRUST_REFUSAL_CODES].sort());
  });

  it("admits an in-process third-party package only under an active admission at its exact digest that carries the tcb statement", () => {
    const r = resolvePlan(third(), ctx(admitted({ tcb: TCB })));
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    const instance = r.value.plan.instances.find((i) => i.identity.kind === REMOTE.kind);
    expect(instance?.placement).toBe("in-process");
    expect(r.value.admissions).toEqual([{ instance: instance?.id, admission: "adm-remoteTools" }]);
    expect(refused(third(), ctx(admitted()))).toEqual([
      expect.objectContaining({ code: "trust/not_admitted", path: ["components", 2, "placement"] }),
    ]);
    expect(resolvePlan(third({ placement: "sandboxed-exec" }), ctx(admitted())).ok).toBe(true);
    expect(refused(undigested(), ctx(admitted({ tcb: TCB })))).toEqual([
      expect.objectContaining({ code: "trust/digest_mismatch" }),
    ]);
    expect(
      refused(
        third(),
        ctx(admitted({ tcb: TCB, scope: { ...SCOPE, storeEpoch: 2 } as typeof SCOPE })),
      ),
    ).toEqual([expect.objectContaining({ code: "trust/scope" })]);
  });

  it("checks every third-party placement, not only in-process ones", () => {
    expect(refused(third({ placement: "sandboxed-exec" }), ctx())).toEqual([
      expect.objectContaining({ code: "trust/not_admitted" }),
    ]);
    expect(
      refused(third({ placement: "sandboxed-exec" }), ctx(admitted({ state: "quarantined" }))),
    ).toEqual([expect.objectContaining({ code: "trust/revoked" })]);
    const service = admission(REMOTE.kind, {
      tcb: TCB,
      subject: {
        kind: "remote-service",
        endpoint: { schema: { id: "heniochos/endpoint@1", digest: H("1") }, digest: H("2") },
        protocol: { id: "heniochos/mcp@1", digest: H("3") },
        credentialAudience: H("4"),
      },
    });
    expect(refused(third(), ctx({ [REMOTE.kind]: service }))).toEqual([
      expect.objectContaining({ code: "trust/not_admitted" }),
    ]);
  });

  it("places first-party code and the host's own code in process with no admission", () => {
    expect(
      resolvePlan(third(), ctx({}, { firstParty: [...FIRST_PARTY, codeOf(REMOTE.kind)] })).ok,
    ).toBe(true);
    expect(resolvePlan(third({ origin: { kind: "application" } }), ctx()).ok).toBe(true);
    expect(resolvePlan(undigested({ origin: { kind: "application" } }), ctx()).ok).toBe(true);
  });

  it("revalidates on resume: a superseded admission serves only a resume, and a revocation since the start refuses", () => {
    for (const state of ["proposed", "held", "superseded"] as const) {
      expect(refused(third(), ctx(admitted({ tcb: TCB, state }))), state).toEqual([
        expect.objectContaining({ code: "trust/not_admitted" }),
      ]);
    }
    expect(
      resolvePlan(third(), ctx(admitted({ tcb: TCB, state: "superseded" }), { resume: true })).ok,
    ).toBe(true);
    expect(resolvePlan(third(), ctx(admitted({ tcb: TCB }), { resume: true })).ok).toBe(true);
    expect(
      refused(third(), ctx(admitted({ tcb: TCB, state: "revoked" }), { resume: true })),
    ).toEqual([expect.objectContaining({ code: "trust/revoked" })]);
    expect(refused(third(), ctx(admitted({ tcb: TCB, state: "held" }), { resume: true }))).toEqual([
      expect.objectContaining({ code: "trust/not_admitted" }),
    ]);
  });

  it("never moves a placement: a resolved plan keeps each requested placement, and a refused one returns no plan", () => {
    const r = resolvePlan(third({ placement: "sandboxed-exec" }), ctx(admitted()));
    expect(r.ok && r.value.plan.instances.map((i) => i.placement)).toEqual([
      "in-process",
      "sandboxed-exec",
      "in-process",
    ]);
    const no = resolvePlan(third(), ctx());
    expect("value" in no).toBe(false);
  });
});

describe("no language-level placement class (AC7; REQ-SEC-329)", () => {
  it("has exactly contracts' four placement classes, in the code and in the committed schema", () => {
    expect([...COMPONENT_PLACEMENTS].sort()).toEqual([
      "component-host",
      "hosted-participant",
      "in-process",
      "sandboxed-exec",
    ]);
    const schema = JSON.parse(
      readFileSync(
        new URL("../../contracts/schemas/component-placement.1.json", import.meta.url),
        "utf8",
      ),
    ) as { anyOf: { const: string }[] };
    expect(schema.anyOf.map((a) => a.const).sort()).toEqual([...COMPONENT_PLACEMENTS].sort());
  });

  it("refuses a vm realm, proxy or compartment placement as unknown, never as a sandbox", () => {
    for (const placement of ["vm", "realm", "proxy", "compartment", "hardened-compartment"]) {
      const r = toPlan(third({ placement: placement as ComponentPlacement }));
      expect(r.ok ? [] : r.error, placement).toEqual([
        expect.objectContaining({
          code: "placement_unknown",
          path: ["components", 2, "placement"],
        }),
      ]);
      const declared = toPlan(
        plan([...REQUIRED, use({ ...REMOTE, placement: placement as ComponentPlacement })]),
      );
      expect(declared.ok ? [] : declared.error, placement).toEqual([
        expect.objectContaining({
          code: "placement_unknown",
          path: ["components", 2, "declaration", "placement"],
        }),
      ]);
    }
  });
});

describe("model-authored components and the component host (AC7, AC8; REQ-KRN-217's C0 slice)", () => {
  const authored = (run = OTHER_RUN, placement: ComponentPlacement = "sandboxed-exec") =>
    third({ origin: { kind: "model-authored", run }, placement });

  it("never places a model-authored component in process, even with an admission carrying the tcb statement", () => {
    expect(refused(authored(OTHER_RUN, "in-process"), ctx(admitted({ tcb: TCB })))).toEqual([
      expect.objectContaining({
        code: "model_authored_in_process",
        path: ["components", 2, "placement"],
      }),
    ]);
  });

  it("never lets a model-authored component take effect in the run that authored it", () => {
    expect(refused(authored(RUN), ctx(admitted()))).toEqual([
      expect.objectContaining({
        code: "model_authored_same_run",
        path: ["components", 2, "origin"],
      }),
    ]);
    expect(refused(authored(RUN), ctx(admitted(), { resume: true }))).toEqual([
      expect.objectContaining({ code: "model_authored_same_run" }),
    ]);
    // In a later run it is promoted code: it needs an admission like any third-party package.
    expect(resolvePlan(authored(OTHER_RUN), ctx(admitted())).ok).toBe(true);
    expect(refused(authored(OTHER_RUN), ctx())).toEqual([
      expect.objectContaining({ code: "trust/not_admitted" }),
    ]);
  });

  it("refuses at C0 a placement that needs a component host or a hosted participant, first-party code included", () => {
    expect(C0_PLACEMENTS).toEqual(["in-process", "sandboxed-exec"]);
    for (const placement of ["component-host", "hosted-participant"] as const) {
      const firstParty = ctx({}, { firstParty: [...FIRST_PARTY, codeOf(REMOTE.kind)] });
      expect(refused(third({ placement }), firstParty), placement).toEqual([
        expect.objectContaining({
          code: "placement_unavailable",
          path: ["components", 2, "placement"],
        }),
      ]);
      expect(
        refused(third({ placement }), ctx(admitted())).map((i) => i.code),
        placement,
      ).toEqual(["placement_unavailable"]);
    }
  });
});

// T80 AC6 (REQ-SEC-342; S6 §3.4 rule 3; ADR-264): the binding, and so `compose.plan.bound`, lists
// the in-process instances' admission ids outside the plan digest.
describe("the trust facts beside the plan digest (T80 AC6; REQ-SEC-342)", () => {
  const BOUND = JSON.parse(
    readFileSync(
      new URL("../../contracts/schemas/compose/plan-bound.1.json", import.meta.url),
      "utf8",
    ),
  ) as unknown;
  const resolved = (c: ResolveContext, p = third()) => {
    const r = resolvePlan(p, c);
    if (!r.ok) {
      throw new Error("the fixture plan resolves");
    }
    return r.value;
  };

  it("lists an in-process admission id in the binding, and the plan digest is unchanged when only it changes", async () => {
    const one = resolved(ctx(admitted({ tcb: TCB })));
    const other = resolved(
      ctx({ [REMOTE.kind]: admission(REMOTE.kind, { tcb: TCB, admission: "adm-other" as never }) }),
    );
    expect(one.binding.trust).toEqual({ admissions: ["adm-remoteTools"], domains: [] });
    expect(other.binding.trust).toEqual({ admissions: ["adm-other"], domains: [] });
    expect(other.planDigest).toBe(one.planDigest);
    expect(other.plan).toEqual(one.plan);
    const bound = unwrap(
      await createPlanBinder({}, { plans: planStore() }).bind(RUN, one),
      "compose",
    );
    const draft = planBoundDraft(bound);
    expect((draft.payload as { binding: unknown }).binding).toEqual(bound.binding);
    expect(bound.binding.trust).toEqual(one.binding.trust);
    expect(check(BOUND, draft.payload).ok).toBe(true);
  });

  it("lists no sandboxed-exec admission, and a run that relied on none keeps its binding without trust facts", () => {
    const sandboxed = resolved(ctx(admitted()), third({ placement: "sandboxed-exec" }));
    expect(sandboxed.admissions).toHaveLength(1);
    expect(sandboxed.binding.trust).toBeUndefined();
    const firstPartyOnly = toPlan(plan(REQUIRED));
    expect(firstPartyOnly.ok && firstPartyOnly.value.binding).not.toHaveProperty("trust");
    expect(resolved(ctx(), plan(REQUIRED)).binding).not.toHaveProperty("trust");
  });
});
