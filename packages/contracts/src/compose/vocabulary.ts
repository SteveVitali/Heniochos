/**
 * The component model's closed vocabularies and the slot catalogue (SD-040; ADR-064; spec §4.2;
 * K7 §3.3–§4.4, U1 §5.3, X1 §8). Slot keys are package-scoped, carry their contract major and
 * follow T2's grammar `<part>/<name>@<major>` (SD-153): U1's dotted names are spelled in its
 * kebab-case form. The constants live here so that a component package needs nothing but
 * `contracts`, and no part imports `compose` to name a slot (REQ-DX-143).
 */
import type { SlotContract } from "../generated/types.js";

/** K7 §3.3's five slot kinds: one filler, an ordered wrapping chain, an unordered set, a defaulted decision, a read-only subscriber. */
export const SLOT_KINDS = ["strategy", "chain", "provider", "decision", "observer"] as const;

/** K7 §4.4's placement classes; placement follows trust, and in-process needs an admission at an exact implementation digest. */
export const COMPONENT_PLACEMENTS = [
  "in-process",
  "component-host",
  "sandboxed-exec",
  "hosted-participant",
] as const;

/** The most instances one plan's `compose.plan.resolved` lists (ADR-120): K7 §3.10's tens of components, with room; `compose` refuses a larger plan at assembly. */
export const PLAN_INSTANCE_LIMIT = 256;

/** The run seams a component may call, bound by the composer and never composed (K7 F5): the members of `RunEnv`. */
export const RUN_SEAM_NAMES = [
  "sink",
  "decide",
  "budget",
  "model",
  "exec",
  "spawn",
  "effects",
] as const;

/** The refusal codes of the YAML parse seam (`YamlParser`; REQ-KRN-209, REQ-PLAT-227), a closed list. */
export const YAML_REFUSAL_CODES = [
  "yaml_too_large",
  "yaml_too_deep",
  "yaml_too_many_nodes",
  "yaml_syntax",
  "yaml_multiple_documents",
  "yaml_tag",
  "yaml_anchor",
  "yaml_alias",
  "yaml_merge_key",
  "yaml_duplicate_key",
  "yaml_key_not_string",
  "yaml_value_not_literal",
  "work_deadline_exceeded",
  "work_failed",
] as const;
export type YamlRefusalCode = (typeof YAML_REFUSAL_CODES)[number];

/** The C0 slot keys (U1 §5.3); C1 slots join as their owners land. */
export const SLOT_KEYS = {
  controlStrategy: "kernel/control-strategy@1",
  prepareRequest: "kernel/decision-prepare-request@1",
  finishTurn: "kernel/decision-finish-turn@1",
  retry: "kernel/decision-retry@1",
  observeOutcome: "kernel/observe-outcome@1",
  contextAssemble: "context/assemble@1",
  contextCompact: "context/compact@1",
  contextNotice: "context/notice@1",
  modelRequest: "model/request@1",
  toolsProvider: "tools/provider@1",
  toolsArgs: "tools/args@1",
  toolsOutput: "tools/output@1",
  instructionsSource: "instructions/source@1",
  verifyValidator: "verify/validator@1",
} as const;

const one = { min: 1, max: 1 } as const;
const many = { min: 0, max: "many" } as const;
const slot = (
  key: string,
  kind: SlotContract["kind"],
  cardinality: SlotContract["cardinality"],
  removable: boolean,
  defaulted?: SlotContract["default"],
  chainFiller?: SlotContract["chainFiller"],
): SlotContract =>
  Object.freeze({
    key: key as SlotContract["key"],
    kind,
    cardinality,
    removable,
    owner: key.slice(0, key.indexOf("/")),
    ...(defaulted ? { default: defaulted } : {}),
    ...(chainFiller ? { chainFiller } : {}),
  });

/**
 * The C0 slot catalogue (K7 §3.4 as U1 §5.3 amends it): each slot's kind, cardinality, default and
 * removability, owned by the part its key names. A decision slot is never empty: its owner ships
 * the default filler (`owner-default`). The run seams are bound, never slots.
 */
export const SLOT_CATALOGUE: readonly SlotContract[] = Object.freeze([
  slot(SLOT_KEYS.controlStrategy, "strategy", one, false, "@heniochos/strategies#toolLoop"),
  slot(SLOT_KEYS.prepareRequest, "decision", one, false, "owner-default"),
  slot(SLOT_KEYS.finishTurn, "decision", one, false, "owner-default"),
  slot(SLOT_KEYS.retry, "decision", one, false, "owner-default"),
  slot(SLOT_KEYS.observeOutcome, "observer", many, true),
  slot(SLOT_KEYS.contextAssemble, "strategy", one, false),
  // An ordered strategy list (K7 §3.4; REQ-KRN-516, REQ-KRN-522): its fillers are compaction strategy objects.
  slot(SLOT_KEYS.contextCompact, "chain", many, true, undefined, "strategy"),
  slot(SLOT_KEYS.contextNotice, "provider", many, true),
  slot(SLOT_KEYS.modelRequest, "chain", many, true),
  slot(SLOT_KEYS.toolsProvider, "provider", many, true),
  slot(SLOT_KEYS.toolsArgs, "chain", many, true),
  slot(SLOT_KEYS.toolsOutput, "strategy", one, false),
  slot(SLOT_KEYS.instructionsSource, "provider", many, true),
  slot(SLOT_KEYS.verifyValidator, "provider", many, true),
]);
