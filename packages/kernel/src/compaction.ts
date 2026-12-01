/**
 * The context plane in the kernel's model step (T94g; ADR-309; K1 §6.3 row 8; K2 §4.3; REQ-KRN-519 to
 * -521): the kernel drives the plan's compaction chain at K1's points through one injected member,
 * `KernelDeps.compaction`, which the composition builds over `context`'s exports. The kernel builds no
 * `context` object (ADR-287): it imports `context`'s types and two pure functions only.
 * - **The implicit directive** (REQ-KRN-520). Before each `model_step`, the chain's `needs` over the
 *   next request's observation. When a component's trigger fires: its plan, the summariser's call and
 *   any repair nudge, then its one record, committed before the step opens (K2 §4.3's three groups).
 * - **A strategy's `compact` directive** takes the chain's `explicit`, for a non-threshold reason only.
 * - **Row 8** (REQ-KRN-519, -521). An overflow, by error or by stop, takes `onOverflow`: a model-free
 *   compaction toward a fraction of the rejected size, then the step retried. Its end, or a record's,
 *   is the run's terminal outcome (`failed/context_overflow`, `compaction_limit` among them).
 * - **INV-K2-2.** A record that fails `checkCompactionBindings` is never appended: the run ends
 *   `failed/invariant_violated`, naming the invariant and the refusal. INV-K2-1's check is the member's,
 *   over the chunks the composition assembled for the request, before each main request.
 */
import type { EventEnvelope, Refusal, Result, RunRef } from "@heniochos/contracts";
import type { ModelRequest } from "@heniochos/contracts/model";
import type { EventDraft, TerminalOutcome } from "@heniochos/contracts/run";
import {
  type CompactionChain,
  type CompactionNeed,
  type CompactionObservation,
  type OverflowFact,
  type RequestParts,
  type SummaryRequest,
  checkCompactionBindings,
  pendingSummary,
} from "@heniochos/context";

/** A failed terminal outcome, as the chain and the state check give it. */
type FailedOutcome = Extract<TerminalOutcome, { readonly kind: "failed" }>;
/** What the member reads for one request: the run, its committed lineage and the request's output reserve. */
export interface CompactionInput {
  readonly run: RunRef;
  readonly lineage: readonly EventEnvelope[];
  /** The request's output reserve (`output.maxTokens`). */
  readonly output: number;
}
/**
 * The context plane the composition injects (ADR-309): the run's compaction chain and the three
 * functions over the run's records that only the composition can build, each over `context`'s exports.
 */
export interface CompactionPlane {
  /** The run's chain, `createCompactionChain` over the plan's components and the run's state port. */
  readonly chain: CompactionChain;
  /** The next request's measure: the lineage's folds, each live item's tokens, the fixed tiers, the model's window. */
  observe(input: CompactionInput): Promise<CompactionObservation>;
  /** The summariser's request (`SummaryRequest.assembly`) rendered over the lineage, as the request's parts. */
  summary(request: SummaryRequest, input: CompactionInput): Promise<Result<RequestParts, Refusal>>;
  /**
   * INV-K2-1 (`checkStateInvariant`) over the chunks the composition assembled for this call and
   * attempt: null when it holds, else the run's end.
   */
  invariant(
    input: CompactionInput & { readonly call: number; readonly attempt: number },
  ):
    | Extract<TerminalOutcome, { readonly kind: "failed" }>
    | null
    | Promise<Extract<TerminalOutcome, { readonly kind: "failed" }> | null>;
}
/** The summariser's call through the kernel's model-call path: `refused` when its reservation is refused or it ends without a completion. */
export type SummaryCall = (request: ModelRequest) => Promise<"completed" | "refused">;
/** What the driver takes of the kernel's run. */
export interface CompactionPorts {
  readonly run: RunRef;
  /** The main request's output reserve. */
  readonly output: number;
  /** The run's committed lineage, through the ledger's reader. */
  lineage(): Promise<readonly EventEnvelope[]>;
  commit(group: readonly EventDraft[]): Promise<void>;
  /** The next call's ordinal, and the run's model. */
  next(): Pick<ModelRequest, "call" | "model">;
  call: SummaryCall;
  /** The run's end with `outcome`, the drafts in `before` recorded ahead of it: the stop to throw. */
  end(outcome: TerminalOutcome, before: readonly EventDraft[]): Error;
  /** A refusal of the member or the chain: the run's `seam_fault` end, naming the code. */
  fault(code: string, before: readonly EventDraft[]): Error;
}
type CompactDirective = Parameters<CompactionChain["explicit"]>[1];
/** The driver's three K1 points and INV-K2-1's call site. */
export interface CompactionDriver {
  /** The implicit directive before a `model_step` (REQ-KRN-520). */
  before(): Promise<void>;
  /** A strategy's `compact` directive: the chain's refusal of it, or null once it compacted. */
  directive(d: CompactDirective): Promise<Refusal | null>;
  /** Row 8: compacts model-free toward the rejected size, or throws the run's end. */
  overflow(error: OverflowFact["error"], before: readonly EventDraft[]): Promise<void>;
  /** INV-K2-1 before a main request: throws the run's end when it fails. */
  check(call: number, attempt: number): Promise<void>;
}

/** INV-K2-2's end: an unbound record is never appended (ADR-309). */
const UNBOUND = Object.freeze({
  kind: "failed",
  reason: "invariant_violated",
  cause: "subject",
  invariant: "INV-K2-2",
} as const);
/** Row 8's end when the chain names none. */
const OVERFLOWED = Object.freeze({
  kind: "failed",
  reason: "context_overflow",
  cause: "subject",
} as const);

/** The rejected request's size as the chain measures it: the fixed tiers and every live item. */
export const requestTokens = (obs: CompactionObservation): number =>
  obs.view.items.reduce(
    (n, i) => (i.covered === undefined ? n + obs.tokens(i) : n),
    obs.fixedTokens,
  );

/**
 * The summariser's request (ADR-254 decision 1): purpose `compaction`, the span's rendered parts, the
 * output cap. `ModelRequest` has no `allowedTools` member, so the restriction is the tools sent: only
 * those it names, none for an empty one, and never a `toolChoice`, since `model`'s wire check admits
 * only `auto` (worker ruling 2 for T94g, point 1).
 */
export function summariserRequest(
  base: Pick<ModelRequest, "call" | "model">,
  request: SummaryRequest,
  parts: RequestParts,
): ModelRequest {
  const allowed = parts.allowedTools;
  const tools = allowed ? parts.tools.filter((t) => allowed.includes(t.surfaceName)) : parts.tools;
  return {
    ...base,
    attempt: 1,
    purpose: "compaction",
    output: { maxTokens: request.maxOutputTokens },
    system: parts.system,
    messages: parts.messages,
    ...(tools.length > 0 ? { tools } : {}),
  } as ModelRequest;
}

/** Row 8's overflow ordinal: one more than the overflow records since the step opened (resume-safe). */
function overflowAttempt(lineage: readonly EventEnvelope[]): number {
  const opened = lineage.findLastIndex((e) => e.kind === "ledger.step.opened");
  return (
    1 +
    lineage
      .slice(opened + 1)
      .filter(
        (e) =>
          e.kind === "context.compaction.recorded" &&
          (e.payload as { rejected?: unknown }).rejected !== undefined,
      ).length
  );
}

/** The driver of one run's chain at K1's points, over its ports. */
export function compactionDriver(plane: CompactionPlane, ports: CompactionPorts): CompactionDriver {
  const { chain } = plane;
  const input = (lineage: readonly EventEnvelope[]): CompactionInput => ({
    run: ports.run,
    lineage,
    output: ports.output,
  });
  const observed = async (before: readonly EventDraft[] = []) => {
    const lineage = await ports.lineage();
    let obs: CompactionObservation;
    try {
      obs = await plane.observe(input(lineage));
    } catch {
      throw ports.fault("observation_failed", before);
    }
    return { lineage, obs };
  };
  /** The summariser's calls for a summarising plan (K2 §4.3 group 1): the first, then each repair nudge. */
  async function summarise(
    plan: Parameters<CompactionChain["finish"]>[0],
    walked: readonly EventEnvelope[],
    before: readonly EventDraft[],
  ) {
    let lineage = walked;
    for (let next = chain.summaryRequest(plan); next;) {
      const parts = await plane.summary(next, input(lineage));
      if (!parts.ok) {
        throw ports.fault(parts.error.code, before);
      }
      if ((await ports.call(summariserRequest(ports.next(), next, parts.value))) === "refused") {
        return { lineage: await ports.lineage(), refused: true as const };
      }
      lineage = await ports.lineage();
      const nudged = await chain.nudge(plan, { lineage });
      if (!nudged.ok) {
        throw ports.fault(nudged.error.code, before);
      }
      next = nudged.value;
    }
    return { lineage };
  }
  /** One compaction (K2 §4.3): the walk, any summariser's call, then the record, bound or never appended. */
  async function compact(
    obs: CompactionObservation,
    need: CompactionNeed,
    lineage: readonly EventEnvelope[],
    before: readonly EventDraft[],
  ): Promise<void> {
    const plan = chain.plan(obs, need, lineage);
    if (!plan.ok) {
      throw ports.fault(plan.error.code, before);
    }
    const called = plan.value.summarize
      ? await summarise(plan.value, lineage, before)
      : { lineage };
    const summary = "refused" in called ? null : pendingSummary(called.lineage);
    const finished = await chain.finish(plan.value, {
      lineage: called.lineage,
      ...(plan.value.summarize && summary ? { summary } : {}),
      ...("refused" in called ? { refused: true as const } : {}),
    });
    if (!finished.ok) {
      throw ports.fault(finished.error.code, before);
    }
    const bound = checkCompactionBindings(finished.value.body);
    if (!bound.ok) {
      throw ports.end({ ...UNBOUND, errorClass: bound.error.code }, before);
    }
    await ports.commit([finished.value.draft]);
    if (finished.value.end) {
      throw ports.end(finished.value.end, before);
    }
  }
  return {
    async before() {
      const { lineage, obs } = await observed();
      const need = chain.needs(obs);
      if (!need.ok) {
        throw ports.fault(need.error.code, []);
      }
      if (need.value) {
        await compact(obs, need.value, lineage, []);
      }
    },
    async directive(d) {
      const { lineage, obs } = await observed();
      const need = chain.explicit(obs, d);
      if (!need.ok) {
        return need.error;
      }
      await compact(obs, need.value, lineage, []);
      return null;
    },
    async overflow(error, before) {
      const { lineage, obs } = await observed(before);
      const fact = { inputTokens: requestTokens(obs), error, attempt: overflowAttempt(lineage) };
      const need = chain.onOverflow(obs, fact);
      if (!need.ok) {
        throw ports.fault(need.error.code, before);
      }
      if ("end" in need.value) {
        throw ports.end(need.value.end ?? OVERFLOWED, before);
      }
      await compact(obs, need.value, lineage, before);
    },
    async check(call, attempt) {
      const lineage = await ports.lineage();
      let violated: FailedOutcome | null;
      try {
        violated = await plane.invariant({ ...input(lineage), call, attempt });
      } catch {
        throw ports.fault("invariant_check_failed", []);
      }
      if (violated) {
        throw ports.end(violated, []);
      }
    },
  };
}
