// THROWAWAY R4 spike: one resume in a fresh process. Opens the store read-only, picks the newest
// valid snapshot at or before the crash position for the requested (shape, cadence) policy, verifies
// it (format, fold implementation digest, anchor hash against the event row, state digest), then
// reads the suffix, verifies its chain links from the anchor and folds it. Prints one JSON line.
import { performance } from "node:perf_hooks";
import { openStore } from "./lib/store.mjs";
import { emptyState, apply, stateDigest, link, FOLD_FORMAT, FOLD_IMPL } from "./lib/fold.mjs";
import { sha256hex } from "./lib/canon.mjs";

const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i < 0 ? d : process.argv[i + 1];
};
const dbPath = arg("db");
const shape = arg("shape", "bounded");
const policy = arg("policy", shape); // snapshot rows may be stored under a test policy name (mechanism checks)
const cadence = Number(arg("cadence", "0"));
const pos = Number(arg("pos"));
const expect = arg("expect", "");

const t0 = performance.now();
const db = openStore(dbPath, { readOnly: true });
const kinds = new Map(db.prepare("SELECT id, kind FROM kinds").all().map((r) => [r.id, r.kind]));
const t1 = performance.now();

let state = null, from = 0, prev = "genesis", rejected = 0, snapBytes = 0;
if (cadence > 0) {
  const cand = db.prepare("SELECT seq, format, fold_impl, anchor_hash, digest, bytes, state FROM snapshots WHERE run_key = 1 AND shape = ? AND cadence = ? AND seq <= ? ORDER BY seq DESC");
  const pointHash = db.prepare("SELECT hash FROM events WHERE run_key = 1 AND seq = ?");
  for (const sn of cand.iterate(policy, cadence, pos)) {
    const ok = sn.format === FOLD_FORMAT && sn.fold_impl === FOLD_IMPL && pointHash.get(sn.seq)?.hash === sn.anchor_hash && "sha256:" + sha256hex(sn.state) === sn.digest;
    if (!ok) { rejected++; continue; }
    state = JSON.parse(sn.state);
    from = sn.seq;
    prev = sn.anchor_hash;
    snapBytes = sn.bytes;
    break;
  }
}
if (!state) state = emptyState(shape);
const t2 = performance.now();

const rows = db.prepare("SELECT seq, kind, fence, turn, step, effect, corr, body, hash FROM events WHERE run_key = 1 AND seq > ? AND seq <= ? ORDER BY seq");
let n = 0, chainOk = true;
for (const e of rows.iterate(from, pos)) {
  const scope = {};
  if (e.turn !== null) scope.turn = e.turn;
  if (e.step !== null) scope.step = e.step;
  if (e.effect !== null) scope.effect = e.effect;
  const kind = kinds.get(e.kind);
  const h = link(prev, e.seq, kind, e.fence, scope, e.corr, e.body);
  if (h !== e.hash) { chainOk = false; break; }
  prev = h;
  apply(state, e.seq, kind, scope, JSON.parse(e.body));
  n++;
}
const t3 = performance.now();
const digest = stateDigest(state);
const t4 = performance.now();
db.close();
process.stdout.write(JSON.stringify({
  openMs: +(t1 - t0).toFixed(3), snapshotMs: +(t2 - t1).toFixed(3), suffixMs: +(t3 - t2).toFixed(3), totalMs: +(t3 - t0).toFixed(3),
  digestMs: +(t4 - t3).toFixed(3), snapSeq: from, snapBytes, suffixEvents: n, rejected, chainOk, digestOk: digest === expect, rss: process.memoryUsage().rss,
}) + "\n");
