/**
 * The `ExecutionGuard` (SD-075; ADR-165; REQ-KRN-124, REQ-POS-600, -618, -1003, REQ-OBS-317; K1 §5.3–§5.6,
 * §5.15), C0 slice: the loop-agnostic enforcement core of the execution envelope, which a kernel, a
 * hand-rolled loop or an adapter calls at each boundary, with no kernel import.
 * - **Counters through the ledger.** Every charge is a `budget.usage.consumed` record on the run's
 *   stream, carrying the call's usage and the guard's counters after it; the guard's counters are a
 *   fold over those records read through `contracts`' `LedgerReader`, so a fresh guard over the same
 *   run (a resume) has the same counters, and retries cannot reset them (K1 INV-10).
 * - **Reserve, then consume.** `beforeModelCall` takes the hard admission bound of the call, refuses it
 *   when the bound plus everything in flight exceeds a ceiling, and reserves it on the `BudgetMeter`
 *   before the call. `afterResponse` charges the actuals (a count the response did not report is
 *   charged at its reserved bound, never zero), releases the rest of the in-flight bound, and records
 *   any measured overshoot. The meter is accounted and settled when no attempt is in flight, so each
 *   consumption is drawn from its own reservations.
 * - **Typed results.** Each method returns an `Admission`: `admit`, `stop` with a `TerminalOutcome`, or
 *   `wait` when the parallel-call permit is taken. Unpriced spend under a cost ceiling (a call with no
 *   tariff, or a response whose usage is unavailable) is a typed refusal or failure
 *   (`budget_unpriced`), or proceeds only under a recorded operator override.
 * All guard work runs in one serial order, so simultaneous attempts are admitted one at a time against
 * one another's bounds.
 */
import {
  type AccountRef,
  type AmbientDeps,
  type Decimal,
  type Digest,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RunRef,
  addDecimal,
  ambient,
  canonicalize,
  compareDecimal,
  refusal,
  requireSeams,
  subtractDecimal,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import { CALL_OUTCOME_GUARDS, type CallOutcome } from "@heniochos/contracts/harness";
import type { UsagePurpose, UsageRecord } from "@heniochos/contracts/model";
import {
  type AccountVector,
  BUDGET_DIMENSIONS,
  type AppendReceipt,
  type BudgetDimension,
  type BudgetMeter,
  type BudgetUsageConsumedBody,
  type BudgetVector,
  type EventDraft,
  type EventSink,
  type ExecutionEnvelopePolicy,
  type FundingState,
  type LedgerReader,
  type OperationRef,
  type TerminalOutcome,
} from "@heniochos/contracts/run";
import {
  type HardBound,
  type TariffBound,
  type TokenEstimate,
  hardAdmissionBound,
  priceTokens,
  residualExposure,
} from "./admission.js";

const PART = "budget";
/** The guard's run-stream kind and its committed body schema. */
export const GUARD_EVENT_SCHEMAS = Object.freeze({
  "budget.usage.consumed": {
    id: "heniochos/budget-usage-consumed@1",
    digest: "sha256:fa288253dd8aaedc36eae460c2b2a556d379a0dfd6697010d91dd640a23abdc1" as Digest,
  },
} as const);
/** The dimensions K1 §5.5 rule 1 requires finite at C0 (`cost_usd` only when priced). */
export const C0_FINITE_DIMENSIONS = [
  "steps",
  "model_calls",
  "total_tokens",
  "turn_wall_ms",
  "tool_calls",
  "sandbox_ms",
  "spawns",
  "recursion_depth",
] as const satisfies readonly BudgetDimension[];
const TOKENS = ["input_tokens", "output_tokens", "total_tokens"] as const;
const IDENTICAL_KEPT = 32;
const ZERO: Decimal = { coefficient: "0", scale: 0 };
const ZERO_HASH = `sha256:${"0".repeat(64)}` as Digest;

/** What `admit` is told about the next directive: a turn opening, a step, or a tool call about to dispatch. */
export type DirectiveSummary =
  | { readonly kind: "turn" }
  | { readonly kind: "step" }
  | { readonly kind: "tool"; readonly tool: string };
/** One model call to admit: its unique attempt identity, purpose, the rendered whole request's estimate, the declared output bound, its tariff, and what its route enforces before dispatch (default: every dimension). */
export interface CallBound {
  readonly attempt: string;
  readonly purpose: UsagePurpose;
  readonly request?: TokenEstimate;
  readonly output?: number;
  readonly tariff?: TariffBound;
  readonly supported?: readonly BudgetDimension[];
  readonly contextWindow?: number;
}
export type Admission =
  | { readonly verdict: "admit" }
  | { readonly verdict: "stop"; readonly outcome: TerminalOutcome }
  | { readonly verdict: "wait"; readonly guard: "maxParallelCalls" };
/** The guard's view: consumed, in flight and remaining per dimension; the observed and the documented maximum USD overshoot; whether any spend was unpriced; the loop-shape counters. */
export interface GuardView {
  readonly consumed: BudgetVector;
  readonly inFlight: BudgetVector;
  readonly remaining: BudgetVector;
  readonly overshoot: Decimal;
  readonly maxOvershoot: Decimal;
  readonly unpriced: boolean;
  readonly counters: {
    readonly malformed: number;
    readonly toolErrors: number;
    readonly identical: readonly {
      readonly tool: string;
      readonly error: string;
      readonly count: number;
    }[];
  };
}
export interface ExecutionGuard {
  /** Counters and wall clocks before a directive: a step and a tool call each take one unit of their ceiling. */
  admit(d: DirectiveSummary): Promise<Admission>;
  /** The hard admission bound, checked with everything in flight against each ceiling, then reserved on the meter. */
  beforeModelCall(call: CallBound): Promise<Admission>;
  /** Charges the response's actuals and releases the rest of its bound; a measured overshoot stops the run. */
  afterResponse(attempt: string, usage?: UsageRecord): Promise<Admission>;
  /** The loop-shape counters over F-6b's `CallOutcome` (K3 §4.5's mapping), and the call's sandbox time. */
  onToolOutcome(
    outcome: CallOutcome,
    measured?: { readonly sandboxMs?: number },
  ): Promise<Admission>;
  /** A child's carve: what it asks for, refused when the remainder cannot cover it, never more. */
  onSpawn(request: BudgetVector): Promise<{ readonly carve: BudgetVector } | Refusal>;
  /** A child's spend, charged to this run when it is appended, not when the child exits. */
  onChildUsage(child: RunRef, usage: BudgetVector): Promise<Admission>;
  /** The wall-clock and no-progress checks at `now` (default: the clock). */
  tick(now?: number): Promise<Admission>;
  view(): Promise<GuardView>;
}
export interface ExecutionGuardConfig {
  readonly policy: ExecutionEnvelopePolicy;
  readonly run: RunRef;
  readonly account: AccountRef;
  /** The principal the guard's meter operations act for. */
  readonly principal: string;
  /** This run's recursion depth (default 0, a top-level run). */
  readonly depth?: number;
  /** The run's recorded start, in clock milliseconds (default: the clock at construction). */
  readonly startedAt?: number;
  /** The account's USD quantum, 10^-moneyScale (default 9). */
  readonly moneyScale?: number;
  /** A bounded unmediated-host exposure in USD, part of the documented maximum overshoot (default 0). */
  readonly hostedExposure?: Decimal;
  /** A recorded operator override that lets unpriced spend proceed under a cost ceiling (REQ-KRN-114 states it; T64). */
  readonly unpricedOverride?: RecordRef;
}
export interface ExecutionGuardDeps extends AmbientDeps {
  readonly meter: BudgetMeter;
  readonly sink: EventSink;
  readonly reader: LedgerReader;
}

const CONFIG = {
  type: "object",
  required: ["policy", "run", "account", "principal"],
  additionalProperties: false,
  properties: {
    policy: {
      type: "object",
      required: [
        "profile",
        "budget",
        "onExhausted",
        "guards",
        "timeouts",
        "retry",
        "validation",
        "steering",
        "streamRecovery",
      ],
    },
    run: { type: "object", required: ["scope", "run"] },
    account: { type: "object", required: ["scope", "id"] },
    principal: { type: "string", minLength: 1, maxLength: 128 },
    depth: { type: "integer", minimum: 0 },
    startedAt: { type: "integer", minimum: 0 },
    moneyScale: { type: "integer", minimum: 0, maximum: 18 },
    hostedExposure: { type: "object" },
    unpricedOverride: { type: "object" },
  },
};

const dec = (n: number | bigint): Decimal => ({ coefficient: BigInt(n).toString(), scale: 0 });
const plus = (a: Decimal, b: Decimal): Decimal => unwrap(addDecimal(a, b), PART);
const minus = (a: Decimal, b: Decimal): Decimal => unwrap(subtractDecimal(a, b), PART);
const above = (a: Decimal, b: Decimal): boolean => compareDecimal(a, b) === "greater";
const positive = (a: Decimal): Decimal => (above(a, ZERO) ? a : ZERO);
const same = (a: unknown, b: unknown): boolean =>
  unwrap(canonicalize(a), PART) === unwrap(canonicalize(b), PART);
/** Money in the account's quantum, rounded up so a reservation is never short. */
const quanta = (d: Decimal, scale: number): bigint => {
  const c = BigInt(d.coefficient);
  if (d.scale <= scale) {
    return c * 10n ** BigInt(scale - d.scale);
  }
  const p = 10n ** BigInt(d.scale - scale);
  return (c + p - 1n) / p;
};
const isDecimal = (v: unknown): v is Decimal =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as Decimal).coefficient === "string" &&
  /^(?:0|[1-9][0-9]{0,127})$/u.test((v as Decimal).coefficient) &&
  Number.isInteger((v as Decimal).scale) &&
  (v as Decimal).scale >= 0 &&
  (v as Decimal).scale <= 18;
const fail = (path: readonly (string | number)[], code: string, reason: string): never => {
  throw new RefusedError(PART, refusal(code, reason, ["config", ...path]));
};

interface Attempt {
  readonly attempt: string;
  readonly reservation: string;
  readonly bound: HardBound;
  readonly tariff?: TariffBound;
  readonly purpose: UsagePurpose;
  readonly funded: readonly string[];
}
interface Settled {
  readonly reservation: string;
  readonly record: RecordRef;
  readonly charged: AccountVector;
}

/**
 * Constructs the guard over the run's meter, sink and reader. A missing seam refuses `seam_missing`;
 * an invalid execution envelope refuses `config_invalid`; a C0-required dimension left `not-enforced`
 * refuses `limit_not_finite`; a C1 value (`ledger_events` enforced, `yield_to_principal`,
 * `continue_from_partial`) refuses `limit_unsupported`, so no configured limit is silently inert.
 */
export function createExecutionGuard(
  config: ExecutionGuardConfig,
  deps: ExecutionGuardDeps,
): ExecutionGuard {
  const c = validateConfig<ExecutionGuardConfig>(PART, CONFIG, config);
  requireSeams(PART, deps, ["meter", "sink", "reader"]);
  const p = c.policy;
  for (const d of BUDGET_DIMENSIONS) {
    const v: unknown = p.budget[d];
    if (!(
      v === "not-enforced" ||
      (d === "cost_usd" ? isDecimal(v) : Number.isSafeInteger(v) && (v as number) >= 0)
    )) {
      fail(
        ["policy", "budget", d],
        "config_invalid",
        "every budget dimension is a value or not-enforced",
      );
    }
  }
  for (const d of C0_FINITE_DIMENSIONS) {
    if (p.budget[d] === "not-enforced") {
      fail(["policy", "budget", d], "limit_not_finite", "a C0-required dimension is finite");
    }
  }
  if (p.budget.ledger_events !== "not-enforced") {
    fail(
      ["policy", "budget", "ledger_events"],
      "limit_unsupported",
      "the ledger_events dimension is C1; enforcing it at C0 would be inert",
    );
  }
  if (p.onExhausted !== "end") {
    fail(["policy", "onExhausted"], "limit_unsupported", "yield_to_principal is C1");
  }
  if (p.streamRecovery !== "retry_step") {
    fail(["policy", "streamRecovery"], "limit_unsupported", "continue_from_partial is C1");
  }
  for (const [k, v] of Object.entries(p.guards)) {
    if (!Number.isSafeInteger(v) || v < (k === "noProgressMs" ? 0 : 1)) {
      fail(["policy", "guards", k], "config_invalid", "every guard threshold is a safe integer");
    }
  }
  if (c.hostedExposure !== undefined && !isDecimal(c.hostedExposure)) {
    fail(
      ["hostedExposure"],
      "config_invalid",
      "the hosted exposure is an exact non-negative decimal",
    );
  }
  const { meter, sink, reader } = deps;
  const { clock, ids } = ambient(deps);
  const scale = c.moneyScale ?? 9;
  const depth = c.depth ?? 0;
  const startedAt = c.startedAt ?? clock.now();
  const limit = <D extends BudgetDimension>(d: D) => p.budget[d];

  // The fold over the run's guard records, and what is in flight.
  let cursor = 0;
  const consumed = {
    model_calls: 0,
    input_tokens: 0,
    output_tokens: 0,
    total_tokens: 0,
    cost: ZERO,
    unpriced: false,
  };
  const counters = {
    steps: 0,
    tool_calls: 0,
    sandbox_ms: 0,
    spawns: 0,
    malformed: 0,
    toolErrors: 0,
    identical: new Map<string, { tool: string; error: string; count: number }>(),
  };
  const cumulative = new Map<string, { input: number; output: number }>();
  const inFlight = new Map<string, Attempt>();
  const settled: Settled[] = [];
  let turnStart = startedAt;
  let lastProgress = startedAt;
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T>(f: () => Promise<T>): Promise<T> => {
    const next = chain.then(f);
    chain = next.catch(() => undefined);
    return next;
  };
  const operation = (): OperationRef =>
    ({ scope: c.run.scope, principal: c.principal, id: ids.next() }) as OperationRef;

  async function sync(): Promise<void> {
    for await (const e of reader.events(c.run, {
      after: cursor as never,
      kinds: ["budget.usage.consumed"],
    })) {
      cursor = e.seq;
      if (e.kind !== "budget.usage.consumed") {
        continue;
      }
      const b = e.payload as unknown as BudgetUsageConsumedBody;
      consumed.model_calls += b.charged.model_calls;
      for (const d of TOKENS) {
        consumed[d] += b.charged[d];
      }
      if (b.charged.cost_usd === "unpriced") {
        consumed.unpriced = true;
      } else {
        consumed.cost = plus(consumed.cost, b.charged.cost_usd);
      }
      const { identical, ...rest } = b.counters;
      Object.assign(counters, rest);
      counters.identical = new Map(identical.map((x) => [`${x.tool}\u0000${x.error}`, { ...x }]));
      if (b.cumulative) {
        cumulative.set(b.cumulative.scope, {
          input: b.cumulative.input_tokens,
          output: b.cumulative.output_tokens,
        });
      }
    }
  }

  const exhausted = (
    dimension: BudgetDimension,
    ceiling: number | Decimal,
    observed: number | Decimal,
    over?: { value: number | Decimal; provenance: "measured" | "estimated" },
  ): Admission => ({
    verdict: "stop",
    outcome: {
      kind: "budget_exhausted",
      dimension,
      limit: ceiling,
      observed,
      overshoot: over ?? { value: typeof ceiling === "number" ? 0 : ZERO, provenance: "measured" },
      cause: "subject",
    },
  });
  const failed = (
    reason: Extract<TerminalOutcome, { kind: "failed" }>["reason"],
    cause: "subject" | "policy" | "infrastructure",
    extra: {
      guard?: "maxConsecutiveMalformed" | "maxConsecutiveToolErrors" | "maxIdenticalToolErrors";
      invariant?: string;
    } = {},
  ): Admission => ({ verdict: "stop", outcome: { kind: "failed", reason, cause, ...extra } });
  const admit: Admission = { verdict: "admit" };
  const inFlightSum = (f: (a: Attempt) => number): number =>
    [...inFlight.values()].reduce((s, a) => s + f(a), 0);
  const inFlightCost = (): Decimal =>
    [...inFlight.values()].reduce(
      (s, a) => (a.bound.cost === "unpriced" ? s : plus(s, a.bound.cost)),
      ZERO,
    );
  /** The documented maximum USD overshoot: the residual exposure over every unique attempt in flight, each reserved in full, plus the hosted bound. */
  const maxOvershoot = (): Decimal =>
    unwrap(
      residualExposure(
        [...inFlight.keys()].map((attempt) => ({ attempt, unreserved: ZERO })),
        c.hostedExposure ?? ZERO,
      ),
      PART,
    );

  function wall(now: number): Admission | undefined {
    const turn = limit("turn_wall_ms");
    const run = limit("run_wall_ms");
    if (turn !== "not-enforced" && now - turnStart > turn) {
      return exhausted("turn_wall_ms", turn, now - turnStart, {
        value: now - turnStart - turn,
        provenance: "measured",
      });
    }
    if (run !== "not-enforced" && now - startedAt > run) {
      return exhausted("run_wall_ms", run, now - startedAt, {
        value: now - startedAt - run,
        provenance: "measured",
      });
    }
    if (now - lastProgress > p.guards.noProgressMs) {
      return failed("no_progress", "subject");
    }
    return undefined;
  }
  /** The typed outcome of an admission-bound refusal: before any call it refuses the run; after one, it fails it. */
  function refusedFor(r: Refusal): Admission {
    const unpriced = r.code === "tariff_bound_missing" || r.code === "tariff_unbounded";
    if (consumed.model_calls === 0 && inFlight.size === 0) {
      return {
        verdict: "stop",
        outcome: {
          kind: "refused",
          by: "kernel",
          reason: unpriced ? "budget_unpriced" : "unsupported_requirement",
          cause: "policy",
        },
      };
    }
    return unpriced
      ? failed("budget_unpriced", "policy")
      : failed("invariant_violated", "subject", { invariant: "INV-3" });
  }
  async function funding(): Promise<FundingState | undefined> {
    const v = await meter.view(c.account);
    return "revision" in v ? v : undefined;
  }
  /** Accounts the run's records since the meter's cursor with what the settled attempts consumed, then settles each of their reservations. */
  async function reconcileMeter(through: AppendReceipt): Promise<boolean> {
    const f = await funding();
    if (!f) {
      return false;
    }
    const stream = { kind: "run" as const, ref: c.run };
    const at = f.cursors.find((x) => same(x.stream, stream))?.head;
    const suffix: RecordRef[] = [];
    for await (const e of reader.events(c.run, {
      after: (at?.seq ?? 0) as never,
      until: through.last,
    })) {
      suffix.push({ stream: e.stream, seq: e.seq, hash: e.hash });
    }
    const total = new Map<string, bigint>();
    for (const s of settled) {
      for (const [k, n] of Object.entries(s.charged)) {
        total.set(k, (total.get(k) ?? 0n) + BigInt(n));
      }
    }
    const used: Record<string, string> = {};
    const overrun: Record<string, string> = {};
    for (const [k, n] of total) {
      const held = BigInt(f.reserved[k] ?? "0");
      if (n > 0n) {
        used[k] = (n < held ? n : held).toString();
      }
      if (n > held) {
        overrun[k] = (n - held).toString();
      }
    }
    const head = at ?? { kind: "empty" as const, seq: 0, hash: ZERO_HASH };
    const accounted = await meter.account(
      {
        account: c.account,
        expectedRevision: f.revision,
        from: { stream, head },
        through: { stream, head: through.head },
        suffix,
        consumed: used,
        overrun,
      } as never,
      operation(),
    );
    if (accounted.kind !== "accepted") {
      return false;
    }
    let revision = f.revision + 1;
    for (const s of settled.splice(0)) {
      const r = await meter.settle(
        {
          account: c.account,
          reservation: s.reservation as never,
          proof: [s.record],
          expectedRevision: revision,
        },
        operation(),
      );
      if (r.kind !== "accepted") {
        return false;
      }
      revision += 1;
    }
    return true;
  }
  const snapshot = (): BudgetUsageConsumedBody["counters"] => {
    const identical = [...counters.identical.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, IDENTICAL_KEPT);
    return {
      steps: counters.steps,
      tool_calls: counters.tool_calls,
      sandbox_ms: counters.sandbox_ms,
      spawns: counters.spawns,
      malformed: counters.malformed,
      toolErrors: counters.toolErrors,
      identical: identical as unknown as BudgetUsageConsumedBody["counters"]["identical"],
    };
  };
  async function record(body: Omit<BudgetUsageConsumedBody, "counters">): Promise<AppendReceipt> {
    const draft = {
      kind: "budget.usage.consumed",
      schema: GUARD_EVENT_SCHEMAS["budget.usage.consumed"],
      payload: { ...body, counters: snapshot() },
    } as unknown as EventDraft;
    const receipt = await sink.append([draft]);
    await sync();
    return receipt;
  }
  /** A stop when a token or cost total is past its ceiling, with the measured overshoot. */
  function overshot(estimated: boolean): Admission | undefined {
    for (const d of TOKENS) {
      const ceiling = limit(d);
      if (ceiling !== "not-enforced" && consumed[d] > ceiling) {
        return exhausted(d, ceiling, consumed[d], {
          value: consumed[d] - ceiling,
          provenance: estimated ? "estimated" : "measured",
        });
      }
    }
    const cost = limit("cost_usd");
    if (cost !== "not-enforced" && above(consumed.cost, cost)) {
      return exhausted("cost_usd", cost, consumed.cost, {
        value: minus(consumed.cost, cost),
        provenance: estimated ? "estimated" : "measured",
      });
    }
    return undefined;
  }
  function remaining(now: number): BudgetVector {
    const left = (d: BudgetDimension, used: number): number | undefined =>
      ((l) => (l === "not-enforced" ? undefined : Math.max(0, (l as number) - used)))(limit(d));
    const out: Record<string, number | Decimal | undefined> = {
      steps: left("steps", counters.steps),
      model_calls: left("model_calls", consumed.model_calls + inFlight.size),
      input_tokens: left(
        "input_tokens",
        consumed.input_tokens + inFlightSum((a) => a.bound.inputTokens),
      ),
      output_tokens: left(
        "output_tokens",
        consumed.output_tokens + inFlightSum((a) => a.bound.outputTokens),
      ),
      total_tokens: left(
        "total_tokens",
        consumed.total_tokens + inFlightSum((a) => a.bound.totalTokens),
      ),
      turn_wall_ms: left("turn_wall_ms", now - turnStart),
      run_wall_ms: left("run_wall_ms", now - startedAt),
      sandbox_ms: left("sandbox_ms", counters.sandbox_ms),
      tool_calls: left("tool_calls", counters.tool_calls),
      spawns: left("spawns", counters.spawns),
      recursion_depth: left("recursion_depth", depth),
    };
    const cost = limit("cost_usd");
    if (cost !== "not-enforced") {
      out.cost_usd = positive(minus(minus(cost, consumed.cost), inFlightCost()));
    }
    return Object.fromEntries(
      Object.entries(out).filter(([, v]) => v !== undefined),
    ) as BudgetVector;
  }

  const guard: ExecutionGuard = {
    admit: (d) =>
      serial(async () => {
        await sync();
        const now = clock.now();
        if (d.kind === "turn") {
          turnStart = now;
        }
        const w = wall(now);
        if (w) {
          return w;
        }
        const steps = limit("steps");
        const tools = limit("tool_calls");
        if (d.kind === "step") {
          if (steps !== "not-enforced" && counters.steps + 1 > steps) {
            return exhausted("steps", steps, counters.steps);
          }
          counters.steps += 1;
        }
        if (d.kind === "tool" && tools !== "not-enforced" && counters.tool_calls + 1 > tools) {
          return exhausted("tool_calls", tools, counters.tool_calls);
        }
        return admit;
      }),
    beforeModelCall: (call) =>
      serial(async () => {
        await sync();
        const w = wall(clock.now());
        if (w) {
          return w;
        }
        if (inFlight.has(call.attempt)) {
          return failed("invariant_violated", "subject", { invariant: "INV-3" });
        }
        if (inFlight.size >= p.guards.maxParallelCalls) {
          return { verdict: "wait", guard: "maxParallelCalls" } as const;
        }
        const calls = limit("model_calls");
        if (calls !== "not-enforced" && consumed.model_calls + inFlight.size + 1 > calls) {
          return exhausted("model_calls", calls, consumed.model_calls);
        }
        const priced = limit("cost_usd") !== "not-enforced" && c.unpricedOverride === undefined;
        const required = [
          ...TOKENS.filter((d) => limit(d) !== "not-enforced"),
          ...(priced ? (["cost_usd"] as const) : []),
        ];
        const b = hardAdmissionBound({
          ...(call.request ? { request: call.request } : {}),
          ...(call.output !== undefined ? { output: call.output } : {}),
          ...(call.tariff ? { tariff: call.tariff } : {}),
          required,
          supported: call.supported ?? BUDGET_DIMENSIONS,
          ...(call.contextWindow !== undefined ? { contextWindow: call.contextWindow } : {}),
        });
        if (!b.ok) {
          return refusedFor(b.error);
        }
        const bound = b.value;
        const flight = {
          input_tokens: inFlightSum((a) => a.bound.inputTokens),
          output_tokens: inFlightSum((a) => a.bound.outputTokens),
          total_tokens: inFlightSum((a) => a.bound.totalTokens),
        };
        const want = {
          input_tokens: bound.inputTokens,
          output_tokens: bound.outputTokens,
          total_tokens: bound.totalTokens,
        };
        for (const d of TOKENS) {
          const ceiling = limit(d);
          if (ceiling !== "not-enforced" && consumed[d] + flight[d] + want[d] > ceiling) {
            return exhausted(d, ceiling, consumed[d]);
          }
        }
        const cost = limit("cost_usd");
        if (
          cost !== "not-enforced" &&
          bound.cost !== "unpriced" &&
          above(plus(plus(plus(consumed.cost, inFlightCost()), maxOvershoot()), bound.cost), cost)
        ) {
          return exhausted("cost_usd", cost, consumed.cost);
        }
        // INV-3: no model call without a successful reservation, of every key the account funds.
        const f = await funding().catch(() => undefined);
        if (!f) {
          return failed("budget_meter_unavailable", "infrastructure");
        }
        const amount: Record<string, string> = {
          model_calls: "1",
          input_tokens: String(bound.inputTokens),
          output_tokens: String(bound.outputTokens),
          total_tokens: String(bound.totalTokens),
          ...(bound.cost !== "unpriced"
            ? { "money:USD": quanta(bound.cost, scale).toString() }
            : {}),
        };
        const funded = Object.keys(amount).filter(
          (k) => Object.hasOwn(f.allocation, k) && amount[k] !== "0",
        );
        const reservation = ids.next();
        const r = await meter
          .reserve(
            {
              account: c.account,
              owner: c.run,
              reservation: reservation as never,
              amount: Object.fromEntries(funded.map((k) => [k, amount[k] as string])),
              binding: GUARD_EVENT_SCHEMAS["budget.usage.consumed"].digest,
              expectedRevision: f.revision,
            },
            operation(),
          )
          .catch(() => undefined);
        if (r?.kind === "refused" && r.reason.code === "budget_exhausted") {
          return exhausted(
            meterDimension(funded, amount, f),
            meterLimit(funded, amount, f),
            meterObserved(funded, amount, f),
          );
        }
        if (r?.kind !== "accepted") {
          return failed("budget_meter_unavailable", "infrastructure");
        }
        inFlight.set(call.attempt, {
          attempt: call.attempt,
          reservation,
          bound,
          ...(call.tariff ? { tariff: call.tariff } : {}),
          purpose: call.purpose,
          funded,
        });
        return admit;
      }),
    afterResponse: (attempt, usage) =>
      serial(async () => {
        await sync();
        const a = inFlight.get(attempt);
        if (!a) {
          return failed("invariant_violated", "subject", { invariant: "INV-3" });
        }
        const count = (v: UsageRecord["input"]["total"] | undefined, bound: number) =>
          v?.state === "known" && Number.isSafeInteger(Number(v.value))
            ? { n: Number(v.value), basis: v.basis }
            : { n: bound, basis: "estimated" as const };
        let input = count(usage?.input.total, a.bound.inputTokens);
        let output = count(usage?.output.total, a.bound.outputTokens);
        const accumulation = usage?.accumulation ?? "final";
        let cumulativeNow: BudgetUsageConsumedBody["cumulative"];
        if (
          usage &&
          accumulation === "cumulative" &&
          input.basis !== "estimated" &&
          output.basis !== "estimated"
        ) {
          // A cumulative report is differenced against the last one of its scope (REQ-POS-1003's accumulation rule).
          const scopeId = usage.scope.id;
          const prev = cumulative.get(scopeId) ?? { input: 0, output: 0 };
          cumulativeNow = {
            scope: scopeId as never,
            input_tokens: input.n,
            output_tokens: output.n,
          };
          input = { ...input, n: Math.max(0, input.n - prev.input) };
          output = { ...output, n: Math.max(0, output.n - prev.output) };
        }
        // Usage with unavailable provenance: its tokens are charged at the reserved bound, and its cost is unpriced, never zero.
        const estimated = input.basis === "estimated" || output.basis === "estimated";
        const cost: Decimal | "unpriced" =
          a.tariff && !estimated ? priceTokens(a.tariff, input.n, output.n) : "unpriced";
        const charged = {
          model_calls: 1,
          input_tokens: input.n,
          output_tokens: output.n,
          total_tokens: input.n + output.n,
          cost_usd: cost,
        };
        const receipt = await record({
          attempt: attempt as never,
          reservation: a.reservation as never,
          purpose: a.purpose,
          channel: usage?.channel ?? "estimator",
          accumulation,
          ...(usage ? { observation: usage.observationId } : {}),
          charged,
          basis: {
            input_tokens: input.basis,
            output_tokens: output.basis,
            cost_usd: cost === "unpriced" ? "unpriced" : "priced",
          },
          ...(cumulativeNow ? { cumulative: cumulativeNow } : {}),
        });
        inFlight.delete(attempt);
        // The meter takes an unpriced call's money at its reserved bound: conservative, never zero.
        const money = cost !== "unpriced" ? cost : a.bound.cost;
        const vec: Record<string, string> = {
          model_calls: "1",
          input_tokens: String(input.n),
          output_tokens: String(output.n),
          total_tokens: String(input.n + output.n),
          ...(money !== "unpriced" ? { "money:USD": quanta(money, scale).toString() } : {}),
        };
        settled.push({
          reservation: a.reservation,
          record: {
            stream: { kind: "run", ref: c.run },
            seq: receipt.last,
            hash: receipt.head.hash,
          } as RecordRef,
          charged: Object.fromEntries(a.funded.map((k) => [k, vec[k] ?? "0"])),
        });
        if (inFlight.size === 0 && !(await reconcileMeter(receipt).catch(() => false))) {
          return failed("budget_meter_unavailable", "infrastructure");
        }
        if (
          cost === "unpriced" &&
          limit("cost_usd") !== "not-enforced" &&
          c.unpricedOverride === undefined
        ) {
          return failed("budget_unpriced", "policy");
        }
        return overshot(estimated) ?? admit;
      }),
    onToolOutcome: (o, measured) =>
      serial(async () => {
        await sync();
        counters.tool_calls += 1;
        counters.sandbox_ms += Math.max(0, Math.trunc(measured?.sandboxMs ?? 0));
        const m = CALL_OUTCOME_GUARDS[o.kind];
        if (m.resets.includes("maxConsecutiveMalformed")) {
          counters.malformed = 0;
        }
        if (m.resets.includes("maxConsecutiveToolErrors")) {
          counters.toolErrors = 0;
        }
        if (m.counts.includes("maxConsecutiveMalformed")) {
          counters.malformed += 1;
        }
        if (m.counts.includes("maxConsecutiveToolErrors")) {
          counters.toolErrors += 1;
        }
        let identical = 0;
        if (m.counts.includes("maxIdenticalToolErrors") && o.tool !== undefined) {
          const error =
            o.kind === "tool_error" ? o.errorClass : o.kind === "timeout" ? "timeout" : "denied";
          const k = `${o.tool}\u0000${error}`;
          const hit = counters.identical.get(k) ?? { tool: o.tool, error, count: 0 };
          hit.count += 1;
          counters.identical.set(k, hit);
          identical = hit.count;
        }
        if (o.kind === "ok") {
          lastProgress = clock.now();
        }
        if (counters.malformed >= p.guards.maxConsecutiveMalformed) {
          return failed("malformed_output_limit", "subject", { guard: "maxConsecutiveMalformed" });
        }
        if (counters.toolErrors >= p.guards.maxConsecutiveToolErrors) {
          return failed("tool_error_limit", "subject", { guard: "maxConsecutiveToolErrors" });
        }
        if (identical >= p.guards.maxIdenticalToolErrors) {
          return failed("tool_error_limit", "subject", { guard: "maxIdenticalToolErrors" });
        }
        const sandbox = limit("sandbox_ms");
        if (sandbox !== "not-enforced" && counters.sandbox_ms > sandbox) {
          return exhausted("sandbox_ms", sandbox, counters.sandbox_ms, {
            value: counters.sandbox_ms - sandbox,
            provenance: "measured",
          });
        }
        return admit;
      }),
    onSpawn: (request) =>
      serial(async () => {
        await sync();
        const spawns = limit("spawns");
        const depthLimit = limit("recursion_depth");
        if (spawns !== "not-enforced" && counters.spawns + 1 > spawns) {
          return refusal("spawn_refused", "the spawn ceiling is reached", ["spawns"]);
        }
        if (depthLimit !== "not-enforced" && depth + 1 > depthLimit) {
          return refusal("spawn_refused", "a child would pass the recursion depth ceiling", [
            "recursion_depth",
          ]);
        }
        const left = remaining(clock.now()) as Record<string, number | Decimal | undefined>;
        for (const [d, v] of Object.entries(request)) {
          const r = left[d];
          if (v === undefined || r === undefined) {
            continue;
          }
          if (typeof v === "number" ? v > (r as number) : above(v, r as Decimal)) {
            return refusal(
              "budget_insufficient",
              "a carve is never larger than the parent's remainder",
              [d],
            );
          }
        }
        counters.spawns += 1;
        return { carve: { ...request } };
      }),
    onChildUsage: (child, usage) =>
      serial(async () => {
        await sync();
        const n = (d: "model_calls" | "input_tokens" | "output_tokens"): number => usage[d] ?? 0;
        const cost: Decimal | "unpriced" = usage.cost_usd ?? "unpriced";
        await record({
          attempt: child.run as never,
          child,
          purpose: "subcall",
          channel: "participant",
          accumulation: "incremental",
          charged: {
            model_calls: n("model_calls"),
            input_tokens: n("input_tokens"),
            output_tokens: n("output_tokens"),
            total_tokens: usage.total_tokens ?? n("input_tokens") + n("output_tokens"),
            cost_usd: cost,
          },
          basis: {
            input_tokens: "reported",
            output_tokens: "reported",
            cost_usd: cost === "unpriced" ? "unpriced" : "priced",
          },
        });
        if (
          cost === "unpriced" &&
          limit("cost_usd") !== "not-enforced" &&
          c.unpricedOverride === undefined
        ) {
          return failed("budget_unpriced", "policy");
        }
        return overshot(false) ?? admit;
      }),
    tick: (now) =>
      serial(async () => {
        await sync();
        return wall(now ?? clock.now()) ?? admit;
      }),
    view: () =>
      serial(async () => {
        await sync();
        const ceiling = limit("cost_usd");
        const inflight: Record<string, number | Decimal> = {
          model_calls: inFlight.size,
          input_tokens: inFlightSum((a) => a.bound.inputTokens),
          output_tokens: inFlightSum((a) => a.bound.outputTokens),
          total_tokens: inFlightSum((a) => a.bound.totalTokens),
          cost_usd: inFlightCost(),
        };
        return {
          consumed: {
            model_calls: consumed.model_calls,
            input_tokens: consumed.input_tokens,
            output_tokens: consumed.output_tokens,
            total_tokens: consumed.total_tokens,
            cost_usd: consumed.cost,
            steps: counters.steps,
            tool_calls: counters.tool_calls,
            sandbox_ms: counters.sandbox_ms,
            spawns: counters.spawns,
          } as BudgetVector,
          inFlight: inflight as BudgetVector,
          remaining: remaining(clock.now()),
          overshoot: ceiling === "not-enforced" ? ZERO : positive(minus(consumed.cost, ceiling)),
          maxOvershoot: maxOvershoot(),
          unpriced: consumed.unpriced,
          counters: {
            malformed: counters.malformed,
            toolErrors: counters.toolErrors,
            identical: [...counters.identical.values()].map((x) => ({ ...x })),
          },
        };
      }),
  };
  return guard;
}

/** The budget dimension a meter refusal is reported on: the first funded key that does not fit the account's available balance. */
const METERED: Readonly<Record<string, BudgetDimension>> = {
  model_calls: "model_calls",
  input_tokens: "input_tokens",
  output_tokens: "output_tokens",
  total_tokens: "total_tokens",
  "money:USD": "cost_usd",
};
const available = (f: FundingState, k: string): bigint =>
  BigInt(f.allocation[k] ?? "0") -
  BigInt(f.committed[k] ?? "0") -
  BigInt(f.reserved[k] ?? "0") -
  BigInt(f.closureReserve[k] ?? "0");
const shortKey = (
  funded: readonly string[],
  amount: Record<string, string>,
  f: FundingState,
): string =>
  funded.find((k) => BigInt(amount[k] ?? "0") > available(f, k)) ?? funded[0] ?? "model_calls";
const meterDimension = (
  funded: readonly string[],
  amount: Record<string, string>,
  f: FundingState,
): BudgetDimension => METERED[shortKey(funded, amount, f)] ?? "model_calls";
const meterLimit = (
  funded: readonly string[],
  amount: Record<string, string>,
  f: FundingState,
): number => Number(f.allocation[shortKey(funded, amount, f)] ?? "0");
const meterObserved = (
  funded: readonly string[],
  amount: Record<string, string>,
  f: FundingState,
): number => Number(f.committed[shortKey(funded, amount, f)] ?? "0");

/** The host loop's typed exit or interrupt, which the turn-boundary adapter calls at a stop. */
export interface TurnBoundaryHost {
  stop(outcome: TerminalOutcome): void;
}
/** The turn-boundary adapter's two checks: before each model turn and after its response. Each resolves `true` to go on. */
export interface TurnBoundary {
  before(call: CallBound): Promise<boolean>;
  after(attempt: string, usage?: UsageRecord): Promise<boolean>;
}
/**
 * The turn-boundary adapter (REQ-POS-600): a check before each model turn (the wall clocks, one step
 * and the call's admission) and a check after its response (the charge, and the clocks again), each
 * ending a foreign loop through its own typed exit or interrupt when the guard stops, so token, cost
 * and wall-clock ceilings hold where the loop bounds only turns or nothing. A `wait` goes on no further
 * and calls no exit: the host retries the turn.
 */
export function turnBoundary(guard: ExecutionGuard, host: TurnBoundaryHost): TurnBoundary {
  const go = (a: Admission): boolean =>
    a.verdict === "stop" ? (host.stop(a.outcome), false) : a.verdict === "admit";
  return {
    async before(call) {
      return (
        go(await guard.tick()) &&
        go(await guard.admit({ kind: "step" })) &&
        go(await guard.beforeModelCall(call))
      );
    },
    async after(attempt, usage) {
      return go(await guard.afterResponse(attempt, usage)) && go(await guard.tick());
    },
  };
}
