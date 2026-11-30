// Shared fixtures for T94c's composed-run tests (ADR-301). One world is T94b's: a per-test temporary
// home and root, injected host readers, the scope's SQLite store and T94a's one sidecar child. Over
// it each test starts composed runs through `startComposedRun`, with every seam a later insert binds
// as a listed stand-in of a `contracts` type:
// - the composition's `sandbox` field is sandbox's own `createSandbox` over a test-local provider on
//   testkit's exec and probe fakes, given the request's `record` and `authorizations`;
// - the model route is T94b's, over `replayExchanges` as the composition's transport, on credentials
//   the broker client mints for the model placement over stand-in broker deps;
// - the guard is budget's real guard over its memory journal; the projection, decision contexts,
//   admission bound and tariff are stand-ins. T94d binds the tools plane, the call recorder, the model
//   ports and the decision point (ADR-302, ADR-303); the model's capability record is a fixture.
// Fake credentials only; no network; every root is temporary.
import { mkdirSync, writeFileSync } from "node:fs";
import {
  type EventEnvelope,
  type Issue,
  type Refusal,
  type RunRef,
  fakeCredential,
  ok,
} from "@heniochos/contracts";
import { CUSTODY_TARGETS, type HolderGeneration } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
} from "@heniochos/budget";
import { POLICY_SCHEMA, bootstrapLocalIdentity } from "@heniochos/authority";
import { compileBindings } from "@heniochos/egress";
import { type SandboxProvider, createSandbox, loadWorkspaceManifest } from "@heniochos/sandbox";
import { spawnGuard } from "@heniochos/sandbox/macos";
import {
  type ComposedRun,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type ComposedRunSeams,
  type DefinitionOverlay,
  type LiveCoreComposition,
  type PublishedDefinition,
  MODEL_ROUTE,
  modelRoutePolicy,
  referenceCodingDefinition,
  startComposedRun,
} from "@heniochos/sdk";
import { createFakeExec, createFakeProbe, steppedClock } from "@heniochos/testkit";
import { FIELDS, H, configOf } from "./support.js";
import { PROFILE, SCOPE, type World, compose, world } from "./live-support.js";
import {
  EXCHANGE_FORMAT,
  type RecordedExchange,
  eventChunks,
  replayExchanges,
} from "@heniochos/model";

export const MODEL = { endpoint: "fixture-endpoint", model: "fixture-model" } as const;
export const CHECK = "/fixture/bin/check";
/** A command whose output is over the built-ins' budget, and one that runs until the kernel's kill. */
export const BIG = "/fixture/bin/big";
export const HANG = "/fixture/bin/hang";
export const PLACEMENT = "exec-t94c";
export const FENCE = { holder: "holder-t94c", generation: 1 } as unknown as HolderGeneration;
const KEY = fakeCredential("anthropic-api-key", 94);
const NAME = "FIXTURE_PROVIDER_KEY";
const runId = (n: number) => `0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c${String(n).padStart(2, "0")}`;
export const runOf = (n: number) => ({ scope: SCOPE, run: runId(n) }) as unknown as RunRef;
const RECEIPT = (passed: boolean) => `${JSON.stringify({ executed: 1, failed: passed ? 0 : 1 })}\n`;
export const contextOf = (run: RunRef, principal: string) =>
  ({
    run,
    principal,
    residency: "attended",
    approverEligibility: "attended",
    generation: { policy: 1, grants: 1, sandbox: 1, lease: 1 },
    evaluatedAt: "2026-11-01T00:00:00.000Z",
    policy: { schema: { id: "heniochos/t94c/policy@1", digest: H("2") }, digest: H("3") },
    budgetAccount: { scope: SCOPE, id: "acct-validation" },
    taintFacts: [],
  }) as never;
const bound = (request: { model: { model: string } }) => ({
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
  tariff: TARIFF,
});
const TARIFF = {
  priceRecord: H("f"),
  currency: "USD",
  rates: [{ input: { coefficient: "1", scale: 3 }, output: { coefficient: "2", scale: 3 } }],
  change: { kind: "agreed" },
} as const;
/** The model's capability record: tools supported, no strict schemas, no provider tools (test-only, D-T35-3). */
export const CAPABILITIES = {
  model: MODEL,
  tools: { supported: true, strictSchemas: false, providerTools: [] },
} as never;

/** One block of a scripted answer: text, or a tool call with its arguments as sent (`json`, default `input`'s JSON). */
export type Block =
  | { readonly text: string }
  | { readonly tool: string; readonly id: string; readonly input?: object; readonly json?: string };
/** One synthetic Messages exchange at `path` answering `blocks` (default "Done"), stopping at `stop` (T94b's fixture form). */
export function exchange(
  path: string,
  blocks: readonly Block[] = [{ text: "Done" }],
  stop?: string,
): RecordedExchange {
  const body = blocks.flatMap((b, index): object[] =>
    "text" in b
      ? [
          { type: "content_block_start", index, content_block: { type: "text", text: "" } },
          { type: "content_block_delta", index, delta: { type: "text_delta", text: b.text } },
          { type: "content_block_stop", index },
        ]
      : [
          {
            type: "content_block_start",
            index,
            content_block: { type: "tool_use", id: b.id, name: b.tool, input: {} },
          },
          {
            type: "content_block_delta",
            index,
            delta: {
              type: "input_json_delta",
              partial_json: b.json ?? JSON.stringify(b.input ?? {}),
            },
          },
          { type: "content_block_stop", index },
        ],
  );
  const reason = stop ?? (blocks.some((b) => "tool" in b) ? "tool_use" : "end_turn");
  const events = [
    {
      type: "message_start",
      message: {
        id: "msg-t94c-1",
        model: "fixture-model-snapshot",
        usage: {
          input_tokens: 3,
          cache_read_input_tokens: 0,
          cache_creation_input_tokens: 0,
          output_tokens: 1,
        },
      },
    },
    ...body,
    { type: "message_delta", delta: { stop_reason: reason }, usage: { output_tokens: 2 } },
    { type: "message_stop" },
  ];
  return {
    format: EXCHANGE_FORMAT,
    dialect: "anthropic-messages",
    provenance: { kind: "synthetic", basis: "hand-built from T45's fixture events (T94c, T94d)" },
    request: { method: "POST", path, headers: {} },
    response: {
      status: 200,
      headers: { "content-type": "text/event-stream" },
      chunks: eventChunks(
        events.map((data) => ({ event: (data as { type: string }).type, data: data as never })),
      ),
    },
  } as RecordedExchange;
}

/** What one test's sandbox stand-in saw: every provider call, and each placement's exec fake. */
export interface Backend {
  readonly calls: string[];
  readonly provider: SandboxProvider;
}
/** A test-local provider over testkit's probe and exec fakes; its test command passes when `passes(round)`. */
export function backend(
  o: {
    level?: "full" | "partial" | "none";
    passes?: (n: number) => boolean;
    /** The workspace's files, by relative path. */
    files?: Record<string, string>;
    /** A program's own answer, by argv[0], given the command's options; testkit's fake runs any other. */
    programs?: Record<string, (options?: { signal?: AbortSignal }) => Promise<unknown>>;
    /** A read's own answer, by path, given the read's options. */
    reads?: Record<string, (options?: { signal?: AbortSignal }) => Promise<unknown>>;
    /** Each command's request, as the backend received it. */
    seen?: unknown[];
  } = {},
): Backend {
  const calls: string[] = [];
  const probe = createFakeProbe({ level: o.level ?? "full" });
  let rounds = 0;
  const handleOf = (ref: { placement: string; fence: typeof FENCE }) => {
    const fake = createFakeExec({
      placement: ref.placement,
      fence: ref.fence,
      ...(o.files ? { files: o.files } : {}),
    });
    return {
      ...fake,
      capabilities: probe.capabilities,
      readFile: async (path: string, options?: never) => {
        const own = o.reads?.[path];
        return own ? own(options) : fake.readFile(path, options);
      },
      exec: async (command: never, request: never, options?: never) => {
        calls.push("exec");
        o.seen?.push({ command, request });
        const argv = (command as { argv?: string[] }).argv ?? [];
        const own = argv[0] === undefined ? undefined : o.programs?.[argv[0]];
        if (own) {
          return own(options);
        }
        if (argv[0] === CHECK) {
          rounds += 1;
          const passed = (o.passes ?? (() => true))(rounds);
          return fake.exec(
            { kind: "argv", argv: ["echo", RECEIPT(passed).trim()] } as never,
            request,
            options,
          );
        }
        return fake.exec(command, request, options);
      },
    };
  };
  const provider = {
    capabilities: probe.capabilities,
    access: "execution-capable",
    // The macOS probe's custody section: every REQ-SEC-438 target unreachable (T94b's AC5).
    probe: async (p: never) => (
      calls.push("probe"),
      {
        ...(await probe.probe(p)),
        custody: Object.fromEntries(CUSTODY_TARGETS.map((t) => [t, "unreachable"])),
      }
    ),
    create: async (r: { run: RunRef; placement: string; fence: typeof FENCE }) => (
      calls.push("create"),
      {
        backend: probe.capabilities.backend.id,
        provider: `fixture-${r.placement}`,
        run: r.run,
        placement: r.placement,
        fence: r.fence,
      }
    ),
    setup: async (ref: never) => (calls.push("setup"), handleOf(ref)),
    resume: async (ref: never) => (calls.push("resume"), handleOf(ref)),
    async *list() {
      // The fixture backend lists no placement.
    },
    fence: { stop: async () => ({ kind: "unproven", reason: "the fixture fences nothing" }) },
    deleteSnapshot: async () => ({
      kind: "refused",
      code: "capability_unsupported",
      reason: "none",
    }),
  } as unknown as SandboxProvider;
  return { calls, provider };
}

/** budget's real guard over its memory journal, over the meter the kernel passes. */
async function realGuard(run: RunRef, reader: never) {
  const account = { scope: SCOPE, id: "acct-subject" };
  const meter = createBudgetMeter(
    {
      account,
      owner: run,
      allocation: {
        model_calls: "1000",
        input_tokens: "1000000000",
        output_tokens: "1000000000",
        total_tokens: "1000000000",
        "money:USD": "100000000000",
      },
    } as never,
    {
      journal: createMemoryJournal({
        stream: {
          kind: "control",
          ref: { scope: SCOPE, partition: "principal-1", domain: "accounting", stream: account.id },
        },
      } as never),
      commit: requestCommitter(new Uint8Array(32).fill(0x5a), 0),
      reader,
    } as never,
  );
  await meter.open({ scope: SCOPE, principal: "principal-1", id: `op-open-${run.run}` } as never);
  const factory = (r: RunRef, seams: never) =>
    createExecutionGuard(
      {
        policy: (seams as { policy: never }).policy,
        run: r,
        account,
        principal: "principal-1",
        startedAt: 0,
      } as never,
      {
        meter: (seams as { meter: never }).meter,
        sink: (seams as { sink: never }).sink,
        reader,
        clock: steppedClock(0, 1),
      } as never,
    );
  return { meter, factory };
}

/** One started composition over a fresh world, its broker's minted model credentials and the transport's requests. */
export interface Composed {
  readonly w: World;
  readonly c: LiveCoreComposition;
  readonly sent: string[];
  /** Each request's body as sent, in order. */
  readonly bodies: Uint8Array[];
  /** Called as each request reaches the transport, before it is answered. */
  before: (() => Promise<void>) | undefined;
  readonly modelPlacement: () => Promise<{ credentials: never; base: string }>;
  replay(paths: readonly string[]): void;
  /** Replays exactly `exchanges`, in order. */
  script(exchanges: readonly RecordedExchange[]): void;
}
export async function composed(label: string): Promise<Composed> {
  const w = world(label);
  w.env[NAME] = KEY;
  const sent: string[] = [];
  const bodies: Uint8Array[] = [];
  let replay = replayExchanges([]);
  const self = { before: undefined as (() => Promise<void>) | undefined };
  const transport = (async (input: string | URL | Request, init?: RequestInit) => {
    await self.before?.();
    sent.push(input instanceof Request ? input.url : input instanceof URL ? input.href : input);
    const body = init?.body;
    bodies.push(
      typeof body === "string"
        ? new TextEncoder().encode(body)
        : body instanceof Uint8Array
          ? body
          : new Uint8Array(),
    );
    return replay.fetch(input, init);
  }) as typeof fetch;
  const c = compose(w, { importedSecrets: [NAME] }, transport);
  if ((await c.start(PROFILE)).kind !== "started") {
    throw new Error("the composition did not start");
  }
  const drafts: EventDraft[] = [];
  // The one sidecar serves one run's broker at a time (ADR-297 decision 3): each run closes the last.
  let last: { close(): Promise<void> } | undefined;
  return {
    w,
    c,
    sent,
    bodies,
    get before() {
      return self.before;
    },
    set before(f) {
      self.before = f;
    },
    replay: (paths) => void (replay = replayExchanges(paths.map((p) => exchange(p)))),
    script: (exchanges) => void (replay = replayExchanges(exchanges)),
    async modelPlacement() {
      await last?.close();
      const broker = await c.egress(
        {},
        {
          append: (d) => Promise.resolve(void drafts.push(...d)),
          keyed: () => Promise.resolve(`hmac-sha256:${"0".repeat(64)}` as const),
          content: () =>
            Promise.resolve({ origin: SCOPE, digest: `hmac-sha256:${"1".repeat(64)}` } as never),
        },
      );
      if (!broker.ok) {
        throw new Error(broker.error.code);
      }
      const policy = modelRoutePolicy("model-t94c", H("a"));
      const grant = {
        id: "grant-1",
        secret: { name: NAME, class: "provider-key" },
        destination: ["api.anthropic.com:443"],
        exposure: "header",
      } as const;
      const compiled = policy.ok ? compileBindings([grant], policy.value) : undefined;
      if (!compiled?.ok) {
        throw new Error("the model route's bindings did not compile");
      }
      const h = broker.value;
      last = h;
      await h.load({ id: "model-t94c" }, compiled.value.policy);
      await h.bind(compiled.value.bindings);
      const minted = await h.mint({
        id: "model-t94c",
        run: runOf(0),
        expiresAt: "2999-01-01T00:00:00.000Z",
      } as never);
      const base = h.routeBase("model-t94c", MODEL_ROUTE);
      if (!minted.ok || !base.ok) {
        throw new Error("the model placement was not minted");
      }
      return { credentials: minted.value as never, base: base.value };
    },
  };
}

/** What a test records of one run's kernel seams: each request's history, as the projection was handed it. */
export interface Seen {
  readonly history: unknown[][];
}
/** The stand-in seams for run `run`, over `credentials`, recording what the kernel hands them. */
export async function seamsFor(
  run: RunRef,
  reader: never,
  credentials: never,
  seen: Seen,
  over: Partial<ComposedRunSeams> = {},
): Promise<ComposedRunSeams> {
  const g = await realGuard(run, reader);
  return {
    guard: g.factory as never,
    budget: g.meter as never,
    validationBudget: { admit: async () => ({ kind: "admit" }) } as never,
    validationContext: (r) => contextOf(r, "principal-validator"),
    project: ((q: { history: unknown[] }) => (
      seen.history.push([...q.history]),
      {
        system: [{ type: "text", text: "You are a test." }],
        messages: [{ role: "user", content: [{ type: "text", text: "Fix it." }] }],
      } as never
    )) as never,
    decisions: { context: (r: RunRef) => contextOf(r, "principal-subject") } as never,
    bound: bound as never,
    tariff: () => TARIFF as never,
    fillers: {
      instructions: {
        set: {},
        digest: H("7"),
        sources: [],
        roots: [],
        suppressed: new Set(),
      } as never,
    },
    model: { endpoint: MODEL.endpoint, credentials, capabilities: [CAPABILITIES] },
    ...over,
  };
}

/** A start request for run `n` of `definition` over `w`'s workspace. */
export function requestOf(
  w: World,
  n: number,
  definition: PublishedDefinition,
  overlay?: DefinitionOverlay,
): ComposedRunRequest {
  const root = `${w.root}/workspace`;
  const verified = definition.verify.stopOn.length > 0 && overlay?.verify?.stopOn.length !== 0;
  return {
    definition,
    ...(overlay ? { overlay } : {}),
    run: runOf(n),
    spec: {
      conversation: { scope: SCOPE, conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c99" },
      principal: "principal-1",
    } as never,
    limits: {
      maxOutputTokens: 256,
      closure: {
        identity: { schema: { id: "heniochos/t94c/closure@1", digest: H("c") }, digest: H("d") },
        serializer: { schema: { id: "heniochos/t94c/closure@1", digest: H("c") }, digest: H("d") },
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
      } as never,
    },
    placement: { id: PLACEMENT, workspace: [root], fence: FENCE },
    admission: {
      facts: {
        mode: "interactive",
        channel: true,
        principal: "principal-1",
        writableRoots: [root],
      },
    },
    ...(verified
      ? { verification: { config: configOf({ argv: [CHECK], cwd: root }), task: FIELDS } }
      : {}),
  };
}

/** The user layer's command grant for `program` in the workspace. */
const command = (k: Composed, program: string) => ({
  kind: "exec",
  scope: {
    program,
    commands: "opaque",
    cwd: { include: [`${k.w.root}/workspace/**`], except: [] },
    network: "none",
    pty: false,
  },
  mode: "permit",
});
/** How a start's host differs: its user layer's forbid rules, and the sandbox core's backend policy (the permissive setting of T64a's cell). */
export interface HostOptions {
  /** Further programs the user layer grants in the workspace. */
  readonly programs?: readonly string[];
  readonly forbid?: readonly string[];
  readonly policy?: { readonly isolation?: readonly string[] };
}
/** The deps of a start over `k` with `seams` and `sandbox` as the composition's sandbox field. */
export function depsOf(
  k: Composed,
  seams: ComposedRunSeams,
  b: Backend,
  o: HostOptions = {},
): ComposedRunDeps {
  const ids = ["dep-c", "ten-c", "principal-1", "dev-c", "s-1", "s-2", "s-3", "s-4"];
  const identity = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: H("1"),
      operator: "op-c",
      ids: () => ids.shift() ?? "none",
    },
    {
      stores: [{ store: SCOPE.store, storeEpoch: SCOPE.storeEpoch }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }) as never,
    },
  );
  return {
    composition: {
      store: () => k.c.store(),
      model: (r) => k.c.model(r),
      sandbox: (r) =>
        ok({
          sandbox: createSandbox(
            { run: r.run, ...(o.policy ? { policy: o.policy as never } : {}) },
            {
              record: r.record,
              macos: b.provider,
              platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
              guard: spawnGuard(() => r.fingerprints),
              ...(r.authorizations ? { authorizations: r.authorizations } : {}),
              // The fixture's clock, before the stand-in contexts' recorded instant, so a permit is current.
              clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
            },
          ),
          provider: b.provider,
        }),
    },
    host: k.w.host,
    authority: {
      // A user layer grants the fixture's commands in the workspace, so the run's point permits the
      // validator's effect and the scripted shell calls; `o.forbid` forbids a program whatever is granted.
      policies: [
        {
          layer: "user",
          document: {
            schema: POLICY_SCHEMA,
            grants: [CHECK, BIG, HANG, ...(o.programs ?? [])].map((p) => command(k, p)),
            forbid: (o.forbid ?? []).map((p) => {
              const { mode: _mode, ...rule } = command(k, p);
              return rule;
            }),
          },
        },
      ] as never,
      roots: [
        {
          root: `${k.w.home}/.heniochos/custody`,
          purpose: "custody",
          backup: { excluded: true, exclusion: { kind: "unobserved" } },
        },
        {
          root: `${k.w.home}/.heniochos/keys`,
          purpose: "keystore",
          backup: { excluded: true, exclusion: { kind: "unobserved" } },
        },
      ] as never,
    },
    ...(identity.ok ? { identity: identity.value } : {}),
    seams,
    clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
  };
}

/** Installs every package `kinds` name under `w`'s release root with a `dist/`, less `skip`, so the host reads its digest. */
export function install(w: World, kinds: readonly string[], skip: readonly string[] = []): void {
  for (const name of new Set(kinds.map((k) => k.slice(0, k.indexOf("#"))))) {
    if (skip.includes(name)) {
      continue;
    }
    const dir = `${w.release}/${name}`;
    mkdirSync(`${dir}/dist`, { recursive: true });
    writeFileSync(`${dir}/package.json`, JSON.stringify({ name, version: "0.0.0-fixture" }));
    writeFileSync(`${dir}/dist/index.js`, `export const fixture = ${JSON.stringify(name)};\n`);
  }
}

/** Every committed event of `run`, in order. */
export async function eventsOf(k: Composed, run: RunRef): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.events(run)) {
      out.push(e);
    }
  }
  return out;
}
/** How one scripted run differs from the reference coding run over the fixture backend. */
export interface ScriptOptions {
  readonly backend?: Parameters<typeof backend>[0];
  readonly definition?: PublishedDefinition;
  readonly seams?: Partial<ComposedRunSeams>;
  readonly edit?: (
    request: ComposedRunRequest,
    deps: ComposedRunDeps,
  ) => readonly [ComposedRunRequest, ComposedRunDeps];
  readonly host?: HostOptions;
  /** Called with the started run, before its exit. */
  readonly started?: (run: ComposedRun) => void;
}
/** One scripted run: its start's refusal, or the started run, its exit and its committed events. */
export interface Scripted {
  readonly refused?: Refusal | readonly Issue[];
  readonly started?: ComposedRun;
  readonly exit?: { readonly outcome?: Record<string, unknown> };
  readonly events?: readonly EventEnvelope[];
  readonly seen: Seen;
  readonly b: Backend;
  readonly placed: { readonly credentials: never; readonly base: string };
  readonly path: string;
}
/** Starts run `n` over `k`, its model answering `turns` in order and then "Done", and resolves its exit and its committed events. */
export async function runScripted(
  k: Composed,
  n: number,
  turns: readonly (
    | readonly Block[]
    | RecordedExchange
    | { readonly blocks: readonly Block[]; readonly stop: string }
  )[],
  o: ScriptOptions = {},
): Promise<Scripted> {
  const placed = await k.modelPlacement();
  const path = `${new URL(placed.base).pathname}/v1/messages`;
  k.script([
    ...turns.map((t) =>
      "format" in t ? t : "stop" in t ? exchange(path, t.blocks, t.stop) : exchange(path, t),
    ),
    exchange(path),
    exchange(path),
  ]);
  const store = k.c.store();
  const seen: Seen = { history: [] };
  const definition = o.definition ?? referenceCodingDefinition({ model: MODEL });
  const b = backend(o.backend);
  const reader = (store.ok ? store.value.ledger.reader : undefined) as never;
  const base = requestOf(k.w, n, definition);
  const seams = await seamsFor(base.run, reader, placed.credentials, seen, o.seams);
  const host = depsOf(k, seams, b, o.host);
  const [request, deps] = o.edit ? o.edit(base, host) : [base, host];
  const started = await startComposedRun(request, deps);
  if (!started.ok) {
    return { refused: started.error, seen, b, placed, path } as const;
  }
  o.started?.(started.value);
  const exit = (await started.value.handle.exit) as { outcome?: Record<string, unknown> };
  return {
    started: started.value,
    exit,
    events: await eventsOf(k, request.run),
    seen,
    b,
    placed,
    path,
  } as const;
}
/** The committed events of `kind`. */
export const ofKind = (events: readonly EventEnvelope[], kind: string) =>
  events.filter((e) => e.kind === kind);

/** A run of the reference coding definition whose workspace is `files` as `file` entries, materialised into the placement's root. */
export async function materialized(
  label: string,
  n: number,
  files: Record<string, string>,
): Promise<{ readonly k: Composed; readonly r: Scripted; readonly root: string }> {
  const k = await composed(label);
  install(
    k.w,
    referenceCodingDefinition({ model: MODEL }).plan.components.map((c) => c.declaration.kind),
  );
  const loaded = loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: Object.fromEntries(
      Object.entries(files).map(([path, text]) => [path, { kind: "file", content: { text } }]),
    ),
  });
  const root = `${k.w.root}/workspace`;
  const r = await runScripted(k, n, [], {
    edit: (req, d) => [
      { ...req, workspace: { manifest: loaded.ok ? loaded.value : (undefined as never), root } },
      d,
    ],
  });
  return { k, r, root };
}
