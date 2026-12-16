// A synthetic composition's census module (T26 AC7; the krn-224.composition-census gate's fixture):
// a plan of the two required slots and one tool provider, three fixture components, run seams that
// accept any call, and a run that reserves budget, calls the model, reads every slot, decides,
// checkpoints and runs one command. `MODE` is rewritten by the gate's tests: `pass`, `gap` (the exec
// seam is never called) or `forged` (a result whose mutant survived). Nothing here is product code.
import { createHash } from "node:crypto";
import { componentProducer, createPlanBinder, runCensus, toPlan } from "@heniochos/compose";
import { SLOT_KEYS } from "@heniochos/contracts/compose";

const MODE = "pass";
const H = (c: string) => `sha256:${c.repeat(64)}`;
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 1 };
const RUN = { scope: SCOPE, run: "run-1" };
const declare = (kind: string, slot: string, extra: object = {}) => ({
  kind,
  version: "0.1.0",
  fills: [slot],
  knobs: [],
  needs: [],
  emits: [],
  placement: "in-process",
  ...extra,
});
const ASSEMBLE = declare("@heniochos/context#stableAssembly", SLOT_KEYS.contextAssemble, {
  needs: ["sink"],
});
const OUTPUT = declare("@heniochos/tools#spillOutput", SLOT_KEYS.toolsOutput, {
  silent: { reason: "it shapes output and records nothing" },
});
const TOOLS = declare("@heniochos/tools#codingTools", SLOT_KEYS.toolsProvider, { needs: ["sink"] });
const budget = {
  steps: 4,
  model_calls: 8,
  input_tokens: 1000,
  output_tokens: 1000,
  total_tokens: 2000,
  cost_usd: "not-enforced",
  turn_wall_ms: 60000,
  run_wall_ms: 60000,
  sandbox_ms: 60000,
  tool_calls: 8,
  spawns: 0,
  recursion_depth: 1,
  ledger_events: "not-enforced",
};
const envelope = {
  profile: "fixture@1",
  budget,
  onExhausted: "end",
  guards: {
    maxConsecutiveMalformed: 3,
    maxConsecutiveToolErrors: 3,
    maxIdenticalToolErrors: 3,
    noProgressMs: 60000,
    maxParallelCalls: 1,
  },
  timeouts: {
    modelFirstChunkMs: 1000,
    modelCallMs: 1000,
    toolCallMs: 1000,
    stepMs: 1000,
    approvalDeadlineMs: 1000,
  },
  retry: {
    retryable: ["timeout"],
    maxAttempts: 1,
    backoff: { initialMs: 1, factor: 2, capMs: 1, jitter: false, honorRetryAfter: true },
  },
  validation: { maxRepairAttempts: 0 },
  steering: { maxQueued: 1, followUpWhenIdle: false },
  streamRecovery: "retry_step",
};
const bindings = {
  model: {
    ref: { endpoint: "fixture", model: "fake-model" },
    adapter: { kind: "@heniochos/model#fixtureAdapter", version: "0.1.0", implDigest: H("3") },
  },
  authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
  sandbox: { backend: "local", configDigest: H("5") },
  envelope,
  effects: { policyDigest: H("7") },
  secrets: [],
};

type Draft = { kind: string; payload: unknown };
type Seam = Record<string, (x: unknown) => Promise<unknown>>;
const DRAFT_SCHEMA = { id: "heniochos/fixture@1", digest: H("f") };
const seam = () =>
  new Proxy(
    {},
    { get: (_t, m) => (typeof m === "string" && m !== "then" ? async () => null : undefined) },
  ) as Seam;

function fixture() {
  const events: { kind: string; seq: number; producer: Record<string, unknown> }[] = [];
  const sinkAs = (producer: Record<string, unknown>) => ({
    append: async (group: Draft[]) => (
      group.forEach((d) => events.push({ kind: d.kind, seq: events.length + 1, producer })),
      { first: 1, last: events.length }
    ),
  });
  return {
    seams: {
      decide: seam(),
      budget: seam(),
      model: seam(),
      exec: seam(),
      sink: sinkAs({ part: "kernel" }),
    },
    sinks: {
      compose: sinkAs({ part: "compose" }),
      component: (i: { identity: { kind: string } }) =>
        sinkAs(
          componentProducer(i as never, i.identity.kind.slice(11, i.identity.kind.indexOf("#"))),
        ),
    },
    events: async () => events,
  };
}
const producing = (kind: string) => ({
  create: (_c: unknown, deps: { sink?: { append(g: Draft[]): Promise<unknown> } }) => ({
    value: async () => deps.sink?.append([{ kind, schema: DRAFT_SCHEMA, payload: {} } as Draft]),
    dispose: () => undefined,
  }),
});

export const census = {
  composition: "synthetic",
  registered: [
    { entry: "codingTools", class: "tool", module: "@heniochos/tools", export: "codingTools" },
    { entry: "progress", class: "surface", module: "@heniochos/trace", export: "progress" },
  ],
  async run() {
    if (MODE === "forged") {
      return {
        passed: true,
        report: { passed: true, rows: [], seams: [], invariants: [] },
        mutants: [{ removed: { seam: "exec" }, failed: false }],
      };
    }
    const resolved = toPlan({
      components: [ASSEMBLE, OUTPUT, TOOLS].map((declaration) => ({
        declaration,
        implDigest: H("1"),
      })),
      bindings,
    } as never);
    if (!resolved.ok) {
      throw new Error("the fixture plan resolves");
    }
    const store = new Map<string, string>();
    const plans = {
      // The plan's structural ref: plain `sha256:` over its canonical text (ADR-402).
      put: async (p: { planDigest: string; canonical: string }) => (
        store.set(p.planDigest, p.canonical),
        {
          digest: `sha256:${createHash("sha256").update(p.canonical).digest("hex")}`,
          digestDomain: "structural@1",
          byteLength: Buffer.byteLength(p.canonical),
        }
      ),
      get: async (d: string) => store.get(d),
    };
    const bound = await createPlanBinder({}, { plans: plans as never }).bind(
      RUN as never,
      resolved.value,
    );
    if (!bound.ok) {
      throw new Error("the fixture plan binds");
    }
    return runCensus({
      composition: "synthetic",
      bound: bound.value,
      components: [
        { declaration: ASSEMBLE, ...producing("context.assemble.completed") },
        { declaration: OUTPUT, create: () => ({ value: () => "ok", dispose: () => undefined }) },
        { declaration: TOOLS, ...producing("tools.call.completed") },
      ] as never,
      fixture: fixture as never,
      async run(assembly, seams) {
        const s = seams as unknown as Record<string, Seam>;
        await s["budget"]?.["reserve"]?.(null);
        await s["model"]?.["call"]?.(null);
        await (assembly.slot(SLOT_KEYS.contextAssemble) as () => Promise<unknown>)();
        (assembly.slot(SLOT_KEYS.toolsOutput) as () => unknown)();
        for (const t of assembly.slot(SLOT_KEYS.toolsProvider) as (() => Promise<unknown>)[]) {
          await t();
        }
        await (s["decide"] as Seam)["decide"]?.(null);
        await (s["sink"] as unknown as { append(g: Draft[]): Promise<unknown> }).append([
          { kind: "kernel.step.checkpointed", schema: DRAFT_SCHEMA, payload: {} } as Draft,
        ]);
        if (MODE !== "gap") {
          await (s["exec"] as Seam)["run"]?.(null);
        }
      },
      oracles: { [ASSEMBLE.kind]: () => true, [OUTPUT.kind]: () => true, [TOOLS.kind]: () => true },
    });
  },
};
