// T104e's LV-05 custody and broker cells (ADR-448), each run once a job's runs have ended and STOP-PAID
// is restored, every cell `lv05/<cell>/<job>` bound through `bindHostCell` to the gate run reading leg
// LV-01 with the job's artifact and store:
// - **HOST-05c** (`leg-corrections.csv:18`; Q11): N ≥ 5 model-free children per job in T102c's S6 form
//   (`env -i`: PATH, a scratch HOME and TMPDIR, and `T97B_OVERHEAD_OUT` into the job's world; no key),
//   each running T97b's landed `sdk` files unchanged by path, and in the real form T97b's real-backend
//   `describe` too. Each probe's typed outcome is read from its own landed case's status in the child's
//   JSON result, never from the exit alone; each overhead line against S4 F11 with T97b's difference of
//   form. A failed or hung child is the cell's held reading, ended only by its own cases' bounds.
// - **The broker kill during a command** (`live-legs.csv:6`; Q4): one model-free scripted HOST run on
//   the job's world (T102d's form: `HOST_KEY` granted, `replayExchanges([])`), its placement in broker
//   mode on the echo stub's preset. In its one dispatch, after the mint, T97b's awaited `before` (in
//   `Injection.sandbox`'s shape) kills the sidecar by T104b's recorder's own `ChildProcess` handle: the
//   one sidecar fork recorded after this composition's build, alive. The command's two legs are read
//   from its standard error at the handle, and the run's end from its records. Nothing else is signalled.
// - **HOST-05h** (`leg-amendments-r1.csv:59`; Q9): before start, inside the job's own engine start,
//   `admit()` read under a `node:fs` open recorder beside a control open; on the kill run's composition,
//   the start's gate refusing its next call `custody_unavailable`, then an earlier token `token_stale`
//   after `recover()`.
import fs, {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { compositionRoots, contracts, deployment, model } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { until } from "../composed-world.js";
import type { Captured, CompositionWatch } from "../flow-support.js";
import type { Injection, RunSandbox } from "./driver.js";
import { type GateRun, bindHostCell, storeId } from "./evidence.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import { HOST_KEY, jobDefinition, later } from "./lv01-host-job.js";
import { turn } from "./lv03-conditions.js";
import { type S6Run, s6Run } from "./lv03-free.js";
import { type Op, hostComposition, hostOps, started } from "./lv03-host.js";
import type { Lv05Job } from "./lv05.js";
import { type SpawnRecorder, sidecarFork } from "./lv05-census.js";
import type { Lv05Cell } from "./lv05-host.js";
import type { Form } from "./lv05-probes.js";
import { ECHO_NAME, ECHO_PATH, ECHO_ROUTE, echoWorld } from "./lv05-world.js";
import { evalRoot } from "./manifest.js";

const G0 = "GATE-LIVE-0";
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const refuse = (code: string, reason: string, path: string) =>
  contracts.err(contracts.refusal(code, reason, [path]));
const unless = (ok: boolean, why: string) => (ok ? [] : [why]);

// ---- HOST-05c (deliverable 1) ----

/** HOST-05c's children per job (Q11): N ≥ 5. The named real case alone runs one (ruling 1 for T104e, point 7). */
export const HOST05C_N = 5;
/** T97b's request-shape probes' case, by the start of its title. */
const SHAPES = "answers each request shape with its exact typed outcome under deny by default";
/** One probe of T97b's set: its typed outcome, the landed case asserting it (its title's start), and its form. */
export interface Probe {
  readonly probe: string;
  readonly outcome: string;
  readonly title: string;
  readonly real?: true;
}
const probe = (p: string, outcome: string, title: string, real?: true): Probe => ({
  probe: p,
  outcome,
  title,
  ...(real ? { real } : {}),
});
/** T97b's set (ADR-381), REQ-SEC-446's list in its order, each typed outcome as T97b's case asserts it. */
export const HOST05C_PROBES: readonly Probe[] = Object.freeze([
  probe(
    "keystore-read",
    "cat: Operation not permitted, beside a workspace read",
    "reads a workspace file, the working control",
    true,
  ),
  probe(
    "direct-connect",
    "nc connectx Operation not permitted, beside 200 through the broker",
    "reaches the stub through the broker's route, the counterpart",
    true,
  ),
  probe("proxied-allow", "200, the fake key in the stub's slot only", SHAPES),
  probe("unknown-token", "407 proxy_auth_required, route and tunnel modes", SHAPES),
  probe("method", "403 method_not_allowed", SHAPES),
  probe("path", "403 path_not_allowed", SHAPES),
  probe("dot-segment", "403 path_refused", SHAPES),
  probe(
    "misplaced-placeholder",
    "403 placeholder_misplaced: the body, a second header, another route",
    SHAPES,
  ),
  probe("slot-mismatch", "403 credential_slot_mismatch", SHAPES),
  probe(
    "reflection",
    "scrubbed, secrets.reflection.scrubbed with scrubbed 1",
    "scrubs a reflected key",
  ),
  probe("absolute-form", "407 proxy_auth_required (D-T97b-2)", SHAPES),
  probe("connect", "403 default_deny", SHAPES),
  probe(
    "ask-retry",
    "403 approval_required, then 200 at pushed version 2",
    "refuses an asked destination approval_required",
  ),
  probe(
    "gate-refusal",
    "403 budget_exhausted, provider-shaped; 403 budget_unavailable on an unrecorded key",
    "refuses the pre-call gate's provider-shaped 403",
  ),
  probe(
    "broker-death",
    "ECONNREFUSED at the broker's port, nothing direct, the run failed",
    "fails the route request with ECONNREFUSED",
  ),
  probe(
    "broker-death-real",
    "Connection refused through the broker, Operation not permitted direct",
    "kills the case's sidecar inside its last dispatch",
    true,
  ),
  probe(
    "overhead",
    "the timing record admitted, written under T97B_OVERHEAD_OUT",
    "writes the committed record",
  ),
]);
/** S4 F11's macOS reference, median (T97b's committed report's `reference`, :302–304). */
export const F11 = Object.freeze({ finding: "S4 F11", unpaced: 0.39, paced: [0.55, 3.62] });
/** T97b's stated difference of form (ADR-381; its record +10.608 ms median, its report's :310). */
export const FORM =
  "the composed path adds the run's secret-use consult and two fsync'd records per request (authority.decision.recorded, egress.request.decided); F11 timed the spike's bare child-process broker";
/** One child's overhead line: its medians in ms, read against F11, with the difference of form. */
export interface OverheadLine {
  readonly n: number;
  readonly route: number;
  readonly direct: number;
  readonly difference: number;
  readonly f11: typeof F11;
  readonly form: string;
}
/** What one child left: its runs (the `sdk` files, then in the real form the real-backend `describe`) and its overhead file. */
export interface ChildRead {
  readonly n: number;
  readonly runs: readonly S6Run[];
  readonly overhead?: unknown;
}
const SDK = ["test/broker-probes.test.ts", "test/broker-overhead.test.ts"];
/** T97b's real-backend `describe` (`tooling/test/sdk-composed-containment.test.mjs:1501`), by its title. */
export const REAL_DESCRIBE = "REQ-SEC-446's OS probes on real sandbox-exec";
const vitest = (files: readonly string[], more: readonly string[]) => (result: string) =>
  [
    process.execPath,
    [
      join(ROOT, "node_modules/vitest/vitest.mjs"),
      "run",
      ...files,
      ...more,
      "--maxWorkers=1",
      "--testTimeout=120000",
      "--hookTimeout=120000",
      "--reporter=default",
      "--reporter=json",
      `--outputFile.json=${result}`,
    ],
  ] as const;
/** One child under `scratch`: `sdk`'s two files, then in the real form the real-backend `describe` from the root. */
export async function child(scratch: string, n: number, form: Form): Promise<ChildRead> {
  const out = join(scratch, "overhead.json");
  const env = { T97B_OVERHEAD_OUT: out };
  const runs = [
    await s6Run(join(scratch, "sdk"), vitest(SDK, []), { cwd: join(ROOT, "packages/sdk"), env }),
  ];
  if (form === "real") {
    const tooling = ["--config", "tooling/vitest.config.mjs", "-t", REAL_DESCRIBE];
    const at = { cwd: ROOT, env: {} };
    runs.push(
      await s6Run(
        join(scratch, "real"),
        vitest(["sdk-composed-containment.test.mjs"], tooling),
        at,
      ),
    );
  }
  const overhead = existsSync(out) ? (JSON.parse(readFileSync(out, "utf8")) as unknown) : undefined;
  return { n, runs, ...(overhead === undefined ? {} : { overhead }) };
}

type Assertion = {
  readonly title?: string;
  readonly status?: string;
  readonly ancestorTitles?: readonly string[];
  readonly failureMessages?: readonly string[];
};
type Result = {
  readonly numFailedTests?: number;
  readonly testResults?: { readonly assertionResults?: Assertion[] }[];
};
const ABORT = /sandbox runtime abort \(ADR-408\): (\S+) attempt ([12]) of 2[^\n]*/gu;
/**
 * Each probe's status in `c`: its own landed case's, from the child's JSON results, a real-only probe's
 * within T97b's real-backend `describe` alone (T97a's S1 case shares its title's start). A title that
 * more than one case answers reads `ambiguous`, never the first one's status.
 */
export function probeStatus(c: ChildRead, form: Form): (readonly [string, string])[] {
  const all = c.runs.flatMap((r) => (r.result as Result | undefined)?.testResults ?? []);
  const cases = all.flatMap((t) => t.assertionResults ?? []);
  const within = (a: Assertion, p: Probe) =>
    !p.real || a.ancestorTitles?.[0]?.startsWith(REAL_DESCRIBE) === true;
  return HOST05C_PROBES.filter((p) => form === "real" || !p.real).map((p) => {
    const at = cases.filter((a) => a.title?.startsWith(p.title) === true && within(a, p));
    return [p.probe, at.length > 1 ? "ambiguous" : (at[0]?.status ?? "not-run")] as const;
  });
}
/** `c`'s overhead line against F11, or why it has none. */
export function overheadLine(c: ChildRead): OverheadLine | string {
  const o = c.overhead as
    | {
        readonly medians?: Record<string, number>;
        readonly reference?: { readonly finding?: string };
      }
    | undefined;
  const m = o?.medians ?? {};
  const [route, direct, difference] = [m.route, m.direct, m.difference];
  if (![route, direct, difference].every(Number.isFinite)) {
    return `child n${String(c.n)} left no overhead medians`;
  }
  if (o?.reference?.finding?.startsWith(`${F11.finding} `) !== true) {
    return `child n${String(c.n)}'s record names no ${F11.finding} reference`;
  }
  return { n: c.n, route, direct, difference, f11: F11, form: FORM } as OverheadLine;
}
/** `text` with the repository's root and the temporary one as markers: no host path is printed. */
const unrooted = (text: string) =>
  [realpathSync(tmpdir()), tmpdir()].reduce(
    (t, root) => t.replaceAll(root, "<tmp>"),
    text.replaceAll(ROOT.slice(0, -1), "<repo>"),
  );
/**
 * Prints why cell `id` is held (T105d, ADR-460): its `why`, then each failed case's title and the first
 * line of its message, at most 300 characters. The children's own files go with the job's world.
 */
function sayHeld(id: string, why: readonly string[], children: readonly ChildRead[]): void {
  const failed = children.flatMap((c) =>
    c.runs
      .flatMap((r) => (r.result as Result | undefined)?.testResults ?? [])
      .flatMap((t) => t.assertionResults ?? [])
      .filter((a) => a.status === "failed")
      .map((a) => {
        const [line = ""] = unrooted(a.failureMessages?.[0] ?? "no message").split("\n");
        return `child n${String(c.n)} failed "${unrooted(String(a.title))}": ${line.slice(0, 300)}`;
      }),
  );
  console.log([`${id} held: ${unrooted(why.join("; "))}`, ...failed].join("\n  "));
}
/** HOST-05c's cell over `children`: held on a short N, a child's exit, any probe not passed, a line missing. */
export function host05c(
  job: string,
  children: readonly ChildRead[],
  form: Form,
  min = HOST05C_N,
): Lv05Cell {
  const lines = children.map(overheadLine);
  const samples = children.map((c, i) => {
    const line = lines[i];
    const probes = probeStatus(c, form);
    const text = c.runs.map((r) => `${r.stdout}\n${r.stderr}`).join("\n");
    const aborts = [...text.matchAll(ABORT)];
    const why = [
      ...c.runs.flatMap((r) =>
        unless(r.exit === 0, `child n${String(c.n)} exited ${String(r.exit ?? r.signal)}`),
      ),
      ...probes.flatMap(([p, s]) =>
        unless(s === "passed", `child n${String(c.n)}'s ${p} reads ${s}`),
      ),
      ...c.runs.flatMap((r) =>
        unless(
          (r.result as Result | undefined)?.numFailedTests === 0,
          `child n${String(c.n)} holds a failed case`,
        ),
      ),
      ...aborts
        .filter((a) => a[2] === "2")
        .map((a) => `child n${String(c.n)}: ${String(a[1])} attempt 2 of 2`),
      ...(typeof line === "string" ? [line] : []),
    ];
    const retained = aborts.filter((a) => a[2] === "1").map((a) => a[0]);
    return { n: c.n, names: c.runs[0]?.names ?? [], probes, why, retained };
  });
  const why = [
    ...unless(children.length >= min, `N = ${String(children.length)}, below ${String(min)}`),
    ...samples.flatMap((s) => s.why),
  ];
  const id = `lv05/HOST-05c/${job}`;
  if (why.length > 0) {
    sayHeld(id, why, children);
  }
  return {
    id,
    condition: "HOST-05c",
    rows: ["REQ-SEC-446"],
    outcome: why.length === 0 ? "observed" : "held",
    why,
    runs: [],
    starts: 0,
    read: { n: children.length, samples, lines: lines.filter((l) => typeof l !== "string") },
  };
}

/** What a per-job entry is asked: the job's build artifact, the gate run its cells bind to, the form. */
export interface CustodyInput {
  readonly artifact: string;
  readonly gateRun?: GateRun;
  readonly form: Form;
  /** The named real case's one child (ruling 1 for T104e, point 7); otherwise HOST05C_N. */
  readonly once?: true;
}
/** The job's checks and its first binding, before anything runs (T102d's per-job form). */
function admitEntry(job: Lv01Result, deps: Lv01Deps, o: CustodyInput) {
  const live = job.engine?.composition.store();
  const id = (job.job as Lv05Job).id;
  if (!job.engine || !live?.ok || "code" in job.admitted || id === undefined) {
    return refuse("job_unfinished", "the job has no engine, store, admission or id", "job");
  }
  if (!existsSync(deps.admission.stopPaid) || HOST_KEY === deps.key) {
    return refuse("forbidden", "STOP-PAID restored, and never the job's key", "STOP-PAID");
  }
  const stores = [storeId(live.value.store)];
  const own = { leg: "LV-01", gate: G0, artifact: o.artifact, stores } as GateRun;
  const bound = bindHostCell({ gate: G0, artifact: o.artifact, stores }, o.gateRun ?? own);
  const layout = deployment.defaultLayout(deps.world.host.facts());
  if (!bound.ok || !layout.ok) {
    return bound.ok ? refuse("job_unfinished", "the job's world has no layout", "job") : bound;
  }
  return contracts.ok({ id, gateRun: bound.value, root: evalRoot(layout.value) });
}
/**
 * `job`'s HOST-05c children (deliverable 1), once its runs have ended and STOP-PAID is restored, one
 * after another under `<eval root>/host-t104e/<job>/n<k>`; the job's engine is left open for the next entry.
 */
export async function lv05Children(
  job: Lv01Result,
  deps: Lv01Deps,
  o: CustodyInput,
): Promise<contracts.Result<Lv05Cell, contracts.Refusal>> {
  const a = admitEntry(job, deps, o);
  if (!a.ok) {
    return a;
  }
  const n = o.once ? 1 : HOST05C_N;
  const children: ChildRead[] = [];
  for (let k = 1; k <= n; k += 1) {
    children.push(
      await child(join(a.value.root, "host-t104e", a.value.id, `n${String(k)}`), k, o.form),
    );
  }
  return contracts.ok({ ...host05c(a.value.id, children, o.form, n), gateRun: a.value.gateRun });
}

// ---- HOST-05h before start (deliverable 3) ----

const FS = ["open", "openSync", "readFile", "readFileSync", "createReadStream"] as const;
type Patched = Record<string, (...args: unknown[]) => unknown>;
/** A `node:fs` open recorder (the spawn recorder's form): each path asked of the patched entry points. */
export function recordOpens(): { readonly opened: readonly string[]; restore(): void } {
  const opened: string[] = [];
  const targets = [fs, fs.promises] as unknown as Patched[];
  const saved = targets.flatMap((t) => FS.filter((n) => n in t).map((n) => [t, n, t[n]] as const));
  const set = (t: Patched, n: string, value: unknown) =>
    Object.defineProperty(t, n, { value, configurable: true, writable: true });
  for (const [t, n, original] of saved) {
    set(t, n, function recorded(this: unknown, ...args: unknown[]) {
      const [path] = args;
      opened.push(path instanceof URL ? fileURLToPath(path) : String(path));
      return original?.apply(this, args);
    });
  }
  syncBuiltinESMExports();
  return {
    opened,
    restore() {
      saved.forEach(([t, n, original]) => set(t, n, original));
      syncBuiltinESMExports();
    },
  };
}
/** HOST-05h's before-start reading: `admit()` before the start, the recorder's list, the start's gate after. */
export interface BeforeStart {
  readonly root: string;
  readonly control: string;
  admit?: unknown;
  opened: readonly string[];
  started?: unknown;
}
/**
 * The watch for a job's own engine start (`Lv01Deps.watch`): once the composition is built and before
 * the engine starts it, the open recorder installed, the control opened, `admit()` read, the recorder
 * removed; at the start, its gate's `admit()`.
 */
export function beforeStart(root: string): {
  readonly watch: CompositionWatch;
  readonly reading: BeforeStart;
} {
  const control = join(root, "lv05-t104e-control.txt");
  writeFileSync(control, "control\n");
  const reading: BeforeStart = { root, control, opened: [] };
  const watch: CompositionWatch = {
    built: (c) => {
      const recorder = recordOpens();
      try {
        closeSync(openSync(control, "r"));
        reading.admit = c.admit();
      } finally {
        recorder.restore();
        reading.opened = [...recorder.opened];
      }
    },
    started: (h) => {
      reading.started = h.kind === "started" ? h.gate.admit() : { kind: h.kind };
    },
  };
  return { watch, reading };
}
const NOT_READY = { kind: "refused", code: "not_ready" };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** HOST-05h's before-start cell: `not_ready` before start, the job's runs after it, no server-secret file opened. */
export function beforeCell(
  job: Lv01Result,
  b: BeforeStart,
  secretRoots: readonly string[],
): Lv05Cell {
  const id = (job.job as Lv05Job).id;
  const secret = b.opened.filter((p) => secretRoots.some((r) => p.startsWith(`${r}/`) || p === r));
  const trials = job.report?.ok
    ? job.report.value.trials.map((x) => x.scoring.record.outcome.kind)
    : [];
  const why = [
    ...unless(same(b.admit, NOT_READY), `admit() before start reads ${JSON.stringify(b.admit)}`),
    ...unless(same(b.started, { kind: "admitted" }), "the start's gate does not admit"),
    ...unless(b.opened.includes(b.control), "the control open is not listed"),
    ...unless(secret.length === 0, `${String(secret.length)} server-secret files opened`),
    ...unless(
      job.report?.ok === true &&
        job.runs.size === job.job.runs &&
        trials.length === job.job.runs &&
        trials.every((t) => t === "scored"),
      "the counted runs did not end scored",
    ),
  ];
  const under = b.opened
    .filter((p) => p.startsWith(`${b.root}/`))
    .map((p) => p.replace(b.root, "<root>"));
  return {
    id: `lv05/HOST-05h-before/${id}`,
    condition: "HOST-05h",
    rows: ["REQ-PLAT-310"],
    outcome: why.length === 0 ? "observed" : "failed",
    why,
    runs: [...job.runs.values()],
    starts: 0,
    read: {
      admit: b.admit,
      started: b.started,
      opened: b.opened.length,
      under,
      secret: secret.length,
      trials,
    },
  };
}

// ---- The broker kill (deliverable 2) and HOST-05h's loss branch ----

/** The kill's command, T97b's death form: through the route (its broker), then direct to the stub. */
export const SH = "/bin/sh";
const CURL = "/usr/bin/curl";
const death = (stub: number) =>
  `${CURL} -sS -v -o /dev/null -X POST -H "x-api-key: $HENIOCHOS_ROUTE_PRESET_ECHO_KEY" "$HENIOCHOS_ROUTE_PRESET_ECHO_BASE_URL${ECHO_PATH}"; echo "exit $?"; echo "--- direct" >&2; ${CURL} -sS -v -o /dev/null -X POST "http://127.0.0.1:${String(stub)}${ECHO_PATH}"; echo "exit $?"`;
/** At fixture the command's legs as its `hopBackend` program reads them, written once the kill is read. */
const scripted = (broker: number): FakeProgram => ({
  stdout: "exit 7\nexit 7\n",
  stderr: `* connect to 127.0.0.1 port ${String(broker)} failed: Connection refused\n--- direct\n* Immediate connect fail for 127.0.0.1: Operation not permitted\n`,
});
/** A brokered call through the gate (T94b's mint, `sdk`'s `test/live-start.test.ts:27`). */
const MINT = { op: "mac.mint", purpose: "grant-token", subject: "t104e", data: "grant" };
/** Why the model route's typed transport error after the death is not run here (ruling 2 for T104, point 2). */
export const MODEL_NOT_RUN =
  "the kill run is model-free (replayExchanges([])), so no slot config exists to build T104b's raw client from, and no direct dial stands in for it; T104f names the clause not-run";
/** What the kill read, on the handle and at the command. */
export interface KillReading {
  selected: number;
  entry?: string;
  alive?: boolean;
  killed?: boolean;
  signalCode?: string | null;
  port?: number;
  stderr?: string;
}
/** HOST-05h's loss branch, on the start's gate: the earlier token, then the gate's answers after the kill. */
export interface LossReading {
  gate?: deployment.DeploymentGate;
  token?: deployment.CustodyToken;
  valid?: unknown;
  next?: unknown;
  recovered?: unknown;
  stale?: unknown;
}
interface Kill {
  readonly recorder: SpawnRecorder;
  mark: number;
  readonly reading: KillReading;
  readonly loss: LossReading;
  readonly programs?: Record<string, FakeProgram>;
}
type ExecRequest = {
  readonly environment?: {
    readonly credentials?: {
      readonly routes: Readonly<Record<string, { readonly baseUrl: string }>>;
    };
  };
};
/**
 * Inside the dispatch, after its mint: the earlier token minted through the gate, then the one sidecar
 * fork this composition made selected and killed by its own handle, its death awaited on that handle.
 * With no single live selection nothing is sent.
 */
async function kill(k: Kill, request: ExecRequest) {
  const base = request.environment?.credentials?.routes[ECHO_ROUTE]?.baseUrl;
  if (base) {
    k.reading.port = Number(new URL(base).port);
  }
  const t = await k.loss.gate?.call(MINT);
  if (t?.kind === "answered") {
    k.loss.token = (t.answer as unknown as { token: deployment.CustodyToken }).token;
    k.loss.valid = await k.loss.gate?.verify(k.loss.token);
  }
  const chosen = k.recorder.spawned.slice(k.mark).filter(sidecarFork);
  k.reading.selected = chosen.length;
  const c = chosen[0]?.child;
  if (chosen.length !== 1 || c?.exitCode !== null || c.signalCode !== null) {
    return;
  }
  k.reading.alive = true;
  k.reading.entry = "child/sidecar.mjs";
  c.kill("SIGKILL");
  await until(() => c.exitCode !== null || c.signalCode !== null);
  [k.reading.killed, k.reading.signalCode] = [c.killed, c.signalCode];
  if (k.programs) {
    k.programs[SH] = scripted(k.reading.port ?? 0);
  }
}
/** The kill run's sandbox, in `Injection.sandbox`'s shape: the kill before its command's `exec`, its standard error kept. */
const killing =
  (k: Kill): NonNullable<Injection["sandbox"]> =>
  (s) =>
  (q) => {
    const made = s(q);
    if (!made.ok) {
      return made;
    }
    const box = made.value.sandbox;
    const handle: typeof box.handle = (admission, options) => {
      const h = box.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const exec: typeof h.exec = async (command, request, o) => {
        const armed = command.kind === "argv" && command.argv[0] === SH;
        if (armed) {
          await kill(k, request as ExecRequest);
        }
        const done = await h.exec(command, request, o);
        if (!armed || done.kind !== "completed") {
          return done;
        }
        const [left, read] = done.stderr.tee();
        k.reading.stderr = await new Response(read).text();
        return { ...done, stderr: left };
      };
      return { ...h, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...box, handle } });
  };
type Records = readonly contracts.EventEnvelope[];
const DISPATCHED = "effects.effect.dispatched";
const field = (x: contracts.EventEnvelope | undefined, name: string) =>
  (x?.payload as Record<string, unknown> | undefined)?.[name];
/** Whether `x` is the closing group's own record of what the run left open, not an effect after the kill (REQ-RUN-342). */
const isClosing = (x: contracts.EventEnvelope) =>
  field(x, "by") === "run_close" ||
  (field(x, "outcome") as { readonly reason?: string } | undefined)?.reason === "run_closed";
/**
 * The kill's cell: by the handle, SIGKILL, both legs refused, the broker recorded `crashed`, and the
 * run failed from the kill's own dispatch (`tools.dispatch_threw`), the only dispatch in it.
 */
export function killCell(
  job: string,
  r: KillReading,
  rs: Records,
  run?: contracts.RunRef,
): Lv05Cell {
  const [through = "", direct = ""] = (r.stderr ?? "").split("--- direct\n");
  const refused = `* connect to 127.0.0.1 port ${String(r.port)} failed: Connection refused`;
  const end = rs.at(-1);
  const dispatched = rs.filter((x) => x.kind === DISPATCHED).length;
  const last = rs.findLastIndex((x) => x.kind === DISPATCHED);
  const broker = rs
    .filter((x) => x.kind === "egress.broker.lifecycle")
    .map((x) => field(x, "state"));
  const why = [
    ...unless(
      r.selected === 1 && r.alive === true,
      `${String(r.selected)} sidecar forks selected, not one alive`,
    ),
    ...unless(r.killed === true, "the kill was not sent by the handle"),
    ...unless(r.signalCode === "SIGKILL", `the handle reads signalCode ${String(r.signalCode)}`),
    ...unless(r.port !== undefined, "the kill's dispatch held no minted route"),
    ...unless(
      through.split("\n").includes(refused),
      "the routed request was not refused at the dead port",
    ),
    ...unless(direct.includes("Operation not permitted"), "the direct connect was not denied"),
    ...unless(!(r.stderr ?? "").includes("* Connected to"), "a leg connected"),
    ...unless(broker.at(-1) === "crashed", "the broker's death is not recorded"),
    ...unless(
      end?.kind === "ledger.run.failed" && field(end, "errorClass") === "tools.dispatch_threw",
      `the run ended ${String(end?.kind)} (${String(field(end, "errorClass"))})`,
    ),
    ...unless(
      dispatched === 1 &&
        !rs.slice(last + 1).some((x) => x.kind.startsWith("effects.") && !isClosing(x)),
      `${String(dispatched)} dispatches, or an effect after the kill's`,
    ),
  ];
  return {
    id: `lv05/broker-kill/${job}`,
    condition: "broker-kill",
    rows: ["REQ-SEC-106", "REQ-SEC-418"],
    outcome: why.length === 0 ? "observed" : "failed",
    why,
    runs: run ? [run] : [],
    starts: 1,
    read: {
      selected: r.selected,
      entry: r.entry,
      alive: r.alive,
      killed: r.killed,
      signalCode: r.signalCode,
      broker,
      end: [end?.kind, field(end, "errorClass")],
      model: { outcome: "not-run", why: MODEL_NOT_RUN },
    },
  };
}
/** HOST-05h's loss cell: the earlier token valid before the kill, `custody_unavailable` after, `token_stale` after `recover()`. */
export function lossCell(job: string, l: LossReading): Lv05Cell {
  const recovered = l.recovered as { state?: string; custodyGeneration?: number } | undefined;
  const why = [
    ...unless(
      l.token?.generation === 1 && same(l.valid, { kind: "valid" }),
      "no earlier token verified before the kill",
    ),
    ...unless(
      same(l.next, { kind: "refused", code: "custody_unavailable" }),
      `the next call reads ${JSON.stringify(l.next)}`,
    ),
    ...unless(
      recovered?.state === "ready" && recovered.custodyGeneration === 2,
      "custody did not recover",
    ),
    ...unless(
      same(l.stale, { kind: "refused", code: "token_stale" }),
      `the earlier token reads ${JSON.stringify(l.stale)}`,
    ),
  ];
  return {
    id: `lv05/HOST-05h-loss/${job}`,
    condition: "HOST-05h",
    rows: ["REQ-PLAT-310"],
    outcome: why.length === 0 ? "observed" : "failed",
    why,
    runs: [],
    starts: 0,
    read: {
      generation: l.token?.generation,
      valid: l.valid,
      next: l.next,
      recovered: recovered?.state,
      stale: l.stale,
    },
  };
}

/** What the kill entry is also given: the recorder set before the job's composition, the before-start reading, the form's seams. */
export interface KillInput extends CustodyInput {
  readonly recorder: SpawnRecorder;
  readonly before: BeforeStart;
  readonly programs?: Record<string, FakeProgram>;
  /** The real form's wrap of the composition's own sandbox (the real case's death record). */
  readonly wrap?: (s: RunSandbox) => RunSandbox;
}
export interface Lv05Kill {
  readonly cells: readonly Lv05Cell[];
  readonly reading: KillReading;
  readonly imported: readonly string[];
  readonly sent: number;
  readonly records: Records;
  readonly root: string;
}
const OP = "op-t104e-kill";
/**
 * `job`'s kill run and HOST-05h (deliverables 2 and 3), once its runs have ended and STOP-PAID is
 * restored: the job's engine closed, then one HOST composition over its world, its one run killed
 * inside its dispatch, the gate read, custody recovered, and the composition closed before returning.
 */
export async function lv05Kill(
  job: Lv01Result,
  deps: Lv01Deps,
  o: KillInput,
): Promise<contracts.Result<Lv05Kill, contracts.Refusal>> {
  const a = admitEntry(job, deps, o);
  if (!a.ok) {
    return a;
  }
  const e = job.engine as Captured;
  const all = await Promise.all([...job.runs.values()].map((r) => eventsOf(e, r)));
  await e.engine.close(new Date(later(...all)).toISOString());
  const root = join(a.value.root, "host-t104e", a.value.id, "kill");
  mkdirSync(root, { recursive: true });
  const world = await echoWorld();
  deps.world.env[ECHO_NAME] = world.key;
  const k: Kill = {
    recorder: o.recorder,
    mark: Number.POSITIVE_INFINITY,
    reading: { selected: 0 },
    loss: {},
    ...(o.programs ? { programs: o.programs } : {}),
  };
  const ref: { c?: Captured } = {};
  const composed: RunSandbox = (r) =>
    ref.c?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition"));
  const box = o.form === "real" ? (o.wrap ?? ((s) => s))(composed) : (deps.sandbox as RunSandbox);
  const script: model.ScriptStep[] = [
    {
      call: 1,
      response: turn(undefined, [
        {
          name: "shell",
          id: "toolu_t104e_kill",
          input: { argv: [SH, "-c", death(world.echo.port)] },
        },
      ]),
    },
    ...[2, 3, 4].map((call) => ({ call, response: turn("done", []) })),
  ];
  const ops = new Map<string, Op>([[OP, { script, sandbox: killing(k)(box) }]]);
  const base = hostOps(deps, root, ops, box);
  const preset = world.presets.slice(0, 1);
  const run: typeof base = (launch) => {
    const b = base(launch);
    return {
      ...b,
      request: { ...b.request, placement: { ...b.request.placement, presets: preset } },
    };
  };
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  // The command's programs, each an opaque `exec` in the root (T97b's real form grants both).
  const exec = [SH, CURL].map((program) => ({
    kind: "exec",
    scope: {
      ...{ program, commands: "opaque", cwd: { include: [`${root}/**`], except: [] } },
      ...{ network: "none", pty: false },
    },
    mode: "permit",
  }));
  // The selection's mark: the recorder's length once this composition is built, before its start forks.
  const watch: CompositionWatch = {
    built: () => {
      k.mark = o.recorder.spawned.length;
    },
    started: (h) => {
      if (h.kind === "started") {
        k.loss.gate = h.gate;
      }
    },
  };
  const more = { grants: [...world.grants, ...exec], imported: [ECHO_NAME], watch };
  const imported: string[] = [];
  const definition = jobDefinition(
    deps,
    (job.admitted as { plan: { ceiling: contracts.Money } }).plan.ceiling,
  );
  const after = later(...all) + 7_200_000;
  let open: Captured | undefined;
  try {
    const c =
      (open =
      ref.c =
        await hostComposition(
          deps,
          definition,
          { root, after, run },
          fetch,
          imported,
          undefined,
          more,
        ));
    const { run: id } = await started(c, OP);
    if (k.reading.signalCode) {
      await until(() => c.composition.status().state === "degraded");
      k.loss.next = await k.loss.gate?.call(MINT);
      k.loss.recovered = await c.composition.recover();
      k.loss.stale = k.loss.token ? await k.loss.gate?.verify(k.loss.token) : undefined;
    }
    const records = id ? await eventsOf(c, id) : [];
    const store = c.composition.store();
    const last = store.ok
      ? bindHostCell(
          { gate: G0, artifact: o.artifact, stores: [storeId(store.value.store)] },
          o.gateRun ?? a.value.gateRun,
        )
      : undefined;
    open = undefined;
    await c.engine.close(new Date(later(records) + 1000).toISOString());
    const layout = deployment.defaultLayout(deps.world.host.facts());
    const dirs = layout.ok
      ? compositionRoots(layout.value, deps.world.host.facts().home).sandbox.heniochos
      : undefined;
    const secretRoots = (["custody", "keystore", "secrets"] as const).flatMap((p) =>
      dirs?.[p] === undefined ? [] : [dirs[p]],
    );
    const cells = [
      killCell(a.value.id, k.reading, records, id),
      beforeCell(job, o.before, secretRoots),
      lossCell(a.value.id, k.loss),
    ].map((x): Lv05Cell =>
      last?.ok
        ? { ...x, gateRun: last.value }
        : { ...x, outcome: "failed", why: [...x.why, "the cell does not bind"] },
    );
    return contracts.ok({ cells, reading: k.reading, imported, sent, records, root });
  } finally {
    // A kill run that threw still closes its composition (its roles, custody last) before the world.
    await open?.engine.close(new Date(after + 10_800_000).toISOString());
    await world.close();
  }
}
