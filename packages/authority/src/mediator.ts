/**
 * The ApprovalMediator (SD-119; REQ-SEC-609, -614, -624, -625, -627, REQ-ARCH-815; S7 §4.1, §4.5,
 * §5.2; ADR-218). The one trusted holder of a run's privileged answer handle: it builds the run's
 * approval stage A itself, and no member returns it, so a client holds only data.
 *
 * - **Durable resources.** Approvals are the run's committed records, reached through `list`, `watch`
 *   and `answer` (with `reconcile` for an operation whose outcome was lost). The mediator never sends a
 *   permission request: `watch` re-lists on an injected wake-up hint, and a hint is never an answer.
 * - **Identity.** Every call is authorized through the principal boundary (T31's `authorize`), and the
 *   decider is the authenticated auth session's principal and kind, never a submission's claim: the
 *   operation is built from the session, a submission keeps only its typed members, and the stage's
 *   `approver` answers from the sessions the boundary still authorizes.
 * - **Typed holds** (REQ-SEC-624). An unreachable route, absent enforcement, a shown scope not bound to
 *   the recorded requirement digest, or an authoritative clock whose uncertainty reaches the deadline
 *   turns the controls off and an answer into `unavailable` with that reason; a failed append is the
 *   stage's `unavailable`; a passed deadline is the stage's deadline denial. None is ever an approval.
 * - **History.** A resolution and what issuance then did are separate history items, so a historical
 *   approval is never shown as a current permission (REQ-SEC-627), and a record at another contract
 *   revision is never listed (REQ-ARCH-815).
 * - **Resume** (T63). `resume` is the system-only slice T63's revalidator works through: the recorded
 *   approvals, and stage A's own re-decision and system denials. It holds no answer handle.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type RecordRef,
  type Refusal,
  type Result,
  canonicalize,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  AnswerCallResult,
  AnswerReceipt,
  ApprovalContinuation,
  ApprovalHistoryItem,
  ApprovalRequested,
  ApprovalResolved,
  ApprovalView,
  AuthenticatedSubmission,
  PrincipalAuthSession,
  ProposedEffect,
  ScopedLookup,
} from "@heniochos/contracts/authority";
import type { OperationRef } from "@heniochos/contracts/run";
import type { Approver, ApproverKind } from "./approval.js";
import { displayScope } from "./authoring.js";
import { normalizeRequirements } from "./decide.js";
import type { LocalIdentity } from "./identity.js";
import { AUTHORITY_EVENT_SCHEMAS, currentRevision } from "./kinds.js";
import type { ResumeApprovals } from "./revalidate.js";
import { type ApprovalStageDeps, createApprovalStage } from "./stage.js";

const REQUESTED = "authority.approval.requested";
const RESOLVED = "authority.approval.resolved";
/** The principal methods each call declares (`PRINCIPAL_METHODS.approvals`). */
const CALLS = {
  answer: { method: "approvals.answer", action: "approval.answer" },
  list: { method: "approvals.list", action: "approval.answer" },
  watch: { method: "approvals.watch", action: "approval.answer" },
} as const;
/** The approver kind an authenticated auth session answers as; any other session kind answers as none. */
const KINDS: Partial<Readonly<Record<PrincipalAuthSession["kind"], ApproverKind>>> = {
  human: "human",
  reviewer: "reviewer",
};
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const why = (code: string) => ({ code, schema: { ...AUTHORITY_EVENT_SCHEMAS[RESOLVED] } });

export interface ApprovalMediatorDeps extends Omit<ApprovalStageDeps, "approver"> {
  /** The principal boundary (T31's `LocalIdentity.authorize`): the only source of a decider's identity. */
  readonly identity: Pick<LocalIdentity, "authorize">;
  /** The effect as its caller proposes it, from its durable proposing step: the scope a view shows. */
  readonly proposed: (effect: number) => ProposedEffect | undefined;
  /** Stage B's lookup, for what issuance did after an approval (`ApprovalContinuationStage.lookup`). */
  readonly issuance?: Pick<ApprovalContinuation, "lookup">;
  /** Whether the approval route is bound and reachable now; true when absent. */
  readonly channel?: () => boolean;
  /** The authoritative clock's uncertainty now, in milliseconds (an unreconciled crash interval); 0 when absent. */
  readonly uncertainty?: () => number;
  /** Whether the effect's enforcement is available now (its placement's probe); true when absent. */
  readonly enforcement?: (effect: number) => boolean;
  /** A wake-up hint `watch` waits on before it lists again; never an answer channel. */
  readonly wake?: (options?: CallOptions) => Promise<void>;
}
export interface ApprovalMediator {
  list(
    credential: unknown,
    options?: CallOptions,
  ): Promise<Result<readonly ApprovalView[], Refusal>>;
  watch(
    credential: unknown,
    options?: CallOptions,
  ): AsyncIterable<Result<readonly ApprovalView[], Refusal>>;
  answer(
    credential: unknown,
    operation: string,
    submission: AuthenticatedSubmission,
    options?: CallOptions,
  ): Promise<Result<AnswerCallResult, Refusal>>;
  /** An operation whose outcome the client lost, looked up under current rights; it never answers again. */
  reconcile(
    credential: unknown,
    operation: string,
    request: AuthenticatedSubmission["request"],
    options?: CallOptions,
  ): Promise<Result<ScopedLookup<AnswerReceipt>, Refusal>>;
  /** The authentication stages B and C check an operation's principal with, now; data only. */
  approver(operation: OperationRef): Approver | undefined;
  /** The system-only slice a resume works through (SD-120; T63's revalidator): the recorded approvals, stage A's re-decision, its deadline denial and its `resume-invalidated` denial. It never answers. */
  readonly resume: ResumeApprovals;
}

interface Entry {
  readonly approval: string;
  readonly request: ApprovalRequested;
  readonly binding: ApprovalView["binding"];
  readonly resolved?: { readonly body: ApprovalResolved; readonly record: RecordRef };
}
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const refOf = (e: EventEnvelope): RecordRef =>
  ({ stream: e.stream, seq: e.seq, hash: e.hash }) as unknown as RecordRef;
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const k of Reflect.ownKeys(v)) {
      freeze((v as Record<string | symbol, unknown>)[k]);
    }
    Object.freeze(v);
  }
  return v;
};

/** One run's trusted mediator over its committed record and the principal boundary. */
export function createApprovalMediator(
  deps: ApprovalMediatorDeps,
): Result<ApprovalMediator, Refusal> {
  if (
    !isObject(deps) ||
    typeof deps.identity?.authorize !== "function" ||
    typeof deps.proposed !== "function" ||
    !isObject(deps.reader)
  ) {
    return err(
      refusal(
        "config_invalid",
        "the mediator takes the stage's deps, the principal boundary and the proposed effects",
        ["deps"],
      ),
    );
  }
  const sessions = new Map<string, unknown>();
  const approver = (operation: OperationRef): Approver | undefined => {
    const s = sessions.get(operation?.principal);
    if (!s || !deps.identity.authorize(s, CALLS.answer).ok) {
      return undefined;
    }
    const kind = KINDS[(s as PrincipalAuthSession).kind];
    return kind ? Object.freeze({ kind, principal: operation.principal }) : undefined;
  };
  const { run, sink, reader, route, point, current, wait, clock, ids, random } = deps;
  const made = createApprovalStage({
    run,
    sink,
    reader,
    route,
    point,
    current,
    wait,
    ...(clock ? { clock } : {}),
    ...(ids ? { ids } : {}),
    ...(random ? { random } : {}),
    approver,
  });
  if (!made.ok) {
    return made;
  }
  const stage = made.value;
  const now = () => (clock ?? { now: () => Date.now() }).now();

  /** The boundary's verdict on `credential` for `call`; an authorized session is the one the stage's `approver` answers from. */
  function authorize(credential: unknown, call: (typeof CALLS)[keyof typeof CALLS]) {
    const a = deps.identity.authorize(credential, call);
    if (a.ok) {
      sessions.set(a.value.subject.principal, credential);
    }
    return a;
  }
  const opOf = (principal: string, id: string) =>
    ({ scope: run.scope, principal, id }) as unknown as OperationRef;
  /** The run's current approvals: the stage's pending ones, then each committed resolution at the current revision. */
  async function entries(options?: CallOptions): Promise<Result<readonly Entry[], Refusal>> {
    const pending = await stage.pending(options);
    if (!pending.ok) {
      return pending;
    }
    const requests = new Map<string, ApprovalRequested>();
    const resolved = new Map<string, NonNullable<Entry["resolved"]>>();
    try {
      for await (const e of reader.events(run, { ...options, kinds: [REQUESTED, RESOLVED] })) {
        const p = e.payload as { readonly approval?: unknown } | null;
        if (!currentRevision(e) || typeof p?.approval !== "string") {
          continue;
        }
        if (e.kind === REQUESTED && !requests.has(p.approval)) {
          requests.set(p.approval, p as unknown as ApprovalRequested);
        } else if (e.kind === RESOLVED && requests.has(p.approval) && !resolved.has(p.approval)) {
          resolved.set(p.approval, { body: p as unknown as ApprovalResolved, record: refOf(e) });
        }
      }
    } catch {
      return err(refusal("ledger_unavailable", "the run's record could not be read", ["reader"]));
    }
    // A resolution committed between the two reads makes the approval resolved, never listed twice.
    const out: Entry[] = pending.value
      .filter((p) => !resolved.has(p.approval))
      .map((p) => ({ approval: p.approval, request: p.request, binding: p.binding }));
    for (const [approval, r] of resolved) {
      out.push({
        approval,
        request: requests.get(approval) as ApprovalRequested,
        binding: r.body.bindingDigest,
        resolved: r,
      });
    }
    return ok(
      out.sort(
        (a, b) =>
          a.request.effect.ordinal - b.request.effect.ordinal || (a.approval < b.approval ? -1 : 1),
      ),
    );
  }
  /** The exact scope the ask records, when the proposing step's requirements digest to its requirement digest. */
  function scopeOf(r: ApprovalRequested): readonly string[] | undefined {
    const e = deps.proposed(r.effect.ordinal);
    const n = e ? normalizeRequirements(e.requirements) : undefined;
    return n && !("code" in n) && n.digest === r.requirementDigest
      ? n.list.flatMap(displayScope)
      : undefined;
  }
  function controlsOf(a: Entry, bound: boolean): ApprovalView["controls"] {
    const off = (reason: NonNullable<ApprovalView["controls"]["reason"]>, deny = false) => ({
      deny,
      approve: false,
      reason,
    });
    if (a.resolved) {
      return off("already_resolved");
    }
    if (deps.channel?.() === false) {
      return off("route_unavailable");
    }
    if (!bound) {
      return off("scope_unbound", true);
    }
    if (deps.enforcement?.(a.request.effect.ordinal) === false) {
      return off("enforcement_unavailable", true);
    }
    const [u, at, deadline] = [deps.uncertainty?.() ?? 0, now(), Date.parse(a.request.deadline)];
    // An uncertain clock near the deadline holds an approval: the true time may already be past it.
    if (!(u >= 0) || (at < deadline && at + u >= deadline)) {
      return off("clock_uncertain", true);
    }
    return { deny: true, approve: true };
  }
  async function historyOf(
    a: Entry,
    options?: CallOptions,
  ): Promise<readonly ApprovalHistoryItem[]> {
    const r = a.resolved;
    if (!r) {
      return [];
    }
    const b = r.body as ApprovalResolved & {
      readonly decider: { readonly kind: string; readonly id?: string };
      readonly answerId?: string;
    };
    const out: ApprovalHistoryItem[] = [
      {
        kind: "answered",
        result: b.resolution,
        decider: b.decider.id ?? b.decider.kind,
        record: r.record,
      },
    ];
    if (b.resolution !== "approved" || !deps.issuance) {
      return out;
    }
    const q = (id: string) => ({ scope: run.scope, id });
    const l = await deps.issuance.lookup(
      { approval: q(a.approval), winningAnswer: q(b.answerId as string), ordinal: 1 } as never,
      options,
    );
    const v =
      l.kind === "visible"
        ? (l.value as {
            readonly state: string;
            readonly result?: {
              readonly resultRef: { readonly record: RecordRef };
              readonly reason?: { readonly code: string };
            };
          })
        : undefined;
    if (v?.state === "issued" && v.result) {
      out.push({ kind: "issued", record: v.result.resultRef.record });
    } else if (v?.state === "refused" && v.result) {
      out.push({
        kind: "dispatch-refused",
        code: v.result.reason?.code ?? "issuance_refused",
        record: v.result.resultRef.record,
      });
    }
    return out;
  }
  async function views(
    generation: number,
    options?: CallOptions,
  ): Promise<Result<readonly ApprovalView[], Refusal>> {
    const all = await entries(options);
    if (!all.ok) {
      return all;
    }
    const out: ApprovalView[] = [];
    for (const a of all.value) {
      const r = a.request;
      const scope = scopeOf(r);
      const state = (a.resolved?.body.resolution ?? "pending") as ApprovalView["state"];
      out.push({
        approval: a.approval,
        run,
        effect: r.effect.ordinal,
        generation,
        state,
        class: r.approvalClass,
        deadline: r.deadline,
        binding: a.binding,
        scope: scope ?? [],
        offered: [...r.offeredScopes],
        preview: { ref: r.preview, complete: true },
        controls: controlsOf(a, scope !== undefined),
        history: await historyOf(a, options),
      });
    }
    return ok(freeze(structuredClone(out)));
  }
  async function list(
    credential: unknown,
    call: (typeof CALLS)[keyof typeof CALLS],
    options?: CallOptions,
  ): Promise<Result<readonly ApprovalView[], Refusal>> {
    const who = authorize(credential, call);
    return who.ok ? views(who.value.generation, options) : who;
  }

  const mediator: ApprovalMediator = {
    list: (credential, options) => list(credential, CALLS.list, options),
    async *watch(credential, options) {
      let last: string | undefined;
      for (;;) {
        if (options?.signal?.aborted) {
          return;
        }
        const l = await list(credential, CALLS.watch, options);
        const text = l.ok ? (canonicalize(l.value) as { value?: string }).value : undefined;
        if (!l.ok || text !== last) {
          yield l;
        }
        if (!l.ok || !deps.wake) {
          return;
        }
        last = text;
        try {
          await deps.wake(options);
        } catch {
          return;
        }
      }
    },
    async answer(credential, operation, submission, options) {
      const who = authorize(credential, CALLS.answer);
      if (!who.ok) {
        return who;
      }
      if (typeof operation !== "string" || !ID.test(operation)) {
        return err(
          refusal("invalid_params", "an operation id is a short identifier the client chose", [
            "operation",
          ]),
        );
      }
      const op = opOf(who.value.subject.principal, operation);
      const s = submission as Partial<AuthenticatedSubmission> | undefined;
      const choice = s?.choice;
      // Only the typed members reach the stage: no decider, principal, time or presence a client supplies.
      const typed = {
        approval: { scope: s?.approval?.scope, id: s?.approval?.id },
        binding: s?.binding,
        request: s?.request,
        choice: {
          approve: choice?.approve,
          scope: choice?.scope,
          ...(choice?.pattern !== undefined ? { pattern: choice.pattern } : {}),
        },
      } as unknown as AuthenticatedSubmission;
      const all = await entries(options);
      if (!all.ok) {
        return ok({
          kind: "unavailable",
          operation: op,
          reason: why(all.error.code),
        } as AnswerCallResult);
      }
      const a = all.value.find((x) => x.approval === typed.approval.id && !x.resolved);
      const controls = a ? controlsOf(a, scopeOf(a.request) !== undefined) : undefined;
      if (controls && !(choice?.approve === true ? controls.approve : controls.deny)) {
        return ok({
          kind: "unavailable",
          operation: op,
          reason: why(controls.reason as string),
        } as AnswerCallResult);
      }
      return ok(await stage.answer(op, typed, options));
    },
    async reconcile(credential, operation, request, options) {
      const who = authorize(credential, CALLS.answer);
      if (!who.ok) {
        return who;
      }
      if (typeof operation !== "string" || !ID.test(operation)) {
        return err(
          refusal("invalid_params", "an operation id is a short identifier the client chose", [
            "operation",
          ]),
        );
      }
      return ok(
        await stage.lookupAnswer(opOf(who.value.subject.principal, operation), request, options),
      );
    },
    approver,
    resume: Object.freeze({
      recorded: (options?: CallOptions) => entries(options),
      revalidate: (
        approval: string,
        effect: ProposedEffect,
        context: Parameters<ResumeApprovals["revalidate"]>[2],
        options?: CallOptions,
      ) => stage.revalidate(approval, effect, context, options),
      expire: (approval: string, options?: CallOptions) => stage.expire(approval, options),
      invalidate: (approval: string, options?: CallOptions) =>
        stage.cancel(approval, "resume-invalidated", options),
    }),
  };
  return ok(Object.freeze(mediator));
}
