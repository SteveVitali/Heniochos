import "../no-network.js";
// T105 (ADR-453): LV-10's spend reading over runs at fixture (P3, AC5), each kind of call by its read: a
// priced call; a released reservation; a call cut in process, in P8's three forms; a lease refusal; and
// INJ-10e's named calls. A run whose calls have no read holds a leg job at its step. The release, and the
// lease gate's deny in the form attempt 3 of LV-01 recorded it (E29), join a real run's records in the
// case, since no request at fixture reaches the broker and no run here is resumed.
import { budget, contracts, type contractsCompute, kernel } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { LIMITS, NAME } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type eventsOf, spendOf } from "./lv01.js";
import { TARIFF, usd } from "./lv01-fixture-support.js";
import { LV10_JOBS, type Lv10Job, type Lv10Key, lv10Input } from "./lv10.js";
import { cutMid, lv10Journal, oneRun, refusing } from "./lv10-fixture.js";
import { type Lv10Spend, lv10Spend, totalOf } from "./lv10-spend.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
type Ran = Awaited<ReturnType<typeof oneRun>>;
const ZERO = usd("0", 0);
const jobOf = (id: Lv10Key): Lv10Job => ({
  ...(LV10_JOBS.find((x) => x.id === id) as Lv10Job),
  form: "in-process",
  runs: 1,
});
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const firstOf = (rs: Records, kind: string) => rs.find((r) => r.kind === kind);
/** The tariff's price of `r`'s request at its hard bound: its estimate, the error bound and the output cap. */
const boundOf = (rs: Records) => {
  const e = body(firstOf(rs, "model.call.requested")).estimate as {
    inputTokens: { value: string; errorBound: string };
  };
  const input = Number(e.inputTokens.value) + Number(e.inputTokens.errorBound);
  const amount = budget.priceTokens(TARIFF, input, LIMITS.maxOutputTokens);
  return { currency: "USD" as const, amount };
};
const read = (x: Ran, o: { named?: readonly string[]; events?: Records } = {}) =>
  lv10Spend(x.e, x.run, { tariff: TARIFF, ...o });
/** Each part's comparison with `want` (none: zero), and the refusals. */
const partsOf = (s: Lv10Spend | undefined, want: Partial<Lv10Spend>) =>
  s && [
    ...(["priced", "released", "cut", "errored"] as const).map((k) =>
      contracts.compareMoney(s[k], want[k] ?? ZERO),
    ),
    s.unforwarded,
  ];
const EQUAL = (unforwarded = 0) => ["equal", "equal", "equal", "equal", unforwarded];
/** A leg job's end where its one step's cost is `s`' total, or unknown. */
async function jobEnd(s: Lv10Spend | undefined) {
  const admission = await lv10Journal(tempRoot("lv10-spend"));
  const plan = planLegJob(lv10Input(jobOf("cancel"), NAME));
  const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
  if ("code" in admitted) {
    return admitted.code;
  }
  const step = async () => (s ? { cost: totalOf(s) } : {});
  return (await runLegJob(admitted, { ...admission, clock: () => 0, step })).outcome;
}
/** The lease gate's refusal, forwarding nothing (E29); `more` changes it. */
const deny = (more: Partial<contractsCompute.EgressRequestDecidedBody> = {}) => {
  const payload = {
    seq: "1",
    mode: "route",
    verdict: "deny",
    basis: "budget_exhausted",
    status: 403,
    method: "POST",
    bytes: { request: 0, response: 0 },
    durationMs: 4,
    scrubbed: 0,
    ...more,
  };
  return { kind: "egress.request.decided", payload } as unknown as Records[number];
};
const attemptOf = (x: Ran, call = 1) => kernel.attemptId(x.run, call, 1);

describe("LV-10's spend reading (P3, AC5)", () => {
  it("reads a run of priced calls as T101's reading does, with every other part zero", async () => {
    const x = await oneRun(jobOf("step"));
    const priced = (await spendOf(x.e, x.run)) as contracts.Money;
    expect(contracts.compareMoney(priced, usd("54", 6))).toBe("equal");
    expect(partsOf(await read(x), { priced })).toEqual(EQUAL());
  }, 120_000);

  it("charges a released reservation what its record states, apart, and never prices the run below it", async () => {
    const x = await oneRun(jobOf("step"));
    const at = x.rs.findIndex((r) => r.kind === "model.call.completed");
    const failed = { call: 1, attempt: 1, error: { class: "aborted", retryable: false } };
    const amount = boundOf(x.rs).amount;
    const released = {
      attempt: attemptOf(x),
      charged: { input_tokens: 0, output_tokens: 0, cost_usd: amount },
      basis: { input_tokens: "estimated", output_tokens: "estimated", cost_usd: "priced" },
    };
    // Call 1 as a crash leaves it and a resume closes it: failed with no cost, its reservation released.
    const events = [
      ...x.rs.slice(0, at),
      { ...(x.rs[at] as Records[number]), kind: "model.call.failed", payload: failed },
      { kind: "budget.reservation.released", payload: released },
      ...x.rs.slice(at + 1).filter((r) => body(r).attempt !== attemptOf(x)),
    ] as Records;
    const spend = await read(x, { events });
    expect(partsOf(spend, { priced: usd("27", 6), released: boundOf(x.rs) })).toEqual(EQUAL());
  }, 120_000);

  it("charges a call a cancel cut its consumed bound, estimated and apart, so its job completes; T101's reading holds it", async () => {
    const x = await oneRun(jobOf("cancel"), { hooks: cutMid("return") });
    const spend = await read(x);
    expect(partsOf(spend, { cut: boundOf(x.rs) })).toEqual(EQUAL());
    expect([await spendOf(x.e, x.run), await jobEnd(spend), await jobEnd(undefined)]).toEqual([
      undefined,
      "completed",
      "held",
    ]);
    // The provider's own input count, where the client's `aborted` end carries it, with the output bound.
    const drained = await oneRun(jobOf("cancel"), { hooks: cutMid("drain") });
    const cut = {
      currency: "USD" as const,
      amount: budget.priceTokens(TARIFF, 3, LIMITS.maxOutputTokens),
    };
    expect(partsOf(await read(drained), { cut })).toEqual(EQUAL());
    // The same abort with no stop recorded after it, and a stream that threw, have no read.
    const unstopped = x.rs.filter((r) => r.kind !== "kernel.interrupt.applied");
    const thrown = await oneRun(jobOf("cancel"), { hooks: cutMid("throw") });
    expect([await read(x, { events: unstopped }), await read(thrown)]).toEqual([
      undefined,
      undefined,
    ]);
  }, 120_000);

  it("reads a lease refusal at zero on its own deny alone, one call to a deny; any other 403 is unknown", async () => {
    const x = await oneRun(jobOf("step"), { exchange: () => refusing(403, "permission_error") });
    const over = (...d: Records) => read(x, { events: [...x.rs, ...d] });
    expect(partsOf(await over(deny()), {})).toEqual(EQUAL(1));
    expect([
      await over(),
      await over(deny({ verdict: "permit", basis: "grant" as never })),
      await over(deny({ basis: "default_deny" as never })),
      await read(x, { events: [deny(), ...x.rs] }),
    ]).toEqual([undefined, undefined, undefined, undefined]);
  }, 120_000);

  it.each([
    [404, "not_found_error"],
    [401, "authentication_error"],
  ])(
    "charges INJ-10e's named %i its consumed bound, named apart, and leaves the same call unnamed unknown, holding the job",
    async (status, type) => {
      const x = await oneRun(jobOf("token"), { exchange: () => refusing(status, type) });
      const spend = await read(x, { named: [attemptOf(x)] });
      expect(partsOf(spend, { errored: boundOf(x.rs) })).toEqual(EQUAL());
      const others = [await read(x), await read(x, { named: [attemptOf(x, 2)] })];
      expect([others, await jobEnd(others[0])]).toEqual([[undefined, undefined], "held"]);
    },
    120_000,
  );
});
