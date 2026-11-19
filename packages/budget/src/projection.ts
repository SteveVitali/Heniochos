/**
 * The one public accounting projection (REQ-OBS-327; SD-066; ADR-151; T3 §3.5), C0 single-run scope:
 * the account's balances and reservations, and the run's charges in two scopes. The exclusive scope
 * is the charges the run minted; the inclusive scope adds its descendants' (none at C0; C1's rollups
 * use the same rule). Each scope is a set of disjoint original charge identities, so a charge observed
 * twice, or reported by a parent and a child, is counted once, and a parent's inclusive total is never
 * added to its descendants'. Every subtotal is a typed value: a scope with an unresolved charge has an
 * `unknown` or `missing` total, never a number, beside its exact known subtotal and the unresolved
 * coverage count. A projection is a view: it authorizes no spend.
 */
import {
  type ChargeRef,
  type Refusal,
  type Result,
  type RunRef,
  type UInt,
  type Value,
  canonicalize,
  err,
  ok,
  sumCounts,
  unwrap,
} from "@heniochos/contracts";
import {
  type CostRecord,
  type UsageCharge,
  type UsageProvenance,
  type UsageRecord,
  purposeLines,
  usageCharge,
  usageProvenance,
} from "@heniochos/contracts/model";
import type { FundingState, HeldExposure, InFlightBound } from "@heniochos/contracts/run";
import { type Balances, balances } from "./meter.js";

const PART = "budget";
/** The charge quantities a projection totals: one model call and its tokens per original charge (T34's `usageCharge`). */
export const PROJECTED_DIMENSIONS = [
  "model_calls",
  "input_tokens",
  "output_tokens",
  "total_tokens",
] as const;
export type ProjectedDimension = (typeof PROJECTED_DIMENSIONS)[number];

/** One original charge in a scope: its identity, the served identity when a served call carried it, its purpose, run, per-field basis and coverage. */
export interface ChargeLine {
  readonly charge: ChargeRef;
  readonly served?: ChargeRef;
  readonly purpose: UsageCharge["purpose"];
  readonly run: RunRef;
  readonly basis: UsageProvenance["basis"];
  readonly coverage: UsageRecord["coverage"];
}
/** One scope's charges and totals. */
export interface ScopeView {
  readonly runs: readonly RunRef[];
  readonly charges: readonly ChargeLine[];
  /** Each dimension's total: `unknown` or `missing` while any charge's value is, never zero for it. */
  readonly totals: Readonly<Record<ProjectedDimension, Value<UInt>>>;
  /** The exact sum of the known values alone: a subtotal, not the total, when any charge is unresolved. */
  readonly known: Readonly<Record<ProjectedDimension, UInt>>;
  /** How many charges' values are unresolved, per dimension. */
  readonly unresolved: Readonly<Record<ProjectedDimension, number>>;
  readonly purposes: ReturnType<typeof purposeLines>;
  /** Observations that post to no charge (aggregate coverage groups): evidence only. */
  readonly unattributed: number;
}
export interface AccountingProjection {
  readonly account: FundingState["account"];
  readonly revision: number;
  readonly state: FundingState["state"];
  readonly balances: Balances;
  readonly reservations: {
    readonly reserved: FundingState["reserved"];
    readonly closure: FundingState["closureReserve"];
    readonly held: readonly HeldExposure[];
    readonly bound: InFlightBound["bound"];
  };
  readonly exclusive: ScopeView;
  readonly inclusive: ScopeView;
}
export interface ProjectionInput {
  readonly funding: FundingState;
  readonly exposure: InFlightBound;
  readonly run: RunRef;
  /** The run's descendants, whose charges the inclusive scope adds (none at C0). */
  readonly descendants?: readonly RunRef[];
  /** The usage observations, each with its cost record where one exists. */
  readonly usage: readonly { readonly record: UsageRecord; readonly cost?: CostRecord }[];
}

const key = (v: unknown): string => unwrap(canonicalize(v), PART);

function scopeView(
  runs: readonly RunRef[],
  lines: readonly { readonly charge: UsageCharge; readonly line: ChargeLine }[],
  unattributed: number,
): ScopeView {
  const inScope = new Set(runs.map(key));
  const seen = new Set<string>();
  const mine = lines.filter(({ line }) => {
    const id = key(line.charge);
    if (!inScope.has(key(line.run)) || seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
  const totals = {} as Record<ProjectedDimension, Value<UInt>>;
  const known = {} as Record<ProjectedDimension, UInt>;
  const unresolved = {} as Record<ProjectedDimension, number>;
  for (const d of PROJECTED_DIMENSIONS) {
    const values = mine.map(({ charge }) => charge.quantities[d] as unknown as Value<UInt>);
    const [first, ...rest] = values;
    totals[d] = first
      ? sumCounts([first, ...rest])
      : { state: "known", value: "0", basis: "derived", evidence: [] };
    known[d] = values
      .reduce((n, v) => (v.state === "known" ? n + BigInt(v.value) : n), 0n)
      .toString();
    unresolved[d] = values.filter((v) => v.state !== "known").length;
  }
  return {
    runs,
    charges: mine.map(({ line }) => line),
    totals,
    known,
    unresolved,
    purposes: purposeLines(mine.map(({ charge }) => charge)),
    unattributed,
  };
}

/**
 * The projection of one account and run. An observation whose purpose is missing or outside the
 * closed domain is refused, as T34's `usageCharge` refuses it; an aggregate observation posts to no
 * charge and is counted as unattributed evidence in the scopes of its observing run.
 */
export function accountingProjection(
  input: ProjectionInput,
): Result<AccountingProjection, Refusal> {
  const lines: { readonly charge: UsageCharge; readonly line: ChargeLine }[] = [];
  let unattributed = 0;
  for (const { record, cost } of input.usage) {
    if (record.attribution?.kind === "aggregate") {
      unattributed += 1;
      continue;
    }
    const charge = usageCharge(record);
    if (!charge.ok) {
      return err(charge.error);
    }
    const provenance = usageProvenance(record);
    const run = (
      record.attribution as Extract<UsageRecord["attribution"], { readonly kind: "attempt" }>
    ).attempt.run;
    const served =
      cost?.service === "served"
        ? (cost as Extract<CostRecord, { readonly service: "served" }>).servedFrom.charge
        : undefined;
    lines.push({
      charge: charge.value,
      line: {
        charge: charge.value.originalCharge,
        ...(served ? { served } : {}),
        purpose: charge.value.purpose,
        run,
        basis: provenance.basis,
        coverage: record.coverage,
      },
    });
  }
  const f = input.funding;
  return ok({
    account: f.account,
    revision: f.revision,
    state: f.state,
    balances: balances(f),
    reservations: {
      reserved: f.reserved,
      closure: f.closureReserve,
      held: input.exposure.exposures.filter((e) => e.cause !== "dispatched"),
      bound: input.exposure.bound,
    },
    exclusive: scopeView([input.run], lines, unattributed),
    inclusive: scopeView([input.run, ...(input.descendants ?? [])], lines, unattributed),
  });
}
