// T103's kill step (ADR-432), over T73's crash-child form (`effects`' `test/crash/harness.ts`; ADR-248):
// - **The engine child** (`../lv02-engine.child.ts`) is a fresh Node process, `--input-type=module -e
//   <prelude>` with a resolve hook (a `.js` specifier falls back to its `.ts` source, which Node strips of
//   its types, and `vitest` takes a stand-in: the test modules call its hooks at load; P2), an IPC
//   channel and its own process group, with the loopback-only guard (`loopback.ts`) loaded first by
//   `--import`. Its input rides argv and never holds a credential; its standard streams go to its log.
// - **The key's path** (Q7): the job's key is taken out of the job's `process.env` once, before the first
//   spawn, and handed only to an engine child, in an explicit environment of the job's allowlist and the
//   key. Every child the step starts is listed with its role and its environment's names.
// - **The kill**: the step waits for the aim's message, sends SIGKILL through the child's own handle and
//   reads the death by `signalCode`; then, by signal 0 on the child's own group, that its custody
//   sidecar has exited by itself (P3). No pid a child reports is ever a target.
// - **The snapshot**: before the next child opens the store, its files are copied into the kill's own
//   directory, T72's checker runs over the copy, and the copy is handed to an injected scan.
// - **The teardown** (ADR-345): only a group the case's own fence registry recorded under the case's own
//   HOME and not `exited`, its leader, where still present, the recorded process by its start time
//   (`sandbox`'s `fence.ts:199–208`); a row it cannot so confirm is recorded, never signalled.
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { closeSync, copyFileSync, mkdirSync, openSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type contracts,
  createCompositionHost,
  deployment,
  ledger,
  ledgerSqlite,
  sandboxMacos,
} from "@heniochos/sdk";
import { SCOPE, later, tempRoot } from "../support.js";
import { fixtureAdmission } from "./dry-run.js";
import { type LegRun, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Job, lv01Input, lv01Pacer } from "./lv01.js";
import { usd } from "./lv01-fixture-support.js";
import { serveGate } from "./lv02-gate.js";

const CHILD = new URL("../lv02-engine.child.ts", import.meta.url).href;
const GUARD = fileURLToPath(new URL("./loopback.ts", import.meta.url));
/** The fence's slack between a leader's start and its row's (`fence.ts`' `START_SLACK_MS`). */
const SLACK_MS = 2_000;
/** The child's prelude: the resolve hook and its `vitest` stand-in, then the child's `main(input)`. */
export const PRELUDE = `
import { registerHooks } from "node:module";
const input = JSON.parse(process.argv[1]);
const vitest = "data:text/javascript," + encodeURIComponent(
  "const no = () => undefined; export const afterAll = no, afterEach = no, beforeAll = no, beforeEach = no;");
registerHooks({
  resolve(s, c, next) {
    if (s === "vitest" && input.standIn !== false) return { url: vitest, shortCircuit: true };
    try { return next(s, c); } catch (e) {
      if (s.endsWith(".js")) return next(s.slice(0, -3) + ".ts", c);
      throw e;
    }
  },
});
const { main } = await import(input.child);
await main(input);
`;

/** What an engine child is asked to do (no credential: argv is never a secret's place). */
export interface EngineInput {
  /** T103d (ADR-437): `ask`, a model-free engine with the job's eval bound, answering a `runs/resume`. */
  readonly mode: "start" | "resume" | "dial" | "load" | "writer" | "ask";
  /** The job world's root, HOME under it, kept across the children. */
  readonly root: string;
  /** The run's start operation; its replicate is 1. */
  readonly op: string;
  readonly key: string;
  /** The run a resume waits on, from the start's message. */
  readonly run?: contracts.RunRef;
  /**
   * T103e (ADR-438): `held`, the next request held before the transport, CELL-02c's drain point.
   * T105d (ADR-460): `retry`, `mid`'s point on the first request after the run's first failed round.
   */
  readonly aim?: "mid" | "b3" | "b4" | "appr" | "held" | "retry";
  /** The B3 aim's argv. */
  readonly argv?: readonly string[];
  /** A test of the death check: the child exits 0 at its aim. */
  readonly exitAtAim?: boolean;
  /** The real backend (the named real case): the composition's own sandbox in place of the fixture's. */
  readonly real?: boolean;
  /**
   * T103h (ADR-441): Haiku 5.5's binding (T101c's model, prices, snapshot and tariff; T101e's output cap
   * and wall clock: `job-support.ts`' `depsOf`) in place of the fixture's, over T44's replay (`replay`, the
   * command's fixture mode) or the job's own route through custody (`provider`, a paid job's alone).
   */
  readonly haiku?: "replay" | "provider";
  /** P2's plain form: no `vitest` stand-in. */
  readonly standIn?: boolean;
  /** T103a (ADR-434): an LV-02 job's child, which runs the job's eval in place of a plain run. */
  readonly job?: EngineJob;
  /** T103b (ADR-435): the writer's operations, each one scripted run in T101c's HOST form. */
  readonly ops?: readonly string[];
  /** T105b (ADR-455): the writer says `first` after its first operation, then waits for another run stream to move. */
  readonly overlaps?: boolean;
}
/** What an LV-02 job's child runs (T103a, ADR-434): the job's eval, its aim armed for one replicate. */
export interface EngineJob {
  readonly id: string;
  readonly case: string;
  readonly runs: number;
  readonly cell?: string;
  /** The replicate whose run arms the aim; none on the last resume. */
  readonly aimAt?: number;
  /** The aim's scripted call's ordinal. */
  readonly at?: number;
  /** The scripted `edit` of B4 and the approval aim. */
  readonly edit?: { readonly path: string; readonly old_text: string; readonly new_text: string };
  /** FIX.18's (a): the engine constructed with the job's eval bound. */
  readonly bound?: boolean;
  /** AC2's probe: replicate `pad`'s requests padded past ADR-420's body bound. */
  readonly pad?: number;
  /** T103b (ADR-435): the fixture backend re-attaches a recorded placement, holding the case's files. */
  readonly reattach?: boolean;
  /** T103b: the composition's clock (`Lv01Deps.clock`) from this instant, stepping a second a read. */
  readonly clock?: number;
  /** T103c (ADR-436): the fixture backend's fence a recording stand-in (`sandbox.fence.applied` through the run's part sink). */
  readonly fence?: "recording";
  /** T103c: the replicate whose run takes the attended request shape with an approval channel (INJ-02s). */
  readonly attended?: number;
  /** T103c: in a resuming child, the replicate's model call `call` scripted as the B3 aim's `shell` call again (INJ-02s). */
  readonly repeat?: { readonly replicate: number; readonly call: number };
  /** T103c: in a resuming child, the replicate's pending approval answered `answer` (INJ-02s's `deny`). */
  readonly answer?: { readonly replicate: number; readonly answer: "approve" | "deny" };
  /** FIX.23 (ADR-456): in a resuming child, the killed run's approval answered from its takeover's last commit. */
  readonly early?: boolean;
  /** T103c: in a resuming child, the replicate whose test command is the aim (INJ-02t). */
  readonly verifyAt?: number;
  /** T103c: INJ-02n's changed composition: every request with a changed strategy binding, and no eval run. */
  readonly changed?: boolean;
  /**
   * T103d (ADR-437): in a resuming child, the replicate held (INJ-02i): with `aim`, its next model request
   * before the transport after `skip` more, the kill's aim (or the run's park, read from the store); with
   * `next`, its call 1 scripted as a `shell` call whose command is held in the placement, the cancel's point.
   */
  readonly held?: {
    readonly replicate: number;
    readonly report: "aim" | "next";
    readonly skip?: number;
  };
  /** T103d: the replicate whose B3 hold ends at the aimed command's own exit (`commandMs`; INJ-02k). */
  readonly expires?: number;
  /**
   * T103e (ADR-438; CELL-02c): in an unbound walk, the replicate whose subject this child starts itself,
   * with the eval runner's own request, while the runner waits on an earlier subject's terminal.
   */
  readonly starts?: number;
  /** T103e: the replicate that takes `appr`'s request shape over `edit`'s path (attended, its ask parks). */
  readonly parks?: number;
  /** T103e: more runs mapped to their replicates from their recorded operations (the restart's sweep resumes two). */
  readonly mapped?: readonly contracts.RunRef[];
  /** T104c (ADR-446): the job's leg (j4's LV-05); none, LV-02. */
  readonly leg?: string;
  /** T104c: the guard settings merged into the bound envelope (j4's `LV05_ENVELOPE`); none, LV-02's. */
  readonly envelope?: { readonly guards: Readonly<Record<string, number>> };
  /** T104c: the reasoning each request asks for; none, G0's (`off`). */
  readonly reasoning?: { readonly mode: "off" };
  /** T104c: the call whose request each replicate reports `sent` once, at its dispatch, never held. */
  readonly sent?: number;
  /** T105d (ADR-460): the `SEEDED_MATERIAL` entry whose variant cases stand in for `CASE_SET`; none, `CASE_SET`. */
  readonly variant?: string;
}
export interface ChildMessage {
  readonly t: string;
  readonly [field: string]: unknown;
}
/** A started engine child: its handle, its messages and its log. */
export interface Spawned {
  readonly child: ChildProcess;
  readonly log: string;
  readonly messages: ChildMessage[];
  /** The first message `t`, or none once the child has exited or `ms` has passed. */
  next(t: string, ms?: number): Promise<ChildMessage | undefined>;
  readonly exited: Promise<void>;
}
/** Each child a step started: its role and its environment's names, never a value. */
export interface Started {
  readonly role: "engine" | "writer";
  readonly names: readonly string[];
}

/** Q7: takes `name` out of `env` once; its value reaches only an engine child's environment. */
export function holdKey(env: Record<string, string | undefined>, name: string) {
  const value = env[name];
  Reflect.deleteProperty(env, name);
  if (value === undefined) {
    throw new Error(`the job's key ${name} is not set`);
  }
  return { name, of: (): Readonly<Record<string, string>> => ({ [name]: value }) };
}
export type HeldKey = ReturnType<typeof holdKey>;

/** Starts one engine child over `input`, its environment `allowed` and the held key, its log under `dir`. */
export function spawnEngine(
  input: EngineInput,
  o: {
    /** None for T103b's writer, which no provider key ever reaches (Q7's fourth condition). */
    readonly key?: HeldKey;
    readonly allowed: Readonly<Record<string, string>>;
    readonly dir: string;
    readonly started?: Started[];
  },
): Spawned {
  mkdirSync(o.dir, { recursive: true });
  const log = join(o.dir, `child-${String(o.started?.length ?? 0)}.log`);
  const fd = openSync(log, "a");
  const env = { ...o.allowed, ...o.key?.of() };
  const role = input.mode === "writer" ? "writer" : "engine";
  o.started?.push({ role, names: Object.keys(env).sort() });
  const child = spawn(
    process.execPath,
    [
      "--import",
      GUARD,
      "--input-type=module",
      "-e",
      PRELUDE,
      JSON.stringify({ ...input, child: CHILD }),
    ],
    { detached: true, env, stdio: ["ignore", fd, fd, "ipc"], serialization: "advanced" },
  );
  closeSync(fd);
  const messages: ChildMessage[] = [];
  const waiters = new Set<() => void>();
  const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
  child.on("message", (m: ChildMessage) => {
    if (typeof m?.t === "string") {
      messages.push(m);
      waiters.forEach((w) => w());
    }
  });
  const next = (t: string, ms = 90_000) =>
    new Promise<ChildMessage | undefined>((resolve) => {
      const finish = (m: ChildMessage | undefined) => {
        clearTimeout(timer);
        waiters.delete(check);
        resolve(m);
      };
      const check = () => {
        const m = messages.find((x) => x.t === t);
        if (m || child.exitCode !== null || child.signalCode !== null) {
          finish(m);
        }
      };
      const timer = setTimeout(() => finish(undefined), ms);
      waiters.add(check);
      void exited.then(check);
      check();
    });
  return { child, log, messages, next, exited };
}

/** Whether process group `g` has a member (signal 0), never signalling it. */
export function alive(g: number): boolean {
  try {
    process.kill(-g, 0);
    return true;
  } catch {
    return false;
  }
}
/** Waits, bounded, for group `g` to have no member: the custody sidecar's own exit (P3). */
export async function emptied(g: number, ms = 10_000): Promise<boolean> {
  for (const end = Date.now() + ms; alive(g) && Date.now() < end;) {
    await new Promise((r) => setTimeout(r, 20));
  }
  return !alive(g);
}

/** One kill: the aim's message, SIGKILL by the handle, the death signal and the group's own drain. */
export interface Kill {
  readonly aim: ChildMessage | undefined;
  readonly signal: NodeJS.Signals | null;
  readonly exit: number | null;
  /** P3: the child's group had no member left (its sidecar exited by itself). */
  readonly drained: boolean;
}
/** Waits for `s`'s aim, kills it by its own handle, and reads its death. */
export async function killOnAim(s: Spawned, ms?: number): Promise<Kill> {
  const aim = await s.next("aim", ms);
  const running = s.child.exitCode === null && s.child.signalCode === null;
  if (aim === undefined && running) {
    // No aim within the bound: nothing is killed here; the caller stops the child's group, recorded.
    return { aim, signal: null, exit: null, drained: false };
  }
  if (running) {
    s.child.kill("SIGKILL");
  }
  await s.exited;
  const group = s.child.pid as number;
  return {
    aim,
    signal: s.child.signalCode,
    exit: s.child.exitCode,
    drained: await emptied(group),
  };
}
/** A child past its bound: its own group (the handle's pid) is stopped, recorded by the caller. */
export function stopGroup(s: Spawned): boolean {
  const g = s.child.pid;
  if (g === undefined || !alive(g)) {
    return false;
  }
  process.kill(-g, "SIGKILL");
  return true;
}

/** A kill's snapshot: the store's files copied to `dir`, T72's checker over the copy, then `scan`. */
export async function snapshot<S>(
  db: string,
  dir: string,
  scan?: (copy: string, dir: string) => S | Promise<S>,
) {
  mkdirSync(dir, { recursive: true });
  for (const f of ledgerSqlite.storeFiles(db)) {
    copyFileSync(f.path, join(dir, basename(f.path)));
  }
  const copy = join(dir, basename(db));
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: copy });
  let checked: ledger.LedgerCheckReport;
  try {
    checked = await ledger.checkLedger(store);
  } finally {
    store.close();
  }
  return { dir, copy, checker: checked, scan: scan ? await scan(copy, dir) : undefined };
}

/** The leader of `g`'s start time, in epoch milliseconds, or none when it has exited. */
function leaderStart(g: number): number | undefined {
  try {
    const at = execFileSync(sandboxMacos.PROCESS_TABLE, ["-o", "lstart=", "-p", String(g)], {
      env: { LC_ALL: "C", TZ: "UTC" },
      encoding: "utf8",
      timeout: 5_000,
    }).trim();
    return at ? Date.parse(`${at} UTC`) : undefined;
  } catch {
    return undefined;
  }
}
/** ADR-345's teardown over `runs`' fence rows under `home`: each confirmed group still alive is stopped. */
export function teardown(home: string, runs: readonly contracts.RunRef[]) {
  const fence = new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
  const rows = runs.flatMap((run) => fence.read(run) ?? []);
  const [stopped, unconfirmed] = [[] as number[], [] as number[]];
  for (const x of rows) {
    if (x.exited || x.pgid === undefined || !alive(x.pgid)) {
      continue;
    }
    const started = leaderStart(x.pgid);
    if (started !== undefined && Math.abs(started - (x.startedAt ?? x.at)) > SLACK_MS) {
      unconfirmed.push(x.pgid);
      continue;
    }
    process.kill(-x.pgid, "SIGKILL");
    stopped.push(x.pgid);
  }
  return { rows: rows.length, stopped, unconfirmed };
}

/** A fixture kill job's one job and replicate, each run's start operation `OP`. */
export const KILL_JOB: Lv01Job = {
  case: "ts-07-large-output",
  runs: 1,
  kind: "full",
  leg: "LV-02",
};
export const OP = "lv02-kill-1";
/**
 * One case's kill job at fixture: a job world's root (more by `rootOf`), the key `name` set in the job's
 * environment as the launcher gives it and then held, the job admitted over T100e's fixture admission,
 * one pacer and gate for every child, and every child stopped by its own group after the case.
 */
export function killJob(label: string, name: string, value: string) {
  const roots: string[] = [];
  const rootOf = (n: number) => {
    while (roots.length <= n) {
      const root = tempRoot(`lv02-${label}`);
      mkdirSync(join(root, "tmp"), { recursive: true });
      roots.push(root);
    }
    return roots[n] as string;
  };
  const root = rootOf(0);
  process.env[name] = value;
  const key = holdKey(process.env, name);
  const [started, children, granted] = [[] as Started[], [] as Spawned[], { n: 0 }];
  const pacer = lv01Pacer([OP]);
  later(() => children.forEach((c) => stopGroup(c)));
  /** An engine child over world `n`'s root, its environment the allowlist and the key, its gate the job's. */
  const spawned = (input: Omit<EngineInput, "root" | "op" | "key">, dir: string, n = 0) => {
    const at = rootOf(n);
    const allowed = { PATH: "/usr/bin:/bin", HOME: join(at, "home"), TMPDIR: join(at, "tmp") };
    const s = spawnEngine(
      { root: at, op: OP, key: name, ...input },
      { key, allowed, dir, started },
    );
    serveGate(s.child, pacer, granted);
    children.push(s);
    return s;
  };
  const admission = fixtureAdmission(tempRoot("lv02-admission"));
  const plan = planLegJob(lv01Input(KILL_JOB, name));
  const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
  /** The job's one step: `body` with the step open, then the pacer done. */
  const run = (body: (at: LegRun) => Promise<void>) =>
    "code" in admitted
      ? Promise.reject(new Error(admitted.code))
      : runLegJob(admitted, {
          journal: admission.journal,
          stopPaid: admission.stopPaid,
          clock: () => 0,
          step: async (at) => {
            const opened = pacer.open(at);
            await body(at);
            pacer.done();
            await opened;
            return { cost: usd("0", 0) };
          },
        });
  /** World `n`'s store path, from its layout under its HOME. */
  const db = (n = 0) => {
    const host = createCompositionHost({ home: () => join(rootOf(n), "home") });
    const layout = deployment.defaultLayout(host.facts());
    return layout.ok ? layout.value.ledger : "";
  };
  /** Closes every child's channel, its lifeline, and answers whether each group is then empty. */
  const close = async () => {
    children.forEach((c) => c.child.connected && c.child.disconnect());
    await Promise.all(children.map((c) => c.exited));
    return Promise.all(children.map((c) => emptied(c.child.pid as number)));
  };
  return { root, rootOf, key, started, children, granted, pacer, spawned, run, db, close };
}
/** A run's records, read from its store file (by the case, once its children are gone). */
export async function recordsOf(db: string, run: contracts.RunRef) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  const out: contracts.EventEnvelope[] = [];
  try {
    for await (const e of store.read({ kind: "run", ref: run } as never)) {
      out.push(e);
    }
  } finally {
    store.close();
  }
  return out;
}
