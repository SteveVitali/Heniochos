/**
 * The headless client's result and exit status (SD-167; REQ-DX-319, REQ-DX-537; U2 §5.2). The table
 * is data, every row of U2 §5.2's: the cancellation, detach and resumable-suspension outcomes, and a
 * run an unattended deny ends refused, among them. `exitCodeOf` maps one result's facts to a row by
 * U2's precedence: an invocation refused before admission, then a caught signal or a broken pipe,
 * then uncertainty, then the observed typed outcome.
 * - **Kept, never reconstructed.** The result carries the terminal record as committed, with its
 *   cause; the verification summary is the terminal record's, and the usage is the terminal record's
 *   budget facts with their provenance, or `missing`. Nothing is read from assistant text.
 * - **Never a false success.** An unknown or incomplete result is nonzero (8); a nonterminal run is 7,
 *   never a cancellation; exit 0 needs an observed completion and a complete output.
 * - **The released examples** (`CLI_RESULT_EXAMPLES`) keep a nonzero unknown and incomplete result
 *   beside a verified completion, as REQ-DX-537 asks.
 */
import { contracts, type contractsRun } from "@heniochos/sdk";
import type { ConversationView } from "./conversation-view.js";

/** One row of the exit table: its code, the outcome it names, and what it means. */
export interface ExitRow {
  readonly code: number;
  readonly outcome: string;
  readonly meaning: string;
}
/** U2 §5.2's exit table, in its order. */
export const EXIT_TABLE: readonly ExitRow[] = Object.freeze(
  [
    [
      0,
      "completed",
      "observed completed, every required verification passed; with none required the result says required: false",
    ],
    [2, "invalid", "an invalid invocation, input or configuration, refused before admission"],
    [
      3,
      "refused",
      "a definite admission refusal, or an observed terminal refused (a model refusal, or a run an unattended deny ends refused); by, reason and cause kept",
    ],
    [
      4,
      "subject-failed",
      "a subject or task failure, exhausted repair rounds with failed verification among them",
    ],
    [5, "budget-exhausted", "an execution budget exhausted; the dimension and its provenance kept"],
    [
      6,
      "failed",
      "an infrastructure, instrumentation, policy-system or unclassified execution failure; the cause kept",
    ],
    [
      7,
      "nonterminal",
      "the run remains nonterminal: a resumable suspension, parked, waiting for attention, or the client's wait deadline reached",
    ],
    [
      8,
      "unknown",
      "mutation, transport or schema uncertainty prevents determining the operation or the final state; an incomplete output among them",
    ],
    [10, "cancelled", "an observed cancellation without a caught process signal"],
    [
      130,
      "sigint",
      "a caught SIGINT: the result records the actual cancellation, suspension or unknown state",
    ],
    [
      143,
      "sigterm",
      "a caught SIGTERM: the result records the actual cancellation, suspension or unknown state",
    ],
    [
      141,
      "detached",
      "a broken output pipe: the client detaches, and the final result may be absent",
    ],
  ].map(([code, outcome, meaning]) => Object.freeze({ code, outcome, meaning }) as ExitRow),
);

/** What a result observed of its run: a run outcome, a nonterminal state, not admitted, or unknown. */
export const OBSERVED = Object.freeze([
  ...contracts.RUN_OUTCOMES,
  "running",
  "suspended",
  "parked",
  "not_admitted",
  "unknown",
] as const);
export type Observed = (typeof OBSERVED)[number];
/** The verification a result reports: the terminal record's, or what the run never reached. */
export interface VerificationSummary {
  readonly required: boolean;
  readonly status: "passed" | "failed" | "not-run" | "not-scorable";
}
/** The usage a result reports: the terminal record's budget facts, or `missing`, never estimated by the client. */
export type UsageSummary =
  | { readonly provenance: "missing" }
  | {
      readonly provenance: "actual";
      readonly dimension: string;
      readonly limit: unknown;
      readonly observed: unknown;
      readonly overshoot: unknown;
    };
/** The operation the invocation asked for: never sent, or the engine's accepted, refused or unknown. */
export interface OperationSummary {
  readonly status: "invalid" | "accepted" | "refused" | "unknown";
  readonly operationId?: string;
  readonly replayed?: boolean;
  readonly refusal?: Pick<contracts.Refusal, "code" | "reason" | "path">;
}
/** The one `result` record of `heniochos/cli-output@1` (U2 §5.1's `CliResult`). */
export interface CliResult {
  readonly schema: "heniochos/cli-output@1";
  readonly kind: "result";
  readonly outputSeq: number;
  readonly runId?: string;
  readonly cursor?: { readonly run: contracts.RunRef; readonly seq: number };
  readonly operation: OperationSummary;
  readonly observed: Observed;
  readonly terminal?: contractsRun.TerminalOutcome;
  readonly verification: VerificationSummary;
  readonly usage: UsageSummary;
  /** The run's result content, by reference only. */
  readonly content: readonly contracts.ContentRef[];
  readonly outputComplete: boolean;
  readonly exitCode: number;
  /** `run inspect`'s conversation view (T95b), when the invocation asked for one (T96a). */
  readonly view?: ConversationView;
}
/** The facts one exit is mapped from. */
export interface ExitFacts {
  readonly operation: OperationSummary["status"];
  readonly signal?: "SIGINT" | "SIGTERM";
  readonly detached?: boolean;
  readonly observed: Observed;
  readonly terminal?: contractsRun.TerminalOutcome;
  readonly outputComplete: boolean;
}

/** Each observed state's code, where the observation alone decides it. */
const BY_OBSERVED: Readonly<Record<Observed, number>> = Object.freeze({
  completed: 0,
  failed: 6,
  cancelled: 10,
  budget_exhausted: 5,
  refused: 3,
  running: 7,
  suspended: 7,
  parked: 7,
  not_admitted: 3,
  unknown: 8,
});

/** The exit code of `f`, by U2 §5.2's precedence. */
export function exitCodeOf(f: ExitFacts): number {
  if (f.operation === "invalid") {
    return 2;
  }
  if (f.signal !== undefined) {
    return f.signal === "SIGINT" ? 130 : 143;
  }
  if (f.detached === true) {
    return 141;
  }
  // A run outcome observed without its own terminal record is a schema uncertainty, never a success.
  const outcome = (contracts.RUN_OUTCOMES as readonly string[]).includes(f.observed);
  const unrecorded = outcome && f.terminal?.kind !== f.observed;
  if (f.operation === "unknown" || f.observed === "unknown" || !f.outputComplete || unrecorded) {
    return 8;
  }
  if (f.operation === "refused") {
    return 3;
  }
  const t = f.terminal;
  return f.observed === "failed" && t?.kind === "failed" && t.cause === "subject"
    ? 4
    : BY_OBSERVED[f.observed];
}
/** The verification `terminal` records; a run that never reached its verdict reads `not-run`. */
export function verificationOf(
  terminal: contractsRun.TerminalOutcome | undefined,
  required: boolean,
): VerificationSummary {
  if (terminal?.kind === "completed") {
    return terminal.verification;
  }
  if (terminal?.kind === "failed" && terminal.reason === "verification_failed") {
    return { required: true, status: "failed" };
  }
  if (terminal?.kind === "failed" && terminal.reason === "verification_unavailable") {
    return { required: true, status: "not-scorable" };
  }
  return { required, status: "not-run" };
}
/** The budget facts `terminal` records, kept with their provenance; `missing` when it records none. */
export function usageOf(terminal: contractsRun.TerminalOutcome | undefined): UsageSummary {
  if (terminal?.kind !== "budget_exhausted") {
    return { provenance: "missing" };
  }
  const { dimension, limit, observed, overshoot } = terminal;
  return { provenance: "actual", dimension, limit, observed, overshoot };
}

const SCOPE = {
  deployment: "dep-example",
  tenant: "ten-example",
  store: "store-example",
  storeEpoch: 0,
};
const RUN = { scope: SCOPE, run: "run-example" } as unknown as contracts.RunRef;
const example = (r: Omit<CliResult, "schema" | "kind" | "content">): CliResult =>
  Object.freeze({ schema: "heniochos/cli-output@1", kind: "result", content: [], ...r });
/**
 * The released examples (REQ-DX-537): illustrative results, not observed execution. A verified
 * completion exits 0; an unknown start and a parked run whose output was cut short stay nonzero.
 */
export const CLI_RESULT_EXAMPLES: readonly CliResult[] = Object.freeze([
  example({
    outputSeq: 9,
    runId: RUN.run,
    cursor: { run: RUN, seq: 41 },
    operation: { status: "accepted", operationId: "op-example" },
    observed: "completed",
    terminal: {
      kind: "completed",
      reason: "submitted",
      cause: "subject",
      verification: { required: true, status: "passed" },
    },
    verification: { required: true, status: "passed" },
    usage: { provenance: "missing" },
    outputComplete: true,
    exitCode: 0,
  }),
  example({
    outputSeq: 2,
    operation: {
      status: "unknown",
      operationId: "op-example",
      refusal: { code: "handler_fault", reason: "the start's outcome is unknown" },
    },
    observed: "unknown",
    verification: { required: true, status: "not-run" },
    usage: { provenance: "missing" },
    outputComplete: true,
    exitCode: 8,
  }),
  example({
    outputSeq: 5,
    runId: RUN.run,
    cursor: { run: RUN, seq: 17 },
    operation: { status: "accepted", operationId: "op-example" },
    observed: "parked",
    verification: { required: true, status: "not-run" },
    usage: { provenance: "missing" },
    outputComplete: false,
    exitCode: 8,
  }),
]);
