// THROWAWAY R4 spike entry point (OBS-R1-004): build one synthetic run per length into a fresh
// node:sqlite store, writing P-replay snapshots for every (shape, cadence) policy while folding,
// then measure resume in fresh child processes for full replay and each policy at two crash
// positions, with warm-ups discarded and counted. Writes raw JSONL and a summary to out/.
// Usage: node run.mjs [--reps 7] [--warmups 2] [--steps 500,2000,4000]
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, statSync, appendFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { openStore } from "./lib/store.mjs";
import { makeRun } from "./lib/workload.mjs";
import { emptyState, apply, stateDigest, link, FOLD_FORMAT, FOLD_IMPL } from "./lib/fold.mjs";
import { canon, sha256hex } from "./lib/canon.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(readFileSync(join(here, "inputs/workload.json"), "utf8"));
const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i < 0 ? d : process.argv[i + 1];
};
const REPS = Number(arg("reps", P.reps));
const WARM = Number(arg("warmups", P.warmups));
const STEPS = arg("steps", P.stepsList.join(",")).split(",").map(Number);
const out = join(here, "out");
mkdirSync(out, { recursive: true });
const stamp = new Date().toISOString().replace(/\.\d+Z$/, "Z");
const rawPath = join(out, `raw-${stamp}.jsonl`);
const env = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "" }; // explicit allowlist (CONVENTIONS §9.3)

function build(steps) {
  const dbPath = join(out, `ledger-${steps}.sqlite`);
  for (const f of [dbPath, dbPath + "-wal", dbPath + "-shm"]) if (existsSync(f)) rmSync(f);
  const db = openStore(dbPath, { synchronous: "OFF" }); // write latency is R2's measurement (R2 F4); resume reads are unaffected
  const run = makeRun(P, steps);
  const kindIds = new Map();
  const insKind = db.prepare("INSERT INTO kinds(id, kind) VALUES (?, ?)");
  const kid = (k) => {
    if (!kindIds.has(k)) { kindIds.set(k, kindIds.size + 1); insKind.run(kindIds.size, k); }
    return kindIds.get(k);
  };
  db.prepare("INSERT INTO runs(run_key, run_id, head, head_hash, fence) VALUES (1, ?, 0, 'genesis', 1)").run("0190f0c2-0000-7000-8000-" + String(steps).padStart(12, "0"));
  const insEv = db.prepare("INSERT INTO events(run_key, seq, kind, sv, at, fence, turn, step, effect, corr, body, hash) VALUES (1, ?, ?, 1, ?, 1, ?, ?, ?, ?, ?, ?)");
  const casHead = db.prepare("UPDATE runs SET head = ?, head_hash = ? WHERE run_key = 1 AND fence = 1 AND head = ?");
  const insSnap = db.prepare("INSERT INTO snapshots(run_key, shape, cadence, seq, format, fold_impl, anchor_hash, digest, bytes, state) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const states = Object.fromEntries(P.shapes.map((s) => [s, emptyState(s)]));
  const snapCost = Object.fromEntries(P.shapes.map((s) => [s, []]));
  const posWorst = run.stepEnd[steps - 1], posEnd = run.stepEnd[steps];
  const expected = {};
  let seq = 0, prev = "genesis", stepDone = 0, eventBytes = 0;
  const tb = performance.now();
  for (const g of run.groups) {
    db.exec("BEGIN IMMEDIATE");
    const head0 = seq;
    for (const e of g) {
      seq++;
      const bodyText = canon(e.body);
      const h = link(prev, seq, e.kind, 1, e.scope, e.corr, bodyText);
      insEv.run(seq, kid(e.kind), 1760000000000 + seq, e.scope.turn ?? null, e.scope.step ?? null, e.scope.effect ?? null, e.corr ?? null, bodyText, h);
      eventBytes += Buffer.byteLength(bodyText) + 64 + (e.corr ? e.corr.length : 0) + 8 * 9; // body + hash + corr + nine fixed columns
      prev = h;
      for (const s of P.shapes) apply(states[s], seq, e.kind, e.scope, e.body);
    }
    if (casHead.run(seq, prev, head0).changes !== 1) throw new Error("CAS failed");
    db.exec("COMMIT");
    // Snapshot at the end of every K-th step (after its tool settles), for every policy.
    while (stepDone + 1 <= steps && seq === run.stepEnd[stepDone + 1]) {
      stepDone++;
      for (const K of P.cadences) {
        if (stepDone % K !== 0) continue;
        for (const s of P.shapes) {
          const t0 = performance.now();
          const text = JSON.stringify(states[s]);
          const digest = "sha256:" + sha256hex(text);
          insSnap.run(s, K, seq, FOLD_FORMAT, FOLD_IMPL, prev, digest, Buffer.byteLength(text), text);
          snapCost[s].push({ K, step: stepDone, ms: performance.now() - t0, bytes: Buffer.byteLength(text) });
        }
      }
      if (seq === posWorst || seq === posEnd) for (const s of P.shapes) expected[`${s}@${seq}`] = stateDigest(states[s]);
    }
  }
  const buildMs = performance.now() - tb;
  db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  const storage = [];
  for (const s of P.shapes) for (const K of P.cadences) {
    const r = db.prepare("SELECT COUNT(*) c, COALESCE(SUM(bytes),0) b, COALESCE(MAX(bytes),0) m FROM snapshots WHERE shape = ? AND cadence = ?").get(s, K);
    const last2 = db.prepare("SELECT COALESCE(SUM(bytes),0) b FROM (SELECT bytes FROM snapshots WHERE shape = ? AND cadence = ? ORDER BY seq DESC LIMIT 2)").get(s, K);
    storage.push({ steps, shape: s, K, snapshots: r.c, bytesKeepAll: r.b, bytesKeepLast2: last2.b, largest: r.m });
  }
  // Mechanism-check fixtures (n = smallest length only): a snapshot set whose newest row has a
  // wrong anchor hash, and a set written by a different fold implementation.
  if (steps === STEPS[0]) {
    const rows = db.prepare("SELECT * FROM snapshots WHERE shape = 'bounded' AND cadence = 10 AND seq <= ? ORDER BY seq").all(posWorst);
    for (const [i, r] of rows.entries()) {
      const bad = i === rows.length - 1;
      insSnap.run("check-anchor", 10, r.seq, r.format, r.fold_impl, bad ? "0".repeat(64) : r.anchor_hash, r.digest, r.bytes, r.state);
      insSnap.run("check-impl", 10, r.seq, r.format, "sha256:" + "f".repeat(64), r.anchor_hash, r.digest, r.bytes, r.state);
    }
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  }
  db.close();
  const fileBytes = statSync(dbPath).size;
  return { dbPath, steps, events: seq, eventBytes, buildMs, posWorst, posEnd, expected, snapCost, storage, fileBytes, effects: run.effects };
}

function resumeOnce(b, shape, policy, K, pos) {
  const r = spawnSync(process.execPath, ["--no-warnings", join(here, "resume.mjs"), "--db", b.dbPath, "--shape", shape, "--policy", policy, "--cadence", String(K), "--pos", String(pos), "--expect", b.expected[`${shape}@${pos}`]], { env, encoding: "utf8" });
  if (r.status !== 0) throw new Error("resume failed: " + r.stderr);
  return JSON.parse(r.stdout.trim());
}

const builds = [];
const host = { node: process.version, sqlite: process.versions.sqlite, platform: process.platform, arch: process.arch, foldImpl: FOLD_IMPL };
appendFileSync(rawPath, JSON.stringify({ type: "env", stamp, host, P: { ...P, reps: REPS, warmups: WARM, steps: STEPS } }) + "\n");
for (const steps of STEPS) {
  const b = build(steps);
  builds.push(b);
  appendFileSync(rawPath, JSON.stringify({ type: "build", steps, events: b.events, eventBytes: b.eventBytes, fileBytes: b.fileBytes, buildMs: b.buildMs, effects: b.effects, posWorst: b.posWorst, posEnd: b.posEnd, storage: b.storage, snapCost: b.snapCost }) + "\n");
  const conds = [{ shape: "bounded", policy: "bounded", K: 0 }];
  for (const s of P.shapes) for (const K of P.cadences) conds.push({ shape: s, policy: s, K });
  if (steps === STEPS[0]) conds.push({ shape: "bounded", policy: "check-anchor", K: 10 }, { shape: "bounded", policy: "check-impl", K: 10 });
  for (const c of conds) for (const [where, pos] of [["worst", b.posWorst], ["end", b.posEnd]]) {
    for (let i = 0; i < WARM + REPS; i++) {
      const m = resumeOnce(b, c.shape, c.policy, c.K, pos);
      appendFileSync(rawPath, JSON.stringify({ type: "resume", steps, shape: c.shape, policy: c.policy, K: c.K, where, pos, rep: i - WARM, warmup: i < WARM, ...m }) + "\n");
    }
  }
}

// Summary: medians and max over the measured repetitions per condition.
const lines = readFileSync(rawPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const groups = new Map();
for (const l of lines) if (l.type === "resume" && !l.warmup) {
  const k = [l.steps, l.policy, l.K, l.where].join("|");
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(l);
}
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const summary = [];
for (const [k, ls] of groups) {
  const [steps, policy, K, where] = k.split("|");
  const t = ls.map((l) => l.totalMs);
  summary.push({ steps: +steps, policy, K: +K, where, n: ls.length, medianMs: +q(t, 0.5).toFixed(2), meanMs: +mean(t).toFixed(2), sdMs: +sd(t).toFixed(2), minMs: +Math.min(...t).toFixed(2), maxMs: +Math.max(...t).toFixed(2), q1: +q(t, 0.25).toFixed(2), q3: +q(t, 0.75).toFixed(2), snapshotMsMedian: +q(ls.map((l) => l.snapshotMs), 0.5).toFixed(2), suffixEvents: ls[0].suffixEvents, snapSeq: ls[0].snapSeq, snapBytes: ls[0].snapBytes, rejected: ls[0].rejected, allDigestOk: ls.every((l) => l.digestOk), allChainOk: ls.every((l) => l.chainOk), warmupsDiscarded: lines.filter((l) => l.type === "resume" && l.warmup && [l.steps, l.policy, l.K, l.where].join("|") === k).length });
}
const snapCostSummary = [];
for (const b of builds) for (const s of P.shapes) for (const K of P.cadences) {
  const xs = b.snapCost[s].filter((x) => x.K === K);
  if (!xs.length) { snapCostSummary.push({ steps: b.steps, shape: s, K, count: 0 }); continue; }
  const ms = xs.map((x) => x.ms);
  snapCostSummary.push({ steps: b.steps, shape: s, K, count: xs.length, medianMs: +q(ms, 0.5).toFixed(3), maxMs: +Math.max(...ms).toFixed(3), totalMs: +ms.reduce((a, c) => a + c, 0).toFixed(2), perStepMs: +(ms.reduce((a, c) => a + c, 0) / b.steps).toFixed(4) });
}
const res = { stamp, host, raw: rawPath.split("/").pop(), rawSha256: sha256hex(readFileSync(rawPath)), builds: builds.map(({ snapCost, expected, ...x }) => x), summary, snapCost: snapCostSummary };
writeFileSync(join(out, `summary-${stamp}.json`), JSON.stringify(res, null, 2));
console.log(JSON.stringify({ raw: res.raw, rawSha256: res.rawSha256, summary: res.summary.length }));
