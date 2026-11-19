// Adopting the `budget` part with no other Heniochos part: a hand-rolled loop keeps the execution
// envelope through budget's `ExecutionGuard` and the turn-boundary adapter, and folds the run's token
// totals with budget's accounting values. Before each model call it checks the call's purpose tag
// against the closed domain, then admits the call against `default@1` (resolved by budget alone, with
// cost not enforced because a model may report no usage, and unpriced spend under a cost ceiling is
// refused) with
// a conservative bound on the rendered request and a fictitious test-only tariff, reserving it on a
// `BudgetMeter` over an in-memory journal; after each call it charges the actuals (an unreported count
// at its reserved bound, never zero) and folds the totals, which stay `unknown`, never zero, while any
// call's usage is. A stop ends the loop through its own typed exit, a refused request. No kernel,
// composer or server is loaded.
import {
  type AccountRef,
  type Refusal,
  type RunRef,
  type UInt,
  type Value,
  refusal,
} from "@heniochos/contracts";
import type { ModelEvent, ModelRequest, UsageRecord } from "@heniochos/contracts/model";
import type {
  EventSink,
  LedgerReader,
  OperationRef,
  TerminalOutcome,
} from "@heniochos/contracts/run";
import {
  checkPurpose,
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
  resolveExecutionEnvelope,
  sumCounts,
  turnBoundary,
} from "@heniochos/budget";

export interface Totals {
  input?: Value<UInt>;
  output?: Value<UInt>;
}
const add = (total: Value<UInt> | undefined, next: Value<UInt>): Value<UInt> =>
  total ? sumCounts([total, next]) : next;
/** The bare loop's run, in its fixture scope, and this example's account in it. */
const RUN = {
  scope: { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 },
  run: "run-1",
} as RunRef;
const ACCOUNT = { scope: RUN.scope, id: "example-account" } as AccountRef;
const DIGEST = `sha256:${"7".repeat(64)}` as const;

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(seams: {
  readonly sink: EventSink;
  readonly reader: LedgerReader;
}): Promise<{
  readonly attach: {
    beforeModel(request: ModelRequest): Promise<ModelRequest | Refusal>;
    afterModel(events: readonly ModelEvent[]): Promise<void>;
  };
  /** The run's token totals so far, for the host's own view. */
  totals(): Readonly<Totals>;
  /** The guard's stop, if it stopped the run. */
  stopped(): TerminalOutcome | undefined;
}> {
  const journal = createMemoryJournal({
    stream: {
      kind: "control",
      ref: { scope: RUN.scope, partition: "principal-1", domain: "accounting", stream: ACCOUNT.id },
    } as never,
  });
  // A patterned, test-only request key: it seals nothing.
  const meter = createBudgetMeter(
    {
      account: ACCOUNT,
      owner: RUN,
      allocation: {
        model_calls: "100",
        input_tokens: "1000000",
        output_tokens: "1000000",
        total_tokens: "2000000",
        "money:USD": "2000000000",
      },
    },
    { journal, commit: requestCommitter(new Uint8Array(32).fill(7), 0), reader: seams.reader },
  );
  await meter.open({
    scope: RUN.scope,
    principal: "principal-1",
    id: "example-open",
  } as OperationRef);
  // A model that reports no usage has unpriced spend, which default@1's cost ceiling refuses (budget_unpriced); this loop's
  // model may not report usage, so cost is not enforced here and every other limit of default@1 is.
  const guard = createExecutionGuard(
    {
      policy: resolveExecutionEnvelope("default@1", { budget: { cost_usd: "not-enforced" } }),
      run: RUN,
      account: ACCOUNT,
      principal: "principal-1",
    },
    { meter, sink: seams.sink, reader: seams.reader },
  );
  let stop: TerminalOutcome | undefined;
  const boundary = turnBoundary(guard, { stop: (o) => void (stop ??= o) });
  const totals: Totals = {};
  let attempt = "";
  const beforeModel = async (request: ModelRequest): Promise<ModelRequest | Refusal> => {
    const purpose = checkPurpose(request.purpose);
    if (!purpose.ok) {
      return purpose.error;
    }
    attempt = `call-${request.call}`;
    // A byte-level tokenizer encodes at least one byte a token, so the request's UTF-8 bytes bound its tokens.
    const bytes = new TextEncoder().encode(JSON.stringify(request)).length;
    const go = await boundary.before({
      attempt,
      purpose: purpose.value,
      request: {
        method: "utf8-bytes",
        version: "1",
        domain: { request: DIGEST, model: request.model.model, dialect: "example" },
        tokens: String(bytes),
        bound: {
          kind: "conservative",
          maxError: "0",
          evidence: DIGEST,
          domain: "byte-level tokenizers",
        },
      },
      output: request.output.maxTokens,
      tariff: {
        priceRecord: DIGEST,
        currency: "USD",
        rates: [{ input: { coefficient: "1", scale: 6 }, output: { coefficient: "2", scale: 6 } }],
        change: { kind: "agreed" },
      },
    });
    return go
      ? request
      : refusal("budget_stopped", `the execution guard stopped the run: ${stop?.kind ?? "wait"}`);
  };
  const afterModel = async (events: readonly ModelEvent[]): Promise<void> => {
    const end = events.find(
      (e) => e.type === "finish" || e.type === "aborted" || e.type === "error",
    ) as { usage?: UsageRecord } | undefined;
    if (end?.usage) {
      totals.input = add(totals.input, end.usage.input.total);
      totals.output = add(totals.output, end.usage.output.total);
    }
    await boundary.after(attempt, end?.usage);
  };
  const refused = await beforeModel({ purpose: "review" } as unknown as ModelRequest);
  if (!("code" in refused) || refused.code !== "purpose_unknown") {
    throw new Error("a purpose outside the closed domain is refused before dispatch");
  }
  return {
    attach: { beforeModel, afterModel },
    totals: () => ({ ...totals }),
    stopped: () => stop,
  };
}
