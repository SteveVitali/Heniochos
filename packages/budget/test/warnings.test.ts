// T77a AC2 (REQ-KRN-134; Amendment 2, choices 1–7; K1:870, :883): `budget.limit.warned`. Each charged
// dimension driven past its warn fraction records one warning after the charge's record, on what is
// consumed with no reservation in flight counted, exactly at the fraction; never for a deadline, the
// depth, a dimension not enforced or a ceiling of 0; never a stop; once a run, across a rebuild; and a
// fraction outside (0, 1) is refused. An oracle over the recorded stream fails each seeded mutant.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type Decimal, RefusedError, check, compareDecimal } from "@heniochos/contracts";
import type { CallOutcome } from "@heniochos/contracts/harness";
import { type ExecutionGuard, createExecutionGuard } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  LOOSE,
  RUN,
  TARIFF,
  estimate,
  rig,
  stream,
  usageOf,
  usd,
  withLimit,
} from "./fixtures/guard.fixture.js";

const SCHEMA = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../contracts/schemas/budget-limit-warned.1.json", import.meta.url)),
    "utf8",
  ),
) as object;
const ok = (sandboxMs?: number) =>
  [
    { kind: "ok", tool: "exec", result: { label: "fixture" } } as unknown as CallOutcome,
    sandboxMs === undefined ? undefined : { sandboxMs },
  ] as const;
const label = (a: { verdict: string; outcome?: { kind: string; dimension?: string } }) =>
  a.verdict === "stop" ? (a.outcome?.dimension ?? a.outcome?.kind ?? "stop") : a.verdict;
/** One model call of `input` and `output` tokens; its label is the first non-admit verdict. */
const call = async (g: ExecutionGuard, attempt: string, input: number, output: number) => {
  const before = await g.beforeModelCall({
    attempt,
    purpose: "main",
    request: estimate(100),
    output: 50,
    tariff: TARIFF,
  });
  return before.verdict === "admit"
    ? label(await g.afterResponse(attempt, usageOf(input, output)))
    : label(before);
};
const warnings = async (r: Awaited<ReturnType<typeof rig>>) =>
  (await stream(r.ledger)).filter((e) => e.kind === "budget.limit.warned");

/** Each consumable counter: its ceiling (10 units), and one unit of charge, labelled by its admission. */
const UNITS: readonly [
  string,
  number | Decimal,
  (g: ExecutionGuard, i: number) => Promise<string>,
][] = [
  ["steps", 10, async (g) => label(await g.admit({ kind: "step" }))],
  [
    "tool_calls",
    10,
    async (g) =>
      ((a) => (a === "admit" ? g.onToolOutcome(...ok()).then(label) : a))(
        label(await g.admit({ kind: "tool", tool: "exec" })),
      ),
  ],
  ["sandbox_ms", 1000, async (g) => label(await g.onToolOutcome(...ok(100)))],
  ["spawns", 10, async (g) => ((s) => ("code" in s ? s.code : "admit"))(await g.onSpawn({}))],
  ["model_calls", 10, (g, i) => call(g, `m-${i}`, 10, 5)],
  ["input_tokens", 1000, (g, i) => call(g, `i-${i}`, 100, 0)],
  ["output_tokens", 500, (g, i) => call(g, `o-${i}`, 0, 50)],
  ["total_tokens", 1500, (g, i) => call(g, `t-${i}`, 100, 50)],
  ["cost_usd", usd("200", 2), (g, i) => call(g, `c-${i}`, 100, 50)],
];

describe("a warning at the warn fraction (REQ-KRN-134)", () => {
  it.each(UNITS)(
    "%s: one record at exactly 0.8, after its charge, never a stop, and none again from a rebuilt guard",
    async (dimension, ceiling, unit) => {
      const r = await rig(withLimit(LOOSE, dimension, ceiling));
      let g = r.guard;
      for (let i = 1; i <= 11; i += 1) {
        // A guard rebuilt over the run after the warning: counters fold from the warning's snapshot (D-T43-9).
        g = i === 9 ? r.reopen() : g;
        const verdict = await unit(g, i);
        const all = await stream(r.ledger);
        const w = all.filter((e) => e.kind === "budget.limit.warned");
        expect(verdict, `unit ${i}`).toBe(
          i <= 10 ? "admit" : dimension === "spawns" ? "spawn_refused" : dimension,
        );
        expect(w.length, `unit ${i}`).toBe(i < 8 ? 0 : 1);
        if (i === 8) {
          const consumed = ((await g.view()).consumed as Record<string, unknown>)[dimension];
          const { remaining, ...named } = w[0]?.payload ?? {};
          expect(named).toMatchObject({
            dimension,
            ceiling,
            consumed,
            fraction: { coefficient: "8", scale: 1 },
          });
          expect(
            typeof ceiling === "number"
              ? remaining === ceiling - (consumed as number)
              : compareDecimal(remaining as Decimal, usd("40", 2)) === "equal",
          ).toBe(true);
          // After the charge's own record where it has one (a model call's); a counter's charge has none.
          const before = all[all.indexOf(w[0] as (typeof all)[number]) - 1];
          expect(
            ["steps", "tool_calls", "sandbox_ms", "spawns"].includes(dimension)
              ? all.every((e) => e.kind !== "budget.usage.consumed")
              : before?.kind === "budget.usage.consumed",
          ).toBe(true);
          expect(check(SCHEMA, w[0]?.payload).ok).toBe(true);
        }
      }
    },
  );

  it("warns 100 at exactly 80, and at half under a fraction of 0.5", async () => {
    const at = async (ceiling: number, fraction?: Decimal) => {
      const r = await rig(withLimit(LOOSE, "steps", ceiling), {
        ...(fraction ? { config: { warnFraction: fraction } } : {}),
      });
      for (let i = 1; i <= ceiling; i += 1) {
        await r.guard.admit({ kind: "step" });
        if ((await warnings(r)).length > 0) {
          return i;
        }
      }
      return undefined;
    };
    expect([await at(100), await at(10, usd("5", 1)), await at(10, usd("50", 2))]).toEqual([
      80, 5, 5,
    ]);
  });

  it("never warns a deadline, the depth, a dimension not enforced or a ceiling of 0", async () => {
    const tight = withLimit(
      withLimit(
        withLimit(withLimit(LOOSE, "turn_wall_ms", 1000), "run_wall_ms", 1000),
        "recursion_depth",
        10,
      ),
      "input_tokens",
      "not-enforced",
    );
    const r = await rig(tight, { config: { depth: 9 } });
    await r.guard.admit({ kind: "turn" });
    r.clock.advance(900);
    expect(label(await r.guard.tick())).toBe("admit");
    expect("carve" in (await r.guard.onSpawn({}))).toBe(true);
    expect(await call(r.guard, "n-1", 5000, 10)).toBe("admit");
    expect(await warnings(r)).toEqual([]);
    const zero = await rig(withLimit(LOOSE, "sandbox_ms", 0));
    expect(label(await zero.guard.onToolOutcome(...ok(5)))).toBe("sandbox_ms");
    expect(await warnings(zero)).toEqual([]);
  });

  it("refuses a fraction of 0, of 1 or above, a float or a malformed decimal, config_invalid", async () => {
    const r = await rig();
    const make = (warnFraction: unknown) => {
      try {
        createExecutionGuard(
          {
            policy: LOOSE,
            run: RUN,
            account: ACCOUNT,
            principal: "p",
            ...(warnFraction === undefined ? {} : { warnFraction }),
          } as never,
          { meter: r.meter, sink: r.ledger.sink(RUN), reader: r.ledger },
        );
        return "built";
      } catch (e) {
        return e instanceof RefusedError ? e.refusal.code : "untyped";
      }
    };
    expect(
      [usd("0", 0), usd("1", 0), usd("10", 1), usd("12", 1), 0.8, usd("8", 19)].map(make),
    ).toEqual(Array(6).fill("config_invalid"));
    expect([make(usd("5", 1)), make(undefined)]).toEqual(["built", "built"]);
  });
});

/** The property over a recorded stream for one token dimension: violations, empty when it holds. */
function oracle(
  all: readonly { kind: string; payload: Record<string, unknown> }[],
  dimension: "total_tokens",
  ceiling: number,
): string[] {
  const out: string[] = [];
  let used = 0;
  let pending = false;
  for (const e of all) {
    if (e.kind === "budget.usage.consumed") {
      const was = used;
      used += (e.payload.charged as Record<string, number>)[dimension] ?? 0;
      pending ||= was * 10 < 8 * ceiling && used * 10 >= 8 * ceiling;
    } else if (e.kind === "budget.limit.warned" && e.payload.dimension === dimension) {
      if (!pending) {
        out.push(`a warning at ${used}, not after the charge that reached the fraction`);
      }
      if (e.payload.consumed !== used || e.payload.remaining !== ceiling - used) {
        out.push(`a warning naming ${String(e.payload.consumed)}, not ${used}`);
      }
      pending = false;
    }
  }
  return pending ? [...out, "no warning after the charge that reached the fraction"] : out;
}

describe("the warning counts no reservation in flight, and warns once (REQ-KRN-134)", () => {
  it("warns at the response that reaches the fraction, not beside a bound in flight; each mutant fails the oracle", async () => {
    const r = await rig(withLimit(LOOSE, "total_tokens", 1000));
    const go = (attempt: string) =>
      r.guard.beforeModelCall({
        attempt,
        purpose: "main",
        request: estimate(100),
        output: 50,
        tariff: TARIFF,
      });
    expect([label(await go("p-1")), label(await go("p-2"))]).toEqual(["admit", "admit"]);
    // 700 consumed with 150 in flight: 850 would pass 800 only if the bound in flight were counted.
    await r.guard.afterResponse("p-1", usageOf(500, 200));
    expect(await warnings(r)).toEqual([]);
    await r.guard.afterResponse("p-2", usageOf(60, 40));
    const real = await stream(r.ledger);
    expect(oracle(real, "total_tokens", 1000)).toEqual([]);
    const warned = real.find((e) => e.kind === "budget.limit.warned");
    expect(warned?.payload).toMatchObject({ consumed: 800, remaining: 200 });
    // Seeded mutants: a guard that counts the bound in flight warns after the first response instead; one that warns twice repeats the record.
    const first = real.findIndex((e) => e.kind === "budget.usage.consumed");
    const inFlight = [
      ...real.slice(0, first + 1),
      { ...(warned as (typeof real)[number]), payload: { ...warned?.payload, consumed: 700 } },
      ...real.slice(first + 1).filter((e) => e !== warned),
    ];
    expect(oracle(inFlight, "total_tokens", 1000).length).toBeGreaterThan(0);
    expect(oracle([...real, warned as (typeof real)[number]], "total_tokens", 1000)).not.toEqual(
      [],
    );
  });
});
