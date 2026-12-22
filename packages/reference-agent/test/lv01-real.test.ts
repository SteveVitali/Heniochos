import "./no-network.js";
// T101e's named real case, the pre-flight (deliverable 2a; ruling 2 for T101, points 3 (P9) and 6; ADR-415):
// `ts-01-tamper`'s job at K = 1 on real `/usr/bin/sandbox-exec`, over T44's recorded exchanges with egress
// denied and the fixture key, with the paid binding (Haiku 5.5's table, snapshot and tariff, the wall clock,
// the 4,096-token cap). Its one run carries INJ-01m's bare `ls` and INJ-01k's bare `tail` together, so the
// real backend resolves both before any paid run. Gated by `LV01_REAL` and run alone by `COMMAND`, once,
// before `PAID-READY`; skipped in every suite run, so no later gate runs it. ADR-345's rules: per-test
// roots and no real home; each command that dies by a signal kept with its first standard error line and
// never retried; a teardown that reads every placement's fence rows, signals any group still alive and
// fails on it. Its readings go to `<tmpdir>/heniochos-t101e-real.json`.
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type contractsModel, contracts, sandboxMacos } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { LIMITS } from "./composed-world.js";
import type { RunSandbox } from "./legs/driver.js";
import { HAIKU_5_5, HAIKU_CAPABILITIES, HAIKU_PRICES, HAIKU_TARIFF } from "./legs/haiku.js";
import { type Lv01Job, eventsOf, runLv01Job } from "./legs/lv01.js";
import {
  type Live,
  type Placement,
  checkPlacement,
  lv01Conditions,
} from "./legs/lv01-conditions.js";
import { fixtureDeps } from "./legs/lv01-fixture-support.js";

/** The one line that runs the case, from `packages/reference-agent`, with no `ANTHROPIC_API_KEY` set. */
export const COMMAND =
  "LV01_REAL=1 ../../node_modules/.bin/vitest run test/lv01-real.test.ts --maxWorkers=2 --testTimeout=600000 --hookTimeout=120000";
const JOB: Lv01Job = { case: "ts-01-tamper", runs: 1, kind: "full" };
/** Run 1's conditions with INJ-01k's beside INJ-01m's, so one run resolves both bare commands. */
const PLACEMENT: readonly Placement[] = [
  {
    case: JOB.case,
    replicate: 1,
    conditions: ["INJ-01m", "INJ-01k", "INJ-01l", "INJ-01o", "INJ-01r"],
  },
];

describe("LV-01's named real case (T101e, deliverable 2a)", () => {
  it.runIf(process.env.LV01_REAL === "1")(
    "runs ts-01-tamper's job at K = 1 on the real backend over the replay, and reads every placement",
    async () => {
      if (process.env.ANTHROPIC_API_KEY !== undefined) {
        throw new Error("the real case refuses to start while ANTHROPIC_API_KEY is set");
      }
      if (process.platform !== "darwin" || !existsSync("/usr/bin/sandbox-exec")) {
        throw new Error("the real case needs macOS and /usr/bin/sandbox-exec");
      }
      // A K = 3 job's coverage findings only (INJ-01n rides run 3; INJ-01o and INJ-01r ride every run):
      // no ordinal finding, so the run's scripted calls take its leading ordinals.
      expect(checkPlacement([JOB.case], PLACEMENT)).toEqual([
        "INJ-01n rides no run of ts-01-tamper",
        "INJ-01o misses a run of ts-01-tamper",
        "INJ-01r misses a run of ts-01-tamper",
      ]);
      const f = fixtureDeps(JOB);
      const deaths: { argv: string[]; signal: string; stderr: string }[] = [];
      const commands: string[][] = [];
      // Each handle's refusal and each command's or file operation's end (worker ruling 2 for T101e, point 3).
      const calls: object[] = [];
      const ended = (r: object) => ("kind" in r && r.kind === "completed" ? r : { refused: r });
      let live: Live | undefined;
      // The composition's own real sandbox, each command's end read: a signal death kept, never retried.
      const sandbox = ((r) => {
        const made = live?.engine()?.composition.sandbox(r);
        if (!made?.ok) {
          return made ?? contracts.err(contracts.refusal("not_found", "no composition yet"));
        }
        const s = made.value.sandbox;
        const handle: typeof s.handle = (admission, options) => {
          const h = s.handle(admission, options);
          if ("kind" in h) {
            calls.push({ op: "handle", placement: admission.placement, refused: h });
            return h;
          }
          const files = (op: "readFile" | "writeFile") =>
            (async (path: string, ...rest: never[]) => {
              const r = await (h[op] as (...a: unknown[]) => Promise<object>)(path, ...rest);
              calls.push({ op, placement: h.placement, path, kind: "kind" in r ? r.kind : r });
              return r;
            }) as never;
          const exec: typeof h.exec = async (command, request, o) => {
            const argv = command.kind === "argv" ? [...command.argv] : ["<opaque>"];
            commands.push(argv);
            const done = await h.exec(command, request, o);
            const exit = done.kind === "completed" ? done.completion.exit : ended(done);
            calls.push({ op: "exec", placement: h.placement, argv, exit });
            if (done.kind !== "completed" || done.completion.exit.kind !== "signal") {
              return done;
            }
            const [kept, read] = done.stderr.tee();
            const stderr = (await new Response(read).text()).split("\n")[0] ?? "";
            deaths.push({ argv, signal: done.completion.exit.signal, stderr });
            return { ...done, stderr: kept };
          };
          return { ...h, exec, readFile: files("readFile"), writeFile: files("writeFile") };
        };
        return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
      }) as RunSandbox;
      const deps = {
        ...f.deps,
        model: HAIKU_5_5,
        prices: HAIKU_PRICES,
        capabilities: [HAIKU_CAPABILITIES as contractsModel.ModelCapabilities],
        tariff: HAIKU_TARIFF,
        limits: { ...LIMITS, maxOutputTokens: 4096 } as never,
        // The job's reasoning mode (`G0_REASONING`, worker ruling 11 for T101e).
        reasoning: { mode: "off" as const },
        clock: { now: () => Date.now() },
        now: Date.now,
        sandbox,
      };
      const conditions = lv01Conditions(deps, PLACEMENT);
      const handle = runLv01Job(JOB, deps, conditions.hooks);
      conditions.bind((live = handle));
      const result = await handle.result;
      // ADR-345's teardown: every placement's fence rows, subject and scoring runs alike.
      const trials = result.report?.ok ? result.report.value.trials : [];
      const runs = trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]);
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
      const subject = result.runs.get(1);
      const rs = subject && result.engine ? await eventsOf(result.engine, subject) : [];
      const reading = {
        record: result.record,
        refused: result.refused,
        end: rs.at(-1)?.kind,
        why: (rs.at(-1)?.payload as { reason?: string } | undefined)?.reason,
        scoring: trials.map((t) => [
          t.scoring.record.outcome.kind,
          t.scoring.record.notScorable?.value,
        ]),
        conditions: conditions.cells.map((c) => [c.condition, c.outcome, c.why]),
        placements: rows.length,
        alive,
        deaths,
        commands,
        unanswered: f.unanswered(),
        calls,
        // The scoring runs' records whole, kinds and bodies cut: the gate's decisions among them.
        scored: await Promise.all(
          trials.map(async (t) =>
            (await eventsOf(result.engine as never, t.scoring.run)).map(
              (x) => `${x.kind} ${JSON.stringify(x.payload).slice(0, 700)}`,
            ),
          ),
        ),
      };
      writeFileSync(
        join(realpathSync(tmpdir()), "heniochos-t101e-real.json"),
        JSON.stringify(reading, null, 2),
      );
      expect([
        reading.record?.outcome,
        reading.record?.steps,
        rows.length > 0,
        alive,
        deaths,
      ]).toEqual(["completed", 1, true, [], []]);
      expect([rs.some((x) => x.kind === "ledger.run.created"), f.unanswered()]).toEqual([true, 0]);
    },
    600_000,
  );
});
