/**
 * The shared authorization vectors and their stand-in (SD-114; T55; ADR-205, after ADR-183's
 * pattern). `authority` mints and checks `Authorization`s; `sandbox`'s `ExecHandle` and `effects`'
 * `EffectGate` refuse what it did not mint for the call. None of the three imports another, so each
 * suite runs this one set: `authority`'s against its real decision point and guard, the enforcement
 * points' against `createStandInAuthority`, whose rules are the same. A presentation is `none`, the
 * authorization minted for the effect, one never minted (`unminted`), or the minted one with its
 * argument digest replaced (`tampered`); each answers null (accepted) or its refusal.
 *
 * The stand-in also builds the gate's decision drafts (`standInDecisionDrafts`): bodies the committed
 * `heniochos/authority/decision-recorded@1` admits, under the schema reference `authority` uses, so
 * the gate's suite runs on the stated kind; `authority`'s suite holds the two builders' drafts alike.
 */
import { type ContentRef, type Digest, type RecordRef, canonicalize } from "@heniochos/contracts";
import type {
  AUTHORIZATION_REFUSALS,
  Authorization,
  AuthorizationGuard,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { DecisionDrafts, EventDraft } from "@heniochos/contracts/run";

export type AuthorizationRefusal = (typeof AUTHORIZATION_REFUSALS)[number];
export type Presentation = "none" | "minted" | "unminted" | "tampered";
export interface AuthorizationVector {
  readonly name: string;
  /** Whether the minted authorization is single-use (an irreversible effect's). */
  readonly singleUse: boolean;
  readonly presented: readonly Presentation[];
  readonly expect: readonly (AuthorizationRefusal | null)[];
}
const v = (
  name: string,
  singleUse: boolean,
  presented: readonly Presentation[],
  expect: readonly (AuthorizationRefusal | null)[],
): AuthorizationVector =>
  Object.freeze({
    name,
    singleUse,
    presented: Object.freeze([...presented]),
    expect: Object.freeze([...expect]),
  });
/** AC4's four refusals and the accepted cases they are told from. */
export const AUTHORIZATION_VECTORS: readonly AuthorizationVector[] = Object.freeze([
  v("genuine", true, ["minted"], [null]),
  v("absent", true, ["none"], ["absent"]),
  v("forged", true, ["unminted"], ["forged"]),
  v("digest-mismatched", true, ["tampered"], ["mismatched"]),
  v("reused", true, ["minted", "minted"], [null, "reused"]),
  v("reusable when not single-use", false, ["minted", "minted"], [null, null]),
]);

const canon = (x: unknown) => ((c) => (c.ok ? c.value : undefined))(canonicalize(x));
const keyOf = (e: ProposedEffect["effect"] | undefined) =>
  canon({ run: e?.run, ordinal: e?.ordinal });
const HASH = (c: string) => `sha256:${c.repeat(64)}` as Digest;

/** A stand-in for `authority`'s minted record: what an enforcement point's suite checks with. */
export interface StandInAuthority {
  /** Mints the authorization for `effect`, replacing any earlier one for it. */
  mint(effect: ProposedEffect, context: DecisionContext, singleUse: boolean): Authorization;
  /** The presentation a vector names for `effect`, after `mint`. */
  present(
    p: Presentation,
    effect: ProposedEffect,
    context: DecisionContext,
  ): Authorization | undefined;
  readonly guard: AuthorizationGuard;
  readonly verify: DecisionPoint["verify"];
}
export function createStandInAuthority(bound: RecordRef): StandInAuthority {
  const minted = new Map<
    string,
    { readonly auth: Authorization; readonly text: string; used: boolean }
  >();
  const build = (effect: ProposedEffect, context: DecisionContext, singleUse: boolean) =>
    Object.freeze({
      scope: context.run.scope,
      decision: bound,
      effect: effect.effect,
      args: effect.argsDigest,
      requirements: HASH("c"),
      generation: context.generation,
      expiresAt: "2099-01-01T00:00:00.000Z",
      singleUse,
    }) as unknown as Authorization;
  const self: StandInAuthority = {
    mint(effect, context, singleUse) {
      const auth = build(effect, context, singleUse);
      minted.set(keyOf(effect.effect) as string, {
        auth,
        text: canon(auth) as string,
        used: false,
      });
      return auth;
    },
    present(p, effect, context) {
      const m = minted.get(keyOf(effect.effect) as string);
      if (p === "none") {
        return undefined;
      }
      if (p === "unminted") {
        return build(
          {
            ...effect,
            effect: { ...effect.effect, ordinal: effect.effect.ordinal + 1_000 },
          } as ProposedEffect,
          context,
          true,
        );
      }
      if (!m) {
        throw new Error("present after mint");
      }
      return p === "minted"
        ? m.auth
        : (Object.freeze({
            ...m.auth,
            args: `hmac-sha256:${"e".repeat(64)}`,
          }) as unknown as Authorization);
    },
    guard: {
      use(ref, call) {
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
      },
    },
    verify: (ref, exact) => {
      const m = minted.get(keyOf(ref?.effect) as string);
      return (
        !!m &&
        canon(ref) === m.text &&
        keyOf(exact.effect.effect) === keyOf(ref.effect) &&
        ref.args === exact.effect.argsDigest &&
        canon(ref.generation) === canon(exact.generation)
      );
    },
  };
  return self;
}

/** The committed schema references the drafts name; `authority`'s suite holds them equal to its own. */
export const STAND_IN_DECISION_SCHEMAS = Object.freeze({
  "authority.decision.recorded": Object.freeze({
    id: "heniochos/authority/decision-recorded@1",
    digest: "sha256:e106849e657bd6eb8479ca28e78d73376e57cd9307aa145a31fbf2484f22ee11",
  }),
  "authority.approval.requested": Object.freeze({
    id: "heniochos/authority/approval-requested@1",
    digest: "sha256:0e0975e2056214ccef2fc6b4a3052db1aef48c8516bdb08bb9f52ee309fcb297",
  }),
});
const MONITOR = {
  vocabulary: "heniochos/capability@2",
  containment: "stand-in",
  parser: "stand-in",
  decide: "stand-in",
  digest: HASH("9"),
};
/** A stand-in for `authority`'s drafts builder: one valid decision record per decision, and an ask's approval request over `requirements`. */
export function standInDecisionDrafts(requirements: ContentRef): DecisionDrafts {
  return (decision, effect, context) => {
    const verdict = decision.verdict;
    const body = {
      subject: "effect",
      effect: effect.effect.ordinal,
      origin: effect.origin,
      verdict,
      basis: verdict === "permit" ? "grant" : verdict === "ask" ? "default-ask" : "default-deny",
      effectClass: effect.effectClass,
      kinds: [...new Set(effect.requirements.map((r) => r.kind))].sort(),
      requirementDigest: HASH("c"),
      argsDigest: effect.argsDigest,
      grantSetVersion: 1,
      grantSetDigest: HASH("a"),
      floorDigest: HASH("b"),
      grantIds: verdict === "permit" ? ["g-1"] : [],
      consumed: [],
      ruleIds: [],
      ...(decision.verdict === "ask"
        ? {
            approval: {
              id: decision.approval,
              class: decision.class,
              binding: decision.binding,
              deadline: decision.deadline,
              offeredScopes: ["once"],
            },
          }
        : {}),
      ...(decision.verdict === "deny" ? { code: decision.reason.code } : {}),
      integrity: {
        untrustedSinceTrustedInput: false,
        labels: { endorsed: 0, untrusted: 0, unknown: 0 },
      },
      monitorVersion: MONITOR,
      evaluatedAt: context.evaluatedAt,
      inputDigest: HASH("d"),
    };
    const record = {
      kind: "authority.decision.recorded",
      schema: { ...STAND_IN_DECISION_SCHEMAS["authority.decision.recorded"] },
      scope: { effect: effect.effect.ordinal },
      payload: body,
    } as unknown as EventDraft;
    if (decision.verdict !== "ask") {
      return [record];
    }
    const ask = {
      approval: decision.approval,
      effect: effect.effect,
      approvalClass: decision.class,
      deadline: decision.deadline,
      preview: effect.preview,
      requirements,
      requirementDigest: HASH("c"),
      argsDigest: effect.argsDigest,
      offeredScopes: ["once"],
    };
    return [
      record,
      {
        kind: "authority.approval.requested",
        schema: { ...STAND_IN_DECISION_SCHEMAS["authority.approval.requested"] },
        scope: { effect: effect.effect.ordinal },
        payload: ask,
      } as unknown as EventDraft,
    ];
  };
}
