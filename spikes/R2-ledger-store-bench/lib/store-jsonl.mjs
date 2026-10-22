// THROWAWAY R2 spike: file arm. One directory per run: events.jsonl (one JSON row per line) and either an
// append-only blobs.pack (blobs = 'pack') or one content-addressed file per blob (blobs = 'files', written
// tmp + fsync + rename + directory fsync). fdatasync per commit group. The fence is a value checked in
// process only (no atomic cross-process fence), as in the transcript-file systems R1 read.
import { openSync, writeSync, readSync, fdatasyncSync, fsyncSync, closeSync, mkdirSync, readFileSync, renameSync, existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Superseded, Conflict } from "./store-sqlite.mjs";

const b64 = (v) => (v instanceof Uint8Array ? { $b: Buffer.from(v).toString("base64") } : v);
const unb64 = (v) => (v && typeof v === "object" && v.$b ? Buffer.from(v.$b, "base64") : v);

export class JsonlStore {
  constructor(dir, { blobs = "pack" } = {}) {
    this.dir = dir;
    this.blobMode = blobs;
    this.runs = new Map();
    this.blobIndex = new Map();
  }
  open() {
    mkdirSync(this.dir, { recursive: true });
    if (this.blobMode === "files") mkdirSync(join(this.dir, "blobs"), { recursive: true });
    return this;
  }
  settings() {
    return { engine: "jsonl", sync: "fdatasync per commit group (events file and blob pack); files mode: fsync file + rename + fsync dir", blobs: this.blobMode };
  }
  createRun(r) {
    const d = join(this.dir, String(r.runKey));
    mkdirSync(d, { recursive: true });
    const ev = openSync(join(d, "events.jsonl"), "a");
    const pack = this.blobMode === "pack" ? openSync(join(d, "blobs.pack"), "a") : null;
    this.runs.set(r.runKey, { d, ev, pack, packOff: 0, fence: r.fence, head: 0, offsets: [], runId: r.runId, key: { dek: r.dek, mac: r.mac } });
    const dfd = openSync(this.dir, "r");
    fsyncSync(dfd);
    closeSync(dfd);
  }
  setRunId() {}
  _write(runKey, fence, g) {
    const R = this.runs.get(runKey);
    if (R.fence !== fence) throw new Superseded("fence");
    if (R.head !== g.expectedHead) throw new Conflict("head");
    let wroteBlob = false;
    for (const b of g.blobs) {
      if (this.blobIndex.has(b.digest)) continue;
      if (this.blobMode === "pack") {
        const hdr = Buffer.from(JSON.stringify({ d: b.digest, s: b.scope, n: b.size, e: b.enc, len: b.data.length }) + "\n");
        writeSync(R.pack, hdr);
        writeSync(R.pack, b.data);
        this.blobIndex.set(b.digest, { runKey, off: R.packOff + hdr.length, len: b.data.length, enc: b.enc, scope: b.scope });
        R.packOff += hdr.length + b.data.length;
        wroteBlob = true;
      } else {
        const sub = join(this.dir, "blobs", b.digest.slice(-2));
        if (!existsSync(sub)) mkdirSync(sub);
        const fn = join(sub, b.digest.replace(/[:]/g, "_"));
        const tmp = fn + ".tmp";
        const fd = openSync(tmp, "w");
        writeSync(fd, b.data);
        fsyncSync(fd);
        closeSync(fd);
        renameSync(tmp, fn);
        const dfd = openSync(sub, "r");
        fsyncSync(dfd);
        closeSync(dfd);
        this.blobIndex.set(b.digest, { file: fn, enc: b.enc, scope: b.scope });
      }
    }
    if (wroteBlob) fdatasyncSync(R.pack);
    const lines = g.rows.map((row) => JSON.stringify(Object.fromEntries(Object.entries(row).map(([k, v]) => [k, b64(v)]))) + "\n");
    for (const l of lines) {
      R.offsets.push(l);
    }
    writeSync(R.ev, lines.join(""));
    fdatasyncSync(R.ev);
    R.head = g.newHead;
  }
  append(runKey, fence, g) {
    this._write(runKey, fence, g);
  }
  bulk(runKey, fence, groups) {
    for (const g of groups) this._write(runKey, fence, g);
  }
  setFence(runKey, fence) {
    this.runs.get(runKey).fence = fence;
  }
  head(runKey) {
    const R = this.runs.get(runKey);
    return { head: R.head, fence: R.fence };
  }
  readRun(runKey) {
    const R = this.runs.get(runKey);
    const txt = readFileSync(join(R.d, "events.jsonl"), "utf8");
    return txt
      .split("\n")
      .filter(Boolean)
      .map((l) => Object.fromEntries(Object.entries(JSON.parse(l)).map(([k, v]) => [k, unb64(v)])));
  }
  tail(runKey, after) {
    return this.readRun(runKey).filter((r) => r.seq > after);
  }
  lookup(runKey, seq) {
    // in-memory line cache (a real file store would keep an offset index)
    const l = this.runs.get(runKey).offsets[seq - 1];
    return l ? Object.fromEntries(Object.entries(JSON.parse(l)).map(([k, v]) => [k, unb64(v)])) : undefined;
  }
  getBlob(d) {
    const ix = this.blobIndex.get(d);
    if (!ix) return null;
    if (ix.file) return { data: readFileSync(ix.file), enc: ix.enc, scope: ix.scope };
    const R = this.runs.get(ix.runKey);
    const fd = openSync(join(R.d, "blobs.pack"), "r");
    const buf = Buffer.allocUnsafe(ix.len);
    readSync(fd, buf, 0, ix.len, ix.off);
    closeSync(fd);
    return { data: buf, enc: ix.enc, scope: ix.scope };
  }
  key(scope) {
    for (const R of this.runs.values()) if (R.key.dek) return { dek: R.key.dek, mac: R.key.mac };
    return null;
  }
  destroyKey() {}
  tamper() {}
  upsertSearch() {}
  sizes() {
    let events = 0;
    let blobs = 0;
    for (const R of this.runs.values()) {
      events += statSync(join(R.d, "events.jsonl")).size;
      if (R.pack != null) blobs += statSync(join(R.d, "blobs.pack")).size;
    }
    if (this.blobMode === "files") {
      for (const sub of readdirSync(join(this.dir, "blobs"))) for (const f of readdirSync(join(this.dir, "blobs", sub))) blobs += statSync(join(this.dir, "blobs", sub, f)).size;
    }
    return { events_bytes: events, blobs_bytes: blobs };
  }
  close() {
    for (const R of this.runs.values()) {
      closeSync(R.ev);
      if (R.pack != null) closeSync(R.pack);
    }
  }
}
