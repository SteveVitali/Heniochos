// T43 AC6 (REQ-DX-142; SD-076; ADR-166, ADR-122): `budget`'s execution envelope resolver injected into
// `compose`. A loop without the kernel resolves a profile through `budget` alone; a compiling `compose`
// binds the same settings through the resolver it is handed; the two envelopes are one. Neither package
// imports the other (spec §2.4 invariant 2), so the parity is checked here, over the built packages.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, readJson } from "../lib/common.mjs";

const budget = await import(join(REPO_ROOT, "packages/budget/dist/index.js"));
const compose = await import(join(REPO_ROOT, "packages/compose/dist/index.js"));
const SETTINGS = [
  { profile: "default@1" },
  {
    profile: "default@1",
    set: {
      budget: { steps: 30, cost_usd: { coefficient: "1", scale: 0 } },
      guards: { maxParallelCalls: 2 },
      timeouts: { toolCallMs: 5000 },
    },
  },
];

describe("the execution envelope through budget and through compose", () => {
  it("resolves the same envelope through budget alone and through compose's injected binding", () => {
    for (const settings of SETTINGS) {
      const alone = budget.resolveExecutionEnvelope(settings.profile, settings.set);
      const bound = compose.bindExecutionEnvelope(settings, budget.resolveExecutionEnvelope);
      expect(bound.ok).toBe(true);
      expect(bound.value).toEqual(alone);
    }
    expect(
      compose.bindExecutionEnvelope(SETTINGS[0], budget.resolveExecutionEnvelope).value,
    ).toEqual(budget.DEFAULT_EXECUTION_ENVELOPE);
  });

  it("reports a profile budget refuses as unresolved at compile", () => {
    expect(
      compose
        .bindExecutionEnvelope({ profile: "unknown@1" }, budget.resolveExecutionEnvelope)
        .error.map((i) => i.code),
    ).toEqual(["envelope_unresolved"]);
  });

  it("keeps the two packages apart: neither declares the other in any dependency field", () => {
    const fields = (m) =>
      [m.dependencies, m.devDependencies, m.peerDependencies, m.optionalDependencies].flatMap((d) =>
        Object.keys(d ?? {}),
      );
    expect(fields(readJson(join(REPO_ROOT, "packages/compose/package.json")))).not.toContain(
      "@heniochos/budget",
    );
    expect(fields(readJson(join(REPO_ROOT, "packages/budget/package.json")))).not.toContain(
      "@heniochos/compose",
    );
  });
});
