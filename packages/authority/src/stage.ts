/**
 * Approval stage A (SD-117; REQ-ARCH-119, -1403, REQ-HST-218, REQ-RUN-625, REQ-SEC-217 to -219, -610 to
 * -612; spec §8.1 and SR-08; the adopted v4 contract's A; ADR-208). One run's approvals, folded from its
 * committed record alone: an `ask` decided by the decision point commits its intent, its decision and its
 * `authority.approval.requested` in one group, and from then on the approval is pending and the run
 * awaits a decision. `answer` and `lookupAnswer` are `ApprovalContinuation`'s stage-A calls.
 *
 * - **One guarded state.** Every answer, expiry and cancellation runs on one serial queue over the run's
 *   committed record, so the first valid committed answer resolves the approval and every later one gets
 *   `already-resolved` (REQ-SEC-611, REQ-RUN-625). A refused submission commits nothing and consumes
 *   nothing; the approval stays pending and answerable.
 * - **The answer-stage refusal.** A submission is refused, as `submission-refused`, with one of SR-08's
 *   `SUBMISSION_REFUSALS`: a mismatched binding digest is `answer-binding-mismatch`, never the use-stage
 *   `binding-mismatch` (REQ-ARCH-1403).
 * - **Clocks.** The approval's original deadline is compared with the authoritative clock at
 *   processing, never a sender's timestamp: at or after it no answer wins, and the expiry is recorded as
 *   a typed system denial. The resolution records its processing instant beside the original deadline.
 * - **Operations.** A retry of a committed operation with the same request commitment is answered with
 *   its original receipt, rebuilt from the record, before any current mutable check; the same id with
 *   another request is `operation-conflict`. A receipt is read only under current rights (REQ-SEC-612).
 * - **Current authority stays separate.** An approved answer is never permission to send:
 *   `revalidate` re-decides the effect through the decision point against the grants current at that
 *   moment, and a revocation or forbid in between still denies (REQ-SEC-219). It is a separate call from
 *   `lookupAnswer`'s receipt re-access (REQ-HST-218). Issuance and use are stages B and C.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type ImmutableRef,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  ambient,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  APPROVAL_REVISION,
  APPROVAL_SCOPES,
  type AnswerCallResult,
  type AnswerReceipt,
  type ApprovalContinuation,
  type ApprovalRequested,
  type ApprovalResolved,
  type AuthenticatedSubmission,
  type Decision,
  type DecisionContext,
  type DecisionPoint,
  type EffectBinding,
  type ProposedEffect,
  type ScopedLookup,
  type Selection,
  type SubmissionRefusal,
  type SYSTEM_DECIDERS,
} from "@heniochos/contracts/authority";
import type {
  EventSink,
  LedgerReader,
  OperationRef,
  TURN_OUTCOMES,
  WaitRecord,
} from "@heniochos/contracts/run";
import { type ApprovalRoute, type Approver, approvalBinding, eligibleAnswer } from "./approval.js";
import { AUTHORITY_EVENT_SCHEMAS, approvalResolvedDraft, currentRevision } from "./kinds.js";
import { resolvePresence } from "./presence.js";

const REQUESTED = "authority.approval.requested";
const RESOLVED = "authority.approval.resolved";
const DECIDED = "authority.decision.recorded";
const INTENDED = "effects.effect.intended";
const KINDS = [INTENDED, DECIDED, REQUESTED, RESOLVED];
/** The committed schema a `submission-refused` reason names; a test holds it equal to its file. */
export const SUBMISSION_REFUSAL_SCHEMA = Object.freeze({
  id: "heniochos/approval-continuation/submission-refusal@1",
  digest: "sha256:e395d10d65f6930037947790e31b3292f59042f0786003b6984f8682a7fec2db",
} as const);
/** The typed denial each system resolution records. */
const SYSTEM_CODES = Object.freeze({
  deadline: "approval_expired",
  "resume-invalidated": "resume_invalidated",
  cancelled: "cancelled",
  "run-terminal": "run_ended",
} as const);
const CLASS_RANK = { routine: 0, principal: 1, "human-interactive": 2 } as const;
const why = (code: string) => ({ code, schema: { ...AUTHORITY_EVENT_SCHEMAS[RESOLVED] } });

export type SystemDecider = (typeof SYSTEM_DECIDERS)[number];
/** A reference to one committed resolution. */
export type ApprovalResolution = { readonly kind: typeof RESOLVED; readonly record: RecordRef };
/** A system resolution's outcome: committed now, or the approval already had its one resolution. */
export type SystemResolution = {
  readonly kind: "committed" | "already-resolved";
  readonly resolution: ApprovalResolution;
};
/** An approved answer re-decided against current grants: `revalidated` with the current decision, or `refused` with why. */
export type Revalidation =
  | { readonly kind: "revalidated"; readonly decision: Decision }
  | { readonly kind: "refused"; readonly code: string; readonly decision?: Decision };
/** Builds the wait a pending approval leaves on the run from its committed request (`ledger`'s `approvalWait`, injected). */
export type ApprovalWait = (request: EventEnvelope, id: string) => Result<WaitRecord, Refusal>;
/** One pending approval and the wait it leaves: the fields REQ-SEC-217 lists, its binding and its deadline. */
export interface PendingApproval {
  readonly approval: string;
  readonly request: ApprovalRequested;
  readonly binding: Digest;
  readonly wait: WaitRecord;
}
export interface ApprovalStageDeps extends AmbientDeps {
  /** The run whose approvals these are. */
  readonly run: RunRef;
  /** The run's writer: every resolution commits through it. */
  readonly sink: EventSink;
  /** The run's committed record, which the state is folded from after any process loss. */
  readonly reader: LedgerReader;
  /** The run's designated principal and approver eligibility, which each binding covers. */
  readonly route: ApprovalRoute;
  /** The trusted mediator's authentication of an operation's principal, now; undefined when it holds no current rights. */
  readonly approver: (operation: OperationRef) => Approver | undefined;
  /** The decision point a re-validation decides through, against the grants current at that moment. */
  readonly point: DecisionPoint;
  /** The current decision context: the policy and generations an answer is accepted under. */
  readonly current: () => DecisionContext;
  readonly wait: ApprovalWait;
}
export interface ApprovalStage extends Pick<ApprovalContinuation, "answer" | "lookupAnswer"> {
  /** The run's pending approvals, each with its wait (REQ-SEC-217). */
  pending(options?: CallOptions): Promise<Result<readonly PendingApproval[], Refusal>>;
  /** `awaiting_decision` while any approval is pending (REQ-ARCH-119); nothing otherwise. */
  outcome(
    options?: CallOptions,
  ): Promise<
    Result<Extract<(typeof TURN_OUTCOMES)[number], "awaiting_decision"> | undefined, Refusal>
  >;
  /** Records the deadline's typed denial once the authoritative clock reaches it; `not_due` before. */
  expire(approval: string, options?: CallOptions): Promise<Result<SystemResolution, Refusal>>;
  /** Records a cancellation, a run's end or an invalidating resume as the approval's typed system denial. */
  cancel(
    approval: string,
    decider: Exclude<SystemDecider, "deadline">,
    options?: CallOptions,
  ): Promise<Result<SystemResolution, Refusal>>;
  /** Re-decides an approved effect against current grants; appends nothing (REQ-SEC-219). */
  revalidate(
    approval: string,
    effect: ProposedEffect,
    context: DecisionContext,
    options?: CallOptions,
  ): Promise<Revalidation>;
}

/** A committed request and its resolution, as a receipt is rebuilt from them. */
export interface AnsweredApproval {
  readonly approval: string;
  readonly envelope: EventEnvelope;
  readonly request: ApprovalRequested;
  readonly resolved?: { readonly body: ApprovalResolved; readonly record: RecordRef };
}
/** One approval as the fold knows it. */
interface Entry {
  readonly approval: string;
  readonly envelope: EventEnvelope;
  readonly request: ApprovalRequested;
  readonly requested: RecordRef;
  resolved?: { readonly body: ApprovalResolved; readonly record: RecordRef };
}
type Answered = Extract<ApprovalResolved, { readonly operation: OperationRef }>;
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const canon = (v: unknown): string | undefined => {
  const c = canonicalize(v);
  return c.ok ? c.value : undefined;
};
const sure = (v: unknown): Digest => {
  const d = digest(v);
  if (!d.ok) {
    throw new Error(d.error.reason);
  }
  return d.value;
};
const refOf = (e: EventEnvelope): RecordRef =>
  ({ stream: e.stream, seq: e.seq, hash: e.hash }) as unknown as RecordRef;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const KEYED = /^hmac-sha256:[0-9a-f]{64}$/u;
/** A submission's members, as `heniochos/approval-continuation/authenticated-submission@1` closes them. */
function wellFormed(s: unknown): s is AuthenticatedSubmission {
  if (
    !isObject(s) ||
    !isObject(s.approval) ||
    !isObject(s.request) ||
    !isObject(s.choice) ||
    typeof s.binding !== "string" ||
    !DIGEST.test(s.binding)
  ) {
    return false;
  }
  const r = s.request;
  const c = s.choice;
  return (
    r.domain === "scoped-request@1" &&
    isObject(r.scope) &&
    Number.isSafeInteger(r.epoch) &&
    typeof r.digest === "string" &&
    KEYED.test(r.digest) &&
    typeof s.approval.id === "string" &&
    typeof c.approve === "boolean" &&
    (APPROVAL_SCOPES as readonly unknown[]).includes(c.scope)
  );
}

/**
 * The original v4 receipt of a committed answer, rebuilt from its records alone (approval-contract.md:64–71):
 * the request and its resolution, the decision's effect class and the intent. Stages B and C build their
 * views on its winner (T58).
 */
export function answerReceiptFrom(
  run: RunRef,
  a: AnsweredApproval,
  d: { readonly effectClass: EffectBinding["effectClass"] } | undefined,
  intent: EventEnvelope | undefined,
): AnswerReceipt | undefined {
  const b = a.resolved?.body as Answered | undefined;
  if (!b || !d || !intent || !a.resolved) {
    return undefined;
  }
  const r = a.request;
  const q = (id: string) => ({ scope: run.scope, id });
  const target = {
    effect: r.effect,
    intent: { kind: INTENDED, record: refOf(intent) },
    attempt: 1,
    args: r.argsDigest,
    requirements: r.requirementDigest,
    requirementsRef: r.requirements,
    effectClass: d.effectClass,
    dispatchScope: { kind: "initial", round: 0 },
  } as unknown as EffectBinding;
  const eligibility: ImmutableRef = {
    schema: { ...AUTHORITY_EVENT_SCHEMAS[RESOLVED] },
    digest: sure({ class: b.class, decider: b.decider }),
  } as ImmutableRef;
  // C0 consumes no presence: an approval records `not-required` (T31's resolvePresence), and a valid deny consumes none either.
  const presence =
    b.resolution === "denied"
      ? ok({ kind: "not-required", eligibility })
      : resolvePresence({ approvalClass: b.class, eligibility });
  if (!presence.ok) {
    return undefined;
  }
  const committed = { kind: RESOLVED, record: a.resolved.record };
  if (b.resolution === "denied") {
    return {
      schema: APPROVAL_REVISION,
      result: "denied",
      approval: q(b.approval),
      answer: q(b.answerId),
      operation: b.operation,
      request: b.request,
      binding: b.bindingDigest,
      target,
      decider: { schema: { ...AUTHORITY_EVENT_SCHEMAS[RESOLVED] }, digest: sure(b.decider) },
      presence: presence.value,
      denial: why(b.code),
      committed,
    } as unknown as AnswerReceipt;
  }
  const reqs = r.requirements;
  const tool = {
    schema: intent.schema,
    digest: sure((intent.payload as { tool?: unknown } | null)?.tool ?? null),
  };
  const selection = (b.scope === "once"
    ? { kind: "once", exact: target, scope: reqs }
    : b.scope === "run"
      ? { kind: "run", run: r.effect.run, scope: reqs, offeredPattern: reqs }
      : {
          kind: "standing",
          principal: q(b.decider.id),
          toolIdentity: tool,
          pattern: reqs,
          scope: reqs,
          offeredPattern: reqs,
        }) as unknown as Selection;
  const winner = {
    approval: q(b.approval),
    answer: q(b.answerId),
    operation: b.operation,
    request: b.request,
    answerReceipt: committed,
    binding: b.bindingDigest,
    originTarget: target,
    preview: r.preview,
    previewDigest: r.preview.digest,
    askEnvelope: { schema: a.envelope.schema, digest: sure(r) },
    selection,
    principal: q(b.decider.id),
    eligibility,
    presence: presence.value,
    policy: b.policy,
    fidelity: { schema: intent.schema, digest: sure(intent.evidence) },
    generations: b.generations,
    deadline: b.deadline,
    wonAt: b.processedAt,
  };
  return {
    schema: APPROVAL_REVISION,
    result: "approved",
    winner,
    issuance: { approval: q(b.approval), winningAnswer: q(b.answerId), ordinal: 1 },
    initialIssuance: "pending",
  } as unknown as AnswerReceipt;
}

/** One run's approval stage A over its committed record. */
export function createApprovalStage(deps: ApprovalStageDeps): Result<ApprovalStage, Refusal> {
  const need = ["sink", "reader", "point"] as const;
  if (
    !isObject(deps?.run) ||
    !isObject(deps.route) ||
    typeof deps.approver !== "function" ||
    typeof deps.current !== "function" ||
    typeof deps.wait !== "function" ||
    need.some((k) => !isObject(deps[k]))
  ) {
    return err(
      refusal(
        "config_invalid",
        "the stage takes the run, its writer and reader, its route, the mediator's approver check, the decision point, the current context and the wait builder",
        ["deps"],
      ),
    );
  }
  const { clock } = ambient(deps);
  const run = deps.run;
  const store = canon(run.scope);
  const approvals = new Map<string, Entry>();
  const operations = new Map<string, Entry>();
  const decided = new Map<
    string,
    {
      readonly binding: Digest;
      readonly effectClass: EffectBinding["effectClass"];
      readonly weaken: boolean;
    }
  >();
  const intents = new Map<number, EventEnvelope>();
  // REQ-ARCH-815: approvals and operations whose records are at another contract revision; never folded into current authority.
  const priorRevision = new Set<string>();
  const priorOps = new Set<string>();
  let seen = 0;
  let tail: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = tail.then(fn, fn);
    tail = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };
  const opKey = (o: OperationRef) =>
    canon({ scope: o?.scope, principal: o?.principal, id: o?.id }) as string;
  const refused = (operation: OperationRef, value: SubmissionRefusal): AnswerCallResult =>
    ({
      kind: "submission-refused",
      operation,
      reason: { code: value, schema: { ...SUBMISSION_REFUSAL_SCHEMA } },
    }) as AnswerCallResult;
  const resolutionOf = (e: Entry): ApprovalResolution => ({
    kind: RESOLVED,
    record: (e.resolved as NonNullable<Entry["resolved"]>).record,
  });

  function fold(e: EventEnvelope): void {
    const p = e.payload as Record<string, unknown> | null;
    if (!currentRevision(e)) {
      const id = isObject(p?.approval) ? p.approval.id : p?.approval;
      if (typeof id === "string") {
        priorRevision.add(id);
      }
      if (isObject(p?.operation)) {
        priorOps.add(opKey(p.operation as unknown as OperationRef));
      }
      return;
    }
    if (e.kind === INTENDED && e.scope.effect !== undefined) {
      intents.set(e.scope.effect, e);
    } else if (e.kind === DECIDED && p?.subject === "effect" && isObject(p.approval)) {
      decided.set(p.approval.id as string, {
        binding: p.approval.binding as Digest,
        effectClass: p.effectClass as EffectBinding["effectClass"],
        weaken: Array.isArray(p.kinds) && p.kinds.includes("sandbox.weaken"),
      });
    } else if (
      e.kind === REQUESTED &&
      typeof p?.approval === "string" &&
      !approvals.has(p.approval)
    ) {
      approvals.set(p.approval, {
        approval: p.approval,
        envelope: e,
        request: p as unknown as ApprovalRequested,
        requested: refOf(e),
      });
    } else if (e.kind === RESOLVED && typeof p?.approval === "string") {
      const a = approvals.get(p.approval);
      // The first committed resolution is the approval's one resolution; a re-read of one already applied is the same record.
      if (!a || a.resolved) {
        return;
      }
      a.resolved = { body: p as unknown as ApprovalResolved, record: refOf(e) };
      if (isObject(p.operation)) {
        operations.set(opKey(p.operation as unknown as OperationRef), a);
      }
    }
  }
  async function refresh(options?: CallOptions): Promise<void> {
    for await (const e of deps.reader.events(run, {
      ...options,
      after: seen as never,
      kinds: KINDS,
    })) {
      fold(e);
      seen = e.seq;
    }
  }
  /** The fold brought up to the record's head; an unreadable record refuses rather than answering from a stale state. */
  async function load(options?: CallOptions): Promise<Result<void, Refusal>> {
    try {
      await refresh(options);
      return ok(undefined);
    } catch {
      return err(refusal("ledger_unavailable", "the run's record could not be read", ["reader"]));
    }
  }
  /** The binding digest of the request's own recorded fields over this run's route (SD-117). */
  function recompute(a: Entry): Digest | undefined {
    const r = a.request;
    const b = approvalBinding({
      approval: a.approval,
      run: r.effect.run as RunRef,
      effect: r.effect.ordinal,
      argsDigest: r.argsDigest,
      requirementDigest: r.requirementDigest,
      preview: r.preview as ContentRef,
      approvalClass: r.approvalClass,
      offeredScopes: r.offeredScopes,
      route: deps.route,
      deadline: r.deadline,
    });
    return b.ok ? b.value : undefined;
  }
  /** The recorded binding, when it equals the recomputation; otherwise the approval cannot be answered. */
  function bindingOf(a: Entry): Digest | undefined {
    const d = decided.get(a.approval);
    return d && d.binding === recompute(a) ? d.binding : undefined;
  }
  async function commit(
    a: Entry,
    body: ApprovalResolved,
    options?: CallOptions,
  ): Promise<Result<RecordRef, string>> {
    try {
      const r = await deps.sink.append([approvalResolvedDraft(body)], options);
      const record = {
        stream: { kind: "run", ref: run },
        seq: r.last,
        hash: r.head.hash,
      } as unknown as RecordRef;
      a.resolved = { body, record };
      if ("operation" in body) {
        operations.set(opKey(body.operation), a);
      }
      return ok(record);
    } catch (e) {
      // The store's own refusal code when it gave one (a closed run, a superseded writer, a refused draft).
      const code = (e as { refusal?: { code?: unknown } } | null)?.refusal?.code;
      return err(typeof code === "string" ? code : "ledger_unavailable");
    }
  }
  /** A system denial: the deadline, a cancellation, a run's end or an invalidating resume, recorded as the approval's typed deny. */
  async function system(
    a: Entry,
    decider: SystemDecider,
    options?: CallOptions,
  ): Promise<Result<SystemResolution, Refusal>> {
    if (a.resolved) {
      return ok({ kind: "already-resolved", resolution: resolutionOf(a) });
    }
    const r = a.request;
    const digestOf = decided.get(a.approval)?.binding ?? recompute(a);
    if (!digestOf) {
      return err(
        refusal("approval_unbound", "the approval's binding cannot be derived from its request", [
          "approval",
        ]),
      );
    }
    const body = {
      resolution: "system-denied",
      approval: a.approval,
      effect: r.effect.ordinal,
      requested: a.requested,
      class: r.approvalClass,
      bindingDigest: digestOf,
      decider: { kind: decider },
      code: SYSTEM_CODES[decider],
      deadline: r.deadline,
      processedAt: new Date(clock.now()).toISOString(),
    } as unknown as ApprovalResolved;
    const c = await commit(a, body, options);
    return c.ok
      ? ok({ kind: "committed", resolution: resolutionOf(a) })
      : err(
          refusal(c.error, "the resolution could not be committed; the approval stays pending", [
            "sink",
          ]),
        );
  }
  /** The mediator's authentication, held to the operation's own principal. */
  function authenticate(operation: OperationRef): Approver | undefined {
    try {
      const a = deps.approver(operation);
      return a && a.principal === operation?.principal ? a : undefined;
    } catch {
      return undefined;
    }
  }

  const receiptOf = (a: Entry): AnswerReceipt | undefined =>
    answerReceiptFrom(run, a, decided.get(a.approval), intents.get(a.request.effect.ordinal));

  async function answer(
    operation: OperationRef,
    submission: AuthenticatedSubmission,
    options?: CallOptions,
  ): Promise<AnswerCallResult> {
    options?.signal?.throwIfAborted();
    if (!(await load(options)).ok) {
      return {
        kind: "unavailable",
        operation,
        reason: why("ledger_unavailable"),
      } as AnswerCallResult;
    }
    const who = authenticate(operation);
    if (!who) {
      return refused(operation, "ineligible-answerer");
    }
    if (priorRevision.has(submission?.approval?.id) || priorOps.has(opKey(operation))) {
      return { kind: "submission-refused", operation, reason: "unsupported-revision" };
    }
    // REQ-SEC-612: a retry is answered from its committed receipt before any current mutable check.
    const prior = operations.get(opKey(operation));
    if (prior) {
      if (canon((prior.resolved?.body as Answered).request) !== canon(submission?.request)) {
        return refused(operation, "operation-conflict");
      }
      const receipt = receiptOf(prior);
      return receipt
        ? ({ kind: "committed", receipt } as AnswerCallResult)
        : ({
            kind: "unavailable",
            operation,
            reason: why("receipt_unavailable"),
          } as AnswerCallResult);
    }
    if (
      !wellFormed(submission) ||
      canon(operation.scope) !== store ||
      canon(submission.approval.scope) !== store
    ) {
      return refused(operation, "malformed-submission");
    }
    const at = submission.request.scope as RunRef["scope"];
    if (canon(at) !== store) {
      return refused(
        operation,
        canon({ ...at, storeEpoch: run.scope.storeEpoch }) === store &&
          at.storeEpoch < run.scope.storeEpoch
          ? "stale-submission"
          : "malformed-submission",
      );
    }
    const a = approvals.get(submission.approval.id);
    if (!a) {
      return refused(operation, "malformed-submission");
    }
    if (a.resolved) {
      return { kind: "already-resolved", resolution: resolutionOf(a) } as AnswerCallResult;
    }
    const binding = bindingOf(a);
    if (!binding || !intents.has(a.request.effect.ordinal)) {
      return refused(operation, "stale-submission");
    }
    const r = a.request;
    const choice = submission.choice;
    if (
      !eligibleAnswer(
        r.approvalClass,
        who,
        choice,
        deps.route,
        decided.get(a.approval)?.weaken ?? false,
      ).ok
    ) {
      return refused(operation, "ineligible-answerer");
    }
    if (submission.binding !== binding) {
      return refused(operation, "answer-binding-mismatch");
    }
    // C0 offers no argument pattern, and an approval selects one of the scopes it offered.
    if (
      choice.pattern !== undefined ||
      (choice.approve && !r.offeredScopes.includes(choice.scope))
    ) {
      return refused(operation, "malformed-submission");
    }
    const now = clock.now();
    // The original deadline, at the authoritative clock: at or after it no answer wins, and the expiry is the resolution.
    if (now >= Date.parse(r.deadline)) {
      const s = await system(a, "deadline", options);
      return s.ok
        ? ({ kind: "already-resolved", resolution: s.value.resolution } as AnswerCallResult)
        : ({ kind: "unavailable", operation, reason: why(s.error.code) } as AnswerCallResult);
    }
    let context: DecisionContext;
    try {
      context = deps.current();
    } catch {
      return {
        kind: "unavailable",
        operation,
        reason: why("context_unavailable"),
      } as AnswerCallResult;
    }
    const p = context.policy;
    const base = {
      approval: a.approval,
      effect: r.effect.ordinal,
      requested: a.requested,
      class: r.approvalClass,
      bindingDigest: binding,
      operation,
      request: submission.request,
      answerId: `an-${sure({ answer: opKey(operation) }).slice(7, 39)}`,
      decider: { kind: who.kind, id: who.principal },
      policy: { schema: { id: p.schema.id, digest: p.schema.digest }, digest: p.digest },
      generations: context.generation,
      deadline: r.deadline,
      processedAt: new Date(now).toISOString(),
    };
    const body = (choice.approve
      ? { resolution: "approved", answer: "approve", scope: choice.scope, ...base }
      : {
          resolution: "denied",
          answer: "deny",
          ...base,
          code: "approval_denied",
        }) as unknown as ApprovalResolved;
    const c = await commit(a, body, options);
    if (!c.ok) {
      return { kind: "unavailable", operation, reason: why(c.error) } as AnswerCallResult;
    }
    const receipt = receiptOf(a);
    return receipt
      ? ({ kind: "committed", receipt } as AnswerCallResult)
      : ({
          kind: "unavailable",
          operation,
          reason: why("receipt_unavailable"),
        } as AnswerCallResult);
  }

  async function lookupAnswer(
    operation: OperationRef,
    request: AuthenticatedSubmission["request"],
    options?: CallOptions,
  ): Promise<ScopedLookup<AnswerReceipt>> {
    if (!(await load(options)).ok) {
      return {
        kind: "unavailable",
        reason: why("ledger_unavailable"),
      } as ScopedLookup<AnswerReceipt>;
    }
    // Current rights first: a receipt is never disclosed to a principal who no longer holds them.
    if (!authenticate(operation)) {
      return { kind: "not-visible" };
    }
    if (priorOps.has(opKey(operation))) {
      return { kind: "unsupported-revision", required: APPROVAL_REVISION };
    }
    const prior = operations.get(opKey(operation));
    if (!prior) {
      const head = await deps.reader.head(run, options);
      return {
        kind: "absent",
        proof: { schema: { ...AUTHORITY_EVENT_SCHEMAS[RESOLVED] }, digest: sure({ run, head }) },
      } as ScopedLookup<AnswerReceipt>;
    }
    if (canon((prior.resolved?.body as Answered).request) !== canon(request)) {
      return { kind: "binding-conflict" };
    }
    const receipt = receiptOf(prior);
    return receipt
      ? { kind: "visible", value: receipt }
      : ({
          kind: "unavailable",
          reason: why("receipt_unavailable"),
        } as ScopedLookup<AnswerReceipt>);
  }

  const stage: ApprovalStage = {
    answer: (operation, submission, options) =>
      serial(() => answer(operation, submission, options)),
    lookupAnswer: (operation, request, options) =>
      serial(() => lookupAnswer(operation, request, options)),
    pending: (options) =>
      serial(async () => {
        const loaded = await load(options);
        if (!loaded.ok) {
          return loaded;
        }
        const out: PendingApproval[] = [];
        for (const a of approvals.values()) {
          const binding = bindingOf(a);
          if (a.resolved || !binding) {
            continue;
          }
          const w = deps.wait(a.envelope, `wait-${a.approval}`);
          if (!w.ok) {
            return w;
          }
          out.push({ approval: a.approval, request: a.request, binding, wait: w.value });
        }
        return ok(out);
      }),
    outcome: async (options) => {
      const p = await stage.pending(options);
      return p.ok ? ok(p.value.length > 0 ? "awaiting_decision" : undefined) : p;
    },
    expire: (approval, options) =>
      serial(async () => {
        const loaded = await load(options);
        if (!loaded.ok) {
          return loaded;
        }
        const a = approvals.get(approval);
        if (!a) {
          return err(
            refusal(
              priorRevision.has(approval) ? "unsupported_revision" : "approval_unknown",
              "no committed request of this run at the current revision has that approval id",
              ["approval"],
            ),
          );
        }
        if (!a.resolved && clock.now() < Date.parse(a.request.deadline)) {
          return err(
            refusal("not_due", "the approval's original deadline has not passed", ["approval"]),
          );
        }
        return system(a, "deadline", options);
      }),
    cancel: (approval, decider, options) =>
      serial(async () => {
        const loaded = await load(options);
        if (!loaded.ok) {
          return loaded;
        }
        const a = approvals.get(approval);
        if (!a || !(decider in SYSTEM_CODES) || decider === ("deadline" as SystemDecider)) {
          return err(
            refusal(
              a ? "invalid_params" : "approval_unknown",
              "a cancellation names a committed approval and a cancelling decider",
              ["approval"],
            ),
          );
        }
        return system(a, decider, options);
      }),
    revalidate: (approval, effect, context, options) =>
      serial(async (): Promise<Revalidation> => {
        if (!(await load(options)).ok) {
          return { kind: "refused", code: "ledger_unavailable" };
        }
        const a = approvals.get(approval);
        const r = a?.request;
        if (!a || !r || a.resolved?.body.resolution !== "approved") {
          return {
            kind: "refused",
            code: priorRevision.has(approval) ? "unsupported_revision" : "not_approved",
          };
        }
        if (Date.parse(context.evaluatedAt) >= Date.parse(r.deadline)) {
          return { kind: "refused", code: "approval_expired" };
        }
        if (canon(effect.effect) !== canon(r.effect) || effect.argsDigest !== r.argsDigest) {
          return { kind: "refused", code: "binding_changed" };
        }
        const decision = await deps.point.decide(effect, context, options);
        if (decision.verdict === "deny") {
          return { kind: "refused", code: decision.reason.code, decision };
        }
        // The approval covers the same ask (its id digests the run, effect, arguments and requirements) at no higher class.
        if (
          decision.verdict === "ask" &&
          (decision.approval !== approval ||
            CLASS_RANK[decision.class] > CLASS_RANK[r.approvalClass])
        ) {
          return { kind: "refused", code: "binding_changed", decision };
        }
        return { kind: "revalidated", decision };
      }),
  };
  return ok(stage);
}
