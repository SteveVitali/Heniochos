/**
 * Timeouts and the stop kind (REQ-KRN-419, -420; SD-139; ADR-238; K3 §4.7). A tool declares where it
 * runs, and its stop kind follows from that placement: a tool never declares a stop, and an executor's
 * own claim of one is ignored, so no tool claims a hard stop it cannot deliver. A hard stop is
 * acknowledged by the kill. A cooperative stop that went unacknowledged within the grace settles the
 * call `unknown` when its class is above `observe`, because the work may have completed; it is never
 * dispatched again. The model-supplied timeout's clamp to the declared maximum is intake's (T68).
 */
import type { CallOutcome, StopKind } from "@heniochos/contracts/harness";
import type { EffectClass } from "@heniochos/contracts/run";
import type { ToolDefinition } from "./definition.js";
import { cautionRank } from "./effect.js";

/** K3 §4.7's placements of a tool's execution. */
export const TOOL_PLACEMENTS = Object.freeze([
  "sandboxed-exec",
  "component-host",
  "mcp-stdio",
  "mcp-http",
  "in-process",
  "isolate",
  "provider",
] as const);
export type ToolPlacement = (typeof TOOL_PLACEMENTS)[number];

/**
 * SD-139's table. The sandbox kills a sandboxed command's process group, and an isolate is interrupted
 * and its worker terminated, so both stop `hard`. Everything else is asked: a component host or an MCP
 * server is cancelled per request, in-process code through its `AbortSignal`, and a provider-executed
 * tool is bounded by its provider, so none of them is a stop Heniochos delivers by force.
 */
const STOPS: Readonly<Record<ToolPlacement, StopKind>> = Object.freeze({
  "sandboxed-exec": "hard",
  "component-host": "cooperative",
  "mcp-stdio": "cooperative",
  "mcp-http": "cooperative",
  "in-process": "cooperative",
  isolate: "hard",
  provider: "cooperative",
});
export const stopKindOf = (placement: ToolPlacement): StopKind => STOPS[placement];

/** A definition's placement: its declared one, else an MCP tool's C0 stdio server, a provider's own, or in-process. */
export function placementOf(definition: ToolDefinition): ToolPlacement {
  const declared = definition.execution.placement;
  if (declared !== undefined) {
    return declared;
  }
  const kind = definition.provenance.kind;
  return kind === "mcp" ? "mcp-stdio" : kind === "provider" ? "provider" : "in-process";
}

/** A timed-out call's one outcome under SD-139: the stop from its placement, never from the tool. */
export function timeoutOutcome(
  definition: ToolDefinition,
  effectClass: EffectClass,
  acknowledged: boolean,
): CallOutcome {
  const tool = definition.id;
  const stop = stopKindOf(placementOf(definition));
  if (stop === "hard") {
    return { kind: "timeout", tool, stop, acknowledged: true } as CallOutcome;
  }
  if (!acknowledged && cautionRank(effectClass) > cautionRank("observe")) {
    return { kind: "unknown", tool } as CallOutcome;
  }
  return { kind: "timeout", tool, stop, acknowledged } as CallOutcome;
}
