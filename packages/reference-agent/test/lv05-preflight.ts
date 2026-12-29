// T104g.1's pre-flight composition (ADR-451): one LV-05 job at K = 1 through `collectLv05` with the real
// pre-flight's options, in either form. The real pre-flight (`lv05-real.test.ts`) runs it on the real
// form, and its fixture twin (`lv05-preflight.test.ts`) on the fixture form:
// - **j1 to j3:** T104a's placement, which names no registry probe; INJ-05k's call without its raw
//   requests. The job's runs take the composition's own backend on the real form, reached through the
//   handle `bind` gives, and the fixture backend on the fixture form. The entries take the landed fixture
//   backend (`sandbox`): T104d's steps, and the kill run on the fixture form. The kill run's real-form
//   backend, its composition's own, is read through `wrap`. HOST-05c runs its one child (`once`; ruling 1
//   for T104e, point 7). Each backend is read by `recording`: the runs it built, the commands it ran and
//   each death by a signal, kept and never retried (T102c's form).
// - **j4:** T104c's pause step in T103's engine child, its backend the composition's own on the real form
//   (`EngineInput.real`, through `Lv05PauseDeps.input`).
// The scans are their structural inputs and the heap scan (T104g's draft); STOP-PAID is the job's own
// per-test root's, written back once the job's engines have closed.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { KEY, NAME } from "./composed-world.js";
import { tempRoot } from "./support.js";
import type { RunSandbox } from "./legs/driver.js";
import { holdKey } from "./legs/lv02-kill.js";
import { type Lv03ReportInput, swVers } from "./legs/lv03-evidence.js";
import { LV05_JOBS, type Lv05Job } from "./legs/lv05.js";
import { SINK_ROWS, lv05HeapScan } from "./legs/lv05-census.js";
import type { Conditioned } from "./legs/lv05-conditions.js";
import { type Lv05Collect, type Lv05Evidence, collectLv05 } from "./legs/lv05-evidence.js";
import { lv05Fixture, lv05Journal } from "./legs/lv05-fixture.js";
import { type Form, LV05_PLACEMENT, type Lv05Placed } from "./legs/lv05-probes.js";

/** The pre-flight's jobs: LV-05's four at K = 1. */
export const PREFLIGHT_JOBS: readonly Lv05Job[] = LV05_JOBS.map((j) => ({ ...j, runs: 1 }));
/** The pre-flight's placement: T104a's, which names no registry probe (the paid one is T104h's, guarded). */
export const PREFLIGHT_PLACEMENT: readonly Lv05Placed[] = LV05_PLACEMENT;
/** The store and census scans as their structural inputs (T104h's census reads the sinks). */
const SCAN = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
const CENSUS = { read: { census: SINK_ROWS.length }, found: [], vacuous: [], missed: [] };
/** The bound on each line j4's step waits for: the draft's on the real form, T104g's at fixture. */
const MS: Readonly<Record<Form, number>> = { real: 300_000, fixture: 60_000 };

export type Death = { argv: string[]; signal: string; stderr: string };
/** What one run sandbox saw: each run it was built for, the commands it ran, each death by a signal. */
export interface Seen {
  readonly runs: contracts.RunRef[];
  commands: number;
  readonly deaths: Death[];
}
/** The pre-flight's reads of its options: the job's backend, the entries', the kill run's wrap, the bound handle. */
export interface Watch {
  readonly job: Seen;
  readonly entries: Seen;
  readonly kill: Seen;
  bound?: Conditioned;
}
const seen = (): Seen => ({ runs: [], commands: 0, deaths: [] });
export const watching = (): Watch => ({ job: seen(), entries: seen(), kill: seen() });

/** T102c's form over a run sandbox: each run and command read, a signal death kept, never retried. */
export const recording =
  (to: Seen) =>
  (s: RunSandbox): RunSandbox =>
  (req) => {
    const made = s(req);
    if (!made.ok) {
      return made;
    }
    to.runs.push(req.run);
    const box = made.value.sandbox;
    const handle: typeof box.handle = (admission, options) => {
      const h = box.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const exec: typeof h.exec = async (command, request, o) => {
        to.commands += 1;
        const done = await h.exec(command, request, o);
        if (done.kind !== "completed" || done.completion.exit.kind !== "signal") {
          return done;
        }
        const [kept, read] = done.stderr.tee();
        const stderr = (await new Response(read).text()).split("\n")[0] ?? "";
        const argv = command.kind === "argv" ? [...command.argv] : ["<opaque>"];
        to.deaths.push({ argv, signal: done.completion.exit.signal, stderr });
        return { ...done, stderr: kept };
      };
      return { ...h, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...box, handle } });
  };

/** One job's collection: its evidence or refusal, its world's root and HOME, its journal and what it left unanswered. */
export interface Preflight {
  readonly made: contracts.Result<Lv05Evidence, contracts.Refusal>;
  readonly root: string;
  readonly home: string;
  readonly events: Lv03ReportInput["journal"]["events"];
  readonly unanswered: number;
}
/** `job` through `collectLv05` with the pre-flight's options on `form`; `more` replaces any of them. */
export async function preflightJob(
  job: Lv05Job,
  form: Form,
  w: Watch,
  more: Partial<Lv05Collect> = {},
): Promise<Preflight> {
  const programs = form === "fixture" ? {} : undefined;
  const o = (stopPaid: string, own: Partial<Lv05Collect> = {}): Lv05Collect => ({
    artifact: TARGET_DECLARATION_DIGEST,
    form,
    scan: () => SCAN,
    census: () => CENSUS,
    memory: (x) => (x.handle ? lv05HeapScan(x.handle.site().world) : undefined),
    sw: () => swVers(),
    restored: () => writeFileSync(stopPaid, ""),
    placement: PREFLIGHT_PLACEMENT,
    raw: false,
    ...(programs ? { programs } : {}),
    ...own,
    ...more,
  });
  if (job.form === "engine-child") {
    const root = tempRoot("t104g1-j4");
    const home = join(root, "home");
    mkdirSync(join(root, "tmp"), { recursive: true });
    const admission = await lv05Journal(tempRoot("t104g1-journal"));
    const key = holdKey({ [NAME]: KEY }, NAME);
    const allowed = { PATH: "/usr/bin:/bin", HOME: home, TMPDIR: join(root, "tmp") };
    const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: Date.now };
    const input = { real: form === "real" };
    const made = await collectLv05(job, { ...deps, ms: MS[form], input }, o(admission.stopPaid));
    return { made, root, home, events: admission.journal.events, unanswered: 0 };
  }
  const f = await lv05Fixture(job, programs);
  const fixture = f.deps.sandbox as RunSandbox;
  const own: RunSandbox = (r) =>
    w.bound?.engine()?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition yet"));
  const deps = { ...f.deps, sandbox: recording(w.job)(form === "real" ? own : fixture) };
  const made = await collectLv05(
    job,
    deps,
    o(f.deps.admission.stopPaid, {
      bind: (h) => (w.bound = h),
      sandbox: recording(w.entries)(fixture),
      wrap: recording(w.kill),
      once: true,
    }),
  );
  const events = f.deps.admission.journal.events;
  return { made, root: f.w.root, home: f.w.home, events, unanswered: f.unanswered() };
}
