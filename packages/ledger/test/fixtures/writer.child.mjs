// T24 AC5's child process: one local writer of a SQLite store, or a holder of its write lock. It speaks
// JSON lines on stdout and waits for one line on stdin before it writes (`write`) or releases (`hold`),
// so the parent starts every writer at once and decides when the lock is let go. T25's `lease` mode
// creates a run under this host's lease and holds it until a line arrives, then releases it; the
// parent may instead kill it. Synthetic values only. T78a's `kill` mode commits one group of a
// leased run, then holds the next group's transaction open inside the store's fault hook, after its
// first record, until the parent kills it (INJ-02p's mid-append branch). It writes its lines
// synchronously, because it then blocks. T83's `copy` mode captures a task in a run, then copies it into
// a dataset scope through the governance module and holds that publication's transaction open inside
// the fault hook, after its first write, until the parent kills it (AC3's crash fixture). Its keys are
// the test-only port's, in memory only.
//   node writer.child.mjs write <path> <scope-json> <groups>
//   node writer.child.mjs hold <path>
//   node writer.child.mjs lease <path> <scope-json>
//   node writer.child.mjs kill <path> <scope-json>
//   node writer.child.mjs copy <path> <scope-json>
import { writeSync } from "node:fs";
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import { createGovernance, createLedger, testKeystore } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";

const [mode, path, scope, groups] = process.argv.slice(2);
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const lines = createInterface({ input: process.stdin });
const signal = () => new Promise((resolve) => lines.once("line", resolve));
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
};
const note = (g, i) => ({
  kind: NOTE.kind,
  schema: { id: "heniochos/t24/note@1", digest: `sha256:${"a".repeat(64)}` },
  payload: { g, i },
});
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "unknown",
  participantClass: "native",
  start: "started",
};

if (mode === "lease") {
  const store = openSqliteStore({ scope: JSON.parse(scope), path });
  const writer = await createLedger({ extensions: [NOTE] }, { store, host: localHost() }).createRun(
    HEADER,
    [{ part: "_t24" }],
  );
  if (!writer.ok) {
    throw new Error(`header refused: ${writer.error.code}`);
  }
  say({ run: writer.value.run.run, pid: process.pid });
  await signal();
  await writer.value.lease.release();
  store.close();
  say({ released: true });
} else if (mode === "kill") {
  const tell = (o) => writeSync(1, `${JSON.stringify(o)}\n`);
  let armed = false;
  // Called before each blob and record of a transaction: point 1 is the second record, after the
  // first is written.
  const fault = (point) => {
    if (armed && point === 1) {
      tell({ faulted: point, pid: process.pid });
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
    }
  };
  const store = openSqliteStore({ scope: JSON.parse(scope), path }, { fault });
  const writer = await createLedger({ extensions: [NOTE] }, { store, host: localHost() }).createRun(
    HEADER,
    [{ part: "_t24" }],
  );
  if (!writer.ok) {
    throw new Error(`header refused: ${writer.error.code}`);
  }
  const committed = await writer.value.tryAppend([note(0, 0), note(0, 1)]);
  if (!committed.ok) {
    throw new Error(`append refused: ${committed.error.code}`);
  }
  tell({ run: writer.value.run.run, pid: process.pid, head: committed.value.head });
  armed = true;
  await writer.value.tryAppend([note(1, 0), note(1, 1), note(1, 2)]);
  tell({ unreachable: true });
} else if (mode === "copy") {
  const tell = (o) => writeSync(1, `${JSON.stringify(o)}\n`);
  let armed = false;
  const fault = (point) => {
    if (armed && point === 1) {
      tell({ faulted: point, pid: process.pid });
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
    }
  };
  const store = openSqliteStore({ scope: JSON.parse(scope), path }, { fault });
  const keystore = testKeystore();
  const ledger = createLedger({}, { store, host: localHost(), keystore });
  const writer = await ledger.createRun(HEADER, [{ part: "_t24" }], undefined, {
    task: { bytes: new TextEncoder().encode("a task to copy"), mediaType: "text/plain" },
  });
  if (!writer.ok) {
    throw new Error(`header refused: ${writer.error.code}`);
  }
  let task;
  for await (const e of ledger.reader.events(writer.value.run)) {
    task ??= e.payload.task;
  }
  const db = new DatabaseSync(path, { readOnly: true });
  tell({ blobs: db.prepare("SELECT count(*) AS n FROM blobs").get().n, pid: process.pid });
  db.close();
  armed = true;
  const governance = createGovernance(ledger, { keystore, erasureBody: () => ({ ok: false }) });
  await governance.copy(
    [task],
    { kind: "dataset", id: "ds-1" },
    { by: "p-1", purpose: "dataset_build" },
  );
  tell({ unreachable: true });
} else if (mode === "hold") {
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec("BEGIN IMMEDIATE");
  say({ held: true });
  await signal();
  db.exec("ROLLBACK");
  db.close();
  say({ released: true });
} else {
  const store = openSqliteStore({ scope: JSON.parse(scope), path });
  const writer = await createLedger({ extensions: [NOTE] }, { store }).createRun(HEADER, [
    { part: "_t24" },
  ]);
  if (!writer.ok) {
    throw new Error(`header refused: ${writer.error.code}`);
  }
  say({ ready: true, run: writer.value.run.run });
  await signal();
  const latencies = [];
  const failures = [];
  for (let g = 0; g < Number(groups); g += 1) {
    const started = performance.now();
    const r = await writer.value.tryAppend([note(g, 0), note(g, 1), note(g, 2)]);
    latencies.push(performance.now() - started);
    if (!r.ok) {
      failures.push(r.error.code);
    }
  }
  store.close();
  say({ done: true, latencies, failures });
}
lines.close();
process.exit(0);
