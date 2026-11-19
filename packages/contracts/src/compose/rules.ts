/**
 * The plan's behaviour projection (SD-040; ADR-065; X1 ruling XR-14, I3 §3.2, K7 §4.3 rule 1, U1
 * §5.2): the schema-owned part of `heniochos/plan@1` that identifies behaviour. A plan identifies
 * every value that selects behaviour, and a reported value never changes it. `compose` digests the
 * projection (T22); price tables and capability snapshots are recorded beside it in the binding.
 */
import type { ResolvedPlan } from "../generated/types.js";

/** The members of `heniochos/plan@1` that record a reported fact rather than select behaviour. */
export const PLAN_REPORTED_MEMBERS = ["hosted.participantVersion"] as const;

type Hosted = NonNullable<ResolvedPlan["hosted"]>;
/** A plan without its reported members: what the plan digest covers. */
export type PlanBehavior = Omit<ResolvedPlan, "hosted"> & {
  readonly hosted?: Omit<Hosted, "participantVersion">;
};

/** Pure and total: the plan with each reported member removed, and every behaviour value kept exactly. */
export function behaviorProjection(plan: ResolvedPlan): PlanBehavior {
  if (plan.hosted === undefined) {
    return plan;
  }
  const { participantVersion: _reported, ...hosted } = plan.hosted;
  return { ...plan, hosted };
}
