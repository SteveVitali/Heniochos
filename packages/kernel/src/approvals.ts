/**
 * Approvals as resources in the engine (spec §9.6 REQ-DX-210, REQ-POS-412; U4 §3.3's ApprovalsApi;
 * SD-119): `approvals/list` and `approvals/answer` over each run's T62 `ApprovalMediator`, the one
 * holder of the run's answer handle. The engine decides nothing about an approval: the mediator
 * authorizes the principal's own credential again, and its stage A (T57) checks the answer's
 * binding digest, its eligibility and its class, so a sandbox-widening approval is approvable only
 * by an interactive principal, in the authority service, with the decider kind on the resolution.
 * Each listed approval carries `eligible` for the asking principal. The engine sends no
 * server-initiated request: a client lists, watches (`approvals/watch`, through the streams) or
 * answers.
 */
import {
  type CallOptions,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RequestCommitment,
  type Result,
  type RunRef,
  type StoreScope,
  refusal,
} from "@heniochos/contracts";
import type {
  AnswerCallResult,
  ApprovalView,
  AuthenticatedSubmission,
} from "@heniochos/contracts/authority";
import type {
  EngineCall,
  EngineHandled,
  EngineHandler,
  EnginePrincipal,
} from "@heniochos/contracts/engine";
import type { OperationRef } from "@heniochos/contracts/run";
import { accepted, refused, value } from "./methods.js";

const PART = "kernel";

/** The two members of T62's `ApprovalMediator` the engine calls, each with the principal's credential. */
export interface ApprovalMediatorPort {
  list(
    credential: unknown,
    options?: CallOptions,
  ): Promise<Result<readonly ApprovalView[], Refusal>>;
  answer(
    credential: unknown,
    operation: string,
    submission: AuthenticatedSubmission,
    options?: CallOptions,
  ): Promise<Result<AnswerCallResult, Refusal>>;
}
/** One run's approvals: its mediator, and the eligibility of a principal to approve one (T57's rule). */
export interface RunApprovals {
  readonly mediator: ApprovalMediatorPort;
  /** Whether `principal` may answer approve, by the approval's class and route (`eligibleAnswer`). */
  eligible(view: ApprovalView, principal: EnginePrincipal): boolean;
}
export interface ApprovalMethodDeps {
  readonly store: StoreScope;
  /** The runs whose approvals the principal sees (T94 binds the listing). */
  runs(principal: EnginePrincipal, options?: CallOptions): Promise<readonly RunRef[]>;
  /** The run's approvals, when the run has a mediator here. */
  approvals(run: RunRef): RunApprovals | undefined;
  /** The principal's own credential, as the router authorized it (`credentialed`). */
  credential(principal: EnginePrincipal): unknown;
}
/** A listed approval: T62's view, and whether this principal may approve it now. */
export type EligibleView = ApprovalView & { readonly eligible: boolean };
export interface ApprovalMethods {
  readonly methods: Readonly<Record<"approvals/list" | "approvals/answer", EngineHandler>>;
  /** One run's approvals as `principal` sees them, each with `eligible`; for the streams' push. */
  views(
    principal: EnginePrincipal,
    run: RunRef,
    options?: CallOptions,
  ): Promise<Result<readonly EligibleView[], Refusal>>;
}

/** The record a committed answer resolved the approval with. */
const resolutionOf = (r: Extract<AnswerCallResult, { kind: "committed" }>): RecordRef =>
  r.receipt.result === "approved"
    ? r.receipt.winner.answerReceipt.record
    : r.receipt.committed.record;
/** A submission's v4 refusal reason as a snake_case refusal code (`answer-binding-mismatch`). */
const codeOf = (reason: { readonly code: string } | string) =>
  (typeof reason === "string" ? reason : reason.code).replaceAll("-", "_");

/** Creates the approval handlers over each run's mediator, as the principal's own credential. */
export function approvalMethods(deps: ApprovalMethodDeps): ApprovalMethods {
  async function views(principal: EnginePrincipal, run: RunRef, options?: CallOptions) {
    const own = deps.approvals(run);
    if (!own) {
      return { ok: true, value: [] } as const;
    }
    const listed = await own.mediator.list(deps.credential(principal), options);
    if (!listed.ok) {
      return listed;
    }
    const out = listed.value.map((v) => ({
      ...v,
      eligible: v.state === "pending" && v.controls.approve && own.eligible(v, principal),
    }));
    return { ok: true, value: out } as const;
  }
  /** Every run's views for the call's principal; a refused listing refuses the call. */
  async function all(call: EngineCall, options?: CallOptions) {
    const principal = call.principal as EnginePrincipal;
    const only = (call.params as { run?: RunRef }).run;
    const runs = only ? [only] : await deps.runs(principal, options);
    const out: { readonly run: RunRef; readonly view: EligibleView }[] = [];
    for (const run of runs) {
      const v = await views(principal, run, options);
      if (!v.ok) {
        return v;
      }
      out.push(...v.value.map((view) => ({ run, view })));
    }
    return { ok: true, value: out } as const;
  }

  async function answer(call: EngineCall, options?: CallOptions): Promise<EngineHandled> {
    const p = call.params as {
      approval: string;
      binding: `sha256:${string}`;
      answer: "approve" | "deny";
      scope?: "once" | "run" | "standing";
    };
    const { principal, operation, request } = call as Required<EngineCall>;
    const listed = await all(call, options);
    if (!listed.ok) {
      const isFault = listed.error.code === "ledger_unavailable";
      return { kind: isFault ? "unavailable" : "refused", refusal: listed.error };
    }
    const found = listed.value.find((x) => x.view.approval === p.approval);
    const own = found ? deps.approvals(found.run) : undefined;
    if (!own) {
      return refused("not_found", "no approval visible to the principal has this id", ["approval"]);
    }
    const submission = {
      approval: { scope: deps.store, id: p.approval },
      binding: p.binding,
      request: request as RequestCommitment,
      choice: { approve: p.answer === "approve", scope: p.scope ?? "once" },
    } as unknown as AuthenticatedSubmission;
    const credential = deps.credential(principal);
    const id = (operation as OperationRef).id;
    const r = await own.mediator.answer(credential, id, submission, options);
    if (!r.ok) {
      return { kind: "refused", refusal: r.error };
    }
    switch (r.value.kind) {
      case "committed":
        return accepted(resolutionOf(r.value), { result: r.value.receipt.result });
      case "already-resolved":
        return refused("already_resolved", "the approval was resolved by an earlier answer");
      case "submission-refused":
        return refused(codeOf(r.value.reason), "the authority service refused the answer");
      case "unavailable":
        return {
          kind: "unavailable",
          refusal: refusal(codeOf(r.value.reason), "the approval cannot be answered now"),
        };
    }
  }

  return Object.freeze({
    methods: Object.freeze({
      async "approvals/list"(call: EngineCall, options?: CallOptions) {
        const listed = await all(call, options);
        if (!listed.ok) {
          // A refused credential is the boundary's refusal; a failed read is a fault.
          if (listed.error.code === "ledger_unavailable") {
            throw new RefusedError(PART, listed.error);
          }
          return { kind: "refused", refusal: listed.error } as EngineHandled;
        }
        return value({ approvals: listed.value.map((x) => x.view) });
      },
      "approvals/answer": answer,
    }),
    views,
  });
}
