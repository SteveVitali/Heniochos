// T24 AC5's child process: one local writer of a SQLite store, or a holder of its write lock. It speaks
// JSON lines on stdout and waits for one line on stdin before it writes (`write`) or releases (`hold`),
// so the parent starts every writer at once and decides when the lock is let go. T25's `lease` mode
// creates a run under this host's lease and holds it until a line arrives, then releases it; the
// parent may instead kill it. Synthetic values only.
//   node writer.child.mjs write <path> <scope-json> <groups>
//   node writer.child.mjs hold <path>
//   node writer.child.mjs lease <path> <scope-json>
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import { createLedger } from "@heniochos/ledger";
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
