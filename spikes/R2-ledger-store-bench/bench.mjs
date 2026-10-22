// THROWAWAY R2 spike: one condition x one replicate per process. Prints one JSON line on stdout.
//   node bench.mjs --cond '<json>' --rep N --workload inputs/workload.json [--worker i --start-ms T] [--checks]
import { readFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import pg from "pg";
import { makeRun, KIND_IDS } from "./lib/workload.mjs";
import { Encoder } from "./lib/encode.mjs";
import { canon, chainHash, open as unseal, hmac, quantiles, uuidv7 } from "./lib/canon.mjs";
import { SqliteStore, Superseded, Conflict } from "./lib/store-sqlite.mjs";
import { PgStore } from "./lib/store-pg.mjs";
import { JsonlStore } from "./lib/store-jsonl.mjs";

pg.types.setTypeParser(20, (v) => Number(v)); // int8 -> number (all values < 2^53)
const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i < 0 ? d : process.argv[i + 1] ?? true;
};
const C = JSON.parse(arg("cond"));
const REP = Number(arg("rep", 1));
const P = JSON.parse(readFileSync(arg("workload"), "utf8"));
const WORKER = arg("worker", null);
const CHECKS = process.argv.includes("--checks");
const DATA = arg("data");
const now = () => performance.now();
const wall = () => performance.timeOrigin + performance.now();
const KIND_NAMES = Object.fromEntries(Object.entries(KIND_IDS).map(([k, v]) => [v, k]));
const PG_CONN = { host: "127.0.0.1", port: Number(process.env.R2_PG_PORT ?? 55432), user: "bench", database: "ledger" };

function makeStore(create) {
  const dir = join(DATA, C.id, `rep${REP}`);
  if (create) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
  }
  if (C.store === "sqlite") return new SqliteStore(join(dir, "ledger.db"), { sync: C.sync ?? "FULL", layout: C.layout }).open(create);
  if (C.store === "pg") return new PgStore(PG_CONN, { syncCommit: C.syncCommit ?? "on", layout: C.layout, schema: `r2_${C.id.replace(/[^a-z0-9]/gi, "_").toLowerCase()}` }).open(create);
  return new JsonlStore(dir, { blobs: C.blobs ?? "pack" }).open(create);
}
const call = async (v) => (v && typeof v.then === "function" ? await v : v);

function runCtx(runKey) {
  return { runId: uuidv7(), runKey, conversationId: uuidv7(), fence: 1, dek: randomBytes(32), mac: randomBytes(32), principal: "principal-0001" };
}
function encCfg() {
  return { layout: C.layout, content: C.content, request: C.request, enc: !!C.enc, chain: !!C.chain, inlineCap: P.inlineCapBytes };
}
function groupsOf(run) {
  return C.commit === "event" ? run.groups.flatMap((g) => g.map((e) => [e])) : run.groups;
}

async function writeRun(store, runKey, runIndex, timed) {
  const ctx = runCtx(runKey);
  await call(store.createRun({ ...ctx, consts: { principal: ctx.principal, participantClass: "native", experiment: null } }));
  const run = makeRun(P, runIndex, { directiveEvents: !!C.directiveEvents });
  const enc = new Encoder(encCfg(), ctx);
  const groups = groupsOf(run);
  const lat = [];
  const prep = [];
  let events = 0;
  const t0 = now();
  const w0 = wall();
  if (timed) {
    for (const grp of groups) {
      const a = now();
      const g = enc.encodeGroup(grp);
      const b = now();
      await call(store.append(runKey, ctx.fence, g));
      enc.committed(g);
      const c = now();
      prep.push((b - a) * 1000);
      lat.push((c - a) * 1000);
      events += g.rows.length;
    }
  } else {
    const encoded = groups.map((grp) => enc.encodeGroup(grp));
    for (let i = 0; i < encoded.length; i += 200) {
      const chunk = encoded.slice(i, i + 200);
      await call(store.bulk(runKey, ctx.fence, chunk));
      chunk.forEach((g) => enc.committed(g));
    }
    events = encoded.reduce((a, g) => a + g.rows.length, 0);
  }
  const ms = now() - t0;
  return { ctx, run, enc, lat, prep, events, commits: groups.length, ms, w0, w1: wall() };
}

function decode(row) {
  if (C.layout === "norm") return { seq: row.seq, kind: KIND_NAMES[row.kind], body: JSON.parse(row.body) };
  if (C.layout === "full") {
    const env = JSON.parse(row.env);
    return { seq: row.seq, kind: env.kind, body: JSON.parse(row.body) };
  }
  return { seq: row.seq, kind: row.kind, body: JSON.parse(row.payload) };
}
function fold(rows) {
  const s = { status: "created", steps: 0, effects: 0, tokens: 0, cost: 0, lastSeq: 0, directives: [] };
  for (const r of rows) {
    const e = decode(r);
    s.lastSeq = e.seq;
    if (e.kind.startsWith("ledger.run.")) s.status = e.kind.slice(11);
    else if (e.kind === "ledger.step.closed") s.steps++;
    else if (e.kind === "effects.effect.settled") s.effects++;
    else if (e.kind === "model.call.completed") {
      s.tokens += e.body.usage.input.total.value + e.body.usage.output.total.value;
      s.cost += e.body.cost.effective.amount;
    }
    if (e.body.directive) s.directives.push(e.body.directive);
  }
  return s;
}
function refsIn(v, out = []) {
  if (Array.isArray(v)) v.forEach((x) => refsIn(x, out));
  else if (v && typeof v === "object") {
    if (typeof v.d === "string" && typeof v.n === "number") out.push(v);
    else Object.values(v).forEach((x) => refsIn(x, out));
  }
  return out;
}
function rowForHash(row) {
  const o = { ...row };
  delete o.hash;
  delete o.run_key;
  delete o.run_id;
  for (const k of Object.keys(o)) if (o[k] === undefined) o[k] = null;
  return o;
}
function verifyChain(runId, rows) {
  let prev = null;
  for (const row of rows) {
    const h = chainHash(prev, canon({ run: runId, ...rowForHash(row) }));
    if (!row.hash || Buffer.compare(h, Buffer.from(row.hash)) !== 0) return { ok: false, firstBad: row.seq };
    prev = h;
  }
  return { ok: true, n: rows.length };
}
const keyCache = new Map();
async function readContent(store, ref) {
  const b = await call(store.getBlob(ref.d));
  if (!b) return { state: "missing" };
  if (!b.enc) return { state: "ok", bytes: Buffer.from(b.data) };
  let k = keyCache.get(b.scope);
  if (!k) {
    k = await call(store.key(b.scope));
    keyCache.set(b.scope, k);
  }
  if (!k || !k.dek) return { state: "erased" };
  const plain = unseal(Buffer.from(k.dek), Buffer.from(b.data));
  if ("hmac-sha256:" + hmac(Buffer.from(k.mac), plain) !== ref.d) return { state: "corrupt" };
  return { state: "ok", bytes: plain };
}
async function rebuildRequest(store, ref) {
  const m = await readContent(store, ref);
  if (m.state !== "ok") return m;
  const man = JSON.parse(m.bytes.toString("utf8"));
  const parts = [];
  for (const [d, n] of man.chunks) {
    const c = await readContent(store, { d, n });
    if (c.state !== "ok") return c;
    parts.push(c.bytes);
  }
  return { state: "ok", bytes: Buffer.concat(parts) };
}

async function timeEach(n, fn) {
  const xs = [];
  for (let i = 0; i < n; i++) {
    const a = now();
    await fn(i);
    xs.push((now() - a) * 1000);
  }
  return quantiles(xs);
}

async function main() {
  const DATA_OK = DATA ?? "/tmp";
  // ---- concurrent worker: write one run, report latencies and wall-clock window
  if (WORKER != null) {
    const store = await call(makeStore(false));
    const startAt = Number(arg("start-ms"));
    while (wall() < startAt) await new Promise((r) => setTimeout(r, 1));
    const w = await writeRun(store, Number(WORKER) + 1, Number(WORKER), true);
    await call(store.close());
    console.log(JSON.stringify({ worker: Number(WORKER), events: w.events, commits: w.commits, ms: w.ms, w0: w.w0, w1: w.w1, lat_us: w.lat }));
    return;
  }
  const store = await call(makeStore(true));
  const settings = await call(store.settings());
  if (C.conc && C.conc > 1) {
    // setup only: schema created; workers write
    await call(store.close());
    console.log(JSON.stringify({ setup: true, settings }));
    return;
  }
  if (CHECKS) return checks(store, settings);

  // ---- timed write of one 200-step run
  const w = await writeRun(store, 1, 0, true);
  // ---- untimed bulk load of further runs (batched transactions)
  const tb = now();
  let bulkEvents = 0;
  for (let i = 1; i <= (C.bulkRuns ?? P.bulkRuns); i++) bulkEvents += (await writeRun(store, i + 1, i, false)).events;
  const bulkMs = now() - tb;

  // ---- reads
  const runKey = 1;
  const replays = [];
  let rows;
  for (let i = 0; i < 5; i++) {
    const a = now();
    rows = await call(store.readRun(runKey));
    fold(rows);
    replays.push((now() - a) * 1000);
  }
  const replay = quantiles(replays);
  const head = rows.length;
  const tail = await timeEach(200, () => call(store.tail(runKey, head - 20)));
  let rs = 12345;
  const rnd = (n) => 1 + ((rs = (rs * 1103515245 + 12345) & 0x7fffffff) % n);
  const lookup = await timeEach(2000, () => call(store.lookup(runKey, rnd(head))));
  const decoded = rows.map(decode);
  const refs = decoded.flatMap((e) => refsIn(e.body)).filter((r) => r.e !== "manifest");
  const blobStates = {};
  const blobRead = refs.length
    ? await timeEach(Math.min(500, refs.length * 4), async (i) => {
        const r = await readContent(store, refs[rnd(refs.length) - 1]);
        blobStates[r.state] = (blobStates[r.state] ?? 0) + 1;
      })
    : null;
  const manifests = decoded.flatMap((e) => refsIn(e.body)).filter((r) => r.e === "manifest");
  const reqStates = {};
  const reqRebuild = manifests.length
    ? await timeEach(20, async () => {
        const r = await rebuildRequest(store, manifests[rnd(manifests.length) - 1]);
        reqStates[r.state] = (reqStates[r.state] ?? 0) + 1;
      })
    : null;
  let chain = null;
  if (C.chain && C.store !== "jsonl") {
    const a = now();
    const v = verifyChain(w.ctx.runId, rows);
    chain = { ...v, ms: +(now() - a).toFixed(3) };
  }
  // projection rebuild (P-search) over every run in the store
  const nRuns = 1 + (C.bulkRuns ?? P.bulkRuns);
  const ap = now();
  const proj = [];
  let projEvents = 0;
  for (let k = 1; k <= nRuns; k++) {
    const rr = await call(store.readRun(k));
    projEvents += rr.length;
    const f = fold(rr);
    proj.push({ runKey: k, status: f.status, steps: f.steps, effects: f.effects, tokens: f.tokens, cost: f.cost, lastSeq: f.lastSeq });
  }
  await call(store.upsertSearch(proj));
  const projMs = now() - ap;
  const sizes = await call(store.sizes());
  await call(store.close());

  const kinds = w.enc.stats.kinds;
  const out = {
    cond: C.id,
    rep: REP,
    node: process.version,
    settings,
    write: {
      events: w.events,
      commits: w.commits,
      ms: +w.ms.toFixed(1),
      events_per_s: Math.round(w.events / (w.ms / 1000)),
      commits_per_s: Math.round(w.commits / (w.ms / 1000)),
      commit_us: quantiles(w.lat),
      prep_us: quantiles(w.prep),
      per_event_us_mean: +((w.ms * 1000) / w.events).toFixed(1),
      row_bytes_total: w.enc.stats.rowBytes,
      row_bytes_per_event: +(w.enc.stats.rowBytes / w.events).toFixed(1),
      blobs_sent: w.enc.stats.blobsSent,
      blob_bytes_plain: w.enc.stats.blobBytesPlain,
      blob_bytes_stored: w.enc.stats.blobBytesStored,
      steps: P.steps,
      effects: w.run.effects,
    },
    kinds,
    bulk: { runs: C.bulkRuns ?? P.bulkRuns, events: bulkEvents, ms: +bulkMs.toFixed(1), events_per_s: Math.round(bulkEvents / (bulkMs / 1000)) },
    read: { replay_us: replay, replay_events: head, replay_events_per_s: Math.round(head / (replay.p50 / 1e6)), tail_us: tail, lookup_us: lookup, blob_us: blobRead, blob_states: blobStates, request_rebuild_us: reqRebuild, request_states: reqStates, chain, projection: { runs: nRuns, events: projEvents, ms: +projMs.toFixed(1) } },
    sizes,
  };
  console.log(JSON.stringify(out));
}

async function checks(store, settings) {
  const res = { cond: C.id, checks: true, node: process.version, settings, results: {} };
  const R = res.results;
  // a short run: header + 20 steps
  const P2 = { ...P, steps: 20 };
  const ctx = runCtx(1);
  await call(store.createRun({ ...ctx, consts: {} }));
  const run = makeRun(P2, 0, { directiveEvents: !!C.directiveEvents });
  const enc = new Encoder(encCfg(), ctx);
  const groups = groupsOf(run);
  const half = Math.floor(groups.length / 2);
  const ap = async (e, fence, g, o) => {
    await call(store.append(1, fence, g, o));
    e.committed(g);
  };
  for (const grp of groups.slice(0, half)) await ap(enc, 1, enc.encodeGroup(grp));
  // 1. dense positions survive a failed append (rollback allocates nothing)
  const gFail = enc.encodeGroup(groups[half]);
  let failed = false;
  try {
    await ap(enc, 1, gFail, { failAfterInsert: true });
  } catch {
    failed = true;
  }
  await ap(enc, 1, gFail);
  let rows = await call(store.readRun(1));
  R.dense_after_failed_append = { injected_failure: failed, gapless: rows.every((r, i) => r.seq === i + 1), n: rows.length };
  // 2. intent uniqueness per (run, correlation id)
  const firstIntent = groups.slice(0, half + 1).flat().find((e) => e.kind === "effects.effect.intended");
  let dupErr = null;
  const beforeDup = rows.length;
  if (firstIntent) {
    const g = enc.encodeGroup([firstIntent]);
    try {
      await ap(enc, 1, g);
    } catch (e) {
      dupErr = e.code ?? e.message.slice(0, 60);
    }
    enc.head = g.expectedHead; // writer discards the refused group
    enc.headHash = (await call(store.head(1))).headHash;
  }
  rows = await call(store.readRun(1));
  R.intent_unique = { refused: !!dupErr, error: dupErr, rows_unchanged: rows.length === beforeDup };
  // 3. fence: a takeover raises the fence; the old writer is refused and writes nothing
  await call(store.setFence(1, 2));
  const gOld = enc.encodeGroup(groups[half + 1]);
  let sup = null;
  try {
    await ap(enc, 1, gOld);
  } catch (e) {
    sup = e instanceof Superseded ? "Superseded" : e.constructor.name;
  }
  const afterSup = (await call(store.readRun(1))).length;
  const h = await call(store.head(1));
  const encB = new Encoder(encCfg(), { ...ctx, fence: 2 });
  encB.head = h.head;
  encB.headHash = h.headHash ? Buffer.from(h.headHash) : null;
  encB.stored = new Set(enc.stored); // only digests confirmed by committed appends carry over
  for (const grp of groups.slice(half + 1)) await ap(encB, 2, encB.encodeGroup(grp));
  rows = await call(store.readRun(1));
  R.fence = { old_writer: sup, rows_unchanged_on_refusal: afterSup === beforeDup, new_writer_appended: rows.length > afterSup, gapless: rows.every((r, i) => r.seq === i + 1) };
  // 4. hash chain verifies, then detects a tampered body at the right position
  if (C.chain) {
    const ok = verifyChain(ctx.runId, rows);
    await call(store.tamper(1, 7));
    const bad = verifyChain(ctx.runId, await call(store.readRun(1)));
    R.chain = { verifies: ok.ok, after_tamper: bad.ok, first_bad_seq: bad.firstBad };
    // restore for the erasure check: tampered row stays; the erasure check verifies against seq < 7 only
  }
  // 5. directive-in-payload suffices for a replay check: recorded directives equal the regenerated ones
  const recorded = [];
  for (const r of rows) {
    const e = decode(r);
    if (e.body.directive) recorded.push(e.body.directive);
  }
  const expected = makeRun(P2, 0, { directiveEvents: !!C.directiveEvents }).directives;
  const same = recorded.length === expected.length && recorded.every((d, i) => canon(d) === canon(expected[i]));
  const mutated = recorded.map((d, i) => (i === 5 ? { ...d, purpose: "plan" } : d));
  const firstDiff = mutated.findIndex((d, i) => canon(d) !== canon(expected[i]));
  R.directive_replay = { recorded: recorded.length, expected: expected.length, all_match: same, mutation_detected_at: firstDiff };
  // 6. crypto-erasure: destroy the conversation key; content reads become 'erased'; metadata still folds
  if (C.enc) {
    const refs = rows.map(decode).flatMap((e) => refsIn(e.body)).filter((r) => r.d.startsWith("hmac-"));
    const before = await readContent(store, refs[0]);
    const a = now();
    await call(store.destroyKey(ctx.conversationId));
    const eraseUs = (now() - a) * 1000;
    keyCache.clear();
    const states = {};
    for (const r of refs) {
      const s = (await readContent(store, r)).state;
      states[s] = (states[s] ?? 0) + 1;
    }
    const f = fold(rows);
    const chainPrefix = C.chain ? verifyChain(ctx.runId, rows.filter((r) => r.seq < 7)).ok : null;
    R.erasure = { before: before.state, after: states, erase_us: +eraseUs.toFixed(1), metadata_fold_ok: f.status === "completed" && f.steps === 20, chain_prefix_verifies: chainPrefix };
  }
  await call(store.close());
  console.log(JSON.stringify(res));
}

main().catch((e) => {
  console.error(e.stack || String(e));
  process.exit(1);
});
