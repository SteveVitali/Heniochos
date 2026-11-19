/**
 * Approval stage A's pure rules (SD-117; REQ-SEC-217, -218, -610; S3 §4.7; S7 §4.2–§4.3; ADR-208): the
 * one `bindingDigest` an approval binds through, the complete-preview check at creation, and the
 * approver eligibility table.
 *
 * - **The binding.** `approvalBinding` digests every field REQ-SEC-610 lists: the run, the effect, the
 *   arguments, the requirements, the complete preview, the class, the offered scopes, the route and the
 *   original deadline, with the approval's id. A change to any one changes the digest, so an answer that
 *   matches it approves exactly what was recorded.
 * - **The preview.** A preview is never a truncation of what executes (S3 §4.7 rule 7): at creation its
 *   recorded byte length must cover the executed payload's, or the ask is refused `preview_incomplete`.
 *   A renderer that cannot show it all pages it by reference instead.
 * - **Eligibility.** `routine` is approved by a human, a policy rule or an automated reviewer;
 *   `principal` by a human on the run's route; `human-interactive` only by a human with verified
 *   presence, which C0 cannot verify, so it is refused `presence_verifier_not_admitted` (SD-111). Any
 *   route-eligible kind may deny. A `sandbox.weaken` ask needs `human-interactive` with scope `once`.
 */
import {
  type ContentRef,
  type Digest,
  type Refusal,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  APPROVAL_CLASSES,
  APPROVAL_SCOPES,
  APPROVER_KINDS,
} from "@heniochos/contracts/authority";
import type { DecisionContext } from "@heniochos/contracts/authority";
import { checkApprovalClass, verifierNotAdmitted } from "./presence.js";

export type ApproverKind = (typeof APPROVER_KINDS)[number];
type ApprovalClass = (typeof APPROVAL_CLASSES)[number];
type ApprovalScope = (typeof APPROVAL_SCOPES)[number];

/** Where an approval is routed (S7 §4.1): the run's designated principal, and who besides may approve (the decision context's eligibility). */
export interface ApprovalRoute {
  readonly principal: string;
  readonly eligibility: DecisionContext["approverEligibility"];
}
/** The trusted mediator's authentication of an answering operation (S7 §4.1): its approver kind and identity, never a submission's claim. */
export interface Approver {
  readonly kind: ApproverKind;
  readonly principal: string;
}
/** Every field one approval is bound to (REQ-SEC-610), as recorded at its request. */
export interface ApprovalBindingFields {
  readonly approval: string;
  readonly run: RunRef;
  readonly effect: number;
  readonly argsDigest: string;
  readonly requirementDigest: Digest;
  readonly preview: ContentRef;
  readonly approvalClass: ApprovalClass;
  readonly offeredScopes: readonly ApprovalScope[];
  readonly route: ApprovalRoute;
  readonly deadline: string;
}

/** The binding's own domain, recorded in what it digests so no other record's digest can equal it. */
export const APPROVAL_BINDING = "heniochos/authority/approval-binding@1";
/** Who may answer `approve` per class (S3 §4.7 rule 1; S7 §4.3). Any route-eligible kind may answer `deny`. */
export const APPROVER_ELIGIBILITY: Readonly<Record<ApprovalClass, readonly ApproverKind[]>> =
  Object.freeze({
    routine: Object.freeze(["human", "human-interactive", "policy", "reviewer"] as const),
    principal: Object.freeze(["human", "human-interactive"] as const),
    "human-interactive": Object.freeze(["human-interactive"] as const),
  });

/** The one digest an approval binds through (SD-117; REQ-SEC-610): every recorded field, canonical, in its own domain. */
export function approvalBinding(f: ApprovalBindingFields): Result<Digest, Refusal> {
  const p = f.preview;
  return digest({
    binding: APPROVAL_BINDING,
    approval: f.approval,
    run: { scope: f.run?.scope, run: f.run?.run },
    effect: f.effect,
    args: f.argsDigest,
    requirements: f.requirementDigest,
    preview: {
      origin: p?.origin,
      erasureScope: p?.erasureScope,
      epoch: p?.epoch,
      digest: p?.digest,
      digestDomain: p?.digestDomain,
      byteLength: p?.byteLength,
    },
    class: f.approvalClass,
    offeredScopes: [...(f.offeredScopes ?? [])],
    route: { principal: f.route?.principal, eligibility: f.route?.eligibility },
    deadline: f.deadline,
  });
}

/** REQ-SEC-217: the preview an ask records covers the executed payload, byte for byte, or the ask is refused at creation. */
export function checkPreview(
  preview: ContentRef,
  payload: ContentRef,
): Result<ContentRef, Refusal> {
  const shown = preview?.byteLength;
  const runs = payload?.byteLength;
  if (!Number.isSafeInteger(shown) || !Number.isSafeInteger(runs)) {
    return err(
      refusal(
        "preview_incomplete",
        "a preview and the executed payload each record their byte length",
        ["preview"],
      ),
    );
  }
  return shown < runs
    ? err(
        refusal(
          "preview_incomplete",
          "a preview is never a truncation of what executes: page it by reference instead",
          ["preview", "byteLength"],
        ),
      )
    : ok(preview);
}

/** What an answer chose: approve or deny, and for an approval the offered scope it selects. */
export interface AnswerChoice {
  readonly approve: boolean;
  readonly scope: ApprovalScope;
}
/**
 * Whether `approver` may give `choice` for an ask of `approvalClass` routed to `route` (REQ-SEC-218).
 * A human answers only for the route's principal; an automated reviewer only where the route admits
 * one, and approves only `routine`; a policy rule approves only `routine`. `human-interactive` needs
 * the presence verifier C0 does not admit, and a `sandbox.weaken` ask needs it with scope `once`.
 * The refusal's code is `ineligible`, `scope_not_once` or `presence_verifier_not_admitted`.
 */
export function eligibleAnswer(
  approvalClass: ApprovalClass,
  approver: Approver,
  choice: AnswerChoice,
  route: ApprovalRoute,
  weaken = false,
): Result<Approver, Refusal> {
  const human = approver?.kind === "human" || approver?.kind === "human-interactive";
  const onRoute = human
    ? approver.principal === route?.principal
    : approver?.kind === "reviewer"
      ? route?.eligibility === "routine-reviewer"
      : approver?.kind === "policy";
  if (!onRoute) {
    return err(refusal("ineligible", "the answerer is not on this approval's route", ["approver"]));
  }
  if (!choice.approve) {
    return ok(approver);
  }
  if (weaken && (approvalClass !== "human-interactive" || choice.scope !== "once")) {
    return err(
      refusal(
        "scope_not_once",
        "a sandbox.weaken ask is approved only as human-interactive with scope once",
        ["choice", "scope"],
      ),
    );
  }
  if (approver.kind === "human-interactive") {
    return err(verifierNotAdmitted("a human-interactive answer", ["approver", "kind"]));
  }
  if (!(APPROVER_ELIGIBILITY[approvalClass] ?? []).includes(approver.kind)) {
    const c = checkApprovalClass(approvalClass);
    return err(
      c.ok
        ? refusal(
            "ineligible",
            `a ${approver.kind} approver cannot approve a ${approvalClass} ask`,
            ["approver", "kind"],
          )
        : c.error,
    );
  }
  return ok(approver);
}
