/**
 * Loop control's Run-plane records and the execution envelope (SD-042, SD-191; ADR-071, ADR-072;
 * spec §9.6, REQ-KRN-112, REQ-DX-140; K1 §5.3, §5.7, §6.1–§6.2; U1 §5.1), C0 slice: the terminal
 * outcome over T5's run-outcome set with its reason and cause domains, the turn outcome and the
 * driver stop; the budget dimensions and vector; `ExecutionEnvelopePolicy` with its overrides and
 * `RetryPolicy`; and the records of the `decideRetry` contract. Types only: `budget` and `kernel`
 * enforce them (T51, T64, T65). Off the export map (ADR-023).
 */
import { type TObject, type TOptional, type TProperties, type TSchema, Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import { RUN_OUTCOMES } from "../outcomes.js";
import {
  BUDGET_DIMENSIONS,
  DRIVER_STOPS,
  GUARD_COUNTERS,
  RUN_CAUSES,
  RUN_COMPLETED_REASONS,
  RUN_FAILED_REASONS,
  RUN_REFUSAL_REASONS,
  TURN_OUTCOMES,
} from "../run/vocabulary.js";
import { decimal } from "./accounting.js";
import { contentRef, literals, object, ordinal, safeUInt, schemaRef } from "./identity.js";
import { ModelErrorClassSchema } from "./model.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });
const notEnforced = () => Type.Literal("not-enforced");
const positive = () => Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER });
/** `t` with every member optional, closed like `t`. */
const someOf = <P extends TProperties>(t: TObject<P>) =>
  Type.Object(
    Object.fromEntries(Object.entries(t.properties).map(([k, v]) => [k, Type.Optional(v)])) as {
      [K in keyof P]: TOptional<P[K]>;
    },
    { additionalProperties: false },
  );
/** One member per budget dimension: a count in its unit, or money as T10's exact `Decimal` in USD (never a float). */
const perDimension = <C extends TSchema, M extends TSchema>(count: () => C, money: () => M) =>
  ({
    steps: count(),
    model_calls: count(),
    input_tokens: count(),
    output_tokens: count(),
    total_tokens: count(),
    cost_usd: money(),
    turn_wall_ms: count(),
    run_wall_ms: count(),
    sandbox_ms: count(),
    tool_calls: count(),
    spawns: count(),
    recursion_depth: count(),
    ledger_events: count(),
  }) satisfies Record<(typeof BUDGET_DIMENSIONS)[number], TSchema>;

// ---- The reason and cause domains, each equal to its registered domain ----

export const RunCauseSchema = Type.Union(literals(RUN_CAUSES).anyOf, {
  $id: "heniochos/run-cause@1",
});
export const RunCompletedReasonSchema = Type.Union(literals(RUN_COMPLETED_REASONS).anyOf, {
  $id: "heniochos/run-completed-reason@1",
});
export const RunFailedReasonSchema = Type.Union(literals(RUN_FAILED_REASONS).anyOf, {
  $id: "heniochos/run-failed-reason@1",
});
export const RunRefusalReasonSchema = Type.Union(literals(RUN_REFUSAL_REASONS).anyOf, {
  $id: "heniochos/run-refusal-reason@1",
});
export const DriverStopSchema = Type.Union(literals(DRIVER_STOPS).anyOf, {
  $id: "heniochos/driver-stop@1",
});
export const TurnOutcomeKindSchema = Type.Union(literals(TURN_OUTCOMES).anyOf, {
  $id: "heniochos/turn-outcome-kind@1",
});
/** How a turn ended (REQ-KRN-104): exactly one kind, with the sticky `maxTokensHit` flag. */
export const TurnOutcomeSchema = object(
  { kind: Type.Union(TurnOutcomeKindSchema.anyOf), maxTokensHit: Type.Boolean() },
  "heniochos/turn-outcome@1",
);
export const BudgetDimensionSchema = Type.Union(literals(BUDGET_DIMENSIONS).anyOf, {
  $id: "heniochos/budget-dimension@1",
});

// ---- The terminal outcome (`run.terminal@1`, typed over T5's run-outcome set) ----

const amount = () => Type.Union([safeUInt(), decimal()]);
/** K1 §6.1's members per run outcome; the record's `kind` is T5's `RunOutcome`, and no kind is spelled here. */
const TERMINAL = {
  completed: {
    reason: Type.Union(RunCompletedReasonSchema.anyOf),
    cause: Type.Literal("subject"),
    /** A required verification has passed (REQ-KRN-132); an unrequired one states its status. */
    verification: Type.Union([
      object({ required: Type.Literal(true), status: Type.Literal("passed") }),
      object({
        required: Type.Literal(false),
        status: literals(["passed", "failed", "not-scorable", "not-run"] as const),
      }),
    ]),
    result: Type.Optional(contentRef()),
  },
  failed: {
    reason: Type.Union(RunFailedReasonSchema.anyOf),
    cause: literals([
      "subject",
      "infrastructure",
      "instrument",
      "policy",
      "unknown",
    ] as const satisfies readonly Exclude<(typeof RUN_CAUSES)[number], "operator">[]),
    errorClass: Type.Optional(label()),
    guard: Type.Optional(literals(GUARD_COUNTERS)),
    // Bounded, so the terminal kinds' bodies have a derived cap (T23; ADR-105).
    seam: Type.Optional(Type.String({ pattern: identifierPatterns.slotKey, maxLength: 256 })),
    invariant: Type.Optional(label()),
    detail: Type.Optional(contentRef()),
  },
  /** The canceller's reason is captured content, by reference, never plaintext metadata. */
  cancelled: {
    by: literals(["principal", "parent", "operator"] as const),
    reason: contentRef(),
    cause: Type.Literal("operator"),
  },
  budget_exhausted: {
    dimension: Type.Union(BudgetDimensionSchema.anyOf),
    limit: amount(),
    observed: amount(),
    overshoot: Type.Union([
      object({ value: amount(), provenance: literals(["measured", "estimated"] as const) }),
      Type.Literal("unknown"),
    ]),
    cause: Type.Literal("subject"),
  },
  refused: {
    by: literals(["participant", "kernel", "authority", "sandbox"] as const),
    reason: Type.Union(RunRefusalReasonSchema.anyOf),
    cause: literals(["subject", "policy", "infrastructure"] as const),
  },
} satisfies { [K in (typeof RUN_OUTCOMES)[number]]: TProperties };
const [completed, failed, cancelled, exhausted, refused] = RUN_OUTCOMES;
/** The one terminal outcome of a run, last in its subject stream; a driver stop is never one. */
export const terminalOutcome = ($id?: string) =>
  Type.Union(
    [
      object({ kind: Type.Literal(completed), ...TERMINAL[completed] }),
      object({ kind: Type.Literal(failed), ...TERMINAL[failed] }),
      object({ kind: Type.Literal(cancelled), ...TERMINAL[cancelled] }),
      object({ kind: Type.Literal(exhausted), ...TERMINAL[exhausted] }),
      refusedOutcome(),
    ],
    $id ? { $id } : {},
  );
export const TerminalOutcomeSchema = terminalOutcome("heniochos/terminal-outcome@1");
/** The refusal member alone: the terminal outcome a run's header can end with (REQ-RUN-202). */
export function refusedOutcome() {
  return object({ kind: Type.Literal(refused), ...TERMINAL[refused] });
}

// ---- The execution envelope and retry (SD-191; K1 §5.3, U1 §5.1) ----

/** Carves, guard views and outcome amounts per dimension; reservations are the meter's `AccountVector` (T10). */
export const budgetVector = ($id?: string) =>
  object(
    perDimension(
      () => Type.Optional(safeUInt()),
      () => Type.Optional(decimal()),
    ),
    $id,
  );
export const BudgetVectorSchema = budgetVector("heniochos/budget-vector@1");
const budget = () =>
  object(
    perDimension(
      () => Type.Union([safeUInt(), notEnforced()]),
      () => Type.Union([decimal(), notEnforced()]),
    ),
  );
const backoff = () =>
  object({
    initialMs: safeUInt(),
    factor: Type.Number({ minimum: 1, maximum: 16 }),
    capMs: safeUInt(),
    jitter: Type.Boolean(),
    honorRetryAfter: Type.Boolean(),
  });
/** The one retry policy: only the listed `ModelErrorClass@1` classes retry, `maxAttempts` per step counted durably, every attempt charged. */
const retryPolicy = ($id?: string) =>
  object(
    {
      retryable: Type.Array(Type.Union(ModelErrorClassSchema.anyOf), { uniqueItems: true }),
      maxAttempts: positive(),
      backoff: backoff(),
    },
    $id,
  );
export const RetryPolicySchema = retryPolicy("heniochos/retry-policy@1");
const guards = () =>
  object({
    maxConsecutiveMalformed: positive(),
    maxConsecutiveToolErrors: positive(),
    maxIdenticalToolErrors: positive(),
    noProgressMs: safeUInt(),
    maxParallelCalls: positive(),
  });
const timeouts = () =>
  object({
    modelFirstChunkMs: safeUInt(),
    modelCallMs: safeUInt(),
    toolCallMs: safeUInt(),
    stepMs: safeUInt(),
    approvalDeadlineMs: safeUInt(),
  });
const validation = () =>
  object({ finalOutput: Type.Optional(schemaRef()), maxRepairAttempts: safeUInt() });
const steering = () => object({ maxQueued: safeUInt(), followUpWhenIdle: Type.Boolean() });
const onExhausted = () => literals(["end", "yield_to_principal"] as const);
const streamRecovery = () => literals(["retry_step", "continue_from_partial"] as const);
/**
 * K1 §5.3's execution envelope, resolved: every budget dimension is a value or `not-enforced`, never
 * absent (REQ-KRN-112, REQ-DX-140). `profile` names the profile it was resolved from. The C1 values
 * (`yield_to_principal`, `continue_from_partial`) are vocabulary here; admission refuses them at C0.
 */
export const executionEnvelopePolicy = ($id?: string) =>
  object(
    {
      profile: label(),
      budget: budget(),
      onExhausted: onExhausted(),
      guards: guards(),
      timeouts: timeouts(),
      retry: retryPolicy(),
      validation: validation(),
      steering: steering(),
      streamRecovery: streamRecovery(),
    },
    $id,
  );
export const ExecutionEnvelopePolicySchema = executionEnvelopePolicy(
  "heniochos/execution-envelope-policy@1",
);
const toolBatch = () => literals(["before", "after", "both"] as const);
/**
 * The envelope a run is admitted under, recorded at run start on `ledger.run.created` beside the
 * plan's envelope (SD-128; REQ-KRN-112, REQ-POS-1115; K1 §5.5 rule 1): every budget dimension as a
 * value or `not-enforced`, the loop-shape guards' thresholds, and for each limit whether it is checked
 * before a tool batch runs, after its outcomes, or both (REQ-POS-502; gap MAP-F G-4). Bounded, so the
 * record's size is derivable (ADR-105).
 */
export const effectiveExecutionEnvelope = ($id?: string) =>
  object(
    {
      profile: label(),
      budget: budget(),
      guards: guards(),
      toolBatch: object({
        ...perDimension(toolBatch, toolBatch),
        maxConsecutiveMalformed: toolBatch(),
        maxConsecutiveToolErrors: toolBatch(),
        maxIdenticalToolErrors: toolBatch(),
        noProgressMs: toolBatch(),
        maxParallelCalls: toolBatch(),
      }),
    },
    $id,
  );
export const EffectiveExecutionEnvelopeSchema = effectiveExecutionEnvelope(
  "heniochos/effective-execution-envelope@1",
);
/** U1 §5.1's per-field overrides of a profile: the policy's shape with every field optional, so an override names only what it changes. */
export const executionEnvelopeOverrides = ($id?: string) =>
  object(
    {
      budget: Type.Optional(someOf(budget())),
      onExhausted: Type.Optional(onExhausted()),
      guards: Type.Optional(someOf(guards())),
      timeouts: Type.Optional(someOf(timeouts())),
      retry: Type.Optional(someOf(retryPolicy())),
      validation: Type.Optional(someOf(validation())),
      steering: Type.Optional(someOf(steering())),
      streamRecovery: Type.Optional(streamRecovery()),
    },
    $id,
  );
export const ExecutionEnvelopeOverridesSchema = executionEnvelopeOverrides(
  "heniochos/execution-envelope-overrides@1",
);

/** What `decideRetry` is told about a failed step: the error class, any retry-after, and whether the request may have reached the provider. */
export const StepFailureSchema = object(
  {
    class: Type.Union(ModelErrorClassSchema.anyOf),
    retryAfterMs: Type.Optional(safeUInt()),
    dispatch: literals(["not-sent", "sent", "unknown"] as const),
  },
  "heniochos/step-failure@1",
);
/** The attempt being decided: its durable ordinal (a killed attempt still counts), elapsed time, and a recorded jitter draw so a replay decides the same. */
export const AttemptInfoSchema = object(
  {
    attempt: ordinal(),
    elapsedMs: safeUInt(),
    jitter: Type.Number({ minimum: 0, exclusiveMaximum: 1 }),
  },
  "heniochos/attempt-info@1",
);
export const RetryDecisionSchema = Type.Union(
  [
    object({ kind: Type.Literal("retry"), delayMs: safeUInt() }),
    object({ kind: Type.Literal("give_up") }),
  ],
  { $id: "heniochos/retry-decision@1" },
);

export const controlSources = {
  RunCause: RunCauseSchema,
  RunCompletedReason: RunCompletedReasonSchema,
  RunFailedReason: RunFailedReasonSchema,
  RunRefusalReason: RunRefusalReasonSchema,
  DriverStop: DriverStopSchema,
  TurnOutcomeKind: TurnOutcomeKindSchema,
  TurnOutcome: TurnOutcomeSchema,
  BudgetDimension: BudgetDimensionSchema,
  TerminalOutcome: TerminalOutcomeSchema,
  BudgetVector: BudgetVectorSchema,
  RetryPolicy: RetryPolicySchema,
  ExecutionEnvelopePolicy: ExecutionEnvelopePolicySchema,
  ExecutionEnvelopeOverrides: ExecutionEnvelopeOverridesSchema,
  StepFailure: StepFailureSchema,
  AttemptInfo: AttemptInfoSchema,
  RetryDecision: RetryDecisionSchema,
  EffectiveExecutionEnvelope: EffectiveExecutionEnvelopeSchema,
} as const;
