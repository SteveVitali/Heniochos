// T87a deliverable 8's kernel-run harness: a kernel run over the built packages and the ledger's memory
// store, shared by the seam check, the terminal-run refusals and the offline-score test. The kernel has
// no ledger edge and the ledger no verify edge, so they first meet here. Stand-ins of `contracts` types
// cover what this ticket's checks do not exercise: the execution guard admits everything, the model
// answers one empty step, and the call recorder writes small `model.*` bodies. The run's producers gain
// `{ part: "effects" }`, as a composition's would, so the validator's effect records are admitted.
import { createHash } from "node:crypto";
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
    plan: { digest: H("1"), digestDomain: "structural@1", byteLength: 8 },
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
 * T90's binder test builds it from an assembly); `env` is merged over each run's env (T90a);
 * `keystore` seals the runs' captured content (T90b; without it, capture is refused). T93b's
 * additive options (ADR-295), each absent by default: `store` (the store the world's ledger opens
 * over, a memory store without it) and `started(handle)`, called with each run's handle before its
 * exit is awaited.
 */
export function world(options = {}) {
  const store = options.store ?? ledgers.createMemoryStore({ scope: SCOPE });
  const ledger = ledgers.createLedger(
    {},
    { store, ...(options.keystore ? { keystore: options.keystore } : {}) },
  );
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
    /** Builds the kernel and env of run `n` with `deps` and the strategy `binding`, and starts no run (T93b). */
    kernelOf,
    /** Starts a kernel run with `deps` and the strategy `binding` (default the stand-in's) over the store; resolves its exit and handle, with its kernel and env. */
    async run(n, deps = {}, binding = DEFINITION.strategy) {
      const { run, kernel: k, env } = kernelOf(n, deps, binding);
      const handle = k.start(
        { conversation: { scope: SCOPE, conversation: CONVERSATION }, principal: "principal-1" },
        env,
      );
      options.started?.(handle);
      const exit = await handle.exit;
      return { run, handle, exit, writer: () => writers.get(run.run), kernel: k, env };
    },
  };
  function kernelOf(n, deps = {}, binding = DEFINITION.strategy) {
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
      ...options.env,
    };
    return { run: { scope: SCOPE, run: id }, kernel: k, env };
  }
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

/** One slot filler's declaration, as compose's plan takes it. */
const declare = (kind, slot, version = "0.1.0") => ({
  kind,
  version,
  fills: [slot],
  knobs: [],
  needs: [],
  emits: [],
  placement: "in-process",
});
const PLAN_BINDINGS = {
  model: {
    ref: DEFINITION.model,
    adapter: { kind: "@heniochos/model#fixtureAdapter", version: "0.1.0", implDigest: H("3") },
  },
  authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
  sandbox: { backend: "local", configDigest: H("5") },
  effects: { policyDigest: H("7") },
  secrets: [],
  envelope: POLICY,
};
const FENCE = { holder: "h-1", generation: 1 };
export const COMMAND = { kind: "argv", argv: ["echo", "tests", "pass"] };
const EXEC = { kind: "exec", scope: { placement: "p-1", commands: "opaque" } };
/** The effect gate a call above `pure` needs (the kernel refuses one without it); the plane runs its calls itself, so no member is called. */
const unusedGate = () =>
  new Proxy(
    {},
    { get: (_t, k) => (k === "then" ? undefined : () => Promise.reject(new Error(String(k)))) },
  );

/**
 * T90a deliverable 6's command-path world (ADR-288), which T90b extends: a `world` whose `build` is
 * `createKernelFromAssembly` over a plan compose assembles, its control-strategy slot holding the
 * strategy `selectStrategy` returns for `binding`. The kernel takes verify's real completion gate over
 * the assembly's validator (`validatorsFromAssembly`), `{ part: "effects" }` among the run's producers
 * and each run's writer handed to `opened`, as `binders.test.mjs`'s `kernelFrom` does. Each run's env
 * binds testkit's sandbox fake as `exec`, its scripted model, a decision point that permits `permit`
 * and the effect gate `effects`; the admission seam is over testkit's probe fake at `probe` (no seam
 * when `null`). Every option defaults to Run A's: `binding` (`verify-retry` around `tool-loop`),
 * `probe` (`full`), `steps` (the model's turns, each with the calls it proposes), `propose` (a call's
 * requirements and command), `execute` (the plane's executor), `permit`, `effects`, `fillers` (more
 * slot fillers) and `deps`. Resolves the world and what its runs saw: `seen` (each request reaching
 * the sandbox fake), `permits` (each permit the plane got), `model` and `probe`. T90b's additive
 * options (ADR-289), each absent by default: `validator` (`{ kind, version, value }`, the validator
 * slot's filler), `task` (the gate's task), `producers` (beyond `effects`), `opened` (a further hook
 * over each run's writer), `files` (the fake's workspace), `sandbox` (wraps the fake), `env` (merged
 * over each run's env), `definition` (merged over each run's definition), `keystore` (`world`'s)
 * and `completion: false` (no gate). T93a's form of `completion`, absent by default: a function of the
 * compile (`{ run, assembly, history, clock }`: the bound plan's run, the assembly and what the default
 * factory binds), called once when the world is built, so its refusals come before any run; the
 * factory it returns is bound, and none when it returns `undefined`. It also resolves `fake`, the
 * sandbox fake itself. T93b's additive options (ADR-295), each absent by default: `store` and
 * `started`, passed to `world`; it also resolves `kernelOf`, `run`'s kernel and env without a start.
 */
export async function commandWorld(options = {}) {
  const [compose, strategies] = await Promise.all([load("compose"), load("strategies")]);
  const { SLOT_KEYS } = await import(join(REPO_ROOT, "packages/contracts/dist/compose/index.js"));
  const selected = strategies.selectStrategy(
    options.binding ?? { id: strategies.VERIFY_RETRY_ID, version: "0.1.0", knobs: {} },
  );
  if (!selected.ok) {
    throw new Error(selected.error.code);
  }
  const { strategy: chosen, binding } = selected.value;
  const opened = new Map();
  let intents = 0;
  const validator = {
    binding: BINDING,
    // As a run's effect gate would, it commits one intent through the handed writer, then passes.
    async validate(requirement, target) {
      await opened.get(target.run.run).append([intent((intents += 1))]);
      const record = verify.shareRecord(DECLARATION, verify.judged(target), {
        kind: "scored",
        value: { kind: "assertion", value: true },
      }).value;
      const verdict = verify.verdictOf(requirement, DECLARATION, { record });
      return { verdict, handling: verify.handlingOf(verdict, BINDING), record };
    },
  };
  const fillers = [
    [declare(chosen.id, SLOT_KEYS.controlStrategy, chosen.version), chosen],
    [
      declare("@heniochos/kernel-run#assemble", SLOT_KEYS.contextAssemble),
      async () => ({ ok: false }),
    ],
    [
      declare("@heniochos/kernel-run#output", SLOT_KEYS.toolsOutput),
      async (text) => ({ text, spill: [] }),
    ],
    options.validator
      ? [
          declare(options.validator.kind, SLOT_KEYS.verifyValidator, options.validator.version),
          options.validator.value,
        ]
      : [declare(BINDING.component.kind, SLOT_KEYS.verifyValidator), validator],
    ...(options.fillers ?? []),
  ];
  const resolved = compose.toPlan({
    components: fillers.map(([declaration]) => ({ declaration, implDigest: H("1") })),
    bindings: PLAN_BINDINGS,
  });
  if (!resolved.ok) {
    throw new Error(JSON.stringify(resolved.error));
  }
  const texts = new Map();
  const plans = {
    // The plan's structural ref: plain `sha256:` over its canonical text (ADR-402).
    put: async (p) => (
      texts.set(p.planDigest, p.canonical),
      {
        digest: `sha256:${createHash("sha256").update(p.canonical).digest("hex")}`,
        digestDomain: "structural@1",
        byteLength: Buffer.byteLength(p.canonical),
      }
    ),
    get: async (d) => texts.get(d),
  };
  const planRun = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a00" };
  const bound = await compose.createPlanBinder({}, { plans }).bind(planRun, resolved.value);
  const assembly = bound.ok
    ? await compose.assemble(bound.value, {
        components: fillers.map(([declaration, value]) => ({
          declaration,
          create: () => ({ value, dispose: () => undefined }),
        })),
        seams: {},
      })
    : bound;
  if (!assembly.ok) {
    throw new Error(JSON.stringify(assembly.error));
  }
  const a = assembly.value;
  const fake = testkit.createFakeExec(
    { placement: "p-1", fence: FENCE, ...(options.files ? { files: options.files } : {}) },
    { random: testkit.seededRandom(1) },
  );
  const sandbox = options.sandbox ? options.sandbox(fake) : fake;
  const seen = [];
  const exec = {
    ...sandbox,
    exec: (command, request, o) => (
      seen.push({ command, request }),
      sandbox.exec(command, request, o)
    ),
  };
  const model = testkit.createFakeModel({
    scope: SCOPE,
    turns: options.steps ?? [{ toolCalls: [{ name: "shell", args: {} }] }, { text: "done" }],
  });
  const probe = testkit.createFakeProbe({ level: options.probe ?? "full" });
  const permits = [];
  let ordinal = 0;
  const propose = options.propose ?? (() => ({ requirements: [EXEC], command: COMMAND }));
  const execute =
    options.execute ??
    (async (call, permit) => {
      const r = await permit.exec.exec(COMMAND, {
        fence: FENCE,
        stop: "cooperative",
        environment: { exposures: [], allowlist: { PATH: "/bin" } },
        timeoutMs: 1_000,
        writeSet: "none",
      });
      return { kind: "ok", tool: call.tool, result: { completed: r.kind === "completed" } };
    });
  const tools = {
    propose(call) {
      const { requirements, command } = propose(call);
      ordinal += 1;
      const effect = {
        origin: "model",
        effect: { run: call.at.run, ordinal },
        args: content(10 + ordinal),
        argsDigest: `hmac-sha256:${"d".repeat(64)}`,
        requirements,
        effectClass: "irreversible",
        preview: content(20 + ordinal),
        mediation: { origin: "mediated", placement: "host", missing: [], coverage: [] },
      };
      return { effect, tool: call.tool, ...(command ? { command } : {}) };
    },
    execute: (call, permit, o) => (permits.push(permit), execute(call, permit, o)),
    refused: (call) => ({
      kind: "tool_error",
      tool: call.tool,
      errorClass: "sandbox_refused",
      message: content(30),
    }),
  };
  const w = world({
    keystore: options.keystore,
    store: options.store,
    started: options.started,
    producers: (p) => p,
    build: (definition, deps) =>
      kernel.createKernelFromAssembly(bound.value.binding, a, {
        ...deps,
        definition: { ...definition, ...options.definition },
        producers: [{ part: "effects" }, ...(options.producers ?? [])],
        opened: (writer) => (opened.set(writer.run.run, writer), options.opened?.(writer)),
        ...(paired !== undefined ? { completion: paired } : {}),
        ...(options.completion === false || typeof options.completion === "function"
          ? {}
          : {
              completion: (run, seams) =>
                verify.createCompletionGate(
                  { task: options.task ?? TASK },
                  {
                    run,
                    validator: verify.validatorsFromAssembly(a)[0],
                    snapshot: async () => H("1"),
                    head: seams.head,
                    history: w.ledger.reader,
                    clock: testkit.steppedClock(0, 1),
                  },
                ),
            }),
      }),
    env: {
      exec,
      model,
      decide: testkit.createFakeDecisionPoint({ permit: options.permit ?? ["exec"] }),
      effects: options.effects ?? unusedGate(),
      ...options.env,
    },
  });
  const paired =
    typeof options.completion === "function"
      ? options.completion({
          run: planRun,
          assembly: a,
          history: w.ledger.reader,
          clock: testkit.steppedClock(0, 1),
        })
      : undefined;
  const admission = {
    admit: async () => ({
      kind: "admitted",
      probes: [await probe.probe({ fs: { forbid: [] } })],
    }),
  };
  const GENERATION = { authority: 1, writer: 1, scopeFreeze: 0 };
  const depsOf = (deps) => ({
    tools,
    decisions: { context: (run) => ({ run, generation: GENERATION }) },
    ...(options.probe === null ? {} : { admission }),
    ...options.deps,
    ...deps,
  });
  return {
    ...w,
    binding,
    assembly: a,
    fake,
    seen,
    permits,
    model,
    probe,
    /** Starts run `n` under the selected binding, with the plane, the decision inputs and the admission seam bound, and `deps` over them. */
    run: (n, deps = {}) => w.run(n, depsOf(deps), binding),
    /** Builds run `n`'s kernel and env as `run` does, and starts no run (T93b). */
    kernelOf: (n, deps = {}) => w.kernelOf(n, depsOf(deps), binding),
  };
}
