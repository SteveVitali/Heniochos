// THROWAWAY R4 spike: deterministic PRNG, canonical JSON (sorted keys, RFC 8785-like for the
// integer-and-string values this fixture produces) and SHA-256. node: built-ins only.
import { createHash } from "node:crypto";

export function prng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)) };
}

export function canon(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
}

export const sha256hex = (s) => createHash("sha256").update(s).digest("hex");

// Opaque content reference: the fixture never stores content (resume reads metadata only), so a
// reference is a keyed-digest-shaped string plus size and media type (R2 ArtifactRef).
export function ref(r, n, t) {
  let h = "";
  for (let i = 0; i < 8; i++) h += (r.int(0, 0xffffffff) >>> 0).toString(16).padStart(8, "0");
  return { d: "hmac-sha256:" + h, n, t };
}
