// compose's kit cases, T22 slice (deliverable 5; SD-050, SD-051): resolving a code-built plan, for
// T27's compose kit to run; the T26 slice follows. They import only public entry points (S1), so a kit can take them over
// as they are; each case returns named assertions over a fresh resolution.
import { kindTable } from "@heniochos/contracts";
import { SLOT_CATALOGUE, SLOT_KEYS, SLOT_KINDS } from "@heniochos/contracts/compose";
import { TRUST_REFUSAL_CODES } from "@heniochos/contracts/authority";
import {
  COMPOSE_EVENT_SCHEMAS,
  type CodePlan,
  type PlanComponent,
  type ResolveContext,
  assemble,
  checkEffectiveExecutionEnvelope,
  childExecutionEnvelope,
  createPlanBinder,
  resolvePlan,
  runCensus,
  toPlan,
} from "@heniochos/compose";
import type { Scenario } from "@heniochos/testkit";
import {
  ARGS,
  type Behaviour,
  type Journal,
  SMALL,
  TOOLS as TOOL_PROVIDER,
  WATCH,
  bindFor,
  censusSubject,
  component,
  planStore,
  runLog,
} from "./fixtures/assembly.fixture.js";
import {
  ASSEMBLE,
  BINDINGS,
  COMPACT,
  ENVELOPE,
  FIVE_KINDS,
  H,
  OTHER_RUN,
  OUTPUT,
  REPAIR,
  REQUIRED,
  RUN,
  SCOPE,
  STRICT,
  TCB,
  TOOLS,
  VALIDATE,
  admission,
  codeOf,
  declare,
  firstPartyOf,
  plan,
  use,
} from "./fixtures/plans.fixture.js";

const codes = (p: CodePlan, c?: ResolveContext): string[] =>
  ((r) => (r.ok ? [] : r.error.map((i) => i.code)))(
    c === undefined ? toPlan(p) : resolvePlan(p, c),
  );
const digestOf = (p: CodePlan): string =>
  ((r) => (r.ok ? r.value.planDigest : "refused"))(toPlan(p));
const REMOTE = declare("@acme/tools#remoteTools", SLOT_KEYS.toolsProvider);
const ctx = (extra: Partial<ResolveContext> = {}): ResolveContext => ({
  run: RUN,
  firstParty: firstPartyOf(plan(REQUIRED)),
  ...extra,
});
const third = (extra: Partial<PlanComponent> = {}): CodePlan =>
  plan([...REQUIRED, use(REMOTE, extra)]);
const admitted = (extra: Parameters<typeof admission>[1] = {}) => ({
  admissions: { [REMOTE.kind]: admission(REMOTE.kind, extra) },
});

/** The resolution cases (REQ-KRN-202, -203, -205, -206, -216, -217, -220, -228, REQ-DX-141, REQ-POS-500, -512, REQ-SEC-301, -329). */
export const COMPOSE_CASES: readonly Scenario[] = [
  {
    id: "fills-the-five-slot-kinds",
    run: async () => {
      const r = toPlan(plan(FIVE_KINDS));
      const kinds = new Set(
        r.ok
          ? r.value.plan.instances.map((i) => SLOT_CATALOGUE.find((s) => s.key === i.slot)?.kind)
          : [],
      );
      return [
        {
          name: "a plan with a component of each slot kind resolves",
          holds: r.ok && SLOT_KINDS.every((k) => kinds.has(k)),
        },
        {
          name: "a bare-string slot key is refused",
          holds: codes(plan([...REQUIRED, use(declare("@acme/x#y", "compact"))])).includes(
            "slot_key_bare",
          ),
        },
        {
          name: "an observer taking a run seam or sitting on a call path is rejected",
          holds:
            codes(
              plan([
                ...REQUIRED,
                use(
                  declare("@acme/x#watch", SLOT_KEYS.observeOutcome, {
                    needs: ["decide"],
                    ordering: { position: "outermost" },
                  }),
                ),
              ]),
            ).join() === "observer_alters_control_flow,observer_blocks",
        },
      ];
    },
  },
  {
    id: "keeps-run-seams-bound",
    run: async () => [
      {
        name: "a run seam named as a slot filler is rejected",
        holds: codes(
          plan([...REQUIRED, use(declare("@acme/x#y", "kernel/event-sink@1"))]),
        ).includes("run_seam_slotted"),
      },
      {
        name: "an overlay removing a run seam is rejected",
        holds: codes(plan(FIVE_KINDS, { overlays: [{ exclude: ["decision-point"] }] })).includes(
          "run_seam_removed",
        ),
      },
      {
        name: "a component wrapping or reordering a run seam is rejected",
        holds:
          codes(
            plan([
              ...REQUIRED,
              use(
                declare("@acme/x#w", SLOT_KEYS.modelRequest, {
                  ordering: { wraps: ["@acme/m#ModelClient"], wrappedBy: ["@acme/b#BudgetMeter"] },
                }),
              ),
            ]),
          ).join() === "run_seam_wrapped,run_seam_reordered",
      },
    ],
  },
  {
    id: "sorts-declared-ordering",
    run: async () => {
      const r = toPlan(plan([...REQUIRED, use(TOOLS), use(STRICT), use(VALIDATE), use(REPAIR)]));
      const args = r.ok
        ? r.value.plan.instances
            .filter((i) => i.slot === SLOT_KEYS.toolsArgs)
            .map((i) => i.identity.kind)
        : [];
      const a = declare("@acme/r#a", SLOT_KEYS.modelRequest, {
        ordering: { wraps: ["@acme/r#b"] },
      });
      const b = declare("@acme/r#b", SLOT_KEYS.modelRequest, {
        ordering: { wraps: ["@acme/r#a"] },
      });
      return [
        {
          name: "a chain sorts by its declared constraints, document order only breaking ties",
          holds: args.join() === [REPAIR.kind, VALIDATE.kind, STRICT.kind].join(),
        },
        {
          name: "a cycle is refused at each member's path",
          holds:
            codes(plan([...REQUIRED, use(a), use(b)])).join() === "ordering_cycle,ordering_cycle",
        },
        {
          name: "a missing requires target is refused",
          holds: codes(plan([...REQUIRED, use(VALIDATE)])).join() === "requires_missing",
        },
        {
          name: "a duplicate instance name is refused",
          holds: codes(plan([...REQUIRED, use(TOOLS), use(TOOLS)])).join() === "duplicate_instance",
        },
      ];
    },
  },
  {
    id: "replaces-by-name-before-exclusions",
    run: async () => {
      const extra = declare("@acme/r#extra", SLOT_KEYS.modelRequest);
      const r = toPlan(
        plan([...FIVE_KINDS, use(COMPACT)], {
          overlays: [
            { components: [use(extra)], exclude: [extra.kind] },
            { components: [use(COMPACT, { config: { keepLast: 2 } })] },
          ],
        }),
      );
      const compact = r.ok
        ? r.value.plan.instances.filter((i) => i.identity.kind === COMPACT.kind)
        : [];
      return [
        {
          name: "an overlay's exclusions apply after its components",
          holds: r.ok && r.value.plan.instances.every((i) => i.identity.kind !== extra.kind),
        },
        {
          name: "a same-named component replaces the built-in in place",
          holds: compact.length === 1 && compact[0]?.knobs.keepLast === 2,
        },
      ];
    },
  },
  {
    id: "identifies-instances-and-plans",
    run: async () => {
      const reference = digestOf(plan(FIVE_KINDS));
      return [
        {
          name: "the plan digest is stable",
          holds: reference !== "refused" && digestOf(plan(FIVE_KINDS)) === reference,
        },
        {
          name: "a covered input moves it",
          holds:
            digestOf(
              plan(FIVE_KINDS, { bindings: { ...BINDINGS, effects: { policyDigest: H("e") } } }),
            ) !== reference,
        },
        {
          name: "annotations, descriptions and what is recorded beside it do not",
          holds:
            digestOf(
              plan(FIVE_KINDS, {
                description: "d",
                annotations: { a: 1 },
                beside: { priceTable: H("a"), capabilities: H("b") },
              }),
            ) === reference,
        },
      ];
    },
  },
  {
    id: "marks-unidentified-plans",
    run: async () => {
      const inline = toPlan(
        plan([
          ...FIVE_KINDS,
          {
            declaration: declare("@acme/app#inline", SLOT_KEYS.modelRequest),
            origin: { kind: "application" },
          },
        ]),
      );
      return [
        {
          name: "an undigested component compiles, marked identified: false",
          holds: inline.ok && !inline.value.plan.identified && !inline.value.binding.identified,
        },
      ];
    },
  },
  {
    id: "places-by-trust",
    run: async () => [
      {
        name: "an unadmitted in-process third-party package is refused trust/not_admitted",
        holds: codes(third(), ctx()).join() === "trust/not_admitted",
      },
      {
        name: "a digest mismatch is refused trust/digest_mismatch",
        holds:
          codes(third({ implDigest: H("9") }), ctx(admitted({ tcb: TCB }))).join() ===
          "trust/digest_mismatch",
      },
      {
        name: "a revoked admission is refused trust/revoked, on resume too",
        holds:
          codes(
            third(),
            ctx({ ...admitted({ tcb: TCB, state: "revoked" }), resume: true }),
          ).join() === "trust/revoked",
      },
      {
        name: "an out-of-scope admission is refused trust/scope",
        holds:
          codes(
            third(),
            ctx(admitted({ tcb: TCB, scope: { ...SCOPE, tenant: "ten-2" } as typeof SCOPE })),
          ).join() === "trust/scope",
      },
      {
        name: "the refusals are the reserved spellings",
        holds: [
          "trust/not_admitted",
          "trust/digest_mismatch",
          "trust/revoked",
          "trust/scope",
        ].every((c) => (TRUST_REFUSAL_CODES as readonly string[]).includes(c)),
      },
      {
        name: "an admission at the exact digest carrying the tcb statement admits it in process",
        holds:
          resolvePlan(third(), ctx(admitted({ tcb: TCB }))).ok &&
          codeOf(REMOTE.kind).startsWith("sha256:"),
      },
    ],
  },
  {
    id: "refuses-model-authored-and-host-placements",
    run: async () => [
      {
        name: "no compartment or vm placement class exists",
        holds:
          codes(third({ placement: "vm" as PlanComponent["placement"] & string })).join() ===
          "placement_unknown",
      },
      {
        name: "a model-authored component is never placed in process",
        holds:
          codes(
            third({ origin: { kind: "model-authored", run: OTHER_RUN } }),
            ctx(admitted({ tcb: TCB })),
          ).join() === "model_authored_in_process",
      },
      {
        name: "it never takes effect in the run that authored it",
        holds:
          codes(
            third({ origin: { kind: "model-authored", run: RUN }, placement: "sandboxed-exec" }),
            ctx(admitted()),
          ).join() === "model_authored_same_run",
      },
      {
        name: "a placement needing a component host is refused at C0",
        holds:
          codes(third({ placement: "component-host" }), ctx(admitted())).join() ===
          "placement_unavailable",
      },
    ],
  },
];

// T26 slice (deliverable 6; SD-046, SD-052): assembly, the plan bound by digest, compose's events,
// the envelope binding and the census, for T27's compose kit. Each runs over fresh fixtures.
const fillers = (
  j: Journal,
  b: { tools?: Behaviour; watch?: Behaviour; assemble?: Behaviour } = {},
) => [
  component(ASSEMBLE, j, b.assemble),
  component(OUTPUT, j),
  component(TOOL_PROVIDER, j, b.tools),
  component(ARGS, j),
  component(WATCH, j, b.watch),
];
const created = (j: Journal) => j.filter((e) => e.startsWith("create ")).map((e) => e.slice(7));
const disposed = (j: Journal) => j.filter((e) => e.startsWith("dispose ")).map((e) => e.slice(8));
const resolvedOf = (p: CodePlan) => ((r) => (r.ok ? r.value : (undefined as never)))(toPlan(p));

/** The assembly, binding, event, envelope and census cases (REQ-KRN-207, -218, -219, -224, -232, REQ-POS-219, REQ-DX-140, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301, REQ-SEC-335). */
export const ASSEMBLY_CASES: readonly Scenario[] = [
  {
    id: "assembles-all-or-nothing",
    run: async () => {
      const j: Journal = [];
      const { bound } = await bindFor(SMALL);
      const r = await assemble(bound, {
        components: fillers(j, { tools: { onCreate: "throw" } }),
        seams: {},
        sinks: runLog().sinks,
      });
      return [
        {
          name: "a create that throws refuses the assembly",
          holds: !r.ok && r.error.code === "create_failed",
        },
        {
          name: "every component created before it is disposed, newest first",
          holds: disposed(j).join() === created(j).slice(0, -1).reverse().join(),
        },
      ];
    },
  },
  {
    id: "tears-down-in-reverse",
    run: async () => {
      const j: Journal = [];
      const log = runLog();
      const r = await assemble((await bindFor(SMALL)).bound, {
        components: fillers(j, { tools: { onDispose: "throw" } }),
        seams: {},
        sinks: log.sinks,
      });
      if (r.ok) {
        await r.value.stop();
      }
      return [
        {
          name: "teardown disposes every component once, in reverse creation order",
          holds: r.ok && disposed(j).join() === [...created(j)].reverse().join(),
        },
        {
          name: "a disposer that throws is recorded and the rest still run",
          holds:
            r.ok &&
            r.value.failures.length === 1 &&
            r.value.failures[0]?.phase === "stop" &&
            disposed(j).length === 5,
        },
      ];
    },
  },
  {
    id: "types-call-failures",
    run: async () => {
      const build = async (b: Parameters<typeof fillers>[1]) =>
        ((r) => (r.ok ? r.value : (undefined as never)))(
          await assemble((await bindFor(SMALL)).bound, {
            components: fillers([], b),
            seams: {},
            sinks: runLog().sinks,
          }),
        );
      const removable = await build({ tools: { onCall: "throw" } });
      await (
        removable.slot<() => unknown>(SLOT_KEYS.toolsProvider) as readonly (() => unknown)[]
      )[0]?.();
      const required = await build({ assemble: { onCall: "throw" } });
      const ended = await Promise.resolve()
        .then(() => (required.slot<() => unknown>(SLOT_KEYS.contextAssemble) as () => unknown)())
        .then(
          () => false,
          () => true,
        );
      const observer = await build({ watch: { onCall: "hang" } });
      return [
        {
          name: "a removable slot degrades and the run continues",
          holds: removable.state === "active" && removable.failures[0]?.consequence === "degraded",
        },
        {
          name: "a non-removable slot ends the run with failed/seam_fault",
          holds:
            ended &&
            required.outcome?.kind === "failed" &&
            required.outcome.reason === "seam_fault",
        },
        {
          name: "an observer never blocks the run",
          holds:
            (
              observer.slot<() => unknown>(SLOT_KEYS.observeOutcome) as readonly (() => unknown)[]
            )[0]?.() === undefined,
        },
      ];
    },
  },
  {
    id: "binds-and-resumes-by-digest",
    run: async () => {
      const store = planStore();
      const binder = createPlanBinder({}, { plans: store });
      const bound = await binder.bind(RUN, resolvedOf(SMALL));
      const newer = resolvedOf(plan([...SMALL.components, use(COMPACT)]));
      const again = await binder.bind(RUN, newer);
      const back = bound.ok
        ? await createPlanBinder({}, { plans: store }).resume(RUN, bound.value.binding)
        : bound;
      return [
        {
          name: "the plan artifact is retrievable by its digest",
          holds: bound.ok && (await store.get(bound.value.planDigest)) !== undefined,
        },
        {
          name: "another plan for a running run is refused",
          holds: !again.ok && again.error.code === "plan_already_bound",
        },
        {
          name: "a resume rebuilds from the recorded digest, not the newer plan",
          holds:
            back.ok &&
            bound.ok &&
            back.value.planDigest === bound.value.planDigest &&
            back.value.planDigest !== newer.planDigest,
        },
      ];
    },
  },
  {
    id: "names-each-producer-instance",
    run: async () => {
      const bound = (await bindFor(SMALL)).bound;
      const stamped = await runCensus(censusSubject(bound));
      const unstamped = await runCensus(censusSubject(bound, "unstamped"));
      return [
        {
          name: "every event a component appends names its instance id as producer",
          holds: stamped.report.rows.every(
            (r) => r.silent !== undefined || r.firstEvent !== undefined,
          ),
        },
        {
          name: "an event appended without its instance id fails the case",
          holds:
            !unstamped.report.passed && unstamped.report.rows.some((r) => r.verdict === "no-event"),
        },
        {
          name: "compose's own C0 kinds are durable audit kinds",
          holds: Object.keys(COMPOSE_EVENT_SCHEMAS).every((k) =>
            kindTable.some(
              (s) => s.kind === k && s.durability === "durable" && s.retention === "audit",
            ),
          ),
        },
      ];
    },
  },
  {
    id: "binds-the-envelope",
    run: async () => {
      const resolve = () => ENVELOPE;
      const r = toPlan(
        plan(FIVE_KINDS, { bindings: { ...BINDINGS, envelope: { profile: "default@1" } } }),
        { resolveEnvelope: resolve },
      );
      return [
        {
          name: "the envelope resolves through the injected resolver into the plan",
          holds: r.ok && r.value.plan.bindings.envelope.profile === "default@1",
        },
        {
          name: "a different recorded effective envelope is refused definition_invalid",
          holds: ((c) =>
            !c.ok && c.error.kind === "refused" && c.error.reason === "definition_invalid")(
            checkEffectiveExecutionEnvelope(ENVELOPE, {
              ...ENVELOPE,
              onExhausted: "yield_to_principal",
            }),
          ),
        },
        {
          name: "a child's envelope is the per-dimension minimum with its carve",
          holds:
            childExecutionEnvelope(ENVELOPE, { steps: 5, spawns: 9 }).budget.steps === 5 &&
            childExecutionEnvelope(ENVELOPE, { steps: 5, spawns: 9 }).budget.spawns === 0,
        },
      ];
    },
  },
  {
    id: "runs-the-census",
    run: async () => {
      const bound = (await bindFor(SMALL)).bound;
      const ok = await runCensus(censusSubject(bound));
      const gaps = await Promise.all(
        (["seam-unexercised", "not-producing", "no-call-site"] as const).map(
          async (g) => (await runCensus(censusSubject(bound, g))).passed,
        ),
      );
      return [
        {
          name: "a composition with every seam and component exercised passes",
          holds: ok.report.passed && ok.passed,
        },
        {
          name: "every missing-binder mutant fails",
          holds: ok.mutants.length > 0 && ok.mutants.every((m) => m.failed),
        },
        { name: "each injected gap fails", holds: gaps.every((p) => !p) },
        {
          name: "the budget, decision and checkpoint invariants hold on the same run",
          holds: ok.report.invariants.length === 3 && ok.report.invariants.every((i) => i.holds),
        },
      ];
    },
  },
];
