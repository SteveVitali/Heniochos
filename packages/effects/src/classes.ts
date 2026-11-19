/**
 * The effect classes, the idempotency-mode rule and the delivery table (REQ-RUN-310, REQ-RUN-311,
 * REQ-RUN-312, REQ-POS-803; SD-067; ADR-127; R3 §4.1–§4.3). `effects` adopts T9's
 * `heniochos/effect-class@1` and idempotency modes unchanged (SD-032) and declares no second type.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import {
  EFFECT_BOUNDARIES,
  EFFECT_CLASSES,
  type EffectClass,
  type EffectSpec,
  IDEMPOTENCY_MODES,
  type RecoveryPlan,
} from "@heniochos/contracts/run";

/** The class vocabulary every intent records its class under, so a run records the class set it ran under. */
export const EFFECT_CLASS_VOCABULARY = "heniochos/effect-class@1";

/** One class's delivery: how its attempts reach the world, how often the world may change, and how often an outcome is seen. */
export interface Delivery {
  readonly dispatch: RecoveryPlan["delivery"];
  readonly worldChange: "none" | "at-most-once";
  /** Every consumer sees one recorded outcome, because the settle is durable before anything sees it (R3 §4.3 rule 1). */
  readonly observation: "once";
}

const delivery = (dispatch: Delivery["dispatch"], worldChange: Delivery["worldChange"]): Delivery =>
  Object.freeze({ dispatch, worldChange, observation: "once" });
/**
 * REQ-RUN-312's table: `pure` is recomputed; `observe` runs at least once and changes nothing;
 * `idempotent` is dispatched at least once with at most one change to the world; `compensable` and
 * `irreversible` are dispatched at most once. No entry promises a single execution of an external
 * action: an attempt may run again across a crash, and only the declared mode bounds its effect.
 */
export const DELIVERY: { readonly [C in EffectClass]: Delivery } = Object.freeze({
  pure: delivery("recompute", "none"),
  observe: delivery("at-least-once", "none"),
  idempotent: delivery("at-least-once", "at-most-once"),
  compensable: delivery("at-most-once", "at-most-once"),
  irreversible: delivery("at-most-once", "at-most-once"),
});

/** Why the registry rule refuses an effect spec. */
export const EFFECT_SPEC_REFUSALS = [
  "effect_spec_invalid",
  "effect_class_unknown",
  "idempotency_mode_unknown",
  "effect_boundary_unknown",
  "idempotency_mode_required",
] as const;

const member = (values: readonly string[], v: unknown): boolean =>
  typeof v === "string" && values.includes(v);

/**
 * The registry rule for one tool's effect spec (REQ-RUN-311): its class, mode and boundary are
 * registered values, and an `idempotent` tool declares `natural`, `precondition` or `key`, never
 * `none`, since a tool whose repeat-safety rests on nothing is `compensable` or `irreversible`. A
 * `compensable` or `irreversible` tool may declare `key` to forward the effect's key; its recovery
 * plan never depends on it (`derivePlan`). The tool registry (T54) applies this rule.
 */
export function checkEffectSpec(spec: EffectSpec): Result<EffectSpec, Refusal> {
  const no = (code: (typeof EFFECT_SPEC_REFUSALS)[number], reason: string, field?: string) =>
    err(refusal(code, reason, field === undefined ? [] : [field]));
  if (spec === null || typeof spec !== "object") {
    return no(
      "effect_spec_invalid",
      "an effect spec is an object with a class, an idempotency mode and a boundary",
    );
  }
  if (!member(EFFECT_CLASSES, spec.class)) {
    return no(
      "effect_class_unknown",
      "an effect class is a value of heniochos/effect-class@1",
      "class",
    );
  }
  if (!member(IDEMPOTENCY_MODES, spec.idempotency)) {
    return no(
      "idempotency_mode_unknown",
      "an idempotency mode is natural, key, precondition or none",
      "idempotency",
    );
  }
  if (!member(EFFECT_BOUNDARIES, spec.boundary)) {
    return no(
      "effect_boundary_unknown",
      "a boundary is none, workspace, host or external",
      "boundary",
    );
  }
  if (spec.class === "idempotent" && spec.idempotency === "none") {
    return no(
      "idempotency_mode_required",
      "an idempotent tool declares natural, precondition or key; one whose repeat-safety rests on nothing is compensable or irreversible",
      "idempotency",
    );
  }
  return ok(spec);
}

/** Whether a tool forwards the effect's key to its target: required in `key` mode (REQ-RUN-320); otherwise optional, and never relied on. */
export function keyForwarding(spec: Pick<EffectSpec, "idempotency">): "required" | "optional" {
  return spec.idempotency === "key" ? "required" : "optional";
}

/**
 * The class a spec's recovery follows (R3 §4.1, K3 §3.4): an unregistered class is `irreversible`,
 * and so is an `idempotent` spec without a mode that makes a repeat safe.
 */
export function effectiveClass(spec: Pick<EffectSpec, "class" | "idempotency">): EffectClass {
  if (!member(EFFECT_CLASSES, spec.class)) {
    return "irreversible";
  }
  if (
    spec.class === "idempotent" &&
    !member(["natural", "key", "precondition"], spec.idempotency)
  ) {
    return "irreversible";
  }
  return spec.class;
}

/** A class's place in caution order (`pure` lowest); an unregistered class ranks as `irreversible`. */
export const classRank = (c: string): number =>
  member(EFFECT_CLASSES, c)
    ? EFFECT_CLASSES.indexOf(c as EffectClass)
    : EFFECT_CLASSES.indexOf("irreversible");
