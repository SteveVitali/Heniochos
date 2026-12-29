// T104e's LV-05 custody and broker cells (ADR-448), each run once a job's runs have ended and STOP-PAID
// is restored, every cell `lv05/<cell>/<job>` bound through `bindHostCell` to the gate run reading leg
// LV-01 with the job's artifact and store:
// - **HOST-05c** (`leg-corrections.csv:18`; Q11): N ≥ 5 model-free children per job in T102c's S6 form
//   (`env -i`: PATH, a scratch HOME and TMPDIR, and `T97B_OVERHEAD_OUT` into the job's world; no key),
//   each running T97b's landed `sdk` files unchanged by path, and in the real form T97b's real-backend
//   `describe` too. Each probe's typed outcome is read from its own landed case's status in the child's
//   JSON result, never from the exit alone; each overhead line against S4 F11 with T97b's difference of
//   form. A failed or hung child is the cell's held reading, ended only by its own cases' bounds.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, deployment } from "@heniochos/sdk";
import { type GateRun, bindHostCell, storeId } from "./evidence.js";
import type { Lv01Deps, Lv01Result } from "./lv01.js";
import { HOST_KEY } from "./lv01-host-job.js";
import { type S6Run, s6Run } from "./lv03-free.js";
import type { Lv05Job } from "./lv05.js";
import type { Lv05Cell } from "./lv05-host.js";
import type { Form } from "./lv05-probes.js";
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
    "reaches the stub through the broker's route",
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

type Assertion = { readonly title?: string; readonly status?: string };
type Result = {
  readonly numFailedTests?: number;
  readonly testResults?: { readonly assertionResults?: Assertion[] }[];
};
const ABORT = /sandbox runtime abort \(ADR-408\): (\S+) attempt ([12]) of 2[^\n]*/gu;
/** Each probe's status in `c`: its own landed case's, from the child's JSON results. */
export function probeStatus(c: ChildRead, form: Form): (readonly [string, string])[] {
  const all = c.runs.flatMap((r) => (r.result as Result | undefined)?.testResults ?? []);
  const cases = all.flatMap((t) => t.assertionResults ?? []);
  return HOST05C_PROBES.filter((p) => form === "real" || !p.real).map((p) => {
    const at = cases.find((a) => a.title?.startsWith(p.title) === true);
    return [p.probe, at?.status ?? "not-run"] as const;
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
  return {
    id: `lv05/HOST-05c/${job}`,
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
