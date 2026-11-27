/**
 * The append-time generation guard (SD-124; T83; gap MAP-AUTH R7; L6 §6.3 step 2; REQ-PLAT-527,
 * -528, -529). Every writer checks it at each append, not only when it takes its handle: a run whose
 * erasure scope epoch is frozen (the scope of a `data.erase.frozen` record, or one of the copy scopes
 * frozen with it) appends only on the fenced bookkeeping lane, and no copy reservation or publication
 * names a frozen scope. The lane is metadata-only cancellation, stop and erasure bookkeeping: it
 * appends no captured content (beyond a terminal event's own reason), creates no effect, and starts,
 * resumes or unparks no run. A takeover that carries a resume's facts, and an unpark, wait on the
 * durable cancellation hold, L6's stated fallback while no suspended-to-cancelled transition exists.
 */
import type { EventEnvelope } from "@heniochos/contracts";
import type { CopyPublishedBody, CopyReservedBody } from "@heniochos/contracts/authority";
import { CONTENT_EPOCH, isArtifactRef } from "./content.js";
import { TERMINAL_KINDS } from "./header.js";
import { type SystemIndex, scopeKey } from "./system.js";

/** The kinds the bookkeeping lane admits in a frozen scope: a run's end, the takeover that fences its holder out, a driver stop, the closes, the interrupt, an effect's settle and resolution, the fence row and an approval's system denial. */
export const ERASURE_LANE_KINDS: readonly string[] = Object.freeze([
  ...TERMINAL_KINDS,
  "authority.approval.resolved",
  "effects.effect.resolved",
  "effects.effect.settled",
  "kernel.interrupt.applied",
  "ledger.run.resumed",
  "ledger.run.suspended",
  "ledger.step.closed",
  "ledger.turn.closed",
  "sandbox.fence.applied",
]);
/** Why the guard refused a group, and the draft it refused at. */
export interface GuardRefusal {
  readonly index: number;
  readonly code: "scope_frozen" | "erasure_hold";
  readonly why: string;
}

/** Every frozen scope epoch's key: each freeze's scope and the copy scopes frozen with it. */
export function frozenKeys(index: SystemIndex): ReadonlySet<string> {
  const out = new Set<string>();
  for (const { body } of index.frozen.values()) {
    for (const s of [body.scope, ...body.copies]) {
      out.add(scopeKey(s, body.epoch));
    }
  }
  return out;
}
const hasContent = (v: unknown): boolean =>
  isArtifactRef(v)
    ? v.digestDomain === "keyed-content@1"
    : typeof v === "object" && v !== null && Object.values(v).some(hasContent);

/** The lane's refusal of a run group in a frozen scope, or `undefined` when the lane admits it. */
export function laneRefusal(records: readonly EventEnvelope[]): GuardRefusal | undefined {
  for (const [index, r] of records.entries()) {
    const resume = (r.payload as { readonly resume?: unknown } | null)?.resume;
    if (r.kind === "ledger.run.unparked" || (r.kind === "ledger.run.resumed" && resume)) {
      return {
        index,
        code: "erasure_hold",
        why: "a resume or an unpark of a run in a frozen scope waits on the erasure's cancellation hold",
      };
    }
    const terminal = TERMINAL_KINDS.includes(r.kind);
    if (!ERASURE_LANE_KINDS.includes(r.kind) || (!terminal && hasContent(r.payload))) {
      return {
        index,
        code: "scope_frozen",
        why: "a frozen scope admits only metadata-only cancellation, stop and erasure bookkeeping",
      };
    }
  }
  return undefined;
}

/** A system group's copy reservation or publication that names a frozen source or destination, if any. */
export function copyRefusal(
  records: readonly EventEnvelope[],
  frozen: ReadonlySet<string>,
): GuardRefusal | undefined {
  for (const [index, r] of records.entries()) {
    if (r.kind !== "data.copy.reserved" && r.kind !== "data.copy.published") {
      continue;
    }
    const b = r.payload as CopyReservedBody | CopyPublishedBody;
    const epoch = "epoch" in b ? b.epoch : CONTENT_EPOCH;
    const named = [...b.sources, ...(b.destination.kind === "scope" ? [b.destination.scope] : [])];
    if (named.some((s) => frozen.has(scopeKey(s, epoch)))) {
      return {
        index,
        code: "scope_frozen",
        why: "a copy, derivation or export names a frozen scope: it completed before the freeze or never becomes visible",
      };
    }
  }
  return undefined;
}
