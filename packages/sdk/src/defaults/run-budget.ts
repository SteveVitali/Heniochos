/**
 * The composed run's spend (D-T36-6, D-T77a-1's fraction and funding; ruling 0 for T94e, points 2
 * and 3; ADR-305). Over one run, from `budget`'s and `ledger`'s public exports only:
 * - the accounting journal is `createLedgerJournal` on the run account's accounting control stream in
 *   the run store's scope, over a sink that commits each group through the ledger's `transact`,
 *   conditioned on the head it last saw. Its joint-group input is empty at C0 (the reading for REC.2);
 * - the meter is `createBudgetMeter` over that journal, one account per run, funded from the run's
 *   resolved envelope, and opened once the header commits, under the conversation scope's request key;
 * - the guard factory is `createExecutionGuard` over the kernel's sink and meter, warning at 0.8;
 * - the validator's budget admission (T94n.3; ADR-345) is that guard's: each attempt is its `tool`
 *   directive for the test command, which checks the run's `tool_calls` ceiling and charges nothing; a
 *   skill script call's (T94n.5a; ADR-353) is the same directive for `skill.script`;
 * - the request's admission bound is `model`'s own estimate's bound, labelled `conservative`, with
 *   the caller's tariff. `sdk` prices nothing and estimates nothing of its own.
 */
import {
  type AccountRef,
  type Decimal,
  type Digest,
  type EventEnvelope,
  type Head,
  type Refusal,
  type Result,
  type RunRef,
  type StreamRef,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { ModelCapabilities, ModelClient, ModelRequest } from "@heniochos/contracts/model";
import type {
  AppendReceipt,
  EventSink,
  ExecutionEnvelopePolicy,
  OperationRef,
} from "@heniochos/contracts/run";
import {
  type AccountMeter,
  type ExecutionGuard,
  type LeaseGranter,
  type LeaseRenewal,
  type RequestCommitter,
  type TariffBound,
  createBudgetMeter,
  createExecutionGuard,
  createLedgerJournal,
  renewLease,
  requestCommitter,
} from "@heniochos/budget";
import type { GuardFactory, KernelDeps } from "@heniochos/kernel";
import { SKILL_SCRIPT_TOOL, type ScriptBudget } from "@heniochos/instructions";
import { TEST_COMMAND_TOOL, type ValidationBudget } from "@heniochos/verify";
import {
  AppendFailed,
  type RunLedger,
  type StreamGroup,
  emptyHead,
  scopeJournal,
} from "@heniochos/ledger";

const PART = "sdk";
/** The warn fraction the guard records `budget.limit.warned` at: T77a's default (ADR-257 decision 2), passed so the binding is visible. */
export const RUN_WARN_FRACTION: Decimal = Object.freeze({ coefficient: "8", scale: 1 });
/** The account's USD quantum, 10^-9, the guard's default `moneyScale`. */
const MONEY_SCALE = 9;
/** The allocation of a token dimension the envelope leaves `not-enforced` while no token ceiling binds: the safe-integer bound, so it never binds first. */
const UNBOUNDED = String(Number.MAX_SAFE_INTEGER);
const TOKEN_KEYS = ["input_tokens", "output_tokens", "total_tokens"] as const;

/**
 * The run account's allocation per dimension (D-T77a-1; ADR-257 decision 8; ADR-305): `model_calls`
 * and the three token dimensions always, and `money:USD` exactly when `cost_usd` is enforced. An
 * enforced ceiling is its own allocation. A token dimension left `not-enforced` is funded at
 * `total_tokens`' ceiling, which no input or output count can pass first, or else at the safe-integer
 * bound; `model_calls` likewise.
 */
export function runAllocation(envelope: ExecutionEnvelopePolicy): Readonly<Record<string, string>> {
  const b = envelope.budget;
  const total = b.total_tokens === "not-enforced" ? UNBOUNDED : String(b.total_tokens);
  const tokens = Object.fromEntries(
    TOKEN_KEYS.map((k) => [k, b[k] === "not-enforced" ? total : String(b[k])]),
  );
  const cost = b.cost_usd;
  return Object.freeze({
    model_calls: b.model_calls === "not-enforced" ? UNBOUNDED : String(b.model_calls),
    ...tokens,
    ...(cost === "not-enforced"
      ? {}
      : {
          "money:USD": (
            BigInt(cost.coefficient) *
            10n ** BigInt(MONEY_SCALE - cost.scale)
          ).toString(),
        }),
  });
}

/** What one run's spend is bound over. */
export interface RunBudgetInputs {
  readonly run: RunRef;
  /** The principal the account and its operations act for, and the accounting stream's partition. */
  readonly principal: string;
  readonly conversation: string;
  readonly envelope: ExecutionEnvelopePolicy;
  /** The scope's ledger: its `transact`, its reader and its store profile. */
  readonly ledger: Pick<RunLedger, "transact" | "reader" | "describe">;
  /**
   * A takeover's account (T94f; ADR-307; D-T36-6, ADR-305 decision 1): the accounting stream's committed
   * records, which the journal folds at construction, and its last head, where the sink starts. The
   * account is open already, so the hand-over's `open` binds the request key and funds nothing again.
   */
  readonly taken?: { readonly history: readonly EventEnvelope[]; readonly start: Head };
}
/** One run's meter, guard factory and the step that opens the account once the header commits. */
export interface RunBudget {
  /** The run's meter, its `env.budget`; it accepts nothing before `open`. */
  readonly meter: AccountMeter;
  readonly guard: GuardFactory;
  /** The run's guard's lease renewal (T94m; ADR-328); null before the kernel has made the guard. */
  renew(renewal: LeaseRenewal, grant: LeaseGranter): Promise<string | null>;
  /** The validator's attempts, admitted by the run's own guard (T94n.3; ADR-345). */
  readonly validation: ValidationBudget;
  /** A skill script call's admission by the run's own guard (T94n.5a; ADR-353). */
  readonly script: ScriptBudget;
  /** The account the run's meter funds, and its accounting control stream. */
  readonly account: AccountRef;
  readonly stream: StreamRef;
  /** Opens the account under the conversation scope's request key (`requestCommitter`), before the first model call. */
  open(key: Uint8Array, epoch: number): Promise<Result<void, Refusal>>;
}

/**
 * The accounting sink over the run store: each group on `stream` at the head it last saw (`start`
 * first: the stream's empty head, or a takeover's last record), in one `transact` with `joint`'s
 * groups, none at C0 (the joint-commit reading, ADR-305).
 */
export function accountingSink(
  ledger: Pick<RunLedger, "transact">,
  stream: StreamRef,
  conversation: string,
  options: { readonly start?: Head; readonly joint?: () => readonly StreamGroup[] } = {},
): EventSink {
  const joint = options.joint ?? (() => []);
  let expected: Head = options.start ?? emptyHead(stream);
  return {
    async append(group) {
      const r = await ledger.transact([...joint(), { to: { stream, expected }, group }], {
        producers: [{ part: "budget" }],
        conversation,
      } as never);
      if (!r.ok) {
        throw new AppendFailed(r.error.error);
      }
      const receipt = r.value.at(-1) as AppendReceipt;
      expected = receipt.head;
      return receipt;
    },
  };
}

/** Run `run`'s accounting stream (ADR-305 decision 1): `acct-<run>` on the principal's accounting partition. */
export function accountingStream(run: RunRef, principal: string): StreamRef {
  return {
    kind: "control",
    ref: {
      scope: run.scope,
      partition: principal,
      domain: "accounting",
      stream: `acct-${run.run}`,
    },
  } as unknown as StreamRef;
}
/** A takeover's view of the run's account (T94f): the accounting stream's committed records and its head. */
export async function takenAccount(
  ledger: RunLedger,
  run: RunRef,
  principal: string,
  conversation: string,
): Promise<NonNullable<RunBudgetInputs["taken"]>> {
  const stream = accountingStream(run, principal);
  const journal = scopeJournal(ledger, { producers: [{ part: "budget" }], conversation } as never);
  const history: EventEnvelope[] = [];
  for await (const e of journal.read(stream)) {
    history.push(e);
  }
  return { history, start: await journal.head(stream) };
}

/**
 * The run account's journal and meter (ADR-305 decision 1): `acct-<run>` on the run's accounting stream,
 * a takeover's history folded at construction and its sink starting at that history's head. A taken
 * account's meter folds its opened record's allocation over `allocation` (T94n.9; ADR-363).
 */
export function accountMeter(
  inputs: Pick<RunBudgetInputs, "run" | "principal" | "conversation" | "ledger" | "taken">,
  allocation: Readonly<Record<string, string>>,
  commit: RequestCommitter,
): { readonly meter: AccountMeter; readonly account: AccountRef; readonly stream: StreamRef } {
  const { run, principal, ledger, taken } = inputs;
  const account = { scope: run.scope, id: `acct-${run.run}` } as AccountRef;
  const stream = accountingStream(run, principal);
  const journal = createLedgerJournal(
    { stream },
    {
      sink: accountingSink(
        ledger,
        stream,
        inputs.conversation,
        taken ? { start: taken.start } : {},
      ),
      store: ledger as never,
      reader: ledger.reader,
      ...(taken ? { history: taken.history } : {}),
    },
  );
  const meter = createBudgetMeter(
    { account, owner: run, allocation: allocation as never },
    { journal, commit, reader: ledger.reader },
  );
  return { meter, account, stream };
}

/** The run's spend over the scope's ledger. */
export function runBudget(inputs: RunBudgetInputs): RunBudget {
  const { run, principal, ledger } = inputs;
  let commit: RequestCommitter | undefined;
  const { meter, account, stream } = accountMeter(
    inputs,
    runAllocation(inputs.envelope),
    // The committer is the conversation scope's, bound once the header commits; nothing reserves before.
    (scope, request) => {
      if (!commit) {
        throw new RangeError("the run's account is not open");
      }
      return commit(scope, request);
    },
  );
  let made: ExecutionGuard | undefined;
  const guard: GuardFactory = (r, seams) =>
    (made = createExecutionGuard(
      {
        policy: seams.policy,
        run: r,
        account,
        principal,
        warnFraction: RUN_WARN_FRACTION,
        ...(seams.unpricedOverride ? { unpricedOverride: seams.unpricedOverride } : {}),
      },
      { meter: seams.meter, sink: seams.sink, reader: ledger.reader },
    ));
  return {
    meter,
    guard,
    renew: async (renewal, grant) => (made ? renewLease(made, renewal, grant) : null),
    validation: {
      // An attempt is the guard's `tool` directive: an admit admits, a ceiling's stop stops with its exit,
      // and any other answer, or no guard made yet, is refused.
      async admit() {
        const a = made ? await made.admit({ kind: "tool", tool: TEST_COMMAND_TOOL }) : undefined;
        if (a?.verdict === "admit") {
          return { kind: "admit" };
        }
        if (a?.verdict === "stop" && a.outcome.kind === "budget_exhausted") {
          return { kind: "stop", outcome: a.outcome };
        }
        return refusal(
          "budget_unavailable",
          a ? `the run's guard answered ${a.verdict}` : "the run's guard is not made yet",
          ["budget", "validation"],
        );
      },
    },
    script: {
      // A script call is the guard's `tool` directive too: only an admit admits, and nothing runs otherwise.
      async admit() {
        const a = made ? await made.admit({ kind: "tool", tool: SKILL_SCRIPT_TOOL }) : undefined;
        return a?.verdict === "admit"
          ? ok(undefined)
          : err(
              refusal(
                "budget_unavailable",
                a ? `the run's guard answered ${a.verdict}` : "the run's guard is not made yet",
                ["budget", "script"],
              ),
            );
      },
    },
    account,
    stream,
    async open(key, epoch) {
      commit = requestCommitter(key, epoch);
      if (inputs.taken) {
        return ok(undefined);
      }
      const operation = { scope: run.scope, principal, id: `op-open-${run.run}` } as OperationRef;
      const opened = await meter.open(operation).catch(() => undefined);
      return opened?.kind === "accepted"
        ? ok(undefined)
        : err(
            refusal("budget_unavailable", "the run's account could not be opened", [
              "budget",
              "account",
            ]),
          );
    },
  };
}

/** The evidence a conservative bound cites: ADR-148's one-byte assumption, by digest. */
const ONE_BYTE: Digest = unwrap(
  digest({ adr: "ADR-148", assumption: "no token is shorter than one UTF-8 byte" }),
  PART,
);
/**
 * The request's admission bound (`KernelDeps.bound`; ruling 1 for T94c, point 2): its token count is
 * `model`'s estimate's bound, the heuristic value plus its declared error bound (the request's UTF-8
 * bytes), labelled `conservative` over byte-level tokenizers, with the caller's tariff and every
 * dimension enforced before dispatch, and the context window the bound capability record states.
 */
export function runBound(
  client: () => Pick<ModelClient, "estimate">,
  tariff: KernelDeps["tariff"],
  capabilities: ModelCapabilities | undefined,
): NonNullable<KernelDeps["bound"]> {
  const window = capabilities?.limits?.contextTokens;
  return (request: ModelRequest) => {
    const e = client().estimate(request).inputTokens;
    const t: TariffBound | undefined = tariff?.(request.model);
    return {
      request: {
        method: `model.estimate.${e.method}`,
        version: "1",
        domain: {
          request: unwrap(digest(JSON.parse(JSON.stringify(request)) as never), PART),
          model: request.model.model,
          dialect: "anthropic-messages",
        },
        tokens: (BigInt(e.value) + BigInt(e.errorBound)).toString(),
        bound: {
          kind: "conservative",
          maxError: "0",
          evidence: ONE_BYTE,
          domain: "byte-level tokenizers",
        },
      },
      ...(t ? { tariff: t } : {}),
      ...(typeof window === "number" ? { contextWindow: window } : {}),
    };
  };
}
