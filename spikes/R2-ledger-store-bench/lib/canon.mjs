// THROWAWAY R2 spike helper: canonical JSON (RFC 8785 JCS subset for I-JSON values), digests, UUIDv7, PRNG.
import { createHash, createHmac, randomBytes, createCipheriv, createDecipheriv } from "node:crypto";

// RFC 8785: ECMAScript number and string serialization, object keys sorted by UTF-16 code units.
export function canon(v) {
  if (v === null) return "null";
  switch (typeof v) {
    case "boolean":
      return v ? "true" : "false";
    case "number":
      if (!Number.isFinite(v)) throw new TypeError("non-finite number is not I-JSON");
      return JSON.stringify(v);
    case "string":
      return JSON.stringify(v);
    case "object": {
      if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
      if (v instanceof Uint8Array) throw new TypeError("bytes are not I-JSON; encode first");
      const ks = Object.keys(v).filter((k) => v[k] !== undefined).sort();
      return "{" + ks.map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
    }
    default:
      throw new TypeError("unsupported type " + typeof v);
  }
}

export const sha256 = (buf) => createHash("sha256").update(buf).digest();
export const sha256hex = (buf) => createHash("sha256").update(buf).digest("hex");
export const hmac = (key, buf) => createHmac("sha256", key).update(buf).digest("hex");

// Chain link: H(prev || canonical event record). prev is a 32-byte Buffer or null for the first event.
const ZERO = Buffer.alloc(32);
export function chainHash(prev, recordString) {
  return createHash("sha256").update(prev ?? ZERO).update(recordString).digest();
}

// AES-256-GCM per blob: out = iv(12) || tag(16) || ciphertext.
export function seal(key, plain) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]);
}
export function open(key, sealed) {
  const d = createDecipheriv("aes-256-gcm", key, sealed.subarray(0, 12));
  d.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([d.update(sealed.subarray(28)), d.final()]);
}

// RFC 9562 UUIDv7 with a 12-bit per-millisecond counter in rand_a (method 1, fixed-length counter).
let lastMs = 0;
let ctr = 0;
export function uuidv7() {
  let ms = Date.now();
  if (ms <= lastMs) {
    ms = lastMs;
    ctr++;
    if (ctr > 0xfff) {
      ms = ++lastMs;
      ctr = 0;
    }
  } else {
    lastMs = ms;
    ctr = 0;
  }
  const b = randomBytes(16);
  b.writeUIntBE(ms, 0, 6);
  b[6] = 0x70 | ((ctr >> 8) & 0x0f);
  b[7] = ctr & 0xff;
  b[8] = 0x80 | (b[8] & 0x3f);
  const h = b.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// Deterministic PRNG (mulberry32) so every arm writes the same logical run.
export function prng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  return { next, int };
}

const ALPHA = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 \n{}();=.,_-";
export function text(r, n) {
  const out = Buffer.allocUnsafe(n);
  for (let i = 0; i < n; i++) out[i] = ALPHA.charCodeAt(Math.floor(r.next() * ALPHA.length));
  return out;
}

export function quantiles(arr) {
  if (!arr.length) return null;
  const s = Float64Array.from(arr).sort();
  const q = (p) => s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))];
  let sum = 0;
  for (const x of s) sum += x;
  return { n: s.length, mean: +(sum / s.length).toFixed(2), p50: +q(0.5).toFixed(2), p90: +q(0.9).toFixed(2), p99: +q(0.99).toFixed(2), max: +s[s.length - 1].toFixed(2) };
}
