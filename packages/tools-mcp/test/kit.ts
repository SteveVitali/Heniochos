// The tools part's conformance kit, its tools-mcp module (SD-048; ADR-101; T82c, ADR-274; REQ-KRN-405).
// It lives in the satellite because `tools` never depends on `tools-mcp` (package-graph.csv row 26),
// as the model part's kit lives in `model-aisdk`. S2 checks the construction as a plain library and
// adopts the client on the bare loop (adopter.ts), with no kernel and no compose. S3 refuses
// construction without a server's id or transport, or without the session seam, and runs the kit's
// own in-memory cases (kit-cases.ts). S4 shows each configuration key takes effect. The construction
// never loads the client library; the connect runs at adoption and in S3 (T82c worker ruling 1).
import type { JsonObject, JsonValue } from "@heniochos/contracts";
import type { KnobCase, LimitCase, LoopFixture, StandaloneKit } from "@heniochos/testkit";
import { classifyCall, createToolRegistry } from "@heniochos/tools";
import {
  type McpConnection,
  type McpServerConfig,
  mappingDigest,
  mcpToolbox,
} from "@heniochos/tools-mcp";
import { ECHO, adopt, prepareCall } from "./adopter.js";
import { CONFIG, type KitDeps, clientDeps, construct, kitDeps } from "./construct.js";
import { MCP_CASES } from "./kit-cases.js";
import { type MemoryBehaviour, type MemoryServer, memoryServer } from "./memory.js";

const BEHAVIOUR: MemoryBehaviour = { initialize: "2025-11-25", tools: [ECHO] };
const READ = { ...ECHO, name: "read", annotations: { readOnlyHint: true } };
const STDIO = CONFIG.transport as Extract<McpServerConfig["transport"], { kind: "stdio" }>;

/** The mapping the `mapping` knob's admission record admits: its second value. */
const ADMITTED = { server: "memory", tools: [{ name: "read", annotations: READ.annotations }] };

/** Connects `CONFIG` with `over` over a fresh server (`setup`'s behaviour and deps), runs `look`, and closes it. */
async function withKey<T>(
  ctx: LoopFixture,
  over: Partial<McpServerConfig>,
  look: (c: McpConnection, server: MemoryServer) => Promise<T> | T,
  setup: { readonly behaviour?: MemoryBehaviour; readonly extra?: Partial<KitDeps> } = {},
): Promise<T | string> {
  const server = memoryServer(setup.behaviour ?? BEHAVIOUR);
  const { deps } = kitDeps(ctx.seams, server);
  const connected = await construct({ ...CONFIG, ...over }, { ...deps, ...setup.extra }).connect();
  if (connected.kind !== "connected") {
    return connected.refusal.code;
  }
  try {
    return await look(connected, server);
  } finally {
    await connected.close();
  }
}
const initializeParams = (server: MemoryServer): JsonValue =>
  (server.frames.find((f) => f.message.method === "initialize")?.message.params ??
    null) as JsonValue;

/** S4: each configuration key takes effect, observed through the construction under test. */
const KNOBS: readonly KnobCase[] = [
  {
    name: "id",
    values: ["memory", "other"],
    observe: (ctx, id) => withKey(ctx, { id: id as string }, (c) => c.source().tools[0]?.id ?? ""),
  },
  {
    name: "transport",
    values: [STDIO as unknown as JsonObject, { ...STDIO, args: ["--alternate"] }],
    observe: (ctx, transport) =>
      withKey(ctx, { transport: transport as never }, (_c, s) => s.starts[0]?.command as never),
  },
  {
    name: "protocol",
    values: ["auto", "legacy"],
    observe: (ctx, protocol) =>
      withKey(ctx, { protocol: protocol as never }, (c) => `${c.era} ${c.revision}`, {
        behaviour: { ...BEHAVIOUR, discover: ["2026-07-28"] },
      }),
  },
  {
    name: "required",
    values: [false, true],
    async observe(ctx, required) {
      const server = memoryServer(BEHAVIOUR, { kind: "refused", code: "x", reason: "refused" });
      const deps = clientDeps({ ...kitDeps(ctx.seams, server).deps, exec: server.exec });
      return (await mcpToolbox([{ ...CONFIG, required: required as boolean }], deps)).kind;
    },
  },
  {
    name: "roots",
    values: [[], ["/work/repo"]],
    observe: (ctx, roots) =>
      withKey(ctx, { protocol: "legacy", roots: roots as string[] }, (_c, s) =>
        initializeParams(s),
      ),
  },
  {
    name: "credentialIdentity",
    values: ["alice", "bob"],
    async observe(ctx, identity) {
      const server = memoryServer(BEHAVIOUR);
      const { deps } = kitDeps(ctx.seams, server);
      for (const credentialIdentity of ["alice", identity as string]) {
        const c = await construct({ ...CONFIG, credentialIdentity }, deps).connect();
        await (c.kind === "connected" ? c.close() : undefined);
      }
      return server.calls.get("list") ?? 0;
    },
  },
  {
    name: "timeouts",
    values: [
      { connectMs: 30_000, callMs: 120_000 },
      { connectMs: 30_000, callMs: 5_000 },
    ],
    observe: (ctx, timeouts) =>
      withKey(ctx, { timeouts: timeouts as never }, (c) => {
        const bound = c.source().tools[0]?.execution.timeoutMs;
        return bound ? { ...bound } : null;
      }),
  },
  {
    name: "mapping",
    values: [{ server: "memory", tools: [] }, ADMITTED],
    observe: (ctx, mapping) => {
      const record = { state: "admitted", admission: "adm-1", mcp: mappingDigest(ADMITTED) };
      const transport = { ...STDIO, binaryDigest: `sha256:${"b".repeat(64)}` };
      const admissions = { current: async () => record as never };
      return withKey(
        ctx,
        { mapping: mapping as never, transport: transport as never },
        (c) => {
          const registry = createToolRegistry([c.source()]);
          const read = registry.ok ? registry.value.tools[0] : undefined;
          return read ? classifyCall(read, {}).class : "unlisted";
        },
        { behaviour: { ...BEHAVIOUR, tools: [READ] }, extra: { admissions } },
      );
    },
  },
];
/** S4: the numeric bounds, each tripping below its boundary and holding at and above it. */
const LIMITS: readonly LimitCase[] = [
  {
    // The list cache's time to live, against an injected clock five seconds on.
    name: "listTtlMs",
    boundary: 5_001,
    async fires(ctx, listTtlMs) {
      const server = memoryServer(BEHAVIOUR);
      const kit = kitDeps(ctx.seams, server);
      const c = await construct({ ...CONFIG, listTtlMs }, kit.deps).connect();
      kit.advance(5_000);
      const isStale = c.kind === "connected" && c.stale();
      await (c.kind === "connected" ? c.close() : undefined);
      return isStale;
    },
  },
  {
    // A call that asks for five seconds is cut to the configured call bound below it.
    name: "timeouts.callMs",
    boundary: 5_000,
    fires: async (ctx, callMs) =>
      (await withKey(ctx, { timeouts: { callMs } }, async (c) => {
        const call = await prepareCall(c, { name: ECHO.name, args: { q: "x", timeoutMs: 5_000 } });
        return call.valid && call.timeoutMs < 5_000;
      })) === true,
  },
];

/** The tools part's conformance kit, its tools-mcp module, at C0. */
export const kit: StandaloneKit<McpServerConfig, KitDeps> = {
  part: "tools",
  tier: "C0",
  config: CONFIG,
  deps: (seams) => kitDeps(seams, memoryServer(BEHAVIOUR)).deps,
  construct,
  required: { config: ["id", "transport"], seams: ["exec"] },
  adopt: (seams) => adopt(seams),
  scenarios: MCP_CASES,
  knobs: KNOBS,
  limits: LIMITS,
};
