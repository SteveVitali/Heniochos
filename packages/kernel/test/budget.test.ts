import "./no-network.js";
// Budget checks through T43's guard (T64 AC4, AC5's mid-run branch; REQ-KRN-113, REQ-POS-502,
// REQ-POS-700, REQ-POS-200, REQ-POS-102; INJ-10n, HOST-10r): ahead of any wrapper, against the
// all-in-flight bound, after each response, and each limit's tool-batch check point documented.
import { readFileSync } from "node:fs";
import { type Decimal, knownValue } from "@heniochos/contracts";
import type { ModelClient, ModelEvent } from "@heniochos/contracts/model";
import { BUDGET_DIMENSIONS } from "@heniochos/contracts/run";
import { type TariffBound, resolveExecutionEnvelope } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import { LIMIT_CHECKS } from "../src/index.js";
import {
  DEFINITION,
  POLICY,
  RUN,
  type Rig,
  bytesBound,
  kinds,
  okOutcome,
  payloadsOf,
  plane,
  rig,
  runKernel,
  step,
  strategy,
  withBudget,
} from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const TARIFF: TariffBound = {
  priceRecord: H("f"),
  currency: "USD",
  rates: [{ input: { coefficient: "1", scale: 3 }, output: { coefficient: "2", scale: 3 } }],
  change: { kind: "agreed" },
};
const usd = (coefficient: string, scale: number): Decimal => ({ coefficient, scale });
const okTools = { tools: plane() };
/** The rig's model, its responses reporting known usage: `[input, output]` per call. */
function reporting(r: Rig, counts: (call: number) => readonly [number, number]): ModelClient {
  const ref = { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("1") } as never;
  return {
    ...r.model,
    async *stream(request, options) {
      for await (const e of r.model.stream(request, options)) {
        if (e.type !== "finish" || !e.usage) {
          yield e;
        } else {
          const [i, o] = counts(request.call);
          yield {
            ...e,
            usage: {
              ...e.usage,
              input: { ...e.usage.input, total: knownValue("reported", String(i), [ref]) },
              output: { ...e.usage.output, total: knownValue("reported", String(o), [ref]) },
            },
          } as ModelEvent;
        }
      }
    },
  };
}
const exhausted = (dimension: string) => ({
  kind: "ended",
  outcome: { kind: "budget_exhausted", dimension, cause: "subject" },
});

describe("the guard before every model call, ahead of any wrapper (AC4; REQ-POS-502; INJ-10n)", () => {
  it("checks the step budget before an armed replay wrapper answers: the step ceiling's exit, the scripted answer unused", async () => {
    // The rig's guard default is POLICY: only the definition's envelope sets the ceiling, so the guard is built from it.
    const r = await rig([{ calls: ["read"] }, { text: "scripted, never served" }], okTools);
    let served = 0;
    const replay: ModelClient = {
      ...r.model,
      stream: (q, o) => ((served += 1), r.model.stream(q, o)),
    };
    const { exit } = await runKernel(
      r,
      { ...DEFINITION, envelope: withBudget({ steps: 1 }) },
      { ...r.env, model: replay },
    );
    expect(exit).toMatchObject(exhausted("steps"));
    expect(served).toBe(1);
    expect(kinds(r).filter((k) => k === "model.call.requested")).toHaveLength(1);
  });

  it("admits each call with its whole bound held in flight until its response is charged", async () => {
    const r = await rig([{ text: "done" }]);
    let during: Awaited<ReturnType<ReturnType<typeof r.subject.factory>["view"]>> | undefined;
    const model: ModelClient = {
      ...r.model,
      async *stream(q, o) {
        during = await r.subject.made[0]!.view();
        yield* r.model.stream(q, o);
      },
    };
    await runKernel(r, DEFINITION, { ...r.env, model });
    expect(during?.inFlight).toMatchObject({ model_calls: 1 });
    expect(during?.inFlight.total_tokens).toBeGreaterThan(0);
    expect(during?.remaining.total_tokens).toBe(
      (POLICY.budget.total_tokens as number) - (during?.inFlight.total_tokens ?? 0),
    );
    const after = await r.subject.made[0]!.view();
    expect(after.inFlight).toMatchObject({ model_calls: 0 });
  });

  it("checks the tool-call ceiling before a batch: a batch that would pass it never starts", async () => {
    let dispatched = 0;
    const r = await rig(
      [{ calls: ["a", "b", "c"] }],
      { tools: plane((tool) => ((dispatched += 1), okOutcome(tool))) },
      withBudget({ tool_calls: 2 }),
    );
    const { exit } = await runKernel(r, { ...DEFINITION, envelope: withBudget({ tool_calls: 2 }) });
    expect(exit).toMatchObject({
      outcome: { kind: "budget_exhausted", dimension: "tool_calls", limit: 2, observed: 0 },
    });
    expect(dispatched).toBe(0);
  });
});

describe("token, cost and wall-clock ceilings, each with its own typed exit (AC4; REQ-POS-700, REQ-POS-200, REQ-KRN-113)", () => {
  it("records a response's measured overshoot past the token ceiling", async () => {
    const policy = withBudget({ total_tokens: 2_000 });
    const r = await rig([{ text: "long" }, { text: "never" }], {}, policy);
    const { exit } = await runKernel(
      r,
      { ...DEFINITION, envelope: policy },
      { ...r.env, model: reporting(r, () => [1_900, 300]) },
    );
    expect(exit).toMatchObject({
      outcome: {
        kind: "budget_exhausted",
        dimension: "total_tokens",
        limit: 2_000,
        observed: 2_200,
        overshoot: { value: 200, provenance: "measured" },
      },
    });
    expect(payloadsOf(r, "budget.usage.consumed")[0]).toMatchObject({
      charged: { total_tokens: 2_200 },
      basis: { input_tokens: "reported", output_tokens: "reported" },
    });
  });

  it("stops at the cost ceiling with its measured overshoot within the declared maximum", async () => {
    // Each call's bound: its request's bytes at 0.001 USD and 100 output tokens at 0.002 USD; the first fits 0.6 USD, the second, after 0.2 USD spent, does not.
    const policy = resolveExecutionEnvelope("default@1", { budget: { cost_usd: usd("6", 1) } });
    const r = await rig(
      [{ calls: ["read"] }, { text: "never" }],
      { ...okTools, tariff: () => TARIFF, bound: (q) => ({ ...bytesBound(q), tariff: TARIFF }) },
      policy,
    );
    const { exit } = await runKernel(
      r,
      { ...DEFINITION, envelope: policy, maxOutputTokens: 100 },
      { ...r.env, model: reporting(r, () => [100, 50]) },
    );
    expect(exit).toMatchObject({
      outcome: {
        kind: "budget_exhausted",
        dimension: "cost_usd",
        overshoot: { provenance: "measured" },
      },
    });
    expect(r.model.requests).toHaveLength(1);
    const view = await r.subject.made[0]!.view();
    const over = (exit as { outcome: { overshoot: { value: Decimal } } }).outcome.overshoot.value;
    expect(BigInt(over.coefficient) * 10n ** BigInt(view.maxOvershoot.scale)).toBeLessThanOrEqual(
      BigInt(view.maxOvershoot.coefficient) * 10n ** BigInt(over.scale),
    );
    expect(payloadsOf(r, "budget.usage.consumed")[0]).toMatchObject({
      basis: { cost_usd: "priced" },
    });
  });

  it("counts tool time against the turn's wall clock, ending with its own exit after the batch, even where the strategy would finish", async () => {
    const policy = withBudget({ turn_wall_ms: 1_000 });
    let now = 0;
    const finishAfterBatch = strategy((o) =>
      o.outcomes.length
        ? ({ kind: "finish", reason: "answered" } as never)
        : o.last?.stop === "tool_use"
          ? ({ kind: "dispatch", calls: [1] } as never)
          : step(),
    );
    const r = await rig(
      [{ calls: ["slow"] }],
      { strategy: finishAfterBatch, tools: plane((tool) => ((now += 5_000), okOutcome(tool))) },
      policy,
    );
    r.subject.clock = { now: () => now };
    const { exit } = await runKernel(r, { ...DEFINITION, envelope: policy });
    expect(exit).toMatchObject({
      outcome: {
        kind: "budget_exhausted",
        dimension: "turn_wall_ms",
        limit: 1_000,
        observed: 5_000,
        overshoot: { value: 4_000, provenance: "measured" },
      },
    });
    expect(r.model.requests).toHaveLength(1);
  });

  it("checks the wall clock before each call of a batch is admitted: an overrun model call stops the batch before it starts", async () => {
    const policy = withBudget({ turn_wall_ms: 1_000 });
    let now = 0;
    let dispatched = 0;
    const r = await rig(
      [{ calls: ["edit"] }],
      { tools: plane((tool) => ((dispatched += 1), okOutcome(tool))) },
      policy,
    );
    r.subject.clock = { now: () => now };
    const slow: ModelClient = {
      ...r.model,
      async *stream(q, o) {
        now += 5_000;
        yield* r.model.stream(q, o);
      },
    };
    const { exit } = await runKernel(
      r,
      { ...DEFINITION, envelope: policy },
      { ...r.env, model: slow },
    );
    expect(exit).toMatchObject({
      outcome: { kind: "budget_exhausted", dimension: "turn_wall_ms" },
    });
    expect(dispatched).toBe(0);
  });
});

describe("each limit's tool-batch check point, documented and recorded (AC4; gap MAP-F G-4)", () => {
  it("names every dimension and guard in the README table with the point the record carries", () => {
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    const table = Object.fromEntries(
      [...readme.matchAll(/^\| `(\w+)` \| (before|after|both) \|/gmu)].map(
        (m) => [m[1] ?? "", m[2]] as const,
      ),
    );
    expect(table).toEqual({ ...LIMIT_CHECKS });
    for (const d of [...BUDGET_DIMENSIONS, ...Object.keys(POLICY.guards)]) {
      expect(table[d], d).toMatch(/^(before|after|both)$/u);
    }
  });
});

describe("unpriced spend mid-run (AC5; REQ-KRN-114; HOST-10r)", () => {
  const COST = resolveExecutionEnvelope("default@1", { budget: { cost_usd: usd("200", 2) } });
  const priced = {
    tariff: () => TARIFF,
    bound: (q: Parameters<typeof bytesBound>[0]) => ({ ...bytesBound(q), tariff: TARIFF }),
  };
  it("ends failed/budget_unpriced on usage with unavailable provenance, the spend recorded unpriced, never zero", async () => {
    const r = await rig([{ text: "unmetered" }, { text: "never" }], priced, COST);
    const { exit } = await runKernel(r, { ...DEFINITION, envelope: COST });
    expect(exit).toMatchObject({
      outcome: { kind: "failed", reason: "budget_unpriced", cause: "policy" },
    });
    expect(payloadsOf(r, "budget.usage.consumed")[0]).toMatchObject({
      charged: { cost_usd: "unpriced" },
      basis: { cost_usd: "unpriced" },
    });
    expect(r.model.requests).toHaveLength(1);
  });

  it("proceeds under a recorded operator override, the spend still unpriced", async () => {
    const r = await rig([{ text: "done" }], priced, COST);
    const override = { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("9") } as never;
    const { exit } = await runKernel(r, {
      ...DEFINITION,
      envelope: COST,
      unpricedOverride: override,
    });
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(payloadsOf(r, "budget.usage.consumed")[0]).toMatchObject({
      charged: { cost_usd: "unpriced" },
    });
  });
});
