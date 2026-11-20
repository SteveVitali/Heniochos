// T76 AC4 and AC9's HOST-06d at the fixture layer (REQ-KRN-536; ADR-253): `stateCarrier: 'off'` is a
// research-only knob of `context`'s compaction runner, so a production composition refuses a plan that
// sets it, at construction, and compiles the same plan at the default. `context` has no `compose` edge
// (package-graph.csv rows 22 and 25; the composition binds both at T94), so the refusal is checked
// here, over the built packages: compose's resolver over context's own knob declarations.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const context = await import(join(REPO_ROOT, "packages/context/dist/index.js"));
const compose = await import(join(REPO_ROOT, "packages/compose/dist/index.js"));
const { SLOT_KEYS } = await import(join(REPO_ROOT, "packages/contracts/dist/compose/index.js"));

const H = (c) => `sha256:${c.repeat(64)}`;
// A synthetic plan's bound records, shaped as compose's own fixtures are; every value is made up.
const ENVELOPE = {
  profile: "default@1",
  budget: {
    steps: 60,
    model_calls: 80,
    input_tokens: 400000,
    output_tokens: 40000,
    total_tokens: 440000,
    cost_usd: { coefficient: "200", scale: 2 },
    turn_wall_ms: 1800000,
    run_wall_ms: 3600000,
    sandbox_ms: 1800000,
    tool_calls: 200,
    spawns: 0,
    recursion_depth: 1,
    ledger_events: "not-enforced",
  },
  onExhausted: "end",
  guards: {
    maxConsecutiveMalformed: 3,
    maxConsecutiveToolErrors: 5,
    maxIdenticalToolErrors: 3,
    noProgressMs: 600000,
    maxParallelCalls: 4,
  },
  timeouts: {
    modelFirstChunkMs: 60000,
    modelCallMs: 600000,
    toolCallMs: 120000,
    stepMs: 900000,
    approvalDeadlineMs: 3600000,
  },
  retry: {
    retryable: ["rate_limited", "overloaded", "provider_error", "timeout", "transport"],
    maxAttempts: 4,
    backoff: { initialMs: 1000, factor: 2, capMs: 30000, jitter: true, honorRetryAfter: true },
  },
  validation: { maxRepairAttempts: 2 },
  steering: { maxQueued: 8, followUpWhenIdle: true },
  streamRecovery: "retry_step",
};
const BINDINGS = {
  model: {
    ref: { endpoint: "fixture", model: "fake-model" },
    adapter: { kind: "@heniochos/model#fixtureAdapter", version: "0.1.0", implDigest: H("3") },
  },
  authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
  sandbox: { backend: "local", configDigest: H("5"), workspaceManifest: H("6") },
  envelope: ENVELOPE,
  effects: { policyDigest: H("7") },
  secrets: [],
};
const declare = (kind, slot, extra = {}) => ({
  kind,
  version: "0.5.0",
  fills: [slot],
  knobs: [],
  needs: [],
  emits: [],
  placement: "in-process",
  ...extra,
});
// The compaction component as the composition declares it: `summarize-oldest`'s knobs and the runner's.
const COMPACT = declare("@heniochos/context#compact.summarizeOldest", SLOT_KEYS.contextCompact, {
  knobs: [...context.SUMMARIZE_OLDEST_KNOBS.knobs, ...context.COMPACTION_CHAIN_KNOBS.knobs],
});
const planWith = (config) => ({
  components: [
    { declaration: declare("@heniochos/context#stableAssembly", SLOT_KEYS.contextAssemble) },
    { declaration: declare("@heniochos/tools#spillOutput", SLOT_KEYS.toolsOutput) },
    { declaration: COMPACT, ...(config ? { config } : {}) },
  ],
  bindings: BINDINGS,
});

describe("REQ-KRN-536's refusal of the research-only state carrier (HOST-06d's branch)", () => {
  it("refuses a production composition that sets stateCarrier off, at the knob, and compiles it at the default", () => {
    const refused = compose.toPlan(planWith({ stateCarrier: "off" }), { production: true });
    expect(refused.ok).toBe(false);
    expect(refused.error[0]?.code).toBe("research_only_refused");
    expect(refused.error[0]?.path.at(-1)).toBe("stateCarrier");
    expect(compose.toPlan(planWith(), { production: true }).ok).toBe(true);
    expect(compose.toPlan(planWith({ stateCarrier: "immediate" }), { production: true }).ok).toBe(
      true,
    );
    const research = compose.toPlan(planWith({ stateCarrier: "off" }));
    expect(research.ok && research.value.plan.researchOnly).toBe(true);
  });
});
