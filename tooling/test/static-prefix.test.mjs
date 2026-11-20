// T67 AC2 (REQ-KRN-509, Amendment 1 A-09; SD-198; D-T53-4; ADR-233): `context`'s admission refusal
// decided by `instructions`' one static-prefix helper, injected. Neither package imports the other
// (package-graph.csv rows 25 and 30; the composition binds the helper at T94), so the binding is
// checked here, over the built packages: equality admits, one token over refuses, and every
// admission calls it.
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const context = await import(join(REPO_ROOT, "packages/context/dist/index.js"));
const instructions = await import(join(REPO_ROOT, "packages/instructions/dist/index.js"));

const H = (c) => `sha256:${c.repeat(64)}`;
const RUN = { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r" };
const AT = { run: RUN, seq: 1, hash: H("1") };
// A synthetic run: a plan's system text and an empty tool surface; no context-tier inputs, so
// nothing is read.
const INPUT = {
  stable: {
    plan: { schema: { id: "heniochos/fixture/plan@1", digest: H("0") }, digest: H("a") },
    system: "You are a careful coding assistant working in one repository.",
    framework: [],
  },
  surfaces: [
    {
      event: AT,
      schema: { id: "heniochos/fixture/surface@1", digest: H("0") },
      surface: H("2"),
      declarations: [],
    },
  ],
  context: { at: AT },
};
const CONFIG = { layout: { systemBlocks: "flat", toolAppend: false } };
const COUNTER = { method: "heuristic", errorBound: 0, count: (bytes) => bytes.length };

describe("REQ-KRN-509's refusal through SD-198's one helper (D-T53-4)", () => {
  it("admits at equality and refuses one token over, decided by instructions' checkStaticPrefix on each admission", async () => {
    const spy = vi.fn(instructions.checkStaticPrefix);
    const deps = {
      content: () => Promise.resolve({ state: "missing" }),
      counter: COUNTER,
      checkStaticPrefix: spy,
    };
    const admit = (ceilings) => context.admitContext(CONFIG, deps, INPUT, ceilings);
    const open = await admit({});
    expect(open.ok).toBe(true);
    const size = open.value.staticPrefix.value;
    expect(size).toBeGreaterThan(0);
    const cases = [
      [{ steps: 10, input_tokens: size * 10 }, true],
      [{ steps: 10, input_tokens: size * 10 - 1 }, false],
      [{ steps: 50, model_calls: 10, input_tokens: size * 10 }, true],
      [{ steps: 50, model_calls: 11, input_tokens: size * 10 }, false],
    ];
    for (const [ceilings, admits] of cases) {
      const out = await admit(ceilings);
      expect(out.ok, JSON.stringify(ceilings)).toBe(admits);
      if (!admits) {
        expect(out.error).toMatchObject({
          kind: "refused",
          code: "budget_insufficient",
          path: ["input_tokens"],
        });
      }
    }
    expect(spy).toHaveBeenCalledTimes(1 + cases.length);
    for (const [i, [prefix, ceilings]] of spy.mock.calls.entries()) {
      expect(prefix).toEqual({ value: size, method: "heuristic" });
      expect(ceilings).toEqual(i === 0 ? {} : cases[i - 1][0]);
    }
  });
});
