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
import { type Spawned, holdKey, recordsOf } from "./lv02-kill.js";
import { lv05Journal } from "./lv05-fixture.js";
import {
  type Lv05PauseDeps,
  PAUSE_AT,
  PAUSE_WINDOW_MS,
  type PauseLine,
  continueAll,
  isStopped,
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
