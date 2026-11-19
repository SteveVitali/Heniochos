/**
 * The failure classes of an effect attempt (REQ-POS-803; SD-197; ADR-128; P7 F27): every failure is
 * `fatal` (a repeat fails the same way), `retryable-after-delay` (the target asks to be tried again
 * later) or `transient` (a repeat may succeed now). Classifying a failure never retries it: a settled
 * tool error reaches the model unless the tool declares a retry policy (REQ-RUN-316, C1), and every
 * attempt, retried or recovered, counts against the durable cap.
 */
import type { ToolErrorClass } from "@heniochos/contracts/harness";

export const FAILURE_CLASSES = ["fatal", "retryable-after-delay", "transient"] as const;
export type FailureClass = (typeof FAILURE_CLASSES)[number];

/** A failed attempt: a typed tool error, a timeout, or an attempt cut off (killed, crashed or its lease lost) before it recorded an outcome. */
export type EffectFailure =
  | {
      readonly kind: "tool_error";
      readonly errorClass: ToolErrorClass;
      readonly retryAfterMs?: number;
    }
  | { readonly kind: "timeout" }
  | { readonly kind: "cut_off" };

/** K3's closed tool-error classes, each with its failure class: refusals and invalid results are fatal, an unavailable provider waits, a broken exchange is transient. */
export const TOOL_ERROR_FAILURES: { readonly [K in ToolErrorClass]: FailureClass } = Object.freeze({
  execution_failed: "transient",
  output_invalid: "fatal",
  precondition_failed: "fatal",
  provider_unavailable: "retryable-after-delay",
  remote_protocol_error: "transient",
  sandbox_refused: "fatal",
  resource_limit: "fatal",
});

/** The failure class of one failed attempt: total, with an unregistered tool-error class `fatal`. A stated retry-after makes a non-fatal tool error retryable after that delay. */
export function classifyFailure(failure: EffectFailure): FailureClass {
  if (failure.kind !== "tool_error") {
    return "transient";
  }
  const c =
    (TOOL_ERROR_FAILURES as Record<string, FailureClass | undefined>)[failure.errorClass] ??
    "fatal";
  return c !== "fatal" && failure.retryAfterMs !== undefined ? "retryable-after-delay" : c;
}
