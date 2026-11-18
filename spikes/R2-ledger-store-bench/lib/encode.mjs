// THROWAWAY R2 spike: turns event specs into stored rows.
//   layout  'full' : R1 §5.3 logical envelope stored as JSON on every event (23 fields) + body JSON
//           'norm' : R2 physical row: typed columns, run-constant fields on the run row, per-kind fields in the
//                    kind registry, producer instance by id; body JSON holds metadata only
//           'min'  : run, seq, kind, time, payload (the minimal envelope of OBS-R1-001)
//   content 'inline': R1 §5.3 literal (inline under a cap, else a plain sha256 artifact)
//           'sep'   : R2 (all captured content by reference; keyed digest + AES-256-GCM when enc is on)
//   request 'chunked' (message-level chunks + manifest) | 'full' (whole body per call)
//   chain   true adds H(prev || canonical record) per event
import { canon, sha256hex, hmac, seal, chainHash, uuidv7 } from "./canon.mjs";
import { KINDS, KIND_IDS, PRODUCERS } from "./workload.mjs";

const DISP = { intended: 1, decided: 2, dispatched: 3, settled: 4, unknown: 5, compensated: 6 };
const nowUs = () => Math.round((performance.timeOrigin + performance.now()) * 1000);

export class Encoder {
  constructor(cfg, run) {
    this.cfg = cfg; // {layout, content, request, enc, chain, inlineCap}
    this.run = run; // {runId, runKey, conversationId, fence, dek, mac, principal}
    this.stored = new Set(); // digests confirmed by a committed append (producer-side dedup)
    this.pending = new Set(); // digests sent in the group being encoded; trusted only after commit
    this.head = 0;
    this.headHash = null;
    this.prevId = null;
    this.stats = { kinds: {}, blobsSent: 0, blobBytesPlain: 0, blobBytesStored: 0, rowBytes: 0 };
  }

  // Store one content item; returns the compact reference. Structural items are never encrypted.
  blob(bytes, cls, mediaType, out, encoding) {
    const { enc } = this.cfg;
    const keyed = enc && cls === "content";
    const digest = keyed ? "hmac-sha256:" + hmac(this.run.mac, bytes) : "sha256:" + sha256hex(bytes);
    if (!this.stored.has(digest) && !this.pending.has(digest)) {
      this.pending.add(digest);
      const data = keyed ? seal(this.run.dek, bytes) : bytes;
      out.push({ digest, scope: keyed ? this.run.conversationId : cls === "structural" ? "structural" : "plain", size: bytes.length, enc: keyed ? 1 : 0, data });
      this.stats.blobsSent++;
      this.stats.blobBytesPlain += bytes.length;
      this.stats.blobBytesStored += data.length;
    }
    const ref = { d: digest, n: bytes.length, t: mediaType };
    if (encoding) ref.e = encoding;
    return ref;
  }

  requestRef(segments, blobs) {
    if (this.cfg.request === "full") {
      const body = Buffer.concat(segments.map((s) => s.bytes));
      return this.blob(body, "content", "application/json", blobs);
    }
    // chunked: each segment is a chunk; the manifest lists chunk digests in order; the request digest is
    // the manifest's digest (it commits to every chunk and to their order).
    const chunks = segments.map((s) => {
      if (!s.ref || s.refEnc !== this.cfg.enc) {
        s.ref = this.blob(s.bytes, s.cls, "application/octet-stream", blobs);
        s.refEnc = this.cfg.enc;
      } else if (!this.stored.has(s.ref.d) && !this.pending.has(s.ref.d)) {
        this.blob(s.bytes, s.cls, "application/octet-stream", blobs);
      }
      return [s.ref.d, s.ref.n];
    });
    const manifest = Buffer.from(canon({ v: "heniochos/request-manifest@1", chunks }));
    const total = chunks.reduce((a, c) => a + c[1], 0);
    const ref = this.blob(manifest, "content", "application/vnd.heniochos.manifest+json", blobs, "manifest");
    ref.n = total;
    return ref;
  }

  // Replace {ref:"$slot"} placeholders in the body with inline content or a reference.
  resolveBody(ev, blobs) {
    const items = Object.fromEntries((ev.content ?? []).map((c) => [c.slot, c]));
    const walk = (v) => {
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === "object") {
        if (typeof v.ref === "string" && v.ref.startsWith("$")) {
          const slot = v.ref.slice(1);
          if (slot === "request") return this.requestRef(ev.request, blobs);
          const c = items[slot];
          if (!c) throw new Error("missing content slot " + slot + " in " + ev.kind);
          if (this.cfg.content === "inline" && c.bytes.length <= this.cfg.inlineCap) return { inline: c.bytes.toString("utf8") };
          if (this.cfg.content === "inline") return { d: "sha256:" + sha256hex(c.bytes), n: c.bytes.length, t: c.mediaType, _plain: c };
          return this.blob(c.bytes, c.cls, c.mediaType, blobs);
        }
        const o = {};
        for (const [k, x] of Object.entries(v)) o[k] = walk(x);
        return o;
      }
      return v;
    };
    const body = walk(ev.body);
    // inline mode: large items become plain sha256 artifacts
    const fix = (v) => {
      if (Array.isArray(v)) return v.map(fix);
      if (v && typeof v === "object") {
        if (v._plain) {
          const c = v._plain;
          delete v._plain;
          if (!this.stored.has(v.d) && !this.pending.has(v.d)) {
            this.pending.add(v.d);
            blobs.push({ digest: v.d, scope: "plain", size: c.bytes.length, enc: 0, data: c.bytes });
            this.stats.blobsSent++;
            this.stats.blobBytesPlain += c.bytes.length;
            this.stats.blobBytesStored += c.bytes.length;
          }
          return v;
        }
        for (const k of Object.keys(v)) v[k] = fix(v[k]);
      }
      return v;
    };
    return fix(body);
  }

  // Encode one commit group. Seqs and hashes are computed against the writer's known head: the store's
  // append is a compare-and-set on (fence, expected head), so a single fenced writer never waits.
  encodeGroup(group) {
    this.pending = new Set();
    const blobs = [];
    const rows = [];
    const grp = uuidv7(); // commit id: one per group, for idempotent retry of a lost acknowledgement
    let first = true;
    for (const ev of group) {
      const seq = ++this.head;
      const body = this.resolveBody(ev, blobs);
      const bodyStr = JSON.stringify(body);
      const [durability, retention] = KINDS[ev.kind];
      const s = ev.scope ?? {};
      const e = ev.effect ?? {};
      let row;
      const at = nowUs();
      if (this.cfg.layout === "norm") {
        row = {
          seq,
          kind: KIND_IDS[ev.kind],
          sv: 1,
          at,
          fence: this.run.fence,
          parent: seq - 1 || null,
          turn: s.turn ?? null,
          step: s.step ?? null,
          effect: s.effect ?? null,
          corr: e.corr ?? null,
          idem: e.idem ? 1 : null,
          disp: e.disp ? DISP[e.disp] : null,
          mediation: 1,
          producer: PRODUCERS[ev.producer],
          labels: 0,
          grp: first ? grp : null,
          body: bodyStr,
        };
      } else if (this.cfg.layout === "full") {
        const id = uuidv7();
        const env = {
          id,
          runId: this.run.runId,
          seq,
          fence: this.run.fence,
          kind: ev.kind,
          schemaVersion: 1,
          at: new Date(at / 1000).toISOString(),
          hlc: null,
          parentId: this.prevId,
          causes: [],
          scope: {
            conversationId: this.run.conversationId,
            turnId: s.turn ? `${this.run.runId}/t${s.turn}` : null,
            stepId: s.step ? `${this.run.runId}/s${s.step}` : null,
            effectId: s.effect ? `${this.run.runId}/e${s.effect}` : null,
            childRunId: null,
          },
          correlationId: e.corr ? `${this.run.runId}/${e.corr}` : null,
          idempotencyKey: e.idem ? sha256hex(this.run.runId + "/" + e.corr).slice(0, 32) : null,
          disposition: e.disp ?? null,
          mediation: "mediated",
          producer: { part: ev.producer, version: "0.1.0", instanceId: "sha256:" + sha256hex(ev.producer) },
          durability,
          retention,
          labels: { sensitivity: "internal", trust: "trusted", redaction: "clear" },
          resource: "unknown",
          provenance: "unknown",
          profile: "unknown",
          correlate: { principal: this.run.principal, experiment: null, trial: null, case: null },
          telemetry: {},
          commitId: first ? grp : undefined,
        };
        this.prevId = id;
        row = { seq, env: JSON.stringify(env), body: bodyStr };
      } else {
        row = { seq, kind: ev.kind, at, payload: bodyStr };
      }
      if (this.cfg.chain) {
        const rec = canon({ run: this.run.runId, ...row });
        const h = chainHash(this.headHash, rec);
        row.hash = h;
        this.headHash = h;
      }
      const bytes = rowBytes(row);
      this.stats.rowBytes += bytes;
      const ks = (this.stats.kinds[ev.kind] ??= { n: 0, bytes: 0 });
      ks.n++;
      ks.bytes += bytes;
      rows.push(row);
      first = false;
    }
    return { rows, blobs, digests: [...this.pending], expectedHead: this.head - group.length, newHead: this.head, headHash: this.headHash, grp };
  }
  // Call after the store acknowledged the commit; a refused or failed group leaves the cache unchanged.
  committed(g) {
    for (const d of g.digests) this.stored.add(d);
  }
}

export function rowBytes(row) {
  let n = 0;
  for (const v of Object.values(row)) {
    if (v == null) continue;
    if (typeof v === "string") n += Buffer.byteLength(v);
    else if (v instanceof Uint8Array) n += v.length;
    else n += 8;
  }
  return n;
}
