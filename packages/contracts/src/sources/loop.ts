/**
 * The kernel loop's event bodies (SD-127; T51; K1 §7.1; REQ-KRN-130, REQ-KRN-104), each bounded so its
 * kind's `maxBodyBytes` is derived (ADR-105): the control family 17's C0 kinds (`kernel.strategy.bound`,
 * `kernel.retry.scheduled` and `.abandoned`, `kernel.interrupt.applied`, `kernel.seam.faulted`) and the
 * scope family 2's turn and step edges, which the kernel appends under the ledger's producer. A
 * directive rides in the payload of the event that executes it: a model step's in `ledger.step.opened`,
 * a turn-closing directive's in `ledger.turn.closed`. Registered after every other source, so no
 * earlier type's printed form changes. Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import { semver } from "./compose.js";
import { contextNeed } from "./calls.js";
import { TurnOutcomeSchema } from "./control.js";
import {
  contentRef,
  digest,
  id,
  literals,
  object,
  ordinal,
  requestCommitment,
  safeUInt,
} from "./identity.js";
import { ModelErrorClassSchema, StopReasonSchema, UsagePurposeSchema } from "./model.js";
import { StrategyDeclarationSchema } from "./strategy.js";

const label = (max = 128) => Type.String({ minLength: 1, maxLength: max, pattern: "^\\S+$" });
const scope = { turn: ordinal(), step: ordinal() };

/**
 * `kernel.strategy.bound` (K1 §7.1; REQ-KRN-107): the bound strategy's id, version and family, the
 * digest of its resolved knob values, and the values themselves, at most 32 JSON scalars (a string at most 128 characters);
 * and, for a run admitted in one, the minimal C0 read-only or plan mode its tool surface and sandbox follow (REQ-POS-1306; A-11; T64a).
 */
export const StrategyBoundBodySchema = object(
  {
    id: Type.Unsafe<`${string}#${string}`>(
      Type.String({ pattern: identifierPatterns.componentKind, maxLength: 256 }),
    ),
    version: Type.String({
      pattern: (semver() as unknown as { readonly pattern: string }).pattern,
      maxLength: 64,
    }),
    family: StrategyDeclarationSchema.properties.family,
    knobsHash: digest(),
    knobs: Type.Record(
      Type.String({ pattern: "^_?[a-z][a-zA-Z0-9]{0,63}$" }),
      Type.Union([Type.String({ maxLength: 128 }), Type.Number(), Type.Boolean(), Type.Null()]),
      { additionalProperties: false, maxProperties: 32 },
    ),
    mode: Type.Optional(literals(["read-only", "plan"] as const)),
  },
  "heniochos/kernel/strategy-bound@1",
);
/** `kernel.seam.faulted` (REQ-KRN-123): the host seam's slot key, whether it threw or returned a malformed value, and the error's class. */
export const SeamFaultedBodySchema = object(
  {
    seam: Type.String({ pattern: identifierPatterns.slotKey, maxLength: 128 }),
    fault: literals(["threw", "malformed"] as const),
    errorClass: label(),
  },
  "heniochos/kernel/seam-faulted@1",
);
/** `kernel.retry.scheduled` (REQ-KRN-117): the call, the attempt the retry makes, its recorded delay and the failure's class. */
export const RetryScheduledBodySchema = object(
  {
    call: ordinal(),
    attempt: ordinal(),
    delayMs: safeUInt(),
    errorClass: Type.Union(ModelErrorClassSchema.anyOf),
  },
  "heniochos/kernel/retry-scheduled@1",
);
/** `kernel.retry.abandoned`: the call, its last attempt and the failure's class. */
export const RetryAbandonedBodySchema = object(
  { call: ordinal(), attempt: ordinal(), errorClass: Type.Union(ModelErrorClassSchema.anyOf) },
  "heniochos/kernel/retry-abandoned@1",
);
/** `kernel.interrupt.applied` (REQ-KRN-122): what a cancellation step reached, and whether it stopped it hard or cooperatively. */
export const InterruptAppliedBodySchema = object(
  {
    target: literals(["stream", "tool", "child"] as const),
    stop: literals(["hard", "cooperative"] as const),
  },
  "heniochos/kernel/interrupt-applied@1",
);

/** `ledger.turn.opened`: the turn's ordinal and what opened it. */
export const TurnOpenedBodySchema = object(
  { turn: ordinal(), trigger: literals(["task", "input", "continue"] as const) },
  "heniochos/ledger/turn-opened@1",
);
/** `ledger.turn.closed` (REQ-KRN-104): the one turn outcome, with the sticky `maxTokensHit`, and the directive that closed the turn, if one did. */
export const TurnClosedBodySchema = object(
  {
    turn: ordinal(),
    outcome: Type.Object(TurnOutcomeSchema.properties, { additionalProperties: false }),
    directive: Type.Optional(
      object({
        kind: literals(["yield_turn", "await_input", "finish", "give_up"] as const),
        reason: Type.Optional(label(256)),
      }),
    ),
  },
  "heniochos/ledger/turn-closed@1",
);
/**
 * `ledger.step.opened`: the `model_step` directive the step executes, bounded. A declared final output
 * (`output`) is not carried at C0: `output` is a content field, never metadata (ADR-104).
 */
export const StepOpenedBodySchema = object(
  {
    ...scope,
    directive: object({
      kind: Type.Literal("model_step"),
      purpose: Type.Union(UsagePurposeSchema.anyOf),
      need: contextNeed(),
      toolset: Type.Union([
        literals(["all", "none"] as const),
        Type.Array(label(64), { minItems: 1, maxItems: 64, uniqueItems: true }),
      ]),
      modelRole: Type.Optional(label(64)),
    }),
  },
  "heniochos/ledger/step-opened@1",
);
/** `ledger.step.closed`: the step's stop, how many calls it proposed, and whether its response was length-truncated. */
export const StepClosedBodySchema = object(
  {
    ...scope,
    stop: Type.Union(StopReasonSchema.anyOf),
    proposed: Type.Integer({ minimum: 0, maximum: 4096 }),
    truncated: Type.Boolean(),
  },
  "heniochos/ledger/step-closed@1",
);

export const loopBodySources = {
  StrategyBoundBody: StrategyBoundBodySchema,
  SeamFaultedBody: SeamFaultedBodySchema,
  RetryScheduledBody: RetryScheduledBodySchema,
  RetryAbandonedBody: RetryAbandonedBodySchema,
  InterruptAppliedBody: InterruptAppliedBodySchema,
  TurnOpenedBody: TurnOpenedBodySchema,
  TurnClosedBody: TurnClosedBodySchema,
  StepOpenedBody: StepOpenedBodySchema,
  StepClosedBody: StepClosedBodySchema,
} as const;

// ---- T65's loop-control bodies (SD-129, SD-130), registered after every other source ----

/**
 * Who decided a retry (REQ-POS-202, REQ-POS-402): the execution envelope's default policy, or a host hook
 * with the policy's own decision beside it (its kind, and its delay when it retries), so a modified
 * decision reads from the record. The policy's decision is one object, not `RetryDecision`'s union, so
 * no other subpath's report changes (T65; ADR-223).
 */
const decidedBy = () =>
  Type.Union([
    object({ by: Type.Literal("policy") }),
    object({
      by: Type.Literal("hook"),
      policy: object({
        kind: literals(["retry", "give_up"] as const),
        delayMs: Type.Optional(safeUInt()),
      }),
    }),
  ]);
/** `kernel.retry.scheduled`, revision 2 (REQ-KRN-117, REQ-POS-402): revision 1's members, the provider's retry-after as sent, and who decided. */
export const RetryScheduledBodyV2Schema = object(
  {
    call: ordinal(),
    attempt: ordinal(),
    delayMs: safeUInt(),
    errorClass: Type.Union(ModelErrorClassSchema.anyOf),
    retryAfterMs: Type.Optional(safeUInt()),
    decision: decidedBy(),
  },
  "heniochos/kernel/retry-scheduled@2",
);
/** `kernel.retry.abandoned`, revision 2: revision 1's members and who decided to give up. */
export const RetryAbandonedBodyV2Schema = object(
  {
    call: ordinal(),
    attempt: ordinal(),
    errorClass: Type.Union(ModelErrorClassSchema.anyOf),
    decision: decidedBy(),
  },
  "heniochos/kernel/retry-abandoned@2",
);
/**
 * `ledger.input.received` (REQ-KRN-121, REQ-POS-400; K1 §7.1 family 3): one principal input admitted. Its
 * item id is its operation id, so the first admission wins; the input itself is captured content, by
 * reference only; `request` is the scoped commitment a resubmission is matched on.
 */
export const InputReceivedBodySchema = object(
  {
    operationId: id("operation"),
    principal: id("principal"),
    whenBusy: literals(["steer", "follow_up"] as const),
    input: contentRef(),
    request: requestCommitment(),
  },
  "heniochos/ledger/input-received@1",
);
/** `ledger.input.steered` (REQ-KRN-121): a steer input applied at the step boundary inside its turn, recorded before that step's model request. */
export const InputSteeredBodySchema = object(
  { operationId: id("operation"), turn: ordinal(), step: ordinal() },
  "heniochos/ledger/input-steered@1",
);

export const loopControlBodySources = {
  RetryScheduledBodyV2: RetryScheduledBodyV2Schema,
  RetryAbandonedBodyV2: RetryAbandonedBodyV2Schema,
  InputReceivedBody: InputReceivedBodySchema,
  InputSteeredBody: InputSteeredBodySchema,
} as const;
