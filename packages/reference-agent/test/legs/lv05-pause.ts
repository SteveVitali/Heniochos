// T104c's pause step (ADR-446): INJ-05m on LV-05's j4 (`leg-amendments-r1.csv` line 64), over T103's
// engine child and T103a's child-hosted eval:
// - **The job:** j4's runs in one engine child in start mode, as T103a's first child (its eval unbound:
//   no restart follows), each request through T103's IPC gate and T101's pacer, and no kill. Its
//   request is LV-01's with LV-05's leg, envelope and reasoning, binding no preset and placing no probe
//   (C5's fallback).
// - **The pause:** at each run's `sent` line, `SIGSTOP` by the child's own handle, the child read stopped
//   by one process-table read of the handle's own pid, the window, then `SIGCONT` by the same handle in a
//   `finally`, and the child read running. `signal` is the only sender: it sends to the step's own child's
//   handle alone and records every signal, sent or refused, in the step's timeline.
// - **No child left stopped:** each case's `afterEach` reads `stillStopped`, and the file's `afterAll`
//   runs `continueAll`, which continues each child still stopped by its handle and closes every channel.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { contracts, createCompositionHost, deployment, sandboxMacos } from "@heniochos/sdk";
import { type LegAdmissionDeps, type LegRun, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Job, type Lv01Result, lv01Pacer } from "./lv01.js";
import { type Lv02Spend, lv02Trials } from "./lv02.js";
import { serveGate } from "./lv02-gate.js";
import {
  type ChildMessage,
  type EngineInput,
  type EngineJob,
  type HeldKey,
  type Spawned,
  emptied,
  spawnEngine,
  teardown,
} from "./lv02-kill.js";
import { LV03_REASONING } from "./lv03.js";
import { LV05_ENVELOPE, LV05_JOBS, type Lv05Job, lv05Input } from "./lv05.js";

/** The pause's window, in milliseconds (P13): a sixth of the 30 s run lease, the same at fixture and live. */
export const PAUSE_WINDOW_MS = 5_000;
/** The call whose dispatch each run's `sent` line reports: the first, which every run makes. */
export const PAUSE_AT = 1;
export type PauseSignal = "SIGSTOP" | "SIGCONT";
/** A timeline entry, in arrival order: a child's line, or a signal the step sent or refused. */
export interface PauseLine {
  readonly t: string;
  readonly replicate?: unknown;
  readonly at: number;
  readonly signal?: PauseSignal;
  /** The target's pid, and whether the target was the step's own child's handle. */
  readonly pid?: number | undefined;
  readonly own?: boolean;
  readonly sent?: boolean;
}
/** A signal's target: the child's own handle, or (in a mutant only) anything else, which is refused. */
export interface SignalTarget {
  readonly pid?: number | undefined;
}

/** Every engine child this module started in this test file's process, with its HOME and its runs. */
const STARTED = new Map<
  Spawned,
  { readonly home: string; readonly runs: () => contracts.RunRef[] }
>();
const isRunning = (s: Spawned) => s.child.exitCode === null && s.child.signalCode === null;
/** The handle's own pid's state, by one process-table read in `leaderStart`'s form; none once gone. */
export function stateOf(s: Spawned): string | undefined {
  try {
    const pid = String(s.child.pid);
    const state = execFileSync(sandboxMacos.PROCESS_TABLE, ["-o", "stat=", "-p", pid], {
      env: { LC_ALL: "C", TZ: "UTC" },
      encoding: "utf8",
      timeout: 5_000,
    }).trim();
    return state || undefined;
  } catch {
    // An exited pid has no row: the read answers none.
    return undefined;
  }
}
/** Whether a process-table state reads stopped (`T`). */
export const isStopped = (state: string | undefined) => state?.startsWith("T") === true;
/** The pid of each child this module started that reads stopped now: each case's `afterEach` read. */
export const stillStopped = (): (number | undefined)[] =>
  [...STARTED.keys()].filter((s) => isRunning(s) && isStopped(stateOf(s))).map((s) => s.child.pid);
/**
 * Closes `children`'s channels, their lifelines, and answers whether each group is then empty, after
 * T103's teardown over each child's runs' fence rows (ADR-345).
 */
async function closeAll(children: readonly Spawned[]) {
  children.forEach((c) => c.child.connected && c.child.disconnect());
  await Promise.all(children.map((c) => c.exited));
  const torn = children.map((c) => {
    const at = STARTED.get(c);
    return at ? teardown(at.home, at.runs()) : undefined;
  });
  return { drained: await Promise.all(children.map((c) => emptied(c.child.pid as number))), torn };
}
/** The `afterAll`: each child still stopped continued by its own handle, then every channel closed. */
export async function continueAll() {
  const children = [...STARTED.keys()];
  const stopped = children.filter((s) => isRunning(s) && isStopped(stateOf(s)));
  stopped.forEach((s) => s.child.kill("SIGCONT"));
  return { continued: stopped.length, ...(await closeAll(children)) };
}

/** Sends `sig` only when `target` is `s`'s own handle, by that handle; records it, sent or refused. */
export function signal(
  s: Pick<Spawned, "child">,
  target: SignalTarget,
  sig: PauseSignal,
  o: { readonly replicate: number; readonly lines: PauseLine[] },
): boolean {
  const own = target === s.child;
  const sent = own && s.child.kill(sig);
  const at = Date.now();
  o.lines.push({
    t: "signal",
    replicate: o.replicate,
    at,
    signal: sig,
    pid: target.pid,
    own,
    sent,
  });
  return sent;
}
/** The first line of `s` that `pick` takes, or none once the child has exited or `ms` has passed. */
function lineOf(s: Spawned, pick: (m: ChildMessage) => boolean, ms: number) {
  return new Promise<ChildMessage | undefined>((resolve) => {
    const finish = (m?: ChildMessage) => {
      clearTimeout(timer);
      s.child.off("message", on);
      resolve(m);
    };
    const on = (m: ChildMessage) => (pick(m) ? finish(m) : undefined);
    const timer = setTimeout(finish, ms);
    s.child.on("message", on);
    void s.exited.then(() => finish());
    const seen = s.messages.find(pick);
    if (seen) {
      finish(seen);
    }
  });
}
const elapse = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
/** One run's pause: stopped by the handle and read, the window, then continued in a `finally` and read. */
async function pause(s: Spawned, o: Parameters<typeof signal>[3], wait = elapse) {
  const states: (string | undefined)[] = [];
  try {
    signal(s, s.child, "SIGSTOP", o);
    states.push(stateOf(s));
    await wait(PAUSE_WINDOW_MS);
  } finally {
    signal(s, s.child, "SIGCONT", o);
  }
  states.push(stateOf(s));
  return states;
}

/** What j4's job process is given; it holds no engine, only its child's channel. */
export interface Lv05PauseDeps {
  /** The job world's root, HOME under it. */
  readonly root: string;
  readonly key: HeldKey;
  /** The child's environment besides the key: the allowlist. */
  readonly allowed: Readonly<Record<string, string>>;
  readonly admission: LegAdmissionDeps;
  /** The child's log, under it. */
  readonly dir: string;
  readonly now: () => number;
  /** The bound on each line the step waits for, in milliseconds. */
  readonly ms: number;
  /** A case's fewer runs than j4's five. */
  readonly runs?: number;
  /** A case's window in place of the timer (a window that throws). */
  readonly wait?: (ms: number) => Promise<void>;
}
/** One run's pause: its replicate, its `sent` line and its two state reads. */
export interface Lv05Paused {
  readonly replicate: number;
  readonly sent: ChildMessage;
  readonly states: readonly (string | undefined)[];
}
/** The job's end: LV-01's result, each pause, each run's spend, the timeline and the child. */
export interface Lv05PauseResult extends Lv01Result {
  readonly pauses: readonly Lv05Paused[];
  readonly spend: readonly (Lv02Spend & { readonly replicate: number })[];
  readonly lines: readonly PauseLine[];
  readonly thrown: readonly string[];
  readonly child: Spawned;
}
const J4 = LV05_JOBS.find((j) => j.id === "j4") as Lv05Job;

/** Runs j4 in one engine child at `deps.root`, one replicate a step, each paused at its `sent` line. */
export function runLv05Pause(deps: Lv05PauseDeps) {
  const job: Lv01Job = { case: J4.case, runs: deps.runs ?? J4.runs, kind: "full", leg: J4.leg };
  const trials = lv02Trials(job);
  const pacer = lv01Pacer(trials);
  const runs = new Map<number, contracts.RunRef>();
  const [pauses, spend, lines, thrown] = [[], [], [], []] as [
    Lv05Paused[],
    Lv05PauseResult["spend"][number][],
    PauseLine[],
    string[],
  ];
  let report: Lv01Result["report"];
  // C5's fallback: LV-05's leg, envelope and reasoning, and the `sent` line; no preset, no probe.
  const child: EngineJob = {
    id: J4.id,
    case: job.case,
    runs: job.runs,
    leg: J4.leg,
    envelope: LV05_ENVELOPE,
    reasoning: LV03_REASONING,
    sent: PAUSE_AT,
  };
  const input: EngineInput = {
    mode: "start",
    root: deps.root,
    op: trials[0] as string,
    key: deps.key.name,
    job: child,
  };
  const s = spawnEngine(input, { key: deps.key, allowed: deps.allowed, dir: deps.dir });
  STARTED.set(s, { home: join(deps.root, "home"), runs: () => [...runs.values()] });
  serveGate(s.child, pacer, { n: 0 });
  s.child.on("message", (m: ChildMessage) => {
    // A gate message has no `t`: it is kept by its own name (`gate:request`, `gate:done`).
    const t = m.t ?? `gate:${String((m as { gate?: unknown }).gate)}`;
    lines.push({ t, replicate: m.replicate, at: Date.now() });
    if (m.t === "run") {
      runs.set(m.replicate as number, m.run as contracts.RunRef);
    } else if (m.t === "report") {
      report = m.report as Lv01Result["report"];
      pacer.done();
    }
  });
  const halt = (r: number, why: string) =>
    pacer.close(contracts.refusal("not_admitted", why, ["trial", r]));
  /** One step: the replicate opened, paused at its `sent` line, moved past, and its spend read. */
  const step = async (at: LegRun) => {
    const opened = pacer.open(at);
    const r = at.run;
    const sent = await lineOf(s, (m) => m.t === "sent" && m.replicate === r, deps.ms);
    if (!sent) {
      halt(r, `replicate ${String(r)} sent no line`);
      return {};
    }
    try {
      pauses.push({
        replicate: r,
        sent,
        states: await pause(s, { replicate: r, lines }, deps.wait),
      });
    } catch (e) {
      thrown.push(String((e as Error).message));
      halt(r, `replicate ${String(r)}'s pause threw`);
      throw e;
    }
    await opened;
    const run = runs.get(r);
    s.child.send({ t: "spend", run });
    const isRun = (m: ChildMessage) =>
      m.t === "spent" && (m.run as contracts.RunRef)?.run === run?.run;
    const spent = (await lineOf(s, isRun, deps.ms)) as Partial<Lv02Spend> | undefined;
    if (!spent?.priced || !spent.estimated) {
      return {};
    }
    spend.push({ replicate: r, priced: spent.priced, estimated: spent.estimated });
    return { cost: contracts.addMoney(spent.priced, spent.estimated) };
  };
  const result = (async (): Promise<Lv05PauseResult> => {
    const base = { job, runs, refused: pacer.refused, pauses, spend, lines, thrown, child: s };
    const plan = planLegJob(lv05Input(job, deps.key.name));
    const admitted = "code" in plan ? plan : admitLegJob(plan, deps.admission);
    if ("code" in admitted) {
      return { ...base, admitted };
    }
    const record = await runLegJob(admitted, {
      journal: deps.admission.journal,
      stopPaid: deps.admission.stopPaid,
      clock: deps.now,
      step,
    });
    pacer.close(record.reason ?? contracts.refusal("not_admitted", "the job has ended", ["job"]));
    return { ...base, admitted, record, ...(report ? { report } : {}) };
  })();
  const host = createCompositionHost({ home: () => join(deps.root, "home") });
  const layout = deployment.defaultLayout(host.facts());
  /** Closes the child's channel, then T103's teardown over its runs' fence rows. */
  const close = () => closeAll([s]);
  return { result, close, db: layout.ok ? layout.value.ledger : "" };
}
