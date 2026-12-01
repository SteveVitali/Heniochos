/**
 * Each composed run's decision context, and its approval mediator and revalidator (T94f deliverable 2;
 * ADR-307; D-T56-5, D-T55-6, D-T62-4, D-T63-3; REQ-SEC-605, REQ-SEC-607, REQ-RUN-624).
 * - `runContext` gives every decision its context, current at the call: `residency` and
 *   `approverEligibility` from authority's `mediationContext` over the run's selected mediation, and the
 *   principal, generations, clock instant, policy and budget account from the run itself. The decision
 *   point's `current` and the validator take the same provider, so no re-decision reuses a context.
 * - `runApprovals` builds the run's `createApprovalMediator` and `createRevalidator` over the run's
 *   writer, handed over at the start or at a takeover. Only the mediator holds the writer for stage A,
 *   and the revalidator is the run's effect gate's. Its principal boundary is the host's `LocalIdentity`
 *   behind the engine's closed-session check (T94h; ADR-311), so a listing takes the principal's own
 *   credential; until T94j binds the approval waits, nothing is pending, so the approval plane fails closed.
 */
import {
  type AccountRef,
  type Digest,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  Revalidator,
} from "@heniochos/contracts/authority";
import type { LedgerReader, RunWriter } from "@heniochos/contracts/run";
import {
  ADMISSION_SCHEMAS,
  type ApprovalMediator,
  type ApprovalRoute,
  type AuthorityDecisions,
  type LocalIdentity,
  type ModeRequest,
  type RunAuthority,
  createApprovalMediator,
  createRevalidator,
  mediationContext,
} from "@heniochos/authority";
import { approvalWait } from "@heniochos/ledger";

/** What a run's decision context is read from, each current at the call. */
export interface RunContextInputs {
  readonly principal: string;
  readonly mode: Pick<ModeRequest, "mediation">;
  readonly authority: () => RunAuthority | undefined;
  readonly writer: () => RunWriter | undefined;
  readonly account: AccountRef;
  readonly storeEpoch: number;
  readonly now: () => number;
}
/** The run's decision context provider (`DecisionInputs.context`), or the mediation's refusal at the start. */
export type RunContext = (run: RunRef, effect?: ProposedEffect) => DecisionContext;

export function runContext(inputs: RunContextInputs): Result<RunContext, Refusal> {
  const mediation = mediationContext(
    inputs.mode.mediation as Parameters<typeof mediationContext>[0],
  );
  if (!mediation.ok) {
    return mediation;
  }
  return ok((run) => {
    const view = inputs.authority()?.view();
    const writer = inputs.writer();
    return {
      run,
      principal: inputs.principal,
      ...mediation.value,
      generation: {
        storeEpoch: inputs.storeEpoch,
        session: 1,
        placement: 1,
        principalPolicy: 1,
        grants: view?.version ?? 1,
        writer: writer?.fence.fence ?? 1,
        scopeFreeze: 0,
      },
      // The run's grant set, named by its digest under the bound record's schema.
      policy: {
        schema: { ...ADMISSION_SCHEMAS["authority.grants.bound"] },
        digest: (view?.digest ?? `sha256:${"0".repeat(64)}`) as Digest,
      },
      evaluatedAt: new Date(inputs.now()).toISOString(),
      budgetAccount: inputs.account,
      taintFacts: [],
    } as unknown as DecisionContext;
  });
}

/** The run's approval mediator and revalidator, over its handed writer. */
export interface RunApprovals {
  readonly mediator: ApprovalMediator;
  readonly revalidator: Revalidator;
  /** The run's approval route, current at the call: the engine's eligibility check reads it (T57's rule). */
  readonly route: () => ApprovalRoute;
}
export interface RunApprovalsInputs {
  readonly run: RunRef;
  /** The run's writer, handed to the mediator only (stage A's sink). */
  readonly writer: RunWriter;
  readonly reader: LedgerReader;
  readonly point: DecisionPoint;
  readonly approved: AuthorityDecisions["approved"];
  readonly authority: RunAuthority;
  readonly context: RunContext;
  readonly principal: string;
  /** Whether the run's approval route is bound and reachable; none at C0 until T94j. */
  readonly channel?: () => boolean;
  /** The principal boundary: the host's `LocalIdentity` (T31) behind the engine's closed-session check; without it, no credential authenticates. */
  readonly identity?: Pick<LocalIdentity, "authorize">;
}
const NOBODY: Pick<LocalIdentity, "authorize"> = {
  authorize: () => err(refusal("not_authenticated", "no principal boundary is bound to this run")),
};

/** One builder for every run's mediator and revalidator (ADR-307): at the start's `opened` and at a takeover. */
export function runApprovals(inputs: RunApprovalsInputs): Result<RunApprovals, Refusal> {
  const { run } = inputs;
  const channel = inputs.channel ?? (() => false);
  const current = () => inputs.context(run);
  const route = (): ApprovalRoute => ({
    principal: inputs.principal,
    eligibility: current().approverEligibility,
  });
  const mediator = createApprovalMediator({
    run,
    sink: inputs.writer,
    reader: inputs.reader,
    route: route(),
    point: inputs.point,
    current,
    wait: approvalWait,
    identity: inputs.identity ?? NOBODY,
    proposed: () => undefined,
    channel,
  });
  if (!mediator.ok) {
    return mediator;
  }
  const revalidator = createRevalidator({
    point: inputs.point,
    approved: inputs.approved,
    approvals: mediator.value.resume,
    channel,
    bound: inputs.authority.bound as RecordRef,
  });
  return revalidator.ok
    ? ok({ mediator: mediator.value, revalidator: revalidator.value, route })
    : revalidator;
}
