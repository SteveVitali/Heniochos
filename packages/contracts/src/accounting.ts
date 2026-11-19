/**
 * Accounting values (SD-033; ADR-053; REQ-ARCH-212; X1 §6, T3 §3.2 and §3.4), C0 slice: the
 * resource dimensions, the three-state `Value<T>` whose unknown is never zero, and the type-level
 * dimension rule. The record shapes have their TypeBox sources in `src/sources/accounting.ts` and
 * `src/sources/pairs.ts`; this module adds what a schema cannot state, the generic forms and the
 * operand rule. Declarations only: the exact arithmetic and the unknown-propagating fold are T34's.
 */
import type { Money, Quantity, RecordRef } from "./generated/types.js";

/**
 * T3 §3.4's resource dimensions, each with the unit it is counted in. Every amount except money is
 * an exact non-negative integer string (`UInt`) of its unit; money is a `Money` in one currency. A
 * deadline is an `Instant`, not a quantity. Each dimension's combination and narrowing law (counter,
 * gauge, path depth, deadline) is `budget`'s to declare (REQ-OBS-316).
 */
export const RESOURCE_DIMENSIONS = Object.freeze({
  model_calls: "call",
  tool_calls: "call",
  steps: "step",
  spawns: "spawn",
  approval_requests: "request",
  input_tokens: "token",
  output_tokens: "token",
  total_tokens: "token",
  money: "currency",
  sandbox_instance_ms: "millisecond",
  cpu_ms: "millisecond",
  ingress_bytes: "byte",
  egress_bytes: "byte",
  network_requests: "request",
  ledger_events: "event",
  metadata_bytes: "byte",
  content_bytes: "byte",
  retained_storage_bytes: "byte",
  storage_byte_ms: "byte-millisecond",
  live_sandboxes: "sandbox",
  live_child_slots: "slot",
  live_model_slots: "slot",
  depth: "level",
  wall_ms: "millisecond",
} as const);

/**
 * A value whose absence is stated: `known` with its basis, `missing` (never reported or captured)
 * or `unknown` (reported but untrustworthy). Neither of the last two is a number, and neither is
 * ever written as `0`. Every evidence list names the records the state rests on (T3 §3.2).
 */
export type Value<T> =
  | {
      readonly state: "known";
      readonly value: T;
      readonly basis: "measured" | "reported" | "derived" | "estimated";
      readonly evidence: readonly RecordRef[];
    }
  | {
      readonly state: "missing";
      readonly reason: "not_reported" | "not_captured" | "scope_gap";
      readonly evidence: readonly RecordRef[];
    }
  | {
      readonly state: "unknown";
      readonly reason: "suspect_zero" | "inconsistent" | "aborted" | "unresolved" | "unsupported";
      readonly evidence: readonly RecordRef[];
    };

/** A quantity of exactly the dimension `D`: `QuantityOf<"input_tokens">` cannot hold output tokens or money. */
export type QuantityOf<D extends Quantity["dimension"]> = Quantity & { readonly dimension: D };

/** Money in exactly the currency `C`; one currency is never summed, compared or converted into another. */
export type MoneyIn<C extends string> = Money & { readonly currency: C };

/**
 * The operand rule of every binary operation over quantities, which T34 implements: both operands
 * have the dimension of the first, so adding tokens to calls, or money to tokens, does not type-check.
 */
export type QuantityBinary = <D extends Quantity["dimension"]>(
  a: QuantityOf<D>,
  b: QuantityOf<NoInfer<D>>,
) => QuantityOf<D>;

/** The comparison of two quantities of one dimension; a comparison involving `missing` or `unknown` is `unknown`, never an order. */
export type QuantityComparison = <D extends Quantity["dimension"]>(
  a: QuantityOf<D>,
  b: QuantityOf<NoInfer<D>>,
) => "less" | "equal" | "greater" | "unknown";

/** The operand rule of a binary operation over money: both amounts in the first one's currency. */
export type MoneyBinary = <C extends string>(a: MoneyIn<C>, b: MoneyIn<NoInfer<C>>) => MoneyIn<C>;
