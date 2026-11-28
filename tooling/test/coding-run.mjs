// T90b deliverable 1's coding-run harness (ADR-289), over the built packages. It extends T90a's
// `commandWorld` (kernel-run.mjs), so every run's kernel is built by `createKernelFromAssembly` from
// one compose-assembled plan whose control-strategy slot holds a `strategies` strategy. The kernel has
// no ledger, tools-mcp, effects, verify, evals or strategies edge, so the parts first meet here:
// - budget's real ExecutionGuard over its memory journal, its meter opened before the run (`env.budget`);
// - testkit's sandbox fake under a `full` probe, wrapped with the case's two programs: a test program
//   whose exit reads the workspace file it checks, and one that never completes until its own signal
//   aborts. The fake's isolation is `emulated`: a fixture, never enforcement;
// - the run's effect gate over the writer `opened` hands over, behind `env.effects`. Its decide port
//   answers a kernel call with the kernel's own decision and the test command's effect with testkit's
//   decision point and stand-in drafts, so each call is decided once (the real authority meets these
//   runs at T94's composed run);
// - a tools plane over the built `tools`: `codingTools`' built-ins and one stdio MCP stub, a local child;
// - verify's test command over the run's gate, filling the plan's validator slot.
// Every root, state and working directory is under the test's own temp root. Synthetic values only.
import { spawn } from "node:child_process";
import dns from "node:dns";
import { mkdirSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { join } from "node:path";
import { Readable } from "node:stream";
import tls from "node:tls";
import { afterAll } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { tempDir } from "./helpers.mjs";
import { SCOPE, TASK, commandWorld, ledgers, testkit, verify } from "./kernel-run.mjs";
import { configOf, contextOf, effects, requirementOf } from "./verify-run.mjs";

// The test's own process dials nothing (mcp-sandbox.test.mjs's form): the connecting entry points throw.
const BLOCKED = [http, https].flatMap((m) => [
  [m, "request"],
  [m, "get"],
]);
BLOCKED.push([net, "connect"], [net, "createConnection"], [tls, "connect"], [dns, "lookup"]);
const saved = [...BLOCKED.map(([m, k]) => [m, k, m[k]]), [globalThis, "fetch", globalThis.fetch]];
const blocked = () => {
  throw new Error("the coding run's own process reached the network");
};
for (const [m, k] of [...BLOCKED, [globalThis, "fetch"]]) {
  Object.defineProperty(m, k, { value: blocked, configurable: true, writable: true });
}
afterAll(() => {
  for (const [m, k, v] of saved) {
    Object.defineProperty(m, k, { value: v, configurable: true, writable: true });
  }
});

const load = (p) => import(join(REPO_ROOT, `packages/${p}/dist/index.js`));
const [tools, mcp, budget, strategies] = await Promise.all(
  ["tools", "tools-mcp", "budget", "strategies"].map(load),
);
export { budget, strategies, tools };

/** The case's repository: the file the edit fixes, as the sandbox fake's workspace holds it. */
export const REPO = { "src/answer.txt": "4\n", "README.md": "answer.txt holds 42\n" };
/** The test program, which passes once `src/answer.txt` holds 42, and the program that never ends. */
export const CHECK = "/fixture/bin/check";
export const HANG = "/fixture/bin/hang";
/** The MCP revision the test fixes through the stub's behaviour argument. */
export const REVISION = "2025-06-18";
export const ECHO = "mcp__stub__echo";
const ECHO_TOOL = {
  name: "echo",
  description: "echoes its arguments",
  inputSchema: { type: "object", properties: { q: { type: "string" } } },
};
const STUB = join(REPO_ROOT, "packages/tools-mcp/test/fixtures/stub-server.mjs");
const FENCE = { holder: "h-1", generation: 1 };
const MEDIATION = {
  origin: "mediated",
  missing: [],
  placement: "workload",
  coverage: [],
  completeness: "complete",
};
/** The decision drafts' requirement reference, in a scope outside the run's own. */
const REQUIREMENTS = {
  origin: SCOPE,
  erasureScope: "conversation:fixture-requirements",
  epoch: 0,
  digest: `hmac-sha256:${"9".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 16,
};
/** The plane's model capability record: tools supported, no strict schemas, no provider tools (test-only). */
const CAPS = {
  model: { endpoint: "fixture-endpoint", model: "fixture-model" },
  tools: { supported: true, strictSchemas: false, providerTools: [] },
};
const unspilled = async () => Promise.reject(new Error("the case spills nothing"));
const SPILL = { store: unspilled, bind: unspilled, read: unspilled };
const utf8 = (s) => new TextEncoder().encode(s);
const must = (r) => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error.code}`);
  }
  return r.value;
};
/** `default@1` with `cost_usd` not enforced (testkit's model reports its usage unknown), the given budget and a 60 s `toolCallMs`. */
const executionEnvelope = (dims = {}) =>
  budget.resolveExecutionEnvelope("default@1", {
    budget: { cost_usd: "not-enforced", ...dims },
    timeouts: { toolCallMs: 60_000 },
  });

/** budget's real ExecutionGuard over its memory journal, as the kernel suite's `guards` builds it, over the meter the kernel passes (the run's `env.budget`). */
async function realGuard(run, reader) {
  const account = { scope: SCOPE, id: "acct-subject" };
  const meter = budget.createBudgetMeter(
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
    },
    {
      journal: budget.createMemoryJournal({
        stream: {
          kind: "control",
          ref: { scope: SCOPE, partition: "principal-1", domain: "accounting", stream: account.id },
        },
      }),
      commit: budget.requestCommitter(new Uint8Array(32).fill(0x5a), 0),
      reader,
    },
  );
  await meter.open({ scope: SCOPE, principal: "principal-1", id: "op-open-acct-subject" });
  const factory = (r, seams) =>
    budget.createExecutionGuard(
      { policy: seams.policy, run: r, account, principal: "principal-1", startedAt: 0 },
      {
        meter: seams.meter,
        sink: seams.sink,
        reader,
        clock: testkit.steppedClock(0, 1),
        ids: testkit.sequentialIds("g"),
      },
    );
  return { meter, factory };
}

/** The run's timer: the host's, except that `release()` ends at once the pending sleeps of `ms`, the never-ending call's deadline. */
function releasingTimer(ms) {
  const pending = new Set();
  return {
    timer: {
      sleep: (n, signal) =>
        new Promise((resolve) => {
          const e = { n, end: () => (clearTimeout(t), pending.delete(e), resolve()) };
          const t = setTimeout(() => e.end(), Math.max(0, n));
          pending.add(e);
          if (signal?.aborted) {
            e.end();
          } else {
            signal?.addEventListener("abort", e.end, { once: true });
          }
        }),
    },
    release: () => [...pending].filter((e) => e.n === ms).forEach((e) => e.end()),
  };
}

/**
 * The sandbox fake with the case's two programs; every other command is the fake's own. `log` keeps
 * each command's program and authorization, and for the never-ending program whether its own signal
 * aborted. It ends only on that signal, or on `teardown`, and then reports a killed exit with an
 * integer `ms` (a completion without one marks the backend lost).
 */
function programs(fake, log, release, teardown) {
  const done = (exit, out, ms) => ({
    kind: "completed",
    completion: {
      exit,
      ms,
      environment: { placement: fake.placement, exposures: [], names: [], credentialNames: [] },
    },
    stdout: new Response(out).body,
    stderr: new Response("").body,
  });
  return {
    ...fake,
    async exec(command, request, options) {
      const program = command.kind === "argv" ? command.argv[0] : "/bin/sh";
      const entry = { program, authorization: request.authorization, signal: options?.signal };
      log.push(entry);
      if (program === CHECK) {
        const passed = new TextDecoder().decode(fake.files.get("src/answer.txt")) === "42\n";
        const receipt = `${JSON.stringify({ executed: 1, failed: passed ? 0 : 1 })}\n`;
        entry.exit = passed ? 0 : 1;
        return done({ kind: "code", code: passed ? 0 : 1 }, receipt, 1);
      }
      if (program !== HANG) {
        return fake.exec(command, request, options);
      }
      const signal = options?.signal;
      const ends = signal ? AbortSignal.any([signal, teardown]) : teardown;
      release();
      await new Promise((resolve) =>
        ends.aborted ? resolve() : ends.addEventListener("abort", resolve, { once: true }),
      );
      entry.aborted = signal?.aborted === true;
      return done({ kind: "killed", by: "stop" }, "", 0);
    },
  };
}

/** The test-only interactive stand-in, in T82's `childExec` form: each start is one local child under exactly the request's environment, kept in `children`. */
function childExec(children) {
  return {
    async start(command, request) {
      const argv = command.kind === "argv" ? command.argv : ["/bin/sh", "-c", command.script];
      const t0 = performance.now();
      const child = spawn(argv[0], argv.slice(1), {
        env: { ...request.environment.allowlist },
        stdio: ["pipe", "pipe", "pipe"],
        shell: false,
        ...(request.cwd ? { cwd: request.cwd } : {}),
      });
      children.push(child);
      const exit = new Promise((resolve) =>
        child.once("close", (code, signal) =>
          resolve({
            ms: Math.round(performance.now() - t0),
            environment: {
              placement: "pl-mcp",
              exposures: [],
              names: Object.keys(request.environment.allowlist).sort(),
              credentialNames: [],
            },
            exit:
              code === null
                ? { kind: "signal", signal: signal ?? "unknown" }
                : { kind: "code", code },
          }),
        ),
      );
      const write = (bytes) =>
        new Promise((resolve, reject) =>
          child.stdin.write(bytes, (e) => (e ? reject(e) : resolve())),
        );
      const kill = async () => (child.kill("SIGKILL"), await exit);
      return {
        kind: "started",
        command: {
          write,
          stdout: Readable.toWeb(child.stdout),
          stderr: Readable.toWeb(child.stderr),
          exit,
          kill,
        },
      };
    },
  };
}

/** The gate proposal of a prepared call over the effect the kernel decided: the tool's id and its definition's version (`0.0.0-<revision>` for an MCP tool, D-T82-4). */
const proposalOf = (p, effect) => ({
  tool: { id: p.tool.definition.id, version: p.tool.definition.version },
  spec: {
    class: p.effect.class,
    idempotency: p.tool.effect.idempotency,
    boundary: p.tool.effect.boundary,
  },
  args: effect.args,
  requirements: effect.requirements,
  origin: effect.origin,
  preview: effect.preview,
  mediation: effect.mediation,
  timeoutMs: p.timeoutMs,
});

/**
 * The kernel's `ToolPlane` over the built `tools`, in `mcp-packed.test.mjs`'s form. The registry,
 * surface and MCP connection are made at the first proposal, after `opened` handed over the writer.
 * Each proposal's effect identity names the run, minted by the plane; `dispatch` decides with the
 * kernel's permit, and its effects seam is adapted to the run's `EffectGate` (`permit.effects`):
 * `begin` with the decision context, `dispatch` with `prepare`'s precondition, and `settle` by the
 * gate's ordinal, which `ordinals` reconciles with the plane's. The kernel's cooperative stop reaches
 * no command unless `passStop`; a call the kernel stopped settles with the kernel's applied stop.
 */
function toolsPlane(h) {
  const coding = tools.codingTools(
    { root: h.root, fence: FENCE, environment: { PATH: "/usr/bin:/bin" } },
    { spill: SPILL },
  );
  let ready;
  const setup = () =>
    (ready ??= (async () => {
      const connection = await h.connect();
      const registry = must(tools.createToolRegistry([coding.source, connection.source()]));
      const surface = must(
        tools.compileSurface({
          registry,
          toolset: "all",
          profileRules: [],
          capabilities: CAPS,
          hydrated: [],
          config: {},
        }),
      );
      return { connection, registry, surface };
    })());
  const proposals = new Map();
  const ordinals = new Map();
  const permits = [];
  let ordinal = 0;
  const adapter = (permit, p, stopped) => {
    let ticket;
    return {
      async begin(effect, decision) {
        h.decided.set(effect.argsDigest, decision);
        ticket = must(await permit.effects.begin(proposalOf(p, effect), h.context(effect)));
        ordinals.set(effect.effect.ordinal, ticket.effect.ordinal);
        const call = { tool: p.tool.definition.id, args: p.args, timeoutMs: p.timeoutMs };
        const precondition = await coding.prepare(call, { exec: permit.exec });
        must(await permit.effects.dispatch(ticket, precondition ? { precondition } : undefined));
      },
      async settle(effect, outcome) {
        // The kernel's applied stop (ADR-225), not the placement's (SD-139, D-T69-6): with the stop withheld, nothing acknowledges it.
        const stop = h.passStop ? "cooperative" : "hard";
        const applied = stopped.kernel
          ? { kind: "timeout", tool: outcome.tool, stop, acknowledged: h.passStop }
          : outcome;
        must(await permit.effects.settle(ticket.effect.ordinal, applied));
      },
    };
  };
  return {
    proposals,
    ordinals,
    permits,
    async propose(c) {
      const { registry, surface } = await setup();
      const [p] = await tools.intake([c.proposed], { registry, surface, model: "fixture-model" });
      if (!p.valid) {
        return { outcome: p.outcome };
      }
      const args = await h.capture(p.args);
      const effect = {
        origin: "model",
        effect: { run: c.at.run, ordinal: (ordinal += 1) },
        args,
        argsDigest: args.digest,
        requirements: p.requirements,
        effectClass: p.effect.class,
        preview: await h.capture(p.preview),
        mediation: MEDIATION,
      };
      proposals.set(c.proposed.call, { p, effect });
      const argv = p.tool.definition.id === "shell" ? p.args.argv : undefined;
      return {
        effect,
        tool: p.tool.definition.id,
        ...(argv ? { command: { kind: "argv", argv } } : {}),
      };
    },
    async execute(c, permit, options) {
      permits.push(permit);
      const { connection } = await setup();
      const { p, effect } = proposals.get(c.proposed.call);
      const stopped = { kernel: false };
      options?.signal?.addEventListener("abort", () => (stopped.kernel = true), { once: true });
      const mcpCall = p.tool.definition.provenance.kind === "mcp";
      const record = await tools.dispatch(p, {
        decide: {
          decide: async () => ({ verdict: "permit", authorization: permit.authorization }),
        },
        context: async () => h.context(effect),
        refs: async () => effect,
        approve: async () => "cancelled",
        reject: async () => undefined,
        effects: adapter(permit, p, stopped),
        execute: mcpCall ? connection.execute : coding.executor(permit.exec),
        content: h.capture,
        ...(h.passStop && options?.signal ? { signal: options.signal } : {}),
      });
      return record.outcome;
    },
    refused: async (c, why) => ({
      kind: "tool_error",
      tool: c.tool,
      errorClass: "sandbox_refused",
      message: await h.capture(why.reason),
    }),
  };
}

/**
 * One coding world over `commandWorld`: `binding` (default `verify-retry` around `tool-loop`), `steps`
 * (the scripted turns), `budget` (envelope dimensions), `completion` (`false`: no gate), `passStop`
 * (a mutant: the kernel's cooperative stop passed to the command), `dropSignal` (a mutant: the handle
 * drops the call's signal, so the kill never reaches the command) and `guard` (`false`: the stand-in
 * guard that admits everything). Resolves the world, `run(n)`, `close()` and what the run saw.
 * T93a's options, each absent by default: `config` (a function over the fixed test-command
 * configuration, for example to carry U2:154's policies), `earlyBinding` (the validator's `binding`
 * is the one `createTestCommand` derives from that configuration before any run opens, so a pairing
 * at compile can read it), and `completion` as a function of the compile, which also receives the
 * world's `config`.
 */
export async function codingWorld(options = {}) {
  const root = tempDir();
  const state = join(root, "stub-state");
  mkdirSync(state);
  const keystore = ledgers.testKeystore();
  const log = [];
  const children = [];
  const teardown = new AbortController();
  const timing = releasingTimer(60_000);
  const h = {
    root,
    passStop: options.passStop === true,
    decided: new Map(),
    context: (effect) => contextOf(effect.effect.run, "principal-subject"),
    capture: async (value) =>
      must(
        await h.writer.content.capture({
          bytes: utf8(JSON.stringify(value)),
          mediaType: "application/json",
        }),
      ).ref,
  };
  const config = (options.config ?? ((c) => c))(configOf([CHECK], root));
  // `earlyBinding`: verify's own derivation over seams no run has opened yet, none of them called.
  const unopened = () => Promise.reject(new Error("no run is open"));
  const unopenedSeams = {
    gate: { run: unopened },
    context: {},
    exec: {},
    fence: {},
    budget: { admit: unopened },
    propose: unopened,
    capture: unopened,
  };
  const early = options.earlyBinding
    ? verify.createTestCommand(config, unopenedSeams).binding
    : undefined;
  const point = testkit.createFakeDecisionPoint({ permit: ["exec"] });
  /** The gate's decide port: the kernel's decision for its own call, else testkit's decision point for the test command's effect. */
  const router = {
    ...point,
    async decide(proposed, context, o) {
      const d = h.decided.get(proposed.argsDigest);
      h.decided.delete(proposed.argsDigest);
      return d ?? point.decide(proposed, context, o);
    },
  };
  const labelled = async (bytes) => {
    const content = must(await h.writer.content.capture({ bytes, mediaType: "text/plain" }));
    const label = must(
      await h.writer.content.capture({
        bytes: utf8(JSON.stringify({ integrity: "untrusted", source: "verify.test-command" })),
        mediaType: "application/json",
      }),
    );
    return { ok: true, value: { content: content.ref, label: label.ref } };
  };
  const opened = (writer) => {
    h.writer = writer;
    h.gate = effects.createEffectGate(
      {},
      {
        writer,
        reader: h.reader,
        lease: writer.lease,
        decide: router,
        decisionDrafts: testkit.standInDecisionDrafts(REQUIREMENTS),
      },
    );
    h.command = verify.createTestCommand(config, {
      gate: h.gate,
      context: contextOf(writer.run, "principal-validator"),
      exec: h.exec,
      fence: { holder: "holder-validator", generation: 1 },
      budget: { admit: async () => ({ kind: "admit" }) },
      propose: async (intent) => {
        const args = await h.capture({ argv: intent.argv });
        return {
          tool: { id: intent.tool, version: config.version },
          spec: intent.spec,
          args,
          preview: args,
          requirements: [intent.requirement],
          origin: "kernel",
          mediation: MEDIATION,
          timeoutMs: intent.timeoutMs,
        };
      },
      capture: labelled,
    });
  };
  /** The run's effect gate behind `env.effects`: it exists once `opened` hands over the writer. */
  const gate = Object.fromEntries(
    [
      "begin",
      "dispatch",
      "wave",
      "settle",
      "resolve",
      "run",
      "recover",
      "answer",
      "close",
      "view",
    ].map((m) => [m, (...a) => h.gate[m](...a)]),
  );
  Object.defineProperty(gate, "stopped", { get: () => h.gate?.stopped });
  /** The run's meter behind `env.budget`: it is opened in `run(n)`, before the run starts. */
  const meter = new Proxy(
    {},
    { get: (_t, k) => (k === "then" ? undefined : (...a) => h.meter[k](...a)) },
  );
  /** The plan's validator filler: verify's test command over the run's gate, resolved when it validates. */
  const validator = {
    get binding() {
      return early ?? h.command.binding;
    },
    validate: (requirement, target, o) => h.command.validate(requirement, target, o),
  };
  const behaviour = { initialize: REVISION, tools: [ECHO_TOOL], state };
  h.connect = async () => {
    const r = await mcp.connectServer(
      {
        id: "stub",
        transport: {
          kind: "stdio",
          command: process.execPath,
          args: [STUB, JSON.stringify(behaviour)],
          env: { STUB_MODE: "test" },
          cwd: root,
        },
      },
      {
        placement: {
          exec: childExec(children),
          fence: { holder: "holder-mcp", generation: 1 },
          stop: "hard",
          lifetimeMs: 60_000,
          protectedRoots: ["/fake/keystore", "/fake/custody"],
        },
        cache: mcp.createListCache(),
        content: h.capture,
        record: async (d) => void (await h.writer.append([d])),
        now: () => 1_000,
      },
    );
    if (r.kind !== "connected") {
      throw new Error(`the stub was refused: ${r.refusal.code}`);
    }
    return (h.connection = r);
  };
  const plane = toolsPlane(h);
  const w = await commandWorld({
    binding: options.binding,
    steps: options.steps,
    files: REPO,
    keystore,
    permit: ["fs.read", "fs.write", "exec", "mcp.call"],
    producers: [{ part: "tools" }],
    opened,
    validator: { kind: verify.TEST_COMMAND_KIND, version: config.version, value: validator },
    task: { ...TASK, requirements: [requirementOf(config)] },
    // The test command's handle is the wrapped fake itself, as the completion gate's is the run's `env.exec` (ADR-288).
    sandbox: (fake) => {
      h.exec = programs(fake, log, timing.release, teardown.signal);
      return options.dropSignal
        ? { ...h.exec, exec: (command, request) => h.exec.exec(command, request) }
        : h.exec;
    },
    env: { effects: gate, budget: meter },
    definition: { envelope: executionEnvelope(options.budget), stopGraceMs: 1_000 },
    completion:
      typeof options.completion === "function"
        ? (compiled) => options.completion({ ...compiled, config })
        : options.completion,
  });
  h.reader = w.ledger.reader;
  return {
    ...w,
    root,
    state,
    log,
    children,
    plane,
    /** Starts run `n` with the real guard (unless `guard: false`), the run's timer and the plane. */
    async run(n) {
      const id = {
        scope: SCOPE,
        run: `0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a${String(n).padStart(2, "0")}`,
      };
      const g = await realGuard(id, w.ledger.reader);
      h.meter = g.meter;
      return w.run(n, {
        tools: plane,
        decisions: { context: (run) => contextOf(run, "principal-subject") },
        timer: timing.timer,
        ...(options.guard === false ? {} : { guard: g.factory }),
      });
    },
    /** Closes the connection and kills any child the stand-in spawned that is still running, by its handle. */
    async close() {
      teardown.abort();
      await h.connection?.close();
      for (const c of children.filter((x) => x.exitCode === null && x.signalCode === null)) {
        c.kill("SIGKILL");
      }
    },
  };
}
