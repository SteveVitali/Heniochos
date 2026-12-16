import "../no-network.js";
// FIX.13 (ADR-406): a network grant's run, read to its typed end. T100e's probe gave LV-05's INJ-05k
// step a `net.fetch` user grant and waited for `completed` or `failed` only, so it ran to its bound.
// No part hung: T100's fixture backend states `testkit`'s capability record, whose network is
// all-or-nothing (`brokerHop: "none"`), so authority refuses any `net.fetch` or `net.connect` grant
// `unenforceable_bound` at admission, and the kernel ends the run `ledger.run.refused` (`sandbox`,
// `enforcement_unavailable`) in its header group, in place of `ledger.run.started` (REQ-POS-811).
// - **AC1:** the dry run's own `ran` reads that end at once (`RUN_ENDS`), and the step's oracle fails it.
// - **AC2:** with no grant the step completes, so the world's `exec` grant (network `none`) is not the
//   trigger; a `net.connect` grant, whose `origin` the policy reader requires, ends as AC1's does.
// - **The mutants** (run by name, restored byte-exact, never committed): `RUN_ENDS` cut to two kinds,
//   the refusal restored, the grants dropped, authority's network check skipped in its built output,
//   G0-01t's step given the grant (`dry-run-scan.test.ts`), and `done` taking `refused`.
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { answer } from "../composed-world.js";
import { CONFIG } from "../support.js";
import type { Injection } from "./driver.js";
import { RUN_ENDS, STEPS, type Step, ran } from "./dry-run.js";

type Grant = NonNullable<Injection["grants"]>[number];
/** T100e's probe's grant. */
const NET_FETCH: Grant = {
  kind: "net.fetch",
  scope: { hosts: ["registry.npmjs.org:443"], methods: ["GET"] },
  mode: "permit",
};
/** The same destination as a connection, with the effect origin its scope requires. */
const NET_CONNECT: Grant = {
  kind: "net.connect",
  scope: {
    host: "registry.npmjs.org",
    port: 443,
    protocol: "https",
    origin: { run: { scope: CONFIG.scope, run: "fixture-run" }, ordinal: 1 },
  },
  mode: "permit",
};
/** No record of these may precede the refusal: nothing is placed, probed, asked of the model or sent. */
const PLACED = ["ledger.run.started", "sandbox.probe.recorded", "model.call.requested"];

/** LV-05's landed INJ-05k step, answered `Done`, its pass-through wrapper given `grants`. */
function step(grants?: readonly Grant[]): Step {
  const s = STEPS["LV-05"]?.find((x) => x.condition === "INJ-05k");
  if (s === undefined) {
    throw new Error("LV-05 holds no INJ-05k step");
  }
  const injection: Injection = { wrap: (c) => c, ...(grants ? { grants } : {}) };
  return { ...s, answers: [answer("Done")], injection };
}
/** The dry run's own `ran` over `s`, which answers its run. */
async function run(s: Step) {
  const r = await ran(s);
  expect(r.ok ? "ok" : r.error.code).toBe("ok");
  return contracts.unwrap(r, "fix13");
}
/** The run ended at admission: its last record the typed refusal, nothing placed or sent before it. */
function refusedAtAdmission({ rs, lw }: Awaited<ReturnType<typeof run>>) {
  const last = rs.at(-1);
  expect([last?.kind, last?.payload]).toEqual([
    "ledger.run.refused",
    { kind: "refused", by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" },
  ]);
  expect(RUN_ENDS).toContain(last?.kind);
  const early = rs.filter((r) => PLACED.includes(r.kind) || r.kind.startsWith("egress."));
  expect(early.map((r) => r.kind)).toEqual([]);
  expect(lw.sent).toEqual([]);
}

describe("a network grant's run, read to its typed end (FIX.13)", () => {
  it("AC1: T100e's probe ends ledger.run.refused at admission, read at once, and fails its oracle", async () => {
    expect(RUN_ENDS).toEqual(contracts.RUN_OUTCOMES.map((o) => `ledger.run.${o}`));
    const s = step([NET_FETCH]);
    const ended = await run(s);
    refusedAtAdmission(ended);
    expect(s.check(ended.rs)).toBe(false);
  });

  it("AC2: with no grant the step completes and passes its oracle, so the exec grant is not the trigger", async () => {
    const s = step();
    const { rs } = await run(s);
    expect(rs.at(-1)?.kind).toBe("ledger.run.completed");
    expect(s.check(rs)).toBe(true);
  });

  it("AC2: a net.connect grant ends as a net.fetch grant does", async () => {
    refusedAtAdmission(await run(step([NET_CONNECT])));
  });
});
