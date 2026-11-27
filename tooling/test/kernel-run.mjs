// T87a deliverable 8's kernel-run harness: a kernel run over the built packages and the ledger's memory
// store, shared by the seam check, the terminal-run refusals and the offline-score test. The kernel has
// no ledger edge and the ledger no verify edge, so they first meet here. Stand-ins of `contracts` types
// cover what this ticket's checks do not exercise: the execution guard admits everything, the model
// answers one empty step, and the call recorder writes small `model.*` bodies. The run's producers gain
// `{ part: "effects" }`, as a composition's would, so the validator's effect records are admitted.
import { join } from "node:path";
import { REPO_ROOT } from "../lib/common.mjs";

const load = (p) => import(join(REPO_ROOT, `packages/${p}/dist/index.js`));
export const contracts = await load("contracts");
export const kernel = await load("kernel");
export const ledgers = await load("ledger");
export const testkit = await load("testkit");
export const verify = await load("verify");
const budget = await load("budget");

export const H = (c) => `sha256:${c.repeat(64)}`;
export const SCOPE = { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 };
const CONVERSATION = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a90";
const content = (n) => ({
  origin: SCOPE,
  erasureScope: "conv-1",
  epoch: 1,
  digest: `hmac-sha256:${n.toString(16).padStart(64, "0")}`,
  digestDomain: "keyed-content@1",
  byteLength: 8,
});
const REF = { schema: { id: "heniochos/kernel-run/closure@1", digest: H("c") }, digest: H("d") };
const POLICY = budget.resolveExecutionEnvelope("default@1", {
  budget: { cost_usd: "not-enforced" },
});
const DEFINITION = {
  plan: {
    plan: content(1),
    planDigest: H("2"),
    definitionDigest: "sdk-built",
    identified: false,
    bindings: {},
  },
  strategy: { id: "@heniochos/kernel-run#finish", version: "1.0.0", knobs: {} },
  envelope: POLICY,
  model: { endpoint: "fixture-endpoint", model: "fixture-model" },
  maxOutputTokens: 256,
  closure: {
    identity: REF,
    serializer: REF,
    maxAttempts: 3,
    maxFrontierSlots: 8,
    maxOpenEffects: 8,
    maxOpenChildren: 0,
    maxPendingApprovals: 4,
    maxPendingInputs: 1,
    maxResidualEntriesPerPage: 8,
    maxResidualPages: 2,
    terminalClasses: ["completed", "failed", "cancelled", "budget_exhausted", "refused"],
    protected: {
      events: 16,
      metadataBytes: 3 * 65_536,
      contentBytes: 0,
      work: { scope: SCOPE, id: "acct-recovery" },
    },
  },
};
const ADMIT = { verdict: "admit" };
/**
 * The execution guard, admitting every directive, call and response, with a no-progress bound of 32
 * decisions in its tick, as the real guard's window bounds a run that never progresses: budget
 * enforcement is T64's, not this harness's.
 */
const guard = () => {
  let ticks = 0;
  const stalled = { kind: "failed", reason: "no_progress", cause: "subject" };
  return {
    admit: async () => ADMIT,
    beforeModelCall: async () => ADMIT,
    afterResponse: async () => ADMIT,
    onToolOutcome: async () => ADMIT,
    tick: async () => ((ticks += 1) > 32 ? { verdict: "stop", outcome: stalled } : ADMIT),
    reconcile: async () => ADMIT,
    view: async () => ({ remaining: {} }),
  };
};
/** A model that answers each call with one empty finished step. */
const model = {
  capabilities: async () => contracts.refusal("capabilities_unknown", "stand-in"),
  estimate: () => ({ cost: { state: "unpriced" }, inputTokens: { value: "1" }, outputCap: "1" }),
  async *stream(request) {
    yield {
      type: "start",
      model: request.model,
      dialect: "anthropic-messages",
      adapter: { kind: "@heniochos/kernel-run#model", version: "0.0.0" },
      request: { digest: H("a"), injected: [] },
      warnings: [],
    };
    yield { type: "finish", stop: "end_turn", cost: {}, reasoningBlocks: 0, toolCalls: 0 };
  },
};
const recorded = (kind, payload) => ({
  kind,
  schema: { id: `heniochos/model/call-${kind.split(".").at(-1)}@1`, digest: H("0") },
  payload,
});
/** The model plane's record builders, as small bodies of its own kinds. */
const calls = {
  requested: async (q) =>
    contracts.ok(recorded("model.call.requested", { call: q.call, attempt: q.attempt })),
  ended: async (q) =>
    contracts.ok(recorded("model.call.completed", { call: q.call, attempt: q.attempt })),
};
const bound = (request) => ({
  request: {
    method: "utf8-bytes",
    version: "1",
    domain: { request: H("e"), model: request.model.model, dialect: "anthropic-messages" },
    tokens: String(new TextEncoder().encode(JSON.stringify(request)).length),
    bound: {
      kind: "conservative",
      maxError: "0",
      evidence: H("6"),
      domain: "byte-level tokenizers",
    },
  },
});
const STEP = { kind: "model_step", purpose: "main", need: { view: "full" }, toolset: "none" };
/** A strategy whose decide answers `decide(observation, n)`; by default one model step, then finish. It declares `validators`. */
export function strategy(
  decide = (o) => (o.last ? { kind: "finish", reason: "submitted" } : STEP),
  validators = ["tests-pass"],
) {
  const seen = [];
  return {
    seen,
    id: DEFINITION.strategy.id,
    version: "1.0.0",
    family: "verify-retry",
    knobs: [],
    requires: { tools: "none", ...(validators.length ? { validators } : {}) },
    init: () => null,
    decide: (s, o) => (seen.push(o), decide(o, seen.length)),
    reduce: (s) => s,
  };
}

/**
 * One kernel run's world over a memory store: `run(n)` drives a kernel run whose id ends in `n`; its
 * writer is the one the validator commits through. `producers` maps the kernel's producers (default:
 * `{ part: "effects" }` added); `build(definition, deps)` makes the kernel (default `createKernel`;
 * T90's binder test builds it from an assembly).
 */
export function world(options = {}) {
  const store = ledgers.createMemoryStore({ scope: SCOPE });
  const ledger = ledgers.createLedger({}, { store });
  const writers = new Map();
  const extend = options.producers ?? ((p) => [...p, { part: "effects" }]);
  const build = options.build ?? ((definition, deps) => kernel.createKernel(definition, deps));
  const wrapped = {
    reader: ledger.reader,
    describe: () => ledger.describe(),
    async createRun(header, producers, evidence, captured) {
      const opened = await ledger.createRun(header, extend(producers), evidence, captured);
      if (opened.ok) {
        writers.set(header.run, opened.value);
      }
      return opened;
    },
  };
  return {
    store,
    ledger,
    writers,
    /** Every committed event of `run`. */
    async events(run) {
      const out = [];
      for await (const e of ledger.reader.events(run)) {
        out.push(e);
      }
      return out;
    },
    /** Starts a kernel run with `deps` and the strategy `binding` (default the stand-in's) over the store; resolves its exit and handle. */
    async run(n, deps = {}, binding = DEFINITION.strategy) {
      const id = `0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a${String(n).padStart(2, "0")}`;
      const definition = { ...DEFINITION, strategy: binding };
      const k = build(definition, {
        ledger: wrapped,
        strategy: strategy(),
        guard,
        project: () => ({ system: [], messages: [] }),
        calls,
        bound,
        ids: { next: () => id },
        clock: testkit.steppedClock(0, 1),
        ...deps,
      });
      const env = {
        sink: {
          append: async () => Promise.reject(new Error("the kernel appends through its writer")),
        },
        decide: testkit.createFakeDecisionPoint({ permit: [] }),
        budget: {},
        model,
      };
      const run = { scope: SCOPE, run: id };
      const handle = k.start(
        { conversation: { scope: SCOPE, conversation: CONVERSATION }, principal: "principal-1" },
        env,
      );
      return { run, handle, exit: await handle.exit, writer: () => writers.get(id) };
    },
  };
}

/** The validator's control contract and its requirement: a binary assertion, its pass rule, retried on failure. */
export const DECLARATION = {
  scorer: { id: "@heniochos/kernel-run#validator", version: "0.1.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const ORACLE = { instance: "tests-pass", version: "0.1.0", implDigest: H("9") };
export const BINDING = {
  instance: ORACLE.instance,
  component: {
    kind: DECLARATION.scorer.id,
    version: ORACLE.version,
    implDigest: ORACLE.implDigest,
  },
  configDigest: contracts.digest(ORACLE).value,
  validator: { declaration: DECLARATION, onNotScorable: "retry" },
  onFail: "retry",
};
const ref = (c) => ({ schema: { id: "heniochos/case@1", digest: H("c") }, digest: H(c) });
/** A task contract whose one required requirement's exact oracle is `BINDING`. */
export const TASK = {
  id: "task-1",
  revision: 0,
  instruction: content(2),
  authoredBy: { kind: "principal", principal: "principal-operator" },
  scope: { workspace: ref("b"), exclusions: [] },
  requirements: [
    {
      id: "tests",
      statement: content(3),
      predicate: { kind: "assertion-group", definition: ref("f") },
      oracle: {
        component: BINDING.component,
        configDigest: BINDING.configDigest,
        instance: BINDING.instance,
      },
      evidence: [ref("e")],
      trigger: "pre-finish",
      coverage: {
        domain: content(4),
        exclusions: [],
        adequacy: "bounded-fixture",
        acceptedLimitations: [],
      },
      freshness: { workspace: "exact-generation" },
      onFail: "retry",
      onNotScorable: "retry",
    },
  ],
  acceptance: { required: ["tests"], mode: "all", class: "verified" },
  binding: { stopOn: ["tests-pass"], aggregation: ref("a") },
  maxRounds: 3,
};

/** An effect intent of ordinal `n`, as the run's effect gate commits one for each validation (T37's kind). */
const intent = (n) => ({
  kind: "effects.effect.intended",
  schema: { id: "heniochos/effect-intended@1", digest: H("0") },
  scope: { effect: n },
  payload: {
    correlationId: `e${n}`,
    tool: { id: "verify.test-command", version: "0.1.0" },
    args: content(100 + n),
    delivery: { class: "irreversible" },
    timeoutMs: 30_000,
  },
});
/**
 * T87's completion gate as `deps.completion` (deliverable 8): its validator commits `commits` effect
 * intents on the subject run through the run's own writer before it answers, as the run's effect gate
 * does, then passes when `passes(round)` holds. `snapshot` is the workspace's current digest. With
 * `durable`, the gate's history is the run's ledger reader (T89).
 */
export function completion(w, options = {}) {
  const passes = options.passes ?? (() => true);
  const commits = options.commits ?? 1;
  const workspace = { digest: H("1") };
  let effect = 0;
  const log = { gates: [], decisions: [], admits: [] };
  const factory = (run, seams) => {
    const validator = {
      binding: BINDING,
      async validate(requirement, target) {
        for (let i = 0; i < commits; i += 1) {
          effect += 1;
          await w.writers.get(run.run).append([intent(effect)]);
        }
        const value = { kind: "assertion", value: passes(log.decisions.length + 1) };
        const record = verify.shareRecord(DECLARATION, verify.judged(target), {
          kind: "scored",
          value,
        }).value;
        const verdict = verify.verdictOf(requirement, DECLARATION, { record });
        return { verdict, handling: verify.handlingOf(verdict, BINDING), record };
      },
    };
    const gate = verify.createCompletionGate(
      { task: options.task ?? TASK },
      {
        run,
        validator,
        snapshot: async () => workspace.digest,
        head: seams.head,
        // T89: with `durable`, the gate reads its counters back from the run's record.
        ...(options.durable ? { history: w.ledger.reader } : {}),
      },
    );
    log.gates.push(gate);
    return {
      required: gate.required,
      async beforeFinish(candidate, o) {
        const d = await gate.beforeFinish(candidate, o);
        log.decisions.push(d);
        await options.after?.(d, {
          run,
          workspace,
          writer: w.writers.get(run.run),
          intent: () => intent((effect += 1)),
        });
        return d;
      },
      async admit(token, current, o) {
        const r = await gate.admit(token, current, o);
        log.admits.push({
          head: current.head,
          token,
          ok: r.ok,
          code: r.ok ? undefined : r.error.code,
          path: r.ok ? undefined : r.error.path,
        });
        return r;
      },
    };
  };
  return { factory, log, workspace };
}
