// T82c AC4 (REQ-KRN-405; ADR-274): a hand-rolled loop over the tools part and its MCP client, from
// packed tarballs, offline. `contracts`, `tools` and `tools-mcp` are packed with packAll's pnpm under a
// temporary HOME and extracted into a fresh box, and each third-party closure root is linked by its
// realpath from the worktree's install (`typebox`, `@modelcontextprotocol/client`), with no installer
// run, so nothing is fetched (T72's and T74's form). The loop runs the registry, the surface compiler,
// intake, a built-in over an ExecHandle stand-in and T82's client over the kit's in-memory session,
// with no kernel or compose loaded. The closure is the lock's, name and version; with the client left
// out the loop cannot load it; and the worktree's stores, caches and node_modules are unchanged.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
} from "node:fs";
import { rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import YAML from "yaml";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { pnpmBin } from "../pack/harness.mjs";
import { tempDir } from "./helpers.mjs";

const PACKED = ["contracts", "tools", "tools-mcp"];
/** Each closure root, linked from the package that declares it. */
const ROOTS = [
  ["typebox", "packages/contracts"],
  ["@modelcontextprotocol/client", "packages/tools-mcp"],
];
/** What the loop may never touch: the worktree's stores, caches and installed trees. */
const WATCHED = [
  ".pnpm-store",
  ".pnpm-cache",
  ".npm-cache",
  "node_modules",
  "node_modules/.pnpm",
  ...PACKED.map((p) => `packages/${p}/node_modules`),
];
const snapshot = () =>
  WATCHED.map((d) => {
    const at = join(REPO_ROOT, d);
    return existsSync(at) ? `${d} ${statSync(at).mtimeMs} ${readdirSync(at).sort().join(",")}` : d;
  });

/** The package directory `name` resolves to from `from`, by Node's node_modules walk, as a realpath. */
function resolveFrom(from, name) {
  for (let dir = from; dir !== dirname(dir); dir = dirname(dir)) {
    const at = join(dir, "node_modules", name);
    if (!dir.endsWith("/node_modules") && existsSync(join(at, "package.json"))) {
      return realpathSync(at);
    }
  }
  return null;
}
/** Every `name@version` of the runtime closure under `roots`, with each one the lock does not resolve. */
function closureIssues(roots, lockKeys) {
  const seen = new Map();
  const issues = [];
  const stack = [...roots];
  while (stack.length) {
    const dir = stack.pop();
    const m = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const key = `${m.name}@${m.version}`;
    if (seen.has(key)) {
      continue;
    }
    seen.set(key, dir);
    if (!lockKeys.has(key)) {
      issues.push(`not-in-lock ${key}`);
    }
    for (const dep of Object.keys(m.dependencies ?? {})) {
      const at = resolveFrom(dir, dep);
      if (at) {
        stack.push(at);
      } else {
        issues.push(`unresolved ${dep} from ${key}`);
      }
    }
  }
  return { closure: [...seen.keys()].sort(), issues };
}

/** The hand-rolled loop the box runs: only the three installed parts and the kit's stand-ins. */
const LOOP = `import { registerHooks } from "node:module";
const loaded = [];
registerHooks({ load: (url, context, next) => (loaded.push(url), next(url, context)) });
const { codingTools, compileSurface, createToolRegistry, dispatch, intake } = await import("@heniochos/tools");
const { checkConfig, connectServer, createListCache } = await import("@heniochos/tools-mcp");
const { CAPS, memoryContent, memoryServer } = await import("./memory.ts");
const echo = { name: "echo", description: "echoes", inputSchema: { type: "object", properties: { q: { type: "string" } } } };
const server = memoryServer({ initialize: "2025-11-25", tools: [echo] });
const content = memoryContent();
const recorded = [];
const fence = { holder: "holder-1", generation: 1 };
const config = { id: "memory", transport: { kind: "stdio", command: "/fake/bin/mcp-memory", args: [] } };
const checked = checkConfig(config);
const placement = { exec: server.exec, fence, stop: "hard", lifetimeMs: 60000, protectedRoots: [] };
const connection = await connectServer(checked.value, { placement, cache: createListCache(), content: content.put, record: async (d) => void recorded.push(d.kind), now: () => 1000 });
const ran = [];
const completion = { exit: { kind: "code", code: 0 }, ms: 1, environment: { placement: "pl", exposures: [], names: [], credentialNames: [] } };
const execHandle = { exec: async (command) => (ran.push(command.argv), { kind: "completed", completion, stdout: new Response("hello\\n").body, stderr: new Response("").body }) };
const permit = { verdict: "permit", authorization: { id: "auth-loop" } };
const unused = async () => { throw new Error("the loop spills nothing"); };
const spill = { store: unused, bind: unused, read: unused };
const coding = codingTools({ root: "/work", fence, environment: { PATH: "/usr/bin:/bin" } }, { spill });
const shell = await coding.run({ tool: "shell", args: { argv: ["echo", "hello"] } }, { exec: execHandle, authorization: permit.authorization });
const registry = createToolRegistry([coding.source, connection.source()]).value;
const surface = compileSurface({ registry, toolset: "all", profileRules: [], capabilities: CAPS, hydrated: [], config: {} }).value;
const name = surface.tools.find((t) => t.tool === "mcp:memory:echo").surfaceName;
const [call] = await intake([{ type: "tool_call", call: "c1", name, argumentsJson: '{"q":"hello"}', parsed: { q: "hello" } }], { registry, surface, model: "loop-model" });
const record = await dispatch(call, {
  decide: { decide: async () => permit },
  context: async () => ({}),
  refs: async () => ({ effect: { run: { run: "run-loop" }, ordinal: 1 }, args: await content.put({ q: "hello" }), mediation: { origin: "native" } }),
  approve: async () => "cancelled",
  reject: async () => undefined,
  effects: { begin: async () => undefined, settle: async () => undefined },
  execute: connection.execute,
  content: content.put,
});
await connection.close();
const parts = [...new Set(loaded.flatMap((u) => /\\/@heniochos\\/([a-z-]+)\\//.exec(u)?.[1] ?? []))].sort();
process.stdout.write(JSON.stringify({ shell: shell.kind, ran, outcome: record.outcome.kind, answer: content.get(record.outcome.result?.content), recorded, parts }));
`;

describe("the tools part and its MCP client from packed tarballs, offline (T82c AC4)", () => {
  it("installs the packed set and the lock's closure into a fresh box with nothing fetched, and the loop completes one MCP call with no kernel or compose", () => {
    const before = snapshot();
    const box = tempDir();
    const consumer = join(box, "consumer");
    const env = {
      PATH: [dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
      HOME: join(box, "home"),
      XDG_CONFIG_HOME: join(box, "home", "config"),
      XDG_CACHE_HOME: join(box, "home", "cache"),
      npm_config_update_notifier: "false",
      // The system tar adds `._*` members for provenance-tagged files otherwise (ADR-259).
      COPYFILE_DISABLE: "1",
    };
    mkdirSync(env.HOME, { recursive: true });
    for (const name of PACKED) {
      const out = join(box, "packs", name);
      mkdirSync(out, { recursive: true });
      const pack = run(process.execPath, [pnpmBin(), "pack", "--pack-destination", out], {
        cwd: join(REPO_ROOT, "packages", name),
        env,
      });
      expect(pack.status, `pack ${name}`).toBe(0);
      const tgz = readdirSync(out).find((f) => f.endsWith(".tgz"));
      const into = join(consumer, "node_modules", "@heniochos", name);
      mkdirSync(into, { recursive: true });
      const tar = ["-xzf", join(out, tgz), "-C", into, "--strip-components=1"];
      expect(run("/usr/bin/tar", tar, { env }).status, `extract ${name}`).toBe(0);
    }
    const roots = ROOTS.map(([name, from]) => {
      const real = realpathSync(join(REPO_ROOT, from, "node_modules", name));
      const link = join(consumer, "node_modules", name);
      mkdirSync(dirname(link), { recursive: true });
      symlinkSync(real, link);
      return real;
    });
    copyFileSync(join(REPO_ROOT, "packages/tools-mcp/test/memory.ts"), join(consumer, "memory.ts"));
    writeFileSync(join(consumer, "loop.mjs"), LOOP);
    const loop = () =>
      run(process.execPath, ["--disable-warning=ExperimentalWarning", "loop.mjs"], {
        cwd: consumer,
        env,
      });

    const lock = YAML.parse(readFileSync(join(REPO_ROOT, "pnpm-lock.yaml"), "utf8"));
    const keys = new Set(Object.keys(lock.packages ?? {}));
    const { closure, issues } = closureIssues(roots, keys);
    expect(issues).toEqual([]);
    expect(closure).toEqual(expect.arrayContaining(["@modelcontextprotocol/client@2.4.0"]));
    const zod = closure.find((k) => k.startsWith("zod@"));
    const drifted = new Set([...keys].filter((k) => k !== zod).concat(`${zod}-other`));
    expect(closureIssues(roots, drifted).issues).toEqual([`not-in-lock ${zod}`]);

    const r = loop();
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      shell: "result",
      ran: [["echo", "hello"]],
      outcome: "ok",
      answer: [{ type: "text", text: '{"q":"hello"}' }],
      recorded: ["tools.mcp.connected"],
      parts: ["contracts", "tools", "tools-mcp"],
    });

    // With the client's closure root left out, the loop cannot load it.
    rmSync(join(consumer, "node_modules", "@modelcontextprotocol"), { recursive: true });
    const missing = loop();
    expect(missing.status).not.toBe(0);
    expect(missing.stderr).toMatch(/Cannot find package '@modelcontextprotocol\/client'/u);
    expect(snapshot()).toEqual(before);
  }, 120_000);
});
