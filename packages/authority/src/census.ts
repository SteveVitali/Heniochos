/**
 * The census verifier and the recomputation check (SD-115; REQ-SEC-202, -203; S3 §4.1 condition B,
 * §4.4 "determinism and replay"; AC-S3-6, AC-S3-7; ADR-205). Both read committed records only.
 *
 * - `census`: every `effects.effect.dispatched` traces to a permit for its effect earlier on the run's
 *   stream (in its own group or an earlier one), and that effect's latest decision before the marker is
 *   the permit; a permit by grant names its grants. Every proxied connection either matched a rule of
 *   the egress policy compiled from the run's grant set, or traces to an egress permit for its origin
 *   effect. A connection's record is the broker's (T59), so it is read through an injected projection.
 * - `recompute`: re-runs `decideEffect` over each recorded decision's inputs and reports any that do
 *   not reproduce: other inputs than the recorded ones, another outcome, or another monitor version.
 */
import { type EventEnvelope, canonicalize } from "@heniochos/contracts";
import type { DecisionRecorded } from "@heniochos/contracts/authority";
import { type DecideInput, type DecisionOutcome, decideEffect } from "./decide.js";
import { monitorVersionRecord } from "./point.js";

/** A connection the broker forwarded: its origin effect, and the compiled egress rule that matched it (none on a miss, which the monitor decided). */
export interface ProxiedConnection {
  readonly effect: number;
  readonly rule?: string;
}
export interface CensusOptions {
  /** Reads a forwarded connection from one record, or null when the record is not one. */
  readonly connection?: (event: EventEnvelope) => ProxiedConnection | null;
  /** The rule ids of the egress policy compiled from the run's grant set (`CompiledAuthority`). */
  readonly rules?: readonly string[];
}
export interface CensusFinding {
  readonly code: "dispatch_without_permit" | "connection_without_permit";
  readonly seq: number;
  readonly effect: number;
}
type Effect = Extract<DecisionRecorded, { subject: "effect" }>;
const isDecision = (e: EventEnvelope): Effect | undefined => {
  const p = e.kind === "authority.decision.recorded" ? (e.payload as Partial<Effect>) : undefined;
  return p?.subject === "effect" && Number.isSafeInteger(p.effect) ? (p as Effect) : undefined;
};
const markerEffect = (e: EventEnvelope): number | undefined => {
  const id = (e.payload as { correlationId?: unknown })?.correlationId;
  const slot = /^e([1-9][0-9]*)\.a[1-9][0-9]*$/u.exec(typeof id === "string" ? id : "");
  return slot ? Number(slot[1]) : e.scope?.effect;
};

/** The census over one run's committed records, in stream order; empty when every dispatch and proxied connection traces to a permit. */
export function census(
  events: readonly EventEnvelope[],
  options: CensusOptions = {},
): readonly CensusFinding[] {
  const latest = new Map<number, Effect>();
  const egress = new Set<number>();
  const out: CensusFinding[] = [];
  for (const e of [...events].sort((a, b) => a.seq - b.seq)) {
    const d = isDecision(e);
    if (d) {
      latest.set(d.effect, d);
      if (d.verdict === "permit" && d.origin === "egress" && d.kinds.includes("net.connect")) {
        egress.add(d.effect);
      }
      continue;
    }
    if (e.kind === "effects.effect.dispatched") {
      const effect = markerEffect(e);
      const p = effect === undefined ? undefined : latest.get(effect);
      if (
        effect === undefined ||
        p?.verdict !== "permit" ||
        (p.basis === "grant" && p.grantIds.length === 0)
      ) {
        out.push({ code: "dispatch_without_permit", seq: e.seq, effect: effect ?? 0 });
      }
      continue;
    }
    const c = options.connection?.(e);
    if (
      c &&
      !(c.rule !== undefined && (options.rules ?? []).includes(c.rule)) &&
      !egress.has(c.effect)
    ) {
      out.push({ code: "connection_without_permit", seq: e.seq, effect: c.effect });
    }
  }
  return out;
}

/** A recorded decision and the inputs it is recomputed over (P-audit derives them from the ledger: the effect from its intent, the grant set from its bound record and changes). */
export interface RecordedDecision {
  readonly body: DecisionRecorded;
  readonly input: DecideInput;
}
export interface RecomputeFinding {
  readonly effect: number;
  readonly code: "input_mismatch" | "decision_mismatch" | "monitor_changed";
}
const essence = (
  o: Pick<
    DecisionOutcome,
    | "verdict"
    | "basis"
    | "effectClass"
    | "kinds"
    | "requirementDigest"
    | "grantIds"
    | "consumed"
    | "ruleIds"
    | "code"
    | "integrity"
  > & { readonly approval?: { readonly class: string; readonly offeredScopes: readonly string[] } },
) =>
  ((c) => (c.ok ? c.value : ""))(
    canonicalize([
      o.verdict,
      o.basis,
      o.effectClass,
      o.kinds,
      o.requirementDigest,
      o.grantIds,
      o.consumed,
      o.ruleIds,
      o.code ?? null,
      o.integrity,
      o.approval ? [o.approval.class, o.approval.offeredScopes] : null,
    ]),
  );

/** Re-runs `decide` over every recorded decision; an empty answer means each was reproduced. A re-validation reproduces as its permit or its failure. */
export function recompute(records: readonly RecordedDecision[]): readonly RecomputeFinding[] {
  const monitor = monitorVersionRecord().digest;
  const out: RecomputeFinding[] = [];
  for (const { body, input } of records) {
    if (body.subject !== "effect") {
      continue;
    }
    if (body.monitorVersion.digest !== monitor) {
      out.push({ effect: body.effect, code: "monitor_changed" });
      continue;
    }
    const o = decideEffect(input);
    if (o.inputDigest !== body.inputDigest) {
      out.push({ effect: body.effect, code: "input_mismatch" });
      continue;
    }
    // A failed re-validation may rest on the authorization presented, which is not a decide input: its inputs are what reproduce.
    if (body.basis === "revalidation-failed") {
      continue;
    }
    const again =
      body.basis === "revalidated" && o.verdict === "permit"
        ? { ...o, basis: "revalidated" as const }
        : o;
    if (
      essence(again) !==
      essence({
        ...body,
        ...(body.approval
          ? { approval: { class: body.approval.class, offeredScopes: body.approval.offeredScopes } }
          : {}),
      } as never)
    ) {
      out.push({ effect: body.effect, code: "decision_mismatch" });
    }
  }
  return out;
}
