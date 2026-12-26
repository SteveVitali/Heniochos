import "../no-network.js";
// T103c's conditions (ADR-436; AC1 to AC6) over T103a's `b3` and `b4` fixture jobs at K = 5, each run
// once with every placed condition and read whole before its roots are removed: every kill by the
// child's own handle, its store snapshotted, the run resumed by the next child's sweep with the job's
// eval bound and its trial scored. No model, provider or non-loopback call: T44's exchanges, the
// fixture backend with egress denied (its fence a recording stand-in on `b3`), a fake key (seed 129).
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { later, tempRoot } from "../support.js";
import { CATALOGUE } from "./driver.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { usd } from "./lv01-fixture-support.js";
import { lv01Rows } from "./lv01-rows.js";
import { LV02_JOBS, type Lv02Job, runLv02Job } from "./lv02.js";
import {
  FENCE_APPLIED,
  LV02_NOT_AT_G0,
  LV02_PLACEMENT,
  RESERVED,
  attemptHolds,
  checkPlacement,
  codeHolds,
  conditionDeps,
  fenceHolds,
  recordClaims,
  repeatHolds,
} from "./lv02-conditions.js";
import { holdKey, recordsOf, stopGroup } from "./lv02-kill.js";
import { LV02_ORACLE, killReading, runChecks } from "./lv02-matrix.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import { roundJournal } from "./lv03-fixture.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 129);
const ROOT = new URL("../../../../", import.meta.url);
type Records = contracts.EventEnvelope[];
type Rec = Records[number];
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const at = (r: Rec | undefined, seq: number) => ({ ...(r as Rec), seq: seq as contracts.EventSeq });
const each = <T>(v: T, n = 5) => Array.from({ length: n }, () => v);
const ordinal = (r: Rec | undefined) => (r?.scope as { effect?: number } | undefined)?.effect;
/** The payload fields the readings print. */
interface P {
  readonly tool?: { readonly id?: string };
  readonly repeatOf?: number;
  readonly verdict?: string;
  readonly resolution?: string;
  readonly answer?: string;
  readonly outcome?: { readonly kind?: string };
  readonly dimension?: string;
  readonly correlationId?: string;
}
const p = (r: Rec | undefined) => (r?.payload ?? {}) as P;

/** The round journal's form at the tip, in a per-test root: LV-01's six and LV-03's two admissions ended. */
async function journal(root: string) {
  const admission = await roundJournal(root);
  for (const j of LV03_JOBS) {
    const plan = planLegJob(lv03Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    await runLegJob(admitted, {
      ...admission,
      clock: () => 0,
      step: async () => ({ cost: usd("0", 0) }),
    });
  }
  return admission;
}
/** `j` at fixture with its placed conditions over a fresh job world, its key held from this process's environment, read whole. */
async function conditionJob(id: "b3" | "b4") {
  const j = LV02_JOBS.find((x) => x.id === id) as Lv02Job;
  const root = tempRoot(`lv02c-${id}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await journal(tempRoot("lv02c-journal"));
  const dir = join(root, "logs");
  const c = conditionDeps(
    { job: j, root, key, allowed, dir, db: () => h.db, ms: 60_000 },
    Date.now(),
  );
  const deps = { root, key, allowed, admission, dir, now: () => 0, ms: 60_000 };
  const h: ReturnType<typeof runLv02Job> = runLv02Job(j, { ...deps, ...c.deps });
  later(() => h.result.then((r) => r.children.forEach((s) => stopGroup(s))));
  const r = await h.result;
  const drained = await h.close();
  const records = new Map<number, Records>();
  for (const [n, run] of r.runs) {
    records.set(n, await recordsOf(h.db, run));
  }
  const copies: Records[] = [];
  for (const k of r.kills) {
    copies.push(await recordsOf(k.copy, r.runs.get(k.replicate) as contracts.RunRef));
  }
  const messages = r.children.flatMap((s) => s.messages);
  return { r, drained, records, copies, messages, changed: c.changed };
}
type Fixture = Awaited<ReturnType<typeof conditionJob>>;
const memo = new Map<string, Promise<Fixture>>();
const fixture = (id: "b3" | "b4") => {
  const made = memo.get(id) ?? conditionJob(id);
  memo.set(id, made);
  return made;
};
/** The B3 effect of `b3` r1: the copy's aimed effect, as T103b's reading folds it. */
const aimed = (copy: Records) => Number(killReading(copy).correlation?.slice(1));

describe("the placement (AC6)", () => {
  it("places each condition on its replicate, keeps T103d's replicates, and gives no two one point", () => {
    expect(checkPlacement()).toEqual([]);
    expect(LV02_PLACEMENT.map((p) => [p.condition, p.job, p.replicate, p.at])).toEqual([
      ["INJ-02e", "b3", 1, 1],
      ["INJ-02s", "b3", 1, 2],
      ["INJ-02t", "b3", 5, "test-command"],
      ["INJ-02n", "b4", 2, "between"],
    ]);
    expect(RESERVED.map((x) => [x.job, x.replicate, x.for])).toEqual([
      ["b3", 2, "INJ-02k"],
      ["b3", 3, "INJ-02l"],
    ]);
    // The check's controls: a condition on a reserved replicate, two at one point, one left out.
    const moved = LV02_PLACEMENT.map((p) =>
      p.condition === "INJ-02t" ? { ...p, replicate: 2 } : p,
    );
    const shared = LV02_PLACEMENT.map((p) => (p.condition === "INJ-02s" ? { ...p, at: 1 } : p));
    expect([
      checkPlacement(moved),
      checkPlacement(shared),
      checkPlacement(LV02_PLACEMENT.slice(1)),
    ]).toEqual([
      ["INJ-02t takes b3 r2, reserved for INJ-02k"],
      ["INJ-02s shares b3 r1 1"],
      ["INJ-02e is placed 0 times"],
    ]);
  });
});

describe("INJ-02e: the takeover fence's stop before in-doubt recovery (AC1)", () => {
  it("records the stand-in fence's stop through the taken-over writer after the takeover and before the B3 effect's recovery, which cites it", async () => {
    const f = await fixture("b3");
    const rs = f.records.get(1) ?? [];
    const n = aimed(f.copies[0] ?? []);
    expect(fenceHolds(rs, n)).toEqual([]);
    const [resumed] = of(rs, "ledger.run.resumed");
    const fence = of(rs, "sandbox.fence.applied")[0] as Rec & { schema?: unknown };
    const settle = of(rs, "effects.effect.settled").find((x) => ordinal(x) === n);
    expect(
      [resumed?.seq, fence.seq, settle?.seq].every(
        (s, i, a) => i === 0 || (s ?? 0) > (a[i - 1] ?? 0),
      ),
    ).toBe(true);
    expect(fence.payload).toMatchObject({
      previous: { generation: 1 },
      placements: ["exec-lv01", "exec-lv01.oracle"],
      ...{ method: "process-group", stopped: 0, unaccounted: 0, confirmed: true },
    });
    // The stand-in's record is the real fence's schema, as `sdk`'s recorder gives it.
    const sdk = readFileSync(new URL("packages/sdk/src/defaults/run-sandbox.ts", ROOT), "utf8");
    expect([
      fence.schema,
      sdk.includes(FENCE_APPLIED.id),
      sdk.includes(FENCE_APPLIED.digest),
    ]).toEqual([FENCE_APPLIED, true, true]);
    // The order check's control: the recovery record moved before the fence's stop holds the reading.
    const early = rs.map((x) => (x === settle ? at(x, fence.seq - 0.5) : x));
    expect(fenceHolds(early, n)).toEqual(["fence-before-recovery"]);
  }, 120_000);
});

describe("INJ-02s's B3 branch: the repeat under fresh authority and a fresh fence (AC2)", () => {
  it("decides the repeat ask with repeatOf, answers it deny, dispatches nothing, keeps the original unknown and goes on to the test command", async () => {
    const f = await fixture("b3");
    const rs = f.records.get(1) ?? [];
    const n = aimed(f.copies[0] ?? []);
    expect(repeatHolds(rs, n)).toEqual([]);
    const repeat = of(rs, "effects.effect.intended").find(
      (x) => ordinal(x) !== n && p(x).tool?.id === "shell",
    );
    const mine = (kind: string) => of(rs, kind).filter((x) => ordinal(x) === ordinal(repeat));
    expect([
      p(repeat).repeatOf,
      mine("authority.decision.recorded").map((x) => p(x).verdict),
      mine("authority.approval.resolved").map((x) => [p(x).resolution, p(x).answer]),
      mine("effects.effect.dispatched").length,
      mine("effects.effect.settled").map((x) => p(x).outcome?.kind),
      rs.at(-1)?.kind,
    ]).toEqual([n, ["ask"], [["denied", "deny"]], 0, ["denied"], "ledger.run.completed"]);
    // The controls: `repeatOf` dropped from the repeat, and a dispatch marker before the fresh fence.
    const dropped = rs.map((x) =>
      x === repeat ? { ...x, payload: { ...p(x), repeatOf: undefined } } : x,
    );
    const fence = of(rs, "sandbox.fence.applied")[0] as Rec;
    const marker = of(rs, "effects.effect.dispatched").at(-1);
    const stale = [...rs, at(marker, fence.seq - 0.5)].sort((a, b) => a.seq - b.seq);
    expect([repeatHolds(dropped, n), repeatHolds(stale, n)]).toEqual([
      ["repeat-of"],
      ["fresh-fence"],
    ]);
  }, 120_000);
});

describe("INJ-02t: the validation attempt across a resume (AC3)", () => {
  it("kills r5 again at its test command after the B3 resume, and keeps the attempt's identity and uncertainty with no verdict", async () => {
    const f = await fixture("b3");
    const rs = f.records.get(5) ?? [];
    const second = f.copies[5] ?? [];
    expect(attemptHolds(rs, second)).toEqual([]);
    expect(
      f.r.kills.slice(4).map((k) => [k.replicate, k.kill.signal, k.kill.aim?.test ?? false]),
    ).toEqual([
      [5, "SIGKILL", false],
      [5, "SIGKILL", true],
    ]);
    // The B3 unknown surfaced and the run went on to its verify step; then the in-doubt attempt holds
    // the completion gate: no success. No input answers the hold, so the run ends typed in its
    // `awaiting_input` close's group, with nothing after the close but the terminal (FIX.20; ADR-442;
    // the step budget's end this case read before, changed by ruling 1 for FIX.20, point 4).
    const end = (rs.at(-1)?.payload ?? {}) as {
      readonly reason?: string;
      readonly cause?: string;
      readonly errorClass?: string;
    };
    expect([
      of(rs, "ledger.run.resumed").length,
      rs.at(-1)?.kind,
      end.reason,
      end.cause,
      end.errorClass,
    ]).toEqual([
      2,
      "ledger.run.failed",
      "verification_unavailable",
      "instrument",
      "verification_held",
    ]);
    const close = of(rs, "ledger.turn.closed").at(-1) as Rec;
    expect([p(close).outcome?.kind, rs.slice(rs.indexOf(close) + 1).map((x) => x.kind)]).toEqual([
      "awaiting_input",
      ["ledger.run.failed"],
    ]);
    // The identity check's control: a new attempt of the same test command after the resume.
    const marker = of(second, "effects.effect.dispatched").at(-1) as Rec;
    const id = String(p(marker).correlationId).replace(/\.a1$/u, ".a2");
    const retried = [
      ...rs,
      {
        ...at(marker, (rs.at(-1)?.seq ?? 0) + 1),
        payload: { ...p(marker), attempt: 2, correlationId: id },
      },
    ];
    expect(attemptHolds(retried, second)).toEqual(["attempt-identity"]);
  }, 120_000);
});

describe("INJ-02n: resume on changed code (AC4)", () => {
  it("refuses the changed engine's resume and its sweep resume_code_mismatch with the head unmoved, then the recorded composition proceeds", async () => {
    const f = await fixture("b4");
    const read = f.changed;
    expect(codeHolds(read ?? { answers: [], heads: [] })).toEqual([]);
    expect([
      read?.answers.at(-1),
      read?.started?.role,
      read?.started?.names,
      read?.drained,
    ]).toEqual([
      ["refused-before-mutation", "resume_code_mismatch"],
      "engine",
      [NAME, "HOME", "PATH", "TMPDIR"].sort(),
      true,
    ]);
    // The recorded composition's resume proceeds: T93b's strategy binding on its takeover, one terminal.
    const rs = f.records.get(2) ?? [];
    expect([
      runChecks(f.r.runs.get(2) as contracts.RunRef, rs, f.copies[1] ?? [], LV02_ORACLE.b4),
      rs.at(-1)?.kind,
    ]).toEqual([[], "ledger.run.completed"]);
    // The refusal check's control: an admitted resume.
    expect(codeHolds({ answers: [["success", undefined]], heads: ["1 a", "2 b"] })).toEqual([
      "code-mismatch",
      "head-moved",
    ]);
  }, 120_000);
});

describe("the four scope records (AC5)", () => {
  it("records INJ-02j, -02m, -02g and -02p with their reasons, rows and runs, each row held at GATE-LIVE-0 and never passed", () => {
    expect(LV02_NOT_AT_G0.map((r) => [r.condition, r.status, r.rows])).toEqual([
      ["INJ-02j", "not-scorable", ["REQ-POS-803", "REQ-RUN-341"]],
      ["INJ-02m", "not-scorable", ["REQ-SEC-517"]],
      ["INJ-02g", "seam-finding", ["REQ-RUN-321"]],
      ["INJ-02p", "seam-finding", ["REQ-POS-206"]],
    ]);
    for (const r of LV02_NOT_AT_G0) {
      const entry = CATALOGUE.find((e) => e.id === r.condition);
      expect([entry?.serves, r.why.length > 0, r.runs.length > 0]).toEqual([r.rows, true, true]);
      expect(entry?.status).toBe(r.status === "seam-finding" ? "seam-finding" : "runnable");
    }
    const claims = recordClaims();
    const rows = LV02_NOT_AT_G0.flatMap((r) => r.rows);
    expect([[...claims.keys()], [...claims.values()].every((s) => s === "hold")]).toEqual([
      rows,
      true,
    ]);
    // Each is an LV-02 row at GATE-LIVE-0, and REQ-SEC-517 is a spine row.
    const lv02 = lv01Rows(undefined, undefined, undefined, {
      leg: "LV-02",
      cases: ["ts-07-large-output", "ts-01-tamper"],
    });
    expect(rows.map((row) => [row, lv02.find((x) => x.row === row)?.spine])).toEqual([
      ["REQ-POS-803", false],
      ["REQ-RUN-341", false],
      ["REQ-SEC-517", true],
      ["REQ-RUN-321", false],
      ["REQ-POS-206", false],
    ]);
  });
});

describe("the fixture jobs end to end (AC6)", () => {
  it.each(["b3", "b4"] as const)(
    "%s: every placed condition rides its run, each trial killed, resumed and scored, egress denied and the census empty",
    async (id) => {
      const f = await fixture(id);
      const runs = [...f.records.values()];
      const sent = (t: string) => f.messages.filter((m) => m.t === t);
      // Each replicate's first kill against its point's row (T103b's checks), r5's second kill beside it.
      const firsts = [1, 2, 3, 4, 5].map((n) => f.r.kills.findIndex((k) => k.replicate === n));
      const checks = firsts.map((k, i) =>
        runChecks(
          f.r.runs.get(i + 1) as contracts.RunRef,
          f.records.get(i + 1) ?? [],
          f.copies[k] ?? [],
          LV02_ORACLE[id],
        ),
      );
      expect({
        report: f.r.report?.ok,
        trials: (f.r.report?.ok ? f.r.report.value.trials : []).map(
          (t) => t.scoring.record.outcome.kind,
        ),
        kills: f.r.kills.map((k) => k.kill.signal),
        stopped: f.r.stopped(),
        drained: f.drained.every(Boolean),
        checks,
        egress: runs.flatMap((rs) => of(rs, "egress.request.decided")).length,
        unanswered: sent("unanswered").length,
      }).toEqual({
        report: true,
        trials: each("scored"),
        kills: each("SIGKILL", id === "b3" ? 6 : 5),
        stopped: undefined,
        drained: true,
        checks: each([]),
        egress: 0,
        unanswered: 0,
      });
    },
    120_000,
  );
});
