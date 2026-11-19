// The budget part's conformance kit at S0–S4 (SD-048; ADR-101, ADR-146, ADR-151, ADR-165, ADR-166; T43
// deliverable 7). Its construction is the `ExecutionGuard` over a meter on a memory journal and the
// run's sink and reader, refused without its execution envelope, run, account, principal, meter, sink
// or reader. S2 adopts it on testkit's bare loop through the turn-boundary adapter: a conservative
// byte-count estimate of each rendered request, a fictitious test-only tariff, `default@1` with cost not
// enforced (the fake model reports no usage), and the loop's own typed exit (a refused request) at a stop. S3 runs T34's accounting cases (D-T34-1), T36's meter cases over
// the memory journal (D-T36-1) and T43's guard cases, which drive the hand-rolled loop of
// `hand-loop.ts`. S4 proves each configuration key takes effect and runs the generated fires test of
// every configured limit (REQ-POS-1014). S5 is C1. CI-11a runs it from a transpiled copy, so it imports
// only public entry points (S1).
import { type AccountRef, type JsonValue, type RunRef, refusal } from "@heniochos/contracts";
import type { ModelEvent, ModelRequest, UsageRecord } from "@heniochos/contracts/model";
import type { ExecutionEnvelopePolicy, TerminalOutcome } from "@heniochos/contracts/run";
import {
  DEFAULT_EXECUTION_ENVELOPE,
  type ExecutionGuardConfig,
  type ExecutionGuardDeps,
  type TariffBound,
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
  resolveExecutionEnvelope,
  turnBoundary,
} from "@heniochos/budget";
import type { KitAdoption, KnobCase, LoopSeams, StandaloneKit } from "@heniochos/testkit";
import { ACCOUNTING_CASES, METER_CASES } from "./cases.js";
import {
  ACCOUNT,
  ALLOCATION,
  H,
  RUN,
  TARIFF,
  TEST_KEY,
  estimate,
  op,
  records,
  rig,
  usageOf,
  withLimit,
} from "./fixtures/guard.fixture.js";
import { GUARD_CASES } from "./guard-cases.js";
import { runHandLoop } from "./hand-loop.js";
import { LIMIT_CASES } from "./limits.js";

/** The bare loop fixture's run and an account in its scope (testkit's `createLoopFixture`). */
const LOOP_RUN = {
  scope: { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 },
  run: "run-1",
} as RunRef;
const LOOP_ACCOUNT = { scope: LOOP_RUN.scope, id: "budget-kit" } as AccountRef;
/** A fictitious test-only tariff: 0.000001 USD an input token, 0.000002 an output token. */
const KIT_TARIFF: TariffBound = {
  priceRecord: H("7"),
  currency: "USD",
  rates: [{ input: { coefficient: "1", scale: 6 }, output: { coefficient: "2", scale: 6 } }],
  change: { kind: "agreed" },
};

const meterFor = (owner: RunRef, account: AccountRef, seams: Pick<LoopSeams, "reader">) =>
  createBudgetMeter(
    { account, owner, allocation: ALLOCATION },
    {
      journal: createMemoryJournal({
        stream: {
          kind: "control",
          ref: {
            scope: owner.scope,
            partition: "principal-1",
            domain: "accounting",
            stream: account.id,
          },
        } as never,
      }),
      commit: requestCommitter(TEST_KEY, 0),
      reader: seams.reader,
    },
  );

/** S2: the guard on the bare loop, each request bounded by its UTF-8 bytes (a byte-level tokenizer encodes at least one byte a token). */
async function adopt(seams: LoopSeams): Promise<KitAdoption> {
  const meter = meterFor(LOOP_RUN, LOOP_ACCOUNT, seams);
  await meter.open(op("kit-open"));
  // The fake model reports no usage, so its spend is unpriced: under default@1's cost ceiling the guard would end the run budget_unpriced (HOST-10r), so the adoption leaves cost not enforced and keeps every other limit.
  const policy = resolveExecutionEnvelope("default@1", { budget: { cost_usd: "not-enforced" } });
  const guard = createExecutionGuard(
    { policy, run: LOOP_RUN, account: LOOP_ACCOUNT, principal: "principal-1" },
    { meter, sink: seams.sink, reader: seams.reader },
  );
  let stopped: TerminalOutcome | undefined;
  let attempt = "";
  const boundary = turnBoundary(guard, { stop: (o) => void (stopped ??= o) });
  return {
    attach: {
      beforeModel: async (request: ModelRequest) => {
        attempt = `call-${request.call}`;
        const bytes = new TextEncoder().encode(JSON.stringify(request)).length;
        const bound = {
          kind: "conservative",
          maxError: "0",
          evidence: H("6"),
          domain: "byte-level tokenizers",
        } as const;
        const go = await boundary.before({
          attempt,
          purpose: request.purpose,
          request: { ...estimate(bytes, bound), method: "utf8-bytes" },
          output: request.output.maxTokens,
          tariff: KIT_TARIFF,
        });
        return go
          ? request
          : refusal(
              "budget_stopped",
              `the execution guard stopped the run: ${stopped?.kind ?? "wait"}`,
            );
      },
      afterModel: async (events: readonly ModelEvent[]) => {
        const end = events.find(
          (e) => e.type === "finish" || e.type === "aborted" || e.type === "error",
        ) as { usage?: UsageRecord } | undefined;
        await boundary.after(attempt, end?.usage);
      },
    },
  };
}

const CONFIG: ExecutionGuardConfig = {
  policy: DEFAULT_EXECUTION_ENVELOPE,
  run: RUN,
  account: ACCOUNT,
  principal: "principal-1",
};
const OTHER_RUN = { ...RUN, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a44" } as RunRef;
const OTHER_ACCOUNT = { ...ACCOUNT, id: "acct-other" } as AccountRef;
const turns = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    usage: usageOf(100, 50),
    ms: 1000,
    tools:
      i < n - 1
        ? [{ outcome: { kind: "ok", tool: "exec", result: { label: "fixture" } } as never }]
        : [],
  }));
/** Runs three steps of the hand-rolled loop with `config` overriding the guard's, and returns what it showed. */
async function observe(config: Partial<ExecutionGuardConfig>): Promise<JsonValue> {
  const r = await rig(config.policy ?? DEFAULT_EXECUTION_ENVELOPE, { config });
  const exit = await runHandLoop(r.guard, {
    turns: turns(3),
    request: () => estimate(100),
    output: 50,
    tariff: TARIFF,
    clock: r.clock,
  });
  return {
    exit: exit.kind === "stopped" ? (exit.outcome as unknown as JsonValue) : exit.kind,
    onRun: (await records(r.ledger)).length,
    principals: [...new Set(r.journal.entries().map((e) => e.entry.body.operation.principal))],
  };
}
/** S4: each configuration key takes effect. */
const KNOBS: readonly KnobCase[] = [
  {
    name: "policy",
    values: [
      DEFAULT_EXECUTION_ENVELOPE as unknown as JsonValue,
      withLimit(DEFAULT_EXECUTION_ENVELOPE, "steps", 2) as unknown as JsonValue,
    ],
    observe: (_ctx, v) => observe({ policy: v as unknown as ExecutionEnvelopePolicy }),
  },
  {
    name: "run",
    values: [RUN as unknown as JsonValue, OTHER_RUN as unknown as JsonValue],
    observe: (_ctx, v) => observe({ run: v as unknown as RunRef }),
  },
  {
    name: "account",
    values: [ACCOUNT as unknown as JsonValue, OTHER_ACCOUNT as unknown as JsonValue],
    observe: (_ctx, v) => observe({ account: v as unknown as AccountRef }),
  },
  {
    name: "principal",
    values: ["principal-1", "principal-2"],
    observe: (_ctx, v) => observe({ principal: v as string }),
  },
];

export const kit: StandaloneKit<ExecutionGuardConfig, ExecutionGuardDeps> = {
  part: "budget",
  tier: "C0",
  config: CONFIG,
  deps: (seams) => ({
    meter: meterFor(RUN, ACCOUNT, seams),
    sink: seams.sink,
    reader: seams.reader,
  }),
  construct: (config, deps) => createExecutionGuard(config, deps),
  required: {
    config: ["policy", "run", "account", "principal"],
    seams: ["meter", "sink", "reader"],
  },
  adopt,
  scenarios: [...ACCOUNTING_CASES, ...METER_CASES, ...GUARD_CASES],
  knobs: KNOBS,
  limits: LIMIT_CASES,
};
