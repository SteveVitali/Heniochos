/**
 * A configured MCP server and the client's refusals (REQ-KRN-433, -434, -441, REQ-POS-419, -616,
 * REQ-SEC-338; ADR-270; K3 §7.2, §7.3, §7.9; spec §9.3 Tiers as amended, A-16). The revisions are set
 * here explicitly and never read from the library's constants: 2026-07-28 is preferred, and the three
 * older revisions REQ-KRN-433 names are accepted. C0 has the stdio transport only: a Streamable HTTP
 * server and a deprecated HTTP+SSE one are refused before anything is built or loaded.
 */
import { type Digest, type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import { MCP_SERVER_ID } from "@heniochos/tools";
import type { McpAdmissionMapping } from "./trust.js";

/** The revision the client prefers (A2 pin; REQ-KRN-433). */
export const PREFERRED_REVISION = "2026-07-28";
/** The older revisions it accepts, newest first: the `initialize` handshake offers the first. */
export const LEGACY_REVISIONS = Object.freeze(["2025-11-25", "2025-06-18", "2025-03-26"] as const);
/** Every revision the client accepts. A negotiated revision outside it is refused, never echoed. */
export const ACCEPTED_REVISIONS = Object.freeze([PREFERRED_REVISION, ...LEGACY_REVISIONS]);
/** REQ-KRN-434's per-server modes; `auto` is the default. */
export const PROTOCOL_MODES = Object.freeze(["auto", "legacy", "2026-07-28"] as const);
export type ProtocolMode = (typeof PROTOCOL_MODES)[number];

/** How a configured server is reached. Only `stdio` is served at C0. */
export type McpTransportConfig =
  | {
      readonly kind: "stdio";
      /** The server's executable and its arguments, as an argv: no shell. */
      readonly command: string;
      readonly args?: readonly string[];
      /** The environment allowlist: the only names the server sees, with their plain values. */
      readonly env?: Readonly<Record<string, string>>;
      readonly cwd?: string;
      /** The executable's digest: the subject its trust admission is read under (T80). */
      readonly binaryDigest?: Digest;
    }
  /** Streamable HTTP: a later slice (A-16). */
  | { readonly kind: "http"; readonly url: string }
  /** The deprecated HTTP+SSE transport: never served. */
  | { readonly kind: "sse"; readonly url: string };

export interface McpServerConfig {
  /** The configured id: the namespace of the server's tools, never its self-reported name. */
  readonly id: string;
  readonly transport: McpTransportConfig;
  /** Default `auto`. */
  readonly protocol?: ProtocolMode;
  /** A required server whose connection fails refuses the run with `unsupported_requirement`. */
  readonly required?: boolean;
  /** The workspace manifest's roots, answered to `roots/list` on a configured `legacy` connection only. */
  readonly roots?: readonly string[];
  /** How long a tool list is cached for one credential identity (default 60 s). */
  readonly listTtlMs?: number;
  /** The identity the server's credentials act under: the list cache's second key. */
  readonly credentialIdentity?: string;
  readonly timeouts?: { readonly connectMs?: number; readonly callMs?: number };
  /** The admitted annotation mapping, applied only when its digest is the admission record's `mcp`. */
  readonly mapping?: McpAdmissionMapping;
}

/** The client's refusal codes. Most reuse another part's code: sandbox, egress, trust, the run's refusal reasons and tools. */
export const TOOLS_MCP_REFUSALS = Object.freeze({
  config_invalid: "a server configuration is outside its shape",
  feature_unavailable:
    "C0 refuses a Streamable HTTP MCP server; its clauses are a later slice (Amendment 1, A-16)",
  transport_unsupported: "the deprecated HTTP+SSE transport is never served",
  seam_missing: "a stdio server needs the placement's interactive sandbox seam",
  secret_export_refused:
    "a secret reaches a server only by a destination-bound secret.use route, never in its environment or arguments",
  env_name_conflict:
    "an allowlisted name is also one of the placement's credential environment names",
  credential_path_forbidden:
    "the server's working directory or a root is inside a protected root (keystore, custody, secrets, admissions)",
  no_common_revision: "the server offers no revision the client accepts",
  connect_failed: "the server did not reach a usable era",
  unsupported_requirement: "a required server is unusable, so the run is refused",
});
export type ToolsMcpRefusalCode = keyof typeof TOOLS_MCP_REFUSALS;
export const refuse = (
  code: ToolsMcpRefusalCode | (string & {}),
  reason: string,
  path?: readonly (string | number)[],
): Refusal => refusal(code, reason, path);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is readonly string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string" && !x.includes("\u0000"));

/**
 * A configuration checked before anything is started. An HTTP or HTTP+SSE server is refused here, so
 * no library object is built and the library itself is never loaded for it (AC6). An environment or
 * argument that is not plain text, a secret reference among them, is refused: secrets arrive only as
 * the placement's broker routes.
 */
export function checkConfig(c: McpServerConfig): Result<McpServerConfig, Refusal> {
  if (!isObject(c) || typeof c.id !== "string" || !MCP_SERVER_ID.test(c.id)) {
    return err(refuse("config_invalid", "a server has a configured id", ["id"]));
  }
  const t = c.transport as Record<string, unknown> | undefined;
  if (t?.kind === "http") {
    return err(
      refuse("feature_unavailable", TOOLS_MCP_REFUSALS.feature_unavailable, ["transport"]),
    );
  }
  if (t?.kind === "sse") {
    return err(
      refuse("transport_unsupported", TOOLS_MCP_REFUSALS.transport_unsupported, ["transport"]),
    );
  }
  if (t?.kind !== "stdio" || typeof t.command !== "string" || t.command.length === 0) {
    return err(refuse("config_invalid", "a stdio server names its command", ["transport"]));
  }
  const env = t.env ?? {};
  if (!isObject(env) || Object.values(env).some((v) => typeof v !== "string")) {
    return err(
      refuse("secret_export_refused", TOOLS_MCP_REFUSALS.secret_export_refused, [
        "transport",
        "env",
      ]),
    );
  }
  if (t.args !== undefined && !strings(t.args)) {
    return err(
      refuse("secret_export_refused", TOOLS_MCP_REFUSALS.secret_export_refused, [
        "transport",
        "args",
      ]),
    );
  }
  const protocol = c.protocol ?? "auto";
  if (!(PROTOCOL_MODES as readonly string[]).includes(protocol)) {
    return err(refuse("config_invalid", "protocol is auto, legacy or 2026-07-28", ["protocol"]));
  }
  const ms = [c.listTtlMs, c.timeouts?.connectMs, c.timeouts?.callMs];
  if (ms.some((v) => v !== undefined && !(Number.isSafeInteger(v) && v > 0))) {
    return err(refuse("config_invalid", "a time bound is a positive whole number of ms"));
  }
  if (c.roots !== undefined && !strings(c.roots)) {
    return err(refuse("config_invalid", "roots are paths", ["roots"]));
  }
  return ok(c);
}

/** Whether `path` is `root` or inside it, segment by segment. */
export const within = (path: string, root: string): boolean => {
  const r = root.endsWith("/") ? root.slice(0, -1) : root;
  return path === r || path.startsWith(`${r}/`);
};
