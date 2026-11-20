import "./no-network.js";
// T67 AC1–AC5 at the fixture layer: every budgets, views and notice case T67 hands T76's context
// kit holds by name (deliverable 5); and admission's other typed refusals.
import { ok } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { admitContext, assemble, readRequest } from "@heniochos/context";
import { BUDGET_CASES } from "./budgets.js";
import { COUNTER, LAYOUTS } from "./fixtures/assembly.fixture.js";
import { CEILINGS } from "./fixtures/budgets.fixture.js";
import { harness, inputs, record, step, toolResult } from "./harness.js";

describe("the context kit's T67 cases", () => {
  it("names each case once", () => {
    expect(new Set(BUDGET_CASES.map((c) => c.id)).size).toBe(BUDGET_CASES.length);
  });
  for (const c of BUDGET_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});

describe("admission's other refusals", () => {
  const admit = async (overrides: object) => {
    const h = await harness(LAYOUTS.bounded);
    const deps = { ...h.r.store, counter: COUNTER, checkStaticPrefix: () => ok(null) };
    const input = { stable: h.stable, surfaces: h.surfaces, context: h.context, ...overrides };
    return { h, out: await admitContext({ layout: h.config.layout }, deps, input, CEILINGS) };
  };
  it("refuses a run with no recorded surface", async () => {
    const { out } = await admit({ surfaces: [] });
    expect(out.ok || out.error.code).toBe("surface_unbound");
  });
  it("refuses when a context-tier blob does not read, before the static-prefix check", async () => {
    const h = await harness(LAYOUTS.bounded);
    const path = h.context.instructions?.items[0]?.item.path;
    h.r.store.set(path as never, "corrupt");
    let asked = 0;
    const deps = {
      ...h.r.store,
      counter: COUNTER,
      checkStaticPrefix: () => {
        asked += 1;
        return ok(null);
      },
    };
    const input = { stable: h.stable, surfaces: h.surfaces, context: h.context };
    const out = await admitContext({ layout: h.config.layout }, deps, input, CEILINGS);
    expect(out.ok || out.error.code).toBe("content_corrupt");
    expect(asked).toBe(0);
  });
});

describe("a prior of another view", () => {
  it("lends no prefix, no lookback guard and, from a summariser request, no context tier", async () => {
    const h = await harness(LAYOUTS.bounded);
    await step(h);
    for (let effect = 1; effect <= 24; effect += 1) {
      await toolResult(h, effect, `output ${effect}`);
    }
    const tail = (await h.r.fold()).transcript.items.filter((i) => i.source === "tool");
    // A one-item span, so a guard placed at this prior's history end would sit 29 chunks back.
    const span = { from: tail[0]?.item.event, through: tail[0]?.item.event } as never;
    const [config, deps, input] = await inputs(h, { need: { view: "summarize", span } });
    const summary = await assemble(config, deps, input);
    expect(summary.ok).toBe(true);
    if (!summary.ok) {
      return;
    }
    const prior = await readRequest(h.reader, await record(h, summary.value));
    expect(prior.ok).toBe(true);
    if (!prior.ok) {
      return;
    }
    const [, , full] = await inputs(h, { prior: prior.value });
    const out = await assemble(config, deps, full);
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.value.record.boundaries.lookbackGuard).toBeUndefined();
      expect(out.value.record.tiers.context.chunks).toBe(4);
      expect(out.value.record.prefixReuse?.chunks).toBe(out.value.record.tiers.stable.chunks);
    }
  });
});
