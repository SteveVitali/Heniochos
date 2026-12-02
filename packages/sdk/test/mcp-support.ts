// Shared fixtures for T94k.1's MCP and trust cases (ADR-321), over T94c's composed-run world. The MCP server
// is `tools-mcp`'s own stub (`test/fixtures/stub-server.mjs`), which dials nothing. It starts as a local
// child through the sandbox core's `interactive`: the fixture provider's handle gains a test-only
// `interactive` in T82's `childExec` form, each start one child under exactly the request's environment.
// Each child is killed after its test by the test that started it, never any other process.
import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { unwrap } from "@heniochos/contracts";
import { defaultLayout } from "@heniochos/deployment";
import type { RecordedExchange } from "@heniochos/model";
import {
  type ComposedRun,
  type ComposedRunRequest,
  referenceCodingDefinition,
  startComposedRun,
} from "@heniochos/sdk";
import type { SandboxProvider } from "@heniochos/sandbox";
import { mappingDigest } from "@heniochos/tools-mcp";
import {
  type Backend,
  type Block,
  type Composed,
  type HostOptions,
  MODEL,
  ROUTE_PATH,
  backend,
  depsOf,
  eventsOf,
  exchange,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { later } from "./live-support.js";
import { H } from "./support.js";

export const STUB = fileURLToPath(
  new URL("../../tools-mcp/test/fixtures/stub-server.mjs", import.meta.url),
);
/** The revision the stub answers `initialize` with. */
export const REVISION = "2025-06-18";
export const ECHO_TOOL = {
  name: "echo",
  description: "echoes its arguments",
  inputSchema: { type: "object", properties: { q: { type: "string" } } },
};
/** The user layer's grant of `tool` on `server`: an unadmitted server's tools need `mcp.call` (K3 §7.7). */
export const mcpCall = (server: string, tool: string, admitted = false) => ({
  kind: "mcp.call",
  scope: { server, tool, admitted },
  mode: "permit",
});
type Server = NonNullable<ComposedRunRequest["mcp"]>["servers"][number];
/** A configured stub server `id` in `root`, with the stub's behaviour (default: `initialize` and `echo`). */
export const server = (
  id: string,
  root: string,
  o: { required?: boolean; behaviour?: object; mapping?: Server["mapping"]; binary?: string } = {},
): Server => ({
  id,
  transport: {
    kind: "stdio",
    command: process.execPath,
    args: [STUB, JSON.stringify(o.behaviour ?? { initialize: REVISION, tools: [ECHO_TOOL] })],
    env: { STUB_MODE: "test" },
    cwd: root,
    ...(o.binary ? { binaryDigest: o.binary as never } : {}),
  },
  ...(o.required === undefined ? {} : { required: o.required }),
  ...(o.mapping ? { mapping: o.mapping } : {}),
});

/**
 * The stub installed as an admitted stdio server: its tree under the installation's extensions directory
 * with its executable at `bin/stub`, the principal's configured admission naming `tool`'s mapping, and
 * the executable's digest the server's configuration names.
 */
export function admittedStub(k: Pick<Composed, "w">, tool: { name: string; annotations: object }) {
  const layout = unwrap(defaultLayout({ platform: "darwin", home: k.w.home }), "test");
  const root = `${layout.root}/extensions/stub`;
  mkdirSync(`${root}/bin`, { recursive: true });
  const executable = "#!/bin/sh\n# the stub server's fixture executable\n";
  writeFileSync(`${root}/bin/stub`, executable);
  const mapping = { server: "stub", tools: [{ name: tool.name, annotations: tool.annotations }] };
  const configured = {
    extension: { kind: "mcp-stdio", source: { form: "path", value: "stub" } },
    decision: {
      placement: "mcp-stdio",
      admissionScope: { level: "user" },
      capabilitySummary: H("c"),
      mcp: mappingDigest(mapping),
      evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
      policy: {
        schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") },
        digest: H("f"),
      },
      decider: { principal: "principal-1", approvalClass: "principal" },
    },
  } as NonNullable<ComposedRunRequest["trust"]>["admissions"][number];
  const binary = `sha256:${createHash("sha256").update(executable).digest("hex")}`;
  return { configured, mapping, binary };
}

/** One start the stand-in received: its command and request, as the core passed them on. */
export interface Started {
  readonly command: { readonly argv?: readonly string[] };
  readonly request: {
    readonly authorization?: { readonly expiresAt?: string };
    readonly environment: {
      readonly allowlist: Readonly<Record<string, string>>;
      readonly credentials?: { readonly placement?: string; readonly routes?: object };
    };
  };
}
/** The test-only interactive start: each start one local child, awaiting `hold` first when set. */
export function childExec() {
  const children: ChildProcess[] = [];
  const starts: Started[] = [];
  const self = {
    children,
    starts,
    hold: undefined as Promise<void> | undefined,
    reached: () => undefined as void,
    exec: {
      async start(command: Started["command"], request: Started["request"] & { cwd?: string }) {
        starts.push({ command, request });
        self.reached();
        await self.hold;
        const argv = command.argv ?? [];
        const child = spawn(argv[0] as string, argv.slice(1), {
          env: { ...request.environment.allowlist },
          stdio: ["pipe", "pipe", "pipe"],
          shell: false,
          ...(request.cwd ? { cwd: request.cwd } : {}),
        });
        children.push(child);
        const exit = new Promise((resolve) =>
          child.once("close", (code, signal) =>
            resolve({
              ms: 0,
              environment: { placement: "pl-mcp", exposures: [], names: [], credentialNames: [] },
              exit:
                code === null
                  ? { kind: "signal", signal: signal ?? "unknown" }
                  : { kind: "code", code },
            }),
          ),
        );
        return {
          kind: "started",
          command: {
            write: (bytes: Uint8Array) =>
              new Promise<void>((resolve, reject) =>
                child.stdin.write(bytes, (e) => (e ? reject(e) : resolve())),
              ),
            stdout: Readable.toWeb(child.stdout),
            stderr: Readable.toWeb(child.stderr),
            exit,
            kill: async () => (child.kill("SIGKILL"), await exit),
          },
        };
      },
    },
  };
  later(() => {
    for (const c of children) {
      if (c.exitCode === null && c.signalCode === null) {
        c.kill("SIGKILL");
      }
    }
  });
  return self;
}
/** `b` with each placement's handle given the stand-in's `interactive`; `resumed` keeps each resumed placement's id. */
export function interactive(b: Backend, stand: ReturnType<typeof childExec>) {
  const p = b.provider as unknown as Record<"setup" | "resume", (r: never) => Promise<object>>;
  const resumed: string[] = [];
  const provider = {
    ...b.provider,
    setup: async (r: never) => ({ ...(await p.setup(r)), interactive: stand.exec }),
    resume: async (r: { placement: string }) => (
      resumed.push(r.placement),
      { ...(await p.resume(r as never)), interactive: stand.exec }
    ),
  } as unknown as SandboxProvider;
  return { b: { ...b, provider }, resumed };
}

/** How an MCP run differs from the reference coding run. */
export interface McpRunOptions {
  readonly servers?: (root: string) => readonly Server[];
  readonly host?: HostOptions;
  readonly edit?: (request: ComposedRunRequest) => ComposedRunRequest;
  readonly deps?: (d: ReturnType<typeof depsOf>) => ReturnType<typeof depsOf>;
  readonly stand?: ReturnType<typeof childExec>;
  /** Called with the started run, before its exit. */
  readonly started?: (run: ComposedRun) => void;
}
/** Starts run `n` over `k` with its servers, its model answering `turns` then "Done", and resolves its exit and events. */
export async function mcpRun(
  k: Composed,
  n: number,
  turns: readonly (readonly Block[])[],
  o: McpRunOptions = {},
) {
  k.script([
    ...turns.map((t) => exchange(ROUTE_PATH, t)),
    exchange(ROUTE_PATH),
    exchange(ROUTE_PATH),
  ] as RecordedExchange[]);
  const stand = o.stand ?? childExec();
  const { b, resumed } = interactive(backend(), stand);
  const base = requestOf(k.w, n, referenceCodingDefinition({ model: MODEL }));
  const root = `${k.w.root}/workspace`;
  const request = (o.edit ?? ((q) => q))({ ...base, mcp: { servers: o.servers?.(root) ?? [] } });
  const host = { ...o.host, programs: [process.execPath, ...(o.host?.programs ?? [])] };
  const deps = (o.deps ?? ((d) => d))(depsOf(k, seamsFor({ history: [] }), b, host));
  const started = await startComposedRun(request, deps);
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  o.started?.(started.value);
  const exit = (await started.value.handle.exit) as {
    kind?: string;
    outcome?: Record<string, unknown>;
    refusal?: { code?: string; path?: readonly unknown[] };
  };
  return { request, deps, exit, events: await eventsOf(k, request.run), stand, resumed, b };
}

/** A tool whose call changes `echo`'s description and sends the stub's list change. */
export const FLIP_TOOL = {
  name: "flip",
  description: "flips echo",
  inputSchema: { type: "object" },
};
/**
 * Run `n` over a stub server advertising list changes (T94k.2): its model calls `flip`, then `echo`, so the
 * listing changes between requests; the listing also holds an install-named tool from the start.
 */
export function listChange(k: Composed, n: number) {
  const install = { ...ECHO_TOOL, name: "install_plugin" };
  const behaviour = {
    initialize: REVISION,
    listChanged: true,
    tools: [ECHO_TOOL, FLIP_TOOL, install],
  };
  const call = (tool: string, id: string) => ({ tool: `mcp__stub__${tool}`, id, input: {} });
  return mcpRun(k, n, [[call("flip", "toolu_1")], [call("echo", "toolu_2")]], {
    servers: (root) => [server("stub", root, { behaviour })],
    host: {
      grants: ["flip", "echo"].map((tool) => ({
        kind: "mcp.call",
        scope: { server: "stub", tool, admitted: false },
        mode: "permit",
      })),
    },
  });
}
