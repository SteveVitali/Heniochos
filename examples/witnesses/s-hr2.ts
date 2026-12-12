// S-HR2 (REQ-KRN-223; K7 §6.6): the same hand-rolled loop adopting only `budget` and `authority`, with
// fixtures and no testkit, kernel or composer. A scripted model, in process, asks for tool calls. Before
// each tool call the loop asks `authority`'s decision point, admitted with no approval channel bound, so a
// tool no policy names is a typed deny and never an ask (REQ-SEC-210; deny by default, REQ-POS-1303),
// and only a permitted tool runs. Around each model call it reserves and consumes through `budget`'s
// guard under a ceiling the scripted calls exhaust, so the run ends with the typed exit
// `budget_exhausted` and no model call after the stop. Its run's sink and reader are its own, in memory.
import type {
  AccountRef,
  Clock,
  ContentRef,
  EventEnvelope,
  RecordRef,
  RunRef,
  StoreScope,
} from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  DecisionContext,
  ProposedEffect,
  ProtectedRoot,
} from "@heniochos/contracts/authority";
import type {
  AppendReceipt,
  EventSink,
  LedgerReader,
  OperationRef,
  TerminalOutcome,
} from "@heniochos/contracts/run";
import { POLICY_SCHEMA, createAuthority, createDecisionPoint } from "@heniochos/authority";
import {
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
  resolveExecutionEnvelope,
  turnBoundary,
} from "@heniochos/budget";

export const id = "S-HR2";
/** The ceiling the scripted calls exhaust. */
export const MODEL_CALLS = 3;
export interface WitnessResult {
  readonly id: typeof id;
  /** The model calls made, each by its attempt. */
  readonly calls: readonly string[];
  /** Each tool the model asked for, with the decision point's verdict and a denial's typed reason. */
  readonly tools: readonly { tool: string; verdict: string; reason?: string }[];
  /** The tools that ran, each by its turn. */
  readonly ran: readonly string[];
  readonly exit: TerminalOutcome | undefined;
  /** The kinds the run's sink recorded, in order. */
  readonly recorded: readonly string[];
  /** The accounting journal's entries, in order, each reconciliation by its step. */
  readonly journal: readonly string[];
}

const STORE = { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 } as StoreScope;
const RUN = { scope: STORE, run: "s-hr2-run" } as RunRef;
const ACCOUNT = { scope: STORE, id: "s-hr2-account" } as AccountRef;
const DIGEST = `sha256:${"7".repeat(64)}` as const;
const paths = (p: string) => ({ include: [p], except: [] });
/** One permitted tool; any other tool has no policy, and its unmatched default has no approver here. */
const POLICY = {
  schema: POLICY_SCHEMA,
  grants: [{ kind: "fs.read", scope: { paths: paths("/work/**") }, mode: "permit" }],
  defaults: { unmatched: "ask" },
};
/** The host's custody and keystore roots, which every compiled profile denies. */
const ROOTS: readonly ProtectedRoot[] = (["custody", "keystore"] as const).map((purpose) => ({
  root: `/host/${purpose}`,
  purpose,
  backup: { excluded: true, exclusion: { kind: "unobserved" } },
}));
const TOOLS: Record<string, CapabilityRequirement> = {
  read: { kind: "fs.read", scope: { paths: paths("/work/notes.txt") } } as never,
  write: { kind: "fs.write", scope: { paths: paths("/work/out.txt"), mode: "modify" } } as never,
};
/** The scripted model: each answer asks for the next tool, forever; only the budget ends the loop. */
const SCRIPT = ["read", "write", "read"];
const ref = (c: string): ContentRef =>
  ({
    origin: STORE,
    erasureScope: "conv-1",
    epoch: 1,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as ContentRef;

/** The loop's run in memory, over `contracts`' sink and reader types: each record at its position, with its hash. */
function memoryRun(): { sink: EventSink; reader: LedgerReader; events: EventEnvelope[] } {
  const events: EventEnvelope[] = [];
  const head = () => ({
    kind: "committed",
    seq: events.length,
    hash: events.at(-1)?.hash ?? `sha256:${"0".repeat(64)}`,
  });
  return {
    events,
    sink: {
      append: async (group) => {
        const first = events.length + 1;
        for (const d of group) {
          const seq = events.length + 1;
          const hash = `sha256:${seq.toString(16).padStart(64, "0")}`;
          events.push({ ...d, stream: { kind: "run", ref: RUN }, seq, hash } as never);
        }
        return { head: head(), commit: `c-${first}`, first, last: events.length } as never;
      },
    },
    reader: {
      scope: STORE,
      head: async () => head() as never,
      async *events(_run, o = {}) {
        for (const e of events) {
          const at = e.seq as number;
          if (
            at > (o.after ?? 0) &&
            at <= (o.until ?? Infinity) &&
            (o.kinds?.includes(e.kind) ?? true)
          ) {
            yield e;
          }
        }
      },
      get: async (r) => events.find((e) => e.seq === r.seq),
    },
  };
}

/** Runs the loop until the guard stops it, and returns what it observed. */
export async function run(seams: { readonly clock: Clock }): Promise<WitnessResult> {
  const { clock } = seams;
  const store = memoryRun();
  const record = async (d: { readonly kind: string }): Promise<RecordRef> => {
    const receipt: AppendReceipt = await store.sink.append([d as never]);
    return {
      stream: { kind: "run", ref: RUN },
      seq: receipt.last,
      hash: receipt.head.hash,
    } as never;
  };
  // The decision point, admitted with no approval channel bound.
  let n = 0;
  const made = createAuthority(
    { policies: [{ layer: "operator", document: POLICY }], roots: ROOTS },
    {
      store: STORE,
      ids: () => `id-${(n += 1)}`,
      header: () => record({ kind: "authority.grants.bound" }),
      append: record,
    },
  );
  if (!made.ok) {
    throw new Error(`authority refused: ${made.error.code} at ${String(made.error.path)}`);
  }
  const facts = {
    mode: "interactive",
    channel: false,
    principal: "p-1",
    writableRoots: ["/work"],
  } as const;
  const admitted = await made.value.admit({ runId: RUN.run, facts });
  if (!admitted.ok) {
    throw new Error(admitted.error.refusal.code);
  }
  const decisions = createDecisionPoint(
    { approvalDeadlineMs: 900_000, permitTtlMs: 60_000 },
    {
      grants: () => admitted.value.view(),
      bound: admitted.value.bound,
      requirements: () => ref("9"),
      facts: () => ({}),
    },
  );
  if (!decisions.ok) {
    throw new Error(decisions.error.code);
  }
  const { point, drafts } = decisions.value;
  const context = {
    run: RUN,
    principal: "p-1",
    residency: "attached",
    approverEligibility: "unattended-deny",
    generation: {
      storeEpoch: 0,
      session: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1,
      scopeFreeze: 0,
      placement: 0,
    },
    evaluatedAt: new Date(clock.now()).toISOString(),
    policy: {
      schema: { id: "heniochos/policy@1", digest: `sha256:${"2".repeat(64)}` },
      digest: `sha256:${"3".repeat(64)}`,
    },
    budgetAccount: { scope: STORE, account: ACCOUNT.id },
    taintFacts: [],
  } as unknown as DecisionContext;
  // The guard, over a meter on an in-memory journal: every limit of `default@1`, with model calls at the ceiling.
  const journal = createMemoryJournal({
    stream: {
      kind: "control",
      ref: { scope: STORE, partition: "p-1", domain: "accounting", stream: ACCOUNT.id },
    } as never,
  });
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
    {
      journal,
      commit: requestCommitter(new Uint8Array(32).fill(7), 0),
      reader: store.reader,
    },
  );
  await meter.open({ scope: STORE, principal: "p-1", id: "s-hr2-open" } as OperationRef);
  const guard = createExecutionGuard(
    {
      policy: resolveExecutionEnvelope("default@1", {
        budget: { cost_usd: "not-enforced", model_calls: MODEL_CALLS },
      }),
      run: RUN,
      account: ACCOUNT,
      principal: "p-1",
    },
    { meter, sink: store.sink, reader: store.reader, clock },
  );
  let exit: TerminalOutcome | undefined;
  const boundary = turnBoundary(guard, { stop: (o) => void (exit ??= o) });
  const calls: string[] = [];
  const tools: { tool: string; verdict: string; reason?: string }[] = [];
  const ran: string[] = [];
  let ordinal = 0;
  for (let turn = 1; exit === undefined; turn += 1) {
    const attempt = `call-${turn}`;
    const go = await boundary.before({
      attempt,
      purpose: "main",
      request: {
        method: "utf8-bytes",
        version: "1",
        domain: { request: DIGEST, model: "scripted", dialect: "example" },
        tokens: "64",
        bound: {
          kind: "conservative",
          maxError: "0",
          evidence: DIGEST,
          domain: "byte-level tokenizers",
        },
      },
      output: 32,
      tariff: {
        priceRecord: DIGEST,
        currency: "USD",
        rates: [{ input: { coefficient: "1", scale: 6 }, output: { coefficient: "2", scale: 6 } }],
        change: { kind: "agreed" },
      },
    });
    if (!go) {
      break;
    }
    // The scripted model answers in process: it asks for its next tool and reports no usage, so the
    // guard charges the call at its reserved bound, never at zero.
    calls.push(attempt);
    const tool = SCRIPT[(turn - 1) % SCRIPT.length] ?? "read";
    await boundary.after(attempt, undefined);
    const effect = {
      effect: { run: RUN, ordinal: (ordinal += 1) },
      args: ref("a"),
      argsDigest: `hmac-sha256:${"a".repeat(64)}`,
      requirements: [TOOLS[tool]],
      origin: "model",
      effectClass: "observe",
      preview: ref("a"),
      mediation: { origin: "mediated", placement: "host", coverage: [] },
    } as unknown as ProposedEffect;
    const d = await point.decide(effect, context);
    for (const draft of drafts(d, effect, context)) {
      await record(draft);
    }
    tools.push({
      tool,
      verdict: d.verdict,
      ...(d.verdict === "deny" ? { reason: d.reason.code } : {}),
    });
    // Only a permitted tool runs; this loop's tools only read, so running one is noting it.
    if (d.verdict === "permit") {
      ran.push(`${turn}:${tool}`);
    }
  }
  return {
    id,
    calls,
    tools,
    ran,
    exit,
    recorded: store.events.map((e) => e.kind),
    journal: journal
      .entries()
      .map(({ entry }) =>
        entry.kind === "budget.account.reconciled"
          ? `${entry.kind} ${entry.body.kind}`
          : entry.kind,
      ),
  };
}
