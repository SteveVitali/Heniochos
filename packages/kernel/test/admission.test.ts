import "./no-network.js";
// Run admission (T64; SD-128; ADR-220): AC1's requirement branch, AC3 (the envelope at run start and
// the closure call site), AC5's admission branch and D-T9-5's kernel half, over T51's stand-ins.
import {
  type ClosureProfile,
  type StoreCapabilities,
  evaluateClosure,
} from "@heniochos/contracts/run";
import { BUDGET_DIMENSIONS } from "@heniochos/contracts/run";
import type * as RunModule from "@heniochos/contracts/run";
import { C0_FINITE_DIMENSIONS, resolveExecutionEnvelope } from "@heniochos/budget";
import { describe, expect, it, vi } from "vitest";
import { KERNEL_SCHEMAS, LIMIT_CHECKS, admitClosure } from "../src/index.js";
import {
  DEFINITION,
  LIMITS,
  POLICY,
  RESERVE,
  kinds,
  payloadsOf,
  plane,
  rig,
  runKernel,
  strategy,
  withBudget,
} from "./support.js";

vi.mock("@heniochos/contracts/run", async (original) => {
  const actual = await original<typeof RunModule>();
  return { ...actual, evaluateClosure: vi.fn(actual.evaluateClosure) };
});
const HEADER = ["ledger.run.created", "compose.plan.bound", "kernel.strategy.bound"];
const refusedHeader = (r: Awaited<ReturnType<typeof rig>>) => {
  expect(kinds(r)).toEqual([...HEADER, "ledger.run.refused"]);
  expect(r.model.requests).toHaveLength(0);
};

describe("a strategy's declared requirements (AC1, REQ-KRN-111; HOST-01i)", () => {
  it.each([
    ["children", { children: true }],
    ["subCalls", { subCalls: true }],
    ["codeIsolate", { codeIsolate: true }],
    [
      "structuredOutputs",
      {
        structuredOutputs: [
          { id: "heniochos/kernel-test/answer@1", digest: `sha256:${"a".repeat(64)}` },
        ],
      },
    ],
    ["validators", { validators: ["validator-1"] }],
    ["tools", { tools: "non-exec" }],
    ["exec", { tools: "exec" }],
  ])(
    "refuses a strategy requiring %s the bound parts cannot meet, with no fallback strategy run",
    async (name, requires) => {
      const s = strategy();
      const declared = Object.assign(s, { requires: { tools: "none", ...requires } });
      const r = await rig([{ text: "never" }], {
        strategy: declared,
        ...(name === "exec" ? { tools: plane() } : {}),
      });
      const init = vi.spyOn(declared, "init");
      const { exit } = await runKernel(r);
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: {
          kind: "refused",
          by: "kernel",
          reason: "unsupported_requirement",
          cause: "policy",
        },
        refusal: { code: "unsupported_requirement", path: ["strategy", "requires", name] },
      });
      refusedHeader(r);
      expect([init.mock.calls.length, s.decided.length]).toEqual([0, 0]);
    },
  );

  it("admits a strategy whose requirements the bound parts meet", async () => {
    const r = await rig([{ text: "done" }], {
      strategy: Object.assign(strategy(), { requires: { tools: "non-exec", children: false } }),
      tools: plane(),
    });
    expect((await runKernel(r)).exit).toMatchObject({ outcome: { kind: "completed" } });
  });
});

describe("the envelope at run start (AC3; REQ-KRN-112, REQ-POS-1115, REQ-POS-200, REQ-POS-700)", () => {
  it("records every dimension as a value or not-enforced, every guard and each limit's tool-batch point, beside the plan's binding", async () => {
    const r = await rig([{ text: "done" }]);
    await runKernel(r);
    const created = payloadsOf(r, "ledger.run.created")[0] as unknown as {
      effectiveEnvelope: {
        profile: string;
        budget: Record<string, unknown>;
        guards: Record<string, number>;
        toolBatch: Record<string, string>;
      };
    };
    const e = created.effectiveEnvelope;
    expect(Object.keys(e.budget).sort()).toEqual([...BUDGET_DIMENSIONS].sort());
    for (const d of BUDGET_DIMENSIONS) {
      expect(e.budget[d]).toEqual(POLICY.budget[d]);
    }
    expect(e.guards).toEqual(POLICY.guards);
    expect(e.toolBatch).toEqual(LIMIT_CHECKS);
    expect(Object.keys(e.toolBatch).sort()).toEqual(
      [...BUDGET_DIMENSIONS, ...Object.keys(POLICY.guards)].sort(),
    );
    expect(e.profile).toBe("default@1");
    expect(kinds(r).slice(0, 2)).toEqual(["ledger.run.created", "compose.plan.bound"]);
  });

  it("under default@1, the C0-required dimensions and the iteration and turn limits are finite", () => {
    const d = resolveExecutionEnvelope("default@1");
    for (const k of [...C0_FINITE_DIMENSIONS, "cost_usd"] as const) {
      expect(d.budget[k], k).not.toBe("not-enforced");
    }
    expect([
      typeof d.budget.steps,
      typeof d.budget.model_calls,
      typeof d.budget.turn_wall_ms,
    ]).toEqual(["number", "number", "number"]);
  });

  it.each(C0_FINITE_DIMENSIONS.map((d) => [d]))(
    "refuses a composition that removes the %s ceiling, before any model call",
    async (d) => {
      const removed = {
        ...POLICY,
        budget: { ...POLICY.budget, [d]: "not-enforced" },
      } as typeof POLICY;
      const r = await rig([{ text: "never" }], {}, removed);
      const { exit } = await runKernel(r, { ...DEFINITION, envelope: removed });
      expect(exit).toMatchObject({
        outcome: { kind: "refused", reason: "definition_invalid" },
        refusal: { code: "limit_not_finite", path: ["envelope", "budget", d] },
      });
      refusedHeader(r);
      expect(payloadsOf(r, "ledger.run.created")[0]?.effectiveEnvelope).toBeUndefined();
    },
  );

  it("refuses a dimension that is neither a value nor not-enforced", async () => {
    const r = await rig([{ text: "never" }]);
    const { exit } = await runKernel(r, { ...DEFINITION, envelope: withBudget({ steps: -1 }) });
    expect(exit).toMatchObject({
      outcome: { reason: "definition_invalid" },
      refusal: { code: "config_invalid", path: ["envelope", "budget", "steps"] },
    });
  });
});

describe("the closure at admission (AC3; gap MAP-F G-1; D-T9-5)", () => {
  const STORE = { limits: LIMITS } as StoreCapabilities;
  it("calls the ClosureProfile evaluator once, before the header, and admits the run", async () => {
    const spy = vi.mocked(evaluateClosure);
    spy.mockClear();
    const r = await rig([{ text: "done" }]);
    await runKernel(r);
    expect(spy).toHaveBeenCalledTimes(1);
    const [profile, , demand] = spy.mock.calls[0]!;
    expect(profile.transitions.map((t) => t.maxEncodedBytes)).toEqual([65_536, 65_536, 65_536]);
    expect(demand.transitions.map((t) => t.schema)).toEqual([
      KERNEL_SCHEMAS["ledger.step.closed"],
      KERNEL_SCHEMAS["ledger.turn.closed"],
      KERNEL_SCHEMAS.terminal,
    ]);
    expect(spy.mock.results[0]?.value).toEqual({
      kind: "fits",
      protectedEvents: 3,
      protectedBytes: 3 * 65_536,
    });
  });

  it("refuses a run whose closure the reserve cannot cover, in its header", async () => {
    const r = await rig([{ text: "never" }]);
    const { exit } = await runKernel(r, {
      ...DEFINITION,
      closure: { ...RESERVE, protected: { ...RESERVE.protected, metadataBytes: 65_536 } },
    });
    expect(exit).toMatchObject({
      outcome: { kind: "refused", reason: "budget_insufficient", cause: "policy" },
      refusal: { code: "closure_reserve_exceeded" },
    });
    refusedHeader(r);
  });

  it("derives each maximum from the generated kind table and the store's record limit, never by hand, and refuses an unknown one", () => {
    const fits = (limits = LIMITS, table?: Parameters<typeof admitClosure>[3]) =>
      admitClosure(RESERVE, { limits } as StoreCapabilities, KERNEL_SCHEMAS, table);
    expect(fits()).toMatchObject({ kind: "fits" });
    // A terminal body (5,561 bytes) over the record limit cannot be bounded by it: unknown, refused.
    expect(fits({ ...LIMITS, maxRecordBytes: 4_096 })).toMatchObject({
      kind: "refused",
      code: "closure_maximum_unknown",
      path: ["demand", "transitions", 2],
    });
    expect(fits(LIMITS, [{ kind: "ledger.step.closed", maxBodyBytes: 116 }])).toMatchObject({
      kind: "refused",
      code: "closure_maximum_unknown",
      path: ["demand", "transitions", 1],
    });
    expect(
      evaluateClosure(
        { ...RESERVE, limits: LIMITS, transitions: [] } as unknown as ClosureProfile,
        STORE,
        {
          feature: "x",
          frontier: {
            openEffects: 0,
            openChildren: 0,
            pendingApprovals: 0,
            pendingInputs: 0,
            frontierSlots: 0,
          },
          transitions: [],
        } as never,
      ),
    ).toMatchObject({ code: "closure_transitions_incomplete" });
  });
});

describe("unpriced spend at admission (AC5; REQ-KRN-114; HOST-10r)", () => {
  const COST = resolveExecutionEnvelope("default@1", {
    budget: { cost_usd: { coefficient: "1", scale: 0 } },
  });
  it("refuses a cost ceiling over a model with no tariff, budget_unpriced in the header, with no model call", async () => {
    const r = await rig([{ text: "never" }], {}, COST);
    const { exit } = await runKernel(r, { ...DEFINITION, envelope: COST });
    expect(exit).toMatchObject({
      outcome: { kind: "refused", by: "kernel", reason: "budget_unpriced", cause: "policy" },
      refusal: { code: "tariff_bound_missing" },
    });
    refusedHeader(r);
  });

  it("admits it when an operator override is recorded", async () => {
    const r = await rig([{ text: "done" }], {}, COST);
    const override = {
      stream: {
        kind: "run",
        ref: {
          scope: DEFINITION.closure.protected.work.scope,
          run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a99",
        },
      },
      seq: 7,
      hash: `sha256:${"7".repeat(64)}`,
    } as NonNullable<typeof DEFINITION.unpricedOverride>;
    const { exit } = await runKernel(r, {
      ...DEFINITION,
      envelope: COST,
      unpricedOverride: override,
    });
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(kinds(r)).toContain("ledger.run.started");
  });
});
