// T22 AC5, AC6 and AC10a (SD-050; REQ-KRN-205, REQ-DX-141, REQ-KRN-206, REQ-KRN-228; ADR-107): instance
// ids are stable and move with each input REQ-KRN-205 lists; the plan digest moves with every covered
// input and not with annotations, descriptions, task input or what is recorded beside it; two
// strategy plans differ only in the strategy's binding; a plan with an undigested component compiles
// `identified: false` and runs over the bare loop; and `toPlan()` compiles every expressible fixture.
import {
  type Digest,
  type JsonObject,
  type JsonValue,
  canonicalize,
  unwrap,
} from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import type { ModelRequest } from "@heniochos/contracts/model";
import { type LoopHooks, createBareLoop, createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  type CodePlan,
  type InstanceIdInput,
  type PlanComponent,
  type PlanResolution,
  componentInstanceId,
  configDigest,
  planDigest,
  resolveKnobs,
  resolvePlan,
  toPlan,
} from "../src/index.js";
import {
  BINDINGS,
  COMPACT,
  ENVELOPE,
  FIVE_KINDS,
  H,
  OTHER_RUN,
  REQUIRED,
  RUN,
  STRATEGY,
  TOOLS,
  VERIFY_RETRY,
  declare,
  firstPartyOf,
  plan,
  use,
} from "./fixtures/plans.fixture.js";

const compiled = (p: CodePlan): PlanResolution => {
  const r = toPlan(p);
  if (!r.ok) {
    throw new Error(
      `expected the plan to compile: ${r.error.map((i) => `${i.code} ${i.path.join(".")}`).join(", ")}`,
    );
  }
  return r.value;
};
const digestOf = (p: CodePlan): Digest => compiled(p).planDigest;
const A = declare("@acme/req#a", SLOT_KEYS.modelRequest);
const B = declare("@acme/req#b", SLOT_KEYS.modelRequest);
const TWO = declare("@acme/x#twoSlots", SLOT_KEYS.toolsProvider, {
  fills: [SLOT_KEYS.toolsProvider, SLOT_KEYS.instructionsSource],
});
const base = (
  extra: Partial<CodePlan> = {},
  components: readonly PlanComponent[] = [
    ...FIVE_KINDS,
    use(COMPACT),
    use(A),
    use(B),
    use(TWO, { slot: SLOT_KEYS.toolsProvider }),
  ],
) => plan(components, extra);
const PROFILE = {
  id: "profile-1",
  version: "0.1.0",
  behaviorDigest: H("1"),
  domain: {
    provider: "fixture",
    requestedModel: "fake-model",
    immutableSnapshot: { unavailable: true },
    endpoint: "fixture",
    route: H("2"),
    upstream: { unavailable: true },
    dialect: { id: "messages", revision: "1" },
    adapter: H("3"),
    capabilityEvidence: H("4"),
    effectiveDefaults: H("5"),
    requestConfig: H("6"),
    identityAssurance: "declared-route",
  },
  capabilityBinding: H("7"),
  compiledOverlay: H("8"),
  componentClosure: H("9"),
  rules: [],
} as const;
const withBindings = (b: object): Partial<CodePlan> => ({
  bindings: { ...BINDINGS, ...b } as CodePlan["bindings"],
});
const replaced = (kind: string, u: PlanComponent): PlanComponent[] =>
  [...FIVE_KINDS, use(COMPACT), use(A), use(B), use(TWO, { slot: SLOT_KEYS.toolsProvider })].map(
    (c) => (c.declaration.kind === kind ? u : c),
  );

describe("component instance ids (AC5; REQ-KRN-205)", () => {
  const input: InstanceIdInput = {
    kind: COMPACT.kind,
    implDigest: H("1"),
    slot: SLOT_KEYS.contextCompact,
    configDigest: unwrap(configDigest(resolveKnobs(COMPACT))),
    ordinal: 0,
  };
  const id = (i: InstanceIdInput) => unwrap(componentInstanceId(i));

  it("is stable for identical inputs and moves with each of its inputs", () => {
    expect(id({ ...input })).toBe(id(input));
    const mutants = {
      kind: { ...input, kind: "@acme/context#other" as const },
      implDigest: { ...input, implDigest: H("2") },
      slot: { ...input, slot: SLOT_KEYS.contextNotice },
      "slot major": { ...input, slot: "context/compact@2" as const },
      configDigest: {
        ...input,
        configDigest: unwrap(configDigest(resolveKnobs(COMPACT, { keepLast: 9 }))),
      },
      ordinal: { ...input, ordinal: 1 },
    };
    for (const [name, m] of Object.entries(mutants)) {
      expect(id(m), name).not.toBe(id(input));
    }
    const { implDigest: _code, ...unidentified } = input;
    expect(id(unidentified)).not.toBe(id(input));
  });

  it("digests the configuration with every default applied: a stated default is the same configuration", () => {
    expect(resolveKnobs(COMPACT)).toEqual({ keepLast: 4, aggressive: false });
    expect(unwrap(configDigest(resolveKnobs(COMPACT, { keepLast: 4 })))).toBe(
      unwrap(configDigest(resolveKnobs(COMPACT))),
    );
    const [stated, unstated] = [
      compiled(base({}, replaced(COMPACT.kind, use(COMPACT, { config: { keepLast: 4 } })))),
      compiled(base()),
    ];
    expect(stated.planDigest).toBe(unstated.planDigest);
    expect(stated.plan.instances.find((i) => i.identity.kind === COMPACT.kind)?.knobs).toEqual({
      keepLast: 4,
      aggressive: false,
    });
  });
});

describe("the plan digest's coverage (AC5, AC10a; REQ-KRN-205, REQ-DX-141, HOST-01h at the fixture layer)", () => {
  const reference = digestOf(base());

  it("is the canonical digest of the plan's behaviour projection, stable across compiles", () => {
    const r = compiled(base());
    expect(r.planDigest).toBe(unwrap(planDigest(r.plan)));
    expect(digestOf(base())).toBe(reference);
    expect(JSON.parse(unwrap(canonicalize(r.plan as unknown as JsonValue)))).toEqual(r.plan);
    expect(
      Object.isFrozen(r.plan) &&
        Object.isFrozen(r.plan.instances[0]) &&
        Object.isFrozen(r.plan.bindings.envelope),
    ).toBe(true);
  });

  it("moves with each covered input, one varied at a time", () => {
    const covered: Record<string, CodePlan> = {
      "component code": base({}, replaced(COMPACT.kind, use(COMPACT, { implDigest: H("e") }))),
      "component configuration (a knob value)": base(
        {},
        replaced(COMPACT.kind, use(COMPACT, { config: { keepLast: 9 } })),
      ),
      slot: base({}, replaced(TWO.kind, use(TWO, { slot: SLOT_KEYS.instructionsSource }))),
      "chain order": base({}, [
        ...FIVE_KINDS,
        use(COMPACT),
        use(B),
        use(A),
        use(TWO, { slot: SLOT_KEYS.toolsProvider }),
      ]),
      "authority policy": base(
        withBindings({ authority: { ...BINDINGS.authority, policyDigest: H("e") } }),
      ),
      "effect policy": base(withBindings({ effects: { policyDigest: H("e") } })),
      profile: base(withBindings({ profile: PROFILE })),
      "sandbox configuration": base(
        withBindings({ sandbox: { ...BINDINGS.sandbox, configDigest: H("e") } }),
      ),
      "workspace manifest": base(
        withBindings({ sandbox: { ...BINDINGS.sandbox, workspaceManifest: H("e") } }),
      ),
      "budget vector": base(
        withBindings({ envelope: { ...ENVELOPE, budget: { ...ENVELOPE.budget, steps: 61 } } }),
      ),
      "the rest of the resolved execution envelope": base(
        withBindings({
          envelope: { ...ENVELOPE, timeouts: { ...ENVELOPE.timeouts, toolCallMs: 1 } },
        }),
      ),
      "model reference": base(
        withBindings({
          model: { ...BINDINGS.model, ref: { ...BINDINGS.model.ref, model: "fake-model-2" } },
        }),
      ),
      "adapter identity": base(
        withBindings({
          model: { ...BINDINGS.model, adapter: { ...BINDINGS.model.adapter, implDigest: H("e") } },
        }),
      ),
      overlay: base({ overlays: [{}] }),
    };
    const seen = new Set([reference]);
    for (const [input, p] of Object.entries(covered)) {
      const d = digestOf(p);
      expect(d, input).not.toBe(reference);
      seen.add(d);
    }
    expect(seen.size).toBe(Object.keys(covered).length + 1);
    expect(digestOf(base({ overlays: [{}, {}] }))).not.toBe(digestOf(base({ overlays: [{}] })));
  });

  it("does not move for annotations, descriptions or task input", () => {
    expect(
      digestOf(base({ description: "a coding helper", annotations: { layout: { x: 1 } } })),
    ).toBe(reference);
    expect(digestOf(base({ overlays: [{ description: "first" }] }))).toBe(
      digestOf(base({ overlays: [{ description: "second" }] })),
    );
    // Task input reaches a run through its RunSpec, never the plan: the same plan for two runs and two tasks is one digest.
    const firstParty = firstPartyOf(base());
    const [one, two] = [
      resolvePlan(base(), { run: RUN, firstParty }),
      resolvePlan(base(), { run: OTHER_RUN, firstParty }),
    ];
    expect(
      one.ok &&
        two.ok &&
        one.value.planDigest === two.value.planDigest &&
        one.value.planDigest === reference,
    ).toBe(true);
  });

  it("records price tables, capability snapshots and a hosted participant's reported version beside the digest, never in it", () => {
    const beside = compiled(base({ beside: { priceTable: H("a"), capabilities: H("b") } }));
    expect(beside.planDigest).toBe(reference);
    expect(beside.binding.bindings).toMatchObject({ priceTable: H("a"), capabilities: H("b") });
    expect(
      compiled(base({ beside: { priceTable: H("c"), capabilities: H("d") } })).planDigest,
    ).toBe(reference);
    expect(JSON.stringify(beside.plan)).not.toContain(H("a"));
    const hosted = (participantVersion: string) =>
      plan([], {
        hosted: {
          adapter: {
            kind: "@heniochos/hosting-claude#adapter",
            version: "0.1.0",
            implDigest: H("9"),
          },
          participantVersion,
          capabilityRecordDigest: H("8"),
          opaque: true,
        },
      });
    const [v1, v2] = [compiled(hosted("1.0.0")), compiled(hosted("2.0.0"))];
    expect([v1.plan.hosted?.participantVersion, v2.plan.hosted?.participantVersion]).toEqual([
      "1.0.0",
      "2.0.0",
    ]);
    expect(v1.planDigest).toBe(v2.planDigest);
  });

  it("binds the covered digests beside the plan digest, as the run header's plan binding records them", () => {
    const r = compiled(base(withBindings({ profile: PROFILE })));
    expect(r.binding).toEqual({
      planDigest: r.planDigest,
      definitionDigest: "sdk-built",
      identified: true,
      bindings: {
        profile: PROFILE.behaviorDigest,
        authorityPolicy: H("4"),
        sandboxConfig: H("5"),
        workspaceManifest: H("6"),
      },
    });
  });

  it("gives two strategy plans that differ only in the strategy's binding (HOST-01h, tool-loop and verify-retry)", () => {
    const loop = compiled(plan(FIVE_KINDS));
    const retry = compiled(
      plan(FIVE_KINDS.map((c) => (c.declaration.kind === STRATEGY.kind ? use(VERIFY_RETRY) : c))),
    );
    expect(retry.planDigest).not.toBe(loop.planDigest);
    expect(retry.plan.bindings).toEqual(loop.plan.bindings);
    const differ = loop.plan.instances.flatMap((i, n) =>
      JSON.stringify(i) === JSON.stringify(retry.plan.instances[n]) ? [] : [i.slot],
    );
    expect(differ).toEqual([SLOT_KEYS.controlStrategy]);
    expect({ ...retry.plan, instances: [] }).toEqual({ ...loop.plan, instances: [] });
  });
});

describe("unidentified plans and toPlan() (AC6, AC10a; REQ-KRN-206, REQ-KRN-228)", () => {
  /** An inline closure of the host's own: a model-request interceptor with no code digest. */
  const PREFIX = declare("@acme/app#systemPrefix", SLOT_KEYS.modelRequest, {
    knobs: [
      {
        name: "text",
        schema: { type: "string" },
        default: "Be brief.",
        effect: [{ observable: "model-request" }],
        effectTest: "app.prefix.text",
      },
    ],
  });
  const createPrefix =
    (knobs: JsonObject) =>
    (r: ModelRequest): ModelRequest => ({
      ...r,
      system: [...r.system, { type: "text", text: String(knobs.text as string) }],
    });
  const unidentified = plan([
    ...FIVE_KINDS,
    { declaration: PREFIX, origin: { kind: "application" } },
  ]);

  it("compiles a plan whose component has no implementation digest, marked identified: false, and records it so", () => {
    const r = compiled(unidentified);
    expect(r.plan.identified).toBe(false);
    expect(r.binding.identified).toBe(false);
    expect(r.plan.instances.find((i) => i.identity.kind === PREFIX.kind)?.identity).toEqual({
      kind: PREFIX.kind,
      version: "0.1.0",
    });
    expect(compiled(plan(FIVE_KINDS)).plan.identified).toBe(true);
    const undigestedAdapter = compiled(
      plan(
        FIVE_KINDS,
        withBindings({
          model: {
            ...BINDINGS.model,
            adapter: { kind: BINDINGS.model.adapter.kind, version: "0.1.0" },
          },
        }),
      ),
    );
    expect(undigestedAdapter.plan.identified).toBe(false);
    const placed = resolvePlan(unidentified, { run: RUN, firstParty: firstPartyOf(unidentified) });
    expect(placed.ok && placed.value.plan.identified === false).toBe(true);
  });

  it("runs the unidentified plan's component over the bare loop", async () => {
    const r = compiled(unidentified);
    const instance = r.plan.instances.find((i) => i.identity.kind === PREFIX.kind);
    if (!instance) {
      throw new Error("the plan holds the inline component");
    }
    const interceptor = createPrefix(instance.knobs as JsonObject);
    let calls = 0;
    const attach: LoopHooks = {
      beforeModel: async (request) => ((calls += 1), interceptor(request)),
    };
    const f = createLoopFixture();
    const result = await createBareLoop(f.config, { ...f.seams, ...f.deps, attach }).run(f.task, {
      maxSteps: 4,
    });
    expect(result.outcome).toBe("completed");
    expect(calls).toBe(result.steps);
    expect(
      f.seams.model.requests.every((q) =>
        q.system.some((s) => s.type === "text" && s.text === "Be brief."),
      ),
    ).toBe(true);
  }, 20_000);

  it("succeeds on every expressible code-built fixture and marks exactly the unidentified ones", () => {
    const fixtures: Record<string, readonly [CodePlan, boolean]> = {
      "five slot kinds": [plan(FIVE_KINDS), true],
      "an inline closure": [unidentified, false],
      "a hosted participant with an undigested adapter": [
        plan([], {
          hosted: {
            adapter: { kind: "@heniochos/hosting-claude#adapter", version: "0.1.0" },
            participantVersion: "unknown",
            capabilityRecordDigest: H("8"),
            opaque: true,
          },
        }),
        false,
      ],
      "a component-host placement": [
        plan([
          ...FIVE_KINDS,
          use(
            declare("@acme/x#hosted", SLOT_KEYS.verifyValidator, { placement: "component-host" }),
          ),
        ]),
        true,
      ],
      "an unadmitted third-party package in process": [
        plan([...REQUIRED, use(declare("@acme/tools#remote", SLOT_KEYS.toolsProvider))]),
        true,
      ],
      "a model-authored component": [
        plan([
          ...REQUIRED,
          use(TOOLS, { origin: { kind: "model-authored", run: RUN }, placement: "sandboxed-exec" }),
        ]),
        true,
      ],
      "overlays and exclusions": [
        plan([...FIVE_KINDS, use(COMPACT)], {
          overlays: [
            { components: [use(COMPACT, { config: { keepLast: 2 } })] },
            { exclude: [COMPACT.kind] },
          ],
        }),
        true,
      ],
    };
    for (const [name, [p, identified]] of Object.entries(fixtures)) {
      const r = toPlan(p);
      expect(r.ok, name).toBe(true);
      expect(r.ok && r.value.plan.identified, name).toBe(identified);
    }
  });

  it("marks a research-only knob set away from its default", () => {
    expect(compiled(plan([...FIVE_KINDS, use(COMPACT)])).plan.researchOnly).toBe(false);
    expect(
      compiled(plan([...FIVE_KINDS, use(COMPACT, { config: { aggressive: false } })])).plan
        .researchOnly,
    ).toBe(false);
    expect(
      compiled(plan([...FIVE_KINDS, use(COMPACT, { config: { aggressive: true } })])).plan
        .researchOnly,
    ).toBe(true);
  });

  it("refuses an undeclared knob and a value outside I-JSON", () => {
    const r = toPlan(
      plan([...FIVE_KINDS, use(COMPACT, { config: { keepLast: 2, keepFirst: 1 } })]),
    );
    expect(r.ok ? [] : r.error).toEqual([
      expect.objectContaining({
        code: "knob_undeclared",
        path: ["components", 7, "config", "keepFirst"],
      }),
    ]);
    // T27: a value outside its knob's schema is refused first (knob_value_invalid); an unbounded knob still refuses a value outside I-JSON.
    const outside = toPlan(
      plan([...FIVE_KINDS, use(COMPACT, { config: { keepLast: Number.NaN } })]),
    );
    expect(outside.ok ? [] : outside.error.map((i) => i.code)).toEqual(["knob_value_invalid"]);
    const ANY = declare("@acme/x#anyValue", SLOT_KEYS.modelRequest, {
      knobs: [
        {
          name: "value",
          schema: {},
          default: 0,
          effect: [{ observable: "model-request" }],
          effectTest: "x.any-value",
        },
      ],
    });
    const bad = toPlan(plan([...FIVE_KINDS, use(ANY, { config: { value: Number.NaN } })]));
    expect(bad.ok ? [] : bad.error.map((i) => i.code)).toEqual(["config_not_json"]);
    const unbound = toPlan(
      plan(FIVE_KINDS, withBindings({ secrets: [Number.POSITIVE_INFINITY as unknown as string] })),
    );
    expect(unbound.ok ? [] : unbound.error.map((i) => i.code)).toEqual(["bindings_not_json"]);
  });
});
