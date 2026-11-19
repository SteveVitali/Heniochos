/**
 * Assembly budgets and the budget notice (ADR-234). Admission counts the static prefix, the stable
 * and context tiers as the run's first request renders them, and refuses a static tier over its
 * declared budget. The decision between the static prefix and the step, call and input-token
 * ceilings is SD-198's one helper's (`@heniochos/instructions`' `checkStaticPrefix`), injected
 * because `context` imports `contracts` only: it admits or refuses, and admission never warns
 * (A-09). The budget notice turns the budget part's warning into one deterministic volatile line,
 * the only fact of the execution envelope that the model sees.
 */
import {
  type CallOptions,
  type Decimal,
  type EventRef,
  type Refusal,
  type Result,
  err,
  formatDecimal,
  ok,
} from "@heniochos/contracts";
import type { TokenCount } from "@heniochos/contracts/harness";
import type { BudgetDimension, BudgetVector } from "@heniochos/contracts/run";
import {
  type AssemblerConfig,
  type AssemblyInput,
  type ChunkCounter,
  type Draft,
  type NoticeProvider,
  type StepView,
  renderContext,
  renderStable,
  roleOf,
} from "./assemble.js";
import type { PrepareDeps } from "./edits.js";
import { refuse } from "./kinds.js";
import type { TranscriptView } from "./transcript.js";

/** SD-198's consistency check, as the composition binds it: `instructions`' `checkStaticPrefix`. */
export type StaticPrefixCheck = (
  staticPrefixTokens: TokenCount | "unknown",
  ceilings: BudgetVector,
) => Result<unknown, Refusal>;
/** What admission reads: the content store, the request's token counter and SD-198's check. */
export interface AdmissionDeps extends Pick<PrepareDeps, "content"> {
  readonly counter: ChunkCounter;
  readonly checkStaticPrefix: StaticPrefixCheck;
}
/** What admission reports: the static prefix's size, each static tier's count, the error bound. */
export interface ContextAdmission {
  readonly staticPrefix: TokenCount;
  readonly tiers: { readonly stable: TokenCount; readonly context: TokenCount };
  readonly errorBound: number;
}

/**
 * The context part at run admission (ADR-233). It renders the stable and context tiers as the first
 * request would, counts them with the request's counter, and refuses a tier over its declared
 * budget (`static_budget_exceeded`, the tier as its path). It then calls the injected
 * `checkStaticPrefix` once with the static prefix's size and the run's ceilings, and that check's
 * refusal is the admission's. There is no other outcome: no warning, and no second check here.
 */
export async function admitContext(
  config: Pick<AssemblerConfig, "layout" | "budgets">,
  deps: AdmissionDeps,
  input: Pick<AssemblyInput, "stable" | "surfaces" | "context">,
  ceilings: BudgetVector,
  options: CallOptions = {},
): Promise<Result<ContextAdmission, Refusal>> {
  const surface = input.surfaces[0];
  if (!surface) {
    return err(refuse("surface_unbound", "no recorded surface is the stable tier's"));
  }
  const stable = renderStable(input.stable, surface);
  if (!stable.ok) {
    return stable;
  }
  const context = await renderContext(input.context, roleOf(config.layout), deps, options);
  if (!context.ok) {
    return context;
  }
  const count = (drafts: readonly Draft[]): TokenCount => ({
    value: drafts.reduce((n, d) => n + deps.counter.count(d.bytes), 0),
    method: deps.counter.method,
  });
  const tiers = { stable: count(stable.value), context: count(context.value) };
  for (const tier of ["stable", "context"] as const) {
    const budget = config.budgets?.[tier];
    if (budget !== undefined && tiers[tier].value > budget) {
      const reason = `the ${tier} tier's ${tiers[tier].value} tokens exceed its budget of ${budget}`;
      return err(refuse("static_budget_exceeded", reason, [tier]));
    }
  }
  const staticPrefix = {
    value: tiers.stable.value + tiers.context.value,
    method: deps.counter.method,
  };
  const verdict = deps.checkStaticPrefix(staticPrefix, ceilings);
  return verdict.ok ? ok({ staticPrefix, tiers, errorBound: deps.counter.errorBound }) : verdict;
}

/**
 * The budget part's warning (`budget.limit.warned`) as the notice reads it, with the guard's
 * consumed and remaining figures for the warned dimension at that point.
 */
export interface BudgetWarning {
  readonly event: EventRef;
  readonly dimension: BudgetDimension;
  readonly consumed: number | Decimal;
  readonly remaining: number | Decimal;
}
/** The run's last warning before the step, or `null`, from ledger facts only (bound at T94). */
export type BudgetWarnings = (view: TranscriptView, step: StepView) => BudgetWarning | null;

const figure = (v: number | Decimal): string =>
  typeof v === "number" ? String(v) : formatDecimal(v);
const unitOf = (d: BudgetDimension): string => (d === "cost_usd" ? "USD" : d.replaceAll("_", " "));

/**
 * The `budget` notice provider (REQ-KRN-511): with a warning before the step, one line naming the
 * warned dimension's consumed and remaining figures, keyed by the dimension and the warning's
 * event; with none, nothing. It is a pure function of the warning and the guard's figures, so the
 * same facts render the same bytes on every run and on replay.
 */
export function budgetNotice(id: string, warnings: BudgetWarnings): NoticeProvider {
  return {
    id,
    render: (view, step) => {
      const w = warnings(view, step);
      if (w === null) {
        return null;
      }
      const unit = unitOf(w.dimension);
      return {
        key: `budget-${w.dimension}-${w.event.seq}`,
        text: `Budget: ${figure(w.consumed)} ${unit} used, ${figure(w.remaining)} ${unit} remaining.`,
      };
    },
  };
}
