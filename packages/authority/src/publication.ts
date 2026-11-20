/**
 * Release actions, the C0 slice (REQ-ARCH-811; X2:903; spec §12.5 Permissions; REQ-ARCH-1210; ADR-249).
 * A publication, dist-tag, tag, signing or root action needs its own exact authority and tool profile,
 * distinct from optimizer approval and from a run's grants, so neither is ever release authority. C0
 * builds no release authority and no release tool, and round 1 publishes nothing: every release action is
 * refused with a typed reason and none is performed. An ambiguous publication or tag outcome is held
 * pending an authoritative reconciliation, and a hold never carries a retry.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";

/** The release actions, each permitted only on its own (spec §12.5). */
export const PUBLICATION_ACTIONS = ["publish", "dist-tag", "tag", "sign", "root"] as const;
export type PublicationActionKind = (typeof PUBLICATION_ACTIONS)[number];
/** Where an asserted authority comes from: a run's grants, an optimizer's approval, or a release authority of its own. */
export const PUBLICATION_AUTHORITIES = [
  "run-grants",
  "optimizer-approval",
  "release-authority",
] as const;
export type PublicationAuthority = (typeof PUBLICATION_AUTHORITIES)[number];
export interface PublicationAction {
  readonly action: PublicationActionKind;
  /** The exact subject: a package and version, a tag name, a key id. */
  readonly target: string;
  /** The authority the caller asserts and the exact tool profile it would run under. */
  readonly authority: { readonly source: PublicationAuthority; readonly profile?: string };
}
/** What a release attempt was observed to do: an authoritative read settles `published` or `absent`. */
export const PUBLICATION_OUTCOMES = ["published", "absent", "ambiguous"] as const;
export interface PublicationOutcome {
  readonly action: PublicationActionKind;
  readonly target: string;
  readonly observed: (typeof PUBLICATION_OUTCOMES)[number];
  /** Whether the observation is the registry's or remote's own authoritative read. */
  readonly authoritative: boolean;
}
export type PublicationReconciliation =
  | {
      readonly state: "settled";
      readonly observed: "published" | "absent";
      readonly target: string;
    }
  | {
      readonly state: "held";
      readonly reason: Refusal;
      readonly target: string;
      /** A hold is never retried: only an authoritative read settles it. */
      readonly retry: false;
    };

const TARGET = /^[\x21-\x7e]{1,214}$/u;
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const among = <T extends string>(xs: readonly T[], v: unknown): v is T =>
  (xs as readonly unknown[]).includes(v);

/** Checks a release action's shape: a known action, an exact printable target and a known authority source. */
function checked(a: unknown): Result<PublicationAction, Refusal> {
  if (!isObject(a) || !among(PUBLICATION_ACTIONS, a.action)) {
    return err(refusal("invalid_params", "a release action is one of the known kinds", ["action"]));
  }
  if (typeof a.target !== "string" || !TARGET.test(a.target)) {
    return err(refusal("invalid_params", "a release action names its exact target", ["target"]));
  }
  const auth = a.authority;
  if (!isObject(auth) || !among(PUBLICATION_AUTHORITIES, auth.source)) {
    return err(
      refusal("invalid_params", "a release action asserts its authority's source", [
        "authority",
        "source",
      ]),
    );
  }
  return ok(a as unknown as PublicationAction);
}

/**
 * The C0 decision on a release action: always a typed refusal. Run grants and optimizer approval are
 * refused `release_authority_required`, whatever they contain; a release authority with its own tool
 * profile is refused `feature_unavailable`, because no C0 path performs a release.
 */
export function authorizePublication(action: unknown): Result<never, Refusal> {
  const a = checked(action);
  if (!a.ok) {
    return a;
  }
  const { source, profile } = a.value.authority;
  if (source !== "release-authority") {
    return err(
      refusal(
        "release_authority_required",
        `a ${a.value.action} needs its own exact release authority and tool profile; ${source} is never release authority`,
        ["authority", "source"],
      ),
    );
  }
  return err(
    refusal(
      "feature_unavailable",
      profile === undefined
        ? "a release authority names its exact tool profile, and C0 performs no release"
        : "C0 performs no release: a release runs only at an operator-approved release gate",
      ["action"],
    ),
  );
}

/** Reconciles a release attempt's outcome: an authoritative `published` or `absent` settles it; anything else is held, never retried. */
export function reconcilePublication(outcome: unknown): PublicationReconciliation {
  const o = isObject(outcome) ? outcome : {};
  const target = typeof o.target === "string" ? o.target : "";
  if (
    among(PUBLICATION_ACTIONS, o.action) &&
    (o.observed === "published" || o.observed === "absent") &&
    o.authoritative === true &&
    TARGET.test(target)
  ) {
    return Object.freeze({ state: "settled", observed: o.observed, target });
  }
  return Object.freeze({
    state: "held",
    reason: refusal(
      "release_outcome_ambiguous",
      "the outcome is not an authoritative read; it is held pending reconciliation and never retried",
      ["observed"],
    ),
    target,
    retry: false,
  });
}
