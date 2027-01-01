import "./legs/loopback.js";
// T105h.1's real pre-flight (deliverable 2; ADR-467): LV-10's seven jobs in order through `collectLv10` on
// real `/usr/bin/sandbox-exec`, in `lv10-preflight.ts`' composition, with the fixture model (T44's recorded
// exchanges and a fixture key), every run's admission unpaid and egress beyond loopback denied. Each placed
// condition meets that backend once: `cancel` r1 to r3 through the packed `bin` (`binStep`), `c10b`'s three
// kills by its own child's handle, and each job's entries after it on the same backend, INJ-10e's as its
// recorded replays. `wall` r2 (INJ-10q) alone holds the host's `Date` from its first request and passes its
// ceiling once its `shell` is dispatched (ADR-459 decision 9; worker ruling 1 for T105h.1), with no fake
// timers, and the clock is back as its job ends and after the case.
// Then the row list, `lv10Reports` and `lv10Claims` into a per-test root, and the fixture form once more for
// each cell's difference. ADR-345's rules: per-test roots and no real home; each command that dies by a
// signal kept with its first standard error line and never retried; the teardown over every run's fence rows.
// Gated by `LV10_REAL` and run alone by `COMMAND`, once; skipped in every suite run. It refuses to start
// while `ANTHROPIC_API_KEY` is set (its presence alone is read, never a value), and the value `refusal`
// stops it just past that check, for the refusal case. A row or a cell that reads otherwise is its product,
// named and never a failure; what must hold is `problems`'. Its reading goes to
// `<tmpdir>/heniochos-t105h1-real.json` as each job ends, each root written as its placeholder.
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { homedir, loadavg, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type Clock,
  type LegOptions,
  PREFLIGHT_JOBS,
  differences,
  preflight,
  problems,
} from "./lv10-preflight.js";
import { swVers } from "./legs/lv03-evidence.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { LV10_CEILINGS } from "./legs/lv10.js";

/** The one line that runs the case, from `packages/reference-agent`, through `env -i`, no loader. */
export const COMMAND =
  'env -i PATH="<node bin>:/usr/bin:/bin" HOME="<scratch>/home" TMPDIR="<scratch>/tmp" LV10_REAL=1 node ../../node_modules/vitest/vitest.mjs run test/lv10-real.test.ts --maxWorkers=2 --testTimeout=2700000 --hookTimeout=120000';
const FLAG = process.env.LV10_REAL;
/** T105c's form: `Date` alone, set and set again, with no fake timer (`legs/lv10-riders.test.ts`). */
const CLOCK: Clock = {
  hold: () => vi.setSystemTime(Date.now()),
  pass: () => vi.setSystemTime(Date.now() + LV10_CEILINGS.run_wall_ms + 1_000),
  back: () => vi.useRealTimers(),
};
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
/** The host at the pre-flight's ends and each job's: the clock, `sw_vers`, the load and the swap. */
const host = () => ({ at: new Date().toISOString(), sw: swVers(), load: loadavg(), swap: swap() });

afterEach(() => void vi.useRealTimers());

describe("LV-10's real pre-flight (T105h.1, deliverable 2)", () => {
  it.runIf(FLAG !== undefined)(
    "runs the seven jobs on the real backend with the fixture model, each placed condition once, then their entries, the row list, the reports and the claims",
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
      const tmp = realpathSync(tmpdir());
      const placeholders: Record<string, string> = {
        [dirname(process.execPath)]: "<node bin>",
        [tmp]: "<tmp>",
        [realpathSync(homedir())]: "<home>",
      };
      const reading: Record<string, unknown> = { started: host() };
      const write = (more: object) => {
        Object.assign(reading, more);
        let text = JSON.stringify(reading, null, 2);
        const swaps = Object.entries(placeholders).sort(([a], [b]) => b.length - a.length);
        for (const [from, to] of swaps) {
          text = text.split(from).join(to);
        }
        writeFileSync(join(tmp, "heniochos-t105h1-real.json"), `${text}\n`);
      };
      const each: LegOptions["each"] = (id, read) => write({ [id]: { ...read, ended: host() } });
      const logs = join(tmp, "heniochos-t105h1-logs");
      const leg = await preflight("real", { placeholders, clock: CLOCK, each, logs });
      const { jobs, ...real } = leg;
      const found = problems(leg, "real");
      write({ ...real, problems: found, ended: host() });
      // Each cell's difference from its fixture reading: the same jobs' fixture form, once, after the real.
      const fixture = await preflight("fixture", { placeholders });
      const differ = PREFLIGHT_JOBS.filter(({ id }) => leg.lost[id] === undefined).map(
        ({ id }) => [id, differences(jobs[id], fixture.jobs[id])] as const,
      );
      write({ differences: Object.fromEntries(differ), fixture: { rows: fixture.rows } });
      expect([found, problems(fixture, "fixture")]).toEqual([[], []]);
    },
    2_700_000,
  );
});
