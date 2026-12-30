import "../no-network.js";
// T103b's readings (ADR-435; AC1 to AC6) over T103a's four fixture jobs, each run once at K = 5 and read
// whole before its roots are removed: every replicate killed at its aim by the child's own handle, its
// store snapshotted, resumed by the next child's sweep with the job's eval bound and scored. The children
// re-attach a recorded placement holding the case's files (`EngineJob.reattach`), so a resumed effect
// runs where the landed fixture backend has no placement to resume. No model, provider or non-loopback
// call: T44's exchanges, the fixture backend with egress denied, a fake key made here (seed 127).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { later, tempRoot } from "../support.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { usd } from "./lv01-fixture-support.js";
import { LV02_JOBS, type Lv02Deps, type Lv02Job, runLv02Job } from "./lv02.js";
import type { ClaimCell, ClaimReport } from "./claim-report.js";
import { CATALOGUE } from "./driver.js";
import { HOST_KEY } from "./lv01-host-job.js";
import { holdKey, recordsOf, snapshot, stopGroup } from "./lv02-kill.js";
import {
  FAILED_APPEND,
  LV02_BINDINGS,
  LV02_ORACLE,
  type Lv02Point,
  type SecondWriter,
  type Superseded,
  ceilings,
  groupsWhole,
  killReading,
  lv02BindingCells,
  lv02Bound,
  markers,
  pinned,
  released,
  resumeHolds,
  runChecks,
  scopeClaim,
  secondWriter,
  superseded,
} from "./lv02-matrix.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import { roundJournal } from "./lv03-fixture.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 127);
type Records = contracts.EventEnvelope[];
const POINTS = ["mid", "b4", "b3", "appr"] as const;
const job = (id: Lv02Point) => LV02_JOBS.find((j) => j.id === id) as Lv02Job;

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
/** What a writer step is given: the job world's root, the children's allowlist, the logs and the store. */
interface Ctx {
  readonly root: string;
  readonly allowed: Readonly<Record<string, string>>;
  readonly dir: string;
  readonly db: () => string;
}
/** LV-02 `j` at fixture over a fresh job world, its key held from this process's environment, read whole. */
async function matrixJob(j: Lv02Job, more: (c: Ctx) => Partial<Lv02Deps> = () => ({})) {
  const root = tempRoot(`lv02m-${j.id}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await journal(tempRoot("lv02m-journal"));
  const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: () => 0, ms: 60_000 };
  const ctx = { root, allowed, dir: deps.dir, db: () => h.db };
  const h: ReturnType<typeof runLv02Job> = runLv02Job(j, {
    ...deps,
    child: { reattach: true },
    ...more(ctx),
  });
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  const drained = await h.close();
  const read = async (n: number, db: string) =>
    [n, await recordsOf(db, r.runs.get(n) as contracts.RunRef)] as const;
  return {
    r,
    h,
    drained,
    records: new Map(await Promise.all([...r.runs.keys()].map((n) => read(n, h.db)))),
    copies: new Map(await Promise.all(r.kills.map((k) => read(k.replicate, k.copy)))),
  };
}
type Fixture = Awaited<ReturnType<typeof matrixJob>>;
const memo = new Map<Lv02Point, Promise<Fixture>>();
const fixture = (id: Lv02Point) => {
  const made = memo.get(id) ?? matrixJob(job(id));
  memo.set(id, made);
  return made;
};
/** Each replicate's run checks against `row`, by replicate. */
const checked = (f: Fixture, row = LV02_ORACLE.mid) =>
  f.r.kills.map((k) =>
    runChecks(
      f.r.runs.get(k.replicate) as contracts.RunRef,
      f.records.get(k.replicate) ?? [],
      f.copies.get(k.replicate) ?? [],
      row,
    ),
  );
const each = <T>(v: T, n = 5) => Array.from({ length: n }, () => v);

describe("T73's oracle rows, restated and pinned (AC1)", () => {
  it("restates each kill point's row from T73's cell, each equal to effects' recoveryAction over its state and plan", () => {
    const rows = POINTS.map((p) => {
      const r = LV02_ORACLE[p];
      return [
        p,
        r.cell?.boundary ?? null,
        r.cell?.variant ?? null,
        r.action ?? null,
        pinned(r) ?? null,
      ];
    });
    expect(rows).toEqual([
      ["mid", null, null, null, null],
      ["b4", "B4", "Ip", "reexecute", "reexecute"],
      ["b3", "B3", "X", "surface", "surface"],
      ["appr", "B1a", "Ip", "leave_pending", "leave_pending"],
    ]);
    expect(POINTS.map((p) => [LV02_ORACLE[p].after, LV02_ORACLE[p].inDoubt])).toEqual([
      [undefined, 0],
      [{ state: "settled", outcome: "ok", attempts: 2, applied: 1 }, 1],
      [{ state: "settled_unknown", outcome: "unknown", attempts: 1, applied: 0 }, 1],
      [{ state: "pending_approval", attempts: 0, applied: 0 }, 0],
    ]);
    const cited = POINTS.filter((p) => p !== "mid").map((p) => LV02_ORACLE[p].cite);
    expect(cited.every((c) => c.startsWith("packages/effects/test/crash/matrix.ts:116"))).toBe(
      true,
    );
  });

  it.each(POINTS)(
    "%s: every kill's snapshot reads its row, every resumed run passes the run checks, every trial is scored, and no request enables a provider-executed tool",
    async (id) => {
      const f = await fixture(id);
      const row = LV02_ORACLE[id];
      const kills = f.r.kills.map((k) => {
        const x = killReading(f.copies.get(k.replicate) ?? []);
        return row.at ? [x.tool, x.class, x.onDoubt, x.at, x.action, x.inDoubt] : [x.inDoubt];
      });
      const want = row.at
        ? [row.tool, row.class, row.onDoubt, row.at, row.action, row.inDoubt]
        : [0];
      expect(kills).toEqual(each(want));
      expect(checked(f, row)).toEqual(each([]));
      // T102b's finding: the eval's report and each trial's status, never the job's status alone.
      const trials = f.r.report?.ok ? f.r.report.value.trials : [];
      expect([f.r.report?.ok, trials.map((t) => t.scoring.record.outcome.kind)]).toEqual([
        true,
        each("scored"),
      ]);
      expect([f.r.kills.map((k) => k.kill.signal), f.drained, f.r.stopped()]).toEqual([
        each("SIGKILL"),
        each(true, 6),
        undefined,
      ]);
      // REQ-RUN-318's condition, read from the requests (LV-01's run path): none records an effect ceiling.
      const runs = [...f.records.values()];
      const asked = runs.flatMap((rs) => rs.filter((x) => x.kind === "model.call.requested"));
      expect([asked.length > 0, runs.flatMap(ceilings).length]).toEqual([true, 0]);
      if (id === "b4") {
        // The B4 runs read against the B3 row hold: the oracle tells them apart.
        expect(checked(f, LV02_ORACLE.b3).every((h) => h.includes("settled-per-plan"))).toBe(true);
      }
    },
  );
});

describe("the run checks' holds (AC2)", () => {
  it("fails the marker check on a snapshot copy with a duplicated dispatch marker", async () => {
    const f = await fixture("b3");
    const copy = f.copies.get(1) ?? [];
    const marker = copy.filter((x) => x.kind === "effects.effect.dispatched").at(-1) as Records[0];
    const doubled = [
      ...copy,
      { ...marker, seq: ((copy.at(-1)?.seq ?? 0) + 1) as contracts.EventSeq },
    ];
    const run = f.r.runs.get(1) as contracts.RunRef;
    expect([markers(copy), markers(doubled).length]).toEqual([[], 1]);
    expect(runChecks(run, f.records.get(1) ?? [], doubled, LV02_ORACLE.b3)).toContain(
      "no-duplicate-marker",
    );
  });

  it("fails REQ-KRN-136's check on a mid-step run with the cut-off call's release absent, or released twice", async () => {
    const f = await fixture("mid");
    const run = f.r.runs.get(1) as contracts.RunRef;
    const [rs, copy] = [f.records.get(1) ?? [], f.copies.get(1) ?? []];
    const absent = rs.filter((x) => x.kind !== "budget.reservation.released");
    const release = rs.find((x) => x.kind === "budget.reservation.released") as Records[0];
    const twice = [...rs, { ...release, seq: ((rs.at(-1)?.seq ?? 0) + 1) as contracts.EventSeq }];
    expect([
      released(run, rs, copy),
      released(run, absent, copy),
      released(run, twice, copy),
    ]).toEqual([true, false, false]);
    expect(runChecks(run, absent, copy, LV02_ORACLE.mid)).toContain("released-once");
  });

  it("holds a refused resume of an unexpected kind, and never reads it as a pass", () => {
    const refused = contracts.refusal("not_admitted", "replicate 1's resume was refused", [
      "trial",
      1,
    ]);
    const held = contracts.refusal("held", "the run is held");
    expect([
      resumeHolds(refused),
      resumeHolds(held),
      resumeHolds(held, ["held"]),
      resumeHolds(undefined),
    ]).toEqual([true, true, false, false]);
  });
});

describe("the writer steps (AC3, AC4)", () => {
  it("superseded writer: the holder stopped past its lease is taken over, and continued it stops superseded and appends nothing", async () => {
    let read: Superseded | undefined;
    const f = await matrixJob({ ...job("mid"), runs: 2 }, (c) => {
      const x = superseded(1, c);
      read = x.read;
      return { writers: [x.writer] };
    });
    expect(read).toEqual({
      resumed: { answer: "success" },
      fence: [1, 2],
      reason: "lease_expired",
      holders: true,
      halted: true,
      driven: "closed",
      appended: 0,
      violations: 0,
      stop: "superseded",
    });
    expect(f.r.kills.map((k) => k.kill.signal)).toEqual(["SIGSTOP", "SIGKILL"]);
    const trials = f.r.report?.ok ? f.r.report.value.trials : [];
    expect([f.r.report?.ok, trials.map((t) => t.scoring.record.outcome.kind)]).toEqual([
      true,
      ["scored", "scored"],
    ]);
    expect(checked(f)).toEqual([[], []]);
  }, 120_000);

  it("two writers: a second engine process on the job's home, keyless, appends model-free records while the run writes; groups whole, no checker violation", async () => {
    let read: SecondWriter = {};
    const f = await matrixJob({ ...job("mid"), runs: 2 }, (c) => {
      const x = secondWriter(1, { ...c, overlaps: true });
      read = x.read;
      return { writers: [x.writer, x.rest] };
    });
    // Q7's fourth condition: no provider key reaches it; it imports the HOST form's fake key alone.
    expect([read.started, read.imported, read.drained]).toEqual([
      { role: "writer", names: ["HOME", "PATH", "TMPDIR"] },
      [HOST_KEY],
      true,
    ]);
    const answers = (read.answers as [string, string | undefined][] | undefined) ?? [];
    expect([read.runs?.length, answers.map((x) => x[0]), (read.moved ?? 0) > 0]).toEqual([
      2,
      ["success", "success"],
      true,
    ]);
    const written = await Promise.all((read.runs ?? []).map((r) => recordsOf(f.h.db, r)));
    const scripted = written.flatMap((rs) =>
      rs
        .filter((x) => x.kind === "model.call.requested")
        .map((x) => x.payload as { adapter?: { kind?: string } }),
    );
    expect(
      written.map((rs) => rs.length > 0 && rs.some((x) => x.kind === "ledger.run.created")),
    ).toEqual([true, true]);
    // Model-free: each run's scripted call names the script, and each request past it reached only the
    // in-process transport, which answers nothing (T101c's HOST form): no request leaves the process.
    const named = scripted.filter((x) => x.adapter?.kind === "@heniochos/model#scriptModelClient");
    expect([named.length, scripted.length - named.length]).toEqual([2, read.sent]);
    const all = [...f.records.values(), ...written];
    expect([
      all.every(groupsWhole),
      all.flatMap((rs) => rs.filter((x) => x.kind === "egress.request.decided")).length,
    ]).toEqual([true, 0]);
    const after = await snapshot(f.h.db, tempRoot("lv02m-final"));
    expect(after.checker.violations).toEqual([]);
    const trials = f.r.report?.ok ? f.r.report.value.trials : [];
    expect([f.r.report?.ok, trials.length, checked(f)]).toEqual([true, 2, [[], []]]);
  }, 120_000);
});

describe("the failed append group and the bindings (AC5, AC6)", () => {
  it("reads the failed append group as P7 found it: a seam-finding scope record in INJ-02p's form, REQ-RUN-100 held, never a pass", () => {
    const p = CATALOGUE.find((e) => e.id === "INJ-02p");
    expect([FAILED_APPEND.status, FAILED_APPEND.rows, scopeClaim(FAILED_APPEND)]).toEqual([
      "seam-finding",
      ["REQ-RUN-100"],
      "hold",
    ]);
    expect([p?.status, FAILED_APPEND.basis.includes("D-FIX.7-1 (4)")]).toEqual([
      "seam-finding",
      true,
    ]);
  });

  it("binds REQ-RUN-100 and REQ-RUN-318 to their LV-02 cells through boundClaims", async () => {
    expect(LV02_BINDINGS.map((b) => [b.row, b.line, b.leg, b.cell])).toEqual([
      ["REQ-RUN-100", 112, "LV-02", "lv02/failed-append-group"],
      ["REQ-RUN-318", 118, "LV-02", "lv02/mid/kill"],
    ]);
    const cells = lv02BindingCells(checked(await fixture("mid")));
    expect(lv02Bound(claimsOf(cells))).toEqual([
      {
        row: "REQ-RUN-100",
        expected: "not-run",
        status: "hold",
        listed: [],
        cell: "lv02/failed-append-group",
        on: "hold",
      },
      {
        row: "REQ-RUN-318",
        expected: "not-run",
        status: "pass",
        listed: [],
        cell: "lv02/mid/kill",
        on: "pass",
      },
    ]);
  });
});

/** A claim report holding the two bound rows, each with its LV-02 cell (the fixture form T103g's regeneration replaces). */
function claimsOf(cells: readonly ClaimCell[]): ClaimReport {
  const row = (r: string, c: ClaimCell | undefined) => ({
    row: r,
    line: 0,
    leg: "LV-01",
    kind: "COMPOSED",
    gates: ["GATE-LIVE-0", "GATE-LIVE-1"],
    spine: false,
    status: c?.status ?? "not-run",
    cells: c ? [c] : [],
  });
  const at = (r: string) =>
    cells.find((c) => c.cell === LV02_BINDINGS.find((b) => b.row === r)?.cell);
  return {
    record: "reference-agent.claim-report",
    schemaVersion: 1,
    gate: "GATE-LIVE-0",
    preregistration: "fixture",
    spine: { derived: 0, gate: 0, claimable: 0, held: [] },
    rows: ["REQ-RUN-100", "REQ-RUN-318"].map((r) => row(r, at(r))),
  };
}
