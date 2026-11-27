// T13 AC1 and AC2, with the D-T12-1 and D-T12-4 hand-offs (SD-042, SD-191; ADR-071, ADR-072): each
// loop-control enumeration equals its registered domain; `run.terminal@1` is typed over T5's
// run-outcome set and redeclared nowhere; `Directive`, `ControlStrategy` and `StrategyBinding` have one
// source each; the execution envelope, `BudgetVector` and `RetryPolicy` have one declaration site in
// `./run`, with `retryable` over `ModelErrorClass@1`; the plan and run settings carry the envelope.
import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import * as contracts from "../src/index.js";
import {
  RESOURCE_DIMENSIONS,
  RUN_OUTCOMES,
  type RunOutcome,
  check,
  valueEntries,
} from "../src/index.js";
import { schemaSources } from "../src/schemas.js";
import {
  type ControlStrategy,
  type Directive,
  NON_EXEC_TOOLS,
  type RunHandle,
  STRATEGY_TOOLS,
  type StrategyBinding,
  type StrategyDeclaration,
} from "../src/harness/index.js";
import { MODEL_ERROR_CLASSES, type ModelErrorClass } from "../src/model/index.js";
import {
  type AttemptInfo,
  BUDGET_DIMENSIONS,
  BUDGET_METERS,
  type Ceiling,
  type DecideRetry,
  DRIVER_STOPS,
  GUARD_COUNTERS,
  RUN_CAUSES,
  RUN_COMPLETED_REASONS,
  RUN_FAILED_REASONS,
  RUN_REFUSAL_REASONS,
  type RetryDecision,
  type RetryPolicy,
  type StepFailure,
  TURN_OUTCOMES,
  type TerminalOutcome,
} from "../src/run/index.js";
import { ResolvedPlanSchema, RunSettingsSchema } from "../src/sources/compose.js";
import * as sources from "../src/sources/control.js";
import { DirectiveSchema, StrategyDeclarationSchema } from "../src/sources/strategy.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, envelope, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const registry = (domain: string) =>
  valueEntries
    .filter((v) => v.domain === domain)
    .map((v) => v.value)
    .sort();
const consts = (s: { anyOf: readonly { const?: unknown }[] }) => s.anyOf.map((m) => m.const).sort();
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
const ENTRIES = [
  "index",
  "run",
  "compute",
  "model",
  "authority",
  "compose",
  "harness",
  "coordination",
  "measurement",
];
const content = {
  origin: scope,
  erasureScope: "es-1",
  epoch: 0,
  digest: `hmac-sha256:${"a".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 4,
};
const sameSet = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && [...a].sort().join("\n") === [...b].sort().join("\n");

describe("the loop-control domains (AC1; SD-042)", () => {
  it("each enumeration equals its registered domain, and an extension or unknown value fails", () => {
    const table = [
      [RUN_CAUSES, sources.RunCauseSchema, "run.cause@1"],
      [RUN_COMPLETED_REASONS, sources.RunCompletedReasonSchema, "run.completed-reason@1"],
      [RUN_FAILED_REASONS, sources.RunFailedReasonSchema, "run.failed-reason@1"],
      [RUN_REFUSAL_REASONS, sources.RunRefusalReasonSchema, "run.refusal-reason@1"],
      [DRIVER_STOPS, sources.DriverStopSchema, "run.driver-stop@1"],
      [TURN_OUTCOMES, sources.TurnOutcomeKindSchema, "turn.outcome@1"],
    ] as const;
    for (const [values, schema, domain] of table) {
      expect(registry(domain).length, domain).toBeGreaterThan(0);
      expect([...values].sort(), domain).toEqual(registry(domain));
      expect(consts(schema), domain).toEqual(registry(domain));
      for (const v of values) {
        expect(check(schema, v).ok).toBe(true);
      }
      for (const bad of ["_custom", "", "UNKNOWN"]) {
        expect(check(schema, bad).ok, `${domain} ${bad}`).toBe(false);
      }
    }
  });

  it("run.terminal@1 is T5's run-outcome set: the terminal kinds equal it and the registry, in its order", () => {
    const kinds = sources.TerminalOutcomeSchema.anyOf.map((b) => b.properties.kind.const);
    expect(kinds).toEqual([...RUN_OUTCOMES]);
    expect([...kinds].sort()).toEqual(registry("run.terminal@1"));
    expectTypeOf<TerminalOutcome["kind"]>().toEqualTypeOf<RunOutcome>();
    expect(check(sources.TerminalOutcomeSchema, { kind: "aborted", cause: "subject" }).ok).toBe(
      false,
    );
    // T23: the terminal kinds' body is bounded, so a seam key is too.
    const failed = { kind: "failed", reason: "internal", cause: "unknown" };
    expect(check(sources.TerminalOutcomeSchema, { ...failed, seam: "kernel/model@1" }).ok).toBe(
      true,
    );
    expect(
      check(sources.TerminalOutcomeSchema, { ...failed, seam: `kernel/${"a".repeat(260)}@1` }).ok,
    ).toBe(false);
  });

  it("the run-outcome set is declared once: no other source, constant or module redeclares it", () => {
    const text = readFileSync(`${PACKAGE_DIR}src/sources/control.ts`, "utf8");
    expect(text).toMatch(/import \{ RUN_OUTCOMES \} from "\.\.\/outcomes\.js";/);
    const closedSets = Object.values(schemaSources).filter(
      (s) =>
        Array.isArray((s as { anyOf?: unknown }).anyOf) &&
        (s as { anyOf: { const?: unknown }[] }).anyOf.every((m) => typeof m.const === "string"),
    );
    const equal = closedSets.filter((s) =>
      sameSet(
        (s as { anyOf: { const: string }[] }).anyOf.map((m) => m.const),
        RUN_OUTCOMES,
      ),
    );
    expect(equal.map((s) => (s as unknown as { $id: string }).$id)).toEqual([
      "heniochos/run-outcome@1",
    ]);
    for (const [name, value] of Object.entries(contracts)) {
      if (Array.isArray(value) && sameSet(value, RUN_OUTCOMES)) {
        expect(name).toBe("RUN_OUTCOMES");
      }
    }
  });

  it("a terminal outcome keeps K1's rules: a required verification has passed, and each kind keeps its causes", () => {
    const completed = {
      kind: "completed",
      reason: "answered",
      cause: "subject",
      verification: { required: true, status: "passed" },
    };
    expect(valid(sources.TerminalOutcomeSchema, completed)).toBe(true);
    expect(
      valid(sources.TerminalOutcomeSchema, {
        ...completed,
        verification: { required: true, status: "failed" },
      }),
    ).toBe(false);
    expect(
      valid(sources.TerminalOutcomeSchema, {
        ...completed,
        verification: { required: false, status: "not-scorable" },
      }),
    ).toBe(true);
    expect(
      valid(sources.TerminalOutcomeSchema, {
        kind: "failed",
        reason: "seam_fault",
        cause: "subject",
        seam: "kernel/decision-retry@1",
      }),
    ).toBe(true);
    expect(
      valid(sources.TerminalOutcomeSchema, {
        kind: "failed",
        reason: "seam_fault",
        cause: "operator",
      }),
    ).toBe(false);
    expect(
      valid(sources.TerminalOutcomeSchema, {
        kind: "cancelled",
        by: "principal",
        reason: content,
        cause: "operator",
      }),
    ).toBe(true);
    for (const bad of [
      { kind: "cancelled", by: "principal", reason: content, cause: "subject" },
      { kind: "cancelled", by: "principal", reason: "stop now", cause: "operator" },
    ]) {
      expect(valid(sources.TerminalOutcomeSchema, bad)).toBe(false);
    }
    const exhausted = {
      kind: "budget_exhausted",
      dimension: "cost_usd",
      limit: { coefficient: "200", scale: 2 },
      observed: { coefficient: "201", scale: 2 },
      overshoot: "unknown",
      cause: "subject",
    };
    expect(valid(sources.TerminalOutcomeSchema, exhausted)).toBe(true);
    expect(valid(sources.TerminalOutcomeSchema, { ...exhausted, dimension: "money" })).toBe(false);
    expect(valid(sources.TurnOutcomeSchema, { kind: "run_ended", maxTokensHit: true })).toBe(true);
    expect(valid(sources.TurnOutcomeSchema, { kind: "run_ended" })).toBe(false);
  });

  it("Directive, ControlStrategy and StrategyBinding have one TypeBox source each, declared in ./harness", () => {
    for (const id of [
      "heniochos/directive@1",
      "heniochos/control-strategy@1",
      "heniochos/strategy-binding@1",
    ]) {
      expect(
        Object.values(schemaSources).filter((s) => (s as { $id?: string }).$id === id),
        id,
      ).toHaveLength(1);
    }
    for (const name of [
      "Directive",
      "ControlStrategy",
      "StrategyBinding",
      "StrategyDeclaration",
      "Observation",
    ]) {
      expect(Object.keys(report("harness").exports), name).toContain(name);
      for (const other of ENTRIES.filter((e) => e !== "harness")) {
        expect(Object.keys(report(other).exports), `${other} ${name}`).not.toContain(name);
      }
    }
    expectTypeOf<ControlStrategy<number>>().toMatchTypeOf<StrategyDeclaration>();
    expectTypeOf<ReturnType<ControlStrategy<number>["decide"]>>().toEqualTypeOf<Directive>();
    expectTypeOf<StrategyBinding["id"]>().toEqualTypeOf<`${string}#${string}`>();
  });

  it("a strategy's tools requirement is K1's none, any or exec, with non-exec kept and deprecated, spelled once (T90a; ADR-288)", () => {
    const schema = JSON.parse(
      readFileSync(`${PACKAGE_DIR}schemas/control-strategy.1.json`, "utf8"),
    ) as { properties: { requires: { properties: { tools: { anyOf: { const: string }[] } } } } };
    // The committed values in source order: `any` appended, the three earlier members at their positions.
    expect(schema.properties.requires.properties.tools.anyOf.map((m) => m.const)).toEqual([
      ...STRATEGY_TOOLS,
    ]);
    expect(STRATEGY_TOOLS.slice(0, 3)).toEqual(["none", "non-exec", "exec"]);
    expect(STRATEGY_TOOLS).toContain(NON_EXEC_TOOLS);
    const declaration = (tools: string) => ({
      id: "@heniochos/kernel-test#Strategy",
      version: "0.1.0",
      family: "tool-loop",
      knobs: [],
      requires: { tools },
    });
    for (const tools of STRATEGY_TOOLS) {
      expect(valid(StrategyDeclarationSchema, declaration(tools)), tools).toBe(true);
    }
    expect(valid(StrategyDeclarationSchema, declaration("shell"))).toBe(false);
    // The generated type prints the union sorted (ADR-062), whatever the source order.
    const types = readFileSync(`${PACKAGE_DIR}src/generated/types.ts`, "utf8");
    const printed = [...STRATEGY_TOOLS]
      .sort()
      .map((v) => `"${v}"`)
      .join(" | ");
    expect(types).toContain(`readonly tools: ${printed};`);
    expectTypeOf<StrategyDeclaration["requires"]["tools"]>().toEqualTypeOf<
      (typeof STRATEGY_TOOLS)[number]
    >();
    // T2's record: the deprecated value is listed like a deprecated type, by its named declaration,
    // with the four fields its tag carries in the API report (generated from the one source).
    const listed = JSON.parse(readFileSync(`${PACKAGE_DIR}api/deprecations.json`, "utf8")) as {
      deprecations: { code: string }[];
    };
    const tag = (
      report("harness").exports as Record<string, { deprecated?: Record<string, string> }>
    ).NON_EXEC_TOOLS?.deprecated;
    expect(tag).toMatchObject({
      since: expect.stringMatching(/^\d+\.\d+\.\d+$/u) as unknown,
      removal: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/u) as unknown,
      use: '"any"',
    });
    expect(listed.deprecations.find((d) => d.code === "HENIOCHOS_DEP_0001")).toEqual({
      code: "HENIOCHOS_DEP_0001",
      symbol: "NON_EXEC_TOOLS",
      since: tag?.since,
      removal: tag?.removal,
      use: tag?.use,
    });
  });

  it("the C0 directives validate; a C1 directive, an unknown kind or a finish reason outside the completed set fails", () => {
    const ok = [
      { kind: "model_step", purpose: "main", need: { view: "full" }, toolset: "all" },
      { kind: "dispatch", calls: [1, 2] },
      { kind: "compact", reason: "threshold", implicit: true },
      { kind: "finish", reason: "submitted", result: content },
      {
        kind: "give_up",
        reason: { code: "no_viable_plan", schema: { id: "heniochos/reason@1", digest: H("1") } },
      },
      { kind: "yield_turn" },
    ];
    for (const d of ok) {
      expect(valid(DirectiveSchema, d), d.kind).toBe(true);
    }
    for (const d of [
      { kind: "spawn", carve: {} },
      { kind: "exec_code" },
      { kind: "finish", reason: "closed_idle" },
      {
        kind: "model_step",
        purpose: "main",
        need: { view: "metadata_only", previewBytes: 1 },
        toolset: "all",
      },
    ]) {
      expect(valid(DirectiveSchema, d), d.kind).toBe(false);
    }
  });
});

describe("the execution envelope and retry policy (AC2; SD-191)", () => {
  it("ExecutionEnvelopePolicy, BudgetVector, RetryPolicy and the decideRetry contract are declared once, in ./run", () => {
    for (const name of [
      "ExecutionEnvelopePolicy",
      "ExecutionEnvelopeOverrides",
      "BudgetVector",
      "BudgetDimension",
      "RetryPolicy",
      "DecideRetry",
      "Ceiling",
      "TerminalOutcome",
    ]) {
      expect(Object.keys(report("run").exports), name).toContain(name);
      for (const other of ENTRIES.filter((e) => e !== "run")) {
        expect(Object.keys(report(other).exports), `${other} ${name}`).not.toContain(name);
      }
    }
    expect(report("run").exports.DecideRetry?.kind).toBe("type");
    expectTypeOf<DecideRetry>().toEqualTypeOf<
      (failure: StepFailure, attempt: AttemptInfo, policy: RetryPolicy) => RetryDecision
    >();
  });

  it("RetryPolicy.retryable admits exactly ModelErrorClass@1: a class outside it fails the schema and the type", () => {
    expectTypeOf<RetryPolicy["retryable"][number]>().toEqualTypeOf<ModelErrorClass>();
    // @ts-expect-error a class outside ModelErrorClass@1 is no retryable class
    const bad: RetryPolicy["retryable"] = ["server_error"];
    expect(bad).toBeDefined();
    expect(valid(sources.RetryPolicySchema, envelope.retry)).toBe(true);
    expect(
      valid(sources.RetryPolicySchema, { ...envelope.retry, retryable: [...MODEL_ERROR_CLASSES] }),
    ).toBe(true);
    for (const c of ["server_error", "_custom", "RATE_LIMITED"]) {
      expect(valid(sources.RetryPolicySchema, { ...envelope.retry, retryable: [c] }), c).toBe(
        false,
      );
    }
    expect(
      valid(sources.RetryPolicySchema, { ...envelope.retry, retryable: ["timeout", "timeout"] }),
    ).toBe(false);
    expect(valid(sources.RetryPolicySchema, { ...envelope.retry, maxAttempts: 0 })).toBe(false);
  });

  it("every budget dimension is a value or not-enforced, never absent; money is an exact decimal; each dimension is metered on one T3 dimension", () => {
    expect(valid(sources.ExecutionEnvelopePolicySchema, envelope)).toBe(true);
    for (const d of BUDGET_DIMENSIONS) {
      const { [d]: _gone, ...rest } = envelope.budget;
      expect(valid(sources.ExecutionEnvelopePolicySchema, { ...envelope, budget: rest }), d).toBe(
        false,
      );
      expect(Object.keys(RESOURCE_DIMENSIONS), d).toContain(BUDGET_METERS[d]);
    }
    expect(
      valid(sources.ExecutionEnvelopePolicySchema, {
        ...envelope,
        budget: { ...envelope.budget, cost_usd: 2.5 },
      }),
    ).toBe(false);
    expect(
      valid(sources.ExecutionEnvelopePolicySchema, {
        ...envelope,
        budget: { ...envelope.budget, steps: -1 },
      }),
    ).toBe(false);
    expect(
      valid(sources.ExecutionEnvelopePolicySchema, {
        ...envelope,
        budget: { ...envelope.budget, _custom: 1 },
      }),
    ).toBe(false);
    expect(
      Object.keys(sources.ExecutionEnvelopePolicySchema.properties.budget.properties).sort(),
    ).toEqual([...BUDGET_DIMENSIONS].sort());
    for (const g of GUARD_COUNTERS) {
      expect(
        Object.keys(sources.ExecutionEnvelopePolicySchema.properties.guards.properties),
      ).toContain(g);
    }
    expectTypeOf<Ceiling<"steps">>().toEqualTypeOf<number | "not-enforced">();
    expect(
      valid(sources.BudgetVectorSchema, { steps: 3, cost_usd: { coefficient: "5", scale: 1 } }),
    ).toBe(true);
    expect(valid(sources.BudgetVectorSchema, { steps: "not-enforced" })).toBe(false);
  });

  it("the decideRetry records validate: an attempt carries a recorded jitter draw, and a decision retries with a delay or gives up", () => {
    expect(
      valid(sources.StepFailureSchema, {
        class: "rate_limited",
        retryAfterMs: 2000,
        dispatch: "sent",
      }),
    ).toBe(true);
    expect(valid(sources.StepFailureSchema, { class: "bad_gateway", dispatch: "sent" })).toBe(
      false,
    );
    expect(valid(sources.AttemptInfoSchema, { attempt: 1, elapsedMs: 0, jitter: 0.5 })).toBe(true);
    for (const a of [
      { attempt: 0, elapsedMs: 0, jitter: 0 },
      { attempt: 1, elapsedMs: 0, jitter: 1 },
    ]) {
      expect(valid(sources.AttemptInfoSchema, a)).toBe(false);
    }
    expect(valid(sources.RetryDecisionSchema, { kind: "retry", delayMs: 1000 })).toBe(true);
    expect(valid(sources.RetryDecisionSchema, { kind: "give_up" })).toBe(true);
    expect(valid(sources.RetryDecisionSchema, { kind: "retry" })).toBe(false);
  });
});

describe("the hand-offs from T12 (D-T12-1, D-T12-4)", () => {
  const plan = (env: unknown) => ({
    schema: "heniochos/plan@1",
    participantClass: "native",
    overlays: [],
    instances: [],
    bindings: {
      model: {
        ref: { endpoint: "anthropic", model: "claude-haiku-5-5" },
        adapter: { kind: "@heniochos/model#anthropicMessages", version: "0.1.0" },
      },
      authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
      sandbox: { backend: "local", configDigest: H("5") },
      envelope: env,
      effects: { policyDigest: H("7") },
      secrets: [],
    },
    identified: true,
    researchOnly: false,
  });

  it("plan@1 holds the complete resolved envelope, not a profile and digest", () => {
    expect(valid(ResolvedPlanSchema, plan(envelope))).toBe(true);
    expect(valid(ResolvedPlanSchema, plan({ profile: "default@1", policyDigest: H("6") }))).toBe(
      false,
    );
    const { timeouts: _t, ...partial } = envelope;
    expect(valid(ResolvedPlanSchema, plan(partial))).toBe(false);
  });

  it("RunSettings carries the envelope as a profile plus per-field overrides; an unknown or profile field in the overrides fails", () => {
    const settings = (set?: unknown) => ({
      envelope: { profile: "default@1", ...(set === undefined ? {} : { set }) },
      authority: { policy: "deny-first" },
      sandbox: { backend: "local" },
    });
    expect(valid(RunSettingsSchema, settings())).toBe(true);
    expect(
      valid(
        RunSettingsSchema,
        settings({
          budget: { steps: 30, cost_usd: { coefficient: "1", scale: 0 } },
          retry: { maxAttempts: 2 },
        }),
      ),
    ).toBe(true);
    for (const set of [
      { budget: { _custom: 1 } },
      { profile: "other@1" },
      { guards: { maxParallelCalls: 0 } },
    ]) {
      expect(valid(RunSettingsSchema, settings(set)), JSON.stringify(set)).toBe(false);
    }
  });

  it("RunHandle.done settles with the run's terminal outcome", () => {
    expectTypeOf<RunHandle["done"]>().toEqualTypeOf<Promise<TerminalOutcome>>();
  });
});
