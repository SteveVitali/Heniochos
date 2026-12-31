// The reference agent's composed world (T95a.1; SD-166; REQ-DX-302's C0 slice; ADR-371). It imports
// `sdk`'s public entry point, and `testkit`'s exec and probe fakes over the package's dev edge, only.
// - **The scripted transport** is the `fetch` binding. It answers the model route's requests from the
//   test's own script, and holds the next request when the test arms it, until the test releases it
//   or the request is aborted, as a fetch is.
// - **The `run` binding** answers each launch's inputs: the request's limits, placement, admission and
//   verified task, the run's stand-in seams, and the fixture backend as the run's sandbox.
// - **The fixture backend** is `sandbox`'s `createSandbox` over a provider on `testkit`'s fakes, and
//   runs no process. Its compute fence answers `unproven`, and the test may hold it: a resume's
//   recovery calls it after the takeover's `ledger.run.resumed` and before the crash-loop guard.
// - **A restart** drains the reference engine and starts it again over the same world, whose store
//   persists under its home. Its start-up sweep resumes the run through the `run` binding.
// - **The parking** is INJ-02i's order: a coding run started through the Session by its stored tag
//   is drained while its first model request is held, its first stop; then five restarts, the first
//   four each drained while its resume is held in the fence, before any step opens, and the fifth's
//   guard parks the run. No record is the test's own: each is the engine's or the Resumer's, read
//   back through the Session.
// Every hold is released before its test ends, in its cleanup on failure too; fake credentials only.
import { mkdirSync, writeFileSync } from "node:fs";
import {
  type LiveRunInputs,
  type RunSandboxRequest,
  authority,
  contracts,
  type contractsAuthority,
  contractsCompute,
  type contractsEngine,
  deployment,
  model,
  sandbox,
  sandboxMacos,
  VERIFICATION_POLICIES,
} from "@heniochos/sdk";
import { createFakeExec, createFakeProbe, steppedClock } from "@heniochos/testkit";
import { type ReferenceBindings, type ReferenceConfig, productionRun } from "../src/index.js";
import { configuredStart } from "../src/production.js";
import { type Captured, captured } from "./flow-support.js";
import { CONFIG, LATER, MODEL, type World, later, world, writePolicy } from "./support.js";

/** The model route's imported secret, a fake key, and the Anthropic preset's upstream it is granted at. */
export const NAME = "FIXTURE_PROVIDER_KEY";
export const KEY = contracts.fakeCredential("anthropic-api-key", 95);
export const CHECK = "/fixture/bin/check";
/** The program the user policy asks for with the `ask` option (T96b): every call is an approval. */
export const ASKED = "/fixture/bin/asked";
const H = (c: string) => `sha256:${c.repeat(64)}`;
/** The test tariff: fake rates, never a real price (D-T35-3). */
export const TARIFF = {
  priceRecord: H("f"),
  currency: "USD",
  rates: [{ input: { coefficient: "1", scale: 6 }, output: { coefficient: "2", scale: 6 } }],
  change: { kind: "agreed" },
};
/** The model's capability record: tools supported, no strict schemas, no provider tools. */
export const CAPABILITIES = {
  model: MODEL,
  tools: { supported: true, strictSchemas: false, providerTools: [] },
};
const SCHEMA = { schema: { id: "heniochos/t95a1/closure@1", digest: H("c") }, digest: H("d") };
/** The kernel definition values no published data carries at C0: the output cap and the closure reserve. */
export const LIMITS = {
  maxOutputTokens: 256,
  closure: {
    identity: SCHEMA,
    serializer: SCHEMA,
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
      work: { scope: CONFIG.scope, id: "acct-recovery" },
    },
  },
};

/** A keyed content reference of the task's, standing for text the fixture never holds. */
const content = (n: number) => ({
  origin: CONFIG.scope,
  erasureScope: "conversation:fixture",
  epoch: 0,
  digest: `hmac-sha256:${String(n).repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 16,
});
/** A schema-pinned case reference of the task's. */
const ref = (c: string) => ({ schema: { id: "heniochos/case@1", digest: H("c") }, digest: H(c) });
/** The verified definition's test command, `CHECK` in the workspace, and the task's own fields. */
export const verification = (cwd: string) => ({
  config: {
    instance: "tests-pass",
    version: "0.1.0",
    implDigest: H("9"),
    argv: [CHECK],
    cwd,
    timeoutMs: 30_000,
    receipt: { executed: "executed", failed: "failed" },
    minExecuted: 1,
    validator: {
      declaration: {
        scorer: { id: "@heniochos/verify#testCommand", version: "0.1.0" },
        scale: { kind: "binary" },
        direction: "higher",
        gating: true,
        threshold: true,
      },
      onNotScorable: VERIFICATION_POLICIES.onNotScorable,
    },
    onFail: VERIFICATION_POLICIES.onFail,
  },
  task: {
    id: "task-1",
    revision: 0,
    instruction: content(2),
    authoredBy: { kind: "principal", principal: "principal-operator" },
    scope: { workspace: ref("b"), exclusions: [] },
    aggregation: ref("a"),
    requirement: {
      id: "tests",
      statement: content(3),
      predicate: { kind: "assertion-group", definition: ref("f") },
      evidence: [ref("e")],
      coverage: {
        domain: content(4),
        exclusions: [],
        adequacy: "bounded-fixture",
        acceptedLimitations: [],
      },
    },
  },
});

/**
 * One tool call of a scripted answer (T95b): the built-in's name, the provider's call id and its
 * input.
 */
export interface ToolCall {
  readonly tool: string;
  readonly id: string;
  readonly input: object;
}
/**
 * A scripted answer to one model request, in the Anthropic stream, usage fake: `text`, then each of
 * `calls` (T95b) as a tool-use block, stopping at `tool_use`, else at `end_turn`.
 */
export function answer(text: string, calls: readonly ToolCall[] = []): model.RecordedExchange {
  const usage = { input_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  const uses = calls.flatMap(({ tool, id, input }, n) => [
    {
      type: "content_block_start",
      index: n + 1,
      content_block: { type: "tool_use", id, name: tool, input: {} },
    },
    {
      type: "content_block_delta",
      index: n + 1,
      delta: { type: "input_json_delta", partial_json: JSON.stringify(input) },
    },
    { type: "content_block_stop", index: n + 1 },
  ]);
  const stop = calls.length > 0 ? "tool_use" : "end_turn";
  const events = [
    {
      type: "message_start",
      message: {
        id: "msg-t95a1",
        model: "fixture-model-snapshot",
        usage: { ...usage, output_tokens: 1 },
      },
    },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } },
    { type: "content_block_stop", index: 0 },
    ...uses,
    { type: "message_delta", delta: { stop_reason: stop }, usage: { output_tokens: 2 } },
    { type: "message_stop" },
  ];
  return {
    format: model.EXCHANGE_FORMAT,
    dialect: "anthropic-messages",
    provenance: { kind: "synthetic", basis: "hand-built for the reference agent's composed world" },
    request: { method: "POST", path: "/v1/messages", headers: {} },
    response: {
      status: 200,
      headers: { "content-type": "text/event-stream" },
      chunks: model.eventChunks(events.map((data) => ({ event: data.type, data: data as never }))),
    },
  } as model.RecordedExchange;
}

/** A hold the test arms: `reached` once a caller waits at it, which waits until `release`. */
export interface Hold {
  readonly reached: Promise<void>;
  release(): void;
}
/** One hold point: `hold` arms it for the next caller; `pass` is that caller's wait, cut by `signal`. */
function holdPoint() {
  let armed: { readonly held: Promise<void>; readonly reach: () => void } | undefined;
  const releases: (() => void)[] = [];
  return {
    hold(): Hold {
      let release = () => undefined as void;
      let reach = () => undefined as void;
      const held = new Promise<void>((r) => (release = r));
      const reached = new Promise<void>((r) => (reach = r));
      armed = { held, reach };
      releases.push(release);
      return { reached, release };
    },
    async pass(signal?: AbortSignal | null): Promise<void> {
      const at = armed;
      armed = undefined;
      if (at === undefined) {
        return;
      }
      at.reach();
      await new Promise<void>((resolve, reject) => {
        void at.held.then(resolve);
        signal?.addEventListener("abort", () => reject(signal.reason as Error), { once: true });
      });
    },
    releaseAll: () => releases.forEach((r) => r()),
  };
}

/**
 * What a case needs of the world beyond T95a.1's (T95b). Each is off by default, so a landed caller
 * is unchanged.
 */
export interface WorldOptions {
  /**
   * The task's test command `CHECK` on the fake exec, passing, and the user policy's `exec` grant
   * of it.
   */
  readonly check?: boolean;
  /** The probe's level, `full` by default; any other refuses admission. */
  readonly level?: "partial" | "none";
  /**
   * The backend's record reaches a loopback broker, these presets ride on the run's placement, and
   * the user policy grants `grants`.
   */
  readonly egress?: {
    readonly presets: readonly contractsAuthority.EgressPreset[];
    readonly grants: readonly object[];
  };
  /** Each command the fixture exec runs is pushed here (T95c), so a case counts them. */
  readonly commands?: unknown[];
  /** The composition's clock (T96a), which a headless client's drain deadline reads too. */
  readonly clock?: contracts.Clock;
  /** The user policy asks for `ASKED` in the workspace (T96b), so a call of it waits for an answer. */
  readonly ask?: boolean;
  /**
   * The engine's definitions in place of the shipped ones, and each run's final-output schemas (T96c):
   * a definition declaring a final output completes with a result, which the presentation gate exports.
   */
  readonly output?: {
    readonly definitions: NonNullable<ReferenceBindings["definitions"]>;
    readonly schemas: (ref: { readonly id: string }) => contracts.JsonObject | undefined;
  };
  /**
   * Called before and after each model answer and each fixture exec (T99a), so a driver times what lies
   * between them: the product's own work.
   */
  readonly marks?: (mark: Mark) => void;
  /**
   * Each launch takes `productionRun`'s inputs (FIX.24) over a configuration whose `runs` are the
   * world's own with these members, and the world's fixture backend: never the composition's sandbox.
   */
  readonly production?: Partial<NonNullable<ReferenceConfig["runs"]>>;
  /** That configuration is the world's `trust/` document, read back by the shipped start (FIX.24). */
  readonly document?: boolean;
}
/** The moments `WorldOptions.marks` is called at. */
export type Mark = "request" | "answered" | "exec" | "executed";
/** The verified receipt the task's configuration reads: one test executed, none failed. */
const PASSED = { stdout: `${JSON.stringify({ executed: 1, failed: 0 })}\n` };

/** The fixture backend over `testkit`'s fakes, whose fence waits at `fence` before it answers `unproven`. */
function fixtureBackend(
  fence: ReturnType<typeof holdPoint>,
  o: WorldOptions = {},
): NonNullable<LiveRunInputs["sandbox"]> {
  const probe = createFakeProbe({ level: o.level ?? "full" });
  const custody = Object.fromEntries(
    contractsCompute.CUSTODY_TARGETS.map((t) => [t, "unreachable"]),
  );
  // With egress, the record reaches a broker on loopback and the probe's report names it, as
  // `sdk`'s backend does.
  const net = { denyAll: true, brokerHop: "loopback" } as const;
  const enforcement = { ...probe.capabilities.enforcement, net };
  const record = o.egress ? { ...probe.capabilities, enforcement } : probe.capabilities;
  const named = o.egress
    ? { capabilities: contracts.unwrap(contracts.digest(record), "t95b") }
    : {};
  const programs = o.check ? { programs: { [CHECK]: PASSED } } : {};
  const provider = {
    capabilities: record,
    access: "execution-capable",
    probe: async (p: never) => ({ ...(await probe.probe(p)), ...named, custody }),
    create: async (r: { run: unknown; placement: string; fence: unknown }) => ({
      backend: probe.capabilities.backend.id,
      provider: `fixture-${r.placement}`,
      ...r,
    }),
    setup: async (placement: { placement: string; fence: never }) => {
      const exec = createFakeExec({ ...placement, ...programs });
      const { commands, marks } = o;
      const counted: Partial<typeof exec> =
        commands || marks
          ? {
              exec: async (c, ...rest) => {
                commands?.push(c);
                marks?.("exec");
                const done = await exec.exec(c, ...rest);
                marks?.("executed");
                return done;
              },
            }
          : {};
      return { ...exec, ...counted, capabilities: record };
    },
    async *list() {
      // The fixture backend lists no placement.
    },
    fence: {
      stop: async () => {
        await fence.pass();
        return { kind: "unproven", reason: "the fixture fences nothing" };
      },
    },
  } as unknown as sandbox.SandboxProvider;
  return (r: RunSandboxRequest) =>
    contracts.ok({
      sandbox: sandbox.createSandbox(
        { run: r.run },
        {
          record: r.record,
          macos: provider,
          platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
          guard: sandboxMacos.spawnGuard(() => r.fingerprints),
          ...(r.authorizations ? { authorizations: r.authorizations } : {}),
          clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
        },
      ),
      provider,
    });
}

/** One composed world: its bindings' transport and fence holds, and its restarts over one store. */
export interface ComposedWorld {
  /** Arms the transport: the next model request waits until released, or until it is aborted. */
  holdRequest(): Hold;
  /** Arms the fixture backend's fence: the next resume's recovery waits there until released. */
  holdFence(): Hold;
  /** The reference engine, started over the world: a restart over the same store. */
  start(): Promise<Captured>;
  /** Each model request's body the transport received, as JSON (FIX.24). */
  bodies(): readonly Record<string, unknown>[];
  /** The world under it, and its on-disk workspace root (T95b). */
  readonly world: World;
  readonly workspace: string;
}
/** A composed world over a fresh `world`, whose model requests are answered from `script`. */
export function composedWorld(
  label: string,
  script: readonly model.RecordedExchange[] = [],
  o: WorldOptions = {},
): ComposedWorld {
  const w = world(label);
  const root = `${w.root}/workspace`;
  mkdirSync(root, { recursive: true });
  // With `check`, the validator's effect runs `CHECK` in the workspace (`coding@1` grants only
  // `/bin/sh`).
  const exec = {
    kind: "exec",
    scope: {
      program: CHECK,
      commands: "opaque",
      cwd: { include: [`${root}/**`], except: [] },
      network: "none",
      pty: false,
    },
    mode: "permit",
  };
  writePolicy(
    w,
    "user",
    JSON.stringify({
      schema: authority.POLICY_SCHEMA,
      grants: [
        {
          kind: "secret.use",
          scope: { name: NAME, destination: ["api.anthropic.com:443"], exposure: "header" },
          mode: "permit",
        },
        ...(o.check ? [exec] : []),
        ...(o.ask ? [{ ...exec, scope: { ...exec.scope, program: ASKED }, mode: "ask" }] : []),
        ...(o.egress?.grants ?? []),
      ],
      forbid: [],
    }),
  );
  const requests = holdPoint();
  const fence = holdPoint();
  const replay = model.replayExchanges(script);
  // A request under a run's route base (`/<token>/<route>/…`) is answered at its path below the base.
  const transport: typeof fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    o.marks?.("request");
    await requests.pass(init?.signal);
    const u = new URL(url);
    const answered = await replay.fetch(
      `${u.origin}/${u.pathname.split("/").slice(3).join("/")}`,
      init,
    );
    o.marks?.("answered");
    return answered;
  };
  const own = (launch: Parameters<ReferenceBindings["run"]>[0]): LiveRunInputs => ({
    request: {
      limits: LIMITS as never,
      placement: {
        id: "exec-t95a1",
        workspace: [root],
        ...(o.egress ? { presets: o.egress.presets } : {}),
      },
      admission: {
        facts: {
          mode: "interactive",
          channel: true,
          principal: launch.principal,
          writableRoots: [root],
        },
      } as never,
      verification: verification(root) as never,
    },
    seams: {
      decisions: {},
      tariff: () => TARIFF as never,
      model: { endpoint: MODEL.endpoint, capabilities: [CAPABILITIES as never] },
      ...(o.output ? { output: { schemas: o.output.schemas } } : {}),
    },
    sandbox: fixtureBackend(fence, o),
  });
  let config: ReferenceConfig = { ...CONFIG, importedSecrets: [NAME] };
  let run: ReferenceBindings["run"] = own;
  if (o.production) {
    const base = {
      limits: LIMITS,
      workspace: root,
      admission: { mode: "interactive", channel: true },
    };
    const runs = { ...base, capabilities: [CAPABILITIES], tariff: TARIFF, ...o.production };
    config = { ...config, runs } as unknown as ReferenceConfig;
    let production = contracts.unwrap(productionRun(config), "fix24");
    if (o.document) {
      const { trust } = contracts.unwrap(deployment.defaultLayout(w.host.facts()), "fix24");
      const document = { ...config, operator: { designation: "op-fix24" } };
      mkdirSync(trust, { recursive: true, mode: 0o700 });
      writeFileSync(`${trust}/reference-agent.json`, JSON.stringify(document), { mode: 0o600 });
      const start = configuredStart(w.host, { bindings: { fetch: transport } });
      const read = contracts.unwrap(start, "fix24");
      config = read.config as ReferenceConfig;
      production = read.bindings?.run as typeof production;
    }
    run = (launch) => ({ ...production(launch), sandbox: fixtureBackend(fence, o) });
  }
  const more: Partial<ReferenceBindings> = {
    fetch: transport,
    run,
    ...(o.clock ? { clock: o.clock } : {}),
    ...(o.output ? { definitions: o.output.definitions } : {}),
  };
  return {
    world: w,
    workspace: root,
    holdRequest: () => requests.hold(),
    holdFence: () => fence.hold(),
    bodies: () =>
      replay.received.map(
        (r) => JSON.parse(new TextDecoder().decode(r.body)) as Record<string, unknown>,
      ),
    async start() {
      // Each start takes the imported secret out of the host's environment; a new process gets it again.
      w.env[NAME] = KEY;
      // Cleanups run latest first. A held request is released after the engine's drain, whose stop
      // aborts it; a held fence before, since the resume's fence call takes no signal.
      later(() => requests.releaseAll());
      const e = await captured(w, more, config);
      later(() => fence.releaseAll());
      return e;
    },
  };
}

/** Waits, by event-loop turns and never a wall-clock sleep, until `ready()` holds. */
export async function until(ready: () => boolean | Promise<boolean>, turns = 200_000) {
  for (let n = 0; n < turns; n += 1) {
    if (await ready()) {
      return;
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error("the awaited condition never held");
}
/** The owner's Session over each started engine, opened once. */
const sessions = new WeakMap<Captured, contractsEngine.EngineClient>();
/** The owner's Session over the started engine `e`. */
export function sessionOf(e: Captured): contractsEngine.EngineClient {
  let client = sessions.get(e);
  if (client === undefined) {
    const connection = e.engine.open(e.session());
    if (!connection.ok) {
      throw new Error(connection.error.code);
    }
    client = connection.value.client;
    sessions.set(e, client);
  }
  return client;
}
/** Every committed record of `run`, read back through the owner's Session (`runs/events`, one page). */
export async function recordsOf(e: Captured, run: contracts.RunRef) {
  const reply = await sessionOf(e).runs.events({ run });
  if (reply.kind !== "result") {
    throw new Error(reply.error.data.code);
  }
  const { events } = reply.value as { readonly events: readonly contracts.EventEnvelope[] };
  // The page's default bound: a world's run stays under it, so a full page is a test fault, never a count.
  if (events.length >= 1024) {
    throw new Error("the run's records pass one page");
  }
  return events;
}
/**
 * Drains `e` while its run's resume waits at the armed fence `held`. The drain enters `draining` and
 * stops each driven run in one synchronous step, so once the state has left `ready` the host's stop is
 * on the run: the fence is released then, and the run suspends before any step opens.
 */
async function closeHeld(e: Captured, held: Hold) {
  const closing = e.engine.close(LATER);
  await until(() => e.composition.status().state !== "ready");
  held.release();
  return closing;
}

/**
 * A coding run started through the Session by its stored tag and parked in INJ-02i's order, each
 * stop's drain report, and the engine of a sixth start, whose sweep skips the parked run. The engine
 * that parked it is drained once the park is recorded: its takeover's handle holds the one live run's
 * slot until it exits, and a parked exit appends nothing.
 */
export async function parkedRun(cw: ComposedWorld) {
  let e = await cw.start();
  const first = cw.holdRequest();
  const started = await sessionOf(e).runs.start({
    operationId: "op-start",
    definition: { tag: "coding" },
  } as never);
  if (started.kind !== "result" || started.value.class !== "success") {
    throw new Error(JSON.stringify(started));
  }
  const { run } = started.value.receipt.result as { readonly run: contracts.RunRef };
  await first.reached;
  const drains = [await e.engine.close(LATER)];
  for (let n = 1; n <= 5; n += 1) {
    const fence = n < 5 ? cw.holdFence() : undefined;
    e = await cw.start();
    if (fence !== undefined) {
      await fence.reached;
      drains.push(await closeHeld(e, fence));
    }
  }
  const parking = e;
  await until(async () =>
    (await recordsOf(parking, run)).some((r) => r.kind === "ledger.run.parked"),
  );
  await parking.engine.close(LATER);
  return { e: await cw.start(), run, drains };
}
