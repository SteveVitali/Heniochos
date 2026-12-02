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
 *   credential.
 * - T94j (ADR-317) binds the mediator's other deps: `proposed` (each begun call as its proposing step
 *   presents it), `channel` (an approval route serving the run), `uncertainty`, `enforcement` and
 *   `wake`; stages B and C (`createApprovalContinuation`) over the scope's journal, whose `lookup` is the
 *   mediator's `issuance` and whose approver is the mediator's; and policy authoring.
 */
import {
  type AccountRef,
  type CallOptions,
  type Clock,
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
import type { LedgerReader, RunWriter, ScopeJournal } from "@heniochos/contracts/run";
import {
  ADMISSION_SCHEMAS,
  type ApprovalContinuationStage,
  type ApprovalMediator,
  type ApprovalRoute,
  type AuthorityDecisions,
  type LocalIdentity,
  type ModeRequest,
  type PolicyAuthoring,
  type RunAuthority,
  type UseDispatch,
  createApprovalContinuation,
  createApprovalMediator,
  createPolicyAuthoring,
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
  /** Stages B and C (T94j; ADR-317), when the run binds its continuation. */
  readonly continuation?: ApprovalContinuationStage;
  /** Policy authoring over the run's bound digests (T94j; ADR-317), when the run binds it. */
  readonly authoring?: PolicyAuthoring;
  /** The run's authority, which the stages read and a revocation changes. */
  readonly authority: RunAuthority;
}
/** What a run's stages B and C are built over (T94j; ADR-317). */
export interface RunContinuationInputs {
  readonly journal: ScopeJournal;
  /** The run's decision point, its drafts, guard and approved decision. */
  readonly decisions: AuthorityDecisions;
  /** A standing grant's lifetime, from the run's envelope. */
  readonly standingTtlMs: number;
  /** The gate's dispatch of one use with its stage-C hook, over the effect's ticket. */
  readonly dispatch: UseDispatch;
}
/** The digests policy authoring binds a preview to (T94j; ADR-317), each current at the call. */
export interface RunAuthoringInputs {
  readonly workspace: () => Digest;
  readonly fidelity: () => Digest;
}
/** A policy write at C0: the host's policy files are its home, and the composition writes none (REC.2). */
const POLICY_WRITE = () =>
  Promise.resolve(
    err(
      refusal(
        "feature_unavailable",
        "a policy write goes to the host's operator or user policy file, which the C0 composition does not write",
        ["authoring", "commit"],
      ),
    ),
  );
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
  /** Whether an approval route serves the run now (T94j; ADR-317): the engine's approval methods over the run it holds; none by default. */
  readonly channel?: () => boolean;
  /** The principal boundary: the host's `LocalIdentity` (T31) behind the engine's closed-session check; without it, no credential authenticates. */
  readonly identity?: Pick<LocalIdentity, "authorize">;
  /** The effect at a gate ordinal as its durable proposing step presents it (T94j; ADR-317): the tool's intent. */
  readonly proposed?: (effect: number) => ProposedEffect | undefined;
  /** The run's clock, injected with the kernel's timer (T94j; ADR-316): the deadline's and the answer's instant. */
  readonly clock?: Clock;
  /** The run's recorded clock-uncertainty interval now, in milliseconds (T94j; ADR-317); 0 when none is recorded. */
  readonly uncertainty?: () => number;
  /** Whether an effect's enforcement is available now: its placement's admitted probe (T94j; ADR-317). */
  readonly enforcement?: (effect: number) => boolean;
  /** The store's commit notification for the run's stream: `watch`'s wake-up hint, never an answer (T94j; ADR-317). */
  readonly wake?: (options?: CallOptions) => Promise<void>;
  /** Stages B and C, over the scope's journal and the run's gate (T94j; ADR-317). */
  readonly continuation?: RunContinuationInputs;
  /** Policy authoring's bound digests (T94j; ADR-317). */
  readonly authoring?: RunAuthoringInputs;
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
  // Stage B's lookup is the mediator's `issuance`; the continuation, built after the mediator over its
  // approver, answers it.
  let continuation: ApprovalContinuationStage | undefined;
  const mediator = createApprovalMediator({
    run,
    sink: inputs.writer,
    reader: inputs.reader,
    route: route(),
    point: inputs.point,
    current,
    wait: approvalWait,
    identity: inputs.identity ?? NOBODY,
    proposed: inputs.proposed ?? (() => undefined),
    channel,
    ...(inputs.continuation
      ? {
          issuance: {
            lookup: (key, options) =>
              (continuation as ApprovalContinuationStage).lookup(key, options),
          },
        }
      : {}),
    ...(inputs.uncertainty ? { uncertainty: inputs.uncertainty } : {}),
    ...(inputs.enforcement ? { enforcement: inputs.enforcement } : {}),
    ...(inputs.wake ? { wake: inputs.wake } : {}),
    ...(inputs.clock ? { clock: inputs.clock } : {}),
  });
  if (!mediator.ok) {
    return mediator;
  }
  if (inputs.continuation) {
    const c = inputs.continuation;
    // Stages B and C seal a permit with its context's `policy` (worker ruling 3 for T94j; ADR-317):
    // here the run's admitted grant set, its `authority.grants.bound` record, so B's own mint of a
    // `run` or `standing` grant does not invalidate the permit it seals. C's current re-decision still
    // reads the grants now, so a revocation or narrowing between B and C is refused there.
    const sealed = (): DecisionContext =>
      ({
        ...current(),
        policy: {
          schema: { ...ADMISSION_SCHEMAS["authority.grants.bound"] },
          digest: inputs.authority.bound.hash,
        },
      }) as unknown as DecisionContext;
    const built = createApprovalContinuation(
      { standingTtlMs: c.standingTtlMs },
      {
        run,
        route: route(),
        reader: inputs.reader,
        journal: c.journal,
        authority: () => inputs.authority,
        decisions: c.decisions,
        approver: (operation) => mediator.value.approver(operation),
        current: sealed,
        proposed: inputs.proposed ?? (() => undefined),
        dispatch: c.dispatch,
        ...(inputs.clock ? { clock: inputs.clock } : {}),
      },
    );
    if (!built.ok) {
      return built;
    }
    continuation = built.value;
  }
  const authoring = inputs.authoring
    ? createPolicyAuthoring({ ...inputs.authoring, commit: POLICY_WRITE })
    : undefined;
  if (authoring && !authoring.ok) {
    return authoring;
  }
  const revalidator = createRevalidator({
    point: inputs.point,
    approved: inputs.approved,
    approvals: mediator.value.resume,
    channel,
    bound: inputs.authority.bound as RecordRef,
    ...(inputs.clock ? { clock: inputs.clock } : {}),
  });
  return revalidator.ok
    ? ok({
        mediator: mediator.value,
        revalidator: revalidator.value,
        route,
        authority: inputs.authority,
        ...(continuation ? { continuation } : {}),
        ...(authoring?.ok ? { authoring: authoring.value } : {}),
      })
    : revalidator;
}
