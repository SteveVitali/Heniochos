/**
 * The `tools` part's ledger kinds, body schemas and refusals (T54; SD-135; ADR-201; K3 §3.7). It states
 * the four registered C0 `tools.*` kinds (owner `tools`, run stream), each a bounded body through the
 * registry's kind fields. `tools.task.status` is C1 and stays unstated. The part builds every draft:
 * the surface record here, the rejected call for T68's intake and the MCP ones for T82's client.
 */
import { type Refusal, type SchemaRef, refusal } from "@heniochos/contracts";
import type {
  ToolsCallRejectedBody,
  ToolsMcpConnectedBody,
  ToolsMcpRefusedBody,
} from "@heniochos/contracts/harness";
import type { ToolsSurfaceRecordedBody } from "@heniochos/contracts/model";
import type { EventDraft } from "@heniochos/contracts/run";

export const PART = "tools";
export const TOOLS_KINDS = Object.freeze([
  "tools.surface.recorded",
  "tools.call.rejected",
  "tools.mcp.connected",
  "tools.mcp.refused",
] as const);
export type ToolsKind = (typeof TOOLS_KINDS)[number];
/** At most this many tools in one surface, the committed body's bound (a test holds the two equal). */
export const SURFACE_TOOL_LIMIT = 48;

const schema = (id: string, hex: string): SchemaRef =>
  Object.freeze({ id, digest: `sha256:${hex}` }) as SchemaRef;
/** The committed body schema of each kind, by digest (a test holds each equal to its committed file). */
export const TOOLS_SCHEMAS = Object.freeze({
  "tools.surface.recorded": schema(
    "heniochos/tools/surface-recorded@1",
    "cf36ec03fba4fe079a07be6dc79490da694b03ba5725c9953422602227f0cebc",
  ),
  "tools.call.rejected": schema(
    "heniochos/tools/call-rejected@1",
    "4b6ea84142cfbd47777935b826642444daa7b9213d736d33bd9cc407fe3c215b",
  ),
  "tools.mcp.connected": schema(
    "heniochos/tools/mcp-connected@1",
    "7547a12d93ab434c54f20c57a34760dce0cacecc62ff5c2dd29b7e46a11ac8f8",
  ),
  "tools.mcp.refused": schema(
    "heniochos/tools/mcp-refused@1",
    "eadf134737735c4fd95d22d673b6f41278d77863923f382b58793f2b1771bfc9",
  ),
});
type Bodies = {
  "tools.surface.recorded": ToolsSurfaceRecordedBody;
  "tools.call.rejected": ToolsCallRejectedBody;
  "tools.mcp.connected": ToolsMcpConnectedBody;
  "tools.mcp.refused": ToolsMcpRefusedBody;
};
export const draft = <K extends ToolsKind>(kind: K, payload: Bodies[K]): EventDraft =>
  ({ kind, schema: TOOLS_SCHEMAS[kind], payload }) as EventDraft;
/** `tools.call.rejected`, for the intake (T68): never passed to a decision, a gate or an executor (REQ-KRN-414). */
export const callRejectedDraft = (body: ToolsCallRejectedBody): EventDraft =>
  draft("tools.call.rejected", body);
/** `tools.mcp.connected`, for the MCP client (T82): the configured server id, its self-reported identity by reference. */
export const mcpConnectedDraft = (body: ToolsMcpConnectedBody): EventDraft =>
  draft("tools.mcp.connected", body);
/** `tools.mcp.refused`, for the MCP client (T82): no overlap, an unusable server, or an HTTP server at C0. */
export const mcpRefusedDraft = (body: ToolsMcpRefusedBody): EventDraft =>
  draft("tools.mcp.refused", body);

/** The part's refusal codes and what each refuses. Fifteen reuse other parts' codes (effects, authority, compose, model, instructions, kernel and the C0 refusals). */
export const TOOLS_REFUSALS = Object.freeze({
  tool_definition_invalid:
    "a tool definition lacks a field REQ-KRN-400 lists, or a field is outside its shape",
  tool_duplicate: "two definitions share one tool id; a registry never keeps the last writer",
  tool_schema_invalid:
    "a tool's input schema is not a JSON Schema 2020-12 document with an object root",
  effect_spec_missing: "a first-party or package definition declares no effect spec",
  effect_spec_invalid:
    "an effect spec is an object with a class, an idempotency mode and a boundary",
  effect_class_unknown: "an effect class is a value of heniochos/effect-class@1",
  idempotency_mode_unknown: "an idempotency mode is natural, key, precondition or none",
  effect_boundary_unknown: "a boundary is none, workspace, host or external",
  idempotency_mode_required: "an idempotent tool declares natural, precondition or key",
  requirements_underived:
    "the requirement function threw or returned no list, so the call states no authority",
  requirements_empty: "only a pure tool has an empty requirement list",
  capability_kind_unknown: "a requirement's kind is not an exact entry of heniochos/capability@2",
  scope_invalid: "an argument names a path or host no capability@2 scope can state",
  tool_not_registered:
    "the toolset or hydration state names a tool the registry snapshot does not hold",
  surface_name_invalid: "a surface name after mangling is outside [A-Za-z0-9_-]{1,64}",
  surface_name_collision:
    "two tools take one surface name after mangling; a collision is never renamed",
  bounds_exceeded:
    "a surface would declare more tools than one record holds, or a tool-initiated call would nest past its bound",
  knob_value_invalid: "a knob's value is one its schema accepts",
  knob_undeclared: "the configuration sets a field no tools knob declares",
  digest_mismatch: "stored surface declarations are not the bytes the surface record names",
  capability_unsupported:
    "the model's capability record marks tools unsupported, and the surface is not empty",
  feature_unavailable:
    "a later slice: profile tool-surface rules, text input forms or an admitted MCP mapping (C1)",
  config_invalid:
    "the coding tools' configuration lacks the workspace's absolute root or the placement's fence, or its budget is outside its knob",
  seam_missing: "the coding tools are built without their content store and handle seam",
});
export type ToolsRefusalCode = keyof typeof TOOLS_REFUSALS;
export const refuse = (
  code: ToolsRefusalCode,
  reason: string,
  path?: readonly (string | number)[],
): Refusal => refusal(code, reason, path);
