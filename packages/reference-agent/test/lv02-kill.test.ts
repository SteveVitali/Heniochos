import "./no-network.js";
// T103's request gate and kill step at fixture (ADR-432; the reduced scope's AC2 to AC5): engine children
// in T73's crash-child form over a job world each, every model request through the IPC gate to the
// job's `LegRun.request`, each kill by the child's own handle, each kill's store copied and read by T72's
// checker, the byte scan and T97c.1's census before the next child opens it, and the start-up sweep
// resuming the run in the next child. It sits outside `test/legs/` so it may compose the byte scan and
// the census (T101b's form). No model, provider or non-loopback call: T44's exchanges, a fixture backend,
// a fake key (seed 104) in the key's place.
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "./composed-world.js";
import { type ChildMessage, killJob, killOnAim, snapshot } from "./legs/lv02-kill.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 104);
const MODEL_REQUESTS = ["budget_exhausted", "limits", "model-requests"];

describe("the engine child and the IPC request gate (AC2)", () => {
  it("admits one model request across two children and refuses the second, stopping the job", async () => {
    const j = killJob("gate", NAME, KEY);
    let held: ChildMessage | undefined;
    let second: ChildMessage | undefined;
    const record = await j.run(async () => {
      const a = j.spawned({ mode: "start", aim: "mid" }, join(j.root, "a"));
      held = await a.next("aim");
      second = await j.spawned({ mode: "start" }, join(j.root, "b"), 1).next("end");
      a.child.kill("SIGKILL");
      await a.exited;
    });
    // The second child's first request was refused as `LegRun.request` refuses it in process, never queued.
    expect([held?.aim, held?.sent, second?.sent, second?.refused]).toEqual([
      "mid",
      1,
      0,
      [MODEL_REQUESTS],
    ]);
    expect(second?.kind).toBe("ledger.run.failed");
    // The job's count is the children's: one request sent, and the job stopped on the second.
    expect(j.granted.n).toBe(1);
    expect([record.outcome, record.reason?.code, ...(record.reason?.path ?? [])]).toEqual([
      "stopped",
      ...MODEL_REQUESTS,
    ]);
  });

  it("refuses a non-loopback dial in the child, its guard loaded first", async () => {
    const j = killJob("dial", NAME, KEY);
    const dial = await j.spawned({ mode: "dial" }, join(j.root, "dial")).next("dial");
    expect(dial?.error).toMatch(/reached past loopback/u);
  });
});

describe("the offline kills (AC5)", () => {
  it("kills mid-step inside a replayed stream; the next child's sweep resumes it to a typed end", async () => {
    const j = killJob("mid", NAME, KEY);
    const runs: contracts.RunRef[] = [];
    let kill: Awaited<ReturnType<typeof killOnAim>> | undefined;
    let snap: Awaited<ReturnType<typeof snapshot>> | undefined;
    let end: ChildMessage | undefined;
    const record = await j.run(async () => {
      const e1 = j.spawned({ mode: "start", aim: "mid" }, join(j.root, "kill-1"));
      runs.push((await e1.next("started"))?.run as contracts.RunRef);
      kill = await killOnAim(e1);
      snap = await snapshot(j.db(), join(j.root, "kill-1", "store"));
      const e2 = j.spawned(
        { mode: "resume", run: runs[0] as contracts.RunRef },
        join(j.root, "kill-1"),
      );
      end = await e2.next("end");
    });
    expect([kill?.aim?.aim, kill?.signal, kill?.drained]).toEqual(["mid", "SIGKILL", true]);
    expect(snap?.checker.violations).toEqual([]);
    // The killed child's request was ended with its channel: the next child's first request was granted.
    expect([end?.kind, end?.sent, end?.refused, j.granted.n]).toEqual([
      "ledger.run.completed",
      1,
      [],
      2,
    ]);
    expect(end?.kinds).toEqual(expect.arrayContaining(["ledger.run.resumed"]));
    expect(record.outcome).toBe("completed");
  });
});
