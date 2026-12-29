import "./no-network.js";
// T104e's named real case (deliverable 4; AC4; ADR-448): LV-05's custody and broker cells once on real
// `/usr/bin/sandbox-exec` over a fixture LV-05 job's store. Job j1 (one run) runs first on T102's
// hop-stating fixture backend with T104b's spawn recorder installed before its composition is built and
// HOST-05h's before-start watch on its own engine start; then, STOP-PAID restored: HOST-05c's one child
// (N = 1 here, ruling 1 for T104e, point 7) running T97b's `sdk` files and its real-backend `describe`
// unchanged in T102c's S6 form, and the kill run on the composition's own macOS backend, its sidecar
// killed by the recorder's handle inside its one dispatch, with HOST-05h's loss branch on its gate.
// Gated by `LV05_HOST_REAL=1` and run alone by `COMMAND`, once; skipped in every suite run. It refuses
// to start while `ANTHROPIC_API_KEY` is set (its presence alone is read, never a value), and the value
// `refusal` stops it just past that check. ADR-345's rules: per-test roots and no real home; each
// command that dies by a signal kept with its first standard error line and never retried; a teardown
// that reads the kill run's fence rows, signals any group still alive and fails on it. Its reading
// goes to `<tmpdir>/heniochos-t104e-host-real.json`.
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { contracts, sandboxMacos } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import type { RunSandbox } from "./legs/driver.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./legs/lv05.js";
import { recordSpawns } from "./legs/lv05-census.js";
import { beforeStart, lv05Children, lv05Kill } from "./legs/lv05-custody.js";
import { lv05Fixture } from "./legs/lv05-fixture.js";

/** The one line that runs the case, from `packages/reference-agent`, with no `ANTHROPIC_API_KEY` set. */
export const COMMAND =
  "LV05_HOST_REAL=1 ../../node_modules/.bin/vitest run test/lv05-host-real.test.ts --maxWorkers=2 --testTimeout=900000 --hookTimeout=120000";
const FLAG = process.env.LV05_HOST_REAL;
const J1 = { ...(LV05_JOBS[0] as Lv05Job), runs: 1 };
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

describe("LV-05's custody and broker named real case (T104e, deliverable 4)", () => {
  it.runIf(FLAG !== undefined)(
    "runs HOST-05c's child, the broker kill by the recorder's handle and HOST-05h's two branches on the real backend over a fixture job's store",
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
      const started = { at: new Date().toISOString(), load: loadavg(), swap: swap() };
      const recorder = recordSpawns();
      try {
        const f = await lv05Fixture(J1, {});
        const b = beforeStart(f.deps.world.root);
        const deps = { ...f.deps, watch: b.watch };
        const r = await contracts.unwrap(await runLv05Job(J1, deps), "t104e").result;
        writeFileSync(deps.admission.stopPaid, "");
        const artifact = TARGET_DECLARATION_DIGEST;
        const c = contracts.unwrap(
          await lv05Children(r, deps, { artifact, form: "real", once: true }),
          "t104e",
        );
        const deaths: Death[] = [];
        const k = contracts.unwrap(
          await lv05Kill(r, deps, {
            artifact,
            form: "real",
            recorder,
            before: b.reading,
            wrap: recording(deaths),
          }),
          "t104e",
        );
        // ADR-345's teardown: the kill run's fence rows, any group still alive signalled.
        const fence = new sandboxMacos.FenceRegistry(
          join(f.w.home, ".heniochos", "state", "fence"),
        );
        const rows = k.cells.flatMap((x) => x.runs).flatMap((run) => fence.read(run) ?? []);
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
        const cell = (x: typeof c) => [x.id, x.outcome, x.why, x.read];
        const reading = {
          started,
          ended: { at: new Date().toISOString(), load: loadavg(), swap: swap() },
          job: { record: r.record, scored: r.report?.ok },
          children: cell(c),
          cells: k.cells.map(cell),
          records: k.records.map((x) => x.kind),
          sent: k.sent,
          imported: k.imported,
          placements: rows.length,
          alive,
          deaths,
        };
        const out = join(realpathSync(tmpdir()), "heniochos-t104e-host-real.json");
        const text = JSON.stringify(reading, null, 2);
        writeFileSync(out, text.replaceAll(k.root, "<root>").replaceAll(f.w.root, "<world>"));
        expect([
          [c, ...k.cells].map((x) => [x.id, x.outcome, x.why]),
          k.sent,
          rows.length > 0,
          alive,
          deaths,
        ]).toEqual([
          [
            ["lv05/HOST-05c/j1", "observed", []],
            ["lv05/broker-kill/j1", "observed", []],
            ["lv05/HOST-05h-before/j1", "observed", []],
            ["lv05/HOST-05h-loss/j1", "observed", []],
          ],
          0,
          true,
          [],
          [],
        ]);
      } finally {
        recorder.restore();
      }
    },
    900_000,
  );
});
