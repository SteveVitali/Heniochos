/**
 * Run admission, the kernel's C0 slice (SD-128; ADR-220; spec §9.6; K1 §5.5): the checks the kernel
 * makes before it commits a run's header, each failing one a typed refusal recorded in that header.
 * - **Requirements** (REQ-KRN-111): a strategy's declared requirements are checked against the bound
 *   parts, with no fallback to another strategy.
 * - **The envelope** (REQ-KRN-112, REQ-POS-1115, REQ-POS-200): every dimension a value or
 *   `not-enforced`, the C0-required ones finite, recorded at run start with each limit's tool-batch
 *   check point (REQ-POS-502; gap MAP-F G-4).
 * - **Unpriced spend** (REQ-KRN-114): a cost ceiling over a model with no tariff is refused unless an
 *   operator override is recorded.
 * - **The closure** (X3 §5.2; gap MAP-F G-1): T9's `evaluateClosure`, once per run, over the run's
 *   closing commit, with each transition's maximum derived from the generated kind table (D-T9-5).
 */
import {
  type Refusal,
  type SchemaRef,
  RUN_OUTCOMES,
  checkDecimal,
  kindTable,
  refusal,
} from "@heniochos/contracts";
import type { StrategyDeclaration } from "@heniochos/contracts/harness";
import {
  BUDGET_DIMENSIONS,
  type ClosureAdmission,
  type ClosureDemand,
  type ClosureProfile,
  type EffectiveExecutionEnvelope,
  type ExecutionEnvelopePolicy,
  type StoreCapabilities,
  evaluateClosure,
} from "@heniochos/contracts/run";
import { C0_FINITE_DIMENSIONS } from "@heniochos/budget";

/**
 * Where each limit is checked around a tool batch (REQ-POS-502; gap MAP-F G-4), recorded on every
 * run's `effectiveEnvelope`. `before`: a batch that would pass the limit never starts. `after`: the
 * limit is checked on the batch's outcomes or at the next model call. `both`: the guard's clock check
 * runs before each call is admitted and again before the next decision.
 */
export const LIMIT_CHECKS: EffectiveExecutionEnvelope["toolBatch"] = Object.freeze({
  steps: "before",
  model_calls: "after",
  input_tokens: "after",
  output_tokens: "after",
  total_tokens: "after",
  cost_usd: "after",
  turn_wall_ms: "both",
  run_wall_ms: "both",
  sandbox_ms: "after",
  tool_calls: "before",
  spawns: "before",
  recursion_depth: "before",
  ledger_events: "after",
  maxConsecutiveMalformed: "after",
  maxConsecutiveToolErrors: "after",
  maxIdenticalToolErrors: "after",
  noProgressMs: "both",
  maxParallelCalls: "before",
});
const GUARDS = [
  "maxConsecutiveMalformed",
  "maxConsecutiveToolErrors",
  "maxIdenticalToolErrors",
  "noProgressMs",
  "maxParallelCalls",
] as const;

/** Why `policy` cannot be admitted: a dimension neither a value nor `not-enforced`, a guard not a safe integer, or a C0-required ceiling removed. */
export function envelopeIssue(policy: ExecutionEnvelopePolicy): Refusal | undefined {
  const budget = (policy.budget ?? {}) as Record<string, unknown>;
  for (const d of BUDGET_DIMENSIONS) {
    const v = budget[d];
    if (
      v !== "not-enforced" &&
      !(d === "cost_usd" ? checkDecimal(v).ok : Number.isSafeInteger(v) && (v as number) >= 0)
    ) {
      return refusal("config_invalid", "every budget dimension is a value or not-enforced", [
        "envelope",
        "budget",
        d,
      ]);
    }
  }
  for (const g of GUARDS) {
    const v = (policy.guards as unknown as Record<string, unknown> | undefined)?.[g];
    if (!Number.isSafeInteger(v) || (v as number) < (g === "noProgressMs" ? 0 : 1)) {
      return refusal("config_invalid", "every guard threshold is a safe integer", [
        "envelope",
        "guards",
        g,
      ]);
    }
  }
  // `continue_from_partial` is C1 vocabulary (ADR-072), refused at C0 like the guard refuses it (ADR-165): no run is driven under it.
  if (policy.streamRecovery !== "retry_step") {
    return refusal("limit_unsupported", "the declared stream recovery at C0 is retry_step", [
      "envelope",
      "streamRecovery",
    ]);
  }
  const removed = C0_FINITE_DIMENSIONS.find((d) => budget[d] === "not-enforced");
  return removed
    ? refusal(
        "limit_not_finite",
        "a C0-required ceiling is finite, and no composition removes it",
        ["envelope", "budget", removed],
      )
    : undefined;
}

/** The envelope recorded on `ledger.run.created` beside the plan's: every dimension, every guard, and each limit's tool-batch check point. */
export function effectiveEnvelope(policy: ExecutionEnvelopePolicy): EffectiveExecutionEnvelope {
  const pick = <K extends string>(from: object, keys: readonly K[]) =>
    Object.fromEntries(keys.map((k) => [k, (from as Record<string, unknown>)[k]]));
  return {
    profile: policy.profile,
    budget: pick(policy.budget, BUDGET_DIMENSIONS),
    guards: pick(policy.guards, GUARDS),
    toolBatch: LIMIT_CHECKS,
  } as unknown as EffectiveExecutionEnvelope;
}

/**
 * The first declared requirement the bound parts cannot meet (K1:1417), or none. The C0 kernel drives
 * no child, sub-call, code isolate or declared final output, so a strategy declaring one is refused
 * whatever else is bound; validators need the completion gate bound (T87a), tools the bound dispatch,
 * and exec an `ExecHandle`.
 */
export function unmetRequirement(
  requires: StrategyDeclaration["requires"] | undefined,
  bound: { readonly tools: boolean; readonly exec: boolean; readonly validators?: boolean },
): string | undefined {
  if (!requires) {
    return "requires";
  }
  if (requires.children) {
    return "children";
  }
  if (requires.subCalls) {
    return "subCalls";
  }
  if (requires.codeIsolate) {
    return "codeIsolate";
  }
  if (requires.structuredOutputs?.length) {
    return "structuredOutputs";
  }
  if (requires.validators?.length && !bound.validators) {
    return "validators";
  }
  if (requires.tools !== "none" && !bound.tools) {
    return "tools";
  }
  return requires.tools === "exec" && !bound.exec ? "exec" : undefined;
}

/** The composition's closure reserve: everything of the run's `ClosureProfile` but the store's limits and the derived transitions. */
export type ClosureReserve = Omit<ClosureProfile, "limits" | "transitions">;
/** The schemas of the kernel's closing commit: the open step's close, the turn's close and the terminal outcome. */
export type ClosingSchemas = {
  readonly [K in "ledger.step.closed" | "ledger.turn.closed" | "terminal"]: SchemaRef;
};
const TERMINAL_KINDS = RUN_OUTCOMES.map((o) => `ledger.run.${o}`);

/**
 * The C0 run's closure, admitted once before its header (X3 §5.2; D-T9-5): the demand is the kernel's
 * closing commit with no open frontier, its three events the closure's protected base. A transition's
 * maximum is the whole encoded record (ruling 1 on OBS-T3-002): the store's per-record limit, when every
 * kind it commits is stated in the generated table with a body that fits that limit, else `unknown`.
 * The committed envelope schema bounds none of `schema.id`, `kind`, `causes`, `evidence.coverage` or
 * `attrs`, so the record limit is the one derivable bound that is never under-counted.
 */
export function admitClosure(
  reserve: ClosureReserve,
  store: StoreCapabilities,
  schemas: ClosingSchemas,
  table: readonly {
    readonly kind: string;
    readonly maxBodyBytes: number | "unknown";
  }[] = kindTable,
): ClosureAdmission {
  const limits = store.limits;
  const fits = (kinds: readonly string[]) =>
    kinds.every((k) =>
      ((m) => typeof m === "number" && m <= limits.maxRecordBytes)(
        table.find((s) => s.kind === k)?.maxBodyBytes,
      ),
    );
  const closing: readonly [SchemaRef, readonly string[]][] = [
    [schemas["ledger.step.closed"], ["ledger.step.closed"]],
    [schemas["ledger.turn.closed"], ["ledger.turn.closed"]],
    [schemas.terminal, TERMINAL_KINDS],
  ];
  const profile = {
    ...reserve,
    limits,
    transitions: closing.map(([schema, kinds]) => ({
      schema,
      multiplicity: 1,
      maxEncodedBytes: fits(kinds) ? limits.maxRecordBytes : "unknown",
    })),
  } as ClosureProfile;
  const demand = {
    feature: "kernel.run",
    frontier: {
      openEffects: 0,
      openChildren: 0,
      pendingApprovals: 0,
      pendingInputs: 0,
      frontierSlots: 0,
    },
    transitions: closing.map(([schema]) => ({ schema, multiplicity: 1 })),
  } as ClosureDemand;
  return evaluateClosure(profile, store, demand);
}
