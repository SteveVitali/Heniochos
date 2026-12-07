/**
 * The composed run's decision point (T94c's cut 2, carried by T94d; D-T55-6's three composition
 * bindings; D-T87a-6's real-authority clause; ADR-303). `authority`'s `createDecisionPoint` is built
 * once over the run's `RunAuthority`, when admission has taken it, and serves three places:
 * - the run's `env.decide`; since T94j (ADR-316, amending ADR-303 decision 3) the kernel's decide path
 *   begins a tool call's effect on the gate, which decides it once, so no decision is remembered for a
 *   later recall, and a re-decision (the revalidator's, a stage's) is never recalled as a call's;
 * - the effect gate's `decide` and `decisionDrafts`, for every effect: a tool call's at its decide path,
 *   the validator's test command and the materialisation by the point itself;
 * - the guard behind the sandbox core's `authorizations`, through T94c's deferring guard.
 * Each decision reads the facts the kernel handed `DecisionInputs.facts` for its effect.
 * An ask's requirements are captured as content by the wrapping `decide` (T94j; ADR-316), before the
 * point's drafts read them synchronously, so the ask's approval request commits in its decision's group.
 */
import {
  type ContentRef,
  type JsonValue,
  type RecordRef,
  type Refusal,
  RefusedError,
  canonicalize,
} from "@heniochos/contracts";
import type {
  Authorization,
  AuthorizationGuard,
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
  /** The run's `env.decide`, and every re-decision's point. */
  readonly point: DecisionPoint;
  /** The effect gate's `decide`: the same point, deciding each effect once at its begin (ADR-316). */
  readonly gate: DecisionPoint;
  readonly drafts: DecisionDrafts;
  /** The guard behind the sandbox core's `authorizations`, once the run's authority is taken. */
  readonly guard: AuthorizationGuard;
  /** `DecisionInputs.facts`: the proposal's facts, read back by the point for that effect. */
  readonly facts: (effect: ProposedEffect, facts: ProposalFacts) => void;
  /** The point's decision for an approved ask (T58), which the run's revalidator re-decides through (T94f). */
  readonly approved: AuthorityDecisions["approved"];
  /** The run's model-request decisions (T94n.4b; ADR-349); nothing verifies or is consumed before the point is built. */
  readonly requests: AuthorityDecisions["requests"];
}
/** What a re-decision reads (T94f; ADR-307): the context current at the call, and a repeat's recorded stop evidence. */
export interface RunDecisionsCurrent {
  readonly current?: (effect: ProposedEffect) => DecisionContext;
  readonly repeatFence?: (effect: ProposedEffect) => RecordRef | undefined;
  /**
   * Stores an asked effect's requirements as content in the run's erasure scope (T94j; ADR-316): the
   * point's `requirements`, so an ask's approval request commits in its decision's group. Without it an
   * ask records no request, and the gate refuses its group.
   */
  readonly capture?: (value: JsonValue) => Promise<ContentRef>;
}
/**
 * An authorization as the point last minted it for the same effect, arguments and requirements (worker
 * ruling 3 for T94j; ADR-316): the point mints at each re-decision of an effect (the dispatch re-check,
 * stages B and C), superseding the one the kernel's permit holds. Any other is returned unchanged, so
 * the gate's re-check and the sandbox guard judge it as presented.
 */
export function latestAuthorization(
  latest: ReadonlyMap<number, Authorization>,
  a: Authorization | undefined,
): Authorization | undefined {
  const now = a ? latest.get(a.effect.ordinal) : undefined;
  const same = (x: unknown, y: unknown) => {
    const [cx, cy] = [canonicalize(x), canonicalize(y)];
    return cx.ok && cy.ok && cx.value === cy.value;
  };
  return now &&
    a &&
    same(now.effect, a.effect) &&
    now.args === a.args &&
    now.requirements === a.requirements
    ? now
    : a;
}
/** One effect's identity and arguments, which its captured requirements are kept under. */
const keyOf = (effect: ProposedEffect): string => {
  const c = canonicalize({ effect: effect.effect, args: effect.argsDigest });
  return c.ok ? c.value : effect.argsDigest;
};

/** The decision point of one run over `authority()`, which admission takes before any decision. */
export function runDecisions(
  authority: () => RunAuthority | undefined,
  config: DecisionPointConfig,
  now: RunDecisionsCurrent = {},
): RunDecisions {
  const facts = new Map<string, DecideFacts>();
  const asked = new Map<string, ContentRef>();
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
      requirements: (effect) => asked.get(keyOf(effect)),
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
  /** The point's decision, wrapped: an ask's requirements are captured before its drafts are built. */
  const decide: DecisionPoint["decide"] = async (effect, context, options) => {
    const d = await decisions().point.decide(effect, context, options);
    if (d.verdict === "ask" && now.capture) {
      asked.set(keyOf(effect), await now.capture(effect.requirements as unknown as JsonValue));
    }
    return d;
  };
  const point = delegate(decide);
  return {
    point,
    gate: point,
    drafts: (decision, effect, context) => decisions().drafts(decision, effect, context),
    guard: { use: (ref, call) => decisions().guard.use(ref, call) },
    facts: (effect, f) => void facts.set(effect.argsDigest, f as DecideFacts),
    approved: (...a) => decisions().approved(...a),
    requests: {
      decide: (subject, context) => decisions().requests.decide(subject, context),
      verify: (a, exact) => made?.requests.verify(a, exact) ?? false,
      consume: (a) => made?.requests.consume(a) ?? false,
      drafts: (d, subject, context) => decisions().requests.drafts(d, subject, context),
    },
  };
}
