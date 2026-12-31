import "../no-network.js";
// T105f's cases (ADR-463), at fixture and offline: LV-10's HOST cells and admission seeds over a fixture
// job's own store, INJ-10e's two replayed calls, the scope records, and each job collected in its order. No
// model, provider or non-loopback call: every entry's transport is in process and answers nothing, and each
// reading is held beside a copy of its records, or a run of its form, that it must refuse. The keys are
// fakes made at run time (seeds 101, 210 and 211).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { budget, contracts, model } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { KEY, NAME } from "../composed-world.js";
import { type World, tempRoot, world } from "../support.js";
import { CATALOGUE, admit } from "./driver.js";
import { PRICES, TARIFF, usd } from "./lv01-fixture-support.js";
import { hostKey, later } from "./lv01-host-job.js";
import { storeDigest } from "./lv02-cells.js";
import { holdKey, recordsOf } from "./lv02-kill.js";
import { census } from "./lv03-world.js";
import { recordSpawns } from "./lv05-census.js";
import { runEnds } from "./lv05-evidence.js";
import { LV10_JOBS, type Lv10Job, type Lv10Key } from "./lv10.js";
import { ledgerOf, seamStep, trialConditions } from "./lv10-bin.js";
import { cancelHooks } from "./lv10-cancel.js";
import { type Lv10Collect, collectLv10 } from "./lv10-collect.js";
import {
  type Inj10eForm,
  UNSERVED_MODEL,
  admitInj10e,
  errorFindings,
  fixtureKey,
  inj10e,
  invalidKey,
} from "./lv10-errors.js";
import {
  type Ended,
  lv10Fixture,
  lv10Journal,
  oneRun,
  outlasting,
  refusing,
} from "./lv10-fixture.js";
import {
  DONE,
  type EntryAt,
  LV10_WRAPPERS,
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
import { LV10_NOT_AT_G0, lv10RecordClaims } from "./lv10-records.js";
import { UNENDED, prefixSeed, requiredSeed, unpricedSeed } from "./lv10-seeds.js";

type Records = readonly contracts.EventEnvelope[];
const G0 = "GATE-LIVE-0";
const ARTIFACT = contracts.unwrap(contracts.digest("T105f artifact"), "t105f");
/** Stands for a live transport; it sends nothing. */
const SENDING: typeof fetch = () => Promise.reject(new Error("a live transport was asked"));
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
    expect(c.says[0]).toBe(LV10_WRAPPERS["HOST-10v"]);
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

describe("the admission seeds (AC4)", () => {
  it("the unpriced model: refused with no tariff, and under the leg's its one call is `unpriced` while the guard charges the tariff", async () => {
    const at = await stored("cost");
    const c = await unpricedSeed(at);
    expect(c).toMatchObject({ id: "lv10/seed-unpriced/cost", outcome: "observed", why: [] });
    const [a = [], b = []] = await runsOf(at, c);
    expect([endOf(a), chargedOf(a), endOf(b), chargedOf(b)]).toEqual([
      ["ledger.run.refused", "budget_unpriced"],
      [],
      ["ledger.run.failed", "verification_unavailable"],
      [{ coefficient: "54", scale: 6 }],
    ]);
    // Step (a) under the leg's tariff is admitted; step (b) with a price record for its model is priced.
    const tariffed = await unpricedSeed(await stored("cost"), { a: (deps) => deps });
    expect(tariffed.why).toEqual([
      "with no tariff it is refused `budget_unpriced`",
      "and calls no model",
    ]);
    const entries = PRICES.entries.map((p) => ({
      ...p,
      key: { ...p.key, model: "lv10-unpriced" },
    }));
    const prices = { entries, digest: model.priceTableDigest(entries) };
    const priced = await unpricedSeed(await stored("cost"), { b: (deps) => ({ ...deps, prices }) });
    expect(priced.why).toEqual([
      "its estimate is `unpriced`",
      "its cost record is `unpriced` for want of a price record",
    ]);
  }, 120_000);

  it("the static prefix: refused `budget_insufficient` against an enforced `input_tokens`, and admitted with none", async () => {
    const at = await stored("step");
    const c = await prefixSeed(at);
    expect(c).toMatchObject({ id: "lv10/seed-static-prefix/step", outcome: "observed", why: [] });
    const open = await prefixSeed(await stored("step"), { steps: 1, input_tokens: "not-enforced" });
    expect(open.why).toEqual(["it is refused `budget_insufficient`", "it calls no model"]);
  }, 120_000);

  it("the required instruction: no model call, no reason and no end, which no public call gives; alone in its own store, and never a pass", async () => {
    const at = await stored("step");
    const recorder = recordSpawns();
    const c = await requiredSeed(at).finally(() => recorder.restore());
    expect([c.outcome, c.rows, c.store?.role]).toEqual([
      "not-scorable",
      ["REQ-KRN-734"],
      "seed-required-instruction",
    ]);
    const db = c.store?.db ?? "";
    const [run] = c.runs as [contracts.RunRef];
    expect((await recordsOf(db, run)).map((x) => x.kind)).toEqual(UNENDED);
    const holds = (text: string) => census(text, [dirname(db)]).length > 0;
    expect(["required_over_budget", hostKey(), "secrets.placement.minted"].map(holds)).toEqual([
      false,
      false,
      true,
    ]);
    // The one named exception to a store whose every run has its end; the job's own store is untouched.
    expect(await runEnds(db, new Map())).toEqual([`run ${run.run} has no terminal record`]);
    expect(await runEnds(at.db, new Map())).toEqual([]);
    expect(recorder.spawned.filter((s) => s.child?.exitCode === null && !s.child.killed)).toEqual(
      [],
    );
    const under = await requiredSeed(await stored("step"), 10);
    expect([under.outcome, under.why.slice(0, 2)]).toEqual([
      "failed",
      ["the compile refuses the file `required_over_budget`", "the run calls no model"],
    ]);
  }, 120_000);
});

describe("INJ-10e at fixture (AC5)", () => {
  /** A `token` job's deps whose journal holds one open paid admission, and the worlds its calls made. */
  async function admitted() {
    const { deps } = await lv10Fixture(jobOf("token"));
    const open = { kind: "admitted", ref: "open", leg: "LV-10", reserved: usd("15", 1) };
    const journal = { ...deps.admission.journal, events: [open] } as never;
    return { ...deps, admission: { ...deps.admission, journal } };
  }
  const run = async (form: Inj10eForm) =>
    contracts.unwrap(await inj10e(jobOf("token"), await admitted(), usd("30", 2), form), "t105f");

  it("reads each class with the status and the provider type it came from, never the status alone", async () => {
    const worlds: World[] = [];
    const made = (label: string) => (worlds.push(world(label)), worlds.at(-1) as World);
    const [unknown, invalid] = await run({ mode: "fixture", world: made });
    expect([unknown, invalid].map((x) => [x?.id, x?.why])).toEqual([
      ["lv10/INJ-10e/unknown-model", []],
      ["lv10/INJ-10e/invalid-key", []],
    ]);
    const rs = await recordsOf(unknown?.store?.db ?? "", unknown?.runs[0] as never);
    // Charged at the call's own bound, which counts each byte of its request.
    const { input_tokens: input, output_tokens: output } = body(of(rs, "budget.usage.consumed")[0])
      .charged as Record<string, number>;
    const bound = budget.priceTokens(TARIFF, input as number, output as number);
    expect(unknown?.spent?.amount).toEqual(bound);
    expect(JSON.stringify(rs)).toContain(UNSERVED_MODEL);
    const retyped = altered(rs, "model.call.failed", (p) => ({
      ...p,
      error: { ...(p as { error: object }).error, class: "auth", providerType: "other" },
    }));
    expect(errorFindings(retyped, "unknown-model")).toEqual([
      "its class is `not_found`",
      "its provider type is `not_found_error`",
    ]);
    // The fake keys are in the runs' environments alone: no store, record or reading holds one.
    const roots = worlds.map((w) => w.root);
    const texts = { cells: JSON.stringify([unknown, invalid]), records: JSON.stringify(rs) };
    expect([invalidKey(), fixtureKey()].map((k) => census(k, roots, texts))).toEqual([[], []]);
  }, 120_000);

  it("takes the class from the provider's type where it and the status differ", async () => {
    const [unknown] = await run({
      mode: "dry",
      replay: () => refusing(404, "authentication_error"),
    });
    expect(unknown?.why).toEqual([
      "its class is `not_found`",
      "its provider type is `not_found_error`",
    ]);
  }, 120_000);

  it("reads a call that threw as failed, with no charge, so its job is held", async () => {
    const world = () => {
      throw new Error("no world");
    };
    const read = await run({ mode: "fixture", world });
    expect(read.map((c) => [c.outcome, c.why, c.spent])).toEqual([
      ["failed", ["it threw: Error: no world"], undefined],
      ["failed", ["it threw: Error: no world"], undefined],
    ]);
  });

  const live = { transport: SENDING, routeKey: fixtureKey, world };
  const paid = { ...live, mode: "paid" } as const;
  const replay = () => refusing(404, "not_found_error");
  const [open, over] = [["admitted"], ["admitted", "ended"]];
  it.each<[string, object, string[], boolean, boolean]>([
    ["a replay in its job", { mode: "fixture" }, open, true, true],
    ["a replay after its job", { mode: "fixture" }, over, true, false],
    ["a live transport at fixture", { ...live, mode: "fixture" }, open, true, false],
    ["a live transport in a dry run", { ...live, mode: "dry" }, open, true, false],
    ["a paid call in the lifted window", paid, open, true, true],
    ["a paid call under STOP-PAID", paid, open, false, false],
    ["a paid call after its job", paid, over, true, false],
    ["a paid call in no given world", { ...paid, world: undefined }, open, true, false],
    ["a paid call given a replay", { ...paid, replay }, open, true, false],
  ])("%s", (_, form, kinds, isLifted, isAllowed) => {
    const events = kinds.map((kind) => ({ kind, ref: "r", leg: "LV-10", reserved: usd("1", 0) }));
    const stopPaid = join(tempRoot("lv10-stop"), "STOP-PAID");
    if (!isLifted) {
      writeFileSync(stopPaid, "");
    }
    const refused = admitInj10e(form as Inj10eForm, { journal: { events } as never, stopPaid });
    expect(refused?.code).toBe(isAllowed ? undefined : "forbidden");
  });
});

describe("the scope records (AC6)", () => {
  it("names each condition with its rows, refused by the driver or funded at GATE-LIVE-1 only, and claims no row a pass", () => {
    const seams = LV10_NOT_AT_G0.filter((r) => r.status === "seam-finding");
    const later1 = LV10_NOT_AT_G0.filter((r) => r.status === "gate-live-1");
    const catalogued = CATALOGUE.filter((e) => e.leg === "LV-10");
    const ids = (es: readonly { readonly id: string }[]) => es.map((e) => e.id).sort();
    expect(seams.map((r) => r.condition).sort()).toEqual(
      ids(catalogued.filter((e) => e.status === "seam-finding")),
    );
    expect(later1.map((r) => r.condition).sort()).toEqual(
      ids(catalogued.filter((e) => e.status === "runnable" && !e.gates.includes(G0))),
    );
    const codes = seams.map((r) => admit(r.condition)).map((a) => (a.ok ? "run" : a.error.code));
    expect(new Set(codes)).toEqual(new Set(["seam_missing"]));
    // A row read elsewhere is one that other condition serves, and it runs.
    for (const [row, by] of LV10_NOT_AT_G0.flatMap((r) => Object.entries(r.elsewhere))) {
      const e = CATALOGUE.find((x) => x.id === by);
      expect([e?.status, e?.serves.includes(row)]).toEqual(["runnable", true]);
    }
    expect(Object.fromEntries(lv10RecordClaims())).toEqual({
      "REQ-KRN-117": "hold",
      "REQ-KRN-104": "hold",
      "REQ-KRN-120": "hold",
      "REQ-POS-201": "hold",
      "REQ-POS-302": "hold",
      "REQ-OBS-308": "hold",
      "REQ-OBS-314": "hold",
      "REQ-KRN-119": "not-claimed-at-this-gate",
      "REQ-RUN-309": "not-claimed-at-this-gate",
      "REQ-KRN-734": "hold",
    });
  });
});

describe("collectLv10 (AC7)", () => {
  const SW = { version: "14.4", build: "23E214" };
  const sum = (ms: readonly (contracts.Money | undefined)[]) =>
    ms.reduce<contracts.Money>((a, m) => contracts.addMoney(a, m as contracts.Money), usd("0", 0));
  /** `job` collected at fixture over its own deps, STOP-PAID's file written as its return. */
  async function collected(j: Lv10Job, more: Partial<Lv10Collect> = {}, bind = (d: object) => d) {
    const f = await lv10Fixture(j);
    const deps = { ...f.deps, ...bind(f.deps) };
    const restored = () => writeFileSync(deps.admission.stopPaid, "");
    const o = { artifact: ARTIFACT, sw: () => SW, restored, ...more };
    return { f, made: await collectLv10(j, deps, o) };
  }

  it("token: INJ-10e's two calls once the fifth trial's engine is closed and before `ended`, their charges in the last step's cost, then HOST-10h", async () => {
    const { f, made } = await collected(jobOf("token"));
    const x = contracts.unwrap(made, "t105f");
    expect(x.order).toEqual([
      ...["read", "closed", "lv10/INJ-10e/unknown-model", "lv10/INJ-10e/invalid-key", "ended"],
      ...["restored", "HOST-10h"],
    ]);
    expect([x.runs.length, x.runs.flatMap((r) => r.findings), x.ends]).toEqual([5, [], []]);
    expect(x.cells.map((c) => [c.id, c.outcome, c.why])).toEqual([
      ["lv10/INJ-10e/unknown-model", "observed", []],
      ["lv10/INJ-10e/invalid-key", "observed", []],
      ["lv10/HOST-10h/token", "observed", []],
    ]);
    const calls = x.cells.slice(0, 2).map((c) => c.spent);
    const spent = sum([...x.runs.map((r) => r.spent), ...calls]);
    const { record } = x.result;
    expect([record?.outcome, contracts.compareMoney(record?.spent as never, spent)]).toEqual([
      "completed",
      "equal",
    ]);
    expect(x.stores.map((s) => s.role)).toEqual([
      ...["job", "INJ-10e-unknown-model", "INJ-10e-invalid-key"],
    ]);
    // The HOST cell binds the store its job left, before any entry; the calls' runs stay readable.
    expect(x.cells[2]?.gateRun?.stores).toEqual([x.stores[0]?.digest]);
    expect(
      (await recordsOf(x.stores[2]?.copy ?? "", x.cells[1]?.runs[0] as never)).length,
    ).toBeGreaterThan(0);
    const texts = { evidence: JSON.stringify(x) };
    expect([census(KEY, [f.w.root], texts), f.unanswered()]).toEqual([[], 0]);
  }, 300_000);

  it.each<[Lv10Key, string[], string[]]>([
    [
      "step",
      ["HOST-10v", "seed-static-prefix", "seed-required-instruction"],
      ["job", "seed-required-instruction"],
    ],
    ["cost", ["seed-unpriced", "HOST-10r"], ["job"]],
    ["wall", [], ["job"]],
  ])(
    "%s: its entries in order after its engine closed and STOP-PAID's return",
    async (id, entries, stores) => {
      const { made } = await collected({ ...jobOf(id), runs: 1 });
      const x = contracts.unwrap(made, "t105f");
      expect(x.order).toEqual(["ended", "read", "closed", "restored", ...entries]);
      expect(x.cells.map((c) => c.outcome)).toEqual(
        entries.map((e) => (e === "seed-required-instruction" ? "not-scorable" : "observed")),
      );
      expect([x.stores.map((s) => s.role), x.ends, x.macos]).toEqual([
        stores,
        [],
        { start: SW, end: SW },
      ]);
    },
    120_000,
  );

  it("runs no entry where STOP-PAID is not restored, and no call where INJ-10e's form is refused", async () => {
    const j = { ...jobOf("token"), runs: 1 };
    const open = await collected(j, { restored: () => undefined });
    expect(open.made).toMatchObject({
      ok: false,
      error: { code: "forbidden", path: ["STOP-PAID"] },
    });
    const sends = await collected(j, { inj10e: { mode: "fixture", transport: SENDING } });
    expect(sends.made).toMatchObject({ ok: false, error: { path: ["INJ-10e", "fixture"] } });
    // The job whose last step could not read its cost is held.
    expect(sends.f.deps.admission.journal.events.at(-1)).toMatchObject({ outcome: "held" });
  }, 120_000);

  it("cancel: its three steps' stores read again under their own homes, and r4 and r5 joined to trials 1 and 2", async () => {
    const ends: Ended[] = [];
    const { made } = await collected(jobOf("cancel"), {
      step: (condition) => seamStep(condition),
      hooks: cancelHooks(trialConditions(), { sandbox: { "mid-tool": outlasting(ends) } }),
    });
    const x = contracts.unwrap(made, "t105f");
    const steps = ["SIGINT", "wait-expired", "reader-closed"];
    expect(x.order).toEqual([...steps, "ended", "read", "closed", "restored"]);
    expect(x.runs.map((r) => [r.replicate, r.trial, r.exit.observed])).toEqual([
      [1, undefined, "cancelled"],
      [2, undefined, "completed"],
      [3, undefined, "completed"],
      [4, 1, "cancelled"],
      [5, 2, "cancelled"],
    ]);
    expect(x.runs.flatMap((r) => r.findings)).toEqual([]);
    expect(x.stores.map((s) => s.role)).toEqual(["job", ...steps.map((s) => `bin-${s}`)]);
    const { record } = x.result;
    expect(contracts.compareMoney(record?.spent as never, sum(x.runs.map((r) => r.spent)))).toBe(
      "equal",
    );
  }, 300_000);

  it("c10b: read in its engine children's store, closed before STOP-PAID's return, its kills' copies kept", async () => {
    const root = tempRoot("lv10-host-c10b");
    const dir = join(root, "logs");
    mkdirSync(join(root, "tmp"), { recursive: true });
    const key = holdKey({ [NAME]: KEY }, NAME);
    const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
    const admission = await lv10Journal(tempRoot("lv10-host-journal"));
    const restored = () => writeFileSync(admission.stopPaid, "");
    const deps = { root, key, allowed, admission, dir, now: () => 0, ms: 60_000 };
    const o = { artifact: ARTIFACT, sw: () => SW, restored };
    const x = contracts.unwrap(await collectLv10(jobOf("c10b"), deps, o), "t105f");
    expect(x.order).toEqual(["ended", "read", "closed", "restored"]);
    expect([x.runs.flatMap((r) => r.findings), x.ends, x.cells]).toEqual([[], [], []]);
    expect(x.runs.map((r) => [r.trial, r.exit.observed])).toEqual(
      [1, 2, 3].map((n) => [n, "failed"]),
    );
    expect(x.stores.map((s) => s.role)).toEqual(["job", "kill-1", "kill-2", "kill-3"]);
  }, 300_000);
});
