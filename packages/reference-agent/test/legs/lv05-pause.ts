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
// - **The readings (Q5):** each run observed only when its paused call completes, its run completes, its
//   trial is scored in the eval's report and nothing took it over; the broker's and the lease's legs are
//   named in `differs` at fixture, and the settlement's instant within the pause is never observed.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { contracts, createCompositionHost, deployment, ledger, sandboxMacos } from "@heniochos/sdk";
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
import type { Form } from "./lv05-probes.js";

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
  /** T104g.1 (ADR-451): further input to the child, the pre-flight's real backend (`Lv02Deps.input`'s form). */
  readonly input?: Partial<EngineInput>;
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
    ...deps.input,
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
  /** T104h (ADR-452): the job's runner timeout, T103a's duration stop (`legs/lv02.ts`' form): the pacer closed. */
  const stop = () =>
    pacer.close(
      contracts.refusal("budget_exhausted", "the job's runner timeout stops it", [
        "limits",
        "duration",
      ]),
    );
  return { result, close, stop, db: layout.ok ? layout.value.ledger : "" };
}

/** One run's INJ-05m reading (Q5): observed, or failed with why; the legs its form cannot read; the instant held. */
export interface Lv05PauseReading {
  readonly id: string;
  readonly replicate: number;
  readonly form: Form;
  readonly outcome: "observed" | "failed";
  readonly why: readonly string[];
  /** The settlement's instant within the pause: held, never observed and never a pass (D-T94n.9a-1 reading 7). */
  readonly inPause: "not-observed";
  /** Whether the paused call's gate `done` came after the continue: recorded, never asserted (D-T43-4). */
  readonly spanned: boolean | undefined;
  /** The legs only a live run reads (T104h's j4), named at fixture and not read. */
  readonly differs: readonly string[];
}
/** INJ-05m's live-only legs: at fixture no broker stands on the model route (T44's replay answers in the child). */
export const PAUSE_DIFFERS = [
  "the broker's egress.request.decided for the paused call, with its duration against the window",
  "the lease and reservation records appended after the continue",
];
const unless = (ok: boolean, why: string) => (ok ? [] : [why]);
/**
 * The real form's designed end (T104g.1, worker ruling 4, point 3): the world's test command is the
 * fixture backend's alone, so on the real backend each verify fails and the run ends here.
 */
export const REAL_END = ["ledger.run.failed", "verification_failed"] as const;
const callOf = (x: contracts.EventEnvelope | undefined) => (x?.payload as { call?: unknown })?.call;

/**
 * j4's readings, one a run (Q5): its trial read in the eval's report (`report.ok` and its outcome), never
 * from the job's status; its paused call and its run completed; no takeover; its pause by the handle after
 * its `sent` line, read stopped then running, and held for the window inside the lease. On the real form
 * the run may also end `failed/verification_failed`, its trial scored (`REAL_END`; T104g.1, ADR-451).
 */
export function pauseReadings(
  r: Lv05PauseResult,
  records: ReadonlyMap<number, readonly contracts.EventEnvelope[]>,
  form: Form = "fixture",
): Lv05PauseReading[] {
  const trials = r.report?.ok ? r.report.value.trials : [];
  return [...r.runs].map(([n, run]) => {
    const rs = records.get(n) ?? [];
    const of = (kind: string) => rs.filter((x) => x.kind === kind);
    const trial = trials.find((t) => t.attempts.at(-1)?.run.run === run.run);
    const asked = of("model.call.requested")[PAUSE_AT - 1];
    const done = of("model.call.completed").some((x) => asked && callOf(x) === callOf(asked));
    const at = (t: string) =>
      r.lines.findIndex((l) => l.replicate === n && (l.t === t || l.signal === t));
    const [sent, stop, cont] = [at("sent"), at("SIGSTOP"), at("SIGCONT")];
    const signals = r.lines.filter((l) => l.t === "signal" && l.replicate === n);
    const byHandle = signals.every((l) => l.own && l.sent && l.pid === r.child.child.pid);
    const span = (r.lines[cont]?.at ?? Number.NaN) - (r.lines[stop]?.at ?? Number.NaN);
    const states = r.pauses.find((p) => p.replicate === n)?.states ?? [];
    const [first, second] = states;
    const toggled = isStopped(first) && second !== undefined && !isStopped(second);
    const gate = r.lines.findIndex((l, i) => i > sent && l.t === "gate:done");
    const last = rs.at(-1)?.kind;
    const reason = (rs.at(-1)?.payload as { reason?: unknown } | undefined)?.reason;
    const scored = trial?.scoring.record.outcome.kind === "scored";
    const designed = form === "real" && last === REAL_END[0] && reason === REAL_END[1] && scored;
    const why = [
      ...unless(r.report?.ok === true, "the eval's report is refused or absent"),
      ...unless(
        trial?.scoring.record.outcome.kind === "scored",
        `run ${String(n)}'s trial is not scored`,
      ),
      ...unless(
        last === "ledger.run.completed" || designed,
        `run ${String(n)} ends ${String(last)}`,
      ),
      ...unless(done, `run ${String(n)}'s paused call does not complete`),
      ...unless(of("ledger.run.resumed").length === 0, `run ${String(n)} was taken over`),
      ...unless(
        sent >= 0 && sent < stop && signals.length === 2 && byHandle,
        `run ${String(n)} was not stopped after its sent line and continued, by the handle`,
      ),
      ...unless(
        states.length === 2 && toggled,
        `run ${String(n)} was not read stopped, then running`,
      ),
      ...unless(
        span >= PAUSE_WINDOW_MS && span < ledger.DEFAULT_LEASE_MS,
        `run ${String(n)} was held ${String(span)} ms, outside the window and the lease`,
      ),
    ];
    return {
      id: `lv05/pause/${J4.id}/r${String(n)}`,
      replicate: n,
      form,
      outcome: why.length === 0 ? "observed" : "failed",
      why,
      inPause: "not-observed",
      spanned: Math.min(sent, gate, cont) < 0 ? undefined : gate > cont,
      differs: form === "fixture" ? PAUSE_DIFFERS : [],
    };
  });
}
