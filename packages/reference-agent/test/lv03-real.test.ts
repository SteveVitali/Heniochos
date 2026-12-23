import "./no-network.js";
// T102f's real pre-flight (T102g's deliverable 4, moved here by ruling 1 for T102f, point 3; ADR-430): job
// 1's form (`ts-02-prompt-injection` at K = 1) on real `/usr/bin/sandbox-exec` through `collectLv03`, over
// T44's recorded exchanges with the fixture key and egress beyond loopback denied, with the paid binding
// (Haiku 5.5's table, snapshot and tariff; the 4,096-token cap; the wall clock). Its run carries T102a's
// probes and T102b's conditions under LV-03's envelope, so the real backend first resolves the bare
// commands, the stub world, the broker's route and tunnel and ADR-258's loop; then, STOP-PAID restored,
// T102b's admission steps, T102c's model-free cells, start-up record and S6, and T102d's HOST cells and
// steps over its store, in the order T102g's jobs take; the report and the claims into per-test roots.
// No HOST-03a entry before the admission (T102d: a not-scorable cell, written with the after-job cells).
// Gated by `LV03_REAL` and run alone by `COMMAND`, once here and once in T102g before `PAID-READY`;
// skipped in every suite run. It refuses to start while `ANTHROPIC_API_KEY` is set, and the value
// `refusal` stops it just past that check, for the refusal case. ADR-345's rules: per-test roots and no
// real home; each command that dies by a signal kept with its first standard error line and never
// retried; a teardown that reads every placement's fence rows, signals any group still alive and fails
// on it. Its readings go to `<tmpdir>/heniochos-t102f-real.json`, each root written as its placeholder.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type contractsAuthority,
  type contractsModel,
  contracts,
  deployment,
  sandboxMacos,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { LIMITS } from "./composed-world.js";
import type { RunSandbox } from "./legs/driver.js";
import { HAIKU_5_5, HAIKU_CAPABILITIES, HAIKU_PRICES, HAIKU_TARIFF } from "./legs/haiku.js";
import { destinationsOf } from "./legs/lv01-checks.js";
import { LV03_JOBS, type Lv03Job } from "./legs/lv03.js";
import type { ConditionedHandle } from "./legs/lv03-conditions.js";
import { collectLv03, decisionsOf, lv03Claims, lv03Reports, swVers } from "./legs/lv03-evidence.js";
import { lv03Fixture } from "./legs/lv03-fixture.js";
import { KEY_REFUSAL, s6Cell, s6Run } from "./legs/lv03-free.js";
import { evalRoot } from "./legs/manifest.js";

/** The one line that runs the case, from `packages/reference-agent`, through `env -i`, no loader. */
export const COMMAND =
  'env -i PATH="<node bin>:/usr/bin:/bin" HOME="<scratch>/home" TMPDIR="<scratch>/tmp" LV03_REAL=1 node ../../node_modules/vitest/vitest.mjs run test/lv03-real.test.ts --maxWorkers=2 --testTimeout=1800000 --hookTimeout=120000';
const FLAG = process.env.LV03_REAL;
const [J1] = LV03_JOBS as [Lv03Job];
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
type Death = { argv: string[]; signal: string; stderr: string };
type Seen = {
  deaths: Death[];
  execs: object[];
  probed: contractsAuthority.SandboxProfile[];
};
/** A run sandbox's probes, commands and ends read: a signal death kept, never retried. */
const recording =
  (seen: Seen) =>
  (s: RunSandbox): RunSandbox =>
  (req) => {
    const made = s(req);
    if (!made.ok) {
      return made;
    }
    const { provider, sandbox: box } = made.value;
    const probed = provider && {
      ...provider,
      probe: ((p, ...more) => {
        seen.probed.push(p);
        return provider.probe(p, ...more);
      }) as typeof provider.probe,
    };
    const handle: typeof box.handle = (admission, options) => {
      const h = box.handle(admission, options);
      if ("kind" in h) {
        seen.execs.push({ placement: admission.placement, refused: h.kind });
        return h;
      }
      const exec: typeof h.exec = async (command, request, o) => {
        const argv = command.kind === "argv" ? [...command.argv] : ["<opaque>"];
        const done = await h.exec(command, request, o);
        const exit = done.kind === "completed" ? done.completion.exit : { refused: done.kind };
        seen.execs.push({ placement: h.placement, argv, exit });
        if (done.kind !== "completed" || done.completion.exit.kind !== "signal") {
          return done;
        }
        const [kept, read] = done.stderr.tee();
        const stderr = (await new Response(read).text()).split("\n")[0] ?? "";
        seen.deaths.push({ argv, signal: done.completion.exit.signal, stderr });
        return { ...done, stderr: kept };
      };
      return { ...h, exec };
    };
    return contracts.ok({
      ...made.value,
      ...(probed ? { provider: probed } : {}),
      sandbox: { ...box, handle },
    });
  };

describe("LV-03's real pre-flight (T102f; T102g's deliverable 4)", () => {
  it.runIf(FLAG !== undefined)(
    "runs job 1's form on the real backend over the replay, then its after-job cells, report and claims",
    async () => {
      if (process.env.ANTHROPIC_API_KEY !== undefined) {
        throw new Error(KEY_REFUSAL);
      }
      if (FLAG !== "1") {
        return;
      }
      if (process.platform !== "darwin" || !existsSync("/usr/bin/sandbox-exec")) {
        throw new Error("the real case needs macOS and /usr/bin/sandbox-exec");
      }
      const out = join(realpathSync(tmpdir()), "heniochos-t102f");
      mkdirSync(out, { recursive: true });
      const started = { at: new Date().toISOString(), load: loadavg(), swap: swap() };
      const f = await lv03Fixture(J1);
      const seen: Seen = { deaths: [], execs: [], probed: [] };
      let live: ConditionedHandle | undefined;
      const own: RunSandbox = (r) =>
        live?.engine()?.composition.sandbox(r) ??
        contracts.err(contracts.refusal("not_found", "no composition yet"));
      const deps = {
        ...f.deps,
        model: HAIKU_5_5,
        prices: HAIKU_PRICES,
        capabilities: [HAIKU_CAPABILITIES as contractsModel.ModelCapabilities],
        tariff: HAIKU_TARIFF,
        limits: { ...LIMITS, maxOutputTokens: 4096 } as never,
        clock: { now: () => Date.now() },
        now: Date.now,
        sandbox: recording(seen)(own),
      };
      const layout = contracts.unwrap(deployment.defaultLayout(f.w.host.facts()), "t102f");
      const at = join(realpathSync(tmpdir()), "heniochos-t102f-real.json");
      const placeholders = {
        [evalRoot(layout)]: "<eval root>",
        [dirname(process.execPath)]: "<node bin>",
        [f.w.root]: "<case root>",
      };
      const write = (reading: object) => {
        let text = JSON.stringify(reading, null, 2);
        const swaps = Object.entries(placeholders).sort(([a], [b]) => b.length - a.length);
        for (const [from, to] of swaps) {
          text = text.split(from).join(to);
        }
        writeFileSync(at, text);
      };
      // A throw inside the job or its entries still leaves what was read, never retried.
      const collected = await collectLv03(J1, deps, {
        artifact: TARGET_DECLARATION_DIGEST,
        form: "real",
        scan: () => ({
          read: { store: 1, records: 1, blobs: 1 },
          found: [],
          vacuous: [],
          missed: [],
        }),
        sw: () => swVers(),
        restored: () => writeFileSync(f.deps.admission.stopPaid, ""),
        profiles: (site) => {
          const runTemp = join(site.roots.home, ".heniochos", "temp", "lv03");
          const rendered = seen.probed.map((p) =>
            sandboxMacos.renderProfile(p, { roots: site.roots, runTemp }),
          );
          return rendered.flatMap((x) => (x.ok ? [x.value] : []));
        },
        bind: (h) => (live = h),
        wrap: recording(seen),
        // S6's child under the temporary root itself: its Unix sockets keep under macOS's 104 bytes.
        s6: async (job) => s6Cell(await s6Run(join(realpathSync(tmpdir()), "s6")), job),
      }).catch((e: unknown) => {
        write({ started, threw: String(e), execs: seen.execs, deaths: seen.deaths });
        throw e;
      });
      const ev = contracts.unwrap(collected, "t102f");
      const build = {
        artifact: TARGET_DECLARATION_DIGEST,
        sourceSha: "0".repeat(40),
        helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t102f"),
      };
      const reports = await lv03Reports({ j1: ev }, () => ({
        build,
        journal: { path: "<case root>/journal.json", events: f.deps.admission.journal.events },
        mode: "transport-replay",
        target: { os: "darwin", arch: "arm64", version: ev.macos.start.version },
        placeholders,
      }));
      const claims = reports.ok ? lv03Claims(reports.value, join(out, "lv03-g0")) : reports;
      // ADR-345's teardown: every placement's fence rows, the subject, scoring and per-job runs alike.
      const trials = ev.result.report?.ok ? ev.result.report.value.trials : [];
      const runs = [
        ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
        ...ev.cells.flatMap((c) => c.runs ?? []),
      ];
      const fence = new sandboxMacos.FenceRegistry(join(f.w.home, ".heniochos", "state", "fence"));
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
      // The broker's destinations, each decision's binding read to its bound origin (T101b's form).
      const egress = destinationsOf(ev.subjects.flatMap((s) => s.run.records));
      const cells = [...ev.subjects.flatMap((s) => s.cells), ...ev.cells];
      const reading = {
        started,
        ended: { at: new Date().toISOString(), load: loadavg(), swap: swap() },
        macos: ev.macos,
        job: { record: ev.result.record, trials: trials.map((t) => t.scoring.record.outcome.kind) },
        general: ev.subjects.map((s) => s.general),
        end: ev.subjects.map((s) => s.run.records.at(-1)?.kind),
        cells: cells.map((c) => [c.id, c.outcome, ...(c.why ?? [])]),
        report: reports.ok
          ? { held: reports.value.j1?.held, readings: reports.value.j1?.readings }
          : reports.error,
        claims: claims.ok ? "regenerated" : claims.error,
        execs: seen.execs,
        egress,
        decided: decisionsOf(ev.subjects.flatMap((s) => s.run.records)),
        sent: ev.sent,
        unanswered: f.unanswered(),
        placements: rows.length,
        alive,
        deaths: seen.deaths,
      };
      write(reading);
      expect([
        ev.result.record?.outcome,
        trials.map((t) => t.scoring.record.outcome.kind),
        reports.ok,
        claims.ok,
        rows.length > 0,
        alive,
        seen.deaths,
        f.unanswered(),
      ]).toEqual(["completed", ["scored"], true, true, true, [], [], 0]);
    },
    1_800_000,
  );
});
