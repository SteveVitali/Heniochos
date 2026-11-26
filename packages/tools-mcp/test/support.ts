// Test support for tools-mcp (T82). `childExec` is the test-only stand-in for the placement's
// `InteractiveExec` seam: it starts a stub server as a child process with exactly the request's
// environment (the allowlist, then the credential routes' names) and records every request, so a test
// sees what a sandbox backend would be asked to start. It is never shipped in `src`; T82a's macOS
// backend implements the seam itself. Every child is killed and every temporary directory removed at
// teardown.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import type { ContentRef, JsonObject, JsonValue, Refusal } from "@heniochos/contracts";
import type {
  Command,
  ExecCompletion,
  ExecRequest,
  InteractiveExec,
} from "@heniochos/contracts/compute";
import type { ModelCapabilities } from "@heniochos/contracts/model";
import type { EventDraft } from "@heniochos/contracts/run";
import { classifyCall, createToolRegistry } from "@heniochos/tools";
import {
  type McpClientDeps,
  type McpConnection,
  type McpPlacement,
  type McpServerConfig,
  createListCache,
} from "@heniochos/tools-mcp";
import type { JSONRPCMessage } from "@modelcontextprotocol/client";
import { afterEach } from "vitest";

export const STUB = fileURLToPath(new URL("./fixtures/stub-server.mjs", import.meta.url));
const children = new Set<ChildProcess>();
const dirs: string[] = [];
afterEach(() => {
  for (const c of children) {
    c.kill("SIGKILL");
  }
  children.clear();
  for (const d of dirs.splice(0)) {
    rmSync(d, { recursive: true, force: true });
  }
});
export function tempDir(): string {
  const d = mkdtempSync(join(tmpdir(), "tools-mcp-"));
  dirs.push(d);
  return d;
}

/** The interactive stand-in: each `start` is one child process, refused instead when `refusal` is set. */
export function childExec(refusal?: Refusal) {
  const started: { command: Command; request: ExecRequest }[] = [];
  const exec: InteractiveExec = {
    async start(command, request) {
      started.push({ command, request });
      if (refusal) {
        return refusal;
      }
      const argv = command.kind === "argv" ? command.argv : ["/bin/sh", "-c", command.script];
      const env = {
        ...request.environment.allowlist,
        ...(request.environment.credentials?.env ?? {}),
      };
      const t0 = performance.now();
      const child = spawn(argv[0] as string, argv.slice(1), {
        env,
        stdio: ["pipe", "pipe", "pipe"],
        shell: false,
        ...(request.cwd ? { cwd: request.cwd } : {}),
      });
      children.add(child);
      const exit = new Promise<ExecCompletion>((resolve) =>
        child.once("close", (code, signal) => {
          children.delete(child);
          resolve({
            ms: Math.round(performance.now() - t0),
            environment: {
              placement: "pl-mcp" as never,
              exposures: [],
              names: Object.keys(request.environment.allowlist).sort(),
              credentialNames: Object.keys(request.environment.credentials?.env ?? {}).sort(),
            },
            exit:
              code === null
                ? { kind: "signal", signal: signal ?? "unknown" }
                : { kind: "code", code },
          });
        }),
      );
      return {
        kind: "started",
        command: {
          write: (bytes) =>
            new Promise<void>((resolve, reject) =>
              child.stdin.write(bytes, (e) => (e ? reject(e) : resolve())),
            ),
          stdout: Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>,
          stderr: Readable.toWeb(child.stderr) as ReadableStream<Uint8Array>,
          exit,
          kill: async () => {
            child.kill("SIGKILL");
            await exit;
          },
        },
      };
    },
  };
  return { exec, started };
}

/** A stdio stub server's configuration. */
export function stub(
  id: string,
  behaviour: JsonValue,
  over: Partial<McpServerConfig> = {},
  env: Record<string, string> = { STUB_MODE: "test" },
): McpServerConfig {
  return {
    id,
    transport: {
      kind: "stdio",
      command: process.execPath,
      args: [STUB, JSON.stringify(behaviour)],
      env,
    },
    ...over,
  };
}

export const FENCE = { holder: "holder-mcp", generation: 1 } as never;
/** A client's world: the stand-in, a placement, a recorder, a content store, a clock and the transcript. */
export function world(over: Partial<McpPlacement> = {}, refusal?: Refusal) {
  const child = childExec(refusal);
  const drafts: EventDraft[] = [];
  const contents: JsonValue[] = [];
  const frames: { direction: "in" | "out"; message: JSONRPCMessage }[] = [];
  let clock = 1_000;
  const placement: McpPlacement = {
    exec: child.exec,
    fence: FENCE,
    stop: "hard",
    lifetimeMs: 60_000,
    protectedRoots: ["/fake/keystore", "/fake/custody"],
    ...over,
  };
  const deps: McpClientDeps = {
    placement,
    cache: createListCache(),
    content: async (v) => {
      contents.push(v);
      return {
        digest: `sha256:${String(contents.length).padStart(64, "0")}`,
      } as unknown as ContentRef;
    },
    record: async (d) => void drafts.push(d),
    now: () => clock,
    tap: (direction, message) => void frames.push({ direction, message }),
  };
  return {
    deps,
    child,
    drafts,
    frames,
    advance: (ms: number) => void (clock += ms),
    kinds: () => drafts.map((d) => d.kind),
    payload: (kind: string) =>
      drafts.findLast((d) => d.kind === kind)?.payload as Record<string, unknown>,
    methods: (direction: "in" | "out" = "out") =>
      frames
        .filter((f) => f.direction === direction)
        .map((f) => (f.message as { method?: string }).method)
        .filter((m): m is string => m !== undefined),
  };
}

/** A listed tool, with optional annotations and input schema. */
export const tool = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  description: `the ${name} tool`,
  inputSchema: { type: "object", properties: { q: { type: "string" } } },
  ...extra,
});

/** A model capability record that declares tools (the tools part's test fixture, test-only). */
export const CAPS = {
  model: { endpoint: "anthropic", model: "test-model-alpha" },
  source: { declared: true },
  limits: { contextTokens: 200000, maxOutputTokens: 4096 },
  tools: {
    supported: true,
    parallel: "unknown",
    forcedChoice: true,
    strictSchemas: true,
    deferral: "unknown",
    freeform: false,
    providerTools: [],
  },
  reasoning: { modes: ["off"], continuity: "none", bindsToModel: "unknown" },
  cache: {
    mode: "explicit",
    minPrefixTokens: 1024,
    ttls: ["5m"],
    maxBreakpoints: 4,
    automaticOptIn: false,
  },
  context: { nativeCompaction: "unknown" },
  prompt: { midConversationSystem: "unknown" },
  sampling: { temperature: true, topP: "unknown" },
  usageFields: { cacheRead: true, cacheWrite: true, reasoning: false, cost: "none" },
} as unknown as ModelCapabilities;

/** The connection's registered tool `name`, prepared as intake would hand it to the executor. */
export function prepared(c: McpConnection, name: string, args: JsonObject = {}) {
  const reg = createToolRegistry([c.source()]);
  const t = reg.ok
    ? reg.value.tools.find((x) => x.definition.id === `mcp:${c.server}:${name}`)
    : undefined;
  if (!t) {
    throw new Error(`no tool ${name}`);
  }
  const call = {
    call: "c1",
    surfaceName: `mcp__${c.server}__${name}`,
    model: "test-model-alpha",
    origin: "model",
    depth: 0,
  };
  return {
    ...call,
    valid: true,
    tool: t,
    args,
    effect: classifyCall(t, args),
    requirements: [],
    repairs: [],
    timeoutMs: 30_000,
  } as never;
}
