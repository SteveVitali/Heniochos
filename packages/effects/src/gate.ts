/**
 * The `EffectGate` (SD-068, SD-196; ADR-153, ADR-154; spec §5.2, §2.5 invariants 1–2, §2.8; R3 §3.3–
 * §3.7, §5.4, §5.7): the one path from a tool call that passed intake to a durable effect, over the
 * injected `RunWriter`, `LedgerReader`, `RunLease` and `DecisionPoint` seams only.
 * - `begin` (CG-1): a run-local ordinal, the one decision point, and the intent committed with the
 *   decision's drafts; a deny settles in that group; an immediate permit of a re-executable class
 *   may fold its first marker into it.
 * - `dispatch` (CG-2): the re-check of an approved call (REQ-POS-806), the run's cancellation, the
 *   last-third lease rule for at-most-once classes and the durable attempt cap, then the marker (with
 *   stage C's drafts through the SD-196 hook) before the permit is handed out.
 * - `settle` and `resolve` (CG-4, CG-5): once each, also refused by the store's unique slots.
 * - `run`: the four together; a `pure` call that completes before any other effect is intended
 *   commits intent, decision, marker and settle as one group (CG-6).
 * - A lost lease stops the gate (REQ-RUN-332): permits are aborted, cooperatively then hard, and every
 *   later call is refused with the typed stop. An effect begun by an earlier writer is never
 *   dispatched by `dispatch`, only by `recover`.
 * - `recover` (SD-072; ADR-159; R3 §6.2): the one in-doubt procedure after a takeover. It confirms the
 *   takeover's lease, stops the previous holder's compute through `ComputeFence` and checks that the
 *   stop evidence is recorded, refolds, acts on each effect by ordinal per the action table, and
 *   reports. Every write goes through the writer under the lease, and an at-most-once effect's
 *   recovery records name the stop evidence as their causes.
 */
import { type AmbientDeps, type CallOptions, type Refusal, RefusedError, type Result, ambient, callSignal, check, err, ok, refusal, requireSeams, validateConfig } from "@heniochos/contracts";
import type { RecordRef, RunResumedBody } from "@heniochos/contracts";
import type { Authorization, Decision, DecisionContext, DecisionPoint, ProposedEffect, Revalidator, RevalidationRequest } from "@heniochos/contracts/authority";
import type { ComputeFence, FenceTarget } from "@heniochos/contracts/compute";
import type {
  DecisionDrafts,
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectPreparation,
  EffectProposal,
  EffectResolution,
  EffectTicket,
  EffectView,
  EventDraft,
  LedgerReader,
  ProbeVerdict,
  RecoveringEffect,
  RecoveryReport,
  RecoveryRequest,
  ReservationHold,
  RunLease,
  RunWriter,
} from "@heniochos/contracts/run";
import { admitAttempt } from "./attempts.js";
import { effectDelivery } from "./delivery.js";
import { intendedDraft, markerDraft, resolvedDraft, settledDraft } from "./drafts.js";
import { APPROVAL_REQUESTED_KIND, type EffectRecord, type EffectTable, FOLD_KINDS, foldEvent, stateOf, viewOf } from "./fold.js";
import { planPolicy } from "./plan.js";
import { type RecoveryAction, type StopState, atMostOnce, needsStop, recoveryAction, stopOf } from "./recovery.js";

const PART = "effects";
/** The decision record every decide group carries (S3; T55): the sole decision fact, linked to the effect by its ordinal. */
export const DECISION_KIND = "authority.decision.recorded";

/** Every reason a gate call refuses, besides T28's spec and key refusals, which pass through by their own codes. */
export const GATE_REFUSALS = [
  "superseded", "ledger_unavailable", "context_run_mismatch", "decision_unavailable", "decision_drafts_invalid", "append_refused",
  "effect_unknown", "effect_settled", "effect_in_doubt", "attempt_in_flight", "recovery_required", "recheck_required", "digest_mismatch",
  "input_invalid", "authorization_mismatch", "recheck_denied", "cancelled", "lease_low", "attempt_cap_reached", "precondition_required",
  "hook_failed", "hook_refused", "hook_draft_invalid", "outcome_invalid", "effect_not_dispatched", "effect_not_unknown", "executor_failed",
  "revalidator_missing", "takeover_mismatch",
] as const;
type GateRefusal = (typeof GATE_REFUSALS)[number];

export interface EffectGateConfig {
  /** The run lease's length: an at-most-once marker needs a third of it left, or a renewal first (R3 §5.4; default 30 s). */
  readonly leaseMs?: number;
  /** How long after the cooperative stop the hard stop follows, on a lost lease (default 2 s). */
  readonly graceMs?: number;
  /** Whether an immediate permit of a re-executable class folds its first marker into CG-1 (default true). */
  readonly foldMarkers?: boolean;
  /** The attempt cap each intent's recovery plan records (default 3). */
  readonly maxAttempts?: number;
  /** The `unknown` policy per boundary each plan records (default `surface` everywhere, the C0 rule); `ask` is C1 and refused. */
  readonly onUnknown?: Partial<Record<"none" | "workspace" | "host" | "external", "surface" | "ask" | "fail">>;
  /** How long recovery's compute fence may try before its attempt ends unproven (default 10 s); reaching it never proves a stop. */
  readonly fenceMs?: number;
}
export interface EffectGateDeps extends AmbientDeps {
  readonly writer: RunWriter;
  readonly reader: LedgerReader;
  readonly lease: RunLease;
  /** The one decision point every proposed effect reaches before dispatch (REQ-ARCH-103); there is no gate without it. */
  readonly decide: DecisionPoint;
  /** The authority side's drafts of each decision, committed in the decide group (ADR-103). */
  readonly decisionDrafts: DecisionDrafts;
  /** The run's cancellation, re-checked before every marker (R3 §5.7). */
  readonly cancel?: AbortSignal;
  /** Stops a previous holder generation's executions before recovery (REQ-RUN-333; T61 implements it); without it no stop is proven. */
  readonly fence?: ComputeFence;
  /** The one path by which a recovery re-dispatch regains current authority (SD-194; T63 implements it); `recover` refuses without it. */
  readonly revalidator?: Revalidator;
  /** Keeps each unknown-delivery reservation held after recovery (REQ-SEC-717); the composer binds the budget meter's hold. */
  readonly reservations?: ReservationHold;
}
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    leaseMs: { type: "integer", minimum: 3, maximum: 86_400_000 },
    graceMs: { type: "integer", minimum: 0, maximum: 600_000 },
    foldMarkers: { type: "boolean" },
    maxAttempts: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
    onUnknown: { type: "object", additionalProperties: false, properties: Object.fromEntries(["none", "workspace", "host", "external"].map((b) => [b, { enum: ["surface", "ask", "fail"] }])) },
    fenceMs: { type: "integer", minimum: 1, maximum: 600_000 },
  },
} as const;

/** What this process holds of one effect it began: the proposal, the decision's authorization and, while an attempt runs, its permit. */
interface Live {
  readonly proposed: ProposedEffect;
  readonly ticket: EffectTicket;
  readonly authorization?: Authorization;
  attempt?: { readonly permit: DispatchPermit; readonly stop: AbortController; readonly kill: AbortController; handed: boolean };
}
/** A `pure` call running before its group commits (CG-6): flushed as CG-1 the moment any other effect is begun. */
interface PendingPure {
  readonly group: readonly EventDraft[];
  flushed?: Promise<Result<unknown, Refusal>>;
}

const no = (code: GateRefusal, reason: string): Result<never, Refusal> => err(refusal(code, reason));
const AT_MOST_ONCE = ["compensable", "irreversible"];
const iso = (ms: number) => new Date(ms).toISOString();
type Row = RecoveryReport["effects"][number];
const sameRun = (a: { readonly scope: object; readonly run: string }, b: { readonly scope: object; readonly run: string }) => a.run === b.run && JSON.stringify(a.scope) === JSON.stringify(b.scope);

/** The gate over one run's writer, reader and lease, with its decision point. Refused `seam_missing` without any of the five seams. */
export function createEffectGate(config: EffectGateConfig, deps: EffectGateDeps): EffectGate {
  requireSeams(PART, deps, ["writer", "reader", "lease", "decide", "decisionDrafts"]);
  const c = validateConfig<EffectGateConfig>(PART, CONFIG_SCHEMA, config);
  for (const [b, p] of Object.entries(c.onUnknown ?? {})) if (p === "ask") throw new RefusedError(PART, refusal("ask_unsupported", "the ask unknown policy is C1: a C0 run surfaces or fails an unknown effect", ["onUnknown", b]));
  const policy = planPolicy({ ...(c.onUnknown ? { onUnknown: c.onUnknown } : {}), ...(c.maxAttempts ? { maxAttempts: c.maxAttempts } : {}) });
  if (!policy.ok) throw new RefusedError(PART, policy.error);
  const { clock } = ambient(deps);
  const { writer, reader, lease, decide } = deps;
  const run = writer.run;
  const leaseMs = c.leaseMs ?? 30_000;
  const table: EffectTable = new Map();
  const live = new Map<number, Live>();
  const pending = new Map<number, PendingPure>();
  let next = 1;
  let stopped: EffectGate["stopped"];
  let ready: Promise<void> | undefined;

  // A lost lease is a hard stop (REQ-RUN-332): no new marker, in-flight permits aborted, then killed.
  lease.onLost((why) => {
    stopped ??= why === "superseded" ? "superseded" : "ledger_unavailable";
    for (const l of live.values()) {
      const a = l.attempt;
      if (!a) continue;
      a.stop.abort(refusal(stopped, "the run's lease was lost; this writer stops driving it"));
      const t = setTimeout(() => a.kill.abort(refusal(stopped as string, "the attempt outlived the grace period after a lost lease")), c.graceMs ?? 2_000);
      (t as { unref?: () => void }).unref?.();
    }
  });
  const halted = (): Result<never, Refusal> | undefined => (stopped ? no(stopped, "the gate stopped driving the run after its lease was lost; it appends nothing more") : undefined);
  const load = (options?: CallOptions) =>
    (ready ??= (async () => {
      for await (const e of reader.events(run, { ...options, kinds: FOLD_KINDS })) foldEvent(table, e);
      next = Math.max(next, ...[...table.keys()].map((k) => k + 1));
    })());
  /** Commits one group through the writer, folding it on success; a refused append writes nothing. `causes` name the stop evidence a recovery write follows. */
  async function commit(group: readonly EventDraft[], options?: CallOptions, causes: readonly RecordRef[] = []): Promise<Result<void, Refusal>> {
    const drafts = causes.length > 0 ? group.map((d) => ({ ...d, causes: [...causes] }) as EventDraft) : group;
    try {
      await writer.append(drafts, options);
    } catch (e) {
      return halted() ?? no("append_refused", `the group wrote nothing: ${(e as { code?: string }).code ?? "append failed"}`);
    }
    for (const d of drafts) foldEvent(table, d as never);
    return ok(undefined);
  }
  // An attempt is live only while this process holds its permit and still drives the run.
  const view = (r: EffectRecord): EffectView => viewOf(run, r, stopped === undefined && live.get(r.effect)?.attempt !== undefined);
  const withEffect = (drafts: readonly EventDraft[], effect: number) => drafts.map((d) => ({ ...d, scope: { ...d.scope, effect } }) as EventDraft);
  /** Commits the CG-1 group of every `pure` call still running before a new effect's intent (R3 CG-6). */
  async function flush(options?: CallOptions) {
    for (const [effect, p] of pending) {
      pending.delete(effect);
      p.flushed = commit(p.group, options);
      await p.flushed;
    }
  }
  function permitOf(effect: number, attempt: number, deadline: number, precondition?: EffectPreparation["precondition"]) {
    const stop = new AbortController();
    const kill = new AbortController();
    const l = live.get(effect) as Live;
    // The cooperative stop also follows the run's cancellation.
    const signal = deps.cancel ? AbortSignal.any([stop.signal, deps.cancel]) : stop.signal;
    const permit: DispatchPermit = { effect, attempt, key: l.ticket.key, fence: writer.fence, deadline: new Date(deadline).toISOString() as DispatchPermit["deadline"], signal, kill: kill.signal, ...(precondition ? { precondition } : {}) };
    l.attempt = { permit, stop, kill, handed: false };
    return l.attempt;
  }

  /** CG-1, or with `pure` the deferred CG-6 group. Returns the ticket, and with `deferPure` the pending group instead of committing it. */
  async function decideAndCommit(proposal: EffectProposal, context: DecisionContext, options: (CallOptions & { readonly immediate?: boolean; readonly deferPure?: boolean }) | undefined): Promise<Result<EffectTicket, Refusal>> {
    const stop = halted();
    if (stop) return stop;
    callSignal(options)?.throwIfAborted();
    await load(options);
    if (!sameRun(context.run, run)) return no("context_run_mismatch", "the decision context names another run than the gate's");
    const effect = next++;
    const delivery = effectDelivery({ runId: run.run, effect, argsDigest: proposal.args?.digest, spec: proposal.spec }, policy.ok ? policy.value : undefined);
    if (!delivery.ok) return delivery;
    // A repeat of an unresolved unknown effect (same tool, same argument digest) is flagged to the decision point (REQ-RUN-315).
    const repeatOf = proposal.repeatOf ?? [...table.values()].find((x) => stateOf(x, false) === "settled_unknown" && x.intent?.tool.id === proposal.tool.id && x.intent.delivery.argsDigest === proposal.args.digest)?.effect;
    const proposed = { effect: { run, ordinal: effect }, args: proposal.args, argsDigest: proposal.args.digest, requirements: proposal.requirements, origin: proposal.origin, effectClass: delivery.value.class, preview: proposal.preview, mediation: proposal.mediation, ...(repeatOf === undefined ? {} : { repeatOf }) } as ProposedEffect;
    await flush(options);
    let decision: Decision;
    try {
      decision = await decide.decide(proposed, context, options);
    } catch {
      return no("decision_unavailable", "the decision point failed; nothing was recorded and nothing is dispatched");
    }
    const drafts = withEffect(deps.decisionDrafts(decision, proposed, context) ?? [], effect);
    const verdict = decision.verdict;
    const has = (kind: string) => drafts.some((d) => d.kind === kind);
    if (!has(DECISION_KIND) || (verdict === "ask" && !has(APPROVAL_REQUESTED_KIND)) || !drafts.every((d) => typeof d.kind === "string" && d.kind.startsWith("authority."))) {
      return no("decision_drafts_invalid", "a decide group carries the decision's own authority drafts: authority.decision.recorded, and for an ask its approval request");
    }
    const cls = delivery.value.class;
    const group = [intendedDraft(effect, repeatOf === undefined ? proposal : ({ ...proposal, repeatOf } as EffectProposal), delivery.value), ...drafts];
    const tool = proposal.tool.id as EffectOutcome["tool"];
    if (verdict === "deny") group.push(settledDraft(effect, { kind: "denied", tool }, "mediated"));
    const reexecutable = cls === "pure" || cls === "observe" || (cls === "idempotent" && delivery.value.idempotency !== "precondition");
    const folded = verdict === "permit" && options?.immediate === true && (c.foldMarkers ?? true) && reexecutable && deps.cancel?.aborted !== true;
    const deadline = clock.now() + proposal.timeoutMs;
    if (folded) group.push(markerDraft(effect, { attempt: 1, fence: writer.fence.fence, deadline: new Date(deadline).toISOString() }));
    const ticket: EffectTicket = { effect: { run, ordinal: effect }, key: delivery.value.key, plan: delivery.value.recovery, verdict, folded } as EffectTicket;
    live.set(effect, { proposed, ticket, ...(verdict === "permit" ? { authorization: decision.authorization } : {}) });
    if (folded) permitOf(effect, 1, deadline);
    if (folded && cls === "pure" && options?.deferPure === true) {
      pending.set(effect, { group });
      return ok(ticket);
    }
    const r = await commit(group, options);
    if (!r.ok) return live.delete(effect), r;
    return ok(ticket);
  }

  /** REQ-POS-806: the presented call is the approved one, valid for the tool's schema, and current policy still permits it. */
  async function recheck(l: Live, r: EffectRecord, p: EffectPreparation | undefined, options?: CallOptions): Promise<Result<void, Refusal>> {
    const rc = p?.recheck;
    if (!rc) return l.ticket.verdict === "permit" ? ok(undefined) : no("recheck_required", "an approved call is re-checked at dispatch against current policy, its schema and its approved digest");
    if (rc.input.digest !== r.intent?.delivery.argsDigest || rc.input.digest !== rc.authorization.args) return no("digest_mismatch", "the presented call's canonical digest differs from the approved one");
    if (!check(rc.input.schema, rc.input.value).ok) return no("input_invalid", "the presented input does not validate against the tool's schema");
    if (!decide.verify(rc.authorization, { effect: l.proposed, generation: rc.authorization.generation })) return no("authorization_mismatch", "the authorization does not bind this effect");
    let now;
    try {
      now = await decide.revalidate(rc.authorization, l.proposed, "dispatch", options);
    } catch {
      return no("decision_unavailable", "the decision point failed to re-evaluate the approved call");
    }
    if (now.verdict === "permit") return ok(undefined);
    const tool = r.intent?.tool.id as EffectOutcome["tool"];
    const settled = await commit([settledDraft(r.effect, { kind: "abandoned", tool, reason: "recheck_denied" }, "mediated")], options);
    return settled.ok ? no("recheck_denied", "current policy no longer permits the approved call (no matching rule denies)") : settled;
  }

  async function dispatch(ticket: EffectTicket, p?: EffectPreparation, options?: CallOptions): Promise<Result<DispatchPermit, Refusal>> {
    const stop = halted();
    if (stop) return stop;
    callSignal(options)?.throwIfAborted();
    await load(options);
    const effect = ticket?.effect?.ordinal;
    const r = table.get(effect);
    const l = live.get(effect);
    if (!r || !sameRun(ticket.effect.run, run)) return no("effect_unknown", "no committed intent of this run has that ordinal");
    if (r.settled) return no("effect_settled", "an effect with a durable outcome is never dispatched again");
    if (l?.attempt) {
      if (l.attempt.handed || !l.ticket.folded) return no("attempt_in_flight", "the effect's attempt is already running");
      return (l.attempt.handed = true), ok(l.attempt.permit);
    }
    if (r.markers.length > 0) return no("effect_in_doubt", "the effect may have started under an earlier writer; only the recovery procedure dispatches it again");
    if (!l) return no("recovery_required", "an effect begun by an earlier writer is dispatched only through the recovery procedure, under current authority");
    const checked = await recheck(l, r, p, options);
    if (!checked.ok) return checked;
    const delivery = r.intent?.delivery;
    if (delivery?.idempotency === "precondition" && delivery.class === "idempotent" && !p?.precondition) return no("precondition_required", "an idempotent effect in precondition mode records its precondition read on its marker");
    const admitted = await admitAttempt(reader, run, effect, l.ticket.plan, options);
    if (admitted.kind === "capped") return no("attempt_cap_reached", "the effect's durable attempts reached its cap");
    const deadline = clock.now() + (r.intent?.timeoutMs ?? 1);
    const marker = markerDraft(effect, { attempt: admitted.attempt, fence: writer.fence.fence, deadline: new Date(deadline).toISOString(), ...(p?.precondition ? { precondition: p.precondition } : {}), ...(p?.preimage ? { preimage: p.preimage } : {}) });
    let stageC: readonly EventDraft[] = [];
    if (p?.hook) {
      let h;
      try {
        h = await p.hook.stageC({ effect, attempt: admitted.attempt, fence: writer.fence, key: l.ticket.key }, options);
      } catch {
        return no("hook_failed", "the stage-C hook failed; neither its records nor the marker were written");
      }
      if (!h.ok) return no("hook_refused", `stage C refused the dispatch: ${h.error.code}`);
      if (!h.value.every((d) => typeof d.kind === "string" && !d.kind.startsWith("effects."))) return no("hook_draft_invalid", "stage C commits its own records; the gate alone writes effects records");
      stageC = withEffect(h.value, effect);
    }
    // After every wait: the run's cancellation, then the lease for an at-most-once effect (R3 §5.4, §5.7).
    if (deps.cancel?.aborted) {
      const settled = await commit([settledDraft(effect, { kind: "abandoned", tool: r.intent?.tool.id as EffectOutcome["tool"], reason: "cancelled" }, "mediated")], options);
      return settled.ok ? no("cancelled", "the run was cancelled before this attempt's marker; the effect is abandoned") : settled;
    }
    if (AT_MOST_ONCE.includes(delivery?.class as string)) {
      const status = await lease.assertDispatchable(Math.ceil(leaseMs / 3), options);
      if (status.kind !== "held") return halted() ?? no("lease_low", "less than a third of the lease is left and it could not be renewed; an at-most-once effect is not dispatched");
    }
    const committed = await commit([marker, ...stageC], options);
    if (!committed.ok) return committed;
    const a = permitOf(effect, admitted.attempt, deadline, p?.precondition);
    a.handed = true;
    return ok(a.permit);
  }

  async function settle(effect: number, outcome: EffectOutcome, options?: CallOptions, causes?: readonly RecordRef[]): Promise<Result<EffectView, Refusal>> {
    const stop = halted();
    if (stop) return stop;
    await load(options);
    const r = table.get(effect);
    if (!r?.intent) return no("effect_unknown", "no committed intent of this run has that ordinal");
    if (r.settled) return no("effect_settled", "an effect is settled once");
    if (outcome?.tool !== r.intent.tool.id || outcome.kind === "denied") return no("outcome_invalid", "a settle names the effect's own tool; a deny settles only in its decide group");
    const last = r.markers.at(-1);
    if (outcome.kind === "abandoned" ? last !== undefined : last === undefined) return no(last ? "outcome_invalid" : "effect_not_dispatched", "only a never-dispatched effect is abandoned, and only a dispatched one has an outcome");
    // A settle about an earlier writer's attempt is written by recovery: reconstructed, never mediated (REQ-RUN-355).
    const mediation = last && last.fence < writer.fence.fence ? "reconstructed" : "mediated";
    const committed = await commit([settledDraft(effect, outcome, mediation, last?.attempt)], options, causes);
    if (!committed.ok) return committed;
    const l = live.get(effect);
    if (l?.attempt) delete l.attempt;
    return ok(view(r));
  }

  async function resolve(effect: number, resolution: EffectResolution, options?: CallOptions, causes?: readonly RecordRef[]): Promise<Result<EffectView, Refusal>> {
    const stop = halted();
    if (stop) return stop;
    await load(options);
    const r = table.get(effect);
    if (!r?.intent) return no("effect_unknown", "no committed intent of this run has that ordinal");
    if (r.settled?.outcome.kind !== "unknown" || r.resolved) return no("effect_not_unknown", "only a settled unknown is resolved, and once");
    const committed = await commit([resolvedDraft(effect, resolution)], options, causes);
    return committed.ok ? ok(view(r)) : committed;
  }

  async function runEffect(proposal: EffectProposal, context: DecisionContext, exec: (permit: DispatchPermit) => Promise<EffectOutcome>, options?: CallOptions): Promise<Result<EffectView, Refusal>> {
    const begun = await decideAndCommit(proposal, context, { ...options, immediate: true, deferPure: true });
    if (!begun.ok) return begun;
    const effect = begun.value.effect.ordinal;
    const p = pending.get(effect);
    if (begun.value.verdict !== "permit") return ok(view(table.get(effect) as EffectRecord));
    const held = live.get(effect)?.attempt;
    const permit = p && held ? ((held.handed = true), ok(held.permit)) : await dispatch(begun.value, undefined, options);
    if (!permit.ok) return permit;
    let outcome: EffectOutcome;
    try {
      outcome = await exec(permit.value);
    } catch {
      if (p && pending.delete(effect)) return live.delete(effect), no("executor_failed", "the pure computation failed before anything was recorded");
      if (p?.flushed) await p.flushed;
      await settle(effect, { kind: "unknown", tool: proposal.tool.id as EffectOutcome["tool"], reason: "executor_failed" }, options);
      return no("executor_failed", "the executor failed; its effect is settled unknown");
    }
    // CG-6: a pure call that completed before any other effect was intended commits as one group.
    if (p && pending.delete(effect)) {
      const stop = halted();
      if (stop) return stop;
      const r = await commit([...p.group, settledDraft(effect, outcome, "mediated", 1)], options);
      if (!r.ok) return r;
      delete (live.get(effect) as Live).attempt;
      return ok(view(table.get(effect) as EffectRecord));
    }
    if (p?.flushed && !(await p.flushed).ok) return no("append_refused", "the pure call's intent did not commit");
    return settle(effect, outcome, options);
  }

  // ---- In-doubt recovery (SD-072; ADR-159; R3 §6.2; REQ-RUN-340) ----

  /** Step 2: stops the previous holder generation on the run's placements; the stop counts only once its proof is a committed record of this run. */
  async function fenceCompute(t: RunResumedBody, placements: FenceTarget["placements"], options?: CallOptions): Promise<StopState> {
    if (!t.previous) return { kind: "unproven", reason: "previous_holder_unknown" };
    if (!deps.fence) return { kind: "unproven", reason: "fence_unavailable" };
    const previous = { holder: t.previous.instance, generation: t.previousFence } as Parameters<ComputeFence["stop"]>[0];
    let result;
    try {
      result = await deps.fence.stop(previous, { run, placements, deadline: iso(clock.now() + (c.fenceMs ?? 10_000)) } as FenceTarget, options);
    } catch {
      return { kind: "unproven", reason: "fence_failed" };
    }
    const stop = stopOf(result, previous, Array.isArray(placements) ? placements : []);
    if (stop.kind !== "confirmed") return stop;
    for (const p of stop.evidence.proof) {
      const e = p.stream?.kind === "run" && sameRun(p.stream.ref, run) ? await reader.get({ run, seq: p.seq, hash: p.hash }, options).catch(() => undefined) : undefined;
      if (e?.hash !== p.hash) return { kind: "unproven", reason: "stop_evidence_unrecorded" };
    }
    return stop;
  }

  /** One new attempt under current authority: revalidated, admitted by the durable count, its marker durable before the action. Returns why not, if it did not finish. */
  async function reattempt(r: EffectRecord, subject: RecoveringEffect, purpose: "resume" | "redispatch", finish: "settle" | "resolve", causes: readonly RecordRef[], request: RecoveryRequest, options?: CallOptions): Promise<string | undefined> {
    const intent = subject.intent;
    const { effect } = r;
    const ref = { run, ordinal: effect };
    // Recovery keeps the recorded identity, arguments and class (R3 §3.10 rules 2–3).
    const proposed = { ...request.actions.propose(subject), effect: ref, args: intent.args, argsDigest: intent.delivery.argsDigest, effectClass: intent.delivery.class } as ProposedEffect;
    let decision: Decision;
    try {
      decision = await (deps.revalidator as Revalidator).revalidate({ purpose, effect: ref, recorded: { kind: "none" } } as RevalidationRequest, proposed, request.context, options);
    } catch {
      return "decision_unavailable";
    }
    if (decision.verdict !== "permit") return decision.verdict === "ask" ? "recheck_pending" : "recheck_denied";
    if (deps.cancel?.aborted) return "cancelled";
    const admitted = await admitAttempt(reader, run, effect, intent.delivery.recovery, options);
    if (admitted.kind === "capped") return "attempt_cap_reached";
    const precondition = r.markers.at(-1)?.precondition;
    if (intent.delivery.class === "idempotent" && intent.delivery.idempotency === "precondition" && !precondition) return "precondition_required";
    if (atMostOnce(intent.delivery.class) && (await lease.assertDispatchable(Math.ceil(leaseMs / 3), options)).kind !== "held") return stopped ?? "lease_low";
    const deadline = clock.now() + intent.timeoutMs;
    const marked = await commit([markerDraft(effect, { attempt: admitted.attempt, fence: writer.fence.fence, deadline: iso(deadline), ...(precondition ? { precondition } : {}) })], options, causes);
    if (!marked.ok) return marked.error.code;
    live.set(effect, { proposed, ticket: { effect: ref, key: intent.delivery.key, plan: intent.delivery.recovery, verdict: "permit", folded: false } as EffectTicket, authorization: decision.authorization });
    const a = permitOf(effect, admitted.attempt, deadline, precondition);
    a.handed = true;
    let outcome: EffectOutcome;
    try {
      outcome = await request.actions.execute(subject, a.permit, options);
    } catch {
      outcome = { kind: "unknown", tool: intent.tool.id, reason: "executor_failed" } as EffectOutcome;
    }
    if (finish === "settle") return code(await settle(effect, outcome, options, causes));
    delete (live.get(effect) as Live).attempt;
    return outcome.kind === "ok" ? code(await resolve(effect, { resolution: "applied", by: "reexecution" }, options, causes)) : "reexecution_failed";
  }
  const code = (r: Result<unknown, Refusal>) => (r.ok ? undefined : r.error.code);
  const unknownOf = (r: EffectRecord): EffectOutcome => ({ kind: "unknown", tool: r.intent?.tool.id, reason: "in_doubt" }) as EffectOutcome;

  /** Settles an in-doubt effect `unknown` (reconstructed): the plan has no action left that yields a definite outcome (R3 §6.1). */
  const surface = async (r: EffectRecord, causes: readonly RecordRef[], options?: CallOptions) => (r.settled ? undefined : code(await settle(r.effect, unknownOf(r), options, causes)));

  /** R3 §4.2 step 5: settle `unknown`, run the absence-safe compensation as a new decided effect, resolve `compensated`. */
  async function compensate(r: EffectRecord, subject: RecoveringEffect, causes: readonly RecordRef[], request: RecoveryRequest, options?: CallOptions): Promise<string | undefined> {
    const helper = request.actions.compensation?.(subject);
    if (!helper) return (await surface(r, causes, options)) ?? "compensation_unavailable";
    if (!r.settled) {
      const settled = code(await settle(r.effect, unknownOf(r), options, causes));
      if (settled) return settled;
    }
    const ran = await runEffect({ ...helper.proposal, parent: r.effect } as EffectProposal, request.context, (permit) => helper.run(permit, options), options);
    if (!ran.ok || ran.value.outcome.kind !== "ok") return "compensation_failed";
    return code(await resolve(r.effect, { resolution: "compensated", by: "compensation" }, options, causes));
  }

  /** R3 §4.2 step 4: the declared probe, an `observe` helper effect. Only a read-your-writes `not_applied` is determinate; anything else falls back. */
  async function probe(r: EffectRecord, subject: RecoveringEffect, causes: readonly RecordRef[], request: RecoveryRequest, options?: CallOptions): Promise<string | undefined> {
    const helper = request.actions.probe?.(subject);
    let verdict: ProbeVerdict | undefined;
    if (helper) {
      const ran = await runEffect({ ...helper.proposal, parent: r.effect } as EffectProposal, request.context, async (permit) => {
        const answer = await helper.run(permit, options);
        verdict = answer.verdict;
        return answer.outcome;
      }, options);
      if (!ran.ok || (verdict?.verdict === "not_applied" && helper.consistency !== "read-your-writes")) verdict = undefined;
    }
    if (verdict?.verdict === "applied") return r.settled ? code(await resolve(r.effect, { resolution: "applied", by: "probe" }, options, causes)) : code(await settle(r.effect, verdict.outcome, options, causes));
    if (verdict?.verdict === "not_applied") return r.settled ? code(await resolve(r.effect, { resolution: "not_applied", by: "probe" }, options, causes)) : reattempt(r, subject, "redispatch", "settle", causes, request, options);
    if (subject.intent.delivery.recovery.fallback === "compensate") return compensate(r, subject, causes, request, options);
    return (await surface(r, causes, options)) ?? "probe_indeterminate";
  }

  /** Step 4 for one effect: the table's action under the stop-evidence requirement, and its report row. */
  async function act(r: EffectRecord, stop: StopState, request: RecoveryRequest, options?: CallOptions): Promise<Row | undefined> {
    const intent = r.intent;
    if (!intent) return undefined;
    const found = stateOf(r, false);
    const cls = intent.delivery.class;
    const subject: RecoveringEffect = { effect: r.effect, intent, attempt: r.markers.at(-1)?.attempt ?? 0 };
    const causes = atMostOnce(cls) && stop.kind === "confirmed" ? stop.evidence.proof : [];
    let action: RecoveryAction = recoveryAction(found, cls, intent.delivery.recovery);
    let reason: string | undefined;
    if (needsStop(action, cls) && stop.kind !== "confirmed") [action, reason] = ["quarantine", stop.reason];
    else if (action === "dispatch") reason = await reattempt(r, subject, "resume", "settle", causes, request, options);
    else if (action === "recompute" || action === "reexecute") reason = await reattempt(r, subject, "redispatch", r.settled ? "resolve" : "settle", causes, request, options);
    else if (action === "probe") reason = await probe(r, subject, causes, request, options);
    else if (action === "compensate") reason = await compensate(r, subject, causes, request, options);
    else if (action === "surface") reason = await surface(r, causes, options);
    return { effect: r.effect, tool: intent.tool.id, class: cls, key: intent.delivery.key, found, action, state: stateOf(r, false), attempts: new Set(r.markers.map((m) => m.attempt)).size, ...(reason ? { reason } : {}) } as Row;
  }

  async function recover(request: RecoveryRequest, options?: CallOptions): Promise<Result<RecoveryReport, Refusal>> {
    const stop0 = halted();
    if (stop0) return stop0;
    callSignal(options)?.throwIfAborted();
    if (!deps.revalidator) return no("revalidator_missing", "recovery regains current authority only through the injected revalidate seam");
    const t = request?.takeover;
    // 1. Acquire: the gate's writer holds the run at the fence its takeover raised, and the lease is held.
    if (t?.fence !== writer.fence.fence) return no("takeover_mismatch", "recovery runs under the writer at the fence its takeover raised");
    const status = await lease.renew(options);
    if (status.kind !== "held") return halted() ?? no(status.kind === "lost" && status.why === "superseded" ? "superseded" : "ledger_unavailable", "the takeover's lease is not held");
    const steps: RecoveryReport["steps"][number][] = ["acquire"];
    // 2. Fence compute, before any in-doubt effect is touched (REQ-RUN-333).
    const stop = await fenceCompute(t, request.placements, options);
    steps.push("fence");
    // 3. Fold from committed facts only, after the fence.
    table.clear();
    ready = undefined;
    await load(options);
    steps.push("fold");
    // 4. Act per effect state, by ordinal (R3 §6.2 step 3); helper effects begun here are not acted on again.
    const rows: Row[] = [];
    const interrupted: RecoveryReport["interrupted"][number][] = [];
    for (const r of [...table.values()].sort((a, b) => a.effect - b.effect)) {
      const h = halted();
      if (h) return h;
      if (r.intent && stateOf(r, false) === "in_doubt") interrupted.push({ effect: r.effect, tool: r.intent.tool.id, attempt: r.markers.at(-1)?.attempt, key: r.intent.delivery.key } as RecoveryReport["interrupted"][number]);
      const row = await act(r, stop, request, options);
      if (row) rows.push(row);
    }
    steps.push("act");
    // 5. Report: what is left uncertain keeps its reservation held, and no success closure is admissible while it is (REQ-SEC-717).
    const uncertain = rows.filter((row) => row.state === "in_doubt" || row.state === "settled_unknown");
    const unknown = uncertain.map((row) => {
      const policy = table.get(row.effect)?.intent?.delivery.recovery.onUnknown ?? "surface";
      return { effect: row.effect, policy, ...(policy === "ask" ? { refused: "ask_unsupported" } : {}) };
    });
    const held: RecoveryReport["held"][number][] = [];
    for (const row of uncertain) {
      const refs = table.get(row.effect)?.refs ?? [];
      const h = deps.reservations && refs.length > 0 ? await deps.reservations.hold({ run, ordinal: row.effect } as never, refs.slice(-4), options).catch(() => undefined) : undefined;
      if (h?.ok) held.push(row.effect);
    }
    steps.push("report");
    return ok({
      run,
      steps,
      takeover: { fence: t.fence, previousFence: t.previousFence, reason: t.reason },
      stop,
      effects: rows,
      interrupted,
      unknown,
      held,
      ...(unknown.some((u) => u.policy === "fail") ? { end: { kind: "failed", reason: "unresolved_effects" } } : {}),
      successClosure: uncertain.length > 0 ? "refused" : "admissible",
    } as RecoveryReport);
  }
  return {
    begin: (proposal, context, options) => decideAndCommit(proposal, context, { ...options, deferPure: false }),
    dispatch,
    settle: (effect, outcome, options) => settle(effect, outcome, options),
    resolve: (effect, resolution, options) => resolve(effect, resolution, options),
    run: runEffect,
    recover,
    async view(effect, options) {
      await load(options);
      const r = table.get(effect);
      return r?.intent ? ok(view(r)) : no("effect_unknown", "no committed intent of this run has that ordinal");
    },
    get stopped() {
      return stopped;
    },
  };
}
