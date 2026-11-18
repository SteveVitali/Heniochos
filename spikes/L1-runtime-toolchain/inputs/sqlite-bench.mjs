// L1 SQLite append-heavy micro-benchmark, runtime-agnostic (Node, Bun, Deno).
// Usage: <runtime> sqlite-bench.mjs --binding node|bun --dir <tmpdir> [--sync NORMAL|FULL]
//        [--commits 2000] [--rows 50000] [--batch 500] [--lookups 5000]
// Prints one JSON line. The workload imitates a run ledger: an append-only event table with an
// integer sequence, written one event per transaction (fsync-bound) and in batches, then replayed
// per run in sequence order, probed by sequence, and projected with a GROUP BY.
import { join } from "node:path";
import { mkdirSync, statSync } from "node:fs";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1]]);
    return acc;
  }, []),
);
const binding = args.binding ?? "node";
const dir = args.dir;
const sync = (args.sync ?? "NORMAL").toUpperCase();
const COMMITS = Number(args.commits ?? 2000);
const ROWS = Number(args.rows ?? 50000);
const BATCH = Number(args.batch ?? 500);
const LOOKUPS = Number(args.lookups ?? 5000);
const RUNS = 10;
if (!dir) throw new Error("--dir required");
mkdirSync(dir, { recursive: true });
const path = join(dir, "ledger.db");

const now = () => performance.now();
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const KINDS = ["model.request", "model.response", "tool.call", "tool.result", "policy.decision", "checkpoint"];
const payload = (i) =>
  JSON.stringify({ i, step: i % 97, tokens: Math.floor(rand() * 4000), text: "x".repeat(120 + (i % 40)) });

const t0 = now();
let db, exec, prep, sqliteVersion, close;
if (binding === "bun") {
  const { Database } = await import("bun:sqlite");
  db = new Database(path, { create: true });
  exec = (s) => db.exec(s);
  prep = (s) => db.prepare(s);
  close = () => db.close();
} else {
  const { DatabaseSync } = await import("node:sqlite");
  db = new DatabaseSync(path);
  exec = (s) => db.exec(s);
  prep = (s) => db.prepare(s);
  close = () => db.close();
}
sqliteVersion = prep("select sqlite_version() as v").get().v;
exec("PRAGMA journal_mode = WAL");
exec(`PRAGMA synchronous = ${sync}`);
exec(
  "CREATE TABLE events (seq INTEGER PRIMARY KEY, run_id TEXT NOT NULL, kind TEXT NOT NULL, ts INTEGER NOT NULL, payload TEXT NOT NULL)",
);
exec("CREATE INDEX events_run ON events (run_id, seq)");
const tOpen = now() - t0;

const ins = prep("INSERT INTO events (run_id, kind, ts, payload) VALUES (?, ?, ?, ?)");
let i = 0;

// Phase A: one event per transaction (autocommit), the durable-append case.
let t = now();
for (let k = 0; k < COMMITS; k++, i++) ins.run(`run-${i % RUNS}`, KINDS[i % KINDS.length], 1_700_000_000_000 + i, payload(i));
const tA = now() - t;

// Phase B: batched appends inside explicit transactions.
t = now();
for (let b = 0; b < ROWS / BATCH; b++) {
  exec("BEGIN");
  for (let k = 0; k < BATCH; k++, i++) ins.run(`run-${i % RUNS}`, KINDS[i % KINDS.length], 1_700_000_000_000 + i, payload(i));
  exec("COMMIT");
}
const tB = now() - t;
const total = i;

// Phase C: replay every run in sequence order.
const replay = prep("SELECT seq, kind, ts, payload FROM events WHERE run_id = ? ORDER BY seq");
t = now();
let replayed = 0;
for (let r = 0; r < RUNS; r++) replayed += replay.all(`run-${r}`).length;
const tC = now() - t;

// Phase D: point lookups by sequence number.
const byseq = prep("SELECT payload FROM events WHERE seq = ?");
t = now();
let hits = 0;
for (let k = 0; k < LOOKUPS; k++) if (byseq.get(1 + Math.floor(rand() * total))) hits++;
const tD = now() - t;

// Phase E: a projection (counts per kind).
t = now();
const proj = prep("SELECT kind, count(*) AS n, max(ts) AS last FROM events GROUP BY kind").all();
const tE = now() - t;
close();
const size = statSync(path).size;

console.log(
  JSON.stringify({
    binding,
    sqliteVersion,
    sync,
    open_ms: +tOpen.toFixed(3),
    single_commit_rows: COMMITS,
    single_commit_ms: +tA.toFixed(3),
    single_commit_rows_per_s: Math.round(COMMITS / (tA / 1000)),
    batched_rows: ROWS,
    batched_ms: +tB.toFixed(3),
    batched_rows_per_s: Math.round(ROWS / (tB / 1000)),
    replay_rows: replayed,
    replay_ms: +tC.toFixed(3),
    replay_rows_per_s: Math.round(replayed / (tC / 1000)),
    lookups: LOOKUPS,
    lookup_hits: hits,
    lookup_ms: +tD.toFixed(3),
    lookups_per_s: Math.round(LOOKUPS / (tD / 1000)),
    projection_ms: +tE.toFixed(3),
    projection_groups: proj.length,
    db_bytes: size,
  }),
);
