/**
 * Revalidate and resume-time authority (SD-120; REQ-SEC-221, REQ-POS-520, REQ-SEC-621, -622; spec §8.1,
 * §5.2, §2.5 invariant 2; S3 §4.5, S3:1485; S7 F7; ADR-219). `createRevalidator` implements T13's
 * `Revalidator` over the run's `DecisionPoint`: the one injected path by which a re-dispatch, a resume or
 * a compensation regains current authority.
 *
 * - **Never a recorded permit.** Every permit it returns is minted by a decision made now: `decide`
 *   against the grants, floor and facts current at that moment, or the point's `approved` decision for an
 *   answer that still covers the call (T58). A recorded permit only names the call it bound: presented for
 *   another effect, other arguments or other requirements it denies `binding_changed`, and its
 *   authorization is never returned.
 * - **Resume-time approvals.** A `pending-approval` request is answered from the run's committed records
 *   (REQ-SEC-621), never by re-running the effect. It must cite the request recorded for exactly this call
 *   (REQ-POS-520). An approved answer is honoured only if stage A's re-decision passes. An unanswered
 *   request is re-decided too; it stays pending, with its recorded id, binding, class and original
 *   deadline (REQ-SEC-622), only while that deadline is ahead, a channel is bound and the resume is
 *   attended (REQ-SEC-221). Otherwise stage A records its one typed system denial, `resume-invalidated`
 *   (or, past the deadline, the deadline's), and the deny names that record.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type Digest,
  type RecordRef,
  type Refusal,
  type Result,
  RefusedError,
  ambient,
  canonicalize,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  ApprovalRequested,
  ApprovalResolved,
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  RevalidationRequest,
  Revalidator,
} from "@heniochos/contracts/authority";
import { normalizeRequirements } from "./decide.js";
import { AUTHORITY_EVENT_SCHEMAS } from "./kinds.js";
import type { AuthorityDecisions } from "./point.js";
import type { ApprovalStage, SystemResolution } from "./stage.js";

const DECIDED = "authority.decision.recorded";
const RESOLVED = "authority.approval.resolved";
const PURPOSES: readonly unknown[] = ["redispatch", "resume", "compensation"];
const RANK = { routine: 0, principal: 1, "human-interactive": 2 } as const;

/** One approval as the run's committed records hold it: its request, its binding and its one resolution. */
export interface RecordedApproval {
  readonly approval: string;
  readonly request: ApprovalRequested;
  readonly binding: Digest;
  readonly resolved?: { readonly body: ApprovalResolved; readonly record: RecordRef };
}
/** The system-only slice of stage A a resume works through (the mediator's `resume`). It never answers an approval. */
export interface ResumeApprovals {
  /** The run's approvals at the current revision, from its committed records alone. */
  recorded(options?: CallOptions): Promise<Result<readonly RecordedApproval[], Refusal>>;
  /** Stage A's re-decision of an approved answer against the grants current now; it appends nothing. */
  readonly revalidate: ApprovalStage["revalidate"];
  /** Stage A's deadline denial, once the authoritative clock has reached the original deadline. */
  readonly expire: ApprovalStage["expire"];
  /** Stage A's typed system denial of an approval that a resume invalidates (`cancel(approval, "resume-invalidated")`). */
  invalidate(approval: string, options?: CallOptions): Promise<Result<SystemResolution, Refusal>>;
}
export interface RevalidatorDeps extends AmbientDeps {
  /** The run's decision point: every permit is a current decision of it. */
  readonly point: DecisionPoint;
  /** The point's decision for an approved ask (T58), which mints the permit an answer still covering the call gets. */
  readonly approved: AuthorityDecisions["approved"];
  readonly approvals: ResumeApprovals;
  /** Whether the run's approval route is bound and reachable now (REQ-SEC-221's channel). */
  readonly channel: () => boolean;
  /** The run's committed `authority.grants.bound`, which a deny with no other record names. */
  readonly bound: RecordRef;
}

const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const canon = (v: unknown): string | undefined => {
  const c = canonicalize(v);
  return c.ok ? c.value : undefined;
};
type Ask = Extract<Decision, { readonly verdict: "ask" }>;

/** T13's `Revalidator` for one run, over its decision point and its approvals' committed records. */
export function createRevalidator(deps: RevalidatorDeps): Result<Revalidator, Refusal> {
  const a = deps?.approvals;
  if (
    !isObject(deps) ||
    typeof deps.point?.decide !== "function" ||
    typeof deps.approved !== "function" ||
    typeof deps.channel !== "function" ||
    typeof deps.bound?.hash !== "string" ||
    !isObject(a) ||
    ["recorded", "revalidate", "expire", "invalidate"].some(
      (k) => typeof (a as unknown as Record<string, unknown>)[k] !== "function",
    )
  ) {
    return err(
      refusal(
        "config_invalid",
        "the revalidator takes the run's decision point and approved decision, its approvals' resume slice, its channel and its bound record",
        ["deps"],
      ),
    );
  }
  const { clock } = ambient(deps);
  const deny = (
    code: string,
    record: RecordRef = deps.bound,
    kind: typeof DECIDED | typeof RESOLVED = DECIDED,
  ): Decision =>
    Object.freeze({
      verdict: "deny",
      reason: { code, schema: { ...AUTHORITY_EVENT_SCHEMAS[kind] } },
      record,
    }) as Decision;
  const unavailable = (r: Refusal): never => {
    // Nothing is settled on a fault: the caller's `decision_unavailable`, and the approval stays as recorded.
    throw new RefusedError("authority", r);
  };
  /** A committed resolution as the deny it is: its own code, naming its record. */
  const resolution = (r: NonNullable<RecordedApproval["resolved"]>): Decision =>
    deny((r.body as { readonly code?: string }).code ?? "approval_denied", r.record, RESOLVED);

  async function pending(
    r: Extract<RevalidationRequest["recorded"], { readonly kind: "pending-approval" }>,
    effect: ProposedEffect,
    context: DecisionContext,
    options: CallOptions | undefined,
    again = true,
  ): Promise<Decision> {
    const all = await deps.approvals.recorded(options);
    if (!all.ok) {
      return unavailable(all.error);
    }
    const x = all.value.find((y) => y.approval === r.approval);
    // REQ-POS-520: valid only against the request id the ledger recorded for this exact call.
    if (!x || canon(x.request.effect) !== canon(effect.effect)) {
      return deny("approval_unknown");
    }
    if (
      x.binding !== r.binding ||
      x.request.deadline !== r.deadline ||
      x.request.argsDigest !== effect.argsDigest
    ) {
      return deny("binding_changed");
    }
    if (x.resolved?.body.resolution === "approved") {
      // T58's revalidation set: the enforcement the answer was given under (its placement and freeze generations), then stage A's re-decision.
      const g = (x.resolved.body as { readonly generations?: DecisionContext["generation"] })
        .generations;
      if (
        canon([g?.placement, g?.scopeFreeze]) !==
        canon([context.generation?.placement, context.generation?.scopeFreeze])
      ) {
        return deny("enforcement_changed");
      }
      const v = await deps.approvals.revalidate(x.approval, effect, context, options);
      if (v.kind === "refused") {
        return deny(v.code);
      }
      if (v.decision.verdict === "permit") {
        return v.decision;
      }
      // The same ask, which the answer covers: the point mints its single-use permit, basis `revalidated`.
      const q = x.request;
      const d = deps.approved(effect, context, {
        id: x.approval,
        class: q.approvalClass,
        binding: x.binding,
        deadline: q.deadline,
        offeredScopes: q.offeredScopes,
        scopeKind: "once",
      });
      return d.verdict === "permit" ? d : deny("revalidation_failed");
    }
    if (x.resolved) {
      return resolution(x.resolved);
    }
    const settle = async (
      code: string,
      s: Promise<Result<SystemResolution, Refusal>>,
    ): Promise<Decision> => {
      const done = await s;
      if (!done.ok) {
        return unavailable(done.error);
      }
      // A resolution committed meanwhile is the approval's one resolution: answer from it.
      if (done.value.kind === "already-resolved") {
        return again
          ? pending(r, effect, context, options, false)
          : unavailable(
              refusal(
                "approval_contended",
                "the approval was resolved while this resume settled it",
                ["approval"],
              ),
            );
      }
      return deny(code, done.value.resolution.record, RESOLVED);
    };
    if (clock.now() >= Date.parse(x.request.deadline)) {
      return settle("approval_expired", deps.approvals.expire(x.approval, options));
    }
    // REQ-SEC-221: re-validated now; kept pending only as the same ask, before its deadline, attended and with a channel.
    const now = await deps.point.decide(effect, context, options);
    // A permit now answers nothing: the recorded request stays the obligation, pending or denied, never silently dropped.
    const same =
      now.verdict === "permit" ||
      (now.verdict === "ask" &&
        now.approval === x.approval &&
        RANK[now.class] <= RANK[x.request.approvalClass]);
    let channel: boolean;
    try {
      channel = deps.channel() === true;
    } catch {
      channel = false;
    }
    if (same && context.residency === "attached" && channel) {
      return Object.freeze({
        verdict: "ask",
        approval: x.approval,
        binding: x.binding,
        class: x.request.approvalClass,
        deadline: x.request.deadline,
      } as Ask);
    }
    return settle("resume_invalidated", deps.approvals.invalidate(x.approval, options));
  }

  const revalidator: Revalidator = {
    async revalidate(request, effect, context, options) {
      options?.signal?.throwIfAborted();
      if (
        !isObject(request) ||
        !PURPOSES.includes(request.purpose) ||
        !isObject(request.recorded)
      ) {
        return deny("invalid_params");
      }
      if (canon(request.effect) !== canon(effect?.effect)) {
        return deny("binding_changed");
      }
      const r = request.recorded;
      if (r.kind === "pending-approval") {
        return pending(r, effect, context, options);
      }
      if (r.kind === "permit") {
        // A recorded permit confers nothing: the call presented now must be the one it bound, and a current decision mints a new one.
        const was = r.authorization;
        const n = normalizeRequirements(
          Array.isArray(effect.requirements) ? effect.requirements : [null],
        );
        if (
          canon(was?.effect) !== canon(effect.effect) ||
          was.args !== effect.argsDigest ||
          "code" in n ||
          was.requirements !== n.digest ||
          canon(was.scope) !== canon(effect.effect.run.scope)
        ) {
          return deny("binding_changed");
        }
      } else if (r.kind !== "none") {
        return deny("invalid_params");
      }
      return deps.point.decide(effect, context, options);
    },
  };
  return ok(Object.freeze(revalidator));
}

/** What a resume did to the run's unanswered approvals (REQ-SEC-221). */
export interface ResumedApprovals {
  /** Kept pending, each as its recorded ask. */
  readonly pending: readonly string[];
  /** Turned into a typed system denial: `resume_invalidated`, `approval_expired`, or a current deny. */
  readonly denied: readonly { readonly approval: string; readonly code: string }[];
  /** Not re-validated, because no proposing step presents the effect now; nothing is recorded for them. */
  readonly unpresented: readonly string[];
}
/**
 * REQ-SEC-221 at resume over every unanswered approval of the run: each is re-validated through the
 * revalidator (purpose `resume`) as its proposing step presents the effect now, so it stays pending or
 * gets its typed denial. Answered approvals are left to their dispatch, which re-validates them then.
 */
export async function resumeApprovals(
  revalidator: Revalidator,
  approvals: Pick<ResumeApprovals, "recorded">,
  proposed: (effect: number) => ProposedEffect | undefined,
  context: DecisionContext,
  options?: CallOptions,
): Promise<Result<ResumedApprovals, Refusal>> {
  const all = await approvals.recorded(options);
  if (!all.ok) {
    return all;
  }
  const out = {
    pending: [] as string[],
    denied: [] as { approval: string; code: string }[],
    unpresented: [] as string[],
  };
  for (const x of all.value) {
    if (x.resolved) {
      continue;
    }
    const effect = proposed(x.request.effect.ordinal);
    if (!effect) {
      out.unpresented.push(x.approval);
      continue;
    }
    let d: Decision;
    try {
      d = await revalidator.revalidate(
        {
          purpose: "resume",
          effect: effect.effect,
          recorded: {
            kind: "pending-approval",
            approval: x.approval,
            binding: x.binding,
            deadline: x.request.deadline,
          },
        } as RevalidationRequest,
        effect,
        context,
        options,
      );
    } catch (e) {
      return err(
        (e as { refusal?: Refusal } | null)?.refusal ??
          refusal(
            "decision_unavailable",
            "an approval could not be re-validated; it stays as recorded",
            ["approvals", x.approval],
          ),
      );
    }
    if (d.verdict === "deny") {
      out.denied.push({ approval: x.approval, code: d.reason.code });
    } else {
      out.pending.push(x.approval);
    }
  }
  return ok(Object.freeze(out));
}
