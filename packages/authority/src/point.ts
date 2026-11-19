/**
 * The decision point and the `Authorization` brand (SD-114; REQ-SEC-202, -203, -620; S3 §4.9; ADR-203).
 * `createDecisionPoint` serves one run: `decide` runs the pure `decideEffect` over the run's current
 * grant-set version and the recorded facts, and mints a permit's `Authorization`; `verify` is pure;
 * `revalidate` re-decides against current grants and the approved digests. The brand is the point's
 * minted record: an authorization it did not mint is forged, one whose facts differ from its minted
 * record is mismatched, and a single-use one is consumed by its first `use`. The drafts builder gives
 * the gate each decision's `authority.decision.recorded` and, for an ask, its approval request.
 *
 * A permit's `Authorization.decision` and a deny's `record` name the run's committed
 * `authority.grants.bound` record, the admission the decision rests on: the decision's own record
 * commits in the intent's group, which no producer can name (ADR-153). The census finds the decision
 * by its effect ordinal in that group.
 */
import {
  type ContentRef,
  type Digest,
  type RecordRef,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Authorization,
  AuthorizationGuard,
  Decision,
  DecisionContext,
  DecisionPoint,
  DecisionRecorded,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { DecisionDrafts, EventDraft } from "@heniochos/contracts/run";
import { approvalBinding, checkPreview } from "./approval.js";
import {
  type DecideFacts,
  type DecideInput,
  type DecisionOutcome,
  type OfferedScope,
  decideEffect,
  monitorFault,
  normalizeRequirements,
} from "./decide.js";
import type { GrantSetView } from "./grants.js";
import type { ApprovalClass } from "./policy.js";
import { AUTHORITY_EVENT_SCHEMAS, approvalRequestedDraft } from "./kinds.js";
import {
  MONITOR_VERSION_PARTS,
  type MonitorVersionParts,
  monitorVersionDigest,
} from "./monitor.js";
import type { WeakeningRefused } from "./presence.js";

/** The decision procedure's own version, recorded beside `MONITOR_VERSION_PARTS` in every decision's `monitorVersion`; @2 adds T63's `repeatOf` rule. */
export const DECIDE_VERSION = "heniochos/authority-decide@2";
export interface DecisionPointConfig {
  /** How long an ask stays answerable, from the decision's recorded instant (the bound envelope's `timeouts.approvalDeadlineMs`, K1 §5.8). */
  readonly approvalDeadlineMs: number;
  /** How long a permit's authorization is valid, from the decision's recorded instant. */
  readonly permitTtlMs: number;
}
export interface DecisionPointDeps {
  /** The run's current grant-set version (`RunAuthority.view`). */
  readonly grants: () => GrantSetView;
  /** The committed `authority.grants.bound` record the run was admitted by (`RunAuthority.bound`). */
  readonly bound: RecordRef;
  /** One decision's recorded context facts (guard, exposure, advisory input, compensation, command); none when absent. */
  readonly facts?: (effect: ProposedEffect, context: DecisionContext) => DecideFacts;
  /** An asked effect's requirements as captured content, which its approval request holds by reference; an ask without it records nothing. */
  readonly requirements?: (effect: ProposedEffect) => ContentRef | undefined;
  /** The current decision context a re-validation decides under (a fresh recorded clock and generations); without it a re-validation fails. */
  readonly current?: (effect: ProposedEffect) => DecisionContext;
}
/**
 * An approved ask as stages B and C re-decide it (SD-118; T58; ADR-209): its approval, class, binding,
 * deadline and offered scopes as the request recorded them, the scope its answer selected, and for a
 * `run` or `standing` answer the minted grants a current permit must rest on.
 */
export interface ApprovedAsk {
  readonly id: string;
  readonly class: ApprovalClass;
  readonly binding: Digest;
  readonly deadline: string;
  readonly offeredScopes: readonly OfferedScope[];
  readonly scopeKind: OfferedScope;
  readonly grants?: readonly string[];
}
/** One run's decision point, the guard its enforcement points check with, and the gate's drafts builder, over one minted record. */
export interface AuthorityDecisions {
  readonly point: DecisionPoint;
  readonly guard: AuthorizationGuard;
  readonly drafts: DecisionDrafts;
  /**
   * The current decision for an approved effect, after approval and at dispatch (REQ-SEC-219, -613;
   * S3 §4.7 rule 3; T58): `decide` re-run against the current grants, floor, forbids, budget and
   * fidelity. A deny wins. A `once` approval covers the same ask (the same approval id, at no higher
   * class); a `run` or `standing` one needs a permit resting on every grant it minted, so a revoked
   * minted grant denies even while the carved ask still matches. A covered decision is a permit,
   * basis `revalidated`, whose authorization is single-use for `once` and whose record names the approval.
   */
  readonly approved: (
    effect: ProposedEffect,
    context: DecisionContext,
    ask: ApprovedAsk,
  ) => Decision;
}
/** What a decision was made over, kept for its record. */
interface Made {
  readonly outcome: DecisionOutcome;
  readonly effect: ProposedEffect;
  readonly context: DecisionContext;
  readonly view: { readonly version: number; readonly digest: Digest; readonly floor: Digest };
  readonly advisory?: DecideFacts["advisory"];
  readonly ask?: { readonly id: string; readonly binding: Digest; readonly deadline: string };
  readonly approved?: ApprovedAsk;
}

const KIND = "authority.decision.recorded";
const canon = (v: unknown): string | undefined => {
  const c = canonicalize(v);
  return c.ok ? c.value : undefined;
};
const keyOf = (e: ProposedEffect["effect"] | undefined) =>
  canon({ run: e?.run, ordinal: e?.ordinal });
const sure = (v: unknown): Digest => {
  const d = digest(v);
  if (!d.ok) {
    throw new Error("not canonical");
  }
  return d.value;
};
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const k of Reflect.ownKeys(v)) {
      freeze((v as Record<string | symbol, unknown>)[k]);
    }
    Object.freeze(v);
  }
  return v;
};
const later = (at: string, ms: number) => new Date(Date.parse(at) + ms).toISOString();

/** The `monitorVersion` a decision records: `MONITOR_VERSION_PARTS` (T29) and `decide`'s own version, with their digest (D-T29-4). */
export function monitorVersionRecord(
  parts: MonitorVersionParts = MONITOR_VERSION_PARTS,
): DecisionRecorded["monitorVersion"] {
  const all = { ...parts, decide: DECIDE_VERSION };
  const d = monitorVersionDigest(all);
  if (!d.ok) {
    throw new Error(d.error.reason);
  }
  return {
    vocabulary: all.vocabulary,
    containment: all.containment,
    parser: all.parser,
    decide: all.decide,
    digest: d.value,
  };
}

/** `authority.decision.recorded`'s draft over its body, in the effect's scope when it has one. */
export const decisionRecordedDraft = (body: DecisionRecorded): EventDraft =>
  ({
    kind: KIND,
    schema: { ...AUTHORITY_EVENT_SCHEMAS[KIND] },
    ...(body.subject === "effect" ? { scope: { effect: body.effect } } : {}),
    payload: body,
  }) as unknown as EventDraft;

/**
 * D-T31-4's half (ADR-137): a weakening refusal as an `authority.decision.recorded` deny with the
 * refusal's code. A missing presence verifier leaves the request no approver; disabling per-call
 * approval is a floor no approval lifts; anything else is outside the vocabulary.
 */
export function weakeningDecisionDraft(fact: WeakeningRefused): EventDraft {
  const basis =
    fact.request === "approval-disable"
      ? "floor"
      : fact.request === "invalid"
        ? "unknown-kind"
        : "no-approver";
  return decisionRecordedDraft({
    subject: "weakening",
    request: fact.request,
    ...(fact.mode ? { mode: fact.mode } : {}),
    verdict: "deny",
    basis,
    code: fact.refusal.code,
    monitorVersion: monitorVersionRecord(),
  } as DecisionRecorded);
}

/** The record of one decision: structural fields and digests only, linked to its intent by the effect ordinal (ADR-153). */
function bodyOf(m: Made): DecisionRecorded {
  const o = m.outcome;
  return {
    subject: "effect",
    effect: m.effect.effect.ordinal,
    origin: m.effect.origin,
    verdict: o.verdict,
    basis: o.basis,
    effectClass: o.effectClass,
    kinds: [...o.kinds],
    requirementDigest: o.requirementDigest,
    argsDigest: m.effect.argsDigest,
    grantSetVersion: m.view.version,
    grantSetDigest: m.view.digest,
    floorDigest: m.view.floor,
    grantIds: [...o.grantIds],
    consumed: [...o.consumed],
    ruleIds: [...o.ruleIds],
    ...(o.approval && m.ask
      ? {
          approval: {
            id: m.ask.id,
            class: o.approval.class,
            binding: m.ask.binding,
            deadline: m.ask.deadline,
            offeredScopes: [...o.approval.offeredScopes],
          },
        }
      : {}),
    ...(m.approved
      ? {
          approval: {
            id: m.approved.id,
            class: m.approved.class,
            binding: m.approved.binding,
            deadline: m.approved.deadline,
            offeredScopes: [...m.approved.offeredScopes],
          },
        }
      : {}),
    ...(o.code ? { code: o.code } : {}),
    ...(m.advisory ? { advisory: { risk: m.advisory.risk, source: m.advisory.source } } : {}),
    integrity: o.integrity,
    monitorVersion: monitorVersionRecord(),
    evaluatedAt: m.context.evaluatedAt,
    inputDigest: o.inputDigest,
  } as unknown as DecisionRecorded;
}

/** The decision point of one run over its grant table's view, with the brand's minted record. */
export function createDecisionPoint(
  config: DecisionPointConfig,
  deps: DecisionPointDeps,
): Result<AuthorityDecisions, Refusal> {
  const positive = (n: unknown) => Number.isSafeInteger(n) && (n as number) > 0;
  if (!positive(config?.approvalDeadlineMs) || !positive(config?.permitTtlMs)) {
    return err(
      refusal(
        "config_invalid",
        "the approval deadline and the permit's validity are positive whole milliseconds",
        ["config"],
      ),
    );
  }
  if (typeof deps?.grants !== "function" || typeof deps.bound?.hash !== "string") {
    return err(
      refusal(
        "config_invalid",
        "the decision point takes the run's grant-set view and its committed bound record",
        ["deps"],
      ),
    );
  }
  const minted = new Map<
    string,
    {
      readonly auth: Authorization;
      readonly text: string;
      used: boolean;
      readonly approved?: ApprovedAsk;
    }
  >();
  const made = new WeakMap<Decision, Made>();

  /** Decides over the current grant set; a fault in the view or the facts is a recorded monitor fault, never a throw. */
  function outcomeOf(
    effect: ProposedEffect,
    context: DecisionContext,
  ): {
    readonly outcome: DecisionOutcome;
    readonly view: Made["view"];
    readonly facts: DecideFacts;
  } {
    let view: GrantSetView | undefined;
    let facts: DecideFacts = {};
    try {
      view = deps.grants();
      facts = deps.facts?.(effect, context) ?? {};
      const input: DecideInput = { effect, context, grants: view, facts };
      return {
        outcome: decideEffect(input),
        view: { version: view.version, digest: view.digest, floor: view.floor.digest },
        facts,
      };
    } catch {
      return {
        outcome: monitorFault(effect),
        view: {
          version: view?.version ?? 1,
          digest: view?.digest ?? (`sha256:${"0".repeat(64)}` as Digest),
          floor: view?.floor?.digest ?? (`sha256:${"0".repeat(64)}` as Digest),
        },
        facts,
      };
    }
  }
  /** The Decision for an outcome: a minted authorization, an ask's id, binding and deadline, or a typed deny. */
  function emit(
    effect: ProposedEffect,
    context: DecisionContext,
    at: ReturnType<typeof outcomeOf>,
    approved?: ApprovedAsk,
  ): Decision {
    let o = at.outcome;
    let decision: Decision;
    let ask: Made["ask"];
    try {
      if (o.verdict === "permit") {
        const auth = freeze({
          scope: context.run.scope,
          decision: deps.bound,
          effect: effect.effect,
          args: effect.argsDigest,
          requirements: o.requirementDigest,
          generation: context.generation,
          expiresAt: later(context.evaluatedAt, config.permitTtlMs),
          singleUse: o.singleUse,
        }) as unknown as Authorization;
        minted.set(keyOf(effect.effect) as string, {
          auth,
          text: canon(auth) as string,
          used: false,
          ...(approved ? { approved } : {}),
        });
        decision = { verdict: "permit", authorization: auth } as Decision;
      } else if (o.verdict === "ask") {
        const id = askId(effect, context, o.requirementDigest);
        const deadline = later(context.evaluatedAt, config.approvalDeadlineMs);
        const cls = o.approval?.class ?? "principal";
        // SD-117: one digest over every field REQ-SEC-610 binds, as the approval request records them.
        const binding = approvalBinding({
          approval: id,
          run: effect.effect.run,
          effect: effect.effect.ordinal,
          argsDigest: effect.argsDigest,
          requirementDigest: o.requirementDigest,
          preview: effect.preview,
          approvalClass: cls,
          offeredScopes: o.approval?.offeredScopes ?? [],
          route: { principal: context.principal, eligibility: context.approverEligibility },
          deadline,
        });
        if (!binding.ok) {
          throw new Error(binding.error.reason);
        }
        ask = { id, binding: binding.value, deadline };
        decision = {
          verdict: "ask",
          approval: id,
          binding: ask.binding,
          class: cls,
          deadline,
        } as Decision;
      } else {
        decision = {
          verdict: "deny",
          reason: { code: o.code ?? "monitor_fault", schema: { ...AUTHORITY_EVENT_SCHEMAS[KIND] } },
          record: deps.bound,
        } as Decision;
      }
    } catch {
      o = monitorFault(effect, o.integrity, o.inputDigest);
      ask = undefined;
      decision = {
        verdict: "deny",
        reason: { code: "monitor_fault", schema: { ...AUTHORITY_EVENT_SCHEMAS[KIND] } },
        record: deps.bound,
      } as Decision;
    }
    freeze(decision);
    made.set(decision, {
      outcome: o,
      effect,
      context,
      view: at.view,
      ...(at.facts.advisory ? { advisory: at.facts.advisory } : {}),
      ...(ask ? { ask } : {}),
      ...(approved ? { approved } : {}),
    });
    return decision;
  }
  /** Pure: the authorization is the minted one for its effect, and binds exactly this effect, its digests and these generations. */
  const verify: DecisionPoint["verify"] = (ref, exact) => {
    try {
      const m = minted.get(keyOf(ref?.effect) as string);
      const req = normalizeRequirements(exact.effect.requirements);
      return (
        !!m &&
        canon(ref) === m.text &&
        !("code" in req) &&
        keyOf(exact.effect.effect) === keyOf(ref.effect) &&
        ref.args === exact.effect.argsDigest &&
        ref.requirements === req.digest &&
        canon(ref.generation) === canon(exact.generation)
      );
    } catch {
      return false;
    }
  };
  /** The ask's id `emit` gives this effect, so an approval is matched to the ask it answered. */
  const askId = (effect: ProposedEffect, context: DecisionContext, requirements: Digest) =>
    `ap-${sure({ run: context.run, effect: effect.effect.ordinal, requirements, args: effect.argsDigest }).slice(7, 39)}`;
  const RANK = { routine: 0, principal: 1, "human-interactive": 2 } as const;
  /** Whether a current outcome is still covered by an approval (SD-118): `once` the same ask or a permit; `run` and `standing` a permit on every minted grant. */
  const covers = (
    o: DecisionOutcome,
    a: ApprovedAsk,
    effect: ProposedEffect,
    context: DecisionContext,
  ): boolean => {
    if (o.verdict === "deny") {
      return false;
    }
    if (a.scopeKind !== "once") {
      return (
        o.verdict === "permit" &&
        (a.grants ?? []).length > 0 &&
        (a.grants ?? []).every((g) => o.grantIds.includes(g))
      );
    }
    return (
      o.verdict === "permit" ||
      (askId(effect, context, o.requirementDigest) === a.id &&
        RANK[o.approval?.class ?? "human-interactive"] <= RANK[a.class])
    );
  };
  const failed = (o: DecisionOutcome): DecisionOutcome => ({
    verdict: "deny",
    basis: "revalidation-failed",
    code: "revalidation_failed",
    effectClass: o.effectClass,
    kinds: o.kinds,
    requirementDigest: o.requirementDigest,
    grantIds: [],
    consumed: [],
    ruleIds: [],
    singleUse: false,
    integrity: o.integrity,
    inputDigest: o.inputDigest,
  });
  /** A covered outcome as the permit it is: `revalidated`, single-use for a `once` approval. */
  const covered = (o: DecisionOutcome, a: ApprovedAsk | undefined): DecisionOutcome => {
    const { approval: _ask, ...rest } = o;
    return {
      ...rest,
      verdict: "permit",
      basis: "revalidated",
      singleUse: o.singleUse || a?.scopeKind === "once",
    };
  };
  const deny = (code: string): Decision =>
    freeze({
      verdict: "deny",
      reason: { code, schema: { ...AUTHORITY_EVENT_SCHEMAS[KIND] } },
      record: deps.bound,
    }) as Decision;
  const point: DecisionPoint = {
    async decide(effect, context, options) {
      options?.signal?.throwIfAborted();
      return emit(effect, context, outcomeOf(effect, context));
    },
    /** S3 §4.5's re-validation: a genuine authorization with the same digests, and a permit from current grants (basis `revalidated`); otherwise `revalidation-failed`. */
    async revalidate(ref, effect, _why, options) {
      options?.signal?.throwIfAborted();
      let context: DecisionContext | undefined;
      try {
        context = deps.current?.(effect);
      } catch {
        context = undefined;
      }
      if (!context) {
        return deny("revalidation_failed");
      }
      const now = outcomeOf(effect, context);
      const o = now.outcome;
      // An authorization minted for an approved effect is re-validated by the approval's own coverage (T58).
      const held = minted.get(keyOf(ref?.effect) as string);
      const a = held && canon(ref) === held.text ? held.approved : undefined;
      const fine =
        verify(ref, { effect, generation: ref?.generation }) &&
        (a ? covers(o, a, effect, context) : o.verdict === "permit");
      const outcome: DecisionOutcome = !fine
        ? failed(o)
        : a
          ? covered(o, a)
          : { ...o, basis: "revalidated" };
      return emit(effect, context, { ...now, outcome }, a);
    },
    verify,
  };
  /** The enforcement points' check (`AuthorizationGuard`): absent, forged (never minted for its effect), mismatched (other facts than its minted record or the call), reused (single-use, used). */
  const use: AuthorizationGuard["use"] = (ref, call) => {
    if (ref === undefined || ref === null) {
      return "absent";
    }
    const m = minted.get(keyOf(ref.effect) as string);
    if (!m) {
      return "forged";
    }
    if (
      canon(ref) !== m.text ||
      keyOf(call.effect ?? ref.effect) !== keyOf(ref.effect) ||
      canon(call.run) !== canon(ref.effect.run) ||
      (call.args !== undefined && call.args !== ref.args)
    ) {
      return "mismatched";
    }
    if (m.auth.singleUse) {
      if (m.used) {
        return "reused";
      }
      m.used = true;
    }
    return null;
  };
  /** The gate's drafts: the decision's record, and for an ask its approval request; a decision this point did not make, or an ask with no captured requirements, gets none. */
  const drafts: DecisionDrafts = (decision, effect) => {
    const m = made.get(decision);
    if (!m) {
      return [];
    }
    let record: EventDraft;
    try {
      record = decisionRecordedDraft(bodyOf(m));
    } catch {
      return [];
    }
    if (decision.verdict !== "ask") {
      return [record];
    }
    const requirements = deps.requirements?.(effect);
    // REQ-SEC-217: a preview that does not cover what executes refuses the ask at creation; the gate commits nothing.
    if (
      !requirements ||
      !m.ask ||
      !m.outcome.approval ||
      !checkPreview(effect.preview, effect.args).ok
    ) {
      return [];
    }
    const o = m.outcome;
    const approval = m.outcome.approval as NonNullable<DecisionOutcome["approval"]>;
    return [
      record,
      approvalRequestedDraft(
        {
          approval: m.ask.id,
          effect: effect.effect,
          approvalClass: approval.class,
          deadline: m.ask.deadline,
          preview: effect.preview,
          requirements,
          requirementDigest: o.requirementDigest,
          argsDigest: effect.argsDigest,
          offeredScopes: [...approval.offeredScopes],
        } as never,
        effect.effect.ordinal,
      ),
    ];
  };
  const approved: AuthorityDecisions["approved"] = (effect, context, a) => {
    const now = outcomeOf(effect, context);
    const o = now.outcome;
    return emit(
      effect,
      context,
      {
        ...now,
        outcome: covers(o, a, effect, context)
          ? covered(o, a)
          : o.verdict === "deny"
            ? o
            : failed(o),
      },
      a,
    );
  };
  return ok({ point, guard: { use }, drafts, approved });
}
