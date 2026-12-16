// T94 AC1's fixture program (REQ-DX-110; ADR-296): one run of the conversation definition, written
// once over the parts it takes. It compiles, binds and assembles the definition, then builds the
// kernel from the assembly and runs one turn on the ledger's memory store. The model is a
// `model-aisdk` client replaying one synthetic exchange through an injected fetch.
// `direct` assembles with compose and budget, and fills each kind from its part. `viaSdk` uses
// `sdk`'s assembly code and namespaces. The ids and clocks are deterministic, so two runs' records
// compare whole.
// The kernel's guard, projection and call recorder are stand-ins of `contracts` types, shared by both
// forms: they are not what this program compares. The credential is fake (T3's convention), and the
// model id and origin are fictitious. Synthetic values only.
import { createHash } from "node:crypto";
import { type JsonObject, type RunRef, fakeCredential } from "@heniochos/contracts";
import type { Component } from "@heniochos/contracts/compose";
import type { ModelRequest } from "@heniochos/contracts/model";
import type * as budgetNs from "@heniochos/budget";
import type * as composeNs from "@heniochos/compose";
import type * as contextNs from "@heniochos/context";
import type * as kernelNs from "@heniochos/kernel";
import type * as ledgerNs from "@heniochos/ledger";
import type * as modelNs from "@heniochos/model";
import type * as modelAisdkNs from "@heniochos/model-aisdk";
import type * as sdkNs from "@heniochos/sdk";
import type * as strategiesNs from "@heniochos/strategies";
import type * as toolsNs from "@heniochos/tools";
import { createFakeDecisionPoint, steppedClock } from "@heniochos/testkit";

/** The parts the program calls, by their namespaces. */
export interface Parts {
  readonly budget: typeof budgetNs;
  readonly compose: typeof composeNs;
  readonly context: typeof contextNs;
  readonly kernel: typeof kernelNs;
  readonly ledger: typeof ledgerNs;
  readonly model: typeof modelNs;
  readonly modelAisdk: typeof modelAisdkNs;
  readonly strategies: typeof strategiesNs;
  readonly tools: typeof toolsNs;
}
export const MODEL = { endpoint: "anthropic", model: "test-model-alpha" } as const;
export const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t94", storeEpoch: 0 };
const RUN_ID = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a94";
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const REF = { schema: { id: "heniochos/sdk-program/closure@1", digest: H("c") }, digest: H("d") };
const ADMIT = { verdict: "admit" } as const;

/** One synthetic Messages exchange answering "Hello" and ending the turn (the event names T45's fixtures cite). */
export function textExchange(model: typeof modelNs): modelNs.RecordedExchange {
  const events: JsonObject[] = [
    {
      type: "message_start",
      message: {
        id: "msg-t94-1",
        model: `${MODEL.model}-snapshot`,
        usage: {
          input_tokens: 12,
          cache_read_input_tokens: 0,
          cache_creation_input_tokens: 0,
          output_tokens: 1,
        },
      },
    },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Hello" } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 2 } },
    { type: "message_stop" },
  ];
  return {
    format: model.EXCHANGE_FORMAT,
    dialect: "anthropic-messages",
    provenance: { kind: "synthetic", basis: "hand-built from T45's fixture events (T94)" },
    request: { method: "POST", path: "/v1/messages", headers: {} },
    response: {
      status: 200,
      headers: { "content-type": "text/event-stream" },
      chunks: model.eventChunks(events.map((data) => ({ event: data.type as string, data }))),
    },
  } as modelNs.RecordedExchange;
}

/** The kernel members no slot carries: `default@1` with cost unenforced (the stand-in guard admits all), the model and the closure. */
const definitionOf = (
  budget: typeof budgetNs,
  strategy: sdkNs.ConversationDefinition["strategy"],
) => ({
  strategy,
  envelope: budget.resolveExecutionEnvelope("default@1", { budget: { cost_usd: "not-enforced" } }),
  model: MODEL,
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
});
const guard = () => ({
  admit: async () => ADMIT,
  beforeModelCall: async () => ADMIT,
  afterResponse: async () => ADMIT,
  onToolOutcome: async () => ADMIT,
  tick: async () => ADMIT,
  reconcile: async () => ADMIT,
  view: async () => ({ remaining: {} }),
});
const recorded = (kind: string, payload: object) => ({
  kind,
  schema: { id: `heniochos/model/call-${kind.split(".").at(-1)}@1`, digest: H("0") },
  payload,
});
const calls = {
  requested: async (q: { call: number; attempt: number }) => ({
    ok: true,
    value: recorded("model.call.requested", { call: q.call, attempt: q.attempt }),
  }),
  ended: async (q: { call: number; attempt: number }) => ({
    ok: true,
    value: recorded("model.call.completed", { call: q.call, attempt: q.attempt }),
  }),
};
const bound = (request: ModelRequest) => ({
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
const counter = () => {
  let n = 0;
  return { next: () => `0190a1b2-c3d4-7e5f-8a9b-${(n += 1).toString(16).padStart(12, "0")}` };
};
/** The host values the fillers hold: the coding tools over a fixture root, and an empty instruction set. */
export const fillersOf = (tools: typeof toolsNs): sdkNs.DefinitionFillers => ({
  tools: tools.codingTools(
    { root: "/fixture/workspace", fence: { holder: "holder-1", generation: 1 } as never },
    {
      spill: {
        store: async () => Promise.reject(new Error("the program spills nothing")),
        bind: async () => Promise.reject(new Error("the program spills nothing")),
        read: async () => Promise.reject(new Error("the program spills nothing")),
      },
    },
  ),
  instructions: { set: {}, digest: H("7"), sources: [], roots: [], suppressed: new Set() } as never,
});

/** What one run of the program shows: the plan digest, the run's exit and every record it committed. */
export interface ProgramRun {
  readonly planDigest: string;
  readonly exit: unknown;
  readonly records: readonly unknown[];
}
/** How the program compiles and fills the conversation definition: through `sdk`, or from the parts. */
export type Assembler = (
  p: Parts,
  definition: sdkNs.ConversationDefinition,
) => { readonly resolved: composeNs.PlanResolution; readonly components: Component<unknown>[] };

/** The program, over `p`, with `assembler` compiling and filling the definition. */
export async function program(
  p: Parts,
  definition: sdkNs.ConversationDefinition,
  assembler: Assembler,
): Promise<ProgramRun> {
  const run = { scope: SCOPE, run: RUN_ID } as unknown as RunRef;
  const { resolved, components } = assembler(p, definition);
  const texts = new Map<string, string>();
  const plans = {
    // The plan's structural ref: plain `sha256:` over its canonical text (ADR-402).
    put: async (s: { planDigest: string; canonical: string }) => (
      texts.set(s.planDigest, s.canonical),
      {
        digest: `sha256:${createHash("sha256").update(s.canonical).digest("hex")}`,
        digestDomain: "structural@1",
        byteLength: Buffer.byteLength(s.canonical),
      }
    ),
    get: async (d: string) => texts.get(d),
  };
  const bindResult = await p.compose.createPlanBinder({}, { plans } as never).bind(run, resolved);
  if (!bindResult.ok) {
    throw new Error(JSON.stringify(bindResult.error));
  }
  const assembled = await p.compose.assemble(bindResult.value, { components, seams: {} });
  if (!assembled.ok) {
    throw new Error(JSON.stringify(assembled.error));
  }
  const clock = steppedClock(0, 1);
  const store = p.ledger.createMemoryStore({ scope: SCOPE } as never, { clock });
  const ledger = p.ledger.createLedger({}, { store, clock, ids: counter() } as never);
  const replay = p.model.replayExchanges([textExchange(p.model)]);
  const client = p.model.createModelClient(
    {
      endpoint: { id: MODEL.endpoint, class: "provider", baseUrl: "https://provider.test" },
      backend: p.modelAisdk.createAiSdkBackend(),
    },
    {
      fetch: replay.fetch as typeof fetch,
      identify: () =>
        ({
          run,
          charge: { scope: SCOPE, id: "charge-1" },
          observation: { stream: { kind: "run", ref: run }, seq: 5, hash: H("5") },
          enforcement: { stream: { kind: "run", ref: run }, seq: 2, hash: H("2") },
          observer: "sdk.program",
        }) as never,
      clock,
    },
  );
  const kernel = p.kernel.createKernelFromAssembly(bindResult.value.binding, assembled.value, {
    definition: definitionOf(p.budget, definition.strategy),
    ledger,
    guard,
    project: () => ({
      system: [{ type: "text", text: "You are a test." }],
      messages: [{ role: "user", content: [{ type: "text", text: "Say hello." }] }],
    }),
    calls,
    bound,
    // A tools plane and decision inputs bound, as `toolLoop`'s `any` needs; the exchange calls no tool.
    tools: {
      propose: () => {
        throw new Error("the program's exchange proposes no call");
      },
      execute: async () => Promise.reject(new Error("the program's exchange runs no call")),
      refused: () => {
        throw new Error("the program's exchange refuses no call");
      },
    },
    decisions: { context: () => ({}) },
    credentials: {
      kind: "direct",
      mode: "standalone",
      source: {
        resolve: async () => new TextEncoder().encode(fakeCredential("anthropic-api-key", 45)),
      },
    },
    ids: { next: () => RUN_ID },
    clock,
  } as never);
  const env = {
    sink: {
      append: async () => Promise.reject(new Error("the kernel appends through its writer")),
    },
    decide: createFakeDecisionPoint({ permit: [] }),
    budget: {},
    model: client,
  };
  const exit = await kernel.start(
    {
      conversation: { scope: SCOPE, conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a95" },
      principal: "principal-1",
    } as never,
    env as never,
  ).exit;
  await assembled.value.stop();
  const records: unknown[] = [];
  for await (const e of ledger.reader.events(run)) {
    records.push(e);
  }
  return { planDigest: resolved.planDigest, exit, records };
}

/** The program's assembly from the parts directly: compose's `toPlan` with budget's resolver, and each kind filled from its part. */
export const direct: Assembler = (p, definition) => {
  const resolved = p.compose.toPlan(definition.plan, {
    resolveEnvelope: p.budget.resolveExecutionEnvelope,
    production: true,
  });
  if (!resolved.ok) {
    throw new Error(JSON.stringify(resolved.error));
  }
  const fillers = fillersOf(p.tools);
  const value: Readonly<Record<string, (instance: string, config: JsonObject) => unknown>> = {
    [p.strategies.TOOL_LOOP_ID]: () => p.strategies.toolLoop,
    "@heniochos/context#assemble": () => p.context.assemble,
    [p.context.SUMMARIZE_OLDEST]: (instance, config) =>
      p.context.summarizeOldest(
        instance,
        Object.fromEntries(
          p.context.SUMMARIZE_OLDEST_KNOBS.knobs.map((k) => [k.name, config[k.name]]),
        ) as JsonObject,
      ),
    "@heniochos/tools#codingTools": () => fillers.tools.source,
    "@heniochos/tools#present": () => p.tools.present,
    "@heniochos/instructions#compileInstructions": () => fillers.instructions,
  };
  const components = resolved.value.plan.instances.map((i) => ({
    declaration: definition.plan.components.find((c) => c.declaration.kind === i.identity.kind)
      ?.declaration as Component<unknown>["declaration"],
    create: (config: JsonObject) => ({
      value: value[i.identity.kind]?.(i.id, config),
      dispose: () => undefined,
    }),
  }));
  return { resolved: resolved.value, components };
};
/** The program's assembly through `sdk`: its `compileDefinition` and `definitionComponents`. */
export const viaSdk =
  (sdk: typeof sdkNs): Assembler =>
  (p, definition) => {
    const compiled = sdk.compileDefinition(definition);
    if (!compiled.ok) {
      throw new Error(JSON.stringify(compiled.error));
    }
    return {
      resolved: compiled.value.resolution,
      components: [...sdk.definitionComponents(compiled.value, fillersOf(p.tools))],
    };
  };
