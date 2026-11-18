// compose's kit cases, T22 slice (deliverable 5; SD-050, SD-051): resolving a code-built plan, for
// T27's compose kit to run. They import only public entry points (S1), so a kit can take them over
// as they are; each case returns named assertions over a fresh resolution.
import { SLOT_CATALOGUE, SLOT_KEYS, SLOT_KINDS } from "@heniochos/contracts/compose";
import { TRUST_REFUSAL_CODES } from "@heniochos/contracts/authority";
import { type CodePlan, type PlanComponent, type ResolveContext, resolvePlan, toPlan } from "@heniochos/compose";
import type { Scenario } from "@heniochos/testkit";
import { BINDINGS, COMPACT, FIVE_KINDS, H, OTHER_RUN, REPAIR, REQUIRED, RUN, SCOPE, STRICT, TCB, TOOLS, VALIDATE, admission, codeOf, declare, firstPartyOf, plan, use } from "./fixtures/plans.fixture.js";

const codes = (p: CodePlan, c?: ResolveContext): string[] => ((r) => (r.ok ? [] : r.error.map((i) => i.code)))(c === undefined ? toPlan(p) : resolvePlan(p, c));
const digestOf = (p: CodePlan): string => ((r) => (r.ok ? r.value.planDigest : "refused"))(toPlan(p));
const REMOTE = declare("@acme/tools#remoteTools", SLOT_KEYS.toolsProvider);
const ctx = (extra: Partial<ResolveContext> = {}): ResolveContext => ({ run: RUN, firstParty: firstPartyOf(plan(REQUIRED)), ...extra });
const third = (extra: Partial<PlanComponent> = {}): CodePlan => plan([...REQUIRED, use(REMOTE, extra)]);
const admitted = (extra: Parameters<typeof admission>[1] = {}) => ({ admissions: { [REMOTE.kind]: admission(REMOTE.kind, extra) } });

/** The resolution cases (REQ-KRN-202, -203, -205, -206, -216, -217, -220, -228, REQ-DX-141, REQ-POS-500, -512, REQ-SEC-301, -329). */
export const COMPOSE_CASES: readonly Scenario[] = [
  {
    id: "fills-the-five-slot-kinds",
    run: async () => {
      const r = toPlan(plan(FIVE_KINDS));
      const kinds = new Set(r.ok ? r.value.plan.instances.map((i) => SLOT_CATALOGUE.find((s) => s.key === i.slot)?.kind) : []);
      return [
        { name: "a plan with a component of each slot kind resolves", holds: r.ok && SLOT_KINDS.every((k) => kinds.has(k)) },
        { name: "a bare-string slot key is refused", holds: codes(plan([...REQUIRED, use(declare("@acme/x#y", "compact"))])).includes("slot_key_bare") },
        { name: "an observer taking a run seam or sitting on a call path is rejected", holds: codes(plan([...REQUIRED, use(declare("@acme/x#watch", SLOT_KEYS.observeOutcome, { needs: ["decide"], ordering: { position: "outermost" } }))])).join() === "observer_alters_control_flow,observer_blocks" },
      ];
    },
  },
  {
    id: "keeps-run-seams-bound",
    run: async () => [
      { name: "a run seam named as a slot filler is rejected", holds: codes(plan([...REQUIRED, use(declare("@acme/x#y", "kernel/event-sink@1"))])).includes("run_seam_slotted") },
      { name: "an overlay removing a run seam is rejected", holds: codes(plan(FIVE_KINDS, { overlays: [{ exclude: ["decision-point"] }] })).includes("run_seam_removed") },
      { name: "a component wrapping or reordering a run seam is rejected", holds: codes(plan([...REQUIRED, use(declare("@acme/x#w", SLOT_KEYS.modelRequest, { ordering: { wraps: ["@acme/m#ModelClient"], wrappedBy: ["@acme/b#BudgetMeter"] } }))])).join() === "run_seam_wrapped,run_seam_reordered" },
    ],
  },
  {
    id: "sorts-declared-ordering",
    run: async () => {
      const r = toPlan(plan([...REQUIRED, use(TOOLS), use(STRICT), use(VALIDATE), use(REPAIR)]));
      const args = r.ok ? r.value.plan.instances.filter((i) => i.slot === SLOT_KEYS.toolsArgs).map((i) => i.identity.kind) : [];
      const a = declare("@acme/r#a", SLOT_KEYS.modelRequest, { ordering: { wraps: ["@acme/r#b"] } });
      const b = declare("@acme/r#b", SLOT_KEYS.modelRequest, { ordering: { wraps: ["@acme/r#a"] } });
      return [
        { name: "a chain sorts by its declared constraints, document order only breaking ties", holds: args.join() === [REPAIR.kind, VALIDATE.kind, STRICT.kind].join() },
        { name: "a cycle is refused at each member's path", holds: codes(plan([...REQUIRED, use(a), use(b)])).join() === "ordering_cycle,ordering_cycle" },
        { name: "a missing requires target is refused", holds: codes(plan([...REQUIRED, use(VALIDATE)])).join() === "requires_missing" },
        { name: "a duplicate instance name is refused", holds: codes(plan([...REQUIRED, use(TOOLS), use(TOOLS)])).join() === "duplicate_instance" },
      ];
    },
  },
  {
    id: "replaces-by-name-before-exclusions",
    run: async () => {
      const extra = declare("@acme/r#extra", SLOT_KEYS.modelRequest);
      const r = toPlan(plan([...FIVE_KINDS, use(COMPACT)], { overlays: [{ components: [use(extra)], exclude: [extra.kind] }, { components: [use(COMPACT, { config: { keepLast: 2 } })] }] }));
      const compact = r.ok ? r.value.plan.instances.filter((i) => i.identity.kind === COMPACT.kind) : [];
      return [
        { name: "an overlay's exclusions apply after its components", holds: r.ok && r.value.plan.instances.every((i) => i.identity.kind !== extra.kind) },
        { name: "a same-named component replaces the built-in in place", holds: compact.length === 1 && compact[0]?.knobs["keepLast"] === 2 },
      ];
    },
  },
  {
    id: "identifies-instances-and-plans",
    run: async () => {
      const reference = digestOf(plan(FIVE_KINDS));
      return [
        { name: "the plan digest is stable", holds: reference !== "refused" && digestOf(plan(FIVE_KINDS)) === reference },
        { name: "a covered input moves it", holds: digestOf(plan(FIVE_KINDS, { bindings: { ...BINDINGS, effects: { policyDigest: H("e") } } })) !== reference },
        { name: "annotations, descriptions and what is recorded beside it do not", holds: digestOf(plan(FIVE_KINDS, { description: "d", annotations: { a: 1 }, beside: { priceTable: H("a"), capabilities: H("b") } })) === reference },
      ];
    },
  },
  {
    id: "marks-unidentified-plans",
    run: async () => {
      const inline = toPlan(plan([...FIVE_KINDS, { declaration: declare("@acme/app#inline", SLOT_KEYS.modelRequest), origin: { kind: "application" } }]));
      return [{ name: "an undigested component compiles, marked identified: false", holds: inline.ok && !inline.value.plan.identified && !inline.value.binding.identified }];
    },
  },
  {
    id: "places-by-trust",
    run: async () => [
      { name: "an unadmitted in-process third-party package is refused trust/not_admitted", holds: codes(third(), ctx()).join() === "trust/not_admitted" },
      { name: "a digest mismatch is refused trust/digest_mismatch", holds: codes(third({ implDigest: H("9") }), ctx(admitted({ tcb: TCB }))).join() === "trust/digest_mismatch" },
      { name: "a revoked admission is refused trust/revoked, on resume too", holds: codes(third(), ctx({ ...admitted({ tcb: TCB, state: "revoked" }), resume: true })).join() === "trust/revoked" },
      { name: "an out-of-scope admission is refused trust/scope", holds: codes(third(), ctx(admitted({ tcb: TCB, scope: { ...SCOPE, tenant: "ten-2" } as typeof SCOPE }))).join() === "trust/scope" },
      { name: "the refusals are the reserved spellings", holds: ["trust/not_admitted", "trust/digest_mismatch", "trust/revoked", "trust/scope"].every((c) => (TRUST_REFUSAL_CODES as readonly string[]).includes(c)) },
      { name: "an admission at the exact digest carrying the tcb statement admits it in process", holds: resolvePlan(third(), ctx(admitted({ tcb: TCB }))).ok && codeOf(REMOTE.kind).startsWith("sha256:") },
    ],
  },
  {
    id: "refuses-model-authored-and-host-placements",
    run: async () => [
      { name: "no compartment or vm placement class exists", holds: codes(third({ placement: "vm" as PlanComponent["placement"] & string })).join() === "placement_unknown" },
      { name: "a model-authored component is never placed in process", holds: codes(third({ origin: { kind: "model-authored", run: OTHER_RUN } }), ctx(admitted({ tcb: TCB }))).join() === "model_authored_in_process" },
      { name: "it never takes effect in the run that authored it", holds: codes(third({ origin: { kind: "model-authored", run: RUN }, placement: "sandboxed-exec" }), ctx(admitted())).join() === "model_authored_same_run" },
      { name: "a placement needing a component host is refused at C0", holds: codes(third({ placement: "component-host" }), ctx(admitted())).join() === "placement_unavailable" },
    ],
  },
];
