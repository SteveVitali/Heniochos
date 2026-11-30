// Shared fixtures for T94c's composed-run tests (ADR-301). One world is T94b's: a per-test temporary
// home and root, injected host readers, the scope's SQLite store and T94a's one sidecar child. Over
// it each test starts composed runs through `startComposedRun`, with every seam a later insert binds
// as a listed stand-in of a `contracts` type:
// - the composition's `sandbox` field is sandbox's own `createSandbox` over a test-local provider on
//   testkit's exec and probe fakes, given the request's `record` and `authorizations`;
// - the model route is T94b's, over `replayExchanges` as the composition's transport, on credentials
//   the broker client mints for the model placement over stand-in broker deps;
// - the guard is budget's real guard over its memory journal; the projection, call recorder, tools
//   plane, decision contexts, admission bound, tariff and decide port are stand-ins.
// Fake credentials only; no network; every root is temporary.
import { mkdirSync, writeFileSync } from "node:fs";
import { type RecordRef, type RunRef, fakeCredential, ok } from "@heniochos/contracts";
import { CUSTODY_TARGETS, type HolderGeneration } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
} from "@heniochos/budget";
import { bootstrapLocalIdentity } from "@heniochos/authority";
import { compileBindings } from "@heniochos/egress";
import { type SandboxProvider, createSandbox } from "@heniochos/sandbox";
import { spawnGuard } from "@heniochos/sandbox/macos";
import {
  type ComposedRunDeps,
  type ComposedRunRequest,
  type ComposedRunSeams,
  type DefinitionOverlay,
  type LiveCoreComposition,
  type PublishedDefinition,
  MODEL_ROUTE,
  modelRoutePolicy,
} from "@heniochos/sdk";
import {
  createFakeDecisionPoint,
  createFakeExec,
  createFakeProbe,
  standInDecisionDrafts,
  steppedClock,
} from "@heniochos/testkit";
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
export const PLACEMENT = "exec-t94c";
export const FENCE = { holder: "holder-t94c", generation: 1 } as unknown as HolderGeneration;
const KEY = fakeCredential("anthropic-api-key", 94);
const NAME = "FIXTURE_PROVIDER_KEY";
const runId = (n: number) => `0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c${String(n).padStart(2, "0")}`;
export const runOf = (n: number) => ({ scope: SCOPE, run: runId(n) }) as unknown as RunRef;
const REF = (run: RunRef, seq: number) =>
  ({ stream: { kind: "run", ref: run }, seq, hash: H(String(seq % 10)) }) as unknown as RecordRef;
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
const recorded = (kind: string, payload: object) =>
  ({
    kind,
    schema: { id: `heniochos/model/call-${kind.split(".").at(-1)}@1`, digest: H("0") },
    payload,
  }) as never;

/** One synthetic Messages exchange answering "Done", at `path` (T94b's fixture form). */
export function exchange(path: string): RecordedExchange {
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
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Done" } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 2 } },
    { type: "message_stop" },
  ];
  return {
    format: EXCHANGE_FORMAT,
    dialect: "anthropic-messages",
    provenance: { kind: "synthetic", basis: "hand-built from T45's fixture events (T94c)" },
    request: { method: "POST", path, headers: {} },
    response: {
      status: 200,
      headers: { "content-type": "text/event-stream" },
      chunks: eventChunks(events.map((data) => ({ event: data.type, data }))),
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
  o: { level?: "full" | "partial" | "none"; passes?: (n: number) => boolean } = {},
): Backend {
  const calls: string[] = [];
  const probe = createFakeProbe({ level: o.level ?? "full" });
  let rounds = 0;
  const handleOf = (ref: { placement: string; fence: typeof FENCE }) => {
    const fake = createFakeExec({ placement: ref.placement, fence: ref.fence });
    return {
      ...fake,
      capabilities: probe.capabilities,
      exec: async (command: never, request: never, options?: never) => {
        calls.push("exec");
        const argv = (command as { argv?: string[] }).argv ?? [];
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
  readonly modelPlacement: () => Promise<{ credentials: never; base: string }>;
  replay(paths: readonly string[]): void;
}
export async function composed(label: string): Promise<Composed> {
  const w = world(label);
  w.env[NAME] = KEY;
  const sent: string[] = [];
  let replay = replayExchanges([]);
  const transport = (async (input: string | URL | Request, init?: RequestInit) => {
    sent.push(input instanceof Request ? input.url : input instanceof URL ? input.href : input);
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
    replay: (paths) => void (replay = replayExchanges(paths.map((p) => exchange(p)))),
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

/** What a test records of one run's kernel seams. */
export interface Seen {
  readonly calls: { credentialMode?: string }[];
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
  const point = createFakeDecisionPoint({ permit: ["exec", "fs.read", "fs.write"] });
  const requirements = {
    origin: SCOPE,
    erasureScope: "conversation:fixture-requirements",
    epoch: 0,
    digest: `hmac-sha256:${"9".repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  } as never;
  return {
    guard: g.factory as never,
    budget: g.meter as never,
    validationBudget: { admit: async () => ({ kind: "admit" }) } as never,
    validationContext: (r) => contextOf(r, "principal-validator"),
    project: () =>
      ({
        system: [{ type: "text", text: "You are a test." }],
        messages: [{ role: "user", content: [{ type: "text", text: "Fix it." }] }],
      }) as never,
    calls: {
      requested: async (q: { call: string; attempt: number }, _start: unknown, mode?: string) => (
        seen.calls.push({ ...(mode ? { credentialMode: mode } : {}) }),
        ok(recorded("model.call.requested", { call: q.call, attempt: q.attempt }))
      ),
      ended: async (q: { call: string; attempt: number }) =>
        ok(recorded("model.call.completed", { call: q.call, attempt: q.attempt })),
    } as never,
    tools: {
      propose: () => {
        throw new Error("the fixture exchange proposes no call");
      },
      execute: async () => Promise.reject(new Error("the fixture exchange runs no call")),
      refused: () => {
        throw new Error("the fixture exchange refuses no call");
      },
    } as never,
    decisions: { context: (r: RunRef) => contextOf(r, "principal-subject") } as never,
    bound: bound as never,
    tariff: () => TARIFF as never,
    // The decide port's guard stand-in admits any present authorization (T94d binds the point's own guard).
    decide: {
      point,
      drafts: standInDecisionDrafts(requirements),
      guard: { use: (a) => (a ? null : "absent") },
    },
    fillers: {
      tools: { source: {}, read: {}, write: {} } as never,
      instructions: {
        set: {},
        digest: H("7"),
        sources: [],
        roots: [],
        suppressed: new Set(),
      } as never,
    },
    model: {
      endpoint: MODEL.endpoint,
      credentials,
      identify: () =>
        ({
          run,
          charge: { scope: SCOPE, id: "charge-1" },
          observation: REF(run, 5),
          enforcement: REF(run, 2),
          observer: "sdk.t94c",
        }) as never,
    },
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

/** The deps of a start over `k` with `seams` and `sandbox` as the composition's sandbox field. */
export function depsOf(k: Composed, seams: ComposedRunSeams, b: Backend): ComposedRunDeps {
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
            { run: r.run },
            {
              record: r.record,
              macos: b.provider,
              platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
              guard: spawnGuard(() => r.fingerprints),
              ...(r.authorizations ? { authorizations: r.authorizations } : {}),
            },
          ),
          provider: b.provider,
        }),
    },
    host: k.w.host,
    authority: {
      policies: [],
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
