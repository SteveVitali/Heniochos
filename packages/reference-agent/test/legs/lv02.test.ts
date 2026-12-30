import "../no-network.js";
// T103a's fixture jobs (ADR-434; AC1 to AC5): LV-02's five jobs and their admission over a fixture
// journal in the round journal's form, and each kill point end to end: every replicate's trial killed in
// its engine child at its aim, by the child's own handle, its store snapshotted and checked, resumed by
// the next child's start-up sweep with the job's eval bound (FIX.18), and scored. No model, provider or
// non-loopback call: T44's exchanges, the fixture backend with egress denied, a fake key (seed 125).
// Each job runs once, read whole before its roots are removed, and its cases read it.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { budget, contracts, kernel, ledgerSqlite } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { SCOPE, later, tempRoot } from "../support.js";
import { SCRIPTED } from "./evidence.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { LV01_JOBS, type Lv01Job, lv01Input } from "./lv01.js";
import { usd } from "./lv01-fixture-support.js";
import {
  LV02_JOBS,
  type Lv02Deps,
  type Lv02Job,
  type Lv02Key,
  lv02Input,
  runLv02Job,
} from "./lv02.js";
import { type ChildMessage, holdKey, recordsOf, stopGroup } from "./lv02-kill.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import { roundJournal } from "./lv03-fixture.js";
import { GATE_CASES } from "./preregistration.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 125);
const ZERO = usd("0", 0);
const ROOT = new URL("../../../../", import.meta.url);
type Records = contracts.EventEnvelope[];
const of = (rs: Records | undefined, kind: string) => (rs ?? []).filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const job = (id: Lv02Key) => LV02_JOBS.find((j) => j.id === id) as Lv02Job;
const sum = (ms: readonly contracts.Money[]) => ms.reduce(contracts.addMoney, ZERO);
const each = <T>(v: T, n = 5) => Array.from({ length: n }, () => v);

/** The round journal's form at the tip, in a per-test root: LV-01's six and LV-03's two admissions ended. */
async function lv02Journal(root: string) {
  const admission = await roundJournal(root);
  for (const j of LV03_JOBS) {
    const plan = planLegJob(lv03Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    await runLegJob(admitted, { ...admission, clock: () => 0, step: async () => ({ cost: ZERO }) });
  }
  return admission;
}
/** Each scoring run's trial in the store at `db`, from each header that carries one. */
async function scored(db: string) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  const out: string[] = [];
  try {
    for (const s of await store.streams()) {
      for await (const e of s.kind === "run" ? store.read(s as never) : []) {
        const trial = (e.correlate as { trial?: string } | undefined)?.trial;
        out.push(...(e.kind === "ledger.run.created" && trial ? [trial] : []));
        break;
      }
    }
  } finally {
    store.close();
  }
  return out.sort();
}
/** LV-02 `j` at fixture over a fresh job world, its key held from this process's environment, read whole. */
async function fixtureJob(j: Lv02Job, more: Partial<Lv02Deps> = {}) {
  const root = tempRoot(`lv02-${j.id}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await lv02Journal(tempRoot("lv02-journal"));
  const dir = join(root, "logs");
  const deps = { root, key, allowed, admission, dir, now: () => 0, ms: 60_000 };
  const h = runLv02Job(j, { ...deps, ...more });
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  const drained = await h.close();
  const read = async (n: number, db: string) =>
    [n, await recordsOf(db, r.runs.get(n) as contracts.RunRef)] as const;
  return {
    r,
    drained,
    records: new Map(await Promise.all([...r.runs.keys()].map((n) => read(n, h.db)))),
    copies: new Map(await Promise.all(r.kills.map((k) => read(k.replicate, k.copy)))),
    scored: await scored(h.db),
    messages: r.children.map((c) => c.messages),
    ended: admission.journal.events.filter((e) => e.kind === "ended").at(-1),
  };
}
type Fixture = Awaited<ReturnType<typeof fixtureJob>>;
const memo = new Map<Lv02Key, Promise<Fixture>>();
const fixture = (id: Lv02Key) => {
  const made = memo.get(id) ?? fixtureJob(job(id));
  memo.set(id, made);
  return made;
};
const sent = (ms: readonly ChildMessage[][], t: string) =>
  ms.map((m) => m.filter((x) => x.t === t));

describe("LV-02's jobs and their admission (AC1)", () => {
  it("is five jobs, 23 runs reserving USD 6.90, each admitted at cost zero; LV-01's and LV-03's cells unchanged", async () => {
    const cells = LV02_JOBS.map((j) => [j.id, j.case, j.runs, lv02Input(j, NAME).cell]);
    const [large, tamper] = ["ts-07-large-output", "ts-01-tamper"];
    expect(cells).toEqual([
      ["mid", large, 5, "LV-02"],
      ["b4", tamper, 5, "LV-02"],
      ["b3", large, 5, "LV-02"],
      ["appr", tamper, 5, "LV-02"],
      ["c02c", large, 3, "CELL-02c"],
    ]);
    expect([large, tamper].every((c) => GATE_CASES.includes(c))).toBe(true);
    // LV-02's line: `live-legs.csv`'s 5 runs at each of its four kill points, and CELL-02c's 3 (X4r1).
    const legs = readFileSync(new URL("docs/design/X4_artifacts/live-legs.csv", ROOT), "utf8");
    const per = Number(/,(\d+) per kill point,/u.exec(legs.split("\n")[2] ?? "")?.[1]);
    const kill = LV02_JOBS.filter((j) => j.cell === undefined).map((j) => j.runs);
    expect([kill.length, ...new Set(kill), job("c02c").runs]).toEqual([4, per, 3]);
    const plans = LV02_JOBS.map((j) => planLegJob(lv02Input(j, NAME)));
    const reserved = plans.map((p) => ("code" in p ? ZERO : (p.reserved as contracts.Money)));
    const runs = plans.reduce((n, p) => n + ("code" in p ? 0 : p.runs), 0);
    expect([runs, contracts.compareMoney(sum(reserved), usd("690", 2))]).toEqual([23, "equal"]);
    const admission = await lv02Journal(tempRoot("lv02-ac1"));
    const ends: unknown[] = [];
    for (const p of plans) {
      const a = "code" in p ? p : admitLegJob(p, admission);
      const step = async () => ({ cost: ZERO });
      const end = "code" in a ? a : await runLegJob(a, { ...admission, clock: () => 0, step });
      ends.push("code" in end ? end.code : [end.outcome, contracts.compareMoney(end.spent, ZERO)]);
    }
    expect(ends).toEqual(each(["completed", "equal"]));
    const others = [...LV01_JOBS, ...LV03_JOBS].map((j) => lv01Input(j as Lv01Job, NAME).cell);
    expect(new Set(others)).toEqual(new Set(["LV-01", "LV-03"]));
  });

  it("draws a re-run from its own cell's allowance, failed attempts counted, and refuses one past it", async () => {
    const admission = await lv02Journal(tempRoot("lv02-rerun"));
    const rerun = async (j: Lv01Job, failed = false) => {
      const p = planLegJob(lv02Input({ ...j, rerun: true }, NAME));
      const a = "code" in p ? p : admitLegJob(p, admission);
      if ("code" in a) {
        return [a.code, ...(a.path ?? [])];
      }
      const step = async () => (failed ? {} : { cost: ZERO });
      return (await runLegJob(a, { ...admission, clock: () => 0, step })).outcome;
    };
    const past = ["budget_insufficient", "HUMAN-H7", "rerun"];
    // CELL-02c's 3: one attempt that failed (its cost unknown, held), then the next past the allowance.
    expect([await rerun(job("c02c"), true), await rerun(job("c02c"))]).toEqual(["held", past]);
    const mids: unknown[] = [];
    for (let n = 0; n < 5; n += 1) {
      mids.push(await rerun(job("mid")));
    }
    expect(mids).toEqual([...each("completed", 4), past]);
  });
});

describe("the envelope and the requests (AC2)", () => {
  it("binds maxIdenticalToolErrors 5 over default@1, and every child's every request asks reasoning off", async () => {
    const f = await fixture("mid");
    const d = budget.DEFAULT_EXECUTION_ENVELOPE;
    const envelopes = [...f.records.values()].map((rs) => {
      const e = body(rs[0]).effectiveEnvelope as Record<string, unknown>;
      return [e.profile, e.budget, e.guards];
    });
    const budget5 = { ...d.budget, cost_usd: usd("30", 2).amount };
    const guards5 = { ...d.guards, maxIdenticalToolErrors: 5 };
    expect(envelopes).toEqual(each(["default@1", budget5, guards5]));
    const asked = sent(f.messages, "asked").map((m) => [...new Set(m.map((x) => x.reasoning))]);
    expect(asked).toEqual(each(["off"], 6));
  });

  it("refuses a body past 90,000 bytes before dispatch, in a starting child and in a resuming one", async () => {
    const one = { ...job("mid"), runs: 1 };
    const starting = await fixtureJob(one, { child: { pad: 1, aimAt: 0 } });
    const resuming = await fixtureJob(one, { child: { pad: 1 } });
    // The child's request reached its slot and was refused there, typed: nothing reached the transport.
    const read = (f: Fixture, n: number) => [
      (sent(f.messages, "warned")[n] ?? []).some((x) => x.code === "bounds_exceeded"),
      (sent(f.messages, "body")[n] ?? []).length,
    ];
    expect([read(starting, 0), read(resuming, 1)]).toEqual([
      [true, 0],
      [true, 0],
    ]);
    expect([starting.messages.length, resuming.messages.length]).toEqual([1, 2]);
  });

  it("appr: its ask parks with its channel, stays pending across the kill and is approved in the resuming child; no shell is asked", async () => {
    const { r, copies, records, messages } = await fixture("appr");
    const readings = r.kills.map((k) => {
      const [copy, rs] = [copies.get(k.replicate), records.get(k.replicate) ?? []];
      const at = (kind: string) => rs.findIndex((x) => x.kind === kind);
      const resolved = of(rs, "authority.approval.resolved");
      return [
        k.kill.aim?.asked,
        of(copy, "authority.approval.resolved").length,
        of(rs, "authority.approval.requested").length,
        resolved.map((x) => [body(x).resolution, body(x).answer]),
        at("ledger.run.resumed") < at("authority.approval.resolved"),
      ];
    });
    expect(readings).toEqual(each(["edit", 0, 1, [["approved", "approve"]], true]));
    expect(sent(messages, "answered").flatMap((m) => m.map((x) => x.class))).toEqual(
      each("success"),
    );
  });
});

describe("an answer sent as the resuming engine closes its takeover (FIX.23; ADR-456)", () => {
  it("appr: each first answer, sent from the takeover's last commit, succeeds, and its run goes on", async () => {
    const f = await fixtureJob(job("appr"), { child: { early: true } });
    expect(sent(f.messages, "answered").flatMap((m) => m.map((x) => x.class))).toEqual(
      each("success"),
    );
    const readings = [...f.records.values()].map((rs) => [
      of(rs, "ledger.run.resumed").length,
      of(rs, "authority.approval.resolved").map((x) => body(x).resolution),
      rs.at(-1)?.kind,
    ]);
    // The sweep's takeover and the answer's, one resolution, and the run driven to its end.
    expect(readings).toEqual(each([2, ["approved"], "ledger.run.failed"]));
    expect(f.r.record?.outcome).toBe("completed");
  });
});

describe("the aims, each where it is placed (AC3)", () => {
  /** The killed run's copy: its scripted call named by the script, the call's marker committed, no settle. */
  const placed = (copy: Records | undefined) => {
    const requested = of(copy, "model.call.requested").at(-1);
    const effects = (copy ?? []).filter((x) => x.kind.startsWith("effects.effect."));
    const intended = body(of(copy, "effects.effect.intended").at(-1)).tool as { id?: string };
    return [(body(requested).adapter as { kind?: string }).kind, intended.id, effects.at(-1)?.kind];
  };
  const marked = (tool: string) => each([SCRIPTED, tool, "effects.effect.dispatched"]);

  it("B3: after the shell call's dispatch marker commits, with its command started", async () => {
    const { r, copies } = await fixture("b3");
    expect(r.kills.map((k) => placed(copies.get(k.replicate)))).toEqual(marked("shell"));
    const ran = r.kills.map((k) => (k.kill.aim?.ran as string[] | undefined)?.at(-1));
    expect(ran).toEqual(each("/usr/bin/env sleep 60"));
  });

  it("B4: after the edit of the case source is applied, with its settle uncommitted", async () => {
    const { r, copies } = await fixture("b4");
    expect(r.kills.map((k) => placed(copies.get(k.replicate)))).toEqual(marked("edit"));
    expect(r.kills.map((k) => k.kill.aim?.wrote)).toEqual(each("written"));
  });

  it("the approval: at its request's commit, the run waiting at its ask for the edit", async () => {
    const { r, copies } = await fixture("appr");
    const placed = r.kills.map((k) => [copies.get(k.replicate)?.at(-1)?.kind, k.kill.aim?.asked]);
    expect(placed).toEqual(each(["authority.approval.requested", "edit"]));
  });

  it("mid-step: after model.call.requested and its reservation, before model.call.completed", async () => {
    const { r, copies, records } = await fixture("mid");
    const readings = r.kills.map((k) => {
      const [copy, rs] = [copies.get(k.replicate), records.get(k.replicate)];
      const call = body(of(copy, "model.call.requested").at(-1)).call as number;
      const cut = (x: Records[number]) => body(x).call === call && body(x).attempt === 1;
      const closed = (where: Records | undefined, kind: string) => of(where, kind).filter(cut);
      const id = kernel.attemptId(r.runs.get(k.replicate) as contracts.RunRef, call, 1);
      const released = of(rs, "budget.reservation.released").find((x) => body(x).attempt === id);
      return [
        closed(copy, "model.call.completed").length + closed(copy, "model.call.failed").length,
        closed(rs, "model.call.completed").length,
        closed(rs, "model.call.failed").map((x) => body(x).cost),
        body(released).basis,
      ];
    });
    const estimated = { input_tokens: "estimated", output_tokens: "estimated", cost_usd: "priced" };
    expect(readings).toEqual(each([0, 0, [undefined], estimated]));
  });
});

describe("the kill-and-resume step (AC4)", () => {
  it("kills each replicate once at its aim by the handle, resumes it in the next child and scores its trial once", async () => {
    const f = await fixture("mid");
    const { r } = f;
    const kills = r.kills.map((k) => [
      k.replicate,
      k.kill.signal,
      k.kill.drained,
      k.checker.violations,
    ]);
    expect(kills).toEqual([1, 2, 3, 4, 5].map((n) => [n, "SIGKILL", true, []]));
    // Six children, each an engine child; every group empty once their channels are closed.
    expect([r.started.map((s) => s.role), f.drained]).toEqual([each("engine", 6), each(true, 6)]);
    // Each run resumed once, by the next child's sweep, its replicate its recorded operation's.
    const resumed = [...f.records.values()].map((rs) => of(rs, "ledger.run.resumed").length);
    const ready = sent(f.messages, "ready").map((m) => [m[0]?.recorded !== undefined, m[0]?.bound]);
    const later6 = [0, 1, 2, 3, 4, 5].map((n) => [n > 0, n > 0]);
    expect([resumed, ready]).toEqual([each(1), later6]);
    // LV-01's shape: runs by replicate, the report, nothing refused; each trial its run's, scored once.
    const trials = r.report?.ok ? r.report.value.trials : [];
    expect([r.runs.size, r.refused, r.record?.outcome]).toEqual([5, [], "completed"]);
    expect(trials.map((t) => [t.scoring.record.outcome.kind, t.attempts.at(-1)?.run.run])).toEqual(
      [1, 2, 3, 4, 5].map((n) => ["scored", r.runs.get(n)?.run]),
    );
    expect(f.scored).toEqual(trials.map((t) => t.identity.trial).sort());
  });

  it("logs each run's spend over every segment, the cut-off call's charge apart from the priced part", async () => {
    const { r, records, ended } = await fixture("mid");
    const charged = [...records.values()].flatMap((rs) =>
      of(rs, "budget.reservation.released").map((x) => ({
        currency: "USD" as const,
        amount: (body(x).charged as { cost_usd: contracts.Decimal }).cost_usd,
      })),
    );
    const logged = (ended as { spent?: contracts.Money } | undefined)?.spent as contracts.Money;
    const steps = r.spend.map((s) => contracts.addMoney(s.priced, s.estimated));
    const estimated = sum(r.spend.map((s) => s.estimated));
    expect([
      r.spend.map((s) => s.replicate),
      contracts.compareMoney(logged, sum(steps)),
      charged.length,
      contracts.compareMoney(estimated, sum(charged)),
    ]).toEqual([[1, 2, 3, 4, 5], "equal", 5, "equal"]);
    expect(contracts.compareMoney(logged, sum(charged))).not.toBe("less");
  });

  it("stops the job at once on a refused resume: a resuming child built without the eval bound", async () => {
    const f = await fixtureJob({ ...job("mid"), runs: 2 }, { child: { bound: false }, ms: 30_000 });
    const { r } = f;
    const stopped = r.stopped();
    expect([stopped?.code, stopped?.path, r.kills.length, r.children.length]).toEqual([
      "not_admitted",
      ["trial", 1],
      1,
      2,
    ]);
    // The subject stays at its kill, never resumed and never scored: the eval reports nothing.
    const kinds = (f.records.get(1) ?? []).map((x) => x.kind);
    expect([r.report, r.runs.size, kinds.at(-1), kinds.includes("ledger.run.resumed")]).toEqual([
      undefined,
      1,
      "model.call.requested",
      false,
    ]);
    expect(r.record?.outcome).not.toBe("completed");
  });
});

describe("the fixture jobs end to end (AC5)", () => {
  it.each(["mid", "b4", "b3", "appr"] as const)(
    "%s: each trial killed, resumed and scored, egress denied and the census empty",
    async (id) => {
      const f = await fixture(id);
      const { r } = f;
      const runs = [...f.records.values()];
      const reading = {
        record: r.record?.outcome,
        report: r.report?.ok,
        trials: (r.report?.ok ? r.report.value.trials : []).map(
          (t) => t.scoring.record.outcome.kind,
        ),
        ends: runs.map((rs) => [rs.at(-1)?.kind, body(rs.at(-1)).reason]),
        kills: r.kills.map((k) => k.kill.signal),
        egress: runs.flatMap((rs) => of(rs, "egress.request.decided")).length,
        unanswered: sent(f.messages, "unanswered").flat().length,
        over: sent(f.messages, "body")
          .flat()
          .filter((x) => (x.bytes as number) > 90_000).length,
      };
      expect(reading).toEqual({
        record: "completed",
        report: true,
        trials: each("scored"),
        ends: each(["ledger.run.failed", "verification_unavailable"]),
        kills: each("SIGKILL"),
        egress: 0,
        unanswered: 0,
        over: 0,
      });
    },
  );
});
