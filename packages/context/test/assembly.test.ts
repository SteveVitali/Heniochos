import "./no-network.js";
// T66 AC1–AC8 at the fixture layer: every assembler case T66 hands T76's context kit holds by name
// (deliverable 5); the assembler's typed refusals; and no wall-clock read in any tier.
import { fakeCredential } from "@heniochos/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { assemble, readRequest } from "../src/index.js";
import { ASSEMBLY_CASES } from "./assembly.js";
import { LAYOUTS } from "./fixtures/assembly.fixture.js";
import { harness, inputs, next, step, textOf, toolResult } from "./harness.js";

describe("the context kit's T66 cases", () => {
  it("names each case once", () => {
    expect(new Set(ASSEMBLY_CASES.map((c) => c.id)).size).toBe(ASSEMBLY_CASES.length);
  });
  for (const c of ASSEMBLY_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});

describe("the assembler's refusals", () => {
  it("serves the full view only; the other views are T67's", async () => {
    const out = await next(await harness(LAYOUTS.bounded), { need: { view: "fresh" } });
    expect(out.ok || out.error.code).toBe("feature_unavailable");
  });
  it("refuses while a placeholder edit is uncommitted", async () => {
    const h = await harness(LAYOUTS.bounded);
    await step(h);
    await toolResult(h, 1, `the key is ${fakeCredential("github-token", 66)}`);
    const out = await next(h);
    expect(out.ok || out.error.code).toBe("edits_pending");
  });
  it("refuses a stable tier with no recorded surface", async () => {
    const out = await next(await harness(LAYOUTS.bounded), { surfaces: [] });
    expect(out.ok || out.error.code).toBe("surface_unbound");
  });
  it("reads back only a call record that carries an assembly", async () => {
    const h = await harness(LAYOUTS.bounded);
    const created = (await h.r.events())[0];
    const out = await readRequest(h.reader, created as never);
    expect(out.ok || out.error.code).toBe("request_unreadable");
  });
});

describe("time in the request", () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  it("reads no wall clock: the same inputs at two system times give the same bytes", async () => {
    const h = await harness(LAYOUTS.bounded, { stepTime: true });
    const args = await inputs(h);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2031-01-01T00:00:00.000Z"));
    const first = await assemble(...args);
    vi.setSystemTime(new Date("2042-06-30T12:00:00.000Z"));
    const second = await assemble(...args);
    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.value.chunks.map((c) => textOf(c.bytes))).toEqual(
        second.value.chunks.map((c) => textOf(c.bytes)),
      );
      expect(first.value.chunks.some((c) => textOf(c.bytes).includes("2031"))).toBe(false);
    }
  });
});
