import "../no-network.js";
// T105d's cases (ADR-460; AC1 to AC4): CELL-10b's job at fixture. Each replicate runs the never-passing
// `ts-04-verify-retry` variant in an engine child, killed once at the `retry` aim by the child's own
// handle, resumed by the next child's start-up sweep with the job's eval bound (FIX.18), and scored. No
// model, provider or non-loopback call: T44's exchanges, the fixture backend with egress denied, a fake
// key made here (seed 181). The job runs once, read whole before its roots are removed.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { later, tempRoot } from "../support.js";
import type { HostedJob, Lv02Deps } from "./lv02.js";
import { holdKey, recordsOf, stopGroup } from "./lv02-kill.js";
import { LV02_ORACLE, runChecks } from "./lv02-matrix.js";
import { C10B, accountIn, attemptHolds, attemptsOf, runC10b } from "./lv10-c10b.js";
import { conserved } from "./lv10-conserved.js";
import { lv10Journal } from "./lv10-fixture.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 181);

/** `c10b` at fixture over a fresh job world, its key held from this process's environment, read whole. */
async function fixtureJob(job: HostedJob = C10B, more: Partial<Lv02Deps> = {}) {
  const root = tempRoot("lv10-c10b");
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await lv10Journal(tempRoot("lv10-c10b-journal"));
  const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: () => 0, ms: 60_000 };
  const h = runC10b({ ...deps, ...more }, job);
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  const drained = await h.close();
  const read = async (n: number, run: contracts.RunRef) => {
    const rs = await recordsOf(h.db, run);
    const kill = r.kills.find((k) => k.replicate === n);
    const copy = kill ? await recordsOf(kill.copy, run) : [];
    return { run, rs, copy, conserved: conserved(rs, await accountIn(h.db, run, rs)) };
  };
  return {
    r,
    drained,
    runs: await Promise.all([...r.runs].map(([n, run]) => read(n, run))),
    trials: r.report?.ok ? r.report.value.trials : [],
  };
}

describe("the restart (AC3)", () => {
  it("kills each replicate once after its first failed round and resumes it to the gate's bound", async () => {
    const f = await fixtureJob({ ...C10B, runs: 1 });
    expect([f.r.kills.map((k) => [k.replicate, k.kill.signal]), f.drained]).toEqual([
      [[1, "SIGKILL"]],
      [true, true],
    ]);
    const [x] = f.runs as [(typeof f.runs)[number]];
    const a = attemptsOf(x.rs, x.copy);
    expect([a.before.length, a.after.length, a.bound, a.end]).toEqual([
      1,
      2,
      3,
      "ledger.run.failed verification_failed",
    ]);
    expect(attemptHolds(a)).toEqual([]);
    expect(runChecks(x.run, x.rs, x.copy, LV02_ORACLE.mid)).toEqual([]);
    expect([x.conserved.settled, x.conserved.findings]).toEqual([4, []]);
    // T102b's finding: the eval's report and the trial's status, never the job's status alone.
    const outcomes = f.trials.map((t) => t.scoring.record.outcome);
    expect([f.r.report?.ok, outcomes.map((o) => o.kind)]).toEqual([true, ["scored"]]);
    expect([f.r.record?.outcome, f.r.stopped()]).toEqual(["completed", undefined]);
  });
});
