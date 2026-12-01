/**
 * The composed run's decision point (T94c's cut 2, carried by T94d; D-T55-6's three composition
 * bindings; D-T87a-6's real-authority clause; ADR-303). `authority`'s `createDecisionPoint` is built
 * once over the run's `RunAuthority`, when admission has taken it, and serves three places:
 * - the run's `env.decide`, which remembers each decision it makes by its effect's argument digest;
 * - the effect gate's `decide` and `decisionDrafts`: a tool call's intent commits with the kernel's
 *   remembered decision, never a second one, and an effect the kernel did not decide (the
 *   validator's test command, the materialisation) is decided by the point itself;
 * - the guard behind the sandbox core's `authorizations`, through T94c's deferring guard.
 * Each decision reads the facts the kernel handed `DecisionInputs.facts` for its effect.
 */
import { type RecordRef, type Refusal, RefusedError } from "@heniochos/contracts";
import type {
  AuthorizationGuard,
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { DecisionDrafts } from "@heniochos/contracts/run";
import {
  type AuthorityDecisions,
  type DecideFacts,
  type DecisionPointConfig,
  type RunAuthority,
  createDecisionPoint,
} from "@heniochos/authority";
import type { ProposalFacts } from "@heniochos/kernel";

const PART = "sdk";

/** The run's decision point in its three uses, and the facts hook the kernel's decision inputs feed. */
export interface RunDecisions {
  /** The run's `env.decide`. */
  readonly point: DecisionPoint;
  /** The effect gate's `decide`: the kernel's decision for its own call, else the point's. */
  readonly gate: DecisionPoint;
  readonly drafts: DecisionDrafts;
  /** The guard behind the sandbox core's `authorizations`, once the run's authority is taken. */
  readonly guard: AuthorizationGuard;
  /** `DecisionInputs.facts`: the proposal's facts, read back by the point for that effect. */
  readonly facts: (effect: ProposedEffect, facts: ProposalFacts) => void;
  /** The point's decision for an approved ask (T58), which the run's revalidator re-decides through (T94f). */
  readonly approved: AuthorityDecisions["approved"];
}
/** What a re-decision reads (T94f; ADR-307): the context current at the call, and a repeat's recorded stop evidence. */
export interface RunDecisionsCurrent {
  readonly current?: (effect: ProposedEffect) => DecisionContext;
  readonly repeatFence?: (effect: ProposedEffect) => RecordRef | undefined;
}

/** The decision point of one run over `authority()`, which admission takes before any decision. */
export function runDecisions(
  authority: () => RunAuthority | undefined,
  config: DecisionPointConfig,
  now: RunDecisionsCurrent = {},
): RunDecisions {
  const facts = new Map<string, DecideFacts>();
  const remembered = new Map<string, Decision>();
  let made: AuthorityDecisions | undefined;
  const decisions = (): AuthorityDecisions => {
    if (made) {
      return made;
    }
    const taken = authority();
    if (!taken) {
      throw new RefusedError(PART, {
        code: "not_admitted",
        reason: "the run's authority is taken at admission, before any decision",
      } as Refusal);
    }
    const r = createDecisionPoint(config, {
      grants: () => taken.view(),
      bound: taken.bound,
      facts: (effect) => {
        const repeatFence = now.repeatFence?.(effect);
        return { ...(repeatFence ? { repeatFence } : {}), ...facts.get(effect.argsDigest) };
      },
      ...(now.current ? { current: now.current } : {}),
    });
    if (!r.ok) {
      throw new RefusedError(PART, r.error);
    }
    made = r.value;
    return made;
  };
  const delegate = (decide: DecisionPoint["decide"]): DecisionPoint => ({
    decide,
    revalidate: (ref, effect, why, options) =>
      decisions().point.revalidate(ref, effect, why, options),
    verify: (...a) => decisions().point.verify(...a),
  });
  const point = delegate(async (effect, context: DecisionContext, options) => {
    const d = await decisions().point.decide(effect, context, options);
    remembered.set(effect.argsDigest, d);
    return d;
  });
  const gate = delegate(async (effect, context, options) => {
    const d = remembered.get(effect.argsDigest);
    remembered.delete(effect.argsDigest);
    return d ?? decisions().point.decide(effect, context, options);
  });
  return {
    point,
    gate,
    drafts: (decision, effect, context) => decisions().drafts(decision, effect, context),
    guard: { use: (ref, call) => decisions().guard.use(ref, call) },
    facts: (effect, f) => void facts.set(effect.argsDigest, f as DecideFacts),
    approved: (...a) => decisions().approved(...a),
  };
}
