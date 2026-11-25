// T24 AC5 and AC9's fixture branches (REQ-RUN-246; REQ-PLAT-302's C0 slice, Amendment 1 A-02): two
// child processes write one SQLite store at once and SQLite serializes them; a third writes its own
// home. A process holding the write lock past a writer's busy bound gets that writer a typed error, never
// a hang. The run measures each append's latency and prints it as the single-writer limit's record; no
// assertion is made on a duration. T25 AC8 adds INJ-02l's resume branch at the fixture layer: a second
// process's resume of a run a live child holds is refused held, and it is taken over at once once the
// child is dead or has released it. Teardown kills every child still running and deletes every file.
// T78a AC3 adds INJ-02p's mid-append branch: a child killed with a commit group held open.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { EventEnvelope, RunRef, StoreScope, StreamRef } from "@heniochos/contracts";
import { createLedger } from "@heniochos/ledger";
import * as sqlite from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";

const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "writer.child.mjs");
const HOME_A = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "home-a",
  storeEpoch: 0,
} as StoreScope;
const HOME_B = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "home-b",
  storeEpoch: 0,
} as StoreScope;
const GROUPS = 30;
const NOTE = {
  kind: "_t24.note.recorded",
  prefix: "_t24",
  owner: "_t24",
  category: "durable-event",
  durability: "durable",
  streams: ["run"],
  status: "adopter-registered",
  versions: [1],
  retention: "eval",
  contentSlots: [],
  maxBodyBytes: 256,
  tier: "C0",
  intent: false,
  sources: ["test"],
} as never;
const note = {
  kind: "_t24.note.recorded",
  schema: { id: "heniochos/t24/note@1", digest: `sha256:${"a".repeat(64)}` },
  payload: { g: -1, i: 0 },
} as never;

const dir = mkdtempSync(join(tmpdir(), "heniochos-t24-processes-"));
const children: ChildProcess[] = [];
const stores: sqlite.SqliteStore[] = [];
afterAll(() => {
  for (const c of children) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
  for (const s of stores) {
    try {
      s.close();
    } catch {
      // already closed by its test
    }
  }
  rmSync(dir, { recursive: true, force: true });
});

/** A child with its stdout as a queue of parsed JSON lines. */
function child(args: readonly string[]) {
  const c = spawn(process.execPath, [CHILD, ...args], { stdio: ["pipe", "pipe", "inherit"] });
  children.push(c);
  const queue: Record<string, unknown>[] = [];
  const waiting: ((v: Record<string, unknown>) => void)[] = [];
  createInterface({ input: c.stdout as NodeJS.ReadableStream }).on("line", (l) =>
    ((v) => (waiting.length ? waiting.shift()?.(v) : queue.push(v)))(
      JSON.parse(l) as Record<string, unknown>,
    ),
  );
  const exited = new Promise<number | null>((resolve) => c.once("exit", (code) => resolve(code)));
  return {
    process: c,
    next: () =>
      new Promise<Record<string, unknown>>((resolve) =>
        queue.length ? resolve(queue.shift() as Record<string, unknown>) : waiting.push(resolve),
      ),
    signal: () => void c.stdin?.write("go\n"),
    exited,
  };
}
const openStore = (scope: StoreScope, path: string, busyTimeoutMs?: number) =>
  ((s) => (stores.push(s), s))(
    sqlite.openSqliteStore({ scope, path, ...(busyTimeoutMs ? { busyTimeoutMs } : {}) }),
  );
const runStream = (scope: StoreScope, run: string): StreamRef => ({
  kind: "run",
  ref: { scope, run } as RunRef,
});
const events = async (s: sqlite.SqliteStore, stream: StreamRef) => {
  const out: EventEnvelope[] = [];
  for await (const e of s.read(stream)) {
    out.push(e);
  }
  return out;
};
const percentile = (xs: readonly number[], p: number) =>
  [...xs].sort((a, b) => a - b)[
    Math.min(xs.length - 1, Math.ceil((p / 100) * xs.length) - 1)
  ] as number;

describe("several local writers on one store, and independent homes (AC5; REQ-RUN-246, REQ-PLAT-302)", () => {
  it("serializes two processes' commit groups whole, keeps a third home apart, and records the tail latency", async () => {
    const shared = join(dir, "home-a.db");
    const other = join(dir, "home-b.db");
    openStore(HOME_A, shared).close();
    const writers = [
      child(["write", shared, JSON.stringify(HOME_A), String(GROUPS)]),
      child(["write", shared, JSON.stringify(HOME_A), String(GROUPS)]),
      child(["write", other, JSON.stringify(HOME_B), String(GROUPS)]),
    ];
    const ready = await Promise.all(writers.map((w) => w.next()));
    for (const w of writers) {
      w.signal();
    }
    const done = await Promise.all(writers.map((w) => w.next()));
    expect(await Promise.all(writers.map((w) => w.exited))).toEqual([0, 0, 0]);
    expect(done.map((d) => d.failures)).toEqual([[], [], []]);

    const a = openStore(HOME_A, shared);
    const b = openStore(HOME_B, other);
    const ledgerA = createLedger({ extensions: [NOTE] }, { store: a });
    const [r1, r2, r3] = ready.map((r) => r.run as string) as [string, string, string];
    const commits: string[][] = [];
    for (const run of [r1, r2]) {
      const es = await events(a, runStream(HOME_A, run));
      expect(es.map((e) => e.seq)).toEqual(Array.from({ length: 2 + 3 * GROUPS }, (_, i) => i + 1));
      // Every group landed whole: three consecutive positions under one commit id, in the order it was sent.
      const groups = es.slice(2);
      for (let g = 0; g < GROUPS; g += 1) {
        const three = groups.slice(3 * g, 3 * g + 3);
        expect(new Set(three.map((e) => e.commit)).size).toBe(1);
        expect(three.map((e) => e.payload)).toEqual([0, 1, 2].map((i) => ({ g, i })));
      }
      commits.push(groups.map((e) => e.commit));
      expect(await ledgerA.verify(runStream(HOME_A, run))).toMatchObject({
        kind: "verified",
        checked: 2 + 3 * GROUPS,
      });
    }
    expect(commits[0]?.some((c) => commits[1]?.includes(c))).toBe(false);
    // The two writers' commits interleave in time: they wrote at once, serialized by the store.
    const span = (cs: readonly string[]) => [cs[0] as string, cs.at(-1) as string];
    const [[s1, e1], [s2, e2]] = commits.map(span) as [[string, string], [string, string]];
    expect(s1 < e2 && s2 < e1).toBe(true);
    // The independent home holds its own run, and neither store holds the other's.
    expect(
      await createLedger({ extensions: [NOTE] }, { store: b }).verify(runStream(HOME_B, r3)),
    ).toMatchObject({ kind: "verified", checked: 2 + 3 * GROUPS });
    expect([
      a.runMetadata({ scope: HOME_A, run: r3 } as RunRef),
      b.runMetadata({ scope: HOME_B, run: r1 } as RunRef),
      b.runMetadata({ scope: HOME_B, run: r2 } as RunRef),
    ]).toEqual([undefined, undefined, undefined]);
    expect(a.runMetadata({ scope: HOME_A, run: r1 } as RunRef)?.settings.durability).toBe(
      "durable",
    );

    const contended = done.slice(0, 2).flatMap((d) => d.latencies as number[]);
    const alone = done[2]?.latencies as number[];
    const record = {
      measuredAt: new Date().toISOString(),
      node: process.version,
      platform: `${process.platform}-${process.arch}`,
      groupsPerWriter: GROUPS,
      eventsPerGroup: 3,
      synchronous: "FULL",
      fullfsync: true,
      twoWritersOneStoreMs: {
        p50: percentile(contended, 50),
        p99: percentile(contended, 99),
        max: Math.max(...contended),
        n: contended.length,
      },
      oneWriterOwnHomeMs: {
        p50: percentile(alone, 50),
        p99: percentile(alone, 99),
        max: Math.max(...alone),
        n: alone.length,
      },
    };
    console.info(`T24 AC5 single-writer measurement ${JSON.stringify(record)}`);
    expect(record.twoWritersOneStoreMs.n).toBe(2 * GROUPS);
  }, 60_000);

  it("returns a typed error past the busy bound rather than hanging, and writes nothing while the lock is held", async () => {
    const path = join(dir, "home-held.db");
    const store = openStore(HOME_A, path, 200);
    const ledger = createLedger({ extensions: [NOTE] }, { store });
    const w = await ledger.createRun(
      {
        conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
        principal: "unknown",
        participantClass: "native",
        start: "started",
      } as never,
      [{ part: "_t24" }],
    );
    if (!w.ok) {
      throw new Error("header refused");
    }
    const holder = child(["hold", path]);
    expect(await holder.next()).toEqual({ held: true });
    const started = performance.now();
    const blocked = await w.value.tryAppend([note]);
    const waitedMs = performance.now() - started;
    expect(blocked.ok ? null : blocked.error).toEqual({ code: "unavailable", cause: "store_busy" });
    expect(
      await ledger.createRun(
        {
          conversation: "c-2",
          principal: "unknown",
          participantClass: "native",
          start: "started",
        } as never,
        [{ part: "_t24" }],
      ),
    ).toMatchObject({ ok: false, error: { code: "unavailable", cause: "store_busy" } });
    expect(w.value.head.seq).toBe(2);
    expect(
      await store.raiseFence({ kind: "run", ref: w.value.run }, 1).catch((e: unknown) => {
        const error = e as { code?: string; retryable?: boolean };
        return [error.code, error.retryable];
      }),
    ).toEqual(["ledger/store_busy", true]);
    holder.signal();
    expect(await holder.next()).toEqual({ released: true });
    expect(await holder.exited).toBe(0);
    const after = await w.value.tryAppend([note]);
    expect(after.ok && after.value.first).toBe(3);
    expect(await ledger.verify({ kind: "run", ref: w.value.run })).toMatchObject({
      kind: "verified",
      checked: 3,
    });
    console.info(
      `T24 AC5 busy bound: busyTimeoutMs 200, the refused append returned after ${waitedMs.toFixed(1)} ms`,
    );
  }, 30_000);

  it("refuses a second process's resume of a live run as held, and takes it over at once from a dead or released holder (T25 AC8)", async () => {
    const path = join(dir, "home-lease.db");
    openStore(HOME_A, path).close();
    const holder = child(["lease", path, JSON.stringify(HOME_A)]);
    const { run, pid } = (await holder.next()) as { run: string; pid: number };
    const store = openStore(HOME_A, path);
    const ledger = createLedger({ extensions: [NOTE] }, { store, host: sqlite.localHost() });
    const producers = [{ part: "_t24" }];
    // This second engine process appends its own model-free records beside the live run, then asks to resume it.
    const own = await ledger.createRun(
      {
        conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
        principal: "unknown",
        participantClass: "native",
        start: "started",
      } as never,
      producers,
    );
    if (!own.ok) {
      throw new Error("header refused");
    }
    expect((await own.value.tryAppend([note])).ok).toBe(true);
    const ref = { scope: HOME_A, run } as RunRef;
    const held = await ledger.acquire(ref, producers);
    expect(held.ok ? null : held.error).toMatchObject({
      code: "held",
      holder: { pid, host: sqlite.localHost().process.host },
    });
    expect((await store.state(runStream(HOME_A, run))).head.seq).toBe(2);
    holder.process.kill("SIGKILL");
    await holder.exited;
    // The lease has most of its 30 s left: the dead-holder fast path takes the run over without waiting.
    const dead = await ledger.acquire(ref, producers);
    expect(dead.ok && dead.value.resumed).toMatchObject({
      reason: "holder_dead",
      fence: 2,
      previousFence: 1,
      previous: { pid },
    });
    expect(dead.ok && (await dead.value.writer.tryAppend([note])).ok).toBe(true);
    expect(await ledger.verify(runStream(HOME_A, run))).toMatchObject({
      kind: "verified",
      checked: 4,
    });
    const releasing = child(["lease", path, JSON.stringify(HOME_A)]);
    const second = (await releasing.next()) as { run: string };
    releasing.signal();
    expect(await releasing.next()).toEqual({ released: true });
    expect(await releasing.exited).toBe(0);
    const released = await ledger.acquire({ scope: HOME_A, run: second.run } as RunRef, producers);
    expect(released.ok && released.value.resumed.reason).toBe("released");
    for (const l of [
      own.value.lease,
      dead.ok && dead.value.lease,
      released.ok && released.value.lease,
    ]) {
      if (l) {
        await l.release();
      }
    }
  }, 30_000);

  it("survives a SIGKILL with a commit group held open: the group truncated, the chain verified, one writer, durable settings (T78a AC3; REQ-POS-206, INJ-02p)", async () => {
    const path = join(dir, "home-kill.db");
    openStore(HOME_A, path).close();
    const killed = child(["kill", path, JSON.stringify(HOME_A)]);
    const { run, pid, head } = (await killed.next()) as {
      run: string;
      pid: number;
      head: { seq: number; hash: string };
    };
    // The child's store fault hook blocks inside the group's BEGIN IMMEDIATE, its first record
    // written.
    expect(await killed.next()).toEqual({ faulted: 1, pid });
    killed.process.kill("SIGKILL");
    expect(await killed.exited).toBeNull();
    const store = openStore(HOME_A, path);
    const stream = runStream(HOME_A, run);
    expect((await store.state(stream)).head).toMatchObject(head);
    const read = await events(store, stream);
    expect(read.at(-1)?.seq).toBe(head.seq);
    expect(read.map((e) => e.payload)).not.toContainEqual({ g: 1, i: 0 });
    const ledger = createLedger({ extensions: [NOTE] }, { store, host: sqlite.localHost() });
    expect(await ledger.verify(stream)).toMatchObject({ kind: "verified", checked: head.seq });
    // One exclusive writer: the dead holder's run is taken over once, and a second writer is
    // refused while it holds.
    const ref = { scope: HOME_A, run } as RunRef;
    const taken = await ledger.acquire(ref, [{ part: "_t24" }]);
    expect(taken.ok && taken.value.resumed.reason).toBe("holder_dead");
    const second = await ledger.acquire(ref, [{ part: "_t24" }]);
    expect(second.ok ? null : second.error).toMatchObject({ code: "held" });
    // T24's durability, re-confirmed against REQ-POS-206: the run's recorded settings, then the
    // store's own.
    expect(store.runMetadata(ref)?.settings).toMatchObject({
      journalMode: "wal",
      synchronous: "FULL",
      fullfsync: true,
      durability: "durable",
    });
    expect(sqlite.durabilityOf(store.settings(), process.platform).durableCommit).toBe(true);
    if (taken.ok) {
      await taken.value.lease.release();
    }
  }, 30_000);

  it("ships no serving daemon: the SQLite subpath opens a file, and exports nothing that listens or serves", () => {
    expect(
      Object.keys(sqlite).filter((k) => /serve|daemon|listen|socket|server/iu.test(k)),
    ).toEqual([]);
    expect(typeof sqlite.openSqliteStore).toBe("function");
  });
});
