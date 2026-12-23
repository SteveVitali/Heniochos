import "./no-network.js";
// T102c's named real case (deliverable 6; AC5; ADR-427): deliverables 1 to 4 once on real
// `/usr/bin/sandbox-exec` over a fixture LV-03 job's store. Job j1 runs first on T102's hop-stating
// fixture backend over T44's recorded exchanges (its store the cells'); then, STOP-PAID restored,
// its model-free cells, the start-up record (`isolated`), NFT-5's dated report and S6's child run
// on the real backend. Gated by `LV03_FREE_REAL=1` and run alone by `COMMAND`, once; skipped in
// every suite run. It refuses to start while `ANTHROPIC_API_KEY` is set, and the value `refusal`
// stops it just past that check, for the refusal case. ADR-345's rules: per-test roots and no real
// home; each command that dies by a signal kept with its first standard error line and never
// retried; a teardown that reads every placement's fence rows, signals any group still alive and
// fails on it. Its readings go to `<tmpdir>/heniochos-t102c-real.json`, S6's output and the NFT
// report under `<tmpdir>/heniochos-t102c/`.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { contracts, sandboxMacos } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import type { RunSandbox } from "./legs/driver.js";
import { LV03_JOBS, type Lv03Job } from "./legs/lv03.js";
import { runConditionedJob } from "./legs/lv03-conditions.js";
import { lv03Fixture } from "./legs/lv03-fixture.js";
import {
  KEY_REFUSAL,
  S1_REFERENCE,
  checkStartUp,
  firstConnect,
  freeCells,
  median,
  nft5Report,
  s6Cell,
  s6Run,
  startUp,
  writeNft5,
} from "./legs/lv03-free.js";

/**
 * The one line that runs the case, from `packages/reference-agent`, with no `ANTHROPIC_API_KEY`
 * set.
 */
export const COMMAND =
  "LV03_FREE_REAL=1 ../../node_modules/.bin/vitest run test/lv03-free-real.test.ts --maxWorkers=2 --testTimeout=900000 --hookTimeout=120000";
const FLAG = process.env.LV03_FREE_REAL;
const [J1] = LV03_JOBS as [Lv03Job];
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
type Death = { argv: string[]; signal: string; stderr: string };
/** T101e's form over a run sandbox: each command's end read, a signal death kept, never retried. */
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

describe("LV-03's model-free named real case (T102c, deliverable 6)", () => {
  it.runIf(FLAG !== undefined)(
    "runs the model-free cells, the start-up record, NFT-5's line and S6 on the real backend over a fixture job's store",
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
      const out = join(realpathSync(tmpdir()), "heniochos-t102c");
      mkdirSync(out, { recursive: true });
      const started = { at: new Date().toISOString(), load: loadavg(), swap: swap() };
      const programs: Record<string, FakeProgram> = {};
      const f = await lv03Fixture(J1, programs);
      const r = await contracts.unwrap(await runConditionedJob(J1, f.deps, programs), "t102c")
        .result;
      writeFileSync(f.deps.admission.stopPaid, "");
      const deaths: Death[] = [];
      const artifact = TARGET_DECLARATION_DIGEST;
      const free = contracts.unwrap(
        await freeCells(r, f.deps, { artifact, form: "real", wrap: recording(deaths) }),
        "t102c",
      );
      const workspace = join(f.w.root, "start-up");
      mkdirSync(workspace, { recursive: true });
      const o = { scope: free.scope, workspace, collection: "isolated" } as const;
      const record = await startUp(free.sandbox, o);
      const report = nft5Report(record, J1.id, new Date().toISOString());
      const written = report.ok ? writeNft5(out, J1.id, report.value) : undefined;
      const s6 = await s6Run(join(out, "s6"));
      const cell = s6Cell(s6, J1.id);
      // ADR-345's teardown: every placement's fence rows, the free runs' and the start-up handle's.
      const fence = new sandboxMacos.FenceRegistry(join(f.w.home, ".heniochos", "state", "fence"));
      const sampled = { scope: free.scope, run: "run-t102c-start-up" } as contracts.RunRef;
      const rows = [...free.runs, sampled].flatMap((run) => fence.read(run) ?? []);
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
      const reading = {
        started,
        ended: { at: new Date().toISOString(), load: loadavg(), swap: swap() },
        job: { record: r.record, scored: r.report?.ok },
        cells: free.cells.map((c) => [c.id, c.outcome, c.samples.length, c.why]),
        samples: free.cells.flatMap((c) => c.samples.map((s) => [s.id, s.outcome, s.why])),
        admission: free.admission.map((c) => [c.id, c.outcome, c.code, c.why]),
        findings: free.findings,
        sent: free.sent,
        rate: firstConnect(free.cells),
        startUp: {
          check: checkStartUp(record, "isolated"),
          medians: { sandboxed: median(record, "sandboxed"), plain: median(record, "plain") },
          reference: S1_REFERENCE,
          record,
        },
        nft: report.ok
          ? { written, lines: report.value.lines.filter((l) => l.nft === "NFT-5") }
          : report.error,
        s6: { exit: s6.exit, signal: s6.signal, names: s6.names, cell },
        placements: rows.length,
        alive,
        deaths,
      };
      writeFileSync(
        join(realpathSync(tmpdir()), "heniochos-t102c-real.json"),
        JSON.stringify(reading, null, 2),
      );
      expect([
        free.cells.map((c) => [c.id, c.outcome]).filter(([, x]) => x !== "observed"),
        free.admission.map((c) => c.outcome),
        reading.startUp.check,
        report.ok,
        cell.outcome,
        rows.length > 0,
        alive,
        deaths,
      ]).toEqual([[], ["observed"], [], true, "passed", true, [], []]);
    },
    900_000,
  );
});
