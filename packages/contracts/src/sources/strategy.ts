/**
 * The control-strategy contract's records (SD-042; ADR-071; spec §9.6; K1 §4.3, K2 §3.4 and §4.2,
 * X1 §8), C0 slice: the `Directive` a strategy decides, the `Observation` it decides on, its
 * `StrategyContext`, the `StrategyBinding` a run hashes at start, and the declared data of a
 * `ControlStrategy`. The C1 directives (`exec_code`, `subcall`, `spawn`) join with their slices; their
 * requirements are declared at C0, so admission refuses a strategy that needs them (T64). Types only: the kernel and `strategies` implement them (T51, T65). Off the export
 * map (ADR-023).
 */
import { Type } from "typebox";
import { STRATEGY_TOOLS } from "../harness/vocabulary.js";
import { identifierPatterns } from "../identifiers.js";
import type { RUN_COMPLETED_REASONS } from "../run/vocabulary.js";
import { CallOutcomeSchema, CompactionReasonSchema, contextNeed } from "./calls.js";
import { knobSpec, semver } from "./compose.js";
import { budgetVector } from "./control.js";
import { principalInput } from "./harness.js";
import { contentRef, id, literals, object, ordinal, safeUInt, schemaRef } from "./identity.js";
import { StopReasonSchema, UsagePurposeSchema } from "./model.js";
import { OutcomeRecordSchema, reason } from "./outcomes.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });
const kind = () =>
  Type.Unsafe<`${string}#${string}`>(Type.String({ pattern: identifierPatterns.componentKind }));
const knobs = () =>
  Type.Record(Type.String({ pattern: identifierPatterns.fieldName }), Type.Unknown(), {
    additionalProperties: false,
  });
const compaction = () => Type.Union(CompactionReasonSchema.anyOf);

/** K1 §4.3's C0 directives; `model_step` is the only one that calls a model, and every effect still reaches authority. */
export const DirectiveSchema = Type.Union(
  [
    object({
      kind: Type.Literal("model_step"),
      purpose: Type.Union(UsagePurposeSchema.anyOf),
      need: contextNeed(),
      toolset: Type.Union([
        literals(["all", "none"] as const),
        Type.Array(label(), { minItems: 1, uniqueItems: true }),
      ]),
      output: Type.Optional(schemaRef()),
      modelRole: Type.Optional(label()),
    }),
    object({
      kind: Type.Literal("dispatch"),
      calls: Type.Array(ordinal(), { minItems: 1, uniqueItems: true }),
    }),
    object({
      kind: Type.Literal("invoke"),
      call: object({ tool: id("tool"), args: contentRef() }),
    }),
    object({ kind: Type.Literal("validate"), validator: id("component-instance") }),
    object({
      kind: Type.Literal("compact"),
      reason: compaction(),
      implicit: Type.Boolean(),
      target: Type.Optional(
        object({ fractionOfWindow: Type.Number({ exclusiveMinimum: 0, maximum: 1 }) }),
      ),
    }),
    object({
      kind: Type.Literal("await_input"),
      reason: literals(["clarification", "plan_approval"] as const),
    }),
    object({ kind: Type.Literal("yield_turn") }),
    object({
      kind: Type.Literal("finish"),
      reason: literals([
        "answered",
        "submitted",
        "plan_complete",
      ] as const satisfies readonly (typeof RUN_COMPLETED_REASONS)[number][]),
      result: Type.Optional(contentRef()),
    }),
    object({ kind: Type.Literal("give_up"), reason: reason() }),
  ],
  { $id: "heniochos/directive@1" },
);
/** A strategy as a run binds it: its component kind, version and knob values, hashed at run start. */
export const StrategyBindingSchema = object(
  { id: kind(), version: semver(), knobs: knobs() },
  "heniochos/strategy-binding@1",
);
/** The declared data of a `ControlStrategy`: identity, family, knobs (each with its effect test) and the requirements admission checks. */
export const StrategyDeclarationSchema = object(
  {
    id: kind(),
    version: semver(),
    family: literals([
      "tool-loop",
      "verify-retry",
      "plan-execute",
      "state-graph",
      "code-mode",
    ] as const),
    knobs: Type.Array(knobSpec()),
    // K1:1417's requirement list (REQ-KRN-111): what admission checks the bound parts against, with no fallback strategy (T64).
    requires: object({
      tools: literals(STRATEGY_TOOLS),
      structuredOutputs: Type.Optional(Type.Array(schemaRef())),
      validators: Type.Optional(Type.Array(id("component-instance"))),
      codeIsolate: Type.Optional(Type.Boolean()),
      subCalls: Type.Optional(Type.Boolean()),
      children: Type.Optional(Type.Boolean()),
    }),
  },
  "heniochos/control-strategy@1",
);
/** What `decide` sees: typed facts only, with no free-text control channel. `budget` is the remainder per dimension. */
export const ObservationSchema = object(
  {
    last: Type.Optional(
      object({
        stop: Type.Union(StopReasonSchema.anyOf),
        proposed: safeUInt(),
        truncated: Type.Boolean(),
      }),
    ),
    outcomes: Type.Array(Type.Union(CallOutcomeSchema.anyOf)),
    validations: Type.Array(Type.Union(OutcomeRecordSchema.anyOf)),
    budget: budgetVector(),
    turn: object({ turn: ordinal(), step: ordinal() }),
    inputs: Type.Array(principalInput()),
    context: Type.Optional(
      object({
        estimatedTokens: safeUInt(),
        window: safeUInt(),
        epoch: safeUInt(),
        compaction: Type.Optional(
          object({ reason: compaction(), historyTokens: safeUInt(), modelFree: Type.Boolean() }),
        ),
      }),
    ),
  },
  "heniochos/observation@1",
);
/** What `init` sees: the task, the tool names, the knob values and the budget. */
export const StrategyContextSchema = object(
  {
    task: Type.Optional(principalInput()),
    tools: Type.Array(label()),
    knobs: knobs(),
    budget: budgetVector(),
  },
  "heniochos/strategy-context@1",
);

export const strategySources = {
  Directive: DirectiveSchema,
  StrategyBinding: StrategyBindingSchema,
  StrategyDeclaration: StrategyDeclarationSchema,
  Observation: ObservationSchema,
  StrategyContext: StrategyContextSchema,
} as const;
