/**
 * The flow label's pure joins and the `untrustedSinceTrustedInput` indicator (SD-038; ADR-076;
 * S5 §4.2, X1 §13), declared once so that context, tools and authority join labels alike. A join is
 * conservative and independent of input order: integrity is the least trusted input's, readers are
 * the intersection of every input's reader policies, coverage is opaque if any input is, and every
 * origin and generation edge survives. Binding, recording and enforcement are `authority`'s (T70).
 */
import { canonicalize } from "../canonical.js";
import { ContractViolation } from "../errors.js";
import type { FlowIntegrity, FlowLabel } from "../generated/types.js";
import { FLOW_INTEGRITY } from "./vocabulary.js";

const rank = (i: FlowIntegrity): number => {
  const r = FLOW_INTEGRITY.indexOf(i);
  if (r < 0) {
    throw new ContractViolation(
      "contracts/flow_integrity_unknown",
      "flow-labels-are-checked",
      "an integrity level is endorsed, untrusted or unknown",
    );
  }
  return r;
};
const text = (v: unknown): string => {
  const c = canonicalize(v);
  if (!c.ok) {
    throw new ContractViolation(
      "contracts/flow_label_not_canonical",
      "flow-labels-are-checked",
      "a flow label is an I-JSON value",
    );
  }
  return c.value;
};
/** The distinct values of `xs`, in canonical order. */
const union = <T>(xs: readonly T[]): T[] =>
  [...new Map(xs.map((x) => [text(x), x] as const)).entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, x]) => x);

/** The less trusted of two levels: commutative, associative, idempotent, and never more trusted than either. */
export const joinIntegrity = (a: FlowIntegrity, b: FlowIntegrity): FlowIntegrity =>
  FLOW_INTEGRITY[Math.max(rank(a), rank(b))] as FlowIntegrity;

/**
 * The label of a value derived from `labels`. There is no empty join: a literal takes its admitted
 * producer's label, never a trusted default. Joining in an untrusted or unknown input never yields
 * a more trusted label, wider readers or closed coverage.
 */
export function joinFlowLabels(labels: readonly [FlowLabel, ...FlowLabel[]]): FlowLabel {
  if (labels.length === 0) {
    throw new ContractViolation(
      "contracts/flow_join_empty",
      "flow-labels-are-joined-from-inputs",
      "a join needs at least one input label",
    );
  }
  const readers = labels.some((l) => l.readers.kind === "unknown")
    ? ({ kind: "unknown" } as const)
    : ({
        kind: "policies",
        all: union(labels.flatMap((l) => (l.readers.kind === "policies" ? l.readers.all : []))),
      } as const);
  return {
    integrity: labels.map((l) => l.integrity).reduce(joinIntegrity),
    readers,
    coverage: labels.some((l) => l.coverage === "opaque") ? "opaque" : "closed",
    sources: union(labels.flatMap((l) => l.sources)),
  } as FlowLabel;
}

/** One fact of a run's exposure history: an authenticated principal input (its quoted parts are data), or an input entering the computation with its label's integrity. */
export type ExposureFact =
  | { readonly kind: "principal-input"; readonly quotesUntrusted: boolean }
  | { readonly kind: "input"; readonly integrity: FlowIntegrity };

/**
 * S5's historical exposure indicator over facts in order: true when an untrusted or unknown input
 * has entered since the last authenticated, unquoted principal input, including quoted parts of that
 * input. It is never a clearance: a new principal input resets the indicator, never a label.
 */
export function untrustedSinceTrustedInput(facts: Iterable<ExposureFact>): boolean {
  let exposed = false;
  for (const f of facts) {
    if (f.kind === "principal-input") {
      exposed = f.quotesUntrusted;
    } else if (f.kind === "input") {
      exposed ||= rank(f.integrity) > 0;
    } else {
      throw new ContractViolation(
        "contracts/exposure_fact_unknown",
        "flow-labels-are-checked",
        "an exposure fact is a principal input or an input",
      );
    }
  }
  return exposed;
}
