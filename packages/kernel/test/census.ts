// The kernel composition's census (T90 D2; SD-046, SD-145; REQ-KRN-224, REQ-ARCH-917, REQ-SCOPE-301;
// ADR-123; D-T51-5). `krn-224.composition-census` runs it in a fresh process over the built packages and
// passes compose in (`census.run(compose)`): the kernel's graph row (33) has no compose edge, so this
// module types the compose surface it uses structurally and imports none of it. Its plan fills the
// kernel's own five slots and the two required slots its composition reads (`context/assemble@1`,
// `tools/output@1`, through `toolsFromAssembly`); one run drives `createKernelFromAssembly` over a
// model error, a retry, a tool call and a yielded turn; compose then fails each missing-binder mutant.
// The stand-ins are of `contracts` types: the guard asks the run's meter before each model call, as
// budget's does, and the projection renders from the assembler's filler synchronously. Fixture only.
import { createHash } from "node:crypto";
import { type Refusal, type Result, type StoreScope, ok } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import type { Assembly, SlotKey } from "@heniochos/contracts/compose";
import type { ControlStrategy, Observation, RunEnv } from "@heniochos/contracts/harness";
import type { EventDraft, PlanBinding, RunHeader, RunWriter } from "@heniochos/contracts/run";
import { resolveExecutionEnvelope } from "@heniochos/budget";
import {
  type AssemblyDeps,
  type GuardFactory,
  type KernelDefinition,
  type ToolPlane,
  createKernelFromAssembly,
} from "@heniochos/kernel";
import {
  createFakeDecisionPoint,
  createFakeLedger,
  createFakeModel,
  steppedClock,
} from "@heniochos/testkit";
import { toolsFromAssembly } from "@heniochos/tools";

type Event = { readonly kind: string; readonly seq: number; readonly producer: object };
type Draft = { readonly kind: string };
type Sink = { append(group: readonly Draft[]): Promise<unknown> };
/** The compose surface the gate passes in: `toPlan`, the plan binder and `runCensus` (T22, T26). */
export interface ComposeSurface {
  toPlan(source: object): Result<unknown, Refusal>;
  createPlanBinder(
    config: object,
    deps: { readonly plans: object },
  ): {
    bind(run: object, plan: unknown): Promise<Result<{ readonly binding: PlanBinding }, Refusal>>;
  };
  runCensus(subject: object): Promise<{ readonly passed: boolean }>;
}

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t90",
  storeEpoch: 0,
} as unknown as StoreScope;
const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a90" };
const KIND = "@heniochos/kernel-census";
const declare = (name: string, slot: SlotKey, reason: string) => ({
  kind: `${KIND}#${name}`,
  version: "0.1.0",
  fills: [slot],
  knobs: [],
  needs: [],
  emits: [],
  placement: "in-process",
  silent: { reason },
});
const SLOTS = {
  strategy: declare(
    "Strategy",
    SLOT_KEYS.controlStrategy,
    "a pure strategy; the kernel records its directives",
  ),
  prepare: declare("Prepare", SLOT_KEYS.prepareRequest, "a pure decision over the request"),
  finish: declare("Finish", SLOT_KEYS.finishTurn, "a pure decision at a yielded turn"),
  retry: declare("Retry", SLOT_KEYS.retry, "a pure retry decision; the kernel records it"),
  observe: declare("Observe", SLOT_KEYS.observeOutcome, "a read-only observer"),
  assemble: declare("Assemble", SLOT_KEYS.contextAssemble, "it renders the step's messages"),
  output: declare("Output", SLOT_KEYS.toolsOutput, "it shapes a tool's output"),
};
const POLICY = resolveExecutionEnvelope("default@1", {
  budget: { cost_usd: "not-enforced" },
  retry: { backoff: { initialMs: 0, factor: 1, capMs: 0, jitter: false, honorRetryAfter: false } },
});
const REF = { schema: { id: "heniochos/kernel-census/closure@1", digest: H("c") }, digest: H("d") };
const DEFINITION = {
  strategy: { id: SLOTS.strategy.kind, version: "1.0.0", knobs: {} },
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
} as unknown as Omit<KernelDefinition, "plan">;
const BINDINGS = {
  model: {
    ref: DEFINITION.model,
    adapter: { kind: "@heniochos/testkit#fakeModel", version: "0.0.0", implDigest: H("3") },
  },
  authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
  sandbox: { backend: "local", configDigest: H("5") },
  envelope: POLICY,
  effects: { policyDigest: H("7") },
  secrets: [],
};
const cref = (c: string) => ({
  origin: SCOPE,
  erasureScope: "conv-1.content",
  epoch: 0,
  digest: `hmac-sha256:${c.repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 1,
});
const CONTEXT = {
  run: RUN,
  principal: "principal-1",
  generation: {
    storeEpoch: 0,
    session: 1,
    placement: 1,
    principalPolicy: 1,
    grants: 1,
    writer: 1,
    scopeFreeze: 0,
  },
  policy: { schema: { id: "heniochos/policy@1", digest: H("3") }, digest: H("3") },
  residency: "attached",
  approverEligibility: "human",
  evaluatedAt: "2026-11-18T00:00:00.000Z",
  budgetAccount: { scope: SCOPE, id: "acct-subject" },
  taintFacts: [],
};
const READ = { kind: "fs.read", scope: { paths: { include: ["/work/**"], except: [] } } };
const ADMIT = { verdict: "admit" } as const;
const LIMITS = {
  maxEventsPerGroup: 64,
  maxMetadataBytesPerGroup: 262_144,
  maxEncryptedContentBytesPerGroup: 16_777_216,
  maxRecordBytes: 65_536,
};

/** The fixture's run seams accept any call; the guard asks the meter (the `budget` seam) before each model call. */
const anything = () =>
  new Proxy(
    {},
    { get: (_t, m) => (typeof m === "string" && m !== "then" ? async () => null : undefined) },
  );
const guard: GuardFactory = (_run, { meter }) => {
  const ask = async () => (
    await (meter as unknown as { reserve(): Promise<unknown> }).reserve(),
    ADMIT
  );
  return {
    admit: async () => ADMIT,
    beforeModelCall: ask,
    afterResponse: async () => ADMIT,
    onToolOutcome: async () => ADMIT,
    tick: async () => ADMIT,
    reconcile: async () => ADMIT,
    view: async () => ({ remaining: {} }),
  } as unknown as ReturnType<GuardFactory>;
};
const draft = (kind: string, id: string, payload: unknown) =>
  ({ kind, schema: { id, digest: H("0") }, payload }) as EventDraft;
const calls: AssemblyDeps["calls"] = {
  requested: async (q) =>
    ok(
      draft("model.call.requested", "heniochos/model/call-requested@1", {
        call: q.call,
        attempt: q.attempt,
      }),
    ),
  ended: async (q, end) =>
    ok(
      draft(
        end.type === "finish" ? "model.call.completed" : "model.call.failed",
        "heniochos/model/call-completed@1",
        { call: q.call, attempt: q.attempt },
      ),
    ),
};
const requestBound: NonNullable<AssemblyDeps["bound"]> = (request) => ({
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

/** One census run's world: the kernel run's ledger over testkit's fake, its seams, compose's sinks, and the events of both. */
function world() {
  const fake = createFakeLedger({ scope: SCOPE });
  const composed: Event[] = [];
  const ledger: AssemblyDeps["ledger"] = {
    reader: fake,
    describe: () =>
      ({ capabilities: { limits: LIMITS } }) as ReturnType<AssemblyDeps["ledger"]["describe"]>,
    async createRun(header: RunHeader) {
      const run = { scope: SCOPE, run: header.run };
      const sink = fake.sink(run as never);
      const group = [
        draft("ledger.run.created", "heniochos/ledger/run-created@1", {
          conversation: header.conversation,
        }),
        draft("compose.plan.bound", "heniochos/compose/plan-bound@1", {
          run,
          binding: header.plan,
        }),
        ...(header.strategy
          ? [{ kind: "kernel.strategy.bound", ...header.strategy } as EventDraft]
          : []),
        draft("ledger.run.started", "heniochos/ledger/run-started@1", { fence: 1 }),
      ];
      await sink.append(group);
      let head = group.length;
      const writer = {
        run,
        fence: 1,
        get head() {
          return { kind: "committed", seq: head, hash: H("f") };
        },
        async append(drafts: readonly EventDraft[]) {
          const receipt = await sink.append(drafts);
          head += drafts.length;
          return receipt;
        },
      };
      return ok(writer as unknown as RunWriter);
    },
  };
  const sinkAs = (producer: object): Sink => ({
    append: async (group) => (
      group.forEach((d) => composed.push({ kind: d.kind, seq: composed.length + 1, producer })),
      null
    ),
  });
  return {
    ledger,
    seams: {
      decide: createFakeDecisionPoint({ permit: ["fs.read"] }),
      budget: anything(),
      model: createFakeModel({ scope: SCOPE, turns: TURNS }),
    },
    sinks: {
      compose: sinkAs({ part: "compose" }),
      component: () => sinkAs({ part: "kernel-census" }),
    },
    async events(): Promise<readonly Event[]> {
      const out: Event[] = [...composed];
      for await (const e of fake.events(RUN as never)) {
        out.push({ kind: e.kind, seq: Number(e.seq), producer: e.producer });
      }
      return out;
    },
  };
}
const TURNS = [
  { error: "overloaded" as const },
  { toolCalls: [{ name: "read", args: {} }] },
  { text: "done" },
];

/** The fillers: a tool-loop strategy that yields its turn, the three decisions, an observer, the assembler and the output strategy. */
const strategy = {
  id: SLOTS.strategy.kind,
  version: "1.0.0",
  family: "tool-loop",
  knobs: [],
  requires: { tools: "none" },
  init: () => null,
  decide: (_s: unknown, o: Observation) => {
    if (o.last?.stop === "end_turn") {
      return { kind: "yield_turn" };
    }
    return o.last?.stop === "tool_use"
      ? { kind: "dispatch", calls: [1] }
      : { kind: "model_step", purpose: "main", need: { view: "full" }, toolset: "all" };
  },
  reduce: (s: unknown) => s,
} as unknown as ControlStrategy<unknown>;
const fill = (declaration: object, value: unknown) => ({
  declaration,
  create: () => ({ value, dispose: () => undefined }),
});
const COMPONENTS = [
  fill(SLOTS.strategy, strategy),
  fill(SLOTS.prepare, () => "use"),
  fill(SLOTS.finish, () => "end"),
  fill(SLOTS.retry, () => ({ kind: "retry", delayMs: 0 })),
  fill(SLOTS.observe, () => undefined),
  fill(SLOTS.assemble, (v: { step: number }) => ({
    system: [],
    messages: [{ role: "user", content: [{ type: "text", text: `step ${v.step}` }] }],
  })),
  fill(SLOTS.output, async (text: string) => ({ text, spill: [] })),
];
const has =
  (...kinds: string[]) =>
  (events: readonly Event[]) =>
    kinds.every((k) => events.some((e) => e.kind === k));
const ORACLES = {
  [SLOTS.strategy.kind]: has("kernel.strategy.bound", "ledger.turn.closed", "ledger.run.completed"),
  [SLOTS.prepare.kind]: has("model.call.requested"),
  [SLOTS.finish.kind]: has("ledger.turn.closed", "ledger.run.completed"),
  [SLOTS.retry.kind]: has("kernel.retry.scheduled", "model.call.failed"),
  [SLOTS.observe.kind]: has("ledger.step.closed"),
  [SLOTS.assemble.kind]: has("model.call.requested", "model.call.completed"),
  [SLOTS.output.kind]: has("ledger.step.closed"),
};

/** A tools plane over the assembly's tools binder: every call proposes a pure workspace read and presents its output through the `tools/output@1` filler. */
function plane(assembly: Assembly): ToolPlane {
  const tools = toolsFromAssembly(assembly);
  let n = 0;
  return {
    propose: (call) => ({
      effect: {
        origin: "model",
        effect: { run: RUN, ordinal: (n += 1) },
        args: cref("a"),
        argsDigest: `hmac-sha256:${"d".repeat(64)}`,
        requirements: [READ],
        effectClass: "pure",
        preview: cref("f"),
        mediation: {
          origin: "mediated",
          placement: "host",
          missing: [],
          coverage: [],
          completeness: "unknown",
        },
      } as never,
      tool: call.tool,
    }),
    async execute(call) {
      const shown = tools.ok
        ? await tools.value.output("read", {} as never, {} as never)
        : { text: "" };
      return { kind: "ok", tool: call.tool, result: { label: shown.text } } as never;
    },
    refused: (call) =>
      ({
        kind: "tool_error",
        tool: call.tool,
        errorClass: "sandbox_refused",
        message: cref("e"),
      }) as never,
  };
}

let current: ReturnType<typeof world> | undefined;
export const census = {
  composition: "kernel",
  registered: [
    { entry: "createKernel", class: "part", module: "./kernel.js", export: "createKernel" },
    { entry: "defaultSeams", class: "hook", module: "./seams.js", export: "defaultSeams" },
    { entry: "mangle", class: "tool", module: "@heniochos/tools", export: "mangle" },
  ],
  async run(compose: ComposeSurface) {
    const resolved = compose.toPlan({
      components: Object.values(SLOTS).map((declaration) => ({ declaration, implDigest: H("1") })),
      bindings: BINDINGS,
    });
    if (!resolved.ok) {
      throw new Error("the census plan resolves");
    }
    const texts = new Map<string, string>();
    const plans = {
      // The plan's structural ref: plain `sha256:` over its canonical text (ADR-402).
      put: async (p: { planDigest: string; canonical: string }) => (
        texts.set(p.planDigest, p.canonical),
        {
          digest: `sha256:${createHash("sha256").update(p.canonical).digest("hex")}`,
          digestDomain: "structural@1",
          byteLength: Buffer.byteLength(p.canonical),
        }
      ),
      get: async (d: string) => texts.get(d),
    };
    const bound = await compose.createPlanBinder({}, { plans }).bind(RUN, resolved.value);
    if (!bound.ok) {
      throw new Error("the census plan binds");
    }
    const binding = bound.value.binding;
    return compose.runCensus({
      composition: "kernel",
      bound: bound.value,
      components: COMPONENTS,
      fixture: () => (current = world()),
      async run(assembly: Assembly, seams: Partial<RunEnv>) {
        const w = current as ReturnType<typeof world>;
        const project = (view: unknown) =>
          (
            assembly.slot(SLOT_KEYS.contextAssemble) as (
              v: unknown,
            ) => ReturnType<AssemblyDeps["project"]>
          )(view);
        const kernel = createKernelFromAssembly(binding, assembly, {
          definition: DEFINITION,
          ledger: w.ledger,
          guard,
          project,
          calls,
          bound: requestBound,
          tools: plane(assembly),
          decisions: { context: () => CONTEXT as never },
          ids: { next: () => RUN.run },
          clock: steppedClock(0, 1),
        });
        // The kernel appends through its ledger's writer; the run's sink is bound and never called (ADR-193).
        const env = { ...seams, sink: { append: async () => Promise.reject(new Error("unused")) } };
        await kernel.start(
          {
            conversation: { scope: SCOPE, conversation: "conv-1" },
            principal: "principal-1",
          } as never,
          env as RunEnv,
        ).exit;
      },
      oracles: ORACLES,
    });
  },
};
