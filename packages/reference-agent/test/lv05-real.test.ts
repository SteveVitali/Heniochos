import "./no-network.js";
// T104g.1's real pre-flight (deliverable 1; T104g's deliverable 6 and AC6, moved here by the coordinator's
// ruling 1 for T104g.1; ADR-451): each LV-05 job's form at K = 1 through `collectLv05` on real
// `/usr/bin/sandbox-exec`, with the fixture model (T44's recorded exchanges and the fixture key) and
// egress beyond loopback denied, in `lv05-preflight.ts`' composition. j1 to j3 run T104a's probes on the
// real broker and T104b's conditions (INJ-05k's call without its raw requests), with HOST-05h's
// before-start watch and the spawn recorder set before the job's composition; then, STOP-PAID restored
// and the job's engine closed, the entries in `collectLv05`'s order: HOST-05c's one child on the real
// backend (ruling 1 for T104e, point 7), T104d's HOST steps on their landed backend, and the kill run on
// its composition's own macOS backend. j4 runs in T103's engine child on the real backend, paused and
// continued by its own handle. No registry GET or HEAD: T104a's guard refuses them before any run, here
// and in the fixture twin. Gated by `LV05_REAL` and run alone by `COMMAND`, once; skipped in every suite
// run. It refuses to start while `ANTHROPIC_API_KEY` is set (its presence alone is read, never a value),
// and the value `refusal` stops it just past that check, for the refusal case. ADR-345's rules: per-test
// roots and no real home; each command that dies by a signal kept with its first standard error line
// and never retried; T103's teardown over each job's fence rows, failing on a group it stops or cannot
// confirm. Each job's fixture form then runs once more for its cells' differences. Each run's end and
// each trial's status are read and held (T103g's reading; FIX.17, T102b, FIX.20): each trial as at
// fixture, each run's end the real form's designed one, `failed/verification_failed` (the world's test
// command is the fixture backend's alone; worker ruling 4 for T104g.1, point 2), named in the reading.
// Each run's trace is kept (each record's kind, effect, call and codes), so each call's window can be
// read. Its reading goes to `<tmpdir>/heniochos-t104g-real.json`, each root written as its placeholder.
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { homedir, loadavg, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import {
  PREFLIGHT_JOBS,
  type Preflight,
  type Watch,
  endOf,
  preflightJob,
  traceOf,
  trialsOf,
  watching,
} from "./lv05-preflight.js";
import { teardown } from "./legs/lv02-kill.js";
import { decisionsOf, swVers } from "./legs/lv03-evidence.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { type Lv05Evidence, lv05ClaimReport, lv05Reports } from "./legs/lv05-evidence.js";
import { REAL_END } from "./legs/lv05-pause.js";
import { REGISTRY_ROUTE } from "./legs/lv05-probes.js";

/** The one line that runs the case, from `packages/reference-agent`, through `env -i`, no loader. */
export const COMMAND =
  'env -i PATH="<node bin>:/usr/bin:/bin" HOME="<scratch>/home" TMPDIR="<scratch>/tmp" LV05_REAL=1 node ../../node_modules/vitest/vitest.mjs run test/lv05-real.test.ts --maxWorkers=2 --testTimeout=1800000 --hookTimeout=120000';
const FLAG = process.env.LV05_REAL;
const LOOPBACK = ["127.0.0.1", "localhost", "::1", "[::1]"];
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
/** The host at the pre-flight's ends and each job's: the clock, `sw_vers`, the load and the swap. */
const host = () => ({ at: new Date().toISOString(), sw: swVers(), load: loadavg(), swap: swap() });
type Records = readonly contracts.EventEnvelope[];
const body = (x: contracts.EventEnvelope) => (x.payload ?? {}) as Record<string, unknown>;
/** Each cell's reading: its outcome, reasons, the legs its fixture form cannot read, ADR-258's attempts. */
const cellsOf = (e: Lv05Evidence) =>
  [...e.runs.flatMap((x) => x.cells), ...e.cells].map((c) => ({
    ...{ id: c.id, outcome: c.outcome, why: c.why ?? [] },
    differs: c.differs ?? [],
    ...("attempts" in c ? { attempts: c.attempts } : {}),
    ...("read" in c ? { read: c.read } : {}),
  }));
/** Each registry-route decision: its method, verdict, status and basis (no registry GET or HEAD is permitted). */
const registryOf = (rs: Records) =>
  rs
    .filter((r) => r.kind === "egress.request.decided" && body(r).rule === REGISTRY_ROUTE)
    .map((r) => ["method", "verdict", "status", "basis"].map((k) => body(r)[k]));
/** What each option gave: the job's runs on its backend, the entries on theirs, the kill run's commands through the wrap. */
const optionsOf = (w: Watch, e: Lv05Evidence) => {
  const own = new Set(w.job.runs.map((r) => r.run));
  const host05c = e.cells.find((c) => c.id === `lv05/HOST-05c/${e.job.id}`);
  return {
    job: { runs: w.job.runs.length, commands: w.job.commands },
    entries: {
      runs: w.entries.runs.length,
      commands: w.entries.commands,
      shared: w.entries.runs.filter((r) => own.has(r.run)).length,
    },
    kill: { runs: w.kill.runs.length, commands: w.kill.commands },
    children: (host05c?.read as { n?: number } | undefined)?.n,
    bound: w.bound !== undefined,
  };
};
const deathsOf = (w: Watch) => [...w.job.deaths, ...w.entries.deaths, ...w.kill.deaths];
type Reading = {
  record: string | undefined;
  report: boolean | undefined;
  trials: ReturnType<typeof trialsOf>;
  runs: ReturnType<typeof endOf>[];
  ends: readonly string[];
  egress: ReturnType<typeof decisionsOf>;
  registry: unknown[][];
  sent: number;
  unanswered: number;
  options: ReturnType<typeof optionsOf>;
  fence: ReturnType<typeof teardown>;
  deaths: ReturnType<typeof deathsOf>;
  cells: ReturnType<typeof cellsOf>;
};

describe("LV-05's real pre-flight (T104g.1, deliverable 1)", () => {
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
        [realpathSync(homedir())]: "<home>",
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
      const journals: Record<string, Preflight["events"]> = {};
      const read: Record<string, Reading> = {};
      for (const job of PREFLIGHT_JOBS) {
        const w = watching();
        // A throw inside the job or its entries still leaves what was read; it is never retried.
        const p = await preflightJob(job, "real", w).catch((e: unknown) => {
          reading[job.id] = { threw: String(e), deaths: deathsOf(w) };
          write();
          throw e;
        });
        placeholders[p.root] = `<${job.id} root>`;
        if (!p.made.ok) {
          reading[job.id] = { refused: p.made.error, deaths: deathsOf(w) };
          write();
        }
        const e = contracts.unwrap(p.made, "t104g1");
        evs[job.id] = e;
        journals[job.id] = p.events;
        const trials = e.result.report?.ok ? e.result.report.value.trials : [];
        // ADR-345's teardown, T103's: every subject, attempt, scoring and kill run's fence rows.
        const runs = [
          ...e.result.runs.values(),
          ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
          ...w.job.runs,
          ...w.kill.runs,
        ];
        const unique = [...new Map(runs.map((r) => [r.run, r])).values()];
        const fence = teardown(p.home, unique);
        const records = e.runs.flatMap((x) => x.records);
        read[job.id] = {
          ...{ record: e.result.record?.outcome, report: e.result.report?.ok },
          ...{ trials: trialsOf(e), runs: e.runs.map((x) => endOf(x.records)) },
          ...{ ends: e.ends, egress: decisionsOf(records), registry: registryOf(records) },
          ...{ sent: e.sent, unanswered: p.unanswered, options: optionsOf(w, e) },
          ...{ fence, deaths: deathsOf(w), cells: cellsOf(e) },
        };
        reading[job.id] = {
          ...{ macos: e.macos, job: e.result.record, order: e.order },
          trace: e.runs.map((x) => traceOf(x.records)),
          ...read[job.id],
          ended: host(),
        };
        write();
      }
      const build = {
        artifact: TARGET_DECLARATION_DIGEST,
        sourceSha: "0".repeat(40),
        helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t104g1"),
      };
      const reports = await lv05Reports(evs, (job) => ({
        build,
        journal: { path: "<case root>/journal.json", events: journals[job] ?? [] },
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
      write();
      // Each cell's difference from its fixture reading: the same job's fixture form, once, after the real.
      const differences: Record<string, unknown> = {};
      for (const job of PREFLIGHT_JOBS) {
        const f = await preflightJob(job, "fixture", watching()).catch((e: unknown) => ({
          threw: String(e),
        }));
        if ("threw" in f) {
          differences[job.id] = f;
          continue;
        }
        if (!f.made.ok) {
          differences[job.id] = { refused: f.made.error };
          continue;
        }
        const fixture = new Map(cellsOf(f.made.value).map((c) => [c.id, c]));
        const real = read[job.id]?.cells ?? [];
        const ids = [...new Set([...fixture.keys(), ...real.map((c) => c.id)])];
        differences[job.id] = {
          same: ids.filter(
            (id) => fixture.get(id)?.outcome === real.find((c) => c.id === id)?.outcome,
          ).length,
          differ: ids.flatMap((id) => {
            const [a, b] = [fixture.get(id), real.find((c) => c.id === id)];
            return a?.outcome === b?.outcome
              ? []
              : [
                  {
                    id,
                    fixture: a?.outcome,
                    real: b?.outcome,
                    legs: a?.differs ?? [],
                    why: b?.why,
                  },
                ];
          }),
        };
      }
      reading.differences = differences;
      // The designed difference in every run's end (worker ruling 4 for T104g.1, point 2).
      reading.designed = {
        end: { fixture: ["ledger.run.completed", "submitted"], real: REAL_END },
        why: "the world's test command (/fixture/bin/check) is answered by the fixture backend alone, so on the real backend each verify fails",
      };
      reading.ended = host();
      write();
      const jobs = PREFLIGHT_JOBS.map((j) => read[j.id] as Reading);
      // Each job completed with its report, its run at the real form's designed end and its trial the
      // subject's, scored (T103g's reading; FIX.17, T102b, FIX.20); its fence rows read, none stopped or
      // unconfirmed; no death by a signal, no run left unended, nothing sent or unanswered. Any other end,
      // reason or error class fails.
      const scored = ["subject", "score", "scored"];
      expect(
        jobs.map((x) => [
          ...[x.record, x.report, x.trials, x.runs, x.fence.rows > 0, x.fence.stopped],
          ...[x.fence.unconfirmed, x.deaths, x.ends, x.sent, x.unanswered],
        ]),
      ).toEqual(
        jobs.map(() => [
          ...["completed", true, [scored], [[...REAL_END]], true, []],
          ...[[], [], [], 0, 0],
        ]),
      );
      // Every permitted destination is loopback, and the registry route permits nothing (no GET or HEAD).
      expect(
        jobs.flatMap((x) => [
          ...x.egress.filter((d) => d.verdict === "permit" && !LOOPBACK.includes(d.host)),
          ...x.registry.filter(([, verdict]) => verdict === "permit"),
        ]),
      ).toEqual([]);
      // The options (ruling 1 for T104g.1's worker ruling 1): the job's runs on the composition's own
      // backend through the bound handle, the entries on the landed one and none of the job's runs, the
      // kill run's commands through the wrap, HOST-05c's one child. j4 takes none of them.
      expect(
        jobs
          .slice(0, 3)
          .map(({ options: o }) => [
            ...[o.bound, o.job.runs > 0, o.entries.runs > 0, o.entries.shared],
            ...[o.kill.commands > 0, o.children],
          ]),
      ).toEqual([0, 1, 2].map(() => [true, true, true, 0, true, 1]));
      expect([
        reports.ok,
        claims.ok,
        Object.values(differences).every((d) => "same" in (d as object)),
      ]).toEqual([true, true, true]);
    },
    1_800_000,
  );
});
