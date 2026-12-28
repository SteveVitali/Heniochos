import "../no-network.js";
// T104c's fixture job (ADR-446; AC1 to AC3): LV-05's j4 at K = 5 in one engine child, each run stopped
// by the child's own handle once its first request is sent, held a fixed window inside the run lease,
// continued by the same handle, and scored. No model, provider or non-loopback call: T44's exchanges,
// the fixture backend with egress denied, a fake key. No child is left stopped: each case's `afterEach`
// reads every child this file started, and the `afterAll` continues and closes them.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { contracts, ledger } from "@heniochos/sdk";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { MAX_BODY_BYTES } from "./lv01.js";
import { type Spawned, holdKey, recordsOf } from "./lv02-kill.js";
import { lv05Journal } from "./lv05-fixture.js";
import {
  type Lv05PauseDeps,
  type Lv05PauseResult,
  PAUSE_AT,
  PAUSE_DIFFERS,
  PAUSE_WINDOW_MS,
  type PauseLine,
  continueAll,
  isStopped,
  pauseReadings,
  runLv05Pause,
  signal,
  stillStopped,
} from "./lv05-pause.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 177);
/** The seeds of the keys in use beside this file's: the fixture's (95), HOST's (101) and the LV keys. */
const IN_USE = [95, 96, 98, 99, 101, 103, 125, 127, 129, 131, 133, 138, 160];
const each = <T>(v: T, n = 5) => Array.from({ length: n }, () => v);
const RUNS = [1, 2, 3, 4, 5];

afterEach(() => {
  // A case that throws or times out with a child stopped fails here, before the `afterAll`'s continue.
  expect(stillStopped()).toEqual([]);
});
afterAll(async () => {
  const end = await continueAll();
  expect([end.continued, end.drained.every(Boolean)]).toEqual([0, true]);
});

/** j4 at fixture over a fresh job world and LV-05's journal, the key held from this process's environment. */
async function pauseJob(label: string, more: Partial<Lv05PauseDeps> = {}) {
  const root = tempRoot(`lv05-${label}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await lv05Journal(tempRoot("lv05-journal"));
  const dir = join(root, "logs");
  const h = runLv05Pause({ root, key, allowed, admission, dir, now: () => 0, ms: 60_000, ...more });
  return { h, r: await h.result, admission };
}
/** j4's five runs, run once and read whole (its records once its child is gone) before its roots go. */
async function j4() {
  const { h, r, admission } = await pauseJob("j4");
  const closed = await h.close();
  const read = async ([n, run]: [number, contracts.RunRef]) =>
    [n, await recordsOf(h.db, run)] as const;
  return {
    r,
    closed,
    records: new Map(await Promise.all([...r.runs].map(read))),
    ended: admission.journal.events.filter((e) => e.kind === "ended").at(-1),
  };
}
let made: ReturnType<typeof j4> | undefined;
const fixture = () => (made ??= j4());
/** Run `n`'s first line `t` in the timeline, by index. */
const indexOf = (lines: readonly PauseLine[], n: number, t: string) =>
  lines.findIndex((l) => l.replicate === n && (l.t === t || l.signal === t));

describe("INJ-05m's pause, by the child's own handle (AC1)", () => {
  it("stops each run once its first request is sent, reads it stopped, and continues it by the same handle", async () => {
    const { r, closed } = await fixture();
    const keys = IN_USE.map((n) => contracts.fakeCredential("anthropic-api-key", n));
    expect(keys.includes(KEY)).toBe(false);
    const signals = r.lines.filter((l) => l.t === "signal");
    expect(
      signals.map((l) => [l.replicate, l.signal, l.pid === r.child.child.pid, l.own, l.sent]),
    ).toEqual(
      RUNS.flatMap((n) => [
        [n, "SIGSTOP", true, true, true],
        [n, "SIGCONT", true, true, true],
      ]),
    );
    // Each stop after its run's `sent` line, in arrival order; each read stopped, then running.
    const after = RUNS.map((n) => indexOf(r.lines, n, "sent") < indexOf(r.lines, n, "SIGSTOP"));
    const read = r.pauses.map((p) => [p.replicate, p.sent.ordinal, ...p.states.map(isStopped)]);
    expect([after, read]).toEqual([each(true), RUNS.map((n) => [n, PAUSE_AT, true, false])]);
    expect(r.pauses.every((p) => p.states.length === 2 && p.states[1] !== undefined)).toBe(true);
    // The child's group is empty once its channel is closed: its sidecar was never stopped.
    expect([closed.drained, r.thrown]).toEqual([[true], []]);
  });

  it("continues its child in the finally when the window throws, and leaves none stopped", async () => {
    const thrown = () => Promise.reject(new Error("the window threw"));
    const { r } = await pauseJob("thrown", { runs: 1, wait: thrown });
    // The child is left running here: this case's `afterEach` reads it, and the `afterAll` closes it.
    expect([r.thrown, r.record?.outcome]).toEqual([["the window threw"], "held"]);
  });

  it("sends only to the step's own child's handle, recording and refusing any other target", () => {
    // A stand-in handle: no process stands behind it, so no target here is ever signalled.
    const kills: string[] = [];
    const child = { pid: undefined, kill: (sig: string) => kills.push(sig) > 0 };
    const s = { child } as unknown as Pick<Spawned, "child">;
    const o = { replicate: 1, lines: [] as PauseLine[] };
    const sent = [signal(s, {}, "SIGSTOP", o), signal(s, child, "SIGCONT", o)];
    expect([sent, kills, o.lines.map((l) => [l.signal, l.own, l.sent])]).toEqual([
      [false, true],
      ["SIGCONT"],
      [
        ["SIGSTOP", false, false],
        ["SIGCONT", true, true],
      ],
    ]);
  });
});

describe("INJ-05m's window, inside the run lease (AC2)", () => {
  it("is one fixed constant, at most 10,000 ms and under the lease", () => {
    expect([PAUSE_WINDOW_MS, PAUSE_WINDOW_MS < ledger.DEFAULT_LEASE_MS]).toEqual([5_000, true]);
  });

  it("holds each run stopped for the window and no longer than the lease, with no takeover", async () => {
    const { r, records } = await fixture();
    const span = (n: number) => {
      const at = (sig: string) => r.lines[indexOf(r.lines, n, sig)]?.at ?? Number.NaN;
      return at("SIGCONT") - at("SIGSTOP");
    };
    const inside = RUNS.map((n) => span(n) >= PAUSE_WINDOW_MS && span(n) < ledger.DEFAULT_LEASE_MS);
    const resumed = [...records.values()].map((rs) =>
      rs.filter((x) => x.kind === "ledger.run.resumed"),
    );
    expect([inside, resumed.map((x) => x.length)]).toEqual([each(true), each(0)]);
  });
});

describe("j4's readings, end to end (AC3)", () => {
  it("reads each run observed: its call and run completed, its trial scored, no takeover, the instant not observed", async () => {
    const { r, records } = await fixture();
    // LV-01's shape: runs by replicate, nothing refused, the report; each trial its run's, scored.
    const trials = r.report?.ok ? r.report.value.trials : [];
    expect([r.runs.size, r.refused, r.record?.outcome, r.report?.ok]).toEqual([
      5,
      [],
      "completed",
      true,
    ]);
    expect(trials.map((t) => [t.scoring.record.outcome.kind, t.attempts.at(-1)?.run.run])).toEqual(
      RUNS.map((n) => ["scored", r.runs.get(n)?.run]),
    );
    const read = pauseReadings(r, records);
    expect(read.map((x) => [x.id, x.outcome, x.why, x.inPause, x.differs])).toEqual(
      RUNS.map((n) => [
        `lv05/pause/j4/r${String(n)}`,
        "observed",
        [],
        "not-observed",
        PAUSE_DIFFERS,
      ]),
    );
    // The gate's done against the continue is recorded in every run; its order is never asserted.
    expect(read.map((x) => typeof x.spanned)).toEqual(each("boolean"));
    expect(pauseReadings(r, records, "real").map((x) => x.differs)).toEqual(each([]));
  });

  it("logs each run's spend as T103a's step returns it, egress denied and the census empty", async () => {
    const { r, records, ended } = await fixture();
    const logged = (ended as { spent?: contracts.Money } | undefined)?.spent as contracts.Money;
    const steps = r.spend.map((s) => contracts.addMoney(s.priced, s.estimated));
    const sent = (t: string) => r.child.messages.filter((m) => m.t === t);
    const all = [...records.values()].flat();
    expect({
      spend: r.spend.map((s) => s.replicate),
      logged: contracts.compareMoney(
        logged,
        steps.reduce((a, b) => contracts.addMoney(a, b)),
      ),
      egress: all.filter((x) => x.kind === "egress.request.decided").length,
      unanswered: sent("unanswered").length,
      over: sent("body").filter((m) => (m.bytes as number) > MAX_BODY_BYTES).length,
    }).toEqual({ spend: RUNS, logged: "equal", egress: 0, unanswered: 0, over: 0 });
  });

  it("reads a run failed when its trial is not scored or the report is refused, while the job completes", async () => {
    const { r, records } = await fixture();
    const report = r.report?.ok ? r.report.value : undefined;
    const [first, ...rest] = report?.trials ?? [];
    const outcome = { kind: "not-scorable" };
    const unscored = { ...first, scoring: { record: { ...first?.scoring.record, outcome } } };
    const doctored = {
      ...r,
      report: { ok: true, value: { ...report, trials: [unscored, ...rest] } },
    };
    const error = contracts.refusal("not_admitted", "the report is refused", ["report"]);
    const refused = { ...r, report: { ok: false, error } };
    const read = (x: object) => pauseReadings(x as Lv05PauseResult, records);
    expect([
      doctored.record?.outcome,
      read(doctored).map((x) => x.outcome),
      read(doctored)[0]?.why,
      read(refused).map((x) => x.outcome),
    ]).toEqual([
      "completed",
      ["failed", ...each("observed", 4)],
      ["run 1's trial is not scored"],
      each("failed"),
    ]);
  });
});
