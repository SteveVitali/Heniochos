import "./no-network.js";
// T103's request gate and kill step at fixture (ADR-432; the reduced scope's AC2 to AC5): engine children
// in T73's crash-child form over a job world each, every model request through the IPC gate to the
// job's `LegRun.request`, each kill by the child's own handle, each kill's store copied and read by T72's
// checker, the byte scan and T97c.1's census before the next child opens it, and the start-up sweep
// resuming the run in the next child. It sits outside `test/legs/` so it may compose the byte scan and
// the census (T101b's form). No model, provider or non-loopback call: T44's exchanges, a fixture backend,
// a fake key (seed 104) in the key's place.
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { contracts, ledgerSqlite, sandboxMacos } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { scanStore } from "./byte-scan.js";
import { NAME } from "./composed-world.js";
import { BLOB, census, utf8 } from "./job-support.js";
import { SCOPE } from "./support.js";
import {
  type ChildMessage,
  alive,
  killJob,
  killOnAim,
  recordsOf,
  snapshot,
  teardown,
} from "./legs/lv02-kill.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 104);
const MODEL_REQUESTS = ["budget_exhausted", "limits", "model-requests"];
const PRINCIPAL = "principal-1";
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Record<string, unknown>;
/** T73's `B3 X` row (`effects`' `test/crash/matrix.ts:150–165`; ADR-248): surfaced, settled unknown, once, and listed `unresolved` as its run closes (REQ-RUN-342). */
const B3_X = { action: "surface", state: "unresolved", outcome: "unknown", attempts: 1 };
/** The byte scan over a kill's store copy, the key its canary, after a control blob is committed there. */
async function scanned(copy: string) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: copy });
  const digest = contracts.digest(BLOB);
  const blobs = [{ digest: digest.ok ? digest.value : "", bytes: utf8(BLOB) }];
  await store.commit({ commit: "lv02-control", writes: [], blobs } as never);
  store.close();
  return scanStore(copy, [utf8(KEY)], { record: utf8(PRINCIPAL), blob: utf8(BLOB) });
}
type Snap = Awaited<ReturnType<typeof snapshot<Awaited<ReturnType<typeof scanned>>>>>;
/** T97c.1's census over a kill's store copy and each child's log, the key's fingerprint registered. */
function censusOf(copy: string, logs: readonly string[]) {
  const control = "LV02-LOG-CONTROL";
  logs.forEach((f) => appendFileSync(f, `${control}\n`));
  const sinks = [
    {
      kind: "Ldg",
      row: 1,
      location: "a kill's store copy",
      store: copy,
      blob: BLOB,
      control: PRINCIPAL,
    },
    ...logs.map((file) => ({
      kind: "Log",
      row: 15,
      location: "an engine child's log",
      control,
      file,
    })),
  ];
  return census(["LV02-NO-CANARY-IN-THIS-WORLD"], sinks, [KEY]);
}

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
    let snap: Snap | undefined;
    let end: ChildMessage | undefined;
    const record = await j.run(async () => {
      const e1 = j.spawned({ mode: "start", aim: "mid" }, join(j.root, "kill-1"));
      runs.push((await e1.next("started"))?.run as contracts.RunRef);
      kill = await killOnAim(e1);
      snap = await snapshot(j.db(), join(j.root, "kill-1", "store"), scanned);
      const e2 = j.spawned(
        { mode: "resume", run: runs[0] as contracts.RunRef },
        join(j.root, "kill-1"),
      );
      end = await e2.next("end");
    });
    expect([kill?.aim?.aim, kill?.signal, kill?.drained]).toEqual(["mid", "SIGKILL", true]);
    // AC3: the aim's message names no process, so no reported pid can be a target; the kill is the handle's.
    expect(Object.keys(kill?.aim ?? {}).sort()).toEqual(["aim", "sent", "t"]);
    expect(snap).toMatchObject({ checker: { violations: [] }, scan: { found: [], missed: [] } });
    expect([teardown(join(j.root, "home"), runs), await j.close()]).toEqual([
      { rows: 0, stopped: [], unconfirmed: [] },
      [true, true],
    ]);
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

describe("the offline B3 kill (AC5)", () => {
  it("kills at B3 of a sandboxed shell call; the resumed run's effect reads T73's B3 X row", async () => {
    const j = killJob("b3", NAME, KEY);
    let run: contracts.RunRef | undefined;
    let kill: Awaited<ReturnType<typeof killOnAim>> | undefined;
    let end: ChildMessage | undefined;
    const argv = ["/usr/bin/env", "sleep", "60"];
    await j.run(async () => {
      const e1 = j.spawned({ mode: "start", aim: "b3", argv }, join(j.root, "kill-1"));
      run = (await e1.next("started"))?.run as contracts.RunRef;
      kill = await killOnAim(e1);
      await snapshot(j.db(), join(j.root, "kill-1", "store"));
      end = await j.spawned({ mode: "resume", run }, join(j.root, "kill-1")).next("end");
    });
    expect([kill?.aim?.aim, kill?.signal, await j.close()]).toEqual([
      "b3",
      "SIGKILL",
      [true, true],
    ]);
    // A typed end: the fixture backend re-attaches no recorded placement, so the later test command
    // reads `executor_failed` and the run ends `verification_unavailable` (the real backend re-stores it).
    expect([end?.kind, end?.reason]).toEqual(["ledger.run.failed", "verification_unavailable"]);
    const rs = await recordsOf(j.db(), run as contracts.RunRef);
    const e1 = (kind: string) =>
      rs.filter((r) => r.kind === kind && String(body(r).correlationId).startsWith("e1"));
    const settled = body(e1("effects.effect.settled")[0]).outcome as { kind?: string };
    const state = (end?.effects as { ordinal: number; state: string }[])[0]?.state;
    expect({
      action: "surface",
      state,
      outcome: settled.kind,
      attempts: e1("effects.effect.dispatched").length,
    }).toEqual(B3_X);
    expect(body(e1("effects.effect.settled")[0]).mediation).toBe("reconstructed");
  });
});

describe("the kill step (AC3)", () => {
  it("reads a death by its signal: a child that exits 0 at its aim is not read as killed", async () => {
    const j = killJob("exit", NAME, KEY);
    let kill: Awaited<ReturnType<typeof killOnAim>> | undefined;
    await j.run(async () => {
      const s = j.spawned({ mode: "start", aim: "mid", exitAtAim: true }, join(j.root, "x"));
      kill = await killOnAim(s);
    });
    expect([kill?.aim, kill?.signal, kill?.exit]).toEqual([undefined, null, 0]);
  });

  it("stops only a recorded group whose leader is the recorded process by its start time", async () => {
    const j = killJob("fence", NAME, KEY);
    const home = join(j.root, "home");
    const at = Date.now();
    const out: unknown[] = [];
    await j.run(async () => {
      const s = j.spawned({ mode: "start", aim: "mid" }, join(j.root, "f"));
      const run = (await s.next("started"))?.run as contracts.RunRef;
      await s.next("aim");
      const pgid = s.child.pid as number;
      const fence = new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
      const row = (id: string, started: number) => {
        const placement = { placement: "exec-lv01", holder: "h-1", generation: 1 };
        fence.append(run, { e: "starting", id, ...placement, at: started } as never);
        fence.append(run, { e: "started", id, pgid, at: started } as never);
      };
      row("an-hour-off", at - 3_600_000);
      out.push(teardown(home, [run]), alive(pgid));
      row("its-own", at);
      out.push(teardown(home, [run]));
      await Promise.race([s.exited, new Promise((r) => setTimeout(r, 10_000))]);
      out.push(s.child.signalCode, alive(pgid));
    });
    const pgid = j.children[0]?.child.pid;
    expect(out).toEqual([
      { rows: 1, stopped: [], unconfirmed: [pgid] },
      true,
      { rows: 2, stopped: [pgid], unconfirmed: [pgid] },
      "SIGKILL",
      false,
    ]);
  });
});

describe("the key's path (AC4, Q7)", () => {
  it("hands the key only to engine children, in an explicit environment, and custody takes it", async () => {
    process.env.LV02_PLANTED = "outside the allowlist";
    const j = killJob("key", NAME, KEY);
    const dir = join(j.root, "kill-1");
    const ready: (ChildMessage | undefined)[] = [];
    let end: ChildMessage | undefined;
    let snap: Snap | undefined;
    try {
      await j.run(async () => {
        const e1 = j.spawned({ mode: "start", aim: "mid" }, dir);
        ready.push(await e1.next("ready"));
        const run = (await e1.next("started"))?.run as contracts.RunRef;
        await killOnAim(e1);
        snap = await snapshot(j.db(), join(dir, "store"), scanned);
        const e2 = j.spawned({ mode: "resume", run }, dir);
        ready.push(await e2.next("ready"));
        end = await e2.next("end");
      });
    } finally {
      Reflect.deleteProperty(process.env, "LV02_PLANTED");
    }
    await j.close();
    // 1: the allowlist and the key only (macOS's own `__CF_USER_TEXT_ENCODING` aside), never the job's whole.
    const names = ready.map((r) => (r?.names as string[]).filter((n) => !n.startsWith("__CF_")));
    expect(names).toEqual([0, 1].map(() => [NAME, "HOME", "PATH", "TMPDIR"]));
    // 2: custody takes it at the composition's first start; the child's environment no longer holds it.
    expect(ready.map((r) => r?.key)).toEqual([0, 1].map(() => ({ before: true, after: false })));
    // 3: the job process holds it only for a respawn: not in its environment, nor any child's argv.
    const argv = j.children.flatMap((c) => c.child.spawnargs);
    expect([process.env[NAME], argv.some((a) => a.includes(KEY))]).toEqual([undefined, false]);
    // 4: no other child: every child the step started is an engine child; no command's environment names it.
    expect(j.started.map((s) => s.role)).toEqual(["engine", "engine"]);
    expect((end?.commands as string[][]).flat()).not.toContain(NAME);
    // Nowhere in a record or a log: the byte scan over the kill's store, and the census over it and the logs.
    const counted = censusOf(
      snap?.copy as string,
      j.children.map((c) => c.log),
    );
    expect([snap?.scan?.found, counted.found, counted.missed]).toEqual([[], [], []]);
  });
});
