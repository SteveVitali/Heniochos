import "./no-network.js";
// T104g's real pre-flight (deliverable 6; AC6; ADR-450): each LV-05 job's form at K = 1 through
// `collectLv05` on real `/usr/bin/sandbox-exec`, with the fixture model (T44's recorded exchanges and the
// fixture key) and egress beyond loopback denied. j1 to j3 run T104a's probes on the real broker and
// T104b's conditions (INJ-05k's call without its raw requests), with HOST-05h's before-start watch and
// the spawn recorder set before the job's composition; then, STOP-PAID restored and the job's engine
// closed, the entries in `collectLv05`'s order: HOST-05c's one child on the real backend (ruling 1 for
// T104e, point 7), T104d's HOST steps on their landed backend, and the kill run on its composition's
// own macOS backend. j4 runs in T103's engine child on the real backend, paused and continued by its
// own handle. No registry GET or HEAD: T104a's guard refuses them before any run, here and in the
// fixture twin. Gated by `LV05_REAL` and run alone by `COMMAND`, once; skipped in every suite run. It
// refuses to start while `ANTHROPIC_API_KEY` is set (its presence alone is read, never a value), and
// the value `refusal` stops it just past that check, for the refusal case. ADR-345's rules: per-test
// roots and no real home; each command that dies by a signal kept with its first standard error line
// and never retried; a teardown that reads each job's fence rows, signals any recorded group still
// alive and fails on it. Its reading goes to `<tmpdir>/heniochos-t104g-real.json`, each root written as
// its placeholder.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { contracts, sandboxMacos } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { KEY, NAME } from "./composed-world.js";
import { tempRoot } from "./support.js";
import type { RunSandbox } from "./legs/driver.js";
import { holdKey } from "./legs/lv02-kill.js";
import { decisionsOf, swVers } from "./legs/lv03-evidence.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { LV05_JOBS, type Lv05Job } from "./legs/lv05.js";
import { SINK_ROWS, lv05HeapScan } from "./legs/lv05-census.js";
import type { Conditioned } from "./legs/lv05-conditions.js";
import {
  type Lv05Collect,
  type Lv05Evidence,
  collectLv05,
  lv05ClaimReport,
  lv05Reports,
} from "./legs/lv05-evidence.js";
import { lv05Fixture, lv05Journal } from "./legs/lv05-fixture.js";

/** The one line that runs the case, from `packages/reference-agent`, through `env -i`, no loader. */
export const COMMAND =
  'env -i PATH="<node bin>:/usr/bin:/bin" HOME="<scratch>/home" TMPDIR="<scratch>/tmp" LV05_REAL=1 node ../../node_modules/vitest/vitest.mjs run test/lv05-real.test.ts --maxWorkers=2 --testTimeout=1800000 --hookTimeout=120000';
const FLAG = process.env.LV05_REAL;
const JOBS = LV05_JOBS.map((j) => ({ ...j, runs: 1 }) as Lv05Job);
/** The store and census scans as their structural inputs (T104h's census reads the sinks). */
const SCAN = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
const CENSUS = { read: { census: SINK_ROWS.length }, found: [], vacuous: [], missed: [] };
const LOOPBACK = ["127.0.0.1", "localhost", "::1", "[::1]"];
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
const host = () => ({ at: new Date().toISOString(), load: loadavg(), swap: swap() });
type Death = { argv: string[]; signal: string; stderr: string };
/** T102c's form over a run sandbox: each command's end read, a signal death kept, never retried. */
const recording =
  (deaths: Death[]) =>
  (s: RunSandbox): RunSandbox =>
  (req) => {
    const made = s(req);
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
        const done = await h.exec(command, request, o);
        if (done.kind !== "completed" || done.completion.exit.kind !== "signal") {
          return done;
        }
        const [kept, read] = done.stderr.tee();
        const stderr = (await new Response(read).text()).split("\n")[0] ?? "";
        const argv = command.kind === "argv" ? [...command.argv] : ["<opaque>"];
        deaths.push({ argv, signal: done.completion.exit.signal, stderr });
        return { ...done, stderr: kept };
      };
      return { ...h, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...box, handle } });
  };
/** ADR-345's teardown, T102d's form: each fence row of `runs` under `home`, any recorded group still alive signalled. */
function teardown(home: string, runs: readonly contracts.RunRef[]) {
  const fence = new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
  const rows = runs.flatMap((run) => fence.read(run) ?? []);
  const alive = rows
    .flatMap((x) => (x.pgid ? [x.pgid] : []))
    .filter((g) => {
      try {
        process.kill(-g, 0);
        return true;
      } catch {
        return false;
      }
    });
  for (const g of alive) {
    process.kill(-g, "SIGKILL");
  }
  return { rows: rows.length, alive };
}
/** Each cell's reading beside its fixture form's: the legs the fixture cannot read, named. */
const cellsOf = (e: Lv05Evidence) =>
  [...e.runs.flatMap((x) => x.cells), ...e.cells].map((c) => ({
    ...{ id: c.id, outcome: c.outcome, why: c.why ?? [] },
    differs: c.differs ?? [],
  }));

describe("LV-05's real pre-flight (T104g, deliverable 6)", () => {
  it.runIf(FLAG !== undefined)(
    "runs each job's form at K = 1 on the real backend with the fixture model, then its entries, the reports and the claims",
    async () => {
      if (Object.hasOwn(process.env, "ANTHROPIC_API_KEY")) {
        throw new Error(KEY_REFUSAL);
      }
      if (FLAG !== "1") {
        return;
      }
      if (process.platform !== "darwin" || !existsSync("/usr/bin/sandbox-exec")) {
        throw new Error("the real case needs macOS and /usr/bin/sandbox-exec");
      }
      const at = join(realpathSync(tmpdir()), "heniochos-t104g-real.json");
      const placeholders: Record<string, string> = {
        [dirname(process.execPath)]: "<node bin>",
        [realpathSync(tmpdir())]: "<tmp>",
      };
      const reading: Record<string, unknown> = { started: host() };
      const write = () => {
        let text = JSON.stringify(reading, null, 2);
        const swaps = Object.entries(placeholders).sort(([a], [b]) => b.length - a.length);
        for (const [from, to] of swaps) {
          text = text.split(from).join(to);
        }
        writeFileSync(at, `${text}\n`);
      };
      const evs: Record<string, Lv05Evidence> = {};
      const journals: Record<string, unknown> = {};
      for (const job of JOBS) {
        const deaths: Death[] = [];
        const o = (stopPaid: string, more: Partial<Lv05Collect> = {}): Lv05Collect => ({
          artifact: TARGET_DECLARATION_DIGEST,
          form: "real",
          scan: () => SCAN,
          census: () => CENSUS,
          memory: (x) => (x.handle ? lv05HeapScan(x.handle.site().world) : undefined),
          sw: () => swVers(),
          restored: () => writeFileSync(stopPaid, ""),
          raw: false,
          ...more,
        });
        let home: string;
        const fail = (e: unknown) => {
          reading[job.id] = { threw: String(e), deaths };
          write();
          throw e;
        };
        let made: contracts.Result<Lv05Evidence, contracts.Refusal>;
        if (job.form === "engine-child") {
          const root = tempRoot("t104g-real-j4");
          mkdirSync(join(root, "tmp"), { recursive: true });
          placeholders[root] = "<j4 root>";
          home = join(root, "home");
          const admission = await lv05Journal(tempRoot("t104g-real-journal"));
          journals[job.id] = admission.journal.events;
          const key = holdKey({ [NAME]: KEY }, NAME);
          const allowed = { PATH: "/usr/bin:/bin", HOME: home, TMPDIR: join(root, "tmp") };
          const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: Date.now };
          // A throw inside the job still leaves what was read; it is never retried.
          made = await collectLv05(
            job,
            { ...deps, ms: 300_000, input: { real: true } },
            o(admission.stopPaid),
          ).catch(fail);
        } else {
          const f = await lv05Fixture(job);
          placeholders[f.w.root] = `<${job.id} root>`;
          home = f.w.home;
          journals[job.id] = f.deps.admission.journal.events;
          let live: Conditioned | undefined;
          const own: RunSandbox = (r) =>
            live?.engine()?.composition.sandbox(r) ??
            contracts.err(contracts.refusal("not_found", "no composition yet"));
          const deps = { ...f.deps, sandbox: recording(deaths)(own) };
          made = await collectLv05(
            job,
            deps,
            o(f.deps.admission.stopPaid, {
              bind: (h) => (live = h),
              // T104d's steps on their landed backend; the kill run on its own composition's, recorded.
              sandbox: f.deps.sandbox as RunSandbox,
              wrap: recording(deaths),
              once: true,
            }),
          ).catch(fail);
        }
        if (!made.ok) {
          reading[job.id] = { refused: made.error, deaths };
          write();
        }
        const e = contracts.unwrap(made, "t104g");
        evs[job.id] = e;
        const trials = e.result.report?.ok ? e.result.report.value.trials : [];
        const runs = [
          ...e.result.runs.values(),
          ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
        ];
        const fence = teardown(home, runs);
        const records = e.runs.flatMap((x) => x.records);
        const egress = decisionsOf(records);
        reading[job.id] = {
          macos: e.macos,
          job: {
            record: e.result.record,
            trials: trials.map((t) => t.scoring.record.outcome.kind),
          },
          end: e.runs.map((x) => x.records.at(-1)?.kind),
          order: e.order,
          ends: e.ends,
          cells: cellsOf(e),
          egress,
          permits: egress.filter((x) => x.verdict === "permit").map((x) => x.host),
          sent: e.sent,
          fence,
          deaths,
          ended: host(),
        };
        write();
        expect([job.id, fence.rows > 0, fence.alive, deaths, e.ends]).toEqual([
          job.id,
          true,
          [],
          [],
          [],
        ]);
        // Every permitted destination is loopback, and no entry sent a request.
        expect(egress.filter((x) => x.verdict === "permit" && !LOOPBACK.includes(x.host))).toEqual(
          [],
        );
        expect([e.result.record?.outcome, e.sent]).toEqual(["completed", 0]);
      }
      const build = {
        artifact: TARGET_DECLARATION_DIGEST,
        sourceSha: "0".repeat(40),
        helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t104g"),
      };
      const reports = await lv05Reports(evs, (job) => ({
        build,
        journal: { path: "<case root>/journal.json", events: journals[job] as never },
        mode: "transport-replay",
        target: { os: "darwin", arch: "arm64", version: evs[job]?.macos.start.version ?? "" },
        placeholders,
      }));
      const out = join(realpathSync(tmpdir()), "heniochos-t104g");
      const claims = reports.ok ? lv05ClaimReport(reports.value, join(out, "lv05-g0")) : reports;
      reading.reports = reports.ok
        ? Object.fromEntries(
            Object.entries(reports.value).map(([j, r]) => [j, { held: r.held, scope: r.scope }]),
          )
        : reports.error;
      reading.readings = reports.ok ? reports.value.j1?.readings : undefined;
      reading.claims = claims.ok ? "regenerated" : claims.error;
      reading.ended = host();
      write();
      expect([reports.ok, claims.ok]).toEqual([true, true]);
    },
    1_800_000,
  );
});
