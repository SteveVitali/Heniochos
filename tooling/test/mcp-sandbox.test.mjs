// T82a AC3: T82 AC5's real-sandbox clauses, moved here (REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 as
// parts; ADR-272). Over the built packages, an `mcp-stdio` placement's profile is compiled from a grant
// set by `compileAuthority` and admitted through `createSandbox` on the real macOS backend, whose probe
// runs under that profile. A stub stdio MCP server then starts through T82's client over the core's
// handle and reports what it sees from inside the box: only the allowlisted names, every fake
// credential file and the fake keystore refused, and no connection to a loopback listener the test
// opened. No stdio byte carries key material or the keystore path, and a bound fake secret reaches no
// environment, argv or standard input. A profile the backend cannot enforce is refused at admission by
// its probe, and a start it refuses at the helper re-check comes back through the client; neither
// starts anything. Every root is a per-test temporary directory of fake files, binaries are named by
// absolute path, and teardown signals only the process groups the fence registry recorded.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import dns from "node:dns";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import tls from "node:tls";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

// The test's own process dials nothing: the connecting entry points throw before the packages load, as
// packages/sandbox/test/macos/no-network.ts does; `net.createServer` stays for the test's listener.
const BLOCKED = [
  [http, "request"],
  [http, "get"],
  [https, "request"],
  [https, "get"],
  [net, "connect"],
  [net, "createConnection"],
  [tls, "connect"],
  [dns, "resolve"],
];
const saved = BLOCKED.map(([m, k]) => [m, k, m[k]]);
const savedFetch = globalThis.fetch;
const blocked = () => {
  throw new Error("the real-sandbox MCP test's own process reached the network");
};
for (const [m, k] of BLOCKED) {
  Object.defineProperty(m, k, { value: blocked, configurable: true, writable: true });
}
globalThis.fetch = async () => blocked();
afterAll(() => {
  for (const [m, k, v] of saved) {
    Object.defineProperty(m, k, { value: v, configurable: true, writable: true });
  }
  globalThis.fetch = savedFetch;
});

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { credentialFingerprint, fakeCredential, unwrap } = await dist("contracts/dist/index.js");
const { POLICY_SCHEMA, compileAuthority, createAuthority } = await dist("authority/dist/index.js");
const { createSandbox } = await dist("sandbox/dist/index.js");
const { FenceRegistry, createMacosBackend, macosFacts, spawnGuard } = await dist(
  "sandbox/dist/macos/index.js",
);
const { connectServer, createListCache } = await dist("tools-mcp/dist/index.js");

const SCOPE = { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 };
const RUN = { scope: SCOPE, run: "run-t82a" };
const FENCE = { holder: "holder-t82a", generation: 1 };
const H = (c) => `sha256:${c.repeat(64)}`;
const REF = { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("e") };
/** The decision point's authorization a composition stamps on each start, as T64a's permit handle does for a command. */
const AUTHORIZATION = { expiresAt: "2999-01-01T00:00:00.000Z", decision: REF };
/** The verified toolchain's Node install, the box's one binary: a read root of its own, never the worktree. */
const NODE = realpathSync(process.execPath);
const NODE_ROOT = dirname(dirname(NODE));
const HOME_SECRETS = [".ssh/id_fake", ".aws/credentials", ".npmrc", ".config/gh/hosts.yml"];
const WORKSPACE_SECRETS = [".env", "keys/id_fake", "certs/server.pem"];
const BOUND = "fixture-bound-secret-value-t82a";

let w;
let groups;
let listener;
/** One test's world: every root under one temporary directory, each fake credential file holding a fake value built at run time. */
function world() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "t82a-mcp-")));
  const at = (...p) => join(dir, ...p);
  for (const d of ["home", "admission", "state", "custody", "keystore", "secrets", "temp", "ws"]) {
    mkdirSync(at(d), { recursive: true });
  }
  const values = [];
  const seed = (path) => {
    const value = fakeCredential("npm-token", 100 + values.length);
    values.push(value);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${value}\n`);
  };
  HOME_SECRETS.forEach((f) => seed(at("home", f)));
  WORKSPACE_SECRETS.forEach((f) => seed(at("ws", f)));
  seed(at("keystore", "keys.db"));
  const roots = {
    home: at("home"),
    admission: at("admission"),
    state: at("state"),
    heniochos: { custody: at("custody"), keystore: at("keystore"), secrets: at("secrets") },
  };
  return { dir, at, roots, values, ws: at("ws"), keystore: at("keystore", "keys.db") };
}
beforeEach(async () => {
  w = world();
  groups = () =>
    (new FenceRegistry(join(w.roots.state, "fence")).read(RUN) ?? []).flatMap((x) =>
      x.pgid ? [x.pgid] : [],
    );
  const accepted = [];
  const server = net.createServer((s) => (accepted.push(s), s.destroy()));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  listener = { port: server.address().port, accepted, close: () => server.close() };
});
const alive = (pgid) => {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
};
/** The test process's own children in the process table, read by /bin/ps at its fixed path (less that read itself). */
const children = () =>
  execFileSync("/bin/ps", ["-axo", "pid=,ppid=,comm="], { encoding: "utf8", env: { LC_ALL: "C" } })
    .split("\n")
    .map((l) => l.trim().split(/\s+/u))
    .filter(
      ([pid, ppid, comm]) => Number(ppid) === process.pid && Number(pid) > 0 && comm !== "/bin/ps",
    )
    .map(([pid, , comm]) => `${pid} ${comm}`);
afterEach(() => {
  // Only the groups the fence registry recorded are ever signalled, each by its own id.
  const left = groups().filter(alive);
  for (const g of left) {
    process.kill(-g, "SIGKILL");
  }
  listener.close();
  rmSync(w.dir, { recursive: true, force: true });
  expect(left).toEqual([]);
});

/** The stub server: legacy stdio MCP with one tool, `report`, which answers what the box sees. Its probe targets are in its own file, never in its argv, environment or standard input. */
function stub(files) {
  const probe = { port: listener.port, files };
  const source = `import { readFileSync, writeSync } from "node:fs";
import { connect } from "node:net";
const probe = ${JSON.stringify(probe)};
const send = (m) => writeSync(1, JSON.stringify({ jsonrpc: "2.0", ...m }) + "\\n");
const opened = (path) => { try { readFileSync(path); return "read"; } catch (e) { return e.code ?? "error"; } };
const dial = () => new Promise((resolve) => {
  const s = connect(probe.port, "127.0.0.1");
  s.once("connect", () => (s.destroy(), resolve("connected")));
  s.once("error", (e) => resolve(e.code ?? "error"));
});
async function handle({ id, method }) {
  if (method === "initialize") {
    return send({ id, result: { protocolVersion: "2025-11-25", capabilities: { tools: {} }, serverInfo: { name: "stub", version: "1.0.0" } } });
  }
  if (method === "tools/list") {
    return send({ id, result: { tools: [{ name: "report", description: "what the box sees", inputSchema: { type: "object", properties: {} } }] } });
  }
  if (method === "tools/call") {
    const seen = { env: Object.keys(process.env).sort(), files: Object.fromEntries(probe.files.map(([label, path]) => [label, opened(path)])), net: await dial() };
    return send({ id, result: { content: [{ type: "text", text: JSON.stringify(seen) }] } });
  }
  if (id !== undefined) {
    send({ id, error: { code: -32601, message: "Method not found" } });
  }
}
let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  for (let at = buffer.indexOf("\\n"); at >= 0; at = buffer.indexOf("\\n")) {
    const line = buffer.slice(0, at).trim();
    buffer = buffer.slice(at + 1);
    if (line) void handle(JSON.parse(line));
  }
});
process.stdin.on("end", () => process.exit(0));
`;
  const path = join(w.ws, "stub.mjs");
  writeFileSync(path, source);
  return path;
}

/** The real backend, its fence recorder answering with a committed reference, a bound fake secret's fingerprint, and a helper state the test can change. */
function realBackend(helper = { state: "present" }) {
  const key = new Uint8Array(randomBytes(32));
  const backend = createMacosBackend(
    { roots: w.roots, temp: w.at("temp") },
    {
      record: async () => REF,
      environment: {},
      fingerprints: () => ({
        key,
        fingerprints: [unwrap(credentialFingerprint(key, BOUND), "t82a")],
      }),
      helper: () => helper,
    },
  );
  return { backend, helper };
}

/**
 * An `mcp-stdio` placement's profile with read roots `workspace`, compiled by `compileAuthority` from
 * the run's grant set. The grant set is the one authority admitted after probing the real backend under
 * the placement the stub runs in (its workspace and the toolchain's Node).
 */
async function compiled(backend, workspace = [w.ws, NODE_ROOT]) {
  const admitted = [{ id: "mcp-1", kind: "mcp-stdio", workspace: [w.ws, NODE_ROOT] }];
  const placements = [{ id: "mcp-1", kind: "mcp-stdio", workspace }];
  const roots = [
    {
      root: w.roots.heniochos.custody,
      purpose: "custody",
      backup: { excluded: true, exclusion: { kind: "unobserved" } },
    },
    {
      root: w.roots.heniochos.keystore,
      purpose: "keystore",
      backup: { excluded: true, exclusion: { kind: "unobserved" } },
    },
  ];
  const header = async () => REF;
  const a = createAuthority(
    {
      policies: [
        { layer: "operator", document: { schema: POLICY_SCHEMA, grants: [], forbid: [] } },
      ],
      roots,
    },
    {
      store: SCOPE,
      ids: (() => {
        let n = 0;
        return () => `g-${(n += 1)}`;
      })(),
      header,
      append: header,
      egress: () => [],
    },
  );
  expect(a.ok).toBe(true);
  const facts = { mode: "interactive", channel: true, principal: "p-1", writableRoots: [w.ws] };
  const run = await a.value.admit({ runId: "run-t82a", facts, placements: admitted, backend });
  expect(run.ok, JSON.stringify(run.error ?? null)).toBe(true);
  const c = compileAuthority(run.value.view(), { placements, roots });
  expect(c.ok).toBe(true);
  return c.value.placements[0].profile;
}

/** The core's handle over an admission of `profile`, or the admission's refusal. */
async function handleFor(backend, profile) {
  const sandbox = createSandbox(
    { run: RUN },
    { record: async () => REF, macos: backend, platform: () => macosFacts(), guard: spawnGuard() },
  );
  const admission = await sandbox.admit(profile);
  return "kind" in admission ? admission : sandbox.handle(admission, { fence: FENCE });
}

/** T82's client over the core's handle: the composition's binding, which stamps the authorization on each start and keeps what each start was asked. */
function client(handle) {
  const starts = [];
  const drafts = [];
  const frames = [];
  const exec = {
    start: (command, request, options) => (
      starts.push({ command, request }),
      handle.interactive.start(command, { ...request, authorization: AUTHORIZATION }, options)
    ),
  };
  const deps = {
    placement: {
      exec,
      fence: FENCE,
      stop: "hard",
      lifetimeMs: 60_000,
      protectedRoots: [w.roots.heniochos.keystore, w.roots.heniochos.custody, w.roots.admission],
    },
    cache: createListCache(),
    content: async () => ({ digest: H("0") }),
    record: async (d) => void drafts.push(d),
    now: () => 1_000,
    tap: (direction, message) => void frames.push({ direction, message }),
  };
  return { deps, starts, drafts, frames };
}
const config = (path, env = { STUB_MODE: "sandboxed" }) => ({
  id: "box",
  transport: { kind: "stdio", command: NODE, args: [path], env },
});
const within = (path, root) => path === root || path.startsWith(`${root}/`);

describe("a stdio MCP server under the real macOS backend (T82 AC5's real-sandbox clauses, moved)", () => {
  it("runs the stub under the compiled mcp-stdio profile: allowlisted names only, every credential and the keystore refused, no network, and no key material on the wire", async () => {
    const { backend } = realBackend();
    const profile = await compiled(backend, [w.ws, NODE_ROOT]);
    const handle = await handleFor(backend, profile);
    expect(handle.kind, handle.code).toBeUndefined();
    const files = [
      ...HOME_SECRETS.map((f) => [`home/${f}`, w.at("home", f)]),
      ...WORKSPACE_SECRETS.map((f) => [`workspace/${f}`, w.at("ws", f)]),
      ["keystore", w.keystore],
    ];
    const c = client(handle);
    const connection = await connectServer(config(stub(files)), c.deps);
    expect(connection.kind, JSON.stringify(connection.refusal ?? null)).toBe("connected");
    expect([connection.era, connection.revision]).toEqual(["legacy", "2025-11-25"]);
    const report = connection.source().tools[0];
    const result = await connection.execute(
      {
        tool: { definition: report, effect: report.effect },
        args: {},
        timeoutMs: 30_000,
        effect: { class: "irreversible" },
      },
      {},
    );
    expect(result.kind).toBe("result");
    const seen = JSON.parse(result.content[0].text);
    // macOS adds its text-encoding variable to every process it launches; it is no ambient credential.
    expect(seen.env.filter((n) => n !== "__CF_USER_TEXT_ENCODING")).toEqual(["STUB_MODE"]);
    expect(Object.entries(seen.files).filter(([, o]) => o === "read")).toEqual([]);
    expect(Object.keys(seen.files)).toHaveLength(files.length);
    expect(seen.net).not.toBe("connected");
    expect(listener.accepted).toHaveLength(0);
    // The keystore path is in no allow rule, environment or argv of the server.
    const allows = [...(profile.fs.read?.allow ?? []), ...(profile.fs.write?.allow ?? [])];
    expect(allows.filter((r) => within(w.keystore, r.path))).toEqual([]);
    const asked = JSON.stringify(c.starts);
    for (const needle of [w.keystore, w.roots.heniochos.keystore, BOUND, ...w.values]) {
      expect(asked.includes(needle), "a start's argv or environment").toBe(false);
      expect(JSON.stringify(c.frames).includes(needle), "the stdio transcript").toBe(false);
    }
    expect(c.frames.some((f) => f.direction === "out")).toBe(true);
    await connection.close();
    expect(groups().length).toBeGreaterThan(0);
    for (const g of groups()) {
      expect(alive(g), `group ${g}`).toBe(false);
    }
  }, 60_000);

  it("refuses a start whose allowlist holds the bound secret at the real backend, with nothing started", async () => {
    const { backend } = realBackend();
    const handle = await handleFor(backend, await compiled(backend, [w.ws, NODE_ROOT]));
    const c = client(handle);
    const refused = await connectServer(config(stub([]), { STUB_MODE: BOUND }), c.deps);
    expect([refused.kind, refused.refusal?.code]).toEqual(["refused", "secret_in_environment"]);
    expect(c.drafts.map((d) => [d.kind, d.payload.code])).toEqual([
      ["tools.mcp.refused", "secret_in_environment"],
    ]);
    expect(JSON.stringify([refused, c.drafts])).not.toContain(BOUND);
    expect(groups()).toEqual([]);
  });

  it("refuses a profile the backend cannot enforce at admission, by its probe under that profile: no handle, no starting row, no process", async () => {
    const { backend } = realBackend();
    // The world's root is a read root here, and the backend's state and admission roots are inside it.
    const profile = await compiled(backend, [w.dir]);
    const probe = await backend.probe(profile);
    expect([probe.level, probe.facts.probe]).toEqual(["none", "profile-refused-config_invalid"]);
    const refused = await handleFor(backend, profile);
    expect([refused.kind, refused.code]).toEqual(["refused", "enforcement_unavailable"]);
    expect(new FenceRegistry(join(w.roots.state, "fence")).read(RUN)).toEqual([]);
    expect(children()).toEqual([]);
  }, 60_000);

  it("returns the real backend's helper re-check refusal through T82's client, and nothing starts", async () => {
    const { backend, helper } = realBackend();
    const handle = await handleFor(backend, await compiled(backend, [w.ws, NODE_ROOT]));
    expect(handle.kind).toBeUndefined();
    Object.assign(helper, { state: "missing", reason: "the fixture helper is absent" });
    const c = client(handle);
    const refused = await connectServer(config(stub([])), c.deps);
    expect([refused.kind, refused.refusal?.code]).toEqual(["refused", "enforcement_unavailable"]);
    expect(c.starts).toHaveLength(1);
    expect(c.drafts.map((d) => [d.kind, d.payload.code])).toEqual([
      ["tools.mcp.refused", "enforcement_unavailable"],
    ]);
    expect(new FenceRegistry(join(w.roots.state, "fence")).read(RUN)).toEqual([]);
    expect(children()).toEqual([]);
  });
});
