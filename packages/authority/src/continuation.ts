/**
 * Approval stages B and C (SD-118, SD-078; REQ-ARCH-1008, REQ-HST-219, REQ-POS-519, REQ-RUN-623,
 * REQ-SEC-220, -613, -618, -714; spec §8.1, §2.6, ADR-06; the adopted v4 contract's B and C; ADR-209).
 * One run's issuance and use, folded from its committed record and its authority journal (the run's
 * `authority` control stream, partitioned by its principal) alone.
 *
 * - **B, issuance.** `continue` turns an approved answer into its result in one transaction of the
 *   scope's store (Q22-5 A): the fixed selection (`authority.issuance.pending`) and the result
 *   (`.issued` or `.refused`), with, for a `run` or `standing` answer, the minted grant and its carve
 *   (`authority.grant.issued`). A kill between them leaves neither. B starts only from a committed
 *   approved resolution, so a wake signal or an inbox message with no answer issues nothing; it binds
 *   the original request and the answering principal's current eligibility, and re-decides the effect
 *   against the current grants, floor, forbids, budget and fidelity before it issues (REQ-SEC-613).
 * - **The mint.** A `run` or `standing` answer mints through the grant table's `mint`, whose scope is
 *   the requirement's own (C0 offers no other pattern), contained in the matched `ask` grant and carved
 *   out of it, so it lies between the two and is never wider than the selection. A standing grant binds
 *   the intent's tool identity with its version, the argument pattern and a finite expiry, and stays in
 *   the run that minted it (OQ-09).
 * - **Decision 1's mint** (T94n.4a; ADR-348). An approved egress ask from the unmatched default, answered
 *   `run`, that the broker recorded as a tunnel on the run's `exec` placement mints the requirement's own
 *   `net.connect` with no carve, recorded at `grant-issued@2`; the v4 calls answer `unsupported-revision` for it.
 * - **C, use.** `hook` gives the effect gate its stage-C drafts, the current decision, which commit in
 *   the dispatch marker's own group (SD-196), so both commit or neither does. Before them it checks
 *   the use against the issued result (J2, J3), the run's one authenticated `authority.grants.bound`
 *   before its first intent, the permit's seal and the revalidation set, and re-decides. A refusal
 *   writes nothing there; `consume` records it on the journal as `authority.authorization.use_refused`.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type Digest,
  type EventEnvelope,
  type ImmutableRef,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  type StreamRef,
  ambient,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  APPROVAL_REVISION,
  ISSUANCE_GRANT_LIMIT,
  type ApprovalContinuation,
  type ApprovalRequested,
  type ApprovalResolved,
  type CapabilityRequirement,
  type CommittedUseReceipt,
  type ConsumeResult,
  type ContinueResult,
  type DecisionContext,
  type GrantIssued,
  type IssuanceIssued,
  type IssuanceKey,
  type IssuanceView,
  type ProposedEffect,
  type ScopedLookup,
  type UseCommand,
  type UseKey,
  type UseRefused,
  type WinningApproval,
} from "@heniochos/contracts/authority";
import type {
  EventDraft,
  LedgerReader,
  MarkerHook,
  MarkerSlot,
  OperationRef,
  ScopeJournal,
} from "@heniochos/contracts/run";
import { type RunAuthority, tableOf } from "./admit.js";
import { type ApprovalRoute, type Approver, eligibleAnswer } from "./approval.js";
import { normalizeRequirements } from "./decide.js";
import {
  AUTHORITY_EVENT_SCHEMAS,
  GRANT_ISSUED_V2,
  currentRevision,
  grantIssuedDraft,
  grantIssuedV2Draft,
  issuanceIssuedDraft,
  issuancePendingDraft,
  issuanceRefusedDraft,
  useRefusedDraft,
} from "./kinds.js";
import type { ApprovedAsk, AuthorityDecisions } from "./point.js";
import { answerReceiptFrom } from "./stage.js";

const INTENDED = "effects.effect.intended";
const DISPATCHED = "effects.effect.dispatched";
const DECIDED = "authority.decision.recorded";
const REQUESTED = "authority.approval.requested";
const RESOLVED = "authority.approval.resolved";
const BOUND = "authority.grants.bound";
const PENDING = "authority.issuance.pending";
const ISSUED = "authority.issuance.issued";
const REFUSED = "authority.issuance.refused";
const GRANT = "authority.grant.issued";
const USE_REFUSED = "authority.authorization.use_refused";
const EGRESS_DECIDED = "egress.request.decided";
const RUN_KINDS = [INTENDED, DISPATCHED, DECIDED, REQUESTED, RESOLVED, BOUND, EGRESS_DECIDED];
/** The broker's record of a decided request at its committed schema (T94n.4a; ADR-348); a test holds it equal to `packages/contracts/schemas/egress-request-decided.1.json`. */
const EGRESS_DECIDED_SCHEMA = {
  id: "heniochos/egress-request-decided@1",
  digest: "sha256:bd47e46e4f02fce2966c4873a011e8afdd6fdee239adecd6eb5e46835552e1db",
} as const;

export interface ContinuationConfig {
  /** A standing grant's lifetime from its issuance (REQ-SEC-618: finite and expiring). */
  readonly standingTtlMs: number;
}
/** The gate's dispatch of one use with its stage-C hook (`EffectGate.dispatch` with the effect's ticket and re-check, which the composition binds). */
export type UseDispatch = (
  command: UseCommand,
  hook: MarkerHook,
  options?: CallOptions,
) => Promise<Result<unknown, Refusal>>;
export interface ContinuationDeps extends AmbientDeps {
  readonly run: RunRef;
  /** The run's designated principal: its authority journal's partition, and the route's principal. */
  readonly route: ApprovalRoute;
  /** The run's committed record. */
  readonly reader: LedgerReader;
  /** The scope's transaction, through which the run's authority journal is committed and read. */
  readonly journal: ScopeJournal;
  /** The run's authority now: its grant table, its compiled enforcement and its committed `authority.grants.bound`. */
  readonly authority: () => RunAuthority;
  /** The run's decision point and its drafts builder. */
  readonly decisions: AuthorityDecisions;
  /** The trusted mediator's authentication of an operation's principal, now; undefined when it holds no current rights. */
  readonly approver: (operation: OperationRef) => Approver | undefined;
  readonly current: () => DecisionContext;
  /** The effect as its caller proposes it now, from its durable proposing step; undefined when it is not proposed. */
  readonly proposed: (effect: number) => ProposedEffect | undefined;
  readonly dispatch?: UseDispatch;
}
export interface ApprovalContinuationStage extends Pick<
  ApprovalContinuation,
  "lookup" | "continue" | "consume" | "lookupUse" | "lookupUseOperation"
> {
  /** The SD-196 hook for one use command: its drafts commit in the dispatch marker's group, or the attempt is refused. */
  hook(command: UseCommand): MarkerHook;
}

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
const ev = (kind: string, e: EventEnvelope) => ({ kind, record: refOf(e) });
const why = (code: string, kind: keyof typeof AUTHORITY_EVENT_SCHEMAS = ISSUED) => ({
  code,
  schema: { ...AUTHORITY_EVENT_SCHEMAS[kind] },
});
const SNAKE = {
  "issuance-not-found": "issuance_not_found",
  "issuance-pending": "issuance_pending",
  "issuance-refused": "issuance_refused",
  "binding-mismatch": "binding_mismatch",
  "issuance-not-visible": "issuance_not_visible",
  "unsupported-revision": "unsupported_revision",
} as const;
type PreUse = keyof typeof SNAKE;

/** A run's authority journal: the `authority` control stream of its scope, partitioned by its principal (spec §2.6 D1). */
export const authorityJournal = (run: RunRef, principal: string): StreamRef =>
  ({
    kind: "control",
    ref: { scope: run.scope, partition: principal, domain: "authority", stream: run.run },
  }) as unknown as StreamRef;

/** The standing grants a run minted, from its authority journal: what a later admission would reload, which C0 refuses (OQ-09). */
export async function standingGrants(
  journal: ScopeJournal,
  run: RunRef,
  principal: string,
  options?: CallOptions,
): Promise<readonly GrantIssued[]> {
  const out: GrantIssued[] = [];
  for await (const e of journal.read(authorityJournal(run, principal), options)) {
    if (e.kind === GRANT && (e.payload as GrantIssued | null)?.scopeKind === "standing") {
      out.push(e.payload as GrantIssued);
    }
  }
  return out;
}

interface Approval {
  readonly approval: string;
  readonly envelope: EventEnvelope;
  readonly request: ApprovalRequested;
  resolved?: { readonly body: ApprovalResolved; readonly record: RecordRef };
}
interface ApprovalResult {
  readonly pending?: EventEnvelope;
  readonly result: EventEnvelope;
  readonly grant?: EventEnvelope;
}
type Approved = Extract<ApprovalResolved, { readonly resolution: "approved" }>;

/** One run's approval stages B and C over its committed record and authority journal. */
export function createApprovalContinuation(
  config: ContinuationConfig,
  deps: ContinuationDeps,
): Result<ApprovalContinuationStage, Refusal> {
  const need = ["reader", "journal", "decisions"] as const;
  if (!Number.isSafeInteger(config?.standingTtlMs) || config.standingTtlMs <= 0) {
    return err(
      refusal(
        "config_invalid",
        "a standing grant's lifetime is a positive whole number of milliseconds",
        ["config", "standingTtlMs"],
      ),
    );
  }
  if (
    !isObject(deps?.run) ||
    !isObject(deps.route) ||
    need.some((k) => !isObject(deps[k])) ||
    ["authority", "approver", "current", "proposed"].some(
      (k) => typeof (deps as unknown as Record<string, unknown>)[k] !== "function",
    )
  ) {
    return err(
      refusal(
        "config_invalid",
        "the stages take the run, its route, its record and journal, its authority, decision point, approver check, current context and proposed effects",
        ["deps"],
      ),
    );
  }
  const { clock } = ambient(deps);
  const run = deps.run;
  const stream = authorityJournal(run, deps.route.principal);
  const q = (id: string) => ({ scope: run.scope, id });
  const approvals = new Map<string, Approval>();
  const intents = new Map<number, EventEnvelope>();
  const asks = new Map<
    string,
    {
      readonly effectClass: string;
      readonly weaken: boolean;
      readonly floorDigest: Digest;
      readonly origin: unknown;
      readonly basis: unknown;
      readonly grantIds: unknown;
    }
  >();
  // The broker's recorded asks, by approval (the first per id): decision 1's coverage reads their mode, placement and origin.
  const brokered = new Map<
    string,
    { readonly mode: unknown; readonly placement: unknown; readonly origin: unknown }
  >();
  const uses: EventEnvelope[] = []; // the C permits, each naming its approval
  const consumed = new Set<string>(); // approvals with a committed C permit
  const markers = new Map<string, EventEnvelope>();
  const bound: EventEnvelope[] = [];
  let firstIntent: number | undefined;
  const results = new Map<string, ApprovalResult>();
  const pendings = new Map<string, EventEnvelope>();
  const refusals = new Map<string, EventEnvelope>(); // use refusals, by operation
  const commands = new Map<string, UseCommand>(); // dispatched uses' commands, by effect and attempt (C0: the C group records no command)
  const opCommands = new Map<string, UseCommand>(); // the commands `consume` sent to the gate, by operation
  // REQ-ARCH-815: approvals and issuance keys whose records are at another contract revision, never cast to current authority.
  const priorApprovals = new Set<string>();
  const priorKeys = new Set<string>();
  // Issuances whose grant is at `grant-issued@2` (T94n.4a): current, folded as issued, and never shown as a v4 `Issued`.
  const revised = new Set<string>();
  const UNSUPPORTED = Object.freeze({
    kind: "unsupported-revision",
    required: APPROVAL_REVISION,
  } as const);
  let seen = 0;
  let jseen = 0;
  let tail: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = tail.then(fn, fn);
    tail = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };
  const keyText = (k: { approval: string; answer: string }) =>
    canon({ approval: k.approval, answer: k.answer, ordinal: 1 }) as string;
  const v4Key = (k: IssuanceKey) =>
    isObject(k?.approval) &&
    isObject(k?.winningAnswer) &&
    k.ordinal === 1 &&
    canon(k.approval.scope) === canon(run.scope) &&
    canon(k.winningAnswer.scope) === canon(run.scope)
      ? keyText({ approval: k.approval.id, answer: k.winningAnswer.id })
      : undefined;
  const opKey = (o: OperationRef) =>
    canon({ scope: o?.scope, principal: o?.principal, id: o?.id }) as string;
  const slotKey = (effect: number, attempt: number) => `${effect}:${attempt}`;
  const priorOf = (k: string | undefined) =>
    k !== undefined &&
    (priorKeys.has(k) || priorApprovals.has((JSON.parse(k) as { approval: string }).approval));
  // The v4 calls answer `unsupported-revision` for a prior revision and for decision 1's issuance (approval-contract.md:345).
  const unsupported = (k: string | undefined) => priorOf(k) || (k !== undefined && revised.has(k));

  function foldRun(e: EventEnvelope): void {
    const p = e.payload as Record<string, unknown> | null;
    if (!currentRevision(e)) {
      const id = isObject(p?.approval) ? p.approval.id : p?.approval;
      if (typeof id === "string") {
        priorApprovals.add(id);
      }
      return;
    }
    if (e.kind === INTENDED && e.scope.effect !== undefined) {
      intents.set(e.scope.effect, e);
      firstIntent ??= e.seq;
    } else if (e.kind === BOUND) {
      bound.push(e);
    } else if (e.kind === DISPATCHED && e.scope.effect !== undefined) {
      markers.set(slotKey(e.scope.effect, p?.attempt as number), e);
    } else if (e.kind === DECIDED && p?.subject === "effect" && isObject(p.approval)) {
      const id = p.approval.id as string;
      if (p.verdict === "ask") {
        asks.set(id, {
          effectClass: p.effectClass as string,
          weaken: Array.isArray(p.kinds) && p.kinds.includes("sandbox.weaken"),
          floorDigest: p.floorDigest as Digest,
          origin: p.origin,
          basis: p.basis,
          grantIds: p.grantIds,
        });
      } else if (p.verdict === "permit" && p.basis === "revalidated") {
        uses.push(e);
        consumed.add(id);
      }
    } else if (
      e.kind === REQUESTED &&
      typeof p?.approval === "string" &&
      !approvals.has(p.approval)
    ) {
      approvals.set(p.approval, {
        approval: p.approval,
        envelope: e,
        request: p as unknown as ApprovalRequested,
      });
    } else if (e.kind === RESOLVED && typeof p?.approval === "string") {
      const a = approvals.get(p.approval);
      if (a && !a.resolved) {
        a.resolved = { body: p as unknown as ApprovalResolved, record: refOf(e) };
      }
    } else if (
      e.kind === EGRESS_DECIDED &&
      e.schema?.id === EGRESS_DECIDED_SCHEMA.id &&
      e.schema.digest === EGRESS_DECIDED_SCHEMA.digest &&
      p?.verdict === "ask" &&
      typeof p.approval === "string" &&
      !brokered.has(p.approval)
    ) {
      brokered.set(p.approval, { mode: p.mode, placement: p.placement, origin: p.origin });
    }
  }
  function foldJournal(e: EventEnvelope): void {
    const p = e.payload as Record<string, unknown> | null;
    const k = isObject(p?.key) ? keyText(p.key as { approval: string; answer: string }) : undefined;
    if (!k) {
      return;
    }
    if (!currentRevision(e)) {
      return void priorKeys.add(k);
    }
    if (e.kind === PENDING && !results.has(k)) {
      pendings.set(k, e);
    } else if ((e.kind === ISSUED || e.kind === REFUSED) && !results.has(k)) {
      results.set(k, {
        ...(pendings.has(k) ? { pending: pendings.get(k) as EventEnvelope } : {}),
        result: e,
      });
    } else if (e.kind === GRANT) {
      const r = results.get(k);
      if (r) {
        results.set(k, { ...r, grant: e });
        if (e.schema?.id === GRANT_ISSUED_V2.id) {
          revised.add(k);
        }
      }
    } else if (
      e.kind === USE_REFUSED &&
      isObject(p?.operation) &&
      !refusals.has(opKey(p.operation as unknown as OperationRef))
    ) {
      refusals.set(opKey(p.operation as unknown as OperationRef), e);
    }
  }
  async function load(options?: CallOptions): Promise<boolean> {
    try {
      for await (const e of deps.reader.events(run, {
        ...options,
        after: seen as never,
        kinds: RUN_KINDS,
      })) {
        foldRun(e);
        seen = e.seq;
      }
      for await (const e of deps.journal.read(stream, { ...options, after: jseen as never })) {
        foldJournal(e);
        jseen = e.seq;
      }
      return true;
    } catch {
      return false;
    }
  }
  const authenticate = (operation: OperationRef): Approver | undefined => {
    try {
      const a = deps.approver(operation);
      return a?.principal === operation?.principal ? a : undefined;
    } catch {
      return undefined;
    }
  };
  /** Commits one group on the run's authority journal at its current head; the store's refusal code when it gives one. */
  async function commit(
    group: readonly EventDraft[],
    options?: CallOptions,
  ): Promise<Result<void, string>> {
    try {
      const head = await deps.journal.head(stream, options);
      const r = await deps.journal.commit([{ to: { stream, expected: head }, group }], options);
      if (!r.ok) {
        const e = r.error.error;
        return err(
          e.code === "refused" ? e.detail.code : e.code === "unavailable" ? e.cause : e.code,
        );
      }
      return (await load(options)) ? ok(undefined) : err("ledger_unavailable");
    } catch {
      return err("ledger_unavailable");
    }
  }
  /** The approved answer a key names, its receipt's winner and the request it answered. */
  function approvedOf(k: string):
    | {
        readonly a: Approval & { resolved: { body: Approved; record: RecordRef } };
        readonly winner: WinningApproval;
      }
    | undefined {
    for (const a of approvals.values()) {
      const b = a.resolved?.body;
      if (
        b?.resolution !== "approved" ||
        keyText({ approval: a.approval, answer: b.answerId }) !== k
      ) {
        continue;
      }
      const receipt = answerReceiptFrom(
        run,
        a,
        asks.get(a.approval) as never,
        intents.get(a.request.effect.ordinal),
      );
      return receipt?.result === "approved" ? { a: a as never, winner: receipt.winner } : undefined;
    }
    return undefined;
  }
  /**
   * The current facts B and C re-validate beside `decide` (REQ-SEC-613): the grant set and its floor, the
   * enforcement (the placement and freeze generations, which the composition advances when a placement's
   * enforcement changes) and the effect's fidelity (its mediation evidence).
   */
  const enforcementOf = (g: DecisionContext["generation"]) =>
    sure({ placement: g?.placement, scopeFreeze: g?.scopeFreeze });
  function factsOf(effect: ProposedEffect, context: DecisionContext) {
    const view = deps.authority().view();
    return {
      grantSetVersion: view.version,
      grantSetDigest: view.digest,
      floorDigest: view.floor.digest,
      enforcement: enforcementOf(context.generation),
      fidelity: sure(effect.mediation ?? null),
      basis: "revalidated" as const,
      evaluatedAt: context.evaluatedAt,
    };
  }
  /** What a prepared permit is sealed to (REQ-SEC-714): the normalized arguments, the source selection (the approval's selection and the captured content the arguments are read from), the destination (the normalized requirements) and the policy generation. */
  const sealOf = (effect: ProposedEffect, selection: Digest, context: DecisionContext) => {
    const n = normalizeRequirements(effect.requirements);
    return {
      argsDigest: effect.argsDigest,
      selection: sure({ selection, source: effect.args }),
      destination: "code" in n ? sure(n.code) : n.digest,
      policy: sure({ policy: context.policy, principalPolicy: context.generation.principalPolicy }),
    };
  };
  const askOf = (
    a: Approval,
    scopeKind: ApprovedAsk["scopeKind"],
    grants?: readonly string[],
  ): ApprovedAsk => ({
    id: a.approval,
    class: a.request.approvalClass,
    binding: (a.resolved?.body as Approved).bindingDigest,
    deadline: a.request.deadline,
    offeredScopes: a.request.offeredScopes,
    scopeKind,
    ...(grants ? { grants } : {}),
  });

  /**
   * Decision 1's coverage (T94n.4a; ADR-348; the operator's addendum 21, item 30): an approval of an egress
   * ask from the unmatched default (no grant ids), whose effect requires one `net.connect` and nothing
   * else, and which the broker recorded, committed before B runs, as a tunnel on the run's `exec` placement
   * for that effect. A route-mode ask, another placement's or an unrecorded one is not covered.
   */
  function covered(
    a: Approval,
    effect: ProposedEffect,
    list: readonly CapabilityRequirement[],
  ): boolean {
    const d = asks.get(a.approval);
    const seen = brokered.get(a.approval);
    let placements: readonly { readonly placement: string; readonly kind: string }[];
    try {
      placements = deps.authority().compile().placements;
    } catch {
      return false;
    }
    return (
      d?.origin === "egress" &&
      d.basis === "default-ask" &&
      Array.isArray(d.grantIds) &&
      d.grantIds.length === 0 &&
      effect.origin === "egress" &&
      list.length === 1 &&
      list[0]?.kind === "net.connect" &&
      seen?.mode === "tunnel" &&
      seen.origin === a.request.effect.ordinal &&
      placements.some((p) => p.placement === seen.placement && p.kind === "exec")
    );
  }

  // ---- The v4 views, rebuilt from the records alone ----

  function viewOf(k: string): IssuanceView | undefined {
    const found = approvedOf(k);
    if (!found) {
      return undefined;
    }
    const { a, winner } = found;
    const key = { approval: q(a.approval), winningAnswer: q(a.resolved.body.answerId), ordinal: 1 };
    const base = {
      key,
      winner,
      answerReceipt: winner.answerReceipt,
      originTarget: winner.originTarget,
    };
    const r = results.get(k);
    if (!r) {
      return {
        state: "pending",
        obligation: {
          stage: "A",
          key,
          winner,
          answerReceipt: winner.answerReceipt,
          selection: winner.selection,
          originalDeadline: a.request.deadline,
        },
      } as unknown as IssuanceView;
    }
    const p = r.result.payload as Record<string, unknown>;
    if (r.result.kind === REFUSED) {
      return {
        state: "refused",
        result: {
          stage: "B",
          result: "refused",
          ...base,
          selection: winner.selection,
          resultRef: ev(REFUSED, r.result),
          reason: why(p.code as string, REFUSED),
          decision: { kind: "not-evaluated", reason: why(p.code as string, REFUSED) },
        },
      } as unknown as IssuanceView;
    }
    const issued = p as unknown as IssuanceIssued;
    const resultRef = ev(ISSUED, r.result);
    const shared = {
      stage: "B",
      result: "issued",
      ...base,
      resultRef,
      issuanceDecision: { kind: DECIDED, record: refOf(r.result) },
      originalDeadline: issued.originalDeadline,
      scopeKind: issued.scopeKind,
      selection: winner.selection,
    };
    const rev = (d: Digest): ImmutableRef =>
      ({ schema: { ...AUTHORITY_EVENT_SCHEMAS[ISSUED] }, digest: d }) as ImmutableRef;
    if (issued.scopeKind === "once") {
      const authorization = {
        kind: "once",
        id: q(issued.authorization.id),
        issuance: key,
        result: resultRef,
        target: winner.originTarget,
        scope: (winner.selection as { scope: unknown }).scope,
        singleUse: true,
        entitlement: { kind: "effect-dispatch" },
        extensions: [],
        generations: winner.generations,
        expiresAt: issued.authorization.expiresAt,
      };
      return { state: "issued", result: { ...shared, authorization } } as unknown as IssuanceView;
    }
    const g = r.grant?.payload as GrantIssued | undefined;
    // A v4 `Issued` is built over a revision-1 grant only: decision 1's `grant-issued@2` has no carve (T94n.4a).
    if (!g || !r.grant || r.grant.schema?.id !== AUTHORITY_EVENT_SCHEMAS[GRANT].id) {
      return undefined;
    }
    const authorization = {
      kind: issued.scopeKind,
      purpose: "issuance-result",
      id: q(issued.authorization.id),
      issuance: key,
      result: resultRef,
      grant: q(g.grant),
      originTarget: winner.originTarget,
      scope: g.selected,
      grantSet: rev(g.grantSetDigest),
      extensions: [],
      expiresAt: issued.authorization.expiresAt,
    };
    const carve = {
      matchedAsk: q(g.carve.ask),
      matchedAskRevision: rev(issued.current.grantSetDigest),
      committedExceptRevision: rev(g.grantSetDigest),
      except: g.selected,
      mintedGrant: q(g.grant),
      issuanceEvent: ev(GRANT, r.grant),
    };
    return {
      state: "issued",
      result: {
        ...shared,
        authorization,
        grant: { schema: { ...AUTHORITY_EVENT_SCHEMAS[GRANT] }, digest: sure(g) },
        carve,
      },
    } as unknown as IssuanceView;
  }

  // ---- B ----

  async function issue(key: IssuanceKey, options?: CallOptions): Promise<ContinueResult> {
    const unavailable = (code: string): ContinueResult =>
      ({ state: "unavailable", reason: why(code) }) as ContinueResult;
    if (!(await load(options))) {
      return unavailable("ledger_unavailable");
    }
    const k = v4Key(key);
    if (unsupported(k)) {
      return { state: "unsupported-revision", required: APPROVAL_REVISION };
    }
    // B starts only from a committed approved answer: a wake signal or inbox message names none, and issues nothing (REQ-RUN-623).
    const found = k ? approvedOf(k) : undefined;
    if (!k || !found) {
      return unavailable("issuance_not_found");
    }
    // A terminal result is returned as it was committed, before any current check.
    if (results.has(k)) {
      return viewOf(k) ?? unavailable("result_unavailable");
    }
    const { a } = found;
    const b = a.resolved.body;
    const ordinal = a.request.effect.ordinal;
    const effect = deps.proposed(ordinal);
    if (!effect || canon(effect.effect) !== canon(a.request.effect)) {
      return unavailable("effect_unavailable");
    }
    let context: DecisionContext;
    try {
      context = deps.current();
    } catch {
      return unavailable("context_unavailable");
    }
    const now = clock.now();
    const tool = (
      intents.get(ordinal)?.payload as { tool?: { id?: unknown; version?: unknown } } | null
    )?.tool;
    const identity =
      typeof tool?.id === "string" && typeof tool.version === "string" && tool.version !== ""
        ? { tool: tool.id, version: tool.version }
        : undefined;
    const expiresAt = new Date(now + config.standingTtlMs).toISOString();
    const scope = a.request.requirements;
    const selection =
      b.scope === "standing"
        ? {
            kind: "standing",
            selected: scope,
            pattern: scope,
            ...(identity ? { toolIdentity: identity } : {}),
            expiresAt,
          }
        : { kind: b.scope, selected: scope };
    const selectionDigest = sure(selection);
    const k0 = { approval: a.approval, answer: b.answerId, ordinal: 1 } as const;
    const pending = issuancePendingDraft({
      key: k0,
      effect: ordinal,
      selectionDigest,
      resolution: a.resolved.record,
      selection,
      originalDeadline: a.request.deadline,
    } as never);
    const done = async (group: readonly EventDraft[]): Promise<ContinueResult> => {
      const c = await commit([pending, ...group], options);
      return c.ok ? (viewOf(k) ?? unavailable("result_unavailable")) : unavailable(c.error);
    };
    const refusedDraft = (code: string, current?: ReturnType<typeof factsOf>) =>
      issuanceRefusedDraft({
        key: k0,
        effect: ordinal,
        selectionDigest,
        code,
        ...(current ? { current } : {}),
      } as never);
    const refuse = (code: string, current?: ReturnType<typeof factsOf>) =>
      done([refusedDraft(code, current)]);
    // The answer binds the principal who gave it and their eligibility now, never at answer time only.
    const who = authenticate(b.operation);
    if (
      who?.principal !== b.decider.id ||
      who.kind !== b.decider.kind ||
      !eligibleAnswer(
        b.class,
        who,
        { approve: true, scope: b.scope },
        deps.route,
        asks.get(a.approval)?.weaken ?? false,
      ).ok
    ) {
      return refuse("ineligible_principal");
    }
    if (now >= Date.parse(a.request.deadline)) {
      return refuse("approval_expired");
    }
    // REQ-POS-519: a standing grant names the tool with its version and an argument pattern, never a bare name.
    // A selection that names no tool identity cannot be recorded, so its refusal stands alone.
    if (b.scope === "standing" && !identity) {
      const c = await commit([refusedDraft("standing_scope_unbound")], options);
      return c.ok ? (viewOf(k) ?? unavailable("result_unavailable")) : unavailable(c.error);
    }
    // REQ-SEC-613 after approval: the arguments, the floor and the enforcement the ask and its answer were made under.
    if (effect.argsDigest !== a.request.argsDigest) {
      return refuse("binding_changed");
    }
    let facts: ReturnType<typeof factsOf>;
    try {
      facts = factsOf(effect, context);
    } catch {
      return unavailable("grants_unavailable");
    }
    if (facts.floorDigest !== asks.get(a.approval)?.floorDigest) {
      return refuse("floor_changed", facts);
    }
    if (facts.enforcement !== enforcementOf(b.generations)) {
      return refuse("enforcement_changed", facts);
    }
    // Then the approval still covers the effect under the current grants, forbids, budget and fidelity.
    const decision = deps.decisions.approved(effect, context, askOf(a, "once"));
    if (decision.verdict !== "permit") {
      return refuse(decision.verdict === "deny" ? decision.reason.code : "revalidation_failed", {
        ...facts,
        basis: "revalidation-failed",
      } as never);
    }
    const seal = sealOf(effect, selectionDigest, context);
    const body = {
      key: k0,
      effect: ordinal,
      selectionDigest,
      seal,
      current: facts,
      originalDeadline: a.request.deadline,
    };
    const authId = (salt: unknown) => `au-${sure({ key: k0, salt }).slice(7, 39)}`;
    if (b.scope === "once") {
      return done([
        issuanceIssuedDraft({
          ...body,
          scopeKind: "once",
          authorization: {
            id: authId(decision.authorization),
            singleUse: true,
            expiresAt: decision.authorization.expiresAt,
          },
        } as never),
      ]);
    }
    // A run or standing answer mints one grant in the matched ask grant, carved out of it, in the same transaction.
    const view = deps.authority().view();
    const reqs = normalizeRequirements(effect.requirements);
    const asked =
      "code" in reqs
        ? []
        : reqs.list.filter((r) =>
            view.matching(r, context.evaluatedAt).some((g) => g.mode === "ask"),
          );
    // Decision 1 (T94n.4a; ADR-348): a covered egress ask from the unmatched default mints with no ask grant to carve.
    const unmatched =
      asked.length === 0 && b.scope === "run" && "list" in reqs && covered(a, effect, reqs.list);
    if (asked.length === 0 && !unmatched) {
      return refuse("mint_without_ask", facts);
    }
    if (asked.length > ISSUANCE_GRANT_LIMIT) {
      return refuse("bounds_exceeded", facts);
    }
    const r0 = (asked[0] ?? ("list" in reqs ? reqs.list[0] : undefined)) as (typeof asked)[number];
    const ask = view.matching(r0, context.evaluatedAt).find((g) => g.mode === "ask");
    const table = tableOf(deps.authority());
    if ((!ask && !unmatched) || !table) {
      return unavailable("grant_table_unavailable");
    }
    let failed: string | undefined;
    const minted = await table.mint({
      approval: a.approval,
      resolution: a.resolved.record,
      ...(ask ? { ask: ask.id.id } : { basis: "default-ask" as const }),
      capability: r0,
      scopeKind: b.scope,
      ...(b.scope === "standing" ? { expiresAt } : {}),
      commit: async (change) => {
        if (change.op !== "issued") {
          throw new Error("not a mint");
        }
        const g = change.grant;
        const grantBody = {
          store: run.scope,
          grant: g.id.id,
          holder: g.holder,
          kind: g.kind,
          selected: scope,
          scopeDigest: sure({ kind: g.kind, scope: g.scope }),
          key: k0,
          ...(ask ? { carve: { ask: ask.id.id } } : { basis: "default-ask" }),
          version: change.version,
          grantSetDigest: change.digest,
          scopeKind: b.scope,
          ...(b.scope === "standing" ? { pattern: scope, toolIdentity: identity, expiresAt } : {}),
        };
        const issuedBody = {
          ...body,
          scopeKind: b.scope,
          grants: [g.id.id],
          authorization: {
            id: authId(g.id),
            singleUse: false,
            expiresAt: b.scope === "standing" ? expiresAt : decision.authorization.expiresAt,
          },
        };
        const c = await commit(
          [
            pending,
            issuanceIssuedDraft(issuedBody as never),
            (ask ? grantIssuedDraft : grantIssuedV2Draft)(grantBody as never),
          ],
          options,
        );
        if (!c.ok) {
          throw new Error((failed = c.error));
        }
        const grant = results.get(k)?.grant;
        if (!grant) {
          throw new Error((failed = "ledger_unavailable"));
        }
        return refOf(grant);
      },
    });
    if (minted.ok) {
      return unsupported(k)
        ? { state: "unsupported-revision", required: APPROVAL_REVISION }
        : (viewOf(k) ?? unavailable("result_unavailable"));
    }
    // A mint the table judged and refused recorded nothing: B commits the refusal. One whose record failed left neither.
    return minted.error.code === "grant_unrecorded"
      ? unavailable(failed ?? "ledger_unavailable")
      : refuse(minted.error.code, facts);
  }

  // ---- C ----

  type Checked =
    | { readonly ok: true; readonly drafts: readonly EventDraft[] }
    | { readonly ok: false; readonly pre?: PreUse; readonly code: string };
  /** The pre-use checks of one command against its issuance (approval-contract.md:311). */
  function preUse(command: UseCommand): PreUse | undefined {
    const k = v4Key(command?.key);
    if (unsupported(k)) {
      return "unsupported-revision";
    }
    if (!k || !approvedOf(k)) {
      return "issuance-not-found";
    }
    const r = results.get(k);
    if (!r) {
      return "issuance-pending";
    }
    if (r.result.kind === REFUSED) {
      return "issuance-refused";
    }
    if (
      v4Key(command.use?.issuance) !== k ||
      canon(command.use?.effect) !== canon(command.target?.effect) ||
      !sameRun(command.target?.effect?.run)
    ) {
      return "binding-mismatch";
    }
    return undefined;
  }
  const sameRun = (r: unknown) => canon(r) === canon(run);
  /** C's checks for one use at its marker slot (J2–J4; REQ-ARCH-1008, REQ-SEC-613, -714), and its drafts. */
  function check(command: UseCommand, slot: MarkerSlot): Checked {
    const pre = preUse(command);
    if (pre) {
      return { ok: false, pre, code: SNAKE[pre] };
    }
    const k = v4Key(command.key) as string;
    const { a } = approvedOf(k) as NonNullable<ReturnType<typeof approvedOf>>;
    const r = results.get(k) as ApprovalResult;
    const issued = r.result.payload as unknown as IssuanceIssued;
    const no = (code: string): Checked => ({ ok: false, code });
    const ordinal = command.target.effect.ordinal;
    // J2: the command, its use key and the marker name one current target.
    if (
      slot.effect !== ordinal ||
      slot.attempt !== command.use.attempt ||
      command.use.round !== 0 ||
      command.target.attempt !== command.use.attempt
    ) {
      return no("binding_mismatch");
    }
    // REQ-ARCH-1008: one authenticated authorization header, in the header group, before the first intent and any C.
    const header = deps.authority().bound;
    const b0 = bound[0];
    if (
      bound.length !== 1 ||
      b0?.seq !== header.seq ||
      b0.hash !== header.hash ||
      (firstIntent !== undefined && firstIntent < b0.seq)
    ) {
      return no("grants_bound_invalid");
    }
    const origin = ordinal === a.request.effect.ordinal;
    if (issued.scopeKind === "once") {
      // J3: a once authorization is used for its exact origin target, at its first attempt, once.
      if (
        !origin ||
        command.use.attempt !== 1 ||
        command.target.args !== a.request.argsDigest ||
        command.target.requirements !== a.request.requirementDigest
      ) {
        return no("binding_mismatch");
      }
      if (consumed.has(a.approval)) {
        return no("once_consumed");
      }
    }
    const intent = intents.get(ordinal);
    const effect = deps.proposed(ordinal);
    if (
      !intent ||
      !effect ||
      canon(effect.effect) !== canon(command.target.effect) ||
      effect.argsDigest !== command.target.args
    ) {
      return no("binding_mismatch");
    }
    const g = r.grant?.payload as GrantIssued | undefined;
    if (issued.scopeKind === "standing") {
      const tool = (intent.payload as { tool?: { id?: string; version?: string } }).tool;
      const id = (g as Extract<GrantIssued, { scopeKind: "standing" }> | undefined)
        ?.toolIdentity as { tool: string; version?: string } | undefined;
      if (!id || tool?.id !== id.tool || tool?.version !== id.version) {
        return no("standing_tool_mismatch");
      }
    }
    let context: DecisionContext;
    let facts: ReturnType<typeof factsOf>;
    try {
      context = deps.current();
      facts = factsOf(effect, context);
    } catch {
      return no("revalidation_unavailable");
    }
    // REQ-SEC-714: a prepared permit is invalidated when its arguments, source selection, destination or policy generation change.
    const seal = sealOf(effect, issued.selectionDigest, context);
    const sealed = issued.seal;
    if (
      seal.policy !== sealed.policy ||
      (origin &&
        (seal.argsDigest !== sealed.argsDigest ||
          seal.selection !== sealed.selection ||
          seal.destination !== sealed.destination))
    ) {
      return no("permit_invalidated");
    }
    // REQ-SEC-613 at dispatch: the floor, the enforcement and the fidelity it was issued under, then a current decision.
    if (facts.floorDigest !== issued.current.floorDigest) {
      return no("floor_changed");
    }
    if (facts.enforcement !== issued.current.enforcement) {
      return no("enforcement_changed");
    }
    if (origin && facts.fidelity !== issued.current.fidelity) {
      return no("fidelity_changed");
    }
    const decision = deps.decisions.approved(
      effect,
      context,
      askOf(a, issued.scopeKind, "grants" in issued ? issued.grants : undefined),
    );
    if (decision.verdict !== "permit") {
      return no(decision.verdict === "deny" ? decision.reason.code : "revalidation_failed");
    }
    const drafts = deps.decisions.drafts(decision, effect, context);
    return drafts.length > 0 ? { ok: true, drafts } : no("decision_unrecorded");
  }
  const stageC = async (
    command: UseCommand,
    slot: MarkerSlot,
    options?: CallOptions,
  ): Promise<Result<readonly EventDraft[], Refusal>> => {
    options?.signal?.throwIfAborted();
    if (!(await load(options))) {
      return err(refusal("ledger_unavailable", "the run's record could not be read", ["reader"]));
    }
    const c = check(command, slot);
    if (!c.ok) {
      return err(
        refusal(c.code, "stage C refused the use; neither its decision nor the marker is written", [
          "command",
        ]),
      );
    }
    commands.set(slotKey(slot.effect, slot.attempt), command);
    return ok(c.drafts);
  };

  /** The committed receipt of one use: a dispatched marker with its C decision, or a recorded refusal. */
  function receiptOf(
    command: UseCommand | undefined,
    use: UseKey,
  ): CommittedUseReceipt | undefined {
    const k = v4Key(use?.issuance);
    const view = k ? viewOf(k) : undefined;
    if (view?.state !== "issued") {
      return undefined;
    }
    const issued = view.result as unknown as {
      scopeKind: string;
      authorization: { id: unknown };
      grant?: unknown;
      carve?: { mintedGrant: unknown };
    } & Record<string, unknown>;
    const marker = markers.get(slotKey(use.effect.ordinal, use.attempt));
    const decision = marker && uses.find((u) => u.commit === marker.commit);
    if (!command || !marker || !decision) {
      return undefined;
    }
    const now = (decision.payload as { evaluatedAt: string }).evaluatedAt;
    const current = {
      purpose: "dispatch",
      id: q(`au-${sure({ use, decision: decision.hash }).slice(7, 39)}`),
      target: command.target,
      generations: (view.result as unknown as WinningApproval & { winner: WinningApproval }).winner
        .generations,
      grantSet: {
        schema: { ...AUTHORITY_EVENT_SCHEMAS[DECIDED] },
        digest: (decision.payload as { grantSetDigest: Digest }).grantSetDigest,
      },
      extensions: [],
      expiresAt: now,
    };
    const base = { use, issued: view.result, currentDecision: ev(DECIDED, decision) };
    const authority =
      issued.scopeKind === "once"
        ? {
            kind: "approval-once",
            ...base,
            authorization: issued.authorization,
            consumption: {
              authorization: issued.authorization.id,
              use,
              marker: ev(DISPATCHED, marker),
            },
          }
        : issued.scopeKind === "run"
          ? {
              kind: "approval-run",
              ...base,
              grant: issued.carve?.mintedGrant,
              authorization: current,
            }
          : {
              kind: "approval-standing",
              ...base,
              grant: issued.carve?.mintedGrant,
              grantBinding: { kind: "origin-held", grant: issued.carve?.mintedGrant },
              authorization: current,
            };
    return {
      command,
      result: "dispatched",
      use,
      marker: ev(DISPATCHED, marker),
      authority,
      target: command.target,
    } as unknown as CommittedUseReceipt;
  }
  function refusedReceipt(e: EventEnvelope, command: UseCommand): CommittedUseReceipt | undefined {
    const p = e.payload as UseRefused;
    const k = v4Key(command.key);
    const view = k ? viewOf(k) : undefined;
    if (p.stage !== "C" || view?.state !== "issued") {
      return undefined;
    }
    return {
      command,
      result: "use-refused",
      use: command.use,
      target: command.target,
      issued: view.result,
      reason:
        typeof p.reason === "string" && p.reason.startsWith("standing-")
          ? p.reason
          : why(p.reason, USE_REFUSED),
      decision: { kind: "not-evaluated", reason: why(p.reason, USE_REFUSED) },
      refusal: ev(USE_REFUSED, e),
    } as unknown as CommittedUseReceipt;
  }

  async function consume(command: UseCommand, options?: CallOptions): Promise<ConsumeResult> {
    const operation = command?.operation;
    const unavailable = (code: string): ConsumeResult =>
      ({ kind: "unavailable", operation, reason: why(code, USE_REFUSED) }) as ConsumeResult;
    if (!(await load(options))) {
      return unavailable("ledger_unavailable");
    }
    // A committed refusal for this operation is its receipt; the same id with another request conflicts.
    const prior = isObject(operation) ? refusals.get(opKey(operation)) : undefined;
    if (prior) {
      if (canon((prior.payload as UseRefused).request) !== canon(command.request)) {
        return unavailable("operation_conflict");
      }
      const p = prior.payload as UseRefused;
      if (p.stage === "pre-use") {
        return {
          kind: "pre-use-refused",
          refusal: {
            stage: "pre-use",
            requestedKey: command.key,
            requestedTarget: command.target,
            operation,
            request: command.request,
            reason: p.reason,
            refusal: ev(USE_REFUSED, prior),
          },
        } as unknown as ConsumeResult;
      }
      const receipt = refusedReceipt(prior, command);
      return receipt
        ? ({ kind: "committed", receipt } as ConsumeResult)
        : unavailable("receipt_unavailable");
    }
    const k = v4Key(command?.key);
    // A pre-use refusal audits exactly the supplied key, operation and target: a key or target outside this run is not recorded here.
    if (!k || !isObject(operation) || !sameRun(command?.target?.effect?.run)) {
      return unavailable("issuance_not_found");
    }
    const record = async (body: Record<string, unknown>): Promise<boolean> =>
      (
        await commit(
          [
            useRefusedDraft({
              // `k` is the key's own canonical text (`v4Key`).
              key: JSON.parse(k) as UseRefused["key"],
              effect: command.target.effect.ordinal,
              operation,
              request: command.request,
              ...body,
            } as never),
          ],
          options,
        )
      ).ok;
    const pre = preUse(command);
    if (pre) {
      if (!(await record({ stage: "pre-use", reason: pre }))) {
        return unavailable("ledger_unavailable");
      }
      return consume(command, options);
    }
    if (!deps.dispatch) {
      return unavailable("dispatch_unbound");
    }
    opCommands.set(opKey(operation), command);
    let refused: string | undefined;
    const hook: MarkerHook = {
      stageC: async (slot, o) => {
        const r = await stageC(command, slot, o);
        if (!r.ok) {
          refused = r.error.code;
        }
        return r;
      },
    };
    const sent = await deps.dispatch(command, hook, options);
    if (refused !== undefined) {
      if (!(await record({ stage: "C", attempt: command.use.attempt, reason: refused }))) {
        return unavailable("ledger_unavailable");
      }
      return consume(command, options);
    }
    if (!sent.ok) {
      return unavailable(sent.error.code);
    }
    await load(options);
    const receipt = receiptOf(command, command.use);
    return receipt
      ? ({ kind: "committed", receipt } as ConsumeResult)
      : unavailable("receipt_unavailable");
  }

  const stage: ApprovalContinuationStage = {
    lookup: (key, options) =>
      serial(async (): Promise<ScopedLookup<IssuanceView>> => {
        if (!(await load(options))) {
          return {
            kind: "unavailable",
            reason: why("ledger_unavailable"),
          } as ScopedLookup<IssuanceView>;
        }
        const k = v4Key(key);
        if (unsupported(k)) {
          return UNSUPPORTED;
        }
        const view = k ? viewOf(k) : undefined;
        if (view) {
          return { kind: "visible", value: view };
        }
        const head = await deps.journal.head(stream, options);
        return {
          kind: "absent",
          proof: { schema: { ...AUTHORITY_EVENT_SCHEMAS[ISSUED] }, digest: sure({ stream, head }) },
        } as ScopedLookup<IssuanceView>;
      }),
    continue: (key, options) => serial(() => issue(key, options)),
    consume: (command, options) => serial(() => consume(command, options)),
    lookupUse: (use, options) =>
      serial(async (): Promise<ScopedLookup<CommittedUseReceipt>> => {
        if (!(await load(options))) {
          return {
            kind: "unavailable",
            reason: why("ledger_unavailable", USE_REFUSED),
          } as ScopedLookup<CommittedUseReceipt>;
        }
        if (unsupported(v4Key(use?.issuance))) {
          return UNSUPPORTED;
        }
        const marker = markers.get(slotKey(use?.effect?.ordinal, use?.attempt));
        if (!marker) {
          return {
            kind: "absent",
            proof: {
              schema: { ...AUTHORITY_EVENT_SCHEMAS[USE_REFUSED] },
              digest: sure({ run, head: await deps.reader.head(run, options) }),
            },
          } as ScopedLookup<CommittedUseReceipt>;
        }
        const command = commands.get(slotKey(use.effect.ordinal, use.attempt));
        if (command && v4Key(command.use.issuance) !== v4Key(use.issuance)) {
          return { kind: "binding-conflict" };
        }
        const receipt = receiptOf(command, use);
        return receipt
          ? { kind: "visible", value: receipt }
          : ({
              kind: "unavailable",
              reason: why("receipt_unavailable", USE_REFUSED),
            } as ScopedLookup<CommittedUseReceipt>);
      }),
    lookupUseOperation: (operation, request, options) =>
      serial(async (): Promise<ScopedLookup<CommittedUseReceipt>> => {
        if (!(await load(options))) {
          return {
            kind: "unavailable",
            reason: why("ledger_unavailable", USE_REFUSED),
          } as ScopedLookup<CommittedUseReceipt>;
        }
        // Current rights first: a receipt is never disclosed to a principal who no longer holds them.
        if (!authenticate(operation)) {
          return { kind: "not-visible" };
        }
        const prior = refusals.get(opKey(operation));
        const command = opCommands.get(opKey(operation));
        // A pre-use refusal is not a use receipt; nor is an operation never sent.
        if (!command && (!prior || (prior.payload as UseRefused).stage === "pre-use")) {
          return {
            kind: "absent",
            proof: {
              schema: { ...AUTHORITY_EVENT_SCHEMAS[USE_REFUSED] },
              digest: sure({ stream, head: await deps.journal.head(stream, options) }),
            },
          } as ScopedLookup<CommittedUseReceipt>;
        }
        if (canon(command?.request ?? (prior?.payload as UseRefused).request) !== canon(request)) {
          return { kind: "binding-conflict" };
        }
        // C0 records no command beside a dispatched marker, so after a process loss only the refusals' operations are known (ADR-209).
        const receipt = !command
          ? undefined
          : prior && (prior.payload as UseRefused).stage === "C"
            ? refusedReceipt(prior, command)
            : receiptOf(command, command.use);
        return receipt
          ? { kind: "visible", value: receipt }
          : ({
              kind: "unavailable",
              reason: why("receipt_unavailable", USE_REFUSED),
            } as ScopedLookup<CommittedUseReceipt>);
      }),
    hook: (command) => ({
      stageC: (slot, options) => serial(() => stageC(command, slot, options)),
    }),
  };
  return ok(stage);
}
