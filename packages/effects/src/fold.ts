/**
 * The effect-state fold (SD-068; ADR-153; R3 §3.3, §3.7, §6.1): one record per effect, built only
 * from committed `effects.effect.*` events and the decision record and approval request of its decide
 * group. A marker with no settle is `dispatched` only while this process holds the attempt's permit;
 * otherwise it is `in_doubt`. Until a settle has committed, an effect's outcome reads `unknown`, never
 * one inferred from an absent event (REQ-RUN-102, REQ-RUN-303). It keeps an approval request's deadline
 * (T40), and the model-facing wording of `abandoned` and `unknown` is here (REQ-RUN-309).
 */
import {
  type EventEnvelope,
  RUN_OUTCOMES,
  type RecordRef,
  type RunRef,
} from "@heniochos/contracts";
import type {
  EffectDispatchedBody,
  EffectIntendedBody,
  EffectOutcome,
  EffectResolvedBody,
  EffectSettledBody,
  EffectState,
  EffectView,
} from "@heniochos/contracts/run";
import { DISPATCHED_KIND } from "./attempts.js";
import { INTENDED_KIND, RESOLVED_KIND, SETTLED_KIND } from "./drafts.js";

/** The approval request an `ask` adds to the decide group (S3; T57). */
export const APPROVAL_REQUESTED_KIND = "authority.approval.requested";
/**
 * The kinds the fold keeps a record for. It also reads the decision record of an ask's decide group,
 * for the binding its approval request is answered against, and keeps no record for it.
 */
export const FOLD_KINDS = [
  INTENDED_KIND,
  DISPATCHED_KIND,
  SETTLED_KIND,
  RESOLVED_KIND,
  APPROVAL_REQUESTED_KIND,
] as const;
/** The decision record of a decide group (T57), whose `approval.binding` is the ask's binding. */
const DECISION_RECORDED_KIND = "authority.decision.recorded";
/** Per table, each effect's decision record since its last other event: its approval's id and binding. */
const decided = new WeakMap<EffectTable, Map<number, { id?: unknown; binding?: unknown }>>();
/** A run's terminal kinds, one per run outcome: the last event of its stream, after which it takes no fact (REQ-ARCH-802). */
export const TERMINAL_KINDS: readonly string[] = Object.freeze(
  RUN_OUTCOMES.map((o) => `ledger.run.${o}`),
);

export interface EffectRecord {
  readonly effect: number;
  intent?: EffectIntendedBody;
  approval: boolean;
  /** The approval request's recorded deadline: an approval expires only past it. */
  approvalDeadline?: string;
  /**
   * The approval request's id, and the binding its decide group's decision record committed for that
   * approval (T57's `approval.binding`), which an answer is revalidated against (REQ-POS-805; T42).
   */
  approvalId?: string;
  approvalBinding?: string;
  readonly markers: {
    readonly attempt: number;
    readonly fence: number;
    readonly deadline?: string;
    readonly precondition?: EffectDispatchedBody["precondition"];
  }[];
  settled?: EffectSettledBody;
  resolved?: EffectResolvedBody;
  /** The committed records of the effect's markers and settle, as read from the ledger (none for a draft this process just committed). */
  readonly refs: RecordRef[];
}
export type EffectTable = Map<number, EffectRecord>;

/** Folds one committed event (or a draft just committed) into `table`; other kinds and effect-less events are ignored. */
export function foldEvent(
  table: EffectTable,
  e: Pick<EventEnvelope, "kind" | "payload"> & {
    readonly scope?: { readonly effect?: number };
  } & Partial<Pick<EventEnvelope, "stream" | "seq" | "hash">>,
): void {
  const effect = e.scope?.effect;
  if (effect === undefined) {
    return;
  }
  const decisions = decided.get(table) ?? new Map<number, { id?: unknown; binding?: unknown }>();
  decided.set(table, decisions);
  if (e.kind === DECISION_RECORDED_KIND) {
    // The decide group is [intent, decision, request]: the request reads the decision directly before it.
    const a = (e.payload as { readonly approval?: { id?: unknown; binding?: unknown } } | null)
      ?.approval;
    decisions.set(effect, { id: a?.id, binding: a?.binding });
    return;
  }
  if (!(FOLD_KINDS as readonly string[]).includes(e.kind)) {
    return;
  }
  const before = decisions.get(effect);
  decisions.delete(effect);
  const r = table.get(effect) ?? { effect, approval: false, markers: [], refs: [] };
  table.set(effect, r);
  if (
    (e.kind === DISPATCHED_KIND || e.kind === SETTLED_KIND) &&
    e.stream &&
    e.seq !== undefined &&
    e.hash
  ) {
    r.refs.push({ stream: e.stream, seq: e.seq, hash: e.hash } as RecordRef);
  }
  if (e.kind === INTENDED_KIND) {
    r.intent = e.payload as EffectIntendedBody;
  } else if (e.kind === APPROVAL_REQUESTED_KIND) {
    r.approval = true;
    const { deadline, approval } =
      (e.payload as { readonly deadline?: unknown; readonly approval?: unknown } | null) ?? {};
    if (typeof deadline === "string") {
      r.approvalDeadline = deadline;
    }
    if (typeof approval === "string") {
      r.approvalId = approval;
    }
    if (
      typeof approval === "string" &&
      before?.id === approval &&
      typeof before.binding === "string"
    ) {
      r.approvalBinding = before.binding;
    }
  } else if (e.kind === DISPATCHED_KIND) {
    // Revision 1 and revision 2 read alike; revision 2 adds only a create's `absent` pre-image.
    const { attempt, fence, deadline, precondition } = e.payload as EffectDispatchedBody;
    r.markers.push({ attempt, fence, deadline, ...(precondition ? { precondition } : {}) });
  } else if (e.kind === SETTLED_KIND) {
    r.settled = e.payload as EffectSettledBody;
  } else {
    r.resolved = e.payload as EffectResolvedBody;
  }
}

/** One effect's state; `live` is whether this process holds its in-flight attempt's permit. */
export function stateOf(r: EffectRecord, live: boolean): EffectState {
  if (r.resolved) {
    return r.resolved.resolution === "unresolved" ? "unresolved" : "resolved";
  }
  if (r.settled) {
    const k = r.settled.outcome.kind;
    if (k === "denied") {
      return "settled_denied";
    }
    return k === "abandoned" ? "abandoned" : k === "unknown" ? "settled_unknown" : "settled";
  }
  if (r.markers.length > 0) {
    return live ? "dispatched" : "in_doubt";
  }
  return r.approval ? "pending_approval" : "permitted";
}

/** The view a consumer acts on: the committed outcome, or `unknown` with the state as its reason while no settle has committed. */
export function viewOf(run: RunRef, r: EffectRecord, live: boolean): EffectView {
  const state = stateOf(r, live);
  const tool = r.intent?.tool.id as EffectOutcome["tool"];
  const outcome: EffectOutcome = r.settled?.outcome ?? { kind: "unknown", tool, reason: state };
  return {
    effect: { run, ordinal: r.effect },
    state,
    attempts: new Set(r.markers.map((m) => m.attempt)).size,
    outcome,
  } as EffectView;
}

/** REQ-RUN-309's model-facing wording: `abandoned` is "not started", and `unknown` "may or may not have run". */
export const EFFECT_WORDING = Object.freeze({
  abandoned: "not started",
  unknown: "may or may not have run",
} as const);
const UNCERTAIN: readonly EffectState[] = ["in_doubt", "settled_unknown", "unresolved"];
/** The wording a model-facing rendering gives `view`: abandoned or uncertain; none while it runs or once its outcome is definite. */
export function wordingOf(
  view: Pick<EffectView, "state">,
): (typeof EFFECT_WORDING)[keyof typeof EFFECT_WORDING] | undefined {
  return view.state === "abandoned"
    ? EFFECT_WORDING.abandoned
    : UNCERTAIN.includes(view.state)
      ? EFFECT_WORDING.unknown
      : undefined;
}
