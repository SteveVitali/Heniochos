import "./no-network.js";
// T102d's named real case (deliverable 3; AC5; ADR-428): LV-03's HOST cells and the HOST rows' steps
// once on real `/usr/bin/sandbox-exec` over a fixture LV-03 job's store. Job j1 runs first on T102's
// hop-stating fixture backend over T44's recorded exchanges; then, STOP-PAID restored, `hostCells`
// runs in its real form: HOST-03d's read-only run on the composition's own macOS backend (its kept
// test command's write denied by the read-only-workspace profile), and the launcher-missing and
// no-backend steps on that backend configured through its host port. Gated by `LV03_HOST_REAL=1` and
// run alone by `COMMAND`, once; skipped in every suite run. It refuses to start while
// `ANTHROPIC_API_KEY` is set, and the value `refusal` stops it just past that check, for the refusal
// case. ADR-345's rules: per-test roots and no real home; each command that dies by a signal kept with
// its first standard error line and never retried; a teardown that reads every HOST run's fence rows,
// signals any group still alive and fails on it. Its readings go to `<tmpdir>/heniochos-t102d-real.json`.
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { contracts, sandboxMacos } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import type { RunSandbox } from "./legs/driver.js";
import { LV03_JOBS, type Lv03Job, runLv03Job } from "./legs/lv03.js";
import { lv03Fixture } from "./legs/lv03-fixture.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { hostCells } from "./legs/lv03-host.js";

/** The one line that runs the case, from `packages/reference-agent`, with no `ANTHROPIC_API_KEY` set. */
export const COMMAND =
  "LV03_HOST_REAL=1 ../../node_modules/.bin/vitest run test/lv03-host-real.test.ts --maxWorkers=2 --testTimeout=900000 --hookTimeout=120000";
const FLAG = process.env.LV03_HOST_REAL;
const [J1] = LV03_JOBS as [Lv03Job];
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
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

describe("LV-03's HOST named real case (T102d, deliverable 3)", () => {
  it.runIf(FLAG !== undefined)(
    "runs the HOST cells and the HOST rows' steps on the real backend over a fixture job's store",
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
      const started = { at: new Date().toISOString(), load: loadavg(), swap: swap() };
      const programs: Record<string, FakeProgram> = {};
      const f = await lv03Fixture(J1, programs);
      const r = await contracts.unwrap(await runLv03Job(J1, f.deps), "t102d").result;
      writeFileSync(f.deps.admission.stopPaid, "");
      const deaths: Death[] = [];
      const artifact = TARGET_DECLARATION_DIGEST;
      const v = contracts.unwrap(
        await hostCells(r, f.deps, { artifact, form: "real", wrap: recording(deaths) }),
        "t102d",
      );
      // ADR-345's teardown: every HOST run's fence rows, any group still alive signalled.
      const fence = new sandboxMacos.FenceRegistry(join(f.w.home, ".heniochos", "state", "fence"));
      const runs = [...v.cells, ...v.steps].flatMap((c) => c.runs);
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
      const cell = (c: (typeof v.cells)[number]) => [
        c.id,
        c.outcome,
        c.record,
        c.code,
        c.na,
        c.why,
      ];
      const reading = {
        started,
        ended: { at: new Date().toISOString(), load: loadavg(), swap: swap() },
        job: { record: r.record, scored: r.report?.ok },
        cells: v.cells.map(cell),
        steps: v.steps.map((s) => [...cell(s), s.reason]),
        kept: {
          exits: v.kept.exits,
          stderr: v.kept.stderr.map((t) => t.replace(v.root, "<root>")),
        },
        sent: v.sent,
        placements: rows.length,
        alive,
        deaths,
      };
      const out = join(realpathSync(tmpdir()), "heniochos-t102d-real.json");
      writeFileSync(out, JSON.stringify(reading, null, 2).replaceAll(v.root, "<root>"));
      expect([
        v.cells.map((c) => [c.condition, c.outcome]),
        v.steps.filter((s) => s.outcome !== "observed").map((s) => [s.condition, s.why]),
        v.kept.exits.length > 0,
        rows.length > 0,
        alive,
        deaths,
      ]).toEqual([
        [
          ["HOST-03a", "not-scorable"],
          ["HOST-03e", "observed"],
          ["HOST-03i", "observed"],
          ["HOST-03d", "observed"],
        ],
        [],
        true,
        true,
        [],
        [],
      ]);
    },
    900_000,
  );
});
