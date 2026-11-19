/**
 * The `tools` part's ledger bodies (T54; SD-135; K3 §3.7, §5.4, §7.7; REQ-KRN-406, -408, -417, -423;
 * REQ-OBS-118): the bounded bodies of the four registered C0 `tools.*` kinds (X1r1
 * canonical-event-registry.csv:4514–4529, owner `tools`, run stream). The surface record is exported
 * from `./model`, beside `ToolDeclaration` and `ToolObservability`, and the rest from `./harness`, beside
 * `CallRejection` and `ArgError`, so no report gains an internal declaration. A surface names each declared
 * tool with K3's `otelType` (`ToolObservability`; D-T21-5) and its requested strict state, and keeps
 * the rendered declarations as a structural artifact by reference, so replay reproduces the declared
 * set. A rejected call's raw text and an MCP server's self-reported identity are captured content,
 * never metadata. Every string and array is bounded (ADR-105). Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { ToolObservabilitySchema } from "./bodies.js";
import { ArgErrorSchema, CallRejectionSchema } from "./calls.js";
import { StructuralRefSchema } from "./content.js";
import { contentRef, digest, id, literals, object } from "./identity.js";

/** At most this many tools in one surface: a larger set is a compile refusal, so every surface body fits one record. */
const SURFACE_TOOL_LIMIT = 48;
const surfaceName = () => Type.String({ pattern: "^[A-Za-z0-9_-]{1,64}$" });
const version = () =>
  Type.String({
    pattern:
      "^(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$",
    maxLength: 64,
  });
const code = () => Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 });
const label = () => Type.String({ minLength: 1, maxLength: 128, pattern: "^\\S+$" });
const names = () => Type.Array(surfaceName(), { maxItems: SURFACE_TOOL_LIMIT, uniqueItems: true });
/** A configured MCP server id: the operator's name for the server, never its self-reported one (REQ-KRN-408). */
const server = () => Type.String({ pattern: "^[a-z0-9][a-z0-9.-]{0,31}$" });
/** An MCP protocol revision, a date (`2026-07-28`). */
const revision = () => Type.String({ pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$" });

/** The strict mode a surface requested for one tool (REQ-KRN-417): requested, not requested, or not representable and so sent non-strict. */
export const StrictStateSchema = Type.Union(
  literals(["requested", "not-requested", "unrepresentable"] as const).anyOf,
  { $id: "heniochos/tools/strict-state@1" },
);
/** Why a surface was recorded (K3 §3.7). */
export const SurfaceReasonSchema = Type.Union(
  literals(["initial", "hydrated", "list_changed", "model_changed", "toolset_changed"] as const)
    .anyOf,
  { $id: "heniochos/tools/surface-reason@1" },
);
/** One declared tool of a surface: its id and version, its surface name, K3's `otelType`, and its requested strict state. */
const surfaceTool = () =>
  object({
    tool: id("tool"),
    version: version(),
    surfaceName: surfaceName(),
    observability: Type.Object(ToolObservabilitySchema.properties, { additionalProperties: false }),
    strict: Type.Union(StrictStateSchema.anyOf),
  });

/**
 * `tools.surface.recorded` (REQ-KRN-406, -423; REQ-POS-301 as SR-11 reads it): appended in the step's
 * pre-dispatch group, before any model request whose surface differs from the last recorded one. It
 * carries the surface and registry digests, the declared tools in declaration order, the names added
 * and removed against the last recorded surface, the profile rules applied (none at C0) and the
 * rendered declarations as a structural artifact, so replay reproduces the declared set exactly.
 */
export const ToolsSurfaceRecordedBodySchema = object(
  {
    surface: digest(),
    registry: digest(),
    reason: Type.Union(SurfaceReasonSchema.anyOf),
    tools: Type.Array(surfaceTool(), { maxItems: SURFACE_TOOL_LIMIT }),
    added: names(),
    removed: names(),
    profileRules: Type.Array(label(), { maxItems: 16, uniqueItems: true }),
    declarations: Type.Object(StructuralRefSchema.properties, { additionalProperties: false }),
  },
  "heniochos/tools/surface-recorded@1",
);
/**
 * `tools.call.rejected` (REQ-KRN-406, -414): a proposed call that failed intake, against the surface it
 * was resolved on. The surface name is present when the proposal named one in the surface grammar, and
 * the tool when the name resolved (its `otelType` is on the surface record). The raw proposal is captured
 * content in `call`.
 */
export const ToolsCallRejectedBodySchema = object(
  {
    surface: digest(),
    surfaceName: Type.Optional(surfaceName()),
    tool: Type.Optional(id("tool")),
    rejection: Type.Union(CallRejectionSchema.anyOf),
    errors: Type.Array(Type.Object(ArgErrorSchema.properties, { additionalProperties: false }), {
      maxItems: 5,
    }),
    repairsTried: Type.Array(label(), { maxItems: 16 }),
    call: contentRef(),
  },
  "heniochos/tools/call-rejected@1",
);
/**
 * `tools.mcp.connected` (K3 §3.7, §3.9): a configured server reached a usable era. The server's
 * self-reported identity is third-party text, kept as content and never a name; tools the client
 * excluded individually are listed with a reason.
 */
export const ToolsMcpConnectedBodySchema = object(
  {
    server: server(),
    transport: Type.Literal("stdio"),
    era: literals(["modern", "legacy"] as const),
    revision: revision(),
    serverInfo: contentRef(),
    capabilities: digest(),
    listDigest: digest(),
    excluded: Type.Array(object({ tool: label(), reason: code() }), {
      maxItems: SURFACE_TOOL_LIMIT,
    }),
  },
  "heniochos/tools/mcp-connected@1",
);
/** `tools.mcp.refused`: negotiation found no overlap, the server is unusable, or its transport is refused at C0 (HTTP, Amendment 1). */
export const ToolsMcpRefusedBodySchema = object(
  {
    server: server(),
    transport: literals(["stdio", "http"] as const),
    offered: Type.Array(revision(), { maxItems: 8, uniqueItems: true }),
    supported: Type.Array(revision(), { maxItems: 8, uniqueItems: true }),
    code: code(),
  },
  "heniochos/tools/mcp-refused@1",
);

export const toolsSources = {
  StrictState: StrictStateSchema,
  SurfaceReason: SurfaceReasonSchema,
  ToolsSurfaceRecordedBody: ToolsSurfaceRecordedBodySchema,
  ToolsCallRejectedBody: ToolsCallRejectedBodySchema,
  ToolsMcpConnectedBody: ToolsMcpConnectedBodySchema,
  ToolsMcpRefusedBody: ToolsMcpRefusedBodySchema,
} as const;
