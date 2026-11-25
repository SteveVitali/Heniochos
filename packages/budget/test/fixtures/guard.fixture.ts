// The guard's fixtures (T43): one run funded by one account over a memory journal, the run's stream in
// testkit's fake ledger, a manual clock, and fictitious, test-only estimates, tariffs and usage. Every
// identity is fictitious; the request key is a patterned, test-only key that seals nothing. No rate here
// is a real provider price (the data provenance rule; T35).
import {
  type AccountRef,
  type Decimal,
  type Digest,
  type RecordRef,
  type RunRef,
  type StoreScope,
  type StreamRef,
  knownValue,
  unknownValue,
} from "@heniochos/contracts";
import type { UsageRecord } from "@heniochos/contracts/model";
import type { ExecutionEnvelopePolicy, OperationRef } from "@heniochos/contracts/run";
import {
  type AccountMeter,
  type ExecutionGuard,
  type ExecutionGuardConfig,
  type TariffBound,
  type TokenEstimate,
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
  resolveExecutionEnvelope,
} from "@heniochos/budget";
import { type FakeLedger, createFakeLedger, sequentialIds } from "@heniochos/testkit";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t43",
  storeEpoch: 0,
} as StoreScope;
export const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a43" } as RunRef;
export const ACCOUNT = { scope: SCOPE, id: "acct-t43" } as AccountRef;
export const ACCOUNTING = {
  kind: "control",
  ref: { scope: SCOPE, partition: "principal-1", domain: "accounting", stream: "acct-t43" },
} as StreamRef;
export const TEST_KEY = new Uint8Array(32).fill(0x5a);
export const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
export const op = (n: number | string): OperationRef =>
  ({ scope: SCOPE, principal: "principal-1", id: `op-${n}` }) as OperationRef;
export const usd = (coefficient: string, scale: number): Decimal => ({ coefficient, scale });

/** A manual clock: time moves only when a fixture advances it. */
export interface ManualClock {
  now(): number;
  advance(ms: number): void;
}
export const manualClock = (start = 0): ManualClock => {
  let t = start;
  return { now: () => t, advance: (ms) => void (t += ms) };
};

/** `default@1` with every limit loose, so a case trips only the limit it sets. */
export const LOOSE: ExecutionEnvelopePolicy = resolveExecutionEnvelope("default@1", {
  budget: {
    steps: 1e6,
    model_calls: 1e6,
    input_tokens: 1e9,
    output_tokens: 1e9,
    total_tokens: 1e9,
    cost_usd: usd("1000000", 0),
    turn_wall_ms: 1e12,
    run_wall_ms: 1e12,
    sandbox_ms: 1e12,
    tool_calls: 1e6,
    spawns: 1000,
    recursion_depth: 1000,
  },
  guards: {
    maxConsecutiveMalformed: 1000,
    maxConsecutiveToolErrors: 1000,
    maxIdenticalToolErrors: 1000,
    noProgressMs: 1e12,
    maxParallelCalls: 1000,
  },
});
/** `policy` with one budget dimension or guard set to `value`. */
export function withLimit(
  policy: ExecutionEnvelopePolicy,
  name: string,
  value: unknown,
): ExecutionEnvelopePolicy {
  return Object.hasOwn(policy.guards, name)
    ? { ...policy, guards: { ...policy.guards, [name]: value } }
    : { ...policy, budget: { ...policy.budget, [name]: value } };
}

/** A labelled estimate of `tokens` for the rendered whole request (an exact bound unless stated). */
export const estimate = (
  tokens: number,
  bound: TokenEstimate["bound"] = { kind: "exact" },
): TokenEstimate => ({
  method: "fixture-count",
  version: "1",
  domain: { request: H("e"), model: "fixture-model", dialect: "fixture" },
  tokens: String(tokens),
  bound,
});
/** A fictitious tariff: 0.001 USD per input token and 0.002 per output token, agreed for the request's lifetime. */
export const TARIFF: TariffBound = {
  priceRecord: H("f"),
  currency: "USD",
  rates: [{ input: usd("1", 3), output: usd("2", 3) }],
  change: { kind: "agreed" },
};

const ref = (seq: number) =>
  ({ stream: { kind: "run", ref: RUN }, seq, hash: H("b") }) as RecordRef;
/** A call's usage record: known `input` and `output` (`undefined` is unknown), under an accumulation rule. */
export function usageOf(
  input: number | undefined,
  output: number | undefined,
  accumulation: UsageRecord["accumulation"] = "final",
  channel: UsageRecord["channel"] = "provider",
  scope = "call-1",
): UsageRecord {
  const v = (n: number | undefined) =>
    n === undefined
      ? unknownValue("unresolved", [ref(1)])
      : knownValue("reported", String(n), [ref(1)]);
  return {
    schema: { id: "heniochos/usage@1", digest: H("a") },
    observationId: ref(1),
    channel,
    source: { observer: "fixture-model", participantClass: "native" },
    scope: { kind: "call", id: scope, epoch: knownValue("reported", "1", [ref(1)]) },
    accumulation,
    coverage: { complete: input !== undefined, missing: [] },
    input: {
      total: v(input),
      uncached: v(input),
      cacheRead: knownValue("reported", "0", [ref(1)]),
      cacheWrite: knownValue("reported", "0", [ref(1)]),
      writesByTTL: [],
    },
    output: {
      total: v(output),
      reasoning: knownValue("reported", "0", [ref(1)]),
      text: v(output),
      other: knownValue("reported", "0", [ref(1)]),
    },
    modalities: [],
    iterations: [],
    modifiers: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") },
    attribution: {
      kind: "attempt",
      originalCharge: { scope: SCOPE, id: "charge-1" },
      attempt: { run: RUN, call: 1, attempt: 1 },
      purpose: "main",
    },
    posting: "same-charge-only",
  } as unknown as UsageRecord;
}

/** The funded account: 1,000 calls, 10^9 tokens a class and 100 USD in nano-dollar quanta. */
export const ALLOCATION = {
  model_calls: "1000",
  input_tokens: "1000000000",
  output_tokens: "1000000000",
  total_tokens: "1000000000",
  "money:USD": "100000000000",
};

export interface Rig {
  readonly guard: ExecutionGuard;
  readonly meter: AccountMeter;
  readonly ledger: FakeLedger;
  readonly journal: ReturnType<typeof createMemoryJournal>;
  readonly clock: ManualClock;
  /** A second guard over the same run, reader and meter: what a resumed process constructs. */
  reopen(): ExecutionGuard;
}
/** The account opened, and a guard over it at `policy`, with `config` overriding its identities. */
export async function rig(
  policy: ExecutionEnvelopePolicy = LOOSE,
  options: {
    readonly config?: Partial<ExecutionGuardConfig>;
    readonly allocation?: Record<string, string>;
    readonly wrap?: (g: ExecutionGuard) => ExecutionGuard;
  } = {},
): Promise<Rig> {
  const clock = manualClock();
  const ledger = createFakeLedger({ scope: SCOPE });
  const journal = createMemoryJournal({ stream: ACCOUNTING });
  const meter = createBudgetMeter(
    { account: ACCOUNT, owner: RUN, allocation: options.allocation ?? ALLOCATION },
    { journal, commit: requestCommitter(TEST_KEY, 0), reader: ledger },
  );
  await meter.open(op("open"));
  const ids = sequentialIds("g");
  const make = () =>
    createExecutionGuard(
      {
        policy,
        run: RUN,
        account: ACCOUNT,
        principal: "principal-1",
        startedAt: 0,
        ...options.config,
      } as ExecutionGuardConfig,
      { meter, sink: ledger.sink(options.config?.run ?? RUN), reader: ledger, clock, ids },
    );
  const wrap = options.wrap ?? ((g) => g);
  return { guard: wrap(make()), meter, ledger, journal, clock, reopen: () => wrap(make()) };
}

/** The guard's records on `run`'s stream, in order. */
export async function records(
  ledger: FakeLedger,
  run: RunRef = RUN,
): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  for await (const e of ledger.events(run, { kinds: ["budget.usage.consumed"] })) {
    out.push(e.payload as Record<string, unknown>);
  }
  return out;
}

/** Every record on `run`'s stream, in order: its kind, position and body (T77a). */
export async function stream(
  ledger: FakeLedger,
  run: RunRef = RUN,
): Promise<{ kind: string; seq: number; payload: Record<string, unknown> }[]> {
  const out: { kind: string; seq: number; payload: Record<string, unknown> }[] = [];
  for await (const e of ledger.events(run)) {
    out.push({ kind: e.kind, seq: e.seq, payload: e.payload as Record<string, unknown> });
  }
  return out;
}
