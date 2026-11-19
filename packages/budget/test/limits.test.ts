// T43 AC7 (REQ-POS-1014): one generated fires test per configured limit. The generated set is every
// budget dimension the guard enforces at C0 and every guard of the execution envelope, each with its
// load; S4 passes each over the real guard; a mutant guard that ignores one limit, or every limit, has
// those limits reported inert (`limit-never-fires`), and a C1 limit configured at C0 is refused at
// construction rather than left inert. The envelope's timeouts are the kernel's to enforce: their fires
// tests are T65's (D-T43-1).
import { BUDGET_DIMENSIONS } from "@heniochos/contracts/run";
import { type Admission, type ExecutionGuard, createExecutionGuard } from "@heniochos/budget";
import { runStandalone } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { LOOSE, withLimit } from "./fixtures/guard.fixture.js";
import { CONFIGURED_LIMITS, LIMIT_LOADS, limitCases } from "./limits.js";

const SUBJECT = { version: "0.3.0", implDigest: `sha256:${"5".repeat(64)}` } as const;
const s4 = async (wrap?: (g: ExecutionGuard) => ExecutionGuard) =>
  (
    await runStandalone(
      { part: "budget", tier: "C0", limits: limitCases(wrap) },
      { subject: SUBJECT },
    )
  ).knobs;
/** A mutant guard: every stop the predicate matches is admitted instead (and, with `spawns`, every spawn carved), so that limit has no effect. */
const ignoring =
  (match: (a: Admission) => boolean, spawns = false) =>
  (g: ExecutionGuard): ExecutionGuard => {
    const keep = async (a: Promise<Admission>): Promise<Admission> =>
      ((x) => (match(x) ? { verdict: "admit" } : x))(await a);
    return {
      ...g,
      admit: (d) => keep(g.admit(d)),
      beforeModelCall: (c) => keep(g.beforeModelCall(c)),
      afterResponse: (a, u) => keep(g.afterResponse(a, u)),
      onToolOutcome: (o, m) => keep(g.onToolOutcome(o, m)),
      tick: (n) => keep(g.tick(n)),
      onSpawn: spawns ? async () => ({ carve: {} }) : g.onSpawn.bind(g),
    };
  };
const exhaustedOn = (dimension: string) => (a: Admission) =>
  a.verdict === "stop" &&
  a.outcome.kind === "budget_exhausted" &&
  a.outcome.dimension === dimension;

describe("every configured limit fires (REQ-POS-1014)", () => {
  it("generates one case per limit the guard enforces: the C0 budget dimensions and every guard", () => {
    expect([...CONFIGURED_LIMITS].sort()).toEqual([...LIMIT_LOADS].sort());
    expect([...CONFIGURED_LIMITS].sort()).toEqual(
      [
        ...BUDGET_DIMENSIONS.filter((d) => d !== "ledger_events"),
        ...Object.keys(LOOSE.guards),
      ].sort(),
    );
  });

  it("shows each one firing below its boundary and holding at and above it", async () => {
    const knobs = await s4();
    expect(knobs.map((k) => `${k.name} ${k.outcome}`).sort()).toEqual(
      CONFIGURED_LIMITS.map((l) => `${l} passed`).sort(),
    );
  }, 60_000);

  it("reports a limit inert when a mutant guard ignores it, and every limit when it ignores all", async () => {
    const one = await s4(ignoring(exhaustedOn("model_calls")));
    expect(one.filter((k) => k.outcome !== "passed").map((k) => `${k.name} ${k.reason}`)).toEqual([
      "model_calls limit-never-fires",
    ]);
    const all = await s4(ignoring((a) => a.verdict !== "admit", true));
    expect(
      all
        .filter((k) => k.reason === "limit-never-fires")
        .map((k) => k.name)
        .sort(),
    ).toEqual([...CONFIGURED_LIMITS].sort());
  }, 60_000);

  it("refuses a C1 limit configured at C0 at construction instead of leaving it inert", () => {
    const refused = () =>
      createExecutionGuard(
        {
          policy: withLimit(LOOSE, "ledger_events", 100),
          run: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r-1" },
          account: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, id: "a" },
          principal: "p",
        } as never,
        { meter: {}, sink: {}, reader: {} } as never,
      );
    expect(refused).toThrow(
      expect.objectContaining({
        refusal: expect.objectContaining({ code: "limit_unsupported" }) as unknown,
      }),
    );
  });
});
