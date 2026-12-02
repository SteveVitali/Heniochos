import "./no-network.js";
// T94k.2 deliverable 4 (D-T67-3's `sdk` binding less its notice; ADR-233, ADR-234; ADR-322) on the composed
// run over SQLite: the kernel's late admission is bound on every fresh run, and it admits the static
// prefix once, `admitContext` over the stable and context tiers as the first request renders them, with
// `instructions`' `checkStaticPrefix` (spied here, unchanged) and the envelope's `steps`, `model_calls` and
// `input_tokens` where enforced. A refusal ends the run `refused/budget_insufficient` with no model call.
// The test-only static budgets come through `ComposedRunSeams.budgets`.
import type * as ContextPart from "@heniochos/context";
import type * as InstructionsPart from "@heniochos/instructions";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it, vi } from "vitest";
import { type Composed, MODEL, composed, runScripted } from "./composed-support.js";

const seen = vi.hoisted(() => ({
  checks: [] as { size: number; ceilings: Record<string, unknown> }[],
  tiers: [] as { stable: number; context: number }[],
}));
vi.mock("@heniochos/instructions", async (original) => {
  const m = await original<typeof InstructionsPart>();
  return {
    ...m,
    checkStaticPrefix: (size: Parameters<typeof m.checkStaticPrefix>[0], ceilings: never) => {
      seen.checks.push({ size: size === "unknown" ? -1 : size.value, ceilings });
      return m.checkStaticPrefix(size, ceilings);
    },
  };
});
// Each request's tier counts, as its assembly record states them.
vi.mock("@heniochos/context", async (original) => {
  const m = await original<typeof ContextPart>();
  return {
    ...m,
    contextFromAssembly: (a: Parameters<typeof m.contextFromAssembly>[0]) => {
      const bound = m.contextFromAssembly(a);
      return {
        ...bound,
        assemble: async (...args: Parameters<typeof bound.assemble>) => {
          const r = await bound.assemble(...args);
          const t = r.ok ? r.value.record.tiers : undefined;
          if (t) {
            seen.tiers.push({ stable: t.stable.tokens.value, context: t.context.tokens.value });
          }
          return r;
        },
      };
    },
  };
});

/** The reference agent with its envelope's budget overridden by `set`. */
const enveloped = (set: object) => {
  const d = referenceCodingDefinition({ model: MODEL });
  return {
    ...d,
    plan: {
      ...d.plan,
      bindings: { ...d.plan.bindings, envelope: { profile: "default@1", set: { budget: set } } },
    },
  } as typeof d;
};
/** One run's outcome, its admission's checks and the requests it sent. */
async function admitted(
  k: Composed,
  n: number,
  o: Parameters<typeof runScripted>[3] = {},
): Promise<{
  outcome?: Record<string, unknown>;
  checks: number;
  sent: number;
  code?: string;
  first?: { stable: number; context: number };
}> {
  const [checks, sent, assembled] = [seen.checks.length, k.bodies.length, seen.tiers.length];
  const r = await runScripted(k, n, [], o);
  const exit = r.exit as { outcome?: Record<string, unknown>; refusal?: { code?: string } };
  const first = seen.tiers[assembled];
  return {
    ...(exit.outcome ? { outcome: exit.outcome } : {}),
    checks: seen.checks.length - checks,
    sent: k.bodies.length - sent,
    ...(exit.refusal?.code ? { code: exit.refusal.code } : {}),
    ...(first ? { first } : {}),
  };
}

describe("the static prefix's admission on every composed run (AC4)", () => {
  it("calls the helper once per admission with the counted size, which equals the first request's two tier counts", async () => {
    const k = await composed("prefix-once");
    const r = await admitted(k, 91);
    expect(r).toMatchObject({ outcome: { kind: "completed" }, checks: 1 });
    const check = seen.checks.at(-1);
    expect(check?.size).toBe((r.first?.stable ?? 0) + (r.first?.context ?? 0));
    // `default@1` enforces steps and calls; its `input_tokens` is not enforced, and `total_tokens` is never read in its place.
    expect(check?.ceilings).toEqual({ steps: 100, model_calls: 150 });
  });

  it("refuses an inconsistent prefix budget_insufficient with no model call, admits at equality, and refuses one token over a static budget", async () => {
    const k = await composed("prefix-refuse");
    const probe = await admitted(k, 92);
    const size = seen.checks.at(-1)?.size ?? 0;
    const tiers = probe.first ?? { stable: 0, context: 0 };
    expect(size).toBeGreaterThan(0);
    const one = (ceiling: number) => ({
      definition: enveloped({ steps: 1, input_tokens: ceiling }),
    });
    // One step times the prefix over the input ceiling: refused, with no model call.
    expect(await admitted(k, 93, one(size - 1))).toEqual({
      outcome: { kind: "refused", reason: "budget_insufficient", cause: "policy", by: "kernel" },
      checks: 1,
      sent: 0,
      code: "budget_insufficient",
    });
    // At equality the prefix is admitted, whatever the run's guard later does with its first request.
    const equal = await admitted(k, 94, one(size));
    expect([equal.checks, equal.code]).toEqual([1, undefined]);
    expect(equal.outcome?.reason).not.toBe("budget_insufficient");
    // A static tier one token over its declared budget is refused before the helper is asked.
    const over = await admitted(k, 95, { seams: { budgets: { stable: tiers.stable - 1 } } });
    expect([over.outcome?.reason, over.code, over.checks, over.sent]).toEqual([
      "budget_insufficient",
      "static_budget_exceeded",
      0,
      0,
    ]);
    const exact = await admitted(k, 96, { seams: { budgets: tiers } });
    expect([exact.outcome?.kind, exact.checks]).toEqual(["completed", 1]);
  });
});
