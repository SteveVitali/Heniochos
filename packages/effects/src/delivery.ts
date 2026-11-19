/**
 * The delivery terms one intent records (REQ-RUN-310, REQ-RUN-311, REQ-RUN-304, REQ-RUN-320; SD-067;
 * ADR-127): `heniochos/effect-delivery@1`, which `effects.effect.intended`'s body (T37) carries. It is
 * built only from a spec the registry rule admits, so no intent records `idempotent` with `none`.
 */
import { type ContentDigest, type Refusal, type Result, ok } from "@heniochos/contracts";
import type { EffectDelivery, EffectSpec } from "@heniochos/contracts/run";
import { EFFECT_CLASS_VOCABULARY, checkEffectSpec } from "./classes.js";
import { type KeyInput, bindKey } from "./keys.js";
import { DEFAULT_PLAN_POLICY, type PlanPolicy, derivePlan } from "./plan.js";

export interface DeliveryInput extends KeyInput {
  readonly argsDigest: ContentDigest;
  readonly spec: EffectSpec;
}

/** One intent's delivery record: its class under `heniochos/effect-class@1`, its mode and boundary, its key bound to the argument digest, and its recovery plan. */
export function effectDelivery(
  input: DeliveryInput,
  policy: PlanPolicy = DEFAULT_PLAN_POLICY,
): Result<EffectDelivery, Refusal> {
  const spec = checkEffectSpec(input.spec);
  if (!spec.ok) {
    return spec;
  }
  const binding = bindKey({ runId: input.runId, effect: input.effect }, input.argsDigest);
  if (!binding.ok) {
    return binding;
  }
  const { class: c, idempotency, boundary } = spec.value;
  return ok(
    Object.freeze({
      classVocabulary: EFFECT_CLASS_VOCABULARY,
      class: c,
      idempotency,
      boundary,
      ...binding.value,
      recovery: derivePlan(spec.value, policy),
    }),
  );
}
