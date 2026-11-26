/**
 * The call path after intake (REQ-KRN-404, -414, -415, REQ-POS-210, -304, -602; SD-136; ADR-235; K3
 * §4.4–§4.5, §4.7–§4.8, §4.12). A rejected call is answered with its own outcome and touches no seam.
 * A valid one is decided per call, at execution, by the run's `DecisionPoint` over the effect its
 * derivation states: its requirements, class and origin come from intake, never from tool metadata or
 * the caller. An `ask` is an escalation for that call only, answered by the approval seam and recorded
 * with its typed outcome. Only a permit reaches the gate's intent and then the executor, whose result
 * or failure becomes exactly one `CallOutcome` with the model-visible text naming its class.
 */
import type { ContentRef, JsonValue } from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import {
  type CallOutcome,
  type HandleBinding,
  type StopKind,
  TOOL_ERROR_CLASSES,
  type ToolErrorClass,
} from "@heniochos/contracts/harness";
import { type Plannable, planBatches, runBatches } from "./concurrency.js";
import type { PreparedCall, PreparedRejected, PreparedValid } from "./intake.js";
import { timeoutOutcome } from "./stop.js";
import { argErrors } from "./validate.js";

/**
 * What an executor returns: the tool's result with any handles its output spilled to, its own typed
 * failure, or whether a timeout's stop was acknowledged. A throw is `execution_failed`. A timeout's
 * stop kind comes from the tool's placement (SD-139), so an executor's `stop` is ignored.
 */
export type ToolRun =
  | {
      readonly kind: "result";
      readonly content: JsonValue;
      readonly structured?: JsonValue;
      readonly spill?: readonly HandleBinding[];
    }
  | { readonly kind: "error"; readonly errorClass: ToolErrorClass; readonly message: string }
  | { readonly kind: "timeout"; readonly stop?: StopKind; readonly acknowledged: boolean }
  /** The call may have run and is not re-sent: an MCP call whose response stream broke above `observe` (REQ-KRN-436). */
  | { readonly kind: "unknown" };
/** Runs one permitted call under its decision's permit. */
export type ToolExecutor = (
  call: PreparedValid,
  permit: Extract<Decision, { readonly verdict: "permit" }>,
  options?: { readonly signal?: AbortSignal },
) => Promise<ToolRun>;
/** The escalation outcomes REQ-POS-210 types: approved for this one call, refused, cancelled while waiting, or no approval route. */
export const ESCALATION_OUTCOMES = Object.freeze([
  "allowed-once",
  "rejected",
  "cancelled",
  "unavailable",
] as const);
export type EscalationOutcome = (typeof ESCALATION_OUTCOMES)[number];
/** The approval controls' reasons that mean no route could answer (`APPROVAL_CONTROL_REASONS`), so a deny under them is `unavailable`. */
const NO_ROUTE = ["route_unavailable", "enforcement_unavailable"];

/** An approval's resolution: a permit for this one call, or a deny with its record. */
export type Resolved = Exclude<Decision, { readonly verdict: "ask" }>;
/** The identity and stored content of a decided effect, which the gate and the content store mint (T94); never its authority. */
export type EffectRefs = Pick<
  ProposedEffect,
  "effect" | "args" | "argsDigest" | "preview" | "mediation"
>;
export interface DispatchSeams {
  /** The run's decision point: only a strictly valid call reaches it. */
  readonly decide: Pick<DecisionPoint, "decide">;
  /** The decision context, read at each call so it is current there. */
  readonly context: () => Promise<DecisionContext>;
  /** The effect's ordinal and its arguments and preview stored as content. */
  readonly refs: (call: PreparedValid) => Promise<EffectRefs>;
  /** Answers an escalation: the approval's resolution, or `cancelled`. */
  readonly approve: (
    ask: Extract<Decision, { readonly verdict: "ask" }>,
    effect: ProposedEffect,
  ) => Promise<Resolved | "cancelled">;
  /** Records a rejection: its `tools.call.rejected` append (`rejectedDraft`), the raw call stored as content. */
  readonly reject: (call: PreparedRejected) => Promise<void>;
  /**
   * The effect gate: the intent committed with its permit before the executor runs, and the one settle
   * of every decided call, with the handles its output spilled to, so each binding commits before any
   * request prints it (T52's binding site on `effects.effect.settled`).
   */
  readonly effects: {
    begin(
      effect: ProposedEffect,
      permit: Extract<Decision, { readonly verdict: "permit" }>,
    ): Promise<void>;
    settle(
      effect: ProposedEffect,
      outcome: CallOutcome,
      facts?: { readonly spill?: readonly HandleBinding[] },
    ): Promise<void>;
  };
  readonly execute: ToolExecutor;
  /** Stores a result, a label or an error message as content in the run's erasure scope. */
  readonly content: (value: JsonValue) => Promise<ContentRef>;
  readonly signal?: AbortSignal;
}
/** One proposed call's record: its one outcome, the text answered on its call id, and its escalation, nesting and repairs. */
export interface CallRecord {
  readonly call: string;
  readonly outcome: CallOutcome;
  readonly text?: string;
  readonly escalation?: EscalationOutcome;
  readonly parent?: string;
  readonly depth: number;
  readonly repairs: readonly string[];
  readonly model: string;
  /** A `fail_run` tool timed out: the run fails rather than the model seeing the timeout (REQ-POS-602). */
  readonly failRun?: boolean;
  /** The off-context handles the call's output spilled to, settled with it. */
  readonly spill?: readonly HandleBinding[];
}

const quote = (s: string) => `\`${s.slice(0, 128)}\``;
/** The model-visible text of an executed or refused call's outcome: its typed class with its specific message, never a generic retry string. */
export function outcomeText(
  name: string,
  outcome: CallOutcome,
  message?: string,
): string | undefined {
  switch (outcome.kind) {
    case "ok":
    case "rejected":
      return undefined;
    case "tool_error":
      return `${quote(name)} failed (${outcome.errorClass}): ${message ?? "no message"}`;
    case "timeout":
      return `${quote(name)} timed out (${outcome.stop} stop${outcome.acknowledged ? "" : ", not acknowledged"})`;
    case "denied":
      return `${quote(name)} was refused by policy`;
    case "cancelled":
      return `${quote(name)} was cancelled (${outcome.stop} stop)`;
    case "unknown":
      return `${quote(name)} may have run; its outcome is unknown and it is not re-sent`;
  }
}

/** The executor's run as one outcome: a declared output schema checked on a structured result, and a failure's class kept closed. */
async function settled(
  call: PreparedValid,
  run: ToolRun | undefined,
  content: DispatchSeams["content"],
): Promise<{ readonly outcome: CallOutcome; readonly message?: string }> {
  const tool = call.tool.definition.id;
  const fail = async (errorClass: ToolErrorClass, message: string) => ({
    outcome: {
      kind: "tool_error",
      tool,
      errorClass,
      message: await content(message),
    } as CallOutcome,
    message,
  });
  if (run === undefined) {
    return fail("execution_failed", "the tool crashed before it returned a result");
  }
  if (run.kind === "timeout") {
    return { outcome: timeoutOutcome(call.tool.definition, call.effect.class, run.acknowledged) };
  }
  if (run.kind === "unknown") {
    return { outcome: { kind: "unknown", tool } as CallOutcome };
  }
  if (run.kind === "error") {
    const known = (TOOL_ERROR_CLASSES as readonly string[]).includes(run.errorClass);
    return fail(known ? run.errorClass : "execution_failed", run.message);
  }
  const declared = call.tool.definition.output.schema;
  if (
    declared !== undefined &&
    run.structured !== undefined &&
    argErrors(declared, run.structured).length > 0
  ) {
    return fail(
      "output_invalid",
      "the structured result does not meet the tool's declared output schema; it was discarded",
    );
  }
  const label = await content({
    outputTrust: call.tool.definition.authority?.outputTrust ?? "untrusted",
  });
  return {
    outcome: {
      kind: "ok",
      tool,
      result: { content: await content(run.content), label },
    } as CallOutcome,
  };
}
/** How an escalation ended (REQ-POS-210): a permit is `allowed-once`, a deny `rejected` unless no route could answer, and a cancelled wait `cancelled`. */
export function escalationOf(answer: Resolved | "cancelled"): EscalationOutcome {
  if (answer === "cancelled") {
    return "cancelled";
  }
  if (answer.verdict === "permit") {
    return "allowed-once";
  }
  return NO_ROUTE.includes(answer.reason.code) ? "unavailable" : "rejected";
}

/**
 * One prepared call to its one record and its one recorded outcome. A rejection is recorded and
 * returns at once. A valid call's effect is built from its derivation and decided now; an `ask` waits
 * on the approval seam for this call alone; a deny is `denied`; only a permit begins the effect and
 * runs the executor. Every decided call settles exactly once.
 */
export async function dispatch(call: PreparedCall, seams: DispatchSeams): Promise<CallRecord> {
  const base = {
    call: call.call,
    depth: call.depth,
    model: call.model,
    ...(call.parent === undefined ? {} : { parent: call.parent }),
  };
  if (!call.valid) {
    await seams.reject(call);
    return { ...base, outcome: call.outcome, text: call.text, repairs: call.repairsTried };
  }
  const tool = call.tool.definition.id;
  const at = { ...base, repairs: call.repairs };
  const effect: ProposedEffect = {
    ...(await seams.refs(call)),
    requirements: call.requirements,
    origin: call.origin,
    effectClass: call.effect.class,
  } as ProposedEffect;
  const options = seams.signal ? { signal: seams.signal } : {};
  const first = await seams.decide.decide(effect, await seams.context(), options);
  const answer = first.verdict === "ask" ? await seams.approve(first, effect) : first;
  const escalation = first.verdict === "ask" ? { escalation: escalationOf(answer) } : {};
  const finish = async (
    outcome: CallOutcome,
    message?: string,
    spill?: readonly HandleBinding[],
  ): Promise<CallRecord> => {
    const spilled = spill?.length ? { spill } : {};
    await seams.effects.settle(effect, outcome, spilled);
    const text = outcomeText(call.surfaceName, outcome, message);
    return { ...at, ...escalation, outcome, ...(text === undefined ? {} : { text }), ...spilled };
  };
  if (answer === "cancelled") {
    return finish({ kind: "cancelled", tool, stop: "cooperative" } as CallOutcome);
  }
  if (answer.verdict === "deny") {
    return finish({ kind: "denied", tool, decision: answer.record } as CallOutcome);
  }
  await seams.effects.begin(effect, answer);
  const run = await seams.execute(call, answer, options).catch(
    // A throw is the tool's crash, settled `execution_failed` below; its text never reaches the model.
    () => undefined,
  );
  const { outcome, message } = await settled(call, run, seams.content);
  const failRun =
    run?.kind === "timeout" && call.tool.definition.execution.onTimeout === "fail_run";
  const spill = outcome.kind === "ok" && run?.kind === "result" ? run.spill : undefined;
  return { ...(await finish(outcome, message, spill)), ...(failRun ? { failRun } : {}) };
}

/**
 * A step's prepared calls, with records in source order. The rejections are answered first and run
 * nothing; the valid calls run in planned batches under `cap` (the execution envelope's
 * `maxParallelCalls`). `hints` names the calls the model asked to wait for the ones before them.
 */
export async function dispatchAll(
  calls: readonly PreparedCall[],
  seams: DispatchSeams,
  cap: number,
  hints: readonly string[] = [],
): Promise<readonly CallRecord[]> {
  const valid = calls.flatMap((c, i) => (c.valid ? [{ i, c }] : []));
  const plannable: Plannable[] = valid.map(({ c }) => ({
    concurrency: c.concurrency,
    waitForPrevious: hints.includes(c.call),
  }));
  const batches = planBatches(plannable, cap).map((b) => b.map((j) => valid[j]?.i ?? -1));
  const rejected = calls.flatMap((c, i) => (c.valid ? [] : [[i]]));
  return runBatches([...rejected, ...batches], (i) => dispatch(calls[i] as PreparedCall, seams));
}
