// The tools-mcp kit's S3 cases (T82c; ADR-274). T82's test files each need a process (a stub server
// through their child-process stand-in, or a fresh Node), so none runs in the kit's child. These cases
// re-check in memory, over the in-memory session and server, a behaviour of each of T82's AC1 to AC4
// and AC6 and of AC5's in-client clauses that needs no process. ADR-274 maps each case to the T82 test
// file whose behaviour it re-checks. Every case records on the fixture's sink, so S3's namespace and
// envelope scan covers the `tools.mcp.*` events.
import { type JsonObject, type JsonValue, refusal } from "@heniochos/contracts";
import type { LoopFixture, Scenario } from "@heniochos/testkit";
import {
  classifyCall,
  classifyConcurrency,
  createToolRegistry,
  mcpCall,
  requirementsFor,
} from "@heniochos/tools";
import {
  type McpConnection,
  type McpRefused,
  type McpServerConfig,
  connectServer,
  mappingDigest,
  mcpToolbox,
} from "@heniochos/tools-mcp";
import { callThrough, ownPort } from "./adopter.js";
import { CONFIG, type KitDeps, PLACEMENT, clientDeps, construct, kitDeps } from "./construct.js";
import { type MemoryBehaviour, type MemoryServer, memoryServer } from "./memory.js";

type Check = { readonly name: string; readonly holds: boolean };
const checks = (table: Readonly<Record<string, boolean>>): readonly Check[] =>
  Object.entries(table).map(([name, holds]) => ({ name, holds }));
const scenario = (id: string, run: (ctx: LoopFixture) => Promise<readonly Check[]>): Scenario => ({
  id,
  run,
});
const tool = (name: string, extra: JsonObject = {}): JsonObject => ({
  name,
  description: `the ${name} tool`,
  inputSchema: { type: "object", properties: { q: { type: "string" } } },
  ...extra,
});
const LEGACY: MemoryBehaviour = { initialize: "2025-11-25", tools: [tool("echo")] };
const BINARY = `sha256:${"b".repeat(64)}`;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const UNTRUSTED = { outputTrust: "untrusted" };

/** Connects `CONFIG` with `over` to a fresh in-memory server, recording on the fixture's sink. */
async function open(
  ctx: LoopFixture,
  behaviour: MemoryBehaviour,
  over: Partial<McpServerConfig> = {},
  extra: Partial<KitDeps> = {},
) {
  const server = memoryServer(behaviour);
  const kit = kitDeps(ctx.seams, server);
  const result = await construct({ ...CONFIG, ...over }, { ...kit.deps, ...extra }).connect();
  return { server, ...kit, result, connection: result.kind === "connected" ? result : undefined };
}
/** The methods the server was sent, in order. */
const methods = (s: MemoryServer): readonly string[] =>
  s.frames.flatMap((f) =>
    f.direction === "in" && typeof f.message.method === "string" ? [f.message.method] : [],
  );
const payload = (drafts: readonly { kind: string; payload: unknown }[], kind: string) =>
  drafts.findLast((d) => d.kind === kind)?.payload as Record<string, unknown> | undefined;
const refusedWith = (r: McpConnection | McpRefused, code: string): boolean =>
  r.kind === "refused" && r.refusal.code === code;
/** The admitted mapping of `name` with `annotations`, and the deps whose reader admits it. */
function admitted(name: string, annotations: JsonObject) {
  const mapping = { server: CONFIG.id, tools: [{ name, annotations }] };
  const record = { state: "admitted", admission: "adm-1", mcp: mappingDigest(mapping) };
  const transport = { ...CONFIG.transport, binaryDigest: BINARY } as McpServerConfig["transport"];
  return {
    over: { mapping, transport } as Partial<McpServerConfig>,
    extra: { admissions: { current: async () => record as never } } as Partial<KitDeps>,
  };
}
/** The text the connection's `name` answered through intake and dispatch, parsed. */
async function answered(o: Awaited<ReturnType<typeof open>>, name: string): Promise<unknown> {
  const c = o.connection as McpConnection;
  const plan = { name, args: { q: "x" }, decide: ownPort(c.server, name), content: o.content.put };
  const record = await callThrough(c, plan);
  const value = record.outcome.kind === "ok" ? o.content.get(record.outcome.result.content) : null;
  const text = (value as { text?: string }[] | null)?.[0]?.text;
  return text === undefined ? record.outcome.kind : (JSON.parse(text) as JsonValue);
}

const NEGOTIATION: readonly Scenario[] = [
  // negotiation.test.ts: the modern probe, the revision on the record and on every MCP tool.
  scenario("tools-mcp/negotiates-the-modern-era", async (ctx) => {
    const o = await open(ctx, { discover: ["2026-07-28"], tools: [tool("echo")] });
    const c = o.connection;
    await c?.close();
    return checks({
      "probes server/discover first": methods(o.server)[0] === "server/discover",
      "sends no initialize": !methods(o.server).includes("initialize"),
      "selects 2026-07-28 on the modern era": c?.era === "modern" && c.revision === "2026-07-28",
      "records the revision": payload(o.drafts, "tools.mcp.connected")?.revision === "2026-07-28",
      "carries it on the tool's version": c?.source().tools[0]?.version === "0.0.0-2026-07-28",
    });
  }),
  // negotiation.test.ts: the initialize fallback, and `protocol: legacy` with no probe.
  scenario("tools-mcp/falls-back-and-pins-legacy", async (ctx) => {
    const old = await open(ctx, { initialize: "2025-06-18", tools: [tool("echo")] });
    const both = { discover: ["2026-07-28"], initialize: "2025-11-25", tools: [tool("echo")] };
    const pinned = await open(ctx, both, { protocol: "legacy" });
    await Promise.all([old.connection?.close(), pinned.connection?.close()]);
    return checks({
      "falls back to initialize": same(methods(old.server).slice(0, 2), [
        "server/discover",
        "initialize",
      ]),
      "on the older revision": old.connection?.revision === "2025-06-18",
      "legacy sends no probe": methods(pinned.server)[0] === "initialize",
      "legacy records legacy": pinned.connection?.era === "legacy",
    });
  }),
  // negotiation.test.ts: no overlap refuses, a required server refuses the run, an optional one drops.
  scenario("tools-mcp/no-common-revision", async (ctx) => {
    const none = { discover: ["2099-01-01"], initialize: "2024-10-07", tools: [] };
    const o = await open(ctx, none);
    const body = payload(o.drafts, "tools.mcp.refused");
    const deps = (s: MemoryServer) => clientDeps({ ...kitDeps(ctx.seams, s).deps, exec: s.exec });
    const required = await mcpToolbox([{ ...CONFIG, required: true }], deps(memoryServer(none)));
    const optional = await mcpToolbox([CONFIG], deps(memoryServer(none)));
    return checks({
      "refuses no_common_revision": refusedWith(o.result, "no_common_revision"),
      "names what the server offered": same(body?.supported, ["2099-01-01", "2024-10-07"]),
      "a required server refuses the run": required.kind === "refused",
      "with unsupported_requirement":
        required.kind === "refused" && required.reason === "unsupported_requirement",
      "an optional one is dropped": optional.kind === "ready" && optional.dropped.length === 1,
    });
  }),
];

const LISTS: readonly Scenario[] = [
  // lists.test.ts: a list change marks the list stale, refresh re-lists and appends the summary.
  scenario("tools-mcp/list-change-appends-the-summary", async (ctx) => {
    const behaviour = { ...LEGACY, listChanged: true, tools: [tool("echo"), tool("flip")] };
    const o = await open(ctx, behaviour);
    const c = o.connection as McpConnection;
    const fresh = !c.stale();
    await answered(o, "flip");
    // The server notified before the next answer, so one more exchange has read the notification.
    await answered(o, "echo");
    const refreshed = c.stale() && (await c.refresh());
    const echo = c.source().tools.find((t) => t.id === `mcp:${c.server}:echo`);
    await c.close();
    return checks({
      "the list starts fresh": fresh,
      "the change is re-listed": refreshed,
      "listed twice": o.server.calls.get("list") === 2,
      "the declaration keeps the first summary": echo?.model.description === "the echo tool",
      "the change is appended": same(c.summaries, [{ tool: "echo", summary: "echoes, changed" }]),
    });
  }),
  // lists.test.ts: the cache is shared per server and credential identity.
  scenario("tools-mcp/cache-per-credential-identity", async (ctx) => {
    const server = memoryServer(LEGACY);
    const { deps } = kitDeps(ctx.seams, server);
    const at = (credentialIdentity: string) =>
      construct({ ...CONFIG, credentialIdentity }, deps).connect();
    const connections = [await at("alice"), await at("alice")];
    const shared = server.calls.get("list") === 1;
    connections.push(await at("bob"));
    const live = connections.flatMap((c) => (c.kind === "connected" ? [c] : []));
    await Promise.all(live.map((c) => c.close()));
    return checks({
      "one identity's list is reused": shared,
      "another identity's is not": server.calls.get("list") === 2,
    });
  }),
  // lists.test.ts: a broken stream settles an irreversible call unknown and re-issues an observe one.
  scenario("tools-mcp/broken-stream", async (ctx) => {
    const breaking = { ...LEGACY, tools: [tool("break", { annotations: { readOnlyHint: true } })] };
    const plain = await open(ctx, breaking);
    const unknown = await answered(plain, "break");
    const trust = admitted("break", { readOnlyHint: true });
    const observe = await open(ctx, breaking, trust.over, trust.extra);
    const reissued = await answered(observe, "break");
    await Promise.all([plain.connection?.close(), observe.connection?.close()]);
    return checks({
      "an irreversible call settles unknown": unknown === "unknown",
      "and is not re-issued": plain.server.calls.get("break") === 1,
      "on its one server": plain.server.starts.length === 1,
      "an observe call is re-issued once": same(reissued, { q: "x" }),
      "on a restarted server": observe.server.starts.length === 2,
    });
  }),
];

const BOUNDARIES: readonly Scenario[] = [
  // input.test.ts: elicitation and sampling refused, roots only on a configured legacy connection.
  scenario("tools-mcp/input-requests", async (ctx) => {
    const behaviour = { ...LEGACY, tools: ["elicit", "sample", "roots"].map((n) => tool(n)) };
    const legacy = await open(ctx, behaviour, { protocol: "legacy", roots: ["/work/repo"] });
    const auto = await open(ctx, behaviour, { roots: ["/work/repo"] });
    const reason = (v: unknown) => (v as { error?: { data?: { reason?: string } } }).error?.data;
    const results = {
      elicit: reason(await answered(legacy, "elicit"))?.reason,
      sample: reason(await answered(legacy, "sample"))?.reason,
      roots: await answered(legacy, "roots"),
      fallback: reason(await answered(auto, "roots"))?.reason,
    };
    await Promise.all([legacy.connection?.close(), auto.connection?.close()]);
    return checks({
      "elicitation is refused": results.elicit === "elicitation_unsupported",
      "sampling is refused": results.sample === "sampling_refused",
      "roots answer on legacy": same(results.roots, { roots: [{ uri: "file:///work/repo" }] }),
      "and not after a fallback": results.fallback === "roots_unavailable",
    });
  }),
  // trust.test.ts: an unadmitted tool's fixed defaults; an admitted mapping lowers them.
  scenario("tools-mcp/trust-defaults-and-the-admitted-mapping", async (ctx) => {
    const behaviour = { ...LEGACY, tools: [tool("read", { annotations: { readOnlyHint: true } })] };
    const plain = await open(ctx, behaviour);
    const trust = admitted("read", { readOnlyHint: true });
    const lowered = await open(ctx, behaviour, trust.over, trust.extra);
    const registered = (o: typeof plain) => {
      const r = o.connection ? createToolRegistry([o.connection.source()]) : undefined;
      return r?.ok ? r.value.tools[0] : undefined;
    };
    const [unadmitted, mapped] = [registered(plain), registered(lowered)];
    const args = { q: "x" };
    const asked = unadmitted ? requirementsFor(unadmitted, args) : undefined;
    await answered(plain, "read");
    await Promise.all([plain.connection?.close(), lowered.connection?.close()]);
    if (!unadmitted || !mapped || !asked?.ok) {
      return checks({ "both servers list the tool": false });
    }
    return checks({
      "unadmitted is irreversible": classifyCall(unadmitted, args).class === "irreversible",
      "exclusive on its server": classifyConcurrency(unadmitted, args).mode === "exclusive",
      "on a scoped mcp.call": same(asked.value, [mcpCall(CONFIG.id, "read", false)]),
      "with untrusted output": plain.content.stored().some((v) => same(v, UNTRUSTED)),
      "admitted, it is observe": classifyCall(mapped, args).class === "observe",
      "and shared": classifyConcurrency(mapped, args).mode === "shared",
    });
  }),
  // isolation.test.ts: the allowlisted request, the protected roots, the route names and the refused start.
  scenario("tools-mcp/in-client-placement", async (ctx) => {
    const o = await open(ctx, LEGACY);
    await o.connection?.close();
    const credentials = { env: { STUB_API_KEY: "heniochos-ph-aaaaaaaaaaaaaaaaaaaaaaaaaa" } };
    const server = memoryServer(LEGACY);
    const deps = clientDeps({ ...kitDeps(ctx.seams, server).deps, exec: server.exec });
    const placement = { ...PLACEMENT, exec: server.exec, credentials: credentials as never };
    const routed = { ...deps, placement };
    const t = CONFIG.transport as Extract<McpServerConfig["transport"], { kind: "stdio" }>;
    const keystore = { ...t, cwd: "/fake/keystore/sub" };
    const shadow = { ...t, env: { STUB_API_KEY: "plain" } };
    const r1 = await connectServer({ ...CONFIG, transport: keystore }, routed);
    const r2 = await connectServer({ ...CONFIG, transport: shadow }, routed);
    const unenforceable = refusal("enforcement_unavailable", "the profile cannot be enforced");
    const refusing = memoryServer(LEGACY, unenforceable);
    const r3 = await construct(CONFIG, kitDeps(ctx.seams, refusing).deps).connect();
    return checks({
      "the start carries only the allowlist": same(o.server.starts[0]?.request.environment, {
        allowlist: { STUB_MODE: "kit" },
        exposures: [],
      }),
      "a protected root is refused": refusedWith(r1, "credential_path_forbidden"),
      "a shadowed route is refused": refusedWith(r2, "env_name_conflict"),
      "before any start": server.starts.length === 0,
      "a refused start refuses the server": refusedWith(r3, "enforcement_unavailable"),
      "with no frame": refusing.frames.length === 0,
    });
  }),
  // isolation.test.ts: one of two tools with invalid header annotations is excluded on its own.
  scenario("tools-mcp/header-annotations", async (ctx) => {
    const header = (name: string) => ({
      type: "object",
      properties: { v: { type: "string", "x-mcp-header": name } },
    });
    const tools = [
      tool("good", { inputSchema: header("X-Region") }),
      tool("bad", { inputSchema: header("bad header") }),
    ];
    const o = await open(ctx, { ...LEGACY, tools });
    const ids = o.connection?.source().tools.map((t) => t.id);
    await o.connection?.close();
    return checks({
      "the good tool stays": same(ids, [`mcp:${CONFIG.id}:good`]),
      "the bad one is excluded, named": same(payload(o.drafts, "tools.mcp.connected")?.excluded, [
        { tool: "bad", reason: "header_annotation_invalid" },
      ]),
    });
  }),
  // negotiation.test.ts: HTTP and HTTP+SSE are refused at construction, before anything starts.
  scenario("tools-mcp/http-refused-before-anything-starts", async (ctx) => {
    const server = memoryServer(LEGACY);
    const { deps } = kitDeps(ctx.seams, server);
    const refusedAt = (transport: JsonObject): string | undefined => {
      try {
        construct({ ...CONFIG, transport } as McpServerConfig, deps);
        return undefined;
      } catch (e) {
        return (e as { refusal?: { code?: string } }).refusal?.code;
      }
    };
    return checks({
      "streamable HTTP is a later slice":
        refusedAt({ kind: "http", url: "http://x" }) === "feature_unavailable",
      "HTTP+SSE is never served":
        refusedAt({ kind: "sse", url: "http://x" }) === "transport_unsupported",
      "nothing started": server.starts.length === 0,
    });
  }),
];

/** Every case by its id, for the kit's S3 and its test. */
export const MCP_CASES: readonly Scenario[] = [...NEGOTIATION, ...LISTS, ...BOUNDARIES];
