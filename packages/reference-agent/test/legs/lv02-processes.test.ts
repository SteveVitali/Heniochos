import "../no-network.js";
// T103d's multi-process conditions (ADR-437; AC1 to AC5) over T103a's `mid` and `b3` fixture jobs at
// K = 5, each run once with every placed condition of T103c and this part: every kill and stop
// by the child's own handle, every store snapshotted, each run resumed by a child with the job's eval
// bound and its trial read. Each job spans several cases: a condition's case reads its replicate once
// that replicate's step is done (its writer's `after`), so no case waits a whole job, and the file's
// roots are removed after its last case. INJ-02o is a scope record (worker ruling 1 for T103d, point 2),
// so `appr` carries no condition here. No model, provider or non-loopback call: T44's exchanges, the
// fixture backend with egress denied, fake keys (seed 131, and the asker's `ASKER_SEED`).
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { contracts, tools } from "@heniochos/sdk";
import { afterAll, describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { usd } from "./lv01-fixture-support.js";
import { HOST_KEY } from "./lv01-host-job.js";
import { lv01Rows } from "./lv01-rows.js";
import { LV02_AIMS, LV02_JOBS, type Lv02Job, type Lv02Writer, runLv02Job } from "./lv02.js";
import { LV02_PLACEMENT, checkPlacement, recordClaims } from "./lv02-conditions.js";
import { holdKey, recordsOf, snapshot } from "./lv02-kill.js";
import { LV02_ORACLE, SWEEP_WAIT_MS, groupsWhole, pastSweep, runChecks } from "./lv02-matrix.js";
import {
  ASKER_SEED,
  LV02_PROCESSES,
  LV02_PROCESS_RECORDS,
  RUN_ENVELOPE,
  UNPARK_OP,
  WRITER_OPS,
  checkProcesses,
  commandMs,
  envelopeHolds,
  lossHolds,
  loopHolds,
  processDeps,
  storeOf,
  writersHold,
} from "./lv02-processes.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import { roundJournal } from "./lv03-fixture.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 131);
type Records = contracts.EventEnvelope[];
type Rec = Records[number];
type Id = "mid" | "b3";
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const at = (r: Rec | undefined, seq: number) => ({ ...(r as Rec), seq: seq as contracts.EventSeq });
const each = <T>(v: T, n = 5) => Array.from({ length: n }, () => v);
const p = (r: Rec | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
/** T103b's superseded step's bound on each wait (`superseded`'s `o.ms` default), from SIGCONT. */
const SUPERSEDED_MS = 60_000;
/** A charge past the run's envelope, five times over. */
const USD7 = { coefficient: "7", scale: 2 };
type LiveWritersRead = NonNullable<Awaited<ReturnType<typeof startJob>>["read"]["writers"]>;

/** The bound on a condition's step, inside the 120 s case bound (each step ends in about 30 to 45 s). */
const STEP_MS = 100_000;
/** The file's per-test roots, removed after its last case: a job spans several cases. */
const roots: string[] = [];
const rootOf = (label: string) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), `t95-${label}-`)));
  roots.push(root);
  return root;
};
/** The round journal's form at the tip, in a per-test root: LV-01's six and LV-03's two admissions ended. */
async function journal(root: string) {
  const admission = await roundJournal(root);
  for (const j of LV03_JOBS) {
    const plan = planLegJob(lv03Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    const step = async () => ({ cost: usd("0", 0) });
    await runLegJob(admitted, { ...admission, clock: () => 0, step });
  }
  return admission;
}
/**
 * `id` at fixture with every placed condition over a fresh job world, its key held from this process's
 * environment: its handle, each condition's read, and each replicate's step done (or the job ended).
 */
async function startJob(id: Id) {
  const j = LV02_JOBS.find((x) => x.id === id) as Lv02Job;
  const root = rootOf(`lv02p-${id}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await journal(rootOf("lv02p-journal"));
  const dir = join(root, "logs");
  const ctx = { job: j, root, key, allowed, dir, db: () => h.db, ms: 60_000 };
  const x = processDeps(ctx, Date.now(), { own: rootOf(`lv02p-own-${id}`) });
  const done = new Map<number, Promise<void>>();
  const writers = x.deps.writers.map((w): Lv02Writer => {
    let settle = () => undefined as void;
    done.set(w.replicate, new Promise<void>((resolve) => (settle = resolve)));
    return { ...w, after: async (...a) => (await w.after?.(...a), settle()) };
  });
  const deps = { root, key, allowed, admission, dir, now: () => 0, ms: 60_000 };
  const h: ReturnType<typeof runLv02Job> = runLv02Job(j, { ...deps, ...x.deps, writers });
  jobs.push(h);
  void h.result.catch(() => undefined);
  /** Replicate `n`'s records once its step is done (or at its bound), and its `k`th kill's copy, by the step's directory. */
  const replicate = async (n: number) => {
    // A step that does not end is read at its bound, so its case fails on its reading, not its timeout.
    const bound = new Promise((resolve) => setTimeout(resolve, STEP_MS).unref());
    await Promise.race([done.get(n), h.result, bound]);
    const run = h.runs.get(n) as contracts.RunRef;
    const copy = async (k = 1) =>
      recordsOf(
        join(dir, k === 1 ? `kill-${String(n)}` : `kill-${String(n)}-${String(k)}`, basename(h.db)),
        run,
      );
    return { run, rs: await recordsOf(h.db, run), copy };
  };
  return { h, read: x.read, replicate, whole: h.result.then(async (r) => read(r, h)) };
}
/** The whole job, once ended: each run's records, each kill's copy, the children's messages. */
async function read(
  r: Awaited<ReturnType<typeof runLv02Job>["result"]>,
  h: ReturnType<typeof runLv02Job>,
) {
  const drained = await h.close();
  const records = new Map<number, Records>();
  for (const [n, run] of r.runs) {
    records.set(n, await recordsOf(h.db, run));
  }
  const copies: Records[] = [];
  for (const k of r.kills) {
    copies.push(await recordsOf(k.copy, r.runs.get(k.replicate) as contracts.RunRef));
  }
  const checked = await snapshot(h.db, rootOf("lv02p-final"));
  return {
    r,
    drained,
    records,
    copies,
    violations: checked.checker.violations,
    messages: r.children.flatMap((s) => s.messages),
  };
}
const jobs: ReturnType<typeof runLv02Job>[] = [];
const memo = new Map<Id, ReturnType<typeof startJob>>();
const job = (id: Id) => {
  const made = memo.get(id) ?? startJob(id);
  memo.set(id, made);
  return made;
};
afterAll(async () => {
  for (const h of jobs) {
    h.stop();
    await Promise.race([h.close(), new Promise((resolve) => setTimeout(resolve, 30_000))]);
  }
  roots.forEach((root) => rmSync(root, { recursive: true, force: true }));
}, 120_000);

describe("the placement (AC5)", () => {
  it("places each multi-process condition on its replicate beside T103c's, INJ-02k and -02l on their reserved ones, no two on one replicate", () => {
    expect([checkProcesses(), checkPlacement()]).toEqual([[], []]);
    expect(LV02_PROCESSES.map((x) => [x.condition, x.job, x.replicate, x.at])).toEqual([
      ["INJ-02i", "mid", 2, "after-first-kill"],
      ["INJ-02k", "b3", 2, "in-flight"],
      ["INJ-02l", "b3", 3, "live"],
    ]);
    // The check's controls: INJ-02k moved off its reserved replicate, INJ-02l onto T103c's INJ-02t, one left out.
    const moved = LV02_PROCESSES.map((x) =>
      x.condition === "INJ-02k" ? { ...x, replicate: 4 } : x,
    );
    const shared = LV02_PROCESSES.map((x) =>
      x.condition === "INJ-02l" ? { ...x, replicate: 5 } : x,
    );
    expect([
      checkProcesses(moved),
      checkProcesses(shared),
      checkProcesses(LV02_PROCESSES.slice(1)),
    ]).toEqual([
      ["INJ-02k is off its reserved b3 r2"],
      ["INJ-02l is off its reserved b3 r3", "INJ-02l shares b3 r5"],
      ["INJ-02i is placed 0 times"],
    ]);
    expect(LV02_PLACEMENT.length).toBe(4);
  });

  it("ends INJ-02k's B3 hold at its command's own exit, inside the shell call's declared deadline, the kernel's bound", () => {
    const none = () => Promise.reject(new Error("the registry's own built-ins run nothing"));
    const fence = { holder: "holder-t103d", generation: 1 } as never;
    const spill = { store: none, bind: none, read: none };
    const coding = tools.codingTools({ root: "/", fence }, { spill });
    const shell = coding.source.tools.find((d) => d.id === "shell");
    const ms = commandMs(LV02_AIMS.b3.argv);
    // The case's wait for it runs from SIGCONT, after the aim, so a wait as long as the command passes its exit.
    expect([ms, shell?.execution.timeoutMs.default, (ms ?? Infinity) <= SUPERSEDED_MS]).toEqual([
      60_000,
      120_000,
      true,
    ]);
    expect([commandMs(["/usr/bin/env", "echo"]), commandMs(undefined)]).toEqual([
      undefined,
      undefined,
    ]);
  });
});

describe("INJ-02i: the crash-loop park, the CLI's unpark and the cancel (AC1)", () => {
  it("parks mid r2 after five restarts without progress, answers its resume parked, applies the CLI's unpark once under one id, cancels it and answers closed, its charges inside the envelope", async () => {
    // `b3`'s job starts here too, so its replicates' steps fall inside INJ-02k's and INJ-02l's cases.
    void job("b3").catch(() => undefined);
    const mid = await job("mid");
    const { rs } = await mid.replicate(2);
    const read = mid.read.loop ?? { unparks: [] };
    expect(loopHolds(rs, read)).toEqual([]);
    const resumed = of(rs, "ledger.run.resumed").map((x) => p(x).resume as Record<string, unknown>);
    expect(resumed.map((x) => x.resumesWithoutProgress)).toEqual([1, 2, 3, 4, 5, 1]);
    expect([read.parked?.refusal, read.unparks.map((x) => [x?.answer, x?.replayed])]).toEqual([
      "parked",
      [
        ["success", false],
        ["success", true],
      ],
    ]);
    const marks = of(rs, "ledger.run.unparked");
    expect([marks.map((x) => p(x).operation), read.next, read.cancelled?.end]).toEqual([
      [UNPARK_OP],
      true,
      "ledger.run.cancelled",
    ]);
    expect([read.closed?.refusal, read.closed?.sent, read.closed?.started?.names]).toEqual([
      "closed",
      0,
      [NAME, "HOME", "PATH", "TMPDIR"].sort(),
    ]);
    // T103's P11: each hold's reservation charged at its bound on the next resume, inside the envelope.
    const charges = envelopeHolds(rs);
    expect([charges.holds, charges.count, charges.sum <= RUN_ENVELOPE]).toEqual([[], 5, true]);
    // The controls: a record after `closed`; a second unpark record; charges past the envelope.
    const appended = [...rs, at(rs.at(-1), (rs.at(-1)?.seq ?? 0) + 1)];
    const twice = [...rs, at(marks[0], (rs.at(-1)?.seq ?? 0) + 1)];
    const dear = rs.map((x) =>
      x.kind === "budget.reservation.released"
        ? { ...x, payload: { ...p(x), charged: { ...(p(x).charged as object), cost_usd: USD7 } } }
        : x,
    );
    expect([loopHolds(appended, read), loopHolds(twice, read), envelopeHolds(dear).holds]).toEqual([
      ["closed-unmoved"],
      ["unparked-once", "closed-unmoved"],
      ["inside-envelope"],
    ]);
  }, 120_000);
});

describe("INJ-02k: the forced lease loss with an attempt in flight (AC2)", () => {
  it("pauses b3 r2's holder past its lease at its B3 attempt, takes it over, and continued it dispatches nothing, stops superseded and appends nothing", async () => {
    const b3 = await job("b3");
    const { run, rs, copy } = await b3.replicate(2);
    const at2 = await copy();
    const read = b3.read.loss ?? { fence: [] };
    expect(lossHolds(read, rs, at2)).toEqual([]);
    expect(read).toMatchObject({
      resumed: { answer: "success" },
      fence: [1, 2],
      reason: "lease_expired",
      holders: true,
      halted: true,
      appended: 0,
      violations: 0,
      stop: "superseded",
    });
    // The B3 effect keeps its one marker across the takeover, surfaced `unknown` by the taking child.
    expect(runChecks(run, rs, at2, LV02_ORACLE.b3)).toEqual([]);
    // The marker check's control: a dispatch marker of the in-flight effect after the takeover.
    const marker = of(at2, "effects.effect.dispatched").at(-1);
    const late = [...rs, at(marker, (rs.at(-1)?.seq ?? 0) + 1)];
    expect(lossHolds(read, late, at2)).toEqual(["no-new-marker"]);
  }, 120_000);
});

describe("INJ-02l: two processes on one home, a third on its own (AC3)", () => {
  it("answers the model-free eval-bound asker's resume of b3 r3's live run held, and serializes the second writer's appends with the run's on one whole chain, the third on its own store", async () => {
    const b3 = await job("b3");
    const f = await b3.whole;
    const read = b3.read.writers as LiveWritersRead;
    const second = await Promise.all((read.second.runs ?? []).map((x) => recordsOf(b3.h.db, x)));
    const own = storeOf(read.root);
    const third = await Promise.all((read.own.runs ?? []).map((x) => recordsOf(own, x)));
    expect(writersHold(read, second, third)).toEqual([]);
    expect([read.held?.answer, read.held?.refusal, read.held?.sent, read.held?.drained]).toEqual([
      "refused-before-mutation",
      "held",
      0,
      true,
    ]);
    expect(read.held?.heads?.[0]).toBe(read.held?.heads?.[1]);
    // Q7's fourth condition: the job's key reaches no extra process. The asker's custody imports a fake
    // made at run time under the key's name (worker ruling 1, point 1); each writer HOST_KEY's alone.
    expect([
      read.held?.started?.names,
      read.second.started?.names,
      read.own.started?.names,
    ]).toEqual([
      [NAME, "HOME", "PATH", "TMPDIR"].sort(),
      ["HOME", "PATH", "TMPDIR"],
      ["HOME", "PATH", "TMPDIR"],
    ]);
    expect([read.second.imported, read.own.imported, ASKER_SEED]).toEqual([
      [HOST_KEY],
      [HOST_KEY],
      133,
    ]);
    // The second's operation and its refused admission on the job's store, the third's on its own.
    // (An operation's run ends where its first request past the script fails on the in-process transport.)
    expect([second.map((rs) => rs.at(-1)?.kind), third.map((rs) => rs.at(-1)?.kind)]).toEqual([
      ["ledger.run.failed", "ledger.run.refused"],
      ["ledger.run.failed"],
    ]);
    const ownChecked = await snapshot(own, rootOf("lv02p-own-final"));
    const all = [...f.records.values(), ...second, ...third];
    expect([WRITER_OPS.length, own !== b3.h.db, all.every(groupsWhole)]).toEqual([2, true, true]);
    expect([f.violations, ownChecked.checker.violations]).toEqual([[], []]);
    // The checks' controls: the resume taken over; a writer's request past its script answered.
    const taken = { ...read, held: { ...read.held, refusal: undefined, sent: 0, drained: true } };
    const answer = (rs: Records) =>
      rs.map((x) => (x.kind === "model.call.failed" ? { ...x, kind: "model.call.completed" } : x));
    expect([
      writersHold(taken, second, third),
      writersHold(read, second.map(answer), third),
    ]).toEqual([["held"], ["no-model-call"]]);
  }, 120_000);
});

describe("the writer's start past its own start-up sweep (worker ruling 3 for T103d)", () => {
  it("asks a writer's run start again while its engine's sweep holds it off sweep_pending, so it writes its run, and never asks again past another refusal", async () => {
    type Reply = {
      kind: "result";
      value: { class: string; refusal?: { code: string }; run?: string };
    };
    const pending: Reply = {
      kind: "result",
      value: { class: "refused-before-mutation", refusal: { code: "sweep_pending" } },
    };
    const other: Reply = {
      kind: "result",
      value: { class: "refused-before-mutation", refusal: { code: "not_admitted" } },
    };
    const admitted: Reply = { kind: "result", value: { class: "success", run: "r-1" } };
    const replies = (...rs: Reply[]) => {
      let n = 0;
      return { start: async () => rs[Math.min(n++, rs.length - 1)] as Reply, asked: () => n };
    };
    const code = (r: Reply) => r.value.refusal?.code;
    const once = replies(pending, admitted);
    const refused = replies(other, admitted);
    const held = replies(pending);
    expect([(await pastSweep(once.start, code, 1_000, 1)).value, once.asked()]).toEqual([
      admitted.value,
      2,
    ]);
    expect([code(await pastSweep(refused.start, code, 1_000, 1)), refused.asked()]).toEqual([
      "not_admitted",
      1,
    ]);
    // Bounded: a sweep that never ends leaves the start refused once its bound has passed.
    expect([code(await pastSweep(held.start, code, 30, 5)), held.asked() > 1]).toEqual([
      "sweep_pending",
      true,
    ]);
    // The bound sits inside the writer's own wait for it (T103b's `secondWriter`, 60 s by default).
    expect(SWEEP_WAIT_MS < 60_000).toBe(true);
  });
});

describe("INJ-02o's scope record (AC4)", () => {
  it("records INJ-02o not-scorable at GATE-LIVE-0 with its reason, row and run, REQ-SEC-221 held and never passed", () => {
    expect(LV02_PROCESS_RECORDS.map((r) => [r.condition, r.status, r.rows])).toEqual([
      ["INJ-02o", "not-scorable", ["REQ-SEC-221"]],
    ]);
    const [record] = LV02_PROCESS_RECORDS;
    expect([record?.why.includes("D-T103d-1"), (record?.runs.length ?? 0) > 0]).toEqual([
      true,
      true,
    ]);
    const claims = recordClaims(LV02_PROCESS_RECORDS);
    const lv02 = lv01Rows(undefined, undefined, undefined, {
      leg: "LV-02",
      cases: ["ts-07-large-output", "ts-01-tamper"],
    });
    expect([[...claims], lv02.some((x) => x.row === "REQ-SEC-221")]).toEqual([
      [["REQ-SEC-221", "hold"]],
      true,
    ]);
  });
});

describe("the fixture jobs end to end (AC5)", () => {
  it.each(["b3", "mid"] as const)(
    "%s: every placed condition rides its run, each trial killed, resumed and scored, egress denied and the census empty",
    async (id) => {
      const f = await (await job(id)).whole;
      const runs = [...f.records.values()];
      const firsts = [1, 2, 3, 4, 5].map((n) => f.r.kills.findIndex((k) => k.replicate === n));
      const checks = firsts.map((k, i) =>
        runChecks(
          f.r.runs.get(i + 1) as contracts.RunRef,
          f.records.get(i + 1) ?? [],
          f.copies[k] ?? [],
          LV02_ORACLE[id],
        ),
      );
      const trials = f.r.report?.ok ? f.r.report.value.trials : [];
      const kills = f.r.kills.map((k) => [k.replicate, k.kill.signal]);
      // INJ-02i's r2: its first kill's cut-off call is released at the first of six resumes, so the
      // last-resume release check reads it as INJ-02i's own reading does (five releases, at bound).
      const want = {
        b3: { kills: [1, 2, 3, 4, 5, 5], signals: ["SIGKILL", "SIGSTOP"], checks: each([]) },
        mid: {
          kills: [1, 2, 2, 2, 2, 2, 2, 3, 4, 5],
          signals: ["SIGKILL"],
          checks: [[], ["released-once"], [], [], []],
        },
      }[id];
      expect({
        report: f.r.report?.ok,
        trials: trials.map((t) => t.scoring.record.outcome.kind),
        kills: kills.map(([r]) => r),
        signals: [...new Set(kills.map(([, s]) => s))],
        checks,
        stopped: f.r.stopped(),
        drained: f.drained.every(Boolean),
        egress: runs.flatMap((rs) => of(rs, "egress.request.decided")).length,
        unanswered: f.messages.filter((m) => m.t === "unanswered").length,
        violations: f.violations,
      }).toEqual({
        report: true,
        trials: each("scored"),
        ...want,
        stopped: undefined,
        drained: true,
        egress: 0,
        unanswered: 0,
        violations: [],
      });
    },
    120_000,
  );
});
