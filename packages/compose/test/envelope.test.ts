// T26 AC6 (REQ-DX-140; ADR-122): `RunSettings`' envelope resolved through an injected fake resolver,
// every dimension a number or 'not-enforced'; a top-level run whose recorded effective envelope differs
// is refused definition_invalid; a child's effective envelope is the per-dimension minimum of its
// plan's envelope and its carve (a seeded property test); compose names no `budget` import.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  BUDGET_DIMENSIONS,
  type BudgetVector,
  type ExecutionEnvelopeOverrides,
  type ExecutionEnvelopePolicy,
} from "@heniochos/contracts/run";
import {
  bindExecutionEnvelope,
  checkEffectiveExecutionEnvelope,
  childExecutionEnvelope,
  toPlan,
} from "@heniochos/compose";
import { seededRandom } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { BINDINGS, ENVELOPE, FIVE_KINDS, plan } from "./fixtures/plans.fixture.js";

/** A fake `resolveEnvelope`: the fixture envelope as profile `default@1`, with the overrides applied per member. */
const resolver = (
  profile: string,
  set: ExecutionEnvelopeOverrides = {},
): ExecutionEnvelopePolicy => {
  if (profile !== "default@1") {
    throw new RangeError("unknown profile");
  }
  const { budget, guards, timeouts, retry, validation, steering, ...rest } = set;
  return {
    ...ENVELOPE,
    ...rest,
    budget: { ...ENVELOPE.budget, ...budget },
    guards: { ...ENVELOPE.guards, ...guards },
    timeouts: { ...ENVELOPE.timeouts, ...timeouts },
    retry: { ...ENVELOPE.retry, ...retry },
    validation: { ...ENVELOPE.validation, ...validation },
    steering: { ...ENVELOPE.steering, ...steering },
  } as ExecutionEnvelopePolicy;
};
const SETTINGS = {
  profile: "default@1",
  set: { budget: { steps: 30, cost_usd: { coefficient: "1", scale: 0 } } },
} as const;
const bindEnvelopeOf = (budget: object) =>
  bindExecutionEnvelope(SETTINGS, () => ({ ...ENVELOPE, budget }) as never);
const codes = (r: {
  ok: boolean;
  error?: readonly { code: string; path: readonly (string | number)[] }[];
}) => (r.ok ? [] : (r.error ?? []).map((i) => `${i.code} ${i.path.join(".")}`));

describe("the envelope resolved at compile through the injected resolver", () => {
  it("resolves a profile with overrides to an envelope whose every dimension is a number or not-enforced", () => {
    const r = bindExecutionEnvelope(SETTINGS, resolver);
    expect(r.ok).toBe(true);
    const budget = (r.ok ? r.value.budget : {}) as Record<string, unknown>;
    expect(Object.keys(budget).sort()).toEqual([...BUDGET_DIMENSIONS].sort());
    for (const d of BUDGET_DIMENSIONS) {
      expect(
        budget[d] === "not-enforced" ||
          typeof budget[d] === "number" ||
          (d === "cost_usd" && typeof budget[d] === "object"),
        d,
      ).toBe(true);
    }
    expect(budget.steps).toBe(30);
  });

  it("compiles into ResolvedPlan.bindings.envelope: the settings form and the resolved form give one plan digest", () => {
    const viaSettings = toPlan(
      plan(FIVE_KINDS, { bindings: { ...BINDINGS, envelope: SETTINGS } }),
      { resolveEnvelope: resolver },
    );
    const resolved = toPlan(
      plan(FIVE_KINDS, {
        bindings: { ...BINDINGS, envelope: resolver("default@1", SETTINGS.set) },
      }),
    );
    expect(
      viaSettings.ok && resolved.ok && viaSettings.value.planDigest === resolved.value.planDigest,
    ).toBe(true);
    expect(viaSettings.ok && viaSettings.value.plan.bindings.envelope.budget.steps).toBe(30);
  });

  it("refuses an unresolved or incomplete envelope with typed issues at their paths", () => {
    expect(
      codes(toPlan(plan(FIVE_KINDS, { bindings: { ...BINDINGS, envelope: SETTINGS } }))),
    ).toEqual(["envelope_unresolved bindings.envelope.profile"]);
    expect(codes(bindExecutionEnvelope({ profile: "other@1" }, resolver))).toEqual([
      "envelope_unresolved bindings.envelope.profile",
    ]);
    expect(
      codes(bindExecutionEnvelope(SETTINGS, () => ({ ...ENVELOPE, profile: "other@1" }))),
    ).toEqual(["envelope_unresolved bindings.envelope.profile"]);
    const { steps: _s, ...partial } = ENVELOPE.budget;
    expect(
      codes(
        bindExecutionEnvelope(
          SETTINGS,
          () => ({ ...ENVELOPE, budget: { ...partial, tool_calls: -1, cost_usd: 2 } }) as never,
        ),
      ),
    ).toEqual([
      "envelope_incomplete bindings.envelope.budget.steps",
      "envelope_incomplete bindings.envelope.budget.cost_usd",
      "envelope_incomplete bindings.envelope.budget.tool_calls",
    ]);
    expect(
      codes(bindEnvelopeOf({ ...ENVELOPE.budget, cost_usd: { coefficient: "-1", scale: 0 } })),
    ).toEqual(["envelope_incomplete bindings.envelope.budget.cost_usd"]);
    const { retry: _r, ...noRetry } = ENVELOPE;
    expect(codes(bindExecutionEnvelope(SETTINGS, () => noRetry as never))).toEqual([
      "envelope_incomplete bindings.envelope.retry",
    ]);
    expect(codes(bindExecutionEnvelope(SETTINGS, () => null as never))).toEqual([
      "envelope_unresolved bindings.envelope",
    ]);
  });
});

describe("admission's effective envelope", () => {
  it("admits a top-level run whose recorded envelope equals its plan's, and refuses any difference definition_invalid", () => {
    expect(checkEffectiveExecutionEnvelope(ENVELOPE, structuredClone(ENVELOPE)).ok).toBe(true);
    const refused = {
      ok: false,
      error: { kind: "refused", by: "kernel", reason: "definition_invalid", cause: "subject" },
    };
    expect(
      checkEffectiveExecutionEnvelope(ENVELOPE, {
        ...ENVELOPE,
        budget: { ...ENVELOPE.budget, steps: 61 },
      }),
    ).toEqual(refused);
    expect(
      checkEffectiveExecutionEnvelope(ENVELOPE, { ...ENVELOPE, onExhausted: "yield_to_principal" }),
    ).toEqual(refused);
  });

  it("gives a child the per-dimension minimum of its plan's envelope and its carve, over seeded random envelopes and carves", () => {
    const random = seededRandom(7);
    const next = (n: number) => Math.floor(random.next() * n);
    const value = (d: string) =>
      d === "cost_usd" ? { coefficient: String(next(5000)), scale: next(4) } : next(1000);
    const asNumber = (v: unknown): number =>
      v === "not-enforced"
        ? Infinity
        : typeof v === "number"
          ? v
          : Number((v as { coefficient: string }).coefficient) /
            10 ** (v as { scale: number }).scale;
    let tightened = 0;
    for (let trial = 0; trial < 200; trial++) {
      const budget = Object.fromEntries(
        BUDGET_DIMENSIONS.map((d) => [d, next(4) === 0 ? "not-enforced" : value(d)]),
      );
      const carve = Object.fromEntries(
        BUDGET_DIMENSIONS.flatMap((d) => (next(3) === 0 ? [] : [[d, value(d)]])),
      ) as BudgetVector;
      const planEnvelope = { ...ENVELOPE, budget } as ExecutionEnvelopePolicy;
      const child = childExecutionEnvelope(planEnvelope, carve);
      for (const d of BUDGET_DIMENSIONS) {
        const c = (carve as Record<string, unknown>)[d];
        expect(asNumber(child.budget[d]), `${trial} ${d}`).toBe(
          Math.min(asNumber(budget[d]), c === undefined ? Infinity : asNumber(c)),
        );
        expect([budget[d], c]).toContainEqual(child.budget[d]);
      }
      expect({ ...child, budget: undefined }).toEqual({ ...planEnvelope, budget: undefined });
      tightened += BUDGET_DIMENSIONS.filter(
        (d) => JSON.stringify(child.budget[d]) !== JSON.stringify(budget[d]),
      ).length;
      expect(checkEffectiveExecutionEnvelope(planEnvelope, child, carve).ok).toBe(true);
      // Recorded as a top-level run, the child envelope is admitted only when the carve tightened nothing.
      expect(checkEffectiveExecutionEnvelope(planEnvelope, child).ok).toBe(
        JSON.stringify(child.budget) === JSON.stringify(planEnvelope.budget),
      );
    }
    // The draws exercise both sides: many dimensions tightened by the carve, decimals among them.
    expect(tightened).toBeGreaterThan(500);
  });

  it("compose names no budget import: the resolver is injected (T8's graph gate checks the package edges)", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as Record<string, Record<string, string> | undefined>;
    for (const field of [
      "dependencies",
      "peerDependencies",
      "optionalDependencies",
      "devDependencies",
    ]) {
      expect(Object.keys(pkg[field] ?? {})).not.toContain("@heniochos/budget");
    }
    const src = new URL("../src/", import.meta.url).pathname;
    for (const f of readdirSync(src)) {
      expect(readFileSync(join(src, f), "utf8"), f).not.toMatch(/@heniochos\/budget/u);
    }
  });
});
