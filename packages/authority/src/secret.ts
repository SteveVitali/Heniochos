/**
 * The secret-use route's check, the C0 slice (SD-121; REQ-SEC-712; S5 §5.4; ADR-240). Permission to use
 * a secret at one broker route stays apart from permission to export captured content: a content export
 * decision is never secret-use authority, and a secret-use authorization never exports content. Every
 * relevant predicate applies conjunctively, and a restriction can deny while a waiver is ignored.
 */
import type { ContentRef } from "@heniochos/contracts";
import type {
  Authorization,
  CapabilityRequirement,
  DecisionPoint,
  GenerationTuple,
  ProposedEffect,
  RequestAuthorization,
} from "@heniochos/contracts/authority";
import { type FlowFact, type FlowFacts, type FlowSignal, restrictVerdict } from "./flow.js";
import type { RequestDecisions, RequestExact } from "./point.js";
import type { ContentReleaseAuthority } from "./release.js";
import { contains } from "./scopes.js";

export type SecretUsePredicate = "authority" | "integrity" | "flow";
/**
 * One secret use: an effect's, under its effect authorization, or a model request's (T94n.4b; ADR-349),
 * under its request-bound authorization, verified against the subject and the generations and instant
 * current at the consult.
 */
export type SecretUse =
  | (SecretUseRoute & {
      readonly authorization: Authorization | undefined;
      readonly effect: ProposedEffect;
      readonly generation: GenerationTuple;
    })
  | (SecretUseRoute & {
      readonly authorization: RequestAuthorization | undefined;
      readonly subject: RequestExact["subject"];
      readonly generation: GenerationTuple;
      readonly at: string;
    });
/** What both forms of a secret use carry: the route, the request's flow fact, its exports and the signals. */
interface SecretUseRoute {
  /** The broker route: the bound secret, its one destination (host:port) and the recipient it reaches. */
  readonly route: {
    readonly secret: string;
    readonly destination: string;
    readonly recipient: string;
  };
  /** The request's own flow fact. */
  readonly request: FlowFact;
  /** Captured content the request would carry in plaintext; each item needs its own export decision. */
  readonly exports?: readonly ContentRef[];
  readonly signals?: readonly FlowSignal[];
}
export interface SecretUseDeps {
  readonly verify: DecisionPoint["verify"];
  /** The request form's verification (T94n.4b); without it a model request's use is denied. */
  readonly verifyRequest?: RequestDecisions["verify"];
  readonly facts: Pick<FlowFacts, "isAuthentic" | "currency">;
  readonly releases: Pick<ContentReleaseAuthority, "covers">;
}
export interface SecretUseVerdict {
  readonly verdict: "permit" | "deny";
  readonly failed: readonly SecretUsePredicate[];
  readonly code?: string;
  readonly signals: ReturnType<typeof restrictVerdict>["signals"];
}

const CODES: Readonly<Record<SecretUsePredicate, string>> = {
  authority: "secret_use_unauthorized",
  integrity: "flow_fact_unauthenticated",
  flow: "export_undecided",
};
/**
 * A secret-use route's check (REQ-SEC-712): every predicate holds, or the use is denied. Authority: a
 * verified authorization for this effect whose `secret.use` requirement contains the route's secret
 * and destination; for a model request, its request-bound authorization verified by `verifyRequest`
 * against the subject, whose requirement contains them (T94n.4b). Integrity: the request is an authenticated, current flow fact. Flow: every
 * captured item the request would carry is covered by its own current export decision for this
 * recipient. A restriction can deny; a waiver is ignored.
 */
export function checkSecretUse(use: SecretUse, deps: SecretUseDeps): SecretUseVerdict {
  const wanted: CapabilityRequirement = {
    kind: "secret.use",
    scope: { name: use.route.secret, destination: [use.route.destination], exposure: "header" },
  } as CapabilityRequirement;
  const isAuthorized =
    "subject" in use
      ? use.authorization !== undefined &&
        deps.verifyRequest !== undefined &&
        deps.verifyRequest(use.authorization, {
          subject: use.subject,
          generation: use.generation,
          at: use.at,
        }) &&
        contains(use.subject.requirement, wanted)
      : use.authorization !== undefined &&
        deps.verify(use.authorization, { effect: use.effect, generation: use.generation }) &&
        use.effect.requirements.some((r) => contains(r as CapabilityRequirement, wanted));
  const isIntact =
    deps.facts.isAuthentic(use.request) && deps.facts.currency(use.request) === "current";
  const isCovered = (use.exports ?? []).every((ref) =>
    deps.releases.covers(ref, { recipient: use.route.recipient, route: use.route.destination }),
  );
  const failed = (
    [
      ["authority", isAuthorized],
      ["integrity", isIntact],
      ["flow", isCovered],
    ] as const
  )
    .filter(([, holds]) => !holds)
    .map(([p]) => p);
  const gated = restrictVerdict(failed.length === 0 ? "permit" : "deny", use.signals);
  const verdict = gated.verdict === "permit" ? "permit" : "deny";
  const first = failed[0];
  return {
    verdict,
    failed,
    ...(first
      ? { code: CODES[first] }
      : verdict === "deny"
        ? { code: "restricted_by_signal" }
        : {}),
    signals: gated.signals,
  };
}
