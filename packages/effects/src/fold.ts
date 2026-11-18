/**
 * The effect-state fold (SD-068; ADR-153; R3 §3.3, §3.7, §6.1): one record per effect, built only
 * from committed `effects.effect.*` events and the approval request of its decide group. A marker
 * with no settle is `dispatched` only while this process holds the attempt's permit; otherwise it is
 * `in_doubt`. Until a settle has committed, an effect's outcome reads `unknown`, never one inferred
 * from an absent event (REQ-RUN-102, REQ-RUN-303).
 */
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import type { EffectIntendedBody, EffectOutcome, EffectResolvedBody, EffectSettledBody, EffectState, EffectView } from "@heniochos/contracts/run";
import { DISPATCHED_KIND } from "./attempts.js";
import { INTENDED_KIND, RESOLVED_KIND, SETTLED_KIND } from "./drafts.js";

/** The approval request an `ask` adds to the decide group (S3; T57). */
export const APPROVAL_REQUESTED_KIND = "authority.approval.requested";
/** The kinds the fold reads. */
export const FOLD_KINDS = [INTENDED_KIND, DISPATCHED_KIND, SETTLED_KIND, RESOLVED_KIND, APPROVAL_REQUESTED_KIND] as const;

export interface EffectRecord {
  readonly effect: number;
  intent?: EffectIntendedBody;
  approval: boolean;
  readonly markers: { readonly attempt: number; readonly fence: number }[];
  settled?: EffectSettledBody;
  resolved?: EffectResolvedBody;
}
export type EffectTable = Map<number, EffectRecord>;

/** Folds one committed event (or a draft just committed) into `table`; other kinds and effect-less events are ignored. */
export function foldEvent(table: EffectTable, e: Pick<EventEnvelope, "kind" | "payload"> & { readonly scope?: { readonly effect?: number } }): void {
  const effect = e.scope?.effect;
  if (effect === undefined || !(FOLD_KINDS as readonly string[]).includes(e.kind)) return;
  const r = table.get(effect) ?? { effect, approval: false, markers: [] };
  table.set(effect, r);
  if (e.kind === INTENDED_KIND) r.intent = e.payload as EffectIntendedBody;
  else if (e.kind === APPROVAL_REQUESTED_KIND) r.approval = true;
  else if (e.kind === DISPATCHED_KIND) r.markers.push({ attempt: (e.payload as { attempt: number }).attempt, fence: (e.payload as { fence: number }).fence });
  else if (e.kind === SETTLED_KIND) r.settled = e.payload as EffectSettledBody;
  else r.resolved = e.payload as EffectResolvedBody;
}

/** One effect's state; `live` is whether this process holds its in-flight attempt's permit. */
export function stateOf(r: EffectRecord, live: boolean): EffectState {
  if (r.resolved) return r.resolved.resolution === "unresolved" ? "unresolved" : "resolved";
  if (r.settled) {
    const k = r.settled.outcome.kind;
    return k === "denied" ? "settled_denied" : k === "abandoned" ? "abandoned" : k === "unknown" ? "settled_unknown" : "settled";
  }
  if (r.markers.length > 0) return live ? "dispatched" : "in_doubt";
  return r.approval ? "pending_approval" : "permitted";
}

/** The view a consumer acts on: the committed outcome, or `unknown` with the state as its reason while no settle has committed. */
export function viewOf(run: RunRef, r: EffectRecord, live: boolean): EffectView {
  const state = stateOf(r, live);
  const tool = r.intent?.tool.id as EffectOutcome["tool"];
  const outcome: EffectOutcome = r.settled?.outcome ?? { kind: "unknown", tool, reason: state };
  return { effect: { run, ordinal: r.effect }, state, attempts: new Set(r.markers.map((m) => m.attempt)).size, outcome } as EffectView;
}
