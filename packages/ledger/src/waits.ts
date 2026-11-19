/**
 * The C0 persisted wait (SD-074, SD-199; T42; spec §5.1; R5 §2.2–§2.4, §4.1–§4.5; REQ-RUN-601, -603,
 * -615, -624, REQ-ARCH-220). A wait is an unresolved condition in the run's own record, never a
 * Promise, a timer or a queue: `ledger.run.suspended` carries the run's open waits (their identities,
 * the records they bind, deadlines as instants, captured content by reference only), its
 * accumulated counters and the last confirmed instant, and a fold over the run's committed events
 * says, at an instant the caller gives, which wait is pending, due, expired or resolved.
 * - **Triggers.** C0 admits the run-local sources (a timer, a HITL response, an input) on the wait
 *   and manual tiers; cron, interval and source triggers and the deadline and scheduler tiers are
 *   refused with a typed reason.
 * - **TTL (Amendment 1, A-17).** An approval wait's target acceptance TTL is its request's recorded
 *   deadline (REQ-RUN-336), which the fold reads from the request itself; every other wait is held
 *   and no clock expires it.
 * - **Restart.** A stop nobody recorded is reconstructed by the next holder with the counters carried
 *   unchanged and the interval whose activity is unknown recorded as uncertain.
 * - **Long HITL (OQ-12 A).** C0 has no long-HITL profile: `longHitl` refuses with SD-199's value and
 *   the earliest bound, and relaxes no default.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type EventEnvelope,
  type Refusal,
  type Result,
  type RunRef,
  type RunSuspendedBody,
  ambient,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  C0_TRIGGER_SOURCES,
  C0_WAIT_TIERS,
  type DriverStop,
  type EventDraft,
  type ExecutionEnvelopePolicy,
  HITL_CLOCKS,
  LONG_HITL_REFUSAL,
  type LedgerReader,
  type LongHitlRefusal,
  type RunWriter,
  type TriggerSpec,
  type WaitCounters,
  type WaitRecord,
} from "@heniochos/contracts/run";
import { CREATED, TERMINAL_KINDS } from "./header.js";

export const SUSPENDED_KIND = "ledger.run.suspended";
/** The committed schema the suspension draft names; a test holds it equal to its file. */
export const WAIT_SCHEMAS = Object.freeze({
  [SUSPENDED_KIND]: {
    id: "heniochos/ledger/run-suspended@1",
    digest: "sha256:04d32bf822b6be17b491a131f3543a123819d29c1bcd416935d1f124c41deecf",
  },
} as const);
/** At most this many waits per suspension (the body's bound). */
export const MAX_WAITS = 16;
/** The facts that end a crash loop, as T41's resumer counts them: a park no longer holds after one. */
const PROGRESS = ["ledger.step.closed", "ledger.turn.closed", "ledger.input.received"];
const APPROVAL_REQUESTED = "authority.approval.requested";
const no = (
  code: string,
  why: string,
  path: readonly (string | number)[] = [],
): Result<never, Refusal> => err(refusal(code, why, path));
const iso = (ms: number) => new Date(ms).toISOString();

/** The C0 source and tier check a trigger and a wait share. */
function admitC0(kind: unknown, tier: unknown): Result<void, Refusal> {
  if (!(C0_TRIGGER_SOURCES as readonly unknown[]).includes(kind)) {
    return no(
      "unsupported_source",
      "cron, interval and source triggers are C2; C0 admits a timer, a HITL response or an input",
      ["source", "kind"],
    );
  }
  if (!(C0_WAIT_TIERS as readonly unknown[]).includes(tier)) {
    return no(
      "tier_unsupported",
      "the deadline waker is C1 and the full scheduler C2; C0 has the wait and manual tiers only",
      ["tier"],
    );
  }
  return ok(undefined);
}
/** C0 trigger admission (REQ-RUN-603, REQ-ARCH-220): a run-local source on the wait or manual tier, targeting the run itself. */
export function admitTrigger(spec: TriggerSpec, run?: RunRef): Result<TriggerSpec, Refusal> {
  const c0 = admitC0(spec?.source?.kind, spec?.tier);
  if (!c0.ok) {
    return c0;
  }
  if (
    spec.target?.kind !== "run" ||
    (run && (spec.target.run.run !== run.run || spec.target.run.scope.store !== run.scope.store))
  ) {
    return no("target_unsupported", "a C0 trigger is run-local: its target is the run that waits", [
      "target",
    ]);
  }
  return ok(spec);
}

/** An approval wait over a committed `authority.approval.requested` record: its TTL is the request's deadline (A-17). */
export function approvalWait(
  request: EventEnvelope,
  id: string,
  content?: WaitRecord["content"],
): Result<WaitRecord, Refusal> {
  const p = request?.payload as {
    approval?: string;
    deadline?: string;
    effect?: { ordinal?: number };
  } | null;
  if (
    request?.kind !== APPROVAL_REQUESTED ||
    typeof p?.deadline !== "string" ||
    typeof p.approval !== "string"
  ) {
    return no("binding_invalid", "an approval wait binds a committed approval request", [
      "request",
    ]);
  }
  const effect = request.scope.effect ?? p.effect?.ordinal;
  return ok({
    id,
    source: {
      kind: "hitl_response",
      approval: p.approval,
      effect,
      request: { seq: request.seq, hash: request.hash },
    },
    tier: "wait",
    ttl: { kind: "deadline", at: p.deadline },
    ...(content ? { content } : {}),
  } as WaitRecord);
}

/** What a driver records at a durable boundary: the run's open waits and its accumulated counters. */
export interface Suspension {
  readonly waits: readonly WaitRecord[];
  readonly counters: WaitCounters;
  readonly driverStop?: DriverStop;
}
/** The `ledger.run.suspended` draft (REQ-RUN-601), each wait admitted at C0; its clock is confirmed now. */
export function suspendedDraft(s: Suspension, deps: AmbientDeps = {}): Result<EventDraft, Refusal> {
  const waits = s?.waits ?? [];
  if (waits.length > MAX_WAITS) {
    return no("waits_over_limit", `a suspension records at most ${MAX_WAITS} waits`, ["waits"]);
  }
  if (new Set(waits.map((w) => w.id)).size !== waits.length) {
    return no("wait_duplicate", "each wait has its own identity", ["waits"]);
  }
  for (const [i, w] of waits.entries()) {
    const admitted = admitC0(w?.source?.kind, w?.tier);
    if (!admitted.ok) {
      return no(admitted.error.code, admitted.error.reason, [
        "waits",
        i,
        ...(admitted.error.path ?? []),
      ]);
    }
    // Amendment 1, A-17: only an approval has a target acceptance TTL, its deadline; every other wait is held.
    if ((w.source.kind === "hitl_response") !== (w.ttl.kind === "deadline")) {
      return no(
        "ttl_unsupported",
        "an approval wait's TTL is its request's deadline, and any other wait is held",
        ["waits", i, "ttl"],
      );
    }
  }
  const body: RunSuspendedBody = {
    waits,
    counters: s.counters,
    clock: { confirmedAt: iso(ambient(deps).clock.now()) },
    ...(s.driverStop ? { driverStop: s.driverStop } : {}),
  } as RunSuspendedBody;
  return ok({
    kind: SUSPENDED_KIND,
    schema: WAIT_SCHEMAS[SUSPENDED_KIND],
    payload: body,
  } as unknown as EventDraft);
}

/** One wait as the fold reads it at an instant: `due` and `expired` are actionable, `resolved` was answered, `pending` waits on. */
export interface WaitView {
  readonly record: WaitRecord;
  readonly state: "pending" | "due" | "expired" | "resolved";
  /** The instant it becomes due or expires: a timer's, or the approval request's recorded deadline. A held wait has none. */
  readonly at?: string;
}
export interface Position {
  readonly seq: number;
  readonly hash: string;
}
/** A run's wait facts from its committed events alone. */
export interface WaitFacts {
  readonly run: RunRef;
  readonly head?: Position;
  readonly terminal?: Position;
  /** The parent run's id from `ledger.run.created`. */
  readonly parent?: string;
  /** The crash-loop park, while no unpark or progress fact follows it. */
  readonly parked?: Position;
  /** The latest suspension and whether a takeover followed it. */
  readonly suspended?: {
    readonly at: Position;
    readonly body: RunSuspendedBody;
    readonly resumedSince: boolean;
  };
  readonly waits: readonly WaitView[];
  /** Some wait is due, expired or resolved, or the run stopped with none: a resume has work to do. */
  readonly ready: boolean;
}
const pos = (e: EventEnvelope): Position => ({ seq: e.seq, hash: e.hash as string });

/** Folds the run's committed events into its wait facts at `now` (milliseconds on the caller's clock); nothing is appended. */
export async function readWaits(
  reader: LedgerReader,
  run: RunRef,
  now: number,
  options?: CallOptions,
): Promise<WaitFacts> {
  let head: Position | undefined;
  let terminal: Position | undefined;
  let parked: Position | undefined;
  let parent: string | undefined;
  let last:
    { at: Position; body: RunSuspendedBody; seq: number; resumedSince: boolean } | undefined;
  const deadlines = new Map<string, string>();
  const left = new Set<number>();
  const inputs = new Map<string, number>();
  for await (const e of reader.events(run, options)) {
    head = pos(e);
    const p = e.payload as Record<string, unknown> | null;
    if (e.kind === CREATED) {
      parent = (p?.parent as { run?: string } | undefined)?.run;
    } else if (TERMINAL_KINDS.includes(e.kind)) {
      terminal = pos(e);
    } else if (e.kind === "ledger.run.parked") {
      parked = pos(e);
    } else if (e.kind === "ledger.run.unparked") {
      parked = undefined;
    } else if (e.kind === SUSPENDED_KIND) {
      last = { at: pos(e), body: e.payload as RunSuspendedBody, seq: e.seq, resumedSince: false };
    } else if (e.kind === "ledger.run.resumed" && last) {
      last.resumedSince = true;
    } else if (
      e.kind === APPROVAL_REQUESTED &&
      typeof p?.approval === "string" &&
      typeof p.deadline === "string"
    ) {
      deadlines.set(p.approval, p.deadline);
    } else if (
      (e.kind === "effects.effect.settled" || e.kind === "effects.effect.dispatched") &&
      e.scope.effect !== undefined
    ) {
      left.add(e.scope.effect);
    }
    if (e.kind === "ledger.input.received" && typeof p?.operationId === "string") {
      inputs.set(p.operationId, e.seq);
    }
    const settled =
      e.kind === "effects.effect.settled" &&
      (p?.outcome as { kind?: string } | undefined)?.kind !== "unknown";
    if (PROGRESS.includes(e.kind) || settled) {
      parked = undefined;
    }
  }
  const waits = (last?.body.waits ?? []).map((w): WaitView => {
    const s = w.source;
    if (s.kind === "timer") {
      return { record: w, state: now >= Date.parse(s.at) ? "due" : "pending", at: s.at };
    }
    if (s.kind === "input") {
      return {
        record: w,
        state: (inputs.get(s.operation) ?? 0) > (last?.seq ?? 0) ? "resolved" : "pending",
      };
    }
    // The request's recorded deadline is the TTL; a wait record can neither move nor extend it (R5 §4.1).
    const at = deadlines.get(s.approval) ?? (w.ttl.kind === "deadline" ? w.ttl.at : undefined);
    return {
      record: w,
      state: left.has(s.effect)
        ? "resolved"
        : at !== undefined && now >= Date.parse(at)
          ? "expired"
          : "pending",
      ...(at ? { at } : {}),
    };
  });
  return {
    run,
    ...(head ? { head } : {}),
    ...(terminal ? { terminal } : {}),
    ...(parent ? { parent } : {}),
    ...(parked ? { parked } : {}),
    ...(last
      ? { suspended: { at: last.at, body: last.body, resumedSince: last.resumedSince } }
      : {}),
    waits,
    ready: waits.length === 0 || waits.some((w) => w.state !== "pending"),
  };
}

/**
 * After a takeover (R5 §4.3; K1:1001, the driver stop reconstructed on resume): when the previous holder stopped without recording its
 * boundary — its lease expired or it died — the stop is reconstructed as `ledger.run.suspended` with
 * `driverStop: 'crashed'`, the last suspension's waits and counters carried unchanged, and the
 * interval from the last committed record to the takeover recorded as uncertain. A clean release, or
 * a suspension right before the takeover, needs none. Resolves with the appended position, if any.
 */
export async function recordStop(
  writer: RunWriter,
  reader: LedgerReader,
  options?: CallOptions,
): Promise<Result<Position | undefined, Refusal>> {
  let takeover: EventEnvelope | undefined;
  let before: EventEnvelope | undefined;
  let previous: EventEnvelope | undefined;
  let suspension: RunSuspendedBody | undefined;
  for await (const e of reader.events(writer.run, options)) {
    if (e.kind === SUSPENDED_KIND) {
      suspension = e.payload as RunSuspendedBody;
    }
    if (e.kind === "ledger.run.resumed") {
      [takeover, before] = [e, previous];
    }
    previous = e;
  }
  const reason = (takeover?.payload as { reason?: string } | undefined)?.reason;
  if (!takeover || !before || before.kind === SUSPENDED_KIND || reason === "released") {
    return ok(undefined);
  }
  const body: RunSuspendedBody = {
    waits: suspension?.waits ?? [],
    counters: suspension?.counters ?? { activeMs: 0, steps: 0, modelCalls: 0, effects: 0 },
    clock: { confirmedAt: before.at, uncertain: { from: before.at, to: takeover.at } },
    driverStop: "crashed",
    reconstructed: true,
  } as RunSuspendedBody;
  try {
    await writer.append(
      [
        {
          kind: SUSPENDED_KIND,
          schema: WAIT_SCHEMAS[SUSPENDED_KIND],
          payload: body,
        } as unknown as EventDraft,
      ],
      options,
    );
  } catch {
    return no("append_refused", "the reconstructed stop wrote nothing", ["stop"]);
  }
  return ok({ seq: writer.head.seq, hash: writer.head.hash as string });
}

/**
 * SD-199 over a resolved execution envelope (OQ-12 A; REQ-RUN-624; R5 §4.3): the earliest clock that
 * bounds a HITL wait, and a refusal of any long-HITL profile request and of any wait past that bound.
 * The policy is read, never relaxed.
 */
export function longHitl(
  policy: ExecutionEnvelopePolicy,
  request: { readonly profile?: string; readonly waitMs?: number },
): Result<{ readonly earliest: LongHitlRefusal["earliest"] }, LongHitlRefusal> {
  const values: Record<(typeof HITL_CLOCKS)[number], unknown> = {
    approvalDeadlineMs: policy.timeouts.approvalDeadlineMs,
    stepMs: policy.timeouts.stepMs,
    noProgressMs: policy.guards.noProgressMs,
    turn_wall_ms: policy.budget.turn_wall_ms,
    run_wall_ms: policy.budget.run_wall_ms,
  };
  // The approval deadline always bounds the wait; any other clock bounds it when it is enforced and positive.
  const bounds = HITL_CLOCKS.filter(
    (c) =>
      c === "approvalDeadlineMs" || (typeof values[c] === "number" && (values[c] as number) > 0),
  ).map((clock) => ({ clock, ms: values[clock] as number }));
  const earliest = bounds.reduce((a, b) => (b.ms < a.ms ? b : a));
  const requested = {
    ...(request.profile !== undefined ? { profile: request.profile } : {}),
    ...(request.waitMs !== undefined ? { waitMs: request.waitMs } : {}),
  };
  if (request.profile !== undefined || (request.waitMs ?? 0) > earliest.ms) {
    return err({ code: LONG_HITL_REFUSAL, earliest, requested } as LongHitlRefusal);
  }
  return ok({ earliest });
}
