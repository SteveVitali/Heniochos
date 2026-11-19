/**
 * The resource dimension laws (REQ-OBS-316; SD-066; ADR-151; T3 §3.4). Each of T3's dimensions
 * (`RESOURCE_DIMENSIONS`, T10) is one of four kinds, and each kind has its own combination law (how two
 * amounts of the dimension compose) and narrowing law (when a child's limit is a valid narrowing of
 * its parent's). Only consumable counters are additive: they alone enter an account's conservation
 * sum `available = A − C − R`, so only they are reserved. Pure and exact over integer amounts.
 */
import type { RESOURCE_DIMENSIONS } from "@heniochos/contracts";

export type ResourceDimensionName = keyof typeof RESOURCE_DIMENSIONS;
/** The four dimension kinds: a consumable counter, an acquired gauge or permit, a path depth, a deadline. */
export const DIMENSION_KINDS = ["counter", "gauge", "path", "deadline"] as const;
export type DimensionKind = (typeof DIMENSION_KINDS)[number];

/** Each dimension's kind (T3 §3.4's table): calls, tokens, money, intervals, bytes and events are counters; live slots and retained storage are gauges; depth is a path constraint; wall time is a deadline. */
export const DIMENSION_LAWS: Readonly<Record<ResourceDimensionName, DimensionKind>> = Object.freeze(
  {
    model_calls: "counter",
    tool_calls: "counter",
    steps: "counter",
    spawns: "counter",
    approval_requests: "counter",
    input_tokens: "counter",
    output_tokens: "counter",
    total_tokens: "counter",
    money: "counter",
    sandbox_instance_ms: "counter",
    cpu_ms: "counter",
    ingress_bytes: "counter",
    egress_bytes: "counter",
    network_requests: "counter",
    ledger_events: "counter",
    metadata_bytes: "counter",
    content_bytes: "counter",
    storage_byte_ms: "counter",
    retained_storage_bytes: "gauge",
    live_sandboxes: "gauge",
    live_child_slots: "gauge",
    live_model_slots: "gauge",
    depth: "path",
    wall_ms: "deadline",
  },
);

/**
 * Two amounts of one dimension combined by its kind's law. A counter adds (each consumption is
 * counted once); a gauge takes the high-water mark, never the sum of repeated samples; a path takes
 * the deeper of two siblings, which share no additive depth pool; a deadline takes the earlier, the
 * enclosing one.
 */
export function combine(dimension: ResourceDimensionName, a: bigint, b: bigint): bigint {
  const kind = DIMENSION_LAWS[dimension];
  if (kind === "counter") {
    return a + b;
  }
  if (kind === "deadline") {
    return a < b ? a : b;
  }
  return a > b ? a : b;
}

/**
 * Whether `child` validly narrows `parent` for the dimension. A counter, gauge or deadline narrows when
 * it does not exceed its parent (a child deadline cannot pass the enclosing one); a path depth narrows
 * only when strictly below it, because a child's remaining depth is its parent's less one.
 */
export function narrows(dimension: ResourceDimensionName, parent: bigint, child: bigint): boolean {
  return DIMENSION_LAWS[dimension] === "path" ? child < parent : child <= parent;
}

/** The dimension an account-vector key meters (`money:<currency>` is `money`), or `undefined`. */
export function dimensionOf(key: string): ResourceDimensionName | undefined {
  const d = key.startsWith("money:") ? "money" : key;
  return Object.hasOwn(DIMENSION_LAWS, d) ? (d as ResourceDimensionName) : undefined;
}

/** Whether an account-vector key is additive: a consumable counter, the only kind an account reserves. */
export const isAdditive = (key: string): boolean => {
  const d = dimensionOf(key);
  return d !== undefined && DIMENSION_LAWS[d] === "counter";
};
