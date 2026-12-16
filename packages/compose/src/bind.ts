/**
 * Binding a run's plan (SD-052; ADR-120; REQ-KRN-207, REQ-KRN-218, REQ-SEC-335; K7 §3.5, §3.8 and F6).
 * Before a run's first model call its plan is stored as a structural artifact, by its canonical text,
 * through the host's injected plan store, and the binding the run header records as
 * `compose.plan.bound` names the plan's digest and that artifact's structural ref (ADR-402). A
 * resumed run reads its plan back by the digest its header recorded, checked against that digest,
 * never from a newer plan. A run keeps its plan for its whole lifetime: at C0 there is no swap, so a
 * binder refuses a second plan for a run it has bound, and a new plan applies only to a new run.
 * Nothing here imports or loads code.
 */
import {
  type CallOptions,
  type Digest,
  type Refusal,
  type Result,
  type RunRef,
  canonicalize,
  err,
  ok,
  refusal,
  requireSeams,
  validateConfig,
} from "@heniochos/contracts";
import type { PlanBound, PlanResolved, ResolvedPlan } from "@heniochos/contracts/compose";
import type { EventDraft, PlanBinding, StructuralRef } from "@heniochos/contracts/run";
import { planDigest } from "./identity.js";
import type { PlanResolution } from "./source.js";

/** One plan artifact: the plan's digest and its canonical text. */
export interface StoredPlan {
  readonly planDigest: Digest;
  readonly canonical: string;
}
/** The host's plan artifact store (the content store of the composed run): it keeps a plan and reads it back by its digest. */
export interface PlanStore {
  /** Keeps `plan` and returns its structural ref: plain `sha256:` over the canonical text's UTF-8 bytes (REQ-RUN-224). */
  put(plan: StoredPlan, options?: CallOptions): Promise<StructuralRef>;
  /** The canonical text stored for `planDigest`, if any. */
  get(planDigest: Digest, options?: CallOptions): Promise<string | undefined>;
}

/** A run's bound plan: the frozen plan, its digest, and the binding its header records. */
export interface BoundPlan {
  readonly run: RunRef;
  readonly plan: ResolvedPlan;
  readonly planDigest: Digest;
  readonly binding: PlanBinding;
}

/** Binds plans to runs in one host process; the run header is the binding of record. */
export interface PlanBinder {
  /** Stores `resolution`'s plan and returns `run`'s binding; a run already bound keeps its plan, and another plan is refused `plan_already_bound`. */
  bind(
    run: RunRef,
    resolution: PlanResolution,
    options?: CallOptions,
  ): Promise<Result<BoundPlan, Refusal>>;
  /** The plan of a resumed `run`, read by the digest `recorded` names: refused when absent or when the artifact's digest differs. */
  resume(
    run: RunRef,
    recorded: PlanBinding,
    options?: CallOptions,
  ): Promise<Result<BoundPlan, Refusal>>;
}
export interface PlanBinderDeps {
  readonly plans: PlanStore;
}

const PART = "compose";
const ALREADY_BOUND = refusal(
  "plan_already_bound",
  "a run keeps its resolved plan for its whole lifetime; a new plan applies only to a new run",
  ["run"],
);
const key = (run: RunRef): string =>
  JSON.stringify([
    run.scope.deployment,
    run.scope.tenant,
    run.scope.store,
    run.scope.storeEpoch,
    run.run,
  ]);
/** A frozen copy of JSON data, so a bound plan never shares or freezes its caller's objects. */
const frozenCopy = <T>(v: T): T => freeze(JSON.parse(JSON.stringify(v)) as T);
const freeze = <T>(v: T): T => {
  if (v !== null && typeof v === "object" && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v)) {
      freeze(x);
    }
  }
  return v;
};

/** A binder over the host's plan store; it takes no configuration. */
export function createPlanBinder(config: Record<string, never>, deps: PlanBinderDeps): PlanBinder {
  validateConfig(PART, { type: "object", additionalProperties: false }, config);
  requireSeams(PART, deps, ["plans"]);
  const bound = new Map<string, BoundPlan>();
  /** Records `b` for its run unless the run is bound to another plan: the same plan again is the binding already made. */
  const remember = (b: BoundPlan): Result<BoundPlan, Refusal> => {
    const was = bound.get(key(b.run));
    if (was !== undefined && was.planDigest !== b.planDigest) {
      return err(ALREADY_BOUND);
    }
    if (was === undefined) {
      bound.set(key(b.run), b);
    }
    return ok(was ?? b);
  };
  return {
    async bind(run, resolution, options) {
      const was = bound.get(key(run));
      if (was !== undefined) {
        return was.planDigest === resolution.planDigest ? ok(was) : err(ALREADY_BOUND);
      }
      const text = canonicalize(resolution.plan);
      const d = planDigest(resolution.plan);
      if (!text.ok || !d.ok || d.value !== resolution.planDigest) {
        return err(
          refusal(
            "plan_artifact_mismatch",
            "the artifact stored under a plan digest is the plan with that digest",
            ["planDigest"],
          ),
        );
      }
      const plan = await deps.plans.put({ planDigest: d.value, canonical: text.value }, options);
      // Checked again after the store: a concurrent bind of another plan for the run is refused.
      return remember(
        Object.freeze({
          run: frozenCopy(run),
          plan: frozenCopy(resolution.plan),
          planDigest: d.value,
          binding: frozenCopy({ ...resolution.binding, plan }),
        }),
      );
    },
    async resume(run, recorded, options) {
      const text = await deps.plans.get(recorded.planDigest, options);
      if (text === undefined) {
        return err(
          refusal("plan_artifact_missing", "the plan the run recorded is not in the plan store", [
            "planDigest",
          ]),
        );
      }
      let plan: ResolvedPlan;
      try {
        plan = JSON.parse(text) as ResolvedPlan;
      } catch {
        return err(
          refusal("plan_artifact_mismatch", "the stored plan is not the plan the run recorded", [
            "planDigest",
          ]),
        );
      }
      const d = planDigest(plan);
      if (!d.ok || d.value !== recorded.planDigest) {
        return err(
          refusal("plan_artifact_mismatch", "the stored plan is not the plan the run recorded", [
            "planDigest",
          ]),
        );
      }
      return remember(
        Object.freeze({
          run: frozenCopy(run),
          plan: freeze(plan),
          planDigest: d.value,
          binding: frozenCopy(recorded),
        }),
      );
    },
  };
}

/**
 * The committed body schemas of compose's C0 events, each by its id and the digest of its committed
 * schema file as canonical JSON; a test holds each equal to `packages/contracts/schemas/compose/`.
 */
export const COMPOSE_EVENT_SCHEMAS = Object.freeze({
  "compose.plan.bound": {
    id: "heniochos/compose/plan-bound@1",
    digest: "sha256:0aa71b9d7d592f6acc5f4b6cd9517fbdfd33c86a77723eae904993090da73c26",
  },
  "compose.plan.resolved": {
    id: "heniochos/compose/plan-resolved@1",
    digest: "sha256:86cc29dd5d479d0fa2a16dff419a646b80f52345bfc2621124df935c88c052b3",
  },
  "compose.component.placed": {
    id: "heniochos/compose/component-placed@1",
    digest: "sha256:c02085797e57e400646b1b4f3e610484fdb7941056d376498cdb442e6a822772",
  },
  "compose.component.failed": {
    id: "heniochos/compose/component-failed@1",
    digest: "sha256:62e080a8d5de52174c0dbfc8eb63d32e44f27c63b39705b6b52d151ac3e42258",
  },
} as const);
export type ComposeEventKind = keyof typeof COMPOSE_EVENT_SCHEMAS;

/** A draft of one of compose's own kinds. */
export const composeDraft = (kind: ComposeEventKind, payload: unknown): EventDraft =>
  ({ kind, schema: COMPOSE_EVENT_SCHEMAS[kind], payload }) as EventDraft;

/**
 * `compose.plan.bound`'s draft, for a hand-rolled loop writing its own header group after
 * `ledger.run.created` (the ledger's header group builds the same draft from `RunHeader.plan`).
 */
export const planBoundDraft = (b: BoundPlan): EventDraft =>
  composeDraft("compose.plan.bound", { run: b.run, binding: b.binding } satisfies PlanBound);

/** `compose.plan.resolved`'s body: the plan by digest and artifact, its instances by id in plan order. */
export const planResolvedBody = (b: BoundPlan): PlanResolved => ({
  run: b.run,
  planDigest: b.planDigest,
  plan: b.binding.plan,
  identified: b.plan.identified,
  researchOnly: b.plan.researchOnly,
  instances: b.plan.instances.map((i) => i.id),
});
