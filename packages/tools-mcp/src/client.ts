/**
 * One configured stdio MCP server, connected over the official v2 client library (REQ-ARCH-1103,
 * REQ-KRN-433 to -437, -440, -441, REQ-POS-311, -419, -616, REQ-SEC-300, -338; ADR-270; K3 §7).
 * - **Negotiation** is set explicitly per `protocol` mode with the client's own revision lists, so a
 *   change to the library's default constants changes nothing. The revision is read from the connected
 *   client and kept only when the client accepts it; no overlap is `no_common_revision`.
 * - **Recording.** `tools.mcp.connected` names the era, the revision, the capabilities and list
 *   digests and each tool excluded on its own; `tools.mcp.refused` names the offered and supported
 *   revisions and the code. Every tool's version is `0.0.0-<revision>`, so every MCP effect intent
 *   carries the revision.
 * - **Lists** are cached per server and credential identity for their time to live. A list-change
 *   notification marks the list stale; `refresh` re-lists before the next model request, and a changed
 *   summary is appended, never rewritten into the earlier declaration.
 * - **Calls.** A broken response stream re-issues a call once only for `pure`, `observe` or naturally
 *   `idempotent` classes; any other class settles `unknown`.
 * - **Input requests** are never fulfilled by the library: elicitation and sampling are refused with
 *   a typed reason, and roots are answered from the workspace manifest on a `legacy` connection only.
 * - **Placement.** The server starts only through the placement's `InteractiveExec` seam, with the
 *   allowlisted environment and the broker's credential routes, never in a protected root. The
 *   library loads at the first connect, after every refusal above it.
 */
import {
  type ContentRef,
  type Digest,
  type JsonObject,
  type JsonValue,
  type Refusal,
  digest,
  normalizeSchema,
} from "@heniochos/contracts";
import type { AdmissionReader } from "@heniochos/contracts/authority";
import type {
  Command,
  ExecRequest,
  HolderGeneration,
  InteractiveExec,
  PlacementCredentials,
} from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type ToolDefinition,
  type ToolExecutor,
  type ToolRun,
  type ToolSource,
  mangle,
  mcpConnectedDraft,
  mcpRefusedDraft,
  mcpTool,
} from "@heniochos/tools";
import type * as Library from "@modelcontextprotocol/client";
import {
  ACCEPTED_REVISIONS,
  LEGACY_REVISIONS,
  type McpServerConfig,
  PREFERRED_REVISION,
  type ProtocolMode,
  checkConfig,
  refuse,
  within,
} from "./config.js";
import { headerAnnotationIssue } from "./headers.js";
import { type FrameTap, InteractiveTransport, McpStartRefused } from "./transport.js";
import { type McpAdmitted, readAdmission, toolMapping } from "./trust.js";
import { schemaValidator } from "./validator.js";

/** The placement a stdio server runs in, as the composition binds it (ADR-270). */
export interface McpPlacement {
  readonly exec: InteractiveExec;
  readonly fence: HolderGeneration;
  readonly stop: "cooperative" | "hard";
  /** The server process's lifetime bound. */
  readonly lifetimeMs: number;
  /** The secret broker's destination-bound `secret.use` routes for this placement (T60), passed on unchanged. */
  readonly credentials?: PlacementCredentials;
  /** The keystore, custody, secrets and admission roots: never a server's working directory or root. */
  readonly protectedRoots: readonly string[];
}
/** One cached listing. */
export interface McpListing {
  readonly tools: readonly unknown[];
  readonly listDigest: Digest;
  readonly expiresAt: number;
}
/** The list cache, keyed by server and credential identity (REQ-KRN-435); shared by every connection of a run. */
export interface McpListCache {
  get(key: string, now: number): McpListing | undefined;
  set(key: string, listing: McpListing): void;
}
export function createListCache(): McpListCache {
  const entries = new Map<string, McpListing>();
  return {
    get: (key, now) => {
      const e = entries.get(key);
      return e !== undefined && e.expiresAt > now ? e : undefined;
    },
    set: (key, listing) => void entries.set(key, listing),
  };
}
export interface McpClientDeps {
  /** Absent, every stdio server is refused `seam_missing`. */
  readonly placement?: McpPlacement;
  /** T80's read seam over the principal's admissions; absent, every server is unadmitted. */
  readonly admissions?: AdmissionReader;
  readonly cache: McpListCache;
  /** Stores a value as content in the run's erasure scope: the server's self-reported identity. */
  readonly content: (value: JsonValue) => Promise<ContentRef>;
  /** Commits one `tools.mcp.*` draft on the run's stream. */
  readonly record: (draft: EventDraft) => Promise<void>;
  readonly now: () => number;
  /** Sees every frame; the client reads the server's offered revisions from it. */
  readonly tap?: FrameTap;
}
/** A changed tool summary, appended for the model ahead of the next request. */
export interface McpSummary {
  readonly tool: string;
  readonly summary: string;
}
export interface McpConnection {
  readonly kind: "connected";
  readonly server: string;
  readonly era: "modern" | "legacy";
  readonly revision: string;
  readonly admission?: string;
  /** The server's tools as one registry source, as of the last listing. */
  source(): ToolSource;
  /** Changed summaries, in order; earlier entries are never rewritten. */
  readonly summaries: readonly McpSummary[];
  /** Whether a list change arrived, or the list expired, since the last listing. */
  stale(): boolean;
  /** Re-lists a stale list; `true` when the listing changed, so the next request records a new surface. */
  refresh(): Promise<boolean>;
  readonly execute: ToolExecutor;
  close(): Promise<void>;
}
export interface McpRefused {
  readonly kind: "refused";
  readonly server: string;
  readonly required: boolean;
  readonly refusal: Refusal;
}

const DEFAULTS = { listTtlMs: 60_000, connectMs: 30_000, callMs: 120_000 };
const MCP_TOOL = /^[A-Za-z0-9_.-]{1,128}$/u;
const SURFACE = /^[A-Za-z0-9_-]{1,64}$/u;
const LABEL = /^\S{1,128}$/u;
const REVISION = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u;
/** The reasons a server's own request is refused with: the request's typed refusal in the error's data. */
export const INPUT_REFUSALS = Object.freeze({
  "elicitation/create": "elicitation_unsupported",
  "sampling/createMessage": "sampling_refused",
  "roots/list": "roots_unavailable",
});

const offeredFor = (mode: ProtocolMode): readonly string[] =>
  mode === "legacy"
    ? LEGACY_REVISIONS
    : mode === "2026-07-28"
      ? [PREFERRED_REVISION]
      : ACCEPTED_REVISIONS;
const errorOf = (e: unknown) => {
  const x = (typeof e === "object" && e !== null ? e : {}) as { code?: unknown; message?: unknown };
  return { code: x.code, message: typeof x.message === "string" ? x.message : "" };
};
/** The revisions a frame states the server supports: a discover result, an unsupported-version error or an `initialize` answer. */
function offeredBy(m: unknown): readonly string[] {
  const x = m as {
    result?: { supportedVersions?: unknown; protocolVersion?: unknown };
    error?: { data?: { supported?: unknown } };
  };
  const listed = x.result?.supportedVersions ?? x.error?.data?.supported;
  const all = Array.isArray(listed) ? listed : [x.result?.protocolVersion];
  return all.filter((v): v is string => typeof v === "string" && REVISION.test(v));
}

/** The in-client placement rules: nothing in a protected root, and no allowlisted name shadowing a credential route's. */
function placementIssue(c: McpServerConfig, p: McpPlacement): Refusal | undefined {
  const t = c.transport as Extract<McpServerConfig["transport"], { kind: "stdio" }>;
  const paths = [t.cwd, ...(c.roots ?? [])].filter((x): x is string => x !== undefined);
  if (paths.some((x) => p.protectedRoots.some((r) => within(x, r)))) {
    return refuse("credential_path_forbidden", "a server's directory or root is a protected root", [
      "transport",
    ]);
  }
  const routed = Object.keys(p.credentials?.env ?? {});
  if (Object.keys(t.env ?? {}).some((n) => routed.includes(n))) {
    return refuse("env_name_conflict", "an allowlisted name is a credential route's name", [
      "transport",
      "env",
    ]);
  }
  return undefined;
}

/** Why one listed tool is excluded, or `undefined`: a name no surface can carry, a schema that is no object schema, or invalid header annotations. */
function exclusion(server: string, name: string, inputSchema: unknown): string | undefined {
  if (!(MCP_TOOL.test(name) && SURFACE.test(mangle(`mcp.${server}.${name}`)))) {
    return "tool_name_invalid";
  }
  const schema = normalizeSchema(inputSchema as never);
  if (!schema.ok || (schema.value as { type?: unknown }).type !== "object") {
    return "tool_schema_invalid";
  }
  return headerAnnotationIssue(inputSchema) === undefined ? undefined : "header_annotation_invalid";
}

/** A listed tool's definitions and exclusions (K3 §3.9, §7.4): each bad tool is excluded on its own. */
function definitions(
  c: McpServerConfig,
  listing: McpListing,
  revision: string,
  admitted: McpAdmitted | undefined,
  kept: Map<string, string>,
  summaries: McpSummary[],
) {
  const defs: ToolDefinition[] = [];
  const excluded: { tool: string; reason: string }[] = [];
  const callMs = c.timeouts?.callMs ?? DEFAULTS.callMs;
  for (const [i, raw] of listing.tools.entries()) {
    const t = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const name = typeof t.name === "string" ? t.name : "";
    const label = LABEL.test(name) ? name : `#${i}`;
    const reason = exclusion(c.id, name, t.inputSchema);
    if (reason !== undefined) {
      excluded.push({ tool: label, reason });
      continue;
    }
    const description = typeof t.description === "string" ? t.description : "";
    const first = kept.get(name);
    if (first === undefined) {
      kept.set(name, description);
    } else if ((summaries.findLast((s) => s.tool === name)?.summary ?? first) !== description) {
      summaries.push(Object.freeze({ tool: name, summary: description }));
    }
    const mapped = toolMapping(admitted, name, t.annotations);
    defs.push(
      mcpTool({
        server: c.id,
        name,
        description: first ?? description,
        inputSchema: t.inputSchema as never,
        listDigest: listing.listDigest,
        revision,
        timeoutMs: { default: callMs, max: callMs },
        ...(mapped ? { admitted: mapped } : {}),
      }),
    );
  }
  return { defs, excluded: excluded.slice(0, 48) };
}

/** A call's result as one run: an `isError` result is the tool's own failure, its text passed on. */
function runOf(result: unknown): ToolRun {
  const r = result as { isError?: unknown; content?: unknown; structuredContent?: unknown };
  const content = (r.content ?? []) as JsonValue;
  if (r.isError === true) {
    return { kind: "error", errorClass: "execution_failed", message: JSON.stringify(content) };
  }
  return {
    kind: "result",
    content,
    ...(r.structuredContent === undefined ? {} : { structured: r.structuredContent as JsonValue }),
  };
}

/**
 * Connects one configured server and records the outcome: a `tools.mcp.connected` draft, or a
 * `tools.mcp.refused` one for a configuration, placement, start or negotiation refusal. A refused
 * server's tools are absent; whether that refuses the run is `mcpToolbox`'s.
 */
export async function connectServer(
  config: McpServerConfig,
  deps: McpClientDeps,
): Promise<McpConnection | McpRefused> {
  const required = config?.required === true;
  const mode: ProtocolMode = config?.protocol ?? "auto";
  const supported: string[] = [];
  const refused = async (r: Refusal): Promise<McpRefused> => {
    const id = typeof config?.id === "string" ? config.id : "";
    const kind = (config?.transport as { kind?: unknown } | undefined)?.kind;
    if (/^[a-z0-9][a-z0-9.-]{0,31}$/u.test(id)) {
      await deps.record(
        mcpRefusedDraft({
          server: id,
          transport: kind === "http" || kind === "sse" ? "http" : "stdio",
          offered: kind === "stdio" ? [...offeredFor(mode)] : [],
          supported: [...new Set(supported)].slice(0, 8),
          code: r.code,
        } as never),
      );
    }
    return { kind: "refused", server: id, required, refusal: r };
  };
  const checked = checkConfig(config);
  if (!checked.ok) {
    return refused(checked.error);
  }
  const c = checked.value;
  const t = c.transport as Extract<McpServerConfig["transport"], { kind: "stdio" }>;
  const p = deps.placement;
  if (!p?.exec) {
    return refused(refuse("seam_missing", "a stdio server needs the placement's sandbox seam"));
  }
  const issue = placementIssue(c, p);
  if (issue) {
    return refused(issue);
  }
  const argv: Command = { kind: "argv", argv: [t.command, ...(t.args ?? [])] };
  const request: ExecRequest = {
    fence: p.fence,
    stop: p.stop,
    timeoutMs: p.lifetimeMs,
    writeSet: "none",
    ...(t.cwd === undefined ? {} : { cwd: t.cwd }),
    environment: {
      allowlist: { ...(t.env ?? {}) },
      exposures: [],
      ...(p.credentials ? { credentials: p.credentials } : {}),
    },
  };
  const tap: FrameTap = (direction, m) => {
    if (direction === "in") {
      supported.push(...offeredBy(m));
    }
    deps.tap?.(direction, m);
  };
  const lib = await import("@modelcontextprotocol/client");
  let stale = false;
  const roots = mode === "legacy" && c.roots !== undefined && c.roots.length > 0;
  const open = async () => {
    const next = clientFor(lib, mode, roots, c, () => (stale = true));
    await next.connect(new InteractiveTransport(p.exec, argv, request, tap), {
      timeout: c.timeouts?.connectMs ?? DEFAULTS.connectMs,
    });
    return next;
  };
  let client: Library.Client;
  try {
    client = await open();
  } catch (e) {
    if (e instanceof McpStartRefused) {
      return refused(e.refusal);
    }
    const { code, message } = errorOf(e);
    // No overlap: the library's negotiation verdict, or a server that stated only revisions the client does not offer.
    const stated = supported.length > 0 && !supported.some((v) => offeredFor(mode).includes(v));
    const negotiation =
      stated ||
      ((code === "ERA_NEGOTIATION_FAILED" ||
        code === -32022 ||
        /protocol version/iu.test(message)) &&
        !/closed/iu.test(message));
    return refused(
      negotiation
        ? refuse("no_common_revision", "the server offers no revision the client accepts")
        : refuse("connect_failed", "the server did not reach a usable era"),
    );
  }
  const revision = client.getNegotiatedProtocolVersion() ?? "";
  if (!ACCEPTED_REVISIONS.includes(revision)) {
    await client.close();
    return refused(
      refuse("no_common_revision", "the negotiated revision is not one the client accepts"),
    );
  }
  const era = client.getProtocolEra() === "modern" ? "modern" : "legacy";
  const admitted = await readAdmission(c.id, t.binaryDigest, c.mapping, deps.admissions);
  const key = `${c.id}\u0000${c.credentialIdentity ?? ""}`;
  const list = async (force: boolean): Promise<McpListing> => {
    const hit = force ? undefined : deps.cache.get(key, deps.now());
    if (hit) {
      return hit;
    }
    const r = client.getServerCapabilities()?.tools
      ? await client.listTools(undefined, { cacheMode: "refresh" } as never)
      : { tools: [] };
    const d = digest(r.tools as never);
    // The modern era's list states its own time to live; the configured one bounds it, and is the legacy era's.
    const configured = c.listTtlMs ?? DEFAULTS.listTtlMs;
    const stated = (r as { ttlMs?: unknown }).ttlMs;
    const ttl =
      typeof stated === "number" && stated >= 0 ? Math.min(stated, configured) : configured;
    const listing: McpListing = Object.freeze({
      tools: Object.freeze([...r.tools]),
      listDigest: d.ok ? d.value : (`sha256:${"0".repeat(64)}` as Digest),
      expiresAt: deps.now() + ttl,
    });
    deps.cache.set(key, listing);
    return listing;
  };
  const kept = new Map<string, string>();
  const summaries: McpSummary[] = [];
  let listing = await list(false);
  let built = definitions(c, listing, revision, admitted, kept, summaries);
  const serverInfo = await deps.content((client.getServerVersion() ?? {}) as JsonValue);
  const capabilities = digest((client.getServerCapabilities() ?? {}) as never);
  await deps.record(
    mcpConnectedDraft({
      server: c.id,
      transport: "stdio",
      era,
      revision,
      serverInfo,
      capabilities: capabilities.ok ? capabilities.value : listing.listDigest,
      listDigest: listing.listDigest,
      excluded: built.excluded,
    } as never),
  );
  const reissuable = (call: Parameters<ToolExecutor>[0]) =>
    call.effect.class === "pure" ||
    call.effect.class === "observe" ||
    (call.effect.class === "idempotent" && call.tool.effect.idempotency === "natural");
  const broken = (e: unknown) => errorOf(e).code === "CONNECTION_CLOSED";
  const failed = (e: unknown): ToolRun => {
    const { code, message } = errorOf(e);
    if (code === "REQUEST_TIMEOUT") {
      return { kind: "timeout", acknowledged: false };
    }
    if (code === "UNSUPPORTED_RESULT_TYPE") {
      return {
        kind: "error",
        errorClass: "execution_failed",
        message: "input_required_unsupported: a server's input request is not served at C0",
      };
    }
    if (code === -32602 && /tool/iu.test(message)) {
      stale = true;
      return {
        kind: "error",
        errorClass: "provider_unavailable",
        message: "the server no longer lists the tool",
      };
    }
    return { kind: "error", errorClass: "remote_protocol_error", message: message.slice(0, 512) };
  };
  const execute: ToolExecutor = async (call, _permit, options) => {
    const prov = call.tool.definition.provenance;
    if (prov.kind !== "mcp" || prov.server !== c.id) {
      return {
        kind: "error",
        errorClass: "provider_unavailable",
        message: "the tool is not this server's",
      };
    }
    const once = async () =>
      runOf(
        await client.callTool(
          { name: prov.toolName, arguments: call.args as JsonObject },
          {
            timeout: call.timeoutMs,
            ...(options?.signal ? { signal: options.signal } : {}),
          },
        ),
      );
    try {
      return await once();
    } catch (e) {
      if (!broken(e)) {
        return failed(e);
      }
    }
    // The response stream broke: the call may have run (REQ-KRN-436).
    if (!reissuable(call)) {
      return { kind: "unknown" };
    }
    try {
      await client.close().catch(() => undefined);
      client = await open();
      return await once();
    } catch (e) {
      return broken(e)
        ? {
            kind: "error",
            errorClass: "provider_unavailable",
            message: "the server's stream broke again",
          }
        : failed(e);
    }
  };
  return {
    kind: "connected",
    server: c.id,
    era,
    revision,
    ...(admitted ? { admission: admitted.admission } : {}),
    source: () => ({ provider: `mcp:${c.id}`, tools: built.defs }),
    summaries,
    stale: () => stale || deps.cache.get(key, deps.now()) === undefined,
    async refresh() {
      if (!(stale || deps.cache.get(key, deps.now()) === undefined)) {
        return false;
      }
      stale = false;
      const next = await list(true);
      const changed = next.listDigest !== listing.listDigest;
      listing = next;
      built = definitions(c, listing, revision, admitted, kept, summaries);
      return changed;
    },
    execute,
    close: () => client.close(),
  };
}

/** The library client for one connection: negotiation set explicitly, T2's validator, no auto-fulfilment, and the C0 input-request rules. */
function clientFor(
  lib: typeof Library,
  mode: ProtocolMode,
  roots: boolean,
  c: McpServerConfig,
  onListChanged: () => void,
): Library.Client {
  const client = new lib.Client({ name: "heniochos-tools-mcp", version: "0.1.0" }, {
    capabilities: roots ? { roots: {} } : {},
    jsonSchemaValidator: schemaValidator,
    versionNegotiation:
      mode === "legacy"
        ? { mode: "legacy" }
        : mode === "2026-07-28"
          ? { mode: { pin: PREFERRED_REVISION } }
          : { mode: "auto" },
    supportedProtocolVersions: [...offeredFor(mode)],
    inputRequired: { autoFulfill: false },
    listChanged: { tools: { autoRefresh: false, debounceMs: 0, onChanged: onListChanged } },
  } as never);
  if (roots) {
    client.setRequestHandler("roots/list", () => {
      if (client.getProtocolEra() !== "legacy") {
        throw new lib.ProtocolError(-32601, "roots are answered on a legacy connection only", {
          reason: INPUT_REFUSALS["roots/list"],
        });
      }
      return {
        roots: (c.roots ?? []).map((r) => ({ uri: new URL(`file://${encodeURI(r)}`).href })),
      };
    });
  }
  // Every other server request is refused with a typed reason; none is ever fulfilled by the library.
  (client as unknown as { fallbackRequestHandler: unknown }).fallbackRequestHandler = (request: {
    method: string;
  }) => {
    const reason =
      INPUT_REFUSALS[request.method as keyof typeof INPUT_REFUSALS] ?? "request_unsupported";
    throw new lib.ProtocolError(-32601, `${request.method} is refused at C0`, { reason });
  };
  return client;
}

/** The toolbox outcome: the connected servers and the dropped optional ones, or the run's refusal when a required server is unusable. */
export type McpToolbox =
  | {
      readonly kind: "ready";
      readonly connections: readonly McpConnection[];
      readonly dropped: readonly McpRefused[];
    }
  | {
      readonly kind: "refused";
      readonly reason: "unsupported_requirement";
      readonly server: string;
      readonly cause: Refusal;
    };

/**
 * Every configured server, in order (K3 §7.9 `mcpToolbox`). An optional server that is refused is
 * dropped and the run proceeds; a required one refuses the run with `unsupported_requirement`
 * (REQ-KRN-434), and the servers already connected are closed.
 */
export async function mcpToolbox(
  servers: readonly McpServerConfig[],
  deps: McpClientDeps,
): Promise<McpToolbox> {
  const connections: McpConnection[] = [];
  const dropped: McpRefused[] = [];
  for (const s of servers) {
    const r = await connectServer(s, deps);
    if (r.kind === "connected") {
      connections.push(r);
    } else if (r.required) {
      await Promise.allSettled(connections.map((x) => x.close()));
      return {
        kind: "refused",
        reason: "unsupported_requirement",
        server: r.server,
        cause: r.refusal,
      };
    } else {
      dropped.push(r);
    }
  }
  return { kind: "ready", connections, dropped };
}
