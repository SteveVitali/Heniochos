/**
 * The closed Harness-plane vocabularies of call outcomes, assembly, final output and handles
 * (SD-178, SD-179, SD-180, SD-038; ADR-073 to ADR-076; K3 §4.4–§4.7, K2 §3.4 and §4.2, X1 §8), each
 * spelled once and read by the schema sources. `_`-prefixed extensions are never members at C0.
 */
import type { GUARD_COUNTERS } from "../run/vocabulary.js";

/** K3 §4.4's intake rejections (REQ-KRN-414): a rejected call is never dispatched. */
export const CALL_REJECTIONS = [
  "truncated_arguments",
  "unknown_tool",
  "unparseable",
  "invalid_arguments",
] as const;
/** K3 §4.4's closed tool-error classes (REQ-KRN-415): a non-zero exit is data, not an error. */
export const TOOL_ERROR_CLASSES = [
  "execution_failed",
  "output_invalid",
  "precondition_failed",
  "provider_unavailable",
  "remote_protocol_error",
  "sandbox_refused",
  "resource_limit",
] as const;
/** K3 §4.7: how a call was stopped, derived from its placement and never declared by the tool (REQ-KRN-119). */
export const STOP_KINDS = ["hard", "cooperative"] as const;
/** The kinds of `CallOutcome`, exactly one per proposed call (REQ-KRN-415). */
export const CALL_OUTCOME_KINDS = [
  "rejected",
  "denied",
  "ok",
  "tool_error",
  "timeout",
  "cancelled",
  "unknown",
] as const;

type Guard = (typeof GUARD_COUNTERS)[number];
type Mapping = { readonly counts: readonly Guard[]; readonly resets: readonly Guard[] };
/**
 * K3 §4.5's guard mapping: the counters each outcome counts toward and the consecutive counters it
 * resets. `maxIdenticalToolErrors` is keyed by `(toolId, errorClass)`, and by `(toolId, 'denied')`
 * for a denial. Only `ok` resets; `cancelled` and `unknown` count toward nothing.
 */
export const CALL_OUTCOME_GUARDS: { readonly [K in (typeof CALL_OUTCOME_KINDS)[number]]: Mapping } =
  Object.freeze({
    rejected: { counts: ["maxConsecutiveMalformed"], resets: [] },
    denied: { counts: ["maxIdenticalToolErrors"], resets: [] },
    ok: { counts: [], resets: ["maxConsecutiveMalformed", "maxConsecutiveToolErrors"] },
    tool_error: { counts: ["maxConsecutiveToolErrors", "maxIdenticalToolErrors"], resets: [] },
    timeout: { counts: ["maxConsecutiveToolErrors", "maxIdenticalToolErrors"], resets: [] },
    cancelled: { counts: [], resets: [] },
    unknown: { counts: [], resets: [] },
  });
/** Each intake rejection counts toward exactly one guard: the model did not form a valid call. */
export const REJECTION_GUARDS: { readonly [K in (typeof CALL_REJECTIONS)[number]]: Guard } =
  Object.freeze({
    truncated_arguments: "maxConsecutiveMalformed",
    unknown_tool: "maxConsecutiveMalformed",
    unparseable: "maxConsecutiveMalformed",
    invalid_arguments: "maxConsecutiveMalformed",
  });

/** K2 §3.4's tiers, assembled from stable to volatile. */
export const TIERS = ["stable", "context", "history", "volatile"] as const;
/** K2 §3.4's segment sources rendered from the resolved plan: the only structural ones (REQ-KRN-504). */
export const STRUCTURAL_SOURCES = ["plan", "framework"] as const;
/** K2 §3.4's other segment sources, whose segments are always content. */
export const CONTENT_SOURCES = [
  "instructions",
  "runtime",
  "principal",
  "model",
  "tool",
  "verify",
  "participant",
  "context",
  "compaction",
  "notice",
] as const;
/** K2 §4.2's compaction reasons; `idle` and `background` are C1 behaviour, kept as vocabulary. */
export const COMPACTION_REASONS = [
  "threshold",
  "overflow",
  "manual",
  "phase_boundary",
  "idle",
  "provider",
  "background",
] as const;
/** K2 §4.9's closed outcomes: every `compact` directive has exactly one record with one of them (REQ-KRN-558). */
export const COMPACTION_OUTCOMES = [
  "applied",
  "skipped",
  "insufficient",
  "failed",
  "stale",
] as const;
/** K2 §4.9's applied-step operations; `clear`, `restructure` and `provider` are C1 strategies' (REQ-KRN-522). */
export const COMPACTION_OPS = ["summarize", "evict", "clear", "restructure", "provider"] as const;

/** X1 §8's handle kinds: tool output, history, input and a live process (`proc`, ended after resume unless reconnect is proved). */
export const HANDLE_KINDS = ["out", "hist", "in", "proc"] as const;

/**
 * K1 §4.3's tools requirement of a strategy (K1:509; REQ-KRN-107): `none`, `any` or `exec`, with T13's
 * `non-exec` kept as a deprecated spelling of `any` (ADR-071; ADR-288). Only `exec` is probed at
 * admission. An `any` strategy is offered the run's `ExecHandle` only when the run's placement is
 * admitted with enforcement, and otherwise its first call on the command path ends the run refused.
 */
export const STRATEGY_TOOLS = ["none", "non-exec", "exec", "any"] as const;
/**
 * T13's spelling of K1's `any`. Every declaration that names it stays valid, and the kernel treats it
 * as before: a `non-exec` strategy is offered no command path.
 * @deprecated since 0.33.0 removal 2027-12-01 use "any" code HENIOCHOS_DEP_0001
 */
export const NON_EXEC_TOOLS = "non-exec";
