/**
 * The recovery plan (REQ-RUN-304; SD-067; ADR-127; R3 §4.2). `derivePlan` computes one plan per
 * intent, purely and deterministically, from the five inputs REQ-RUN-304 names (class, idempotency
 * mode, probe, compensation, boundary) under the run's plan policy; the intent records it, and resume
 * acts on the recorded plan through `resumePlan`, never on one recomputed from today's definition.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import {
  DELIVERY_MODES,
  DOUBT_ACTIONS,
  EFFECT_BOUNDARIES,
  type EffectClass,
  type EffectSpec,
  type RecoveryPlan,
  UNKNOWN_POLICIES,
} from "@heniochos/contracts/run";
import { DELIVERY, classRank, effectiveClass } from "./classes.js";

type Boundary = (typeof EFFECT_BOUNDARIES)[number];
type UnknownPolicy = RecoveryPlan["onUnknown"];
/** The run's policy a plan reads: the `unknown` policy for each boundary, and the attempt cap (R3 §3.4 `EffectPolicy`). */
export interface PlanPolicy {
  readonly onUnknown: { readonly [B in Boundary]: UnknownPolicy };
  readonly maxAttempts: number;
}
/** R3's defaults: `surface` at every boundary (C0) and a cap of 3 attempts (§6.3 B7). */
export const DEFAULT_PLAN_POLICY: PlanPolicy = Object.freeze({
  onUnknown: Object.freeze({
    none: "surface",
    workspace: "surface",
    host: "surface",
    external: "surface",
  }),
  maxAttempts: 3,
});

/** The run's plan policy: R3's defaults with `overrides`, each value checked; a refusal names the bad field. */
export function planPolicy(
  overrides: {
    readonly onUnknown?: Partial<PlanPolicy["onUnknown"]>;
    readonly maxAttempts?: number;
  } = {},
): Result<PlanPolicy, Refusal> {
  const onUnknown = { ...DEFAULT_PLAN_POLICY.onUnknown, ...overrides.onUnknown };
  for (const [b, p] of Object.entries(onUnknown)) {
    if (!(EFFECT_BOUNDARIES as readonly string[]).includes(b)) {
      return err(
        refusal("effect_boundary_unknown", "a boundary is none, workspace, host or external", [
          "onUnknown",
          b,
        ]),
      );
    }
    if (!(UNKNOWN_POLICIES as readonly string[]).includes(p as string)) {
      return err(
        refusal("unknown_policy_invalid", "an unknown policy is surface, ask or fail", [
          "onUnknown",
          b,
        ]),
      );
    }
  }
  const maxAttempts = overrides.maxAttempts ?? DEFAULT_PLAN_POLICY.maxAttempts;
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) {
    return err(
      refusal("max_attempts_invalid", "the attempt cap is a safe integer from 1", ["maxAttempts"]),
    );
  }
  return ok(Object.freeze({ onUnknown: Object.freeze(onUnknown), maxAttempts }));
}

type Doubt = Pick<RecoveryPlan, "onDoubt" | "fallback">;
/** R3 §4.2 steps 4–6 for an at-most-once class: probe first if one is declared, then an absence-safe compensation drawn from anything but the result, else surface. */
function atMostOnce(c: EffectClass, spec: EffectSpec): Doubt {
  const after =
    c === "compensable" &&
    spec.compensation?.absenceSafe === true &&
    spec.compensation.from !== "result"
      ? "compensate"
      : "surface";
  return spec.probe === undefined ? { onDoubt: after } : { onDoubt: "probe", fallback: after };
}
/** The first applicable doubt action of R3 §4.2. A recorded durable handle (step 1, C1) is polled at recovery whatever the plan says. */
function doubt(c: EffectClass, spec: EffectSpec): Doubt {
  if (c === "pure") {
    return { onDoubt: "recompute" };
  }
  if (c === "observe") {
    return { onDoubt: "reexecute" };
  }
  if (c === "idempotent") {
    return {
      onDoubt:
        spec.idempotency === "key"
          ? "reexecute_keyed"
          : spec.idempotency === "precondition"
            ? "reexecute_precondition"
            : "reexecute",
    };
  }
  return atMostOnce(c, spec);
}
const freeze = (p: RecoveryPlan): RecoveryPlan =>
  Object.freeze(
    p.fallback === undefined
      ? {
          delivery: p.delivery,
          onDoubt: p.onDoubt,
          onUnknown: p.onUnknown,
          maxAttempts: p.maxAttempts,
        }
      : { ...p },
  );
/** The most cautious `onUnknown` among the policy's values: the reading for a boundary the vocabulary lacks. */
const strictest = (policy: PlanPolicy): UnknownPolicy =>
  Object.values(policy.onUnknown).reduce(
    (a, b) => max(UNKNOWN_POLICIES, a, b),
    "surface" as UnknownPolicy,
  );

/**
 * One intent's recovery plan: total, pure and deterministic over the spec and the policy. The
 * idempotency mode enters only through an `idempotent` class, so a `compensable` or `irreversible`
 * tool that forwards the key gets the plan it would get without it (REQ-RUN-311).
 */
export function derivePlan(
  spec: EffectSpec,
  policy: PlanPolicy = DEFAULT_PLAN_POLICY,
): RecoveryPlan {
  const c = effectiveClass(spec);
  const onUnknown =
    (policy.onUnknown as Record<string, UnknownPolicy | undefined>)[spec.boundary] ??
    strictest(policy);
  return freeze({
    delivery: DELIVERY[c].dispatch,
    ...doubt(c, spec),
    onUnknown,
    maxAttempts: policy.maxAttempts,
  });
}

/** The later of `x` and `y` in a caution order (an unlisted value ranks above every listed one). */
function max<T extends string>(order: readonly T[], x: T, y: T): T {
  const rank = (v: T) => (order.includes(v) ? order.indexOf(v) : order.length);
  return rank(y) > rank(x) ? y : x;
}

/**
 * The field-by-field more cautious of two plans: the later delivery, doubt action, fallback and
 * `unknown` policy in their caution orders, and the smaller attempt cap. Pure, commutative and never
 * less cautious than either input.
 */
export function mergePlans(a: RecoveryPlan, b: RecoveryPlan): RecoveryPlan {
  const onDoubt = max(DOUBT_ACTIONS, a.onDoubt, b.onDoubt);
  const fallbacks = [a, b].filter((p) => p.onDoubt === "probe").map((p) => p.fallback ?? "surface");
  const fallback =
    onDoubt !== "probe"
      ? undefined
      : fallbacks.length === 0
        ? "surface"
        : fallbacks.reduce((x, y) => max(["compensate", "surface"] as const, x, y));
  return freeze({
    delivery: max(DELIVERY_MODES, a.delivery, b.delivery),
    onDoubt,
    ...(fallback ? { fallback } : {}),
    onUnknown: max(UNKNOWN_POLICIES, a.onUnknown, b.onUnknown),
    maxAttempts: Math.min(a.maxAttempts, b.maxAttempts),
  });
}

/**
 * The plan resume acts on (REQ-RUN-304): the recorded one, made more cautious by the current
 * definition only when its class rose, and one that re-executes nothing when the registry no longer
 * has the tool: nothing is recomputed, re-executed, probed or compensated, so the effect surfaces.
 */
export function resumePlan(
  recorded: { readonly class: EffectClass; readonly plan: RecoveryPlan },
  current: EffectSpec | undefined,
  policy: PlanPolicy = DEFAULT_PLAN_POLICY,
): RecoveryPlan {
  if (current === undefined) {
    return freeze({
      delivery: "at-most-once",
      onDoubt: "surface",
      onUnknown: recorded.plan.onUnknown,
      maxAttempts: recorded.plan.maxAttempts,
    });
  }
  if (classRank(effectiveClass(current)) <= classRank(recorded.class)) {
    return recorded.plan;
  }
  return mergePlans(recorded.plan, derivePlan(current, policy));
}
