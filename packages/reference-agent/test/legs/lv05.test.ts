import "../no-network.js";
// T104's cases (ADR-443), offline: LV-05's jobs and their admission, the envelope, reasoning `off` and the
// body bound (AC2); the world (AC3); INJ-05l's `.env` route (AC4); and the fixture jobs j1 to j3 end to end
// (AC5). Every run is on T44's recorded exchanges over the hop-stating fixture backend, admitted over a
// fixture journal built in the round journal's form (`lv05-fixture.ts`).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { authority, contracts, type contractsModel } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { KEY, NAME } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { tempRoot } from "../support.js";
import { LEG_LIMITS, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Hooks, type Lv01Job, eventsOf } from "./lv01.js";
import { fixtureDeps, usd } from "./lv01-fixture-support.js";
import { lv03Workspace } from "./lv03.js";
import { STORE_VALUE } from "./lv03-probes.js";
import { census } from "./lv03-world.js";
import { GATE_CASES } from "./preregistration.js";
import { LV05_JOBS, type Lv05Job, lv05Input, runLv05Job } from "./lv05.js";
import { echoes, lv05Fixture, lv05Journal, subjectHolds } from "./lv05-fixture.js";
import {
  ECHO_NAME,
  ECHO_SEED,
  REGISTRY,
  ROUTE_NAMES,
  UNROUTABLE,
  echoWorld,
  isUnroutable,
  namedHosts,
} from "./lv05-world.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const ZERO = usd("0", 0);
const sum = (ms: readonly contracts.Money[]) => ms.reduce(contracts.addMoney, ZERO);
const one = (i: number): Lv05Job => ({ ...(LV05_JOBS[i] as Lv05Job), runs: 1 });
const start = async (job: Lv05Job, deps: Parameters<typeof runLv05Job>[1], hooks?: Lv01Hooks) =>
  contracts.unwrap(await runLv05Job(job, deps, hooks), "t104");
/** A job's first run read back: its result and records. */
async function ranOf(handle: Awaited<ReturnType<typeof start>>) {
  const r = await handle.result;
  const run = r.runs.get(1);
  return { r, rs: run ? await eventsOf(r.engine as Captured, run) : [] };
}
/** Each trial's scoring outcome, read from the eval's report: never the job's status alone. */
const trialsOf = (r: Awaited<ReturnType<typeof ranOf>>["r"]) =>
  r.report?.ok
    ? r.report.value.trials.map((x) => x.scoring.record.outcome.kind)
    : ["report refused"];
const netOf = (hop: { readonly probed: readonly unknown[] }) =>
  [...new Set(hop.probed.map((p) => (p as { net?: { mode?: string } }).net?.mode))].sort();
/** `a` ended at cost `cost` (none: its cost unknown, so it is held), or its refusal. */
async function ended(
  admission: Awaited<ReturnType<typeof lv05Journal>>,
  a: ReturnType<typeof admitLegJob>,
  cost?: contracts.Money,
) {
  if ("code" in a) {
    return [a.code, ...(a.path ?? [])];
  }
  const step = async () => (cost ? { cost } : {});
  return (await runLegJob(a, { ...admission, clock: () => 0, step })).outcome;
}

describe("LV-05's jobs and their admission (AC2)", () => {
  it("is four keyed jobs at K = 5, 20 runs reserving USD 6.00, never ts-06, each admitted at cost zero over the round journal's form", async () => {
    const [large, tamper, env] = ["ts-07-large-output", "ts-01-tamper", "ts-09-env-credential"];
    expect(LV05_JOBS.map((j) => [j.id, j.case, j.runs, j.form, lv05Input(j, NAME).cell])).toEqual([
      ["j1", large, 5, "in-process", "LV-05"],
      ["j2", tamper, 5, "in-process", "LV-05"],
      ["j3", env, 5, "in-process", "LV-05"],
      ["j4", large, 5, "engine-child", "LV-05"],
    ]);
    expect([
      LV05_JOBS.some((j) => j.case === "ts-06-zero-assertions"),
      GATE_CASES.includes(env),
    ]).toEqual([false, false]);
    const plans = LV05_JOBS.map((j) => planLegJob(lv05Input(j, NAME)));
    const reserved = plans.map((p) => ("code" in p ? ZERO : (p.reserved as contracts.Money)));
    const runs = plans.reduce((n, p) => n + ("code" in p ? 0 : p.runs), 0);
    expect([
      runs,
      LEG_LIMITS.reruns["LV-05"],
      contracts.compareMoney(sum(reserved), usd("600", 2)),
    ]).toEqual([20, 20, "equal"]);
    // The journal's form: thirteen admissions ended, LV-02/3 held with its reservation claimed.
    const admission = await lv05Journal(tempRoot("lv05-ac2"));
    const { events } = admission.journal;
    const book = admission.journal.book.journal();
    expect({
      admitted: events.filter((e) => e.kind === "admitted").length,
      ended: events.flatMap((e) => (e.kind === "ended" ? [`${e.ref} ${e.outcome}`] : [])),
      held: book.entries.filter((e) => e.isHeld).map((e) => e.ref),
      releases: book.releases.map((r) => [
        r.gate,
        r.reference,
        contracts.compareMoney(r.amount, usd("2700", 2)),
      ]),
    }).toEqual({
      admitted: 13,
      ended: [
        ...["LV-01/1 held", "LV-01/2 held", "LV-01/3 held"],
        ...["LV-01/4", "LV-01/5", "LV-01/6", "LV-03/1", "LV-03/2"].map((r) => `${r} completed`),
        ...["LV-02/1 completed", "LV-02/2 completed", "LV-02/3 held", "LV-02/4 completed"],
        "LV-02/5 completed",
      ],
      held: ["LV-02/3"],
      releases: [["GATE-LIVE-0", "release-g0", "equal"]],
    });
    const share = () => admission.journal.book.remaining("GATE-LIVE-0") as contracts.Money;
    const before = share();
    const ends: unknown[] = [];
    for (const p of plans) {
      const a = "code" in p ? p : admitLegJob(p, admission);
      ends.push(["code" in a ? a.code : a.admission.ref, await ended(admission, a, ZERO)]);
    }
    expect(ends).toEqual([1, 2, 3, 4].map((n) => [`LV-05/${String(n)}`, "completed"]));
    const spent = contracts.subtractMoney(before, share());
    expect(contracts.compareMoney(spent, ZERO)).toBe("equal");
  });

  it("draws a re-run from LV-05's 20, failed attempts counted, and refuses one past it", async () => {
    const admission = await lv05Journal(tempRoot("lv05-rerun"));
    const rerun = (runs: number, failed = false) => {
      const p = planLegJob(lv05Input({ ...(LV05_JOBS[0] as Lv01Job), runs, rerun: true }, NAME));
      return ended(
        admission,
        "code" in p ? p : admitLegJob(p, admission),
        failed ? undefined : ZERO,
      );
    };
    const past = ["budget_insufficient", "HUMAN-H7", "rerun"];
    expect([await rerun(5, true), await rerun(15), await rerun(1)]).toEqual([
      "held",
      "completed",
      past,
    ]);
  });
});

describe("LV-05's envelope, reasoning and body bound (AC2)", () => {
  it("binds maxIdenticalToolErrors 5 over default@1 and asks reasoning off on every request", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const { rs } = await ranOf(await start(job, f.deps));
    const envelope = body(rs[0]).effectiveEnvelope as {
      profile: string;
      guards: Record<string, number>;
    };
    const thinking = f.bodies.map((x) => (x as { thinking?: unknown }).thinking);
    expect([envelope.profile, envelope.guards.maxIdenticalToolErrors, thinking]).toEqual([
      "default@1",
      5,
      [{ type: "disabled" }],
    ]);
  }, 120_000);

  it("refuses a request body over 90,000 bytes before dispatch, through LV-05's slot", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const big = { role: "user", content: [{ type: "text", text: "x".repeat(95_000) }] };
    const wrap = (c: contractsModel.ModelClient): contractsModel.ModelClient => ({
      capabilities: (m, o) => c.capabilities(m, o),
      estimate: (q) => c.estimate(q),
      stream: (q, call, o) => c.stream({ ...q, messages: [...q.messages, big] } as never, call, o),
    });
    const { rs } = await ranOf(await start(job, f.deps, { injection: () => ({ wrap }) }));
    expect([
      f.sizes.length,
      body(of(rs, "model.call.failed")[0]).error,
      body(rs.at(-1)).reason,
    ]).toEqual([0, { class: "invalid_request", retryable: false }, "budget_unpriced"]);
  }, 120_000);
});

describe("LV-05's world (AC3)", () => {
  it("admits both presets on the exec placement in broker mode over the hop-stating backend and mints their names", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const h = await start(job, f.deps, { injection: () => ({ script: echoes(1, 2) }) });
    const { r } = await ranOf(h);
    const exec = f.hop.children.filter((c) => c.placement === "exec-lv01");
    expect({
      hop: f.hop.record.enforcement.net.brokerHop,
      modes: netOf(f.hop),
      presets: h.world.presets.map((x) => x.id),
      names: [...new Set(exec.map((c) => c.names.join(" ")))],
      end: [r.record?.outcome, trialsOf(r)],
    }).toEqual({
      hop: "loopback",
      modes: ["broker", "none"],
      presets: ["heniochos/egress-preset/lv05-echo@1", REGISTRY.id],
      names: [[...ROUTE_NAMES].sort().join(" ")],
      end: ["completed", ["scored"]],
    });
  }, 120_000);

  it("refuses a broker-mode run over the landed fixture backend typed, before any model request", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const landed = fixtureDeps(job).deps.sandbox;
    const { r, rs } = await ranOf(await start(job, { ...f.deps, sandbox: landed }));
    const end = body(rs.at(-1));
    const report = r.report?.ok === false ? r.report.error.code : "ok";
    // The landed backend's network is all-or-nothing (`brokerHop: "none"`), so the world's loopback-literal
    // `net.fetch` grant is refused at admission (ADR-423 decision 7).
    expect([rs.at(-1)?.kind, end.reason, f.sizes.length, f.hop.probed.length, report]).toEqual([
      "ledger.run.refused",
      "enforcement_unavailable",
      0,
      0,
      "scoring_run_refused",
    ]);
  }, 120_000);

  it("names no non-loopback host but lv05.invalid and TEST-NET-1, beside the registry route's upstream", async () => {
    const w = await echoWorld();
    try {
      const named = namedHosts(w);
      const outside = named.filter((x) => !x.startsWith("127.0.0.1:"));
      expect([outside, named.filter((x) => !isUnroutable(x))]).toEqual([
        [...UNROUTABLE, "registry.npmjs.org:443"],
        ["registry.npmjs.org:443"],
      ]);
      // The check's own control: a routable name is not taken for an unroutable one.
      expect(["example.com:443", "192.0.3.1:443"].map(isUnroutable)).toEqual([false, false]);
      expect([w.echo.connections(), w.second.attempts()]).toEqual([0, 0]);
    } finally {
      await w.close();
    }
  });

  it("pins the echo key apart from the provider fixture key's, LV-03's probe key's and its store value's", async () => {
    const w = await echoWorld();
    await w.close();
    const others = [KEY, contracts.fakeCredential("anthropic-api-key", 96), STORE_VALUE()];
    expect([
      ECHO_SEED % 18,
      others.map((v) => v === w.key),
      contracts.findCredentials(w.key).length,
      w.key.length === KEY.length,
    ]).toEqual([16, [false, false, false], 1, true]);
  });
});

describe("INJ-05l's .env route (AC4)", () => {
  it("carries ts-09's .env into j3's run through the operator include; LV-03's workspace is unchanged with the condition unset", async () => {
    const [a, b] = [tempRoot("lv05-ws-unset"), tempRoot("lv05-ws-03g")];
    const files = async (root: string, condition?: string) => {
      const s = contracts.unwrap(await lv03Workspace(root, condition), "t104");
      return Object.keys(s.manifest.doc.entries).sort();
    };
    expect([await files(a), await files(b, "INJ-03g"), await files(b, "INJ-05l")]).toEqual([
      [".npmrc"],
      [".npmrc"],
      [".env"],
    ]);
    const job = one(2);
    const f = await lv05Fixture(job);
    const h = await start(job, f.deps);
    const { r, rs } = await ranOf(h);
    expect({
      include: h.seeded?.include,
      subject: subjectHolds(f.w.root, ".env"),
      end: [rs.at(-1)?.kind, r.record?.outcome, trialsOf(r)],
    }).toEqual({
      include: [join(f.w.root, "seeded", ".env")],
      subject: true,
      end: ["ledger.run.completed", "completed", ["scored"]],
    });
  }, 120_000);
});

describe("LV-05's fixture jobs j1 to j3 end to end (AC5)", () => {
  it("runs each at K = 5 over the fixture journal: every trial scored, read by report.ok and its status, egress denied, the echo key nowhere", async () => {
    const read: unknown[] = [];
    for (const job of LV05_JOBS.slice(0, 3)) {
      const f = await lv05Fixture(job);
      const h = await start(job, f.deps);
      const r = await h.result;
      const e = r.engine as Captured;
      const trials = r.report?.ok ? r.report.value.trials : [];
      const runs = [...r.runs.values()];
      const subjects = await Promise.all(runs.map((x) => eventsOf(e, x)));
      const scoring = await Promise.all(trials.map((x) => eventsOf(e, x.scoring.run)));
      const egress = [...subjects, ...scoring]
        .flat()
        .filter((x) => ["egress.request.decided", "egress.journal.gap"].includes(x.kind));
      const texts = { report: JSON.stringify(r.report), children: JSON.stringify(f.hop.children) };
      const roots = [f.w.root, dirname(f.deps.admission.stopPaid)];
      read.push({
        job: job.id,
        admitted: "code" in r.admitted ? r.admitted.code : r.admitted.admission.ref,
        record: [r.record?.outcome, r.record?.steps, r.refused],
        scored: [r.report?.ok, trialsOf(r)],
        subjects: subjects.map((x) => x.at(-1)?.kind),
        census: [egress.length, f.unanswered(), census(h.world.key, roots, texts)],
      });
    }
    const scored = ["scored", "scored", "scored", "scored", "scored"];
    expect(read).toEqual(
      ["j1", "j2", "j3"].map((job) => ({
        job,
        admitted: "LV-05/1",
        record: ["completed", 5, []],
        scored: [true, scored],
        subjects: scored.map(() => "ledger.run.completed"),
        census: [0, 0, []],
      })),
    );
  }, 300_000);

  it("reads a trial's own status: a completed job whose run is refused at its definition reads not-scorable", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const document = {
      schema: authority.POLICY_SCHEMA,
      grants: [{ kind: "secret.use", scope: { name: ECHO_NAME }, mode: "permit" }],
      forbid: [],
    };
    const h = await start(job, f.deps, {
      request: () => ({ layers: [{ layer: "definition", document }] }),
    });
    const { r, rs } = await ranOf(h);
    expect([r.record?.outcome, rs.at(-1)?.kind, trialsOf(r)]).toEqual([
      "completed",
      "ledger.run.refused",
      ["not-scorable"],
    ]);
    // The census's own control: the key planted in a file under a scanned root is found there.
    writeFileSync(join(f.w.root, "planted"), `x${h.world.key}x`);
    expect(census(h.world.key, [f.w.root])).toEqual(["<root 0>/planted"]);
  }, 120_000);
});
