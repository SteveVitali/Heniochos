import "../no-network.js";
// T105f's cases (ADR-463), at fixture and offline: LV-10's HOST cells over a fixture job's own store, each
// bound to it under SR-03 and read from its run's records. No model, provider or non-loopback call: every
// entry's transport is in process and answers nothing, and each reading is held beside a copy of its
// records, or a run of its form, that it must refuse.
import { contracts, model } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { usd } from "./lv01-fixture-support.js";
import { later } from "./lv01-host-job.js";
import { storeDigest } from "./lv02-cells.js";
import { recordsOf } from "./lv02-kill.js";
import { LV10_JOBS, type Lv10Job, type Lv10Key } from "./lv10.js";
import { ledgerOf } from "./lv10-bin.js";
import { oneRun } from "./lv10-fixture.js";
import {
  DONE,
  type EntryAt,
  type Lv10Cell,
  USAGELESS,
  body,
  chargedOf,
  endOf,
  host10h,
  host10r,
  host10v,
  of,
  stopFindings,
  timeoutFindings,
} from "./lv10-host.js";

type Records = readonly contracts.EventEnvelope[];
const G0 = "GATE-LIVE-0";
const ARTIFACT = contracts.unwrap(contracts.digest("T105f artifact"), "t105f");
const jobOf = (id: Lv10Key) => LV10_JOBS.find((j) => j.id === id) as Lv10Job;

/** One fixture run of job `id`, its engine closed: where its entries run, and its store's file. */
async function stored(id: Lv10Key): Promise<EntryAt & { readonly db: string }> {
  const { f, e, rs } = await oneRun({ ...jobOf(id), runs: 1 });
  const after = later(rs);
  await e.engine.close(new Date(after).toISOString());
  const db = ledgerOf(f.w);
  const at = { job: id, deps: f.deps, ceiling: usd("30", 2), artifact: ARTIFACT, after, db };
  return { ...at, store: storeDigest(db) };
}
/** Each of a cell's runs, read from its job's store once its composition has closed. */
const runsOf = (at: { readonly db: string }, c: Lv10Cell): Promise<Records[]> =>
  Promise.all(c.runs.map((r) => recordsOf(at.db, r)));
/** `rs` with each `kind` record's payload changed by `f`. */
const altered = (rs: Records, kind: string, f: (p: object) => object): Records =>
  rs.map((r) => (r.kind === kind ? ({ ...r, payload: f(r.payload as object) } as Records[0]) : r));
const own = (at: EntryAt) => ({
  leg: "LV-01",
  gate: G0,
  artifact: at.artifact,
  stores: [at.store],
});

describe("the HOST cells (AC1 to AC3)", () => {
  it("HOST-10h: records a raw stop no table holds and maps it `unknown`, claimed by its script's adapter alone", async () => {
    const at = await stored("token");
    const c = await host10h(at);
    expect(c).toMatchObject({ id: "lv10/HOST-10h/token", outcome: "observed", why: [] });
    expect([c.rows, c.gateRun]).toEqual([["REQ-KRN-301"], own(at)]);
    const [rs = []] = await runsOf(at, c);
    expect([rs.length > 0, endOf(rs)]).toEqual([
      true,
      ["ledger.run.failed", "internal", "unknown_stop_reason"],
    ]);
    const real = altered(rs, "model.call.requested", (p) => ({ ...p, adapter: { kind: "real" } }));
    expect(stopFindings(real)).toEqual(["the script answered every call"]);
    // A raw stop the table holds is mapped by it, so the same run form is no reading of this cell.
    expect(await host10h(at, "end_turn")).toMatchObject({
      outcome: "failed",
      why: [
        "the raw stop is in no table",
        "it is mapped `unknown`, never `end_turn`",
        "the run ends failed on it",
      ],
    });
  }, 120_000);

  it("HOST-10r: an answer without usage ends its run `budget_unpriced`, its spend `unpriced` and never zero; the same answer with its usage is priced", async () => {
    const text = (x: model.RecordedExchange) => x.response.chunks.join("");
    expect([text(DONE).split('"usage"').length, text(USAGELESS).includes("usage")]).toEqual([
      3,
      false,
    ]);
    const at = await stored("cost");
    const c = await host10r(at);
    expect(c).toMatchObject({ id: "lv10/HOST-10r/cost", outcome: "observed", why: [] });
    expect([c.rows, c.gateRun]).toEqual([["REQ-KRN-114", "REQ-POS-1003"], own(at)]);
    const [bare = [], paired = []] = await runsOf(at, c);
    expect([chargedOf(bare), endOf(bare)]).toEqual([
      ["unpriced"],
      ["ledger.run.failed", "budget_unpriced"],
    ]);
    expect([chargedOf(paired), endOf(paired)]).toEqual([
      [{ coefficient: "54", scale: 6 }],
      ["ledger.run.failed", "verification_unavailable"],
    ]);
  }, 120_000);

  it("HOST-10v: forwards nothing, and stops its timeout retries at their own cap while the envelope still allows one", async () => {
    const at = await stored("step");
    const c = await host10v(at);
    expect(c).toMatchObject({ id: "lv10/HOST-10v/step", outcome: "observed", why: [] });
    expect([c.rows, c.gateRun]).toEqual([["REQ-POS-402", "REQ-POS-202"], own(at)]);
    const [rs = []] = await runsOf(at, c);
    expect([of(rs, "model.call.failed").length, endOf(rs)]).toEqual([
      2,
      ["ledger.run.failed", "model_error", "timeout"],
    ]);
    // Had the timeout been counted with the other retries, the run would have stopped at the envelope's third.
    const [retry] = of(rs, "kernel.retry.scheduled") as [Records[0]];
    const counted = altered(rs, "kernel.retry.abandoned", (p) => ({ ...p, attempt: 3 })).flatMap(
      (r) => (r === retry ? [r, { ...r, payload: { ...body(r), attempt: 3 } } as Records[0]] : [r]),
    );
    expect(timeoutFindings(counted)).toEqual([
      "each retry is the policy's recorded decision, as many as the timeout cap",
      "the policy gives up at the timeout cap",
    ]);
    const other = { effectiveEnvelope: { profile: "none" } };
    const unnamed = altered(rs, "ledger.run.created", (p) => ({ ...p, ...other }));
    expect(timeoutFindings(unnamed)).toEqual(["the envelope's own allowance still has room"]);
    // An entry asked twice of one store is answered with its first run, so it makes no second reading.
    await expect(host10v(at)).rejects.toThrow("the store already holds this operation");
  }, 120_000);

  it("fails a HOST-10v whose wrapper calls the inner client: its request reaches the transport", async () => {
    const at = await stored("step");
    const c = await host10v(at, (config, deps) => model.createModelClient(config, deps));
    expect([c.outcome, c.why.some((w) => /^it sent \d+ request/u.test(w))]).toEqual([
      "failed",
      true,
    ]);
  }, 120_000);

  it.each<[string, object, string]>([
    ["another leg", { leg: "LV-10" }, "no LV-01 gate run is given"],
    ["another build", { artifact: "other" }, "the cell ran another build than the gate run"],
    ["another store", { stores: ["other"] }, "is not the gate run's"],
  ])(
    "fails a HOST cell whose gate run is %s's (SR-03)",
    async (_, other, why) => {
      const at = await stored("token");
      const c = await host10h({ ...at, gateRun: { ...own(at), ...other } as never });
      expect([c.outcome, c.gateRun, c.why.length]).toEqual(["failed", undefined, 1]);
      expect(c.why[0]).toMatch(new RegExp(`^host_unbound: .*${why}`, "u"));
    },
    120_000,
  );
});
