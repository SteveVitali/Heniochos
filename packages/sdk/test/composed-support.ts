// Shared fixtures for T94c's composed-run tests (ADR-301). One world is T94b's: a per-test temporary
// home and root, injected host readers, the scope's SQLite store and T94a's one sidecar child. Over
// it each test starts composed runs through `startComposedRun`, with every seam a later insert binds
// as a listed stand-in of a `contracts` type:
// - the composition's `sandbox` field is sandbox's own `createSandbox` over a test-local provider on
//   testkit's exec and probe fakes, given the request's `record` and `authorizations`;
// - the model route is T94b's, over `replayExchanges` as the composition's transport. Each run mints
//   its model placement through its own broker (T94e; ADR-305), and the transport replays a request
//   under the run's route base at `ROUTE_PATH`, keeping the real URL in `sent`;
// - the run's journal, meter, guard and admission bound are the composition's own (T94e); the
//   projection, decision contexts, the validator's budget and the tariff are stand-ins, the tariff with
//   fake rates. T94d binds the tools plane, the call recorder, the model ports and the decision point
//   (ADR-302, ADR-303); the model's capability record is a fixture.
// Fake credentials only; no network (the refusing command reaches only its run's broker, on
// loopback); every root is temporary.
import { mkdirSync, writeFileSync } from "node:fs";
import http from "node:http";
import {
  type Clock,
  type EventEnvelope,
  type Issue,
  type Refusal,
  type RunRef,
  type StoreScope,
  digest,
  fakeCredential,
  ok,
  unwrap,
} from "@heniochos/contracts";
import {
  CUSTODY_TARGETS,
  type ComputeFence,
  type HolderGeneration,
  type ProbeReport,
} from "@heniochos/contracts/compute";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import { POLICY_SCHEMA, bootstrapLocalIdentity } from "@heniochos/authority";
import type { EgressBrokerHandle } from "@heniochos/egress";
import { STOP_GRACE_MS, type Timer, hostTimer } from "@heniochos/kernel";
import { type SandboxProvider, createSandbox, loadWorkspaceManifest } from "@heniochos/sandbox";
import { spawnGuard } from "@heniochos/sandbox/macos";
import {
  type ComposedRun,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type ComposedRunSeams,
  type DefinitionOverlay,
  type LiveCoreComposition,
  type LiveCoreDeps,
  type LiveRuns,
  type PublishedDefinition,
  type RunSandboxRequest,
  type createLiveCoreComposition,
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
/** The host's timer with its first `cut` stop graces cut to 20 ms (FIX.22). */
export function shortGraces(cut: number): Timer {
  let graces = 0;
  return {
    sleep: (ms, signal) =>
      hostTimer.sleep(ms === STOP_GRACE_MS && (graces += 1) <= cut ? 20 : ms, signal),
  };
}
/** A command whose output is over the built-ins' budget, and one that runs until the kernel's kill. */
export const BIG = "/fixture/bin/big";
export const HANG = "/fixture/bin/hang";
/**
 * A command whose egress its run's broker refuses three times for one reason (T94n.1a;
 * `refusing`).
 */
export const REFUSED = "/fixture/bin/refused";
export const PLACEMENT = "exec-t94c";
export const FENCE = { holder: "holder-t94c", generation: 1 } as unknown as HolderGeneration;
export const KEY = fakeCredential("anthropic-api-key", 94);
export const NAME = "FIXTURE_PROVIDER_KEY";
/** Where the transport replays a request under a run's route base: the scripted exchanges' path. */
export const ROUTE_PATH = "/v1/messages";
/** The production preset's upstream origin, a named `direct` route's base (T94n.8a). */
export const UPSTREAM = "https://api.anthropic.com";
/** A named `direct` route's fake key, and a fake `DirectSecret` answering its bytes (`model`'s `directHandle` form). */
export const DIRECT_KEY = fakeCredential("anthropic-api-key", 96);
export const directHandle = (value = DIRECT_KEY) =>
  ({
    kind: "direct",
    mode: "standalone",
    source: { resolve: async () => new TextEncoder().encode(value) },
  }) as const;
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
/**
 * The test tariff: fake rates, never a real price (D-T35-3). Since T94g.1 each request carries the run's
 * surface, so the rates are a thousandth of T94e's, keeping a run's conservative bound under the
 * envelope's money ceiling.
 */
export const TARIFF = {
  priceRecord: H("f"),
  currency: "USD",
  rates: [{ input: { coefficient: "1", scale: 6 }, output: { coefficient: "2", scale: 6 } }],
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
  /** The latest set-up placement's files, by placement id (T94i's frozen-workspace reads). */
  readonly files: Map<string, Map<string, Uint8Array>>;
  /** Each profile the probe was given, in order (T94i). */
  readonly probed: unknown[];
  /** The stand-in fence over each sandbox request, when a case gives one (T94n.3). */
  readonly fence?: (request: RunSandboxRequest) => ComputeFence;
}
/** A test-local provider over testkit's probe and exec fakes; its test command passes when `passes(round)`. */
export function backend(
  o: {
    level?: "full" | "partial" | "none";
    passes?: (n: number) => boolean;
    /** The workspace's files, by relative path. */
    files?: Record<string, string>;
    /**
     * A program's own answer, by argv[0], given the command's options, its request as the backend received
     * it (T94j.1), and an `echo` that answers `out` as its stdout; testkit's fake runs any other.
     */
    programs?: Record<
      string,
      (
        options?: { signal?: AbortSignal },
        request?: unknown,
        echo?: (out: string) => Promise<unknown>,
      ) => Promise<unknown>
    >;
    /** A read's own answer, by path, given the read's options. */
    reads?: Record<string, (options?: { signal?: AbortSignal }) => Promise<unknown>>;
    /** Each command's request, as the backend received it. */
    seen?: unknown[];
    /** Whether the backend's record states a loopback broker hop, as the macOS backend's does (T94j.1). */
    brokerHop?: boolean;
    /** Each probe report as the backend answers it, given the report the fake probe made (T94n.2b's parity case). */
    report?: (report: ProbeReport) => ProbeReport;
    /** A program that reads and writes its placement's files, by argv[0]: it answers its stdout (T94i). */
    scripts?: Record<
      string,
      (files: Map<string, Uint8Array>, argv: readonly string[], cwd: string) => string
    >;
    /** The stand-in fence over each sandbox request (T94n.3's forms); default one answering `unproven`. */
    fence?: (request: RunSandboxRequest) => ComputeFence;
  } = {},
): Backend {
  const calls: string[] = [];
  const placements = new Map<string, Map<string, Uint8Array>>();
  const probed: unknown[] = [];
  const probe = createFakeProbe({ level: o.level ?? "full" });
  // With `brokerHop`, the record reaches a broker on loopback (`macos/backend.ts:119`), and each report names it.
  const record = o.brokerHop
    ? {
        ...probe.capabilities,
        enforcement: {
          ...probe.capabilities.enforcement,
          net: { denyAll: true, brokerHop: "loopback" as const },
        },
      }
    : probe.capabilities;
  let rounds = 0;
  // A resumed placement keeps its files, as a real sandbox outlives the process (T94n): the backend is shared.
  const handleOf = (
    ref: { placement: string; fence: typeof FENCE },
    kept?: Map<string, Uint8Array>,
  ) => {
    const text = (m: Map<string, Uint8Array>) =>
      Object.fromEntries([...m].map(([p, b]) => [p, new TextDecoder().decode(b)]));
    const files = kept ? text(kept) : o.files;
    const fake = createFakeExec({
      placement: ref.placement,
      fence: ref.fence,
      ...(files ? { files } : {}),
    });
    placements.set(ref.placement, fake.files as Map<string, Uint8Array>);
    return {
      ...fake,
      capabilities: record,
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
          return own(options, request, (out) =>
            fake.exec({ kind: "argv", argv: ["echo", out] } as never, request, options),
          );
        }
        const script = argv[0] === undefined ? undefined : o.scripts?.[argv[0]];
        if (script) {
          const cwd = (request as { cwd?: string }).cwd ?? "";
          const out = script(fake.files as Map<string, Uint8Array>, argv, cwd);
          return fake.exec({ kind: "argv", argv: ["echo", out] } as never, request, options);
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
    capabilities: record,
    access: "execution-capable",
    // The macOS probe's custody section: every REQ-SEC-438 target unreachable (T94b's AC5).
    probe: async (p: never) => {
      calls.push("probe");
      probed.push(p);
      const made = {
        ...(await probe.probe(p)),
        ...(o.brokerHop ? { capabilities: unwrap(digest(record), "sdk-test") } : {}),
        custody: Object.fromEntries(CUSTODY_TARGETS.map((t) => [t, "unreachable"])),
      } as ProbeReport;
      return o.report ? o.report(made) : made;
    },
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
    resume: async (ref: { placement: string; fence: typeof FENCE }) => (
      calls.push("resume"),
      handleOf(ref, placements.get(ref.placement))
    ),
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
  return { calls, provider, files: placements, probed, ...(o.fence ? { fence: o.fence } : {}) };
}
/**
 * `REFUSED`'s program, for `backend`'s `programs` (T94n.1a; ADR-337): three tunnels through the
 * run's broker, `broker()`, under its dispatch's route token, to a loopback literal no placement's
 * policy names, each refused `host_not_allowed` and its refusal kept in `refused`. It answers once
 * the broker's batch is appended, so the third refusal's interrupt event, posted ahead of that
 * batch, has reached the host.
 */
export const refusing = (
  broker: () => EgressBrokerHandle | undefined,
  refused: (string | undefined)[] = [],
) => ({
  [REFUSED]: async (_o?: unknown, request?: unknown, echo?: (out: string) => Promise<unknown>) => {
    const h = broker();
    const port = (h?.endpoint as { readonly port?: number } | undefined)?.port ?? 0;
    const token =
      (request as { environment?: { credentials?: PlacementCredentials } } | undefined)?.environment
        ?.credentials?.routeToken ?? "";
    for (let i = 0; i < 3; i += 1) {
      refused.push(await tunnel(port, token));
    }
    await h?.flush();
    return echo?.("refused");
  },
});
/**
 * A tunnel `CONNECT` to `127.0.0.1:9` through the listener at `port` under `token`: its refusal
 * header.
 */
const tunnel = (port: number, token: string) =>
  new Promise<string | undefined>((resolve, reject) => {
    http
      .request({
        host: "127.0.0.1",
        port,
        method: "CONNECT",
        path: "127.0.0.1:9",
        headers: { "proxy-authorization": `Bearer ${token}` },
      })
      .on("connect", (res, socket) => {
        socket.destroy();
        resolve(res.headers["heniochos-refusal"] as string | undefined);
      })
      .on("error", reject)
      .end();
  });

/** One started composition over a fresh world, its broker's minted model credentials and the transport's requests. */
export interface Composed {
  readonly w: World;
  readonly c: LiveCoreComposition;
  readonly sent: string[];
  /** Each request's body as sent, in order. */
  readonly bodies: Uint8Array[];
  /** Each request's headers as sent, in order. */
  readonly heads: Record<string, string>[];
  /** Called as each request reaches the transport, before it is answered, with the request's init. */
  before: ((init?: RequestInit) => Promise<void>) | undefined;
  /** Each run's broker client as the composition connected it, and each placement's minted credentials, in order. */
  readonly brokers: EgressBrokerHandle[];
  readonly minted: PlacementCredentials[];
  /** The secret names each run's broker was asked to fingerprint, per call, in order (T94n.2b). */
  readonly fingerprinted: (readonly string[])[];
  replay(paths: readonly string[]): void;
  /** Replays exactly `exchanges`, in order. */
  script(exchanges: readonly RecordedExchange[]): void;
}
export async function composed(
  label: string,
  o: {
    readonly env?: Readonly<Record<string, string>>;
    /** The world to compose over again, as a restart does (T94h); default a fresh one. */
    readonly w?: World;
    /** The engine's run inputs (T94h); default `live-support`'s, which drive no run. */
    readonly runs?: (w: World) => LiveRuns;
    /** The composition's clock (T94h); default `live-support`'s stepped clock. */
    readonly clock?: Clock;
    /** The transport's hold, set before the composition starts (T94h's sweep). */
    readonly before?: (init?: RequestInit) => Promise<void>;
    /** The composition's constructor (T94m): `src`'s, for a case whose run is `src`'s; default the package's. */
    readonly create?: typeof createLiveCoreComposition;
    /** The transport itself, in place of the replay (T94m's lease gate). */
    readonly fetch?: typeof fetch;
    /** The export configuration (T94l). */
    readonly exports?: LiveCoreDeps["exports"];
    /** The store's scope, a restored store's (T94m.3); default the fixed `SCOPE`. */
    readonly scope?: StoreScope;
    /** A restored store's restore sources (T94m.3). */
    readonly restore?: LiveCoreDeps["restore"];
  } = {},
): Promise<Composed> {
  const w = o.w ?? world(label);
  w.env[NAME] = KEY;
  Object.assign(w.env, o.env ?? {});
  const sent: string[] = [];
  const bodies: Uint8Array[] = [];
  const heads: Record<string, string>[] = [];
  let replay = replayExchanges([]);
  const self = { before: o.before };
  const transport = (async (input: string | URL | Request, init?: RequestInit) => {
    await self.before?.(init);
    const url = input instanceof Request ? input.url : input instanceof URL ? input.href : input;
    sent.push(url);
    heads.push(Object.fromEntries(new Headers(init?.headers).entries()));
    const body = init?.body;
    bodies.push(
      typeof body === "string"
        ? new TextEncoder().encode(body)
        : body instanceof Uint8Array
          ? body
          : new Uint8Array(),
    );
    if (o.fetch) {
      return o.fetch(url, init);
    }
    // A request under a run's route base (`/<token>/<route>`) is replayed at its path below it; one at
    // the preset's upstream origin (a named `direct` route's) at its own path, with no dial.
    const u = new URL(url);
    return replay.fetch(
      u.origin === UPSTREAM ? url : `${u.origin}/${u.pathname.split("/").slice(3).join("/")}`,
      init,
    );
  }) as typeof fetch;
  const c = compose(
    w,
    {
      importedSecrets: [NAME, ...Object.keys(o.env ?? {})],
      ...(o.scope ? { scope: o.scope } : {}),
    },
    transport,
    o.runs?.(w),
    o.clock ?? steppedClock(Date.UTC(2026, 0, 1), 1000),
    { ...(o.exports ? { exports: o.exports } : {}), ...(o.restore ? { restore: o.restore } : {}) },
    o.create,
  );
  if ((await c.start(PROFILE)).kind !== "started") {
    throw new Error("the composition did not start");
  }
  return {
    w,
    c,
    sent,
    bodies,
    heads,
    brokers: [],
    minted: [],
    fingerprinted: [],
    get before() {
      return self.before;
    },
    set before(f) {
      self.before = f;
    },
    replay: (paths) => void (replay = replayExchanges(paths.map((p) => exchange(p)))),
    script: (exchanges) => void (replay = replayExchanges(exchanges)),
  };
}

/** What a test records of one run's kernel seams: each request's history, as the projection was handed it. */
export interface Seen {
  readonly history: unknown[][];
}
/** The stand-in seams for a run, recording what the kernel hands them. */
export function seamsFor(seen: Seen, over: Partial<ComposedRunSeams> = {}): ComposedRunSeams {
  return {
    // The tools plane is bound; every decision's context is the run's own (T94f).
    decisions: {},
    tariff: () => TARIFF as never,
    model: { endpoint: MODEL.endpoint, capabilities: [CAPABILITIES] },
    ...over,
  };
}

/** A start request for run `n` of `definition` over `w`'s workspace, whose root it makes (T94k). */
export function requestOf(
  w: World,
  n: number,
  definition: PublishedDefinition,
  overlay?: DefinitionOverlay,
): ComposedRunRequest {
  const root = `${w.root}/workspace`;
  mkdirSync(root, { recursive: true });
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
    placement: { id: PLACEMENT, workspace: [root] },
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

/** The user layer's `secret.use` grant of `name` at `destination`, the fixture key at the Anthropic preset's upstream by default. */
export const SECRET_USE = (destination = "api.anthropic.com:443", name = NAME) => ({
  kind: "secret.use",
  scope: { name, destination: [destination], exposure: "header" },
  mode: "permit",
});
/** The user layer's command grant for `program` in the workspace. */
export const command = (k: Pick<Composed, "w">, program: string) => ({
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
  /** The model route's `secret.use` grant's destination (default the preset's), or `null` for none. */
  readonly secret?: string | null;
  /** Further user-layer grants. */
  readonly grants?: readonly object[];
  readonly forbid?: readonly string[];
  readonly policy?: { readonly isolation?: readonly string[] };
  /** The user layer's unmatched default (T94j.1); none states none. */
  readonly unmatched?: "ask" | "deny";
  /** The credential handles the operator layer names `direct`, by name (T94n.8a); none states none. */
  readonly direct?: readonly string[];
  /** The excluded paths the operator layer's `workspace.include` names (FIX.9); none states none. */
  readonly include?: readonly string[];
}
/** The host's authority configuration over `k`'s world: T94c's user layer and the custody and keystore roots. */
export function authorityOf(
  k: Pick<Composed, "w">,
  o: HostOptions = {},
): ComposedRunDeps["authority"] {
  return {
    // A user layer grants the fixture's commands in the workspace, so the run's point permits the
    // validator's effect and the scripted shell calls; `o.forbid` forbids a program whatever is granted.
    policies: [
      {
        layer: "user",
        document: {
          schema: POLICY_SCHEMA,
          grants: [
            ...[CHECK, BIG, HANG, ...(o.programs ?? [])].map((p) => command(k, p)),
            // The model route's credential (ADR-305): granted by the host's user layer, as host policy data.
            ...(o.secret === null ? [] : [SECRET_USE(o.secret)]),
            ...(o.grants ?? []),
          ],
          forbid: (o.forbid ?? []).map((p) => {
            const { mode: _mode, ...rule } = command(k, p);
            return rule;
          }),
          ...(o.unmatched ? { defaults: { unmatched: o.unmatched } } : {}),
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
    ...(o.direct || o.include
      ? {
          operator: {
            ...(o.direct ? { direct: o.direct } : {}),
            ...(o.include ? { workspaceInclude: o.include } : {}),
          },
        }
      : {}),
  };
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
      keystore: () => k.c.keystore(),
      // The run's own broker, watched: the test reads the client and each placement's minted credentials.
      egress: async (start, d) => {
        const h = await k.c.egress(start, d);
        if (!h.ok) {
          return h;
        }
        const watched: EgressBrokerHandle = {
          ...h.value,
          fingerprints: (secrets) => {
            k.fingerprinted.push(secrets.map((x) => x.name));
            return h.value.fingerprints(secrets);
          },
          mint: async (p) => {
            const m = await h.value.mint(p);
            if (m.ok) {
              k.minted.push(m.value);
            }
            return m;
          },
        };
        k.brokers.push(watched);
        return ok(watched);
      },
      sandbox: (r) => {
        const provider = b.fence ? ({ ...b.provider, fence: b.fence(r) } as never) : b.provider;
        return ok({
          sandbox: createSandbox(
            { run: r.run, ...(o.policy ? { policy: o.policy as never } : {}) },
            {
              record: r.record,
              macos: provider,
              platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
              guard: spawnGuard(() => r.fingerprints),
              ...(r.authorizations ? { authorizations: r.authorizations } : {}),
              // The fixture's clock, before the stand-in contexts' recorded instant, so a permit is current.
              clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
            },
          ),
          provider,
        });
      },
    },
    host: k.w.host,
    authority: authorityOf(k, o),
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
  const path = ROUTE_PATH;
  k.script([
    ...turns.map((t) =>
      "format" in t ? t : "stop" in t ? exchange(path, t.blocks, t.stop) : exchange(path, t),
    ),
    exchange(path),
    exchange(path),
  ]);
  const seen: Seen = { history: [] };
  const definition = o.definition ?? referenceCodingDefinition({ model: MODEL });
  const b = backend(o.backend);
  const base = requestOf(k.w, n, definition);
  const seams = seamsFor(seen, o.seams);
  const host = depsOf(k, seams, b, o.host);
  const [request, deps] = o.edit ? o.edit(base, host) : [base, host];
  const started = await startComposedRun(request, deps);
  if (!started.ok) {
    return { refused: started.error, seen, b, path } as const;
  }
  o.started?.(started.value);
  const exit = (await started.value.handle.exit) as { outcome?: Record<string, unknown> };
  return {
    started: started.value,
    exit,
    events: await eventsOf(k, request.run),
    seen,
    b,
    path,
  } as const;
}
type BodyBlock = {
  readonly type: string;
  readonly text?: string;
  readonly id?: string;
  readonly name?: string;
  readonly tool_use_id?: string;
  readonly is_error?: boolean;
  readonly content?: string | readonly { readonly text?: string }[];
};
function blockLine(b: BodyBlock): string {
  switch (b.type) {
    case "text":
      return `text ${b.text ?? ""}`;
    case "tool_use":
      return `use ${b.id ?? ""} ${b.name ?? ""}`;
    case "tool_result": {
      const text =
        typeof b.content === "string"
          ? b.content
          : (b.content ?? []).map((c) => c.text ?? "").join("");
      return `result ${b.tool_use_id ?? ""}${b.is_error ? " error" : ""}: ${text}`;
    }
    default:
      return b.type;
  }
}
/** Request `i`'s body as sent (T94g.1): each message's role and each block as one line, a tool result with its error flag. */
export function bodyTurns(
  k: Pick<Composed, "bodies">,
  i: number,
): { readonly role: string; readonly blocks: readonly string[] }[] {
  const body = JSON.parse(new TextDecoder().decode(k.bodies[i])) as {
    readonly messages: readonly {
      readonly role: string;
      readonly content: string | readonly BodyBlock[];
    }[];
  };
  return body.messages.map((m) => ({
    role: m.role,
    blocks: (typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content).map(
      blockLine,
    ),
  }));
}
/** The tool results request `i`'s body carries, each as one line. */
export const resultsOf = (k: Pick<Composed, "bodies">, i: number): readonly string[] =>
  bodyTurns(k, i).flatMap((m) => m.blocks.filter((b) => b.startsWith("result ")));
/** The typed answers (ADR-310) request `i`'s body carries: each error result's canonical JSON, parsed. */
export const typedAnswersOf = (
  k: Pick<Composed, "bodies">,
  i: number,
): readonly Record<string, unknown>[] =>
  resultsOf(k, i)
    .filter((l) => l.includes(" error: {"))
    .map((l) => JSON.parse(l.slice(l.indexOf(": ") + 2)) as Record<string, unknown>);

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
