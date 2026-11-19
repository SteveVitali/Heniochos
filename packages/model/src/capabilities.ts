/**
 * Capability checks and the run's snapshots (SD-083; ADR-149; REQ-KRN-328, -332, REQ-DX-152; K4 §3.7,
 * §8). A capability record is facts from a catalogue, a probe or a declaration: a request or a run
 * setting that needs a capability the record marks unsupported is refused with the capability named,
 * never downgraded, and a fact the record leaves `unknown` stays unknown and is reported as such. A
 * run binds one price table and one capability snapshot before its first model call, by digest, and
 * keeps frozen copies for its lifetime, so a table that changes afterwards changes nothing in the run.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type {
  ModelCapabilities,
  ModelRef,
  ModelRequest,
  PriceTable,
} from "@heniochos/contracts/model";
import { checkPriceTable } from "./pricing.js";

/** A capability a request, profile or run setting can need, by its path in the record. */
export type CapabilityNeed =
  | "tools.supported"
  | "tools.parallel"
  | "tools.forcedChoice"
  | "tools.strictSchemas"
  | "tools.freeform"
  | "tools.deferral"
  | "cache"
  | "context.nativeCompaction"
  | "prompt.midConversationSystem"
  | "sampling.temperature"
  | "sampling.topP"
  | `reasoning:${"off" | "effort" | "budget" | "adaptive"}`;

/** What a check found: the strict mode requested and applied (REQ-DX-152), and each needed fact the record leaves unknown. */
export interface CapabilityCheck {
  readonly strict: { readonly requested: boolean; readonly applied: boolean | "unknown" };
  readonly unknown: readonly string[];
}

const unsupported = (capability: string): Result<never, Refusal> =>
  err(
    refusal(
      "capability_unsupported",
      `the call needs ${capability}, which the model's capability record marks unsupported; it is refused, never downgraded`,
      capability.split(/[.:]/u),
    ),
  );

/** A need's fact: supported, unsupported or unknown. */
function fact(c: ModelCapabilities, need: CapabilityNeed): boolean | "unknown" {
  if (need.startsWith("reasoning:")) {
    return (c.reasoning.modes as readonly string[]).includes(need.slice("reasoning:".length));
  }
  switch (need) {
    case "tools.supported":
      return c.tools.supported;
    case "tools.deferral":
      return c.tools.deferral === "unknown" ? "unknown" : c.tools.deferral === "native";
    case "cache":
      return c.cache.mode === "unknown" ? "unknown" : c.cache.mode !== "none";
    case "context.nativeCompaction":
      return c.context.nativeCompaction;
    case "prompt.midConversationSystem":
      return c.prompt.midConversationSystem;
    default: {
      const [group, name] = need.split(".") as ["tools" | "sampling", string];
      return (c[group] as unknown as Record<string, boolean | "unknown">)[name] as
        boolean | "unknown";
    }
  }
}

/** Checks needs against a record: the first unsupported one is refused by name; unknown ones are listed. */
export function checkNeeds(
  capabilities: ModelCapabilities,
  needs: readonly CapabilityNeed[],
): Result<readonly string[], Refusal> {
  const unknown: string[] = [];
  for (const need of needs) {
    const f = fact(capabilities, need);
    if (f === false) {
      return unsupported(need);
    }
    if (f === "unknown" && !unknown.includes(need)) {
      unknown.push(need);
    }
  }
  return ok(unknown);
}

/**
 * Checks one request against the model's record before dispatch (REQ-KRN-328): tools, forced choice,
 * strict schemas, deferral and freeform tools, the reasoning mode, effort and display, the cache
 * directives (mode, breakpoints, TTL classes) and the output cap. The record must be the requested
 * model's. Strict mode is applied when the record says strict schemas are supported, `unknown` when it
 * does not say, and refused when it says they are not.
 */
export function checkRequest(
  request: ModelRequest,
  capabilities: ModelCapabilities,
): Result<CapabilityCheck, Refusal> {
  const m = capabilities.model;
  if (
    m.endpoint !== request.model.endpoint ||
    m.model !== request.model.model ||
    (m.snapshot !== undefined && m.snapshot !== request.model.snapshot)
  ) {
    return err(
      refusal("capabilities_mismatch", "the capability record is for another model", ["model"]),
    );
  }
  const tools = request.tools ?? [];
  const strict = tools.some((t) => t.input.form === "json" && t.input.strict);
  const needs: CapabilityNeed[] = [];
  if (tools.length) {
    needs.push("tools.supported");
  }
  if (request.toolChoice === "required" || typeof request.toolChoice === "object") {
    needs.push("tools.forcedChoice");
  }
  if (strict) {
    needs.push("tools.strictSchemas");
  }
  if (tools.some((t) => t.defer === true)) {
    needs.push("tools.deferral");
  }
  if (tools.some((t) => t.input.form === "text")) {
    needs.push("tools.freeform");
  }
  const mode = request.reasoning?.mode;
  if (mode === "off" || mode === "effort" || mode === "budget") {
    needs.push(`reasoning:${mode}`);
  }
  if (request.cache?.length) {
    needs.push("cache");
  }
  const checked = checkNeeds(capabilities, needs);
  if (!checked.ok) {
    return checked;
  }
  const unknown = [...checked.value];
  const effort = request.reasoning?.effort;
  if (
    effort !== undefined &&
    capabilities.reasoning.efforts !== undefined &&
    !capabilities.reasoning.efforts.includes(effort)
  ) {
    return unsupported(`reasoning.efforts:${effort}`);
  }
  const display = request.reasoning?.display;
  if (
    display !== undefined &&
    capabilities.reasoning.display !== undefined &&
    !capabilities.reasoning.display.includes(display)
  ) {
    return unsupported(`reasoning.display:${display}`);
  }
  const cache = request.cache ?? [];
  const max = capabilities.cache.maxBreakpoints;
  if (max !== undefined && cache.length > max) {
    return unsupported("cache.maxBreakpoints");
  }
  const ttls = capabilities.cache.ttls;
  for (const d of cache) {
    if (ttls !== undefined && !ttls.includes(d.ttl)) {
      return unsupported(`cache.ttls:${d.ttl}`);
    }
  }
  const limit = capabilities.limits.maxOutputTokens;
  if (limit === "unknown") {
    unknown.push("limits.maxOutputTokens");
  } else if (request.output.maxTokens > limit) {
    return unsupported("limits.maxOutputTokens");
  }
  const applied = strict ? (capabilities.tools.strictSchemas === true ? true : "unknown") : false;
  return ok({ strict: { requested: strict, applied }, unknown });
}

/** The content address of a capability snapshot: the digest of its records, in order. */
export const capabilitySnapshotDigest = (snapshot: readonly ModelCapabilities[]): Digest =>
  unwrap(digest(snapshot), "model");

/** A run's bound snapshots: the digests it records before its first call, and frozen copies it prices and checks against. */
export interface BoundSnapshots {
  /** For `PlanBinding.bindings` (`compose.plan.bound`), recorded before the run's first model call. */
  readonly bindings: { readonly priceTable: Digest; readonly capabilities: Digest };
  readonly prices: PriceTable;
  readonly capabilities: readonly ModelCapabilities[];
  /** The bound record for a model, or `undefined` when the snapshot has none (its capabilities are unknown). */
  capabilitiesOf(model: ModelRef): ModelCapabilities | undefined;
}

const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null) {
    for (const x of Object.values(v)) {
      freeze(x);
    }
    Object.freeze(v);
  }
  return v;
};

/**
 * Binds a run's price table and capability snapshot (REQ-KRN-332): the table must carry its own
 * digest and be unambiguous, and the snapshot must hold one record per model. The returned copies are
 * deep-frozen clones, so a later change to either source changes nothing the run prices or records.
 */
export function bindSnapshots(
  prices: PriceTable,
  capabilities: readonly ModelCapabilities[],
): Result<BoundSnapshots, Refusal> {
  const table = checkPriceTable(prices);
  if (!table.ok) {
    return table;
  }
  const keys = capabilities.map((c) =>
    unwrap(digest([c.model.endpoint, c.model.model, c.model.snapshot ?? null]), "model"),
  );
  if (new Set(keys).size !== keys.length) {
    return err(
      refusal("capability_snapshot_ambiguous", "a capability snapshot holds one record per model", [
        "capabilities",
      ]),
    );
  }
  const capsDigest = digest(capabilities);
  if (!capsDigest.ok) {
    return capsDigest;
  }
  const boundPrices = freeze(structuredClone(prices));
  const boundCaps = freeze(structuredClone([...capabilities]));
  const bindings = freeze({ priceTable: boundPrices.digest, capabilities: capsDigest.value });
  return ok(
    freeze({
      bindings,
      prices: boundPrices,
      capabilities: boundCaps,
      capabilitiesOf: (model: ModelRef) =>
        boundCaps.find(
          (c) =>
            c.model.endpoint === model.endpoint &&
            c.model.model === model.model &&
            (c.model.snapshot === undefined || c.model.snapshot === model.snapshot),
        ),
    }),
  );
}
