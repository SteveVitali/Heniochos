// Bounded read-only collectors (SD-011; REQ-PLAT-219, REQ-DX-510; ADR-081): the network side of
// admission, kept apart from the offline wrapper. They GET (or HEAD) over HTTPS from the pinned
// origins only, with no credentials and no redirects, under a request budget, a byte bound per
// response and a timeout, and they write nothing. Each publish instant they read is recorded with
// its basis (`origin-tls`), the raw response's digest and the collection instant; a failure is a
// typed reading (absent, unavailable, over-bound), never suppressed and never an error body. They
// run only in LV-11 on the operator's runner (T106, T121); every test injects recorded responses.
import { createHash } from "node:crypto";
import { publishedChecksum } from "../toolchain/install.mjs";
import { hexIntegrity } from "./closure.mjs";
import { IDS } from "./schemas.mjs";

export const COLLECTOR = { name: "heniochos-registry-collector", version: "1" };
export const DEFAULT_LIMITS = Object.freeze({
  origins: Object.freeze({ npm: "https://registry.npmjs.org", node: "https://nodejs.org", rust: "https://static.rust-lang.org" }),
  maxRequests: 512, maxResponseBytes: 64 * 1024 * 1024, timeoutMs: 30_000,
});
const STABLE = /^\d+\.\d+\.\d+$/;
const later = (x, y) => { const a = x.split(".").map(Number), b = y.split(".").map(Number); return (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0; };
const refused = (code, reason) => ({ ok: false, error: { kind: "refused", code: `supply-chain/${code}`, reason } });

/** One bounded read: { status, body, lastModified } or { error: "over-bound" | "unavailable" | "origin-refused" }. */
export async function boundedRead(url, limits, fetchImpl, method = "GET") {
  const u = new URL(url);
  if (u.protocol !== "https:" || !Object.values(limits.origins).includes(u.origin)) return { error: "origin-refused" };
  try {
    const res = await fetchImpl(url, { method, redirect: "error", credentials: "omit", headers: { accept: "application/json" }, signal: AbortSignal.timeout(limits.timeoutMs) });
    if (Number(res.headers.get("content-length") ?? 0) > limits.maxResponseBytes) { await res.body?.cancel(); return { error: "over-bound" }; }
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body ?? []) {
      size += chunk.byteLength;
      if (size > limits.maxResponseBytes) return { error: "over-bound" };
      chunks.push(chunk);
    }
    return { status: res.status, ok: res.ok, body: Buffer.concat(chunks), lastModified: res.headers.get("last-modified") };
  } catch {
    return { error: "unavailable" };
  }
}

const json = (buf) => { try { return JSON.parse(buf.toString("utf8")); } catch { return null; } };
const iso = (t) => (t && !Number.isNaN(Date.parse(t)) ? new Date(Date.parse(t)).toISOString() : t ?? null);
const reading = (a, origin, now, x) => ({
  schema: IDS.reading, artifact: a.id, integrity: null, publishedAt: null, createdAt: null, modifiedAt: null, basis: "origin-tls", origin,
  sourceDigest: null, collectedAt: now().toISOString(), collector: COLLECTOR, error: null, versions: [], ...x,
});
const digestOf = (r) => (r.body ? `sha256:${createHash("sha256").update(r.body).digest("hex")}` : null);
const failure = (r) => (r.error === "over-bound" ? "over-bound" : r.status === 404 ? "absent" : "unavailable");

/**
 * Publish-instant readings for every closure artifact: one packument per npm name; for a toolchain
 * archive, its published checksum (which binds the digest) and its Last-Modified instant.
 * `toolchain` is the toolchain manifest's assets, which give each archive's official URLs.
 */
export async function collectReadings(closure, { fetchImpl = globalThis.fetch, now = () => new Date(), limits = DEFAULT_LIMITS, toolchain = [] } = {}) {
  const npm = closure.artifacts.filter((a) => a.ecosystem === "npm");
  const tools = closure.artifacts.filter((a) => a.ecosystem === "toolchain");
  const names = [...new Set(npm.map((a) => a.name))].sort();
  if (names.length + 2 * tools.length > limits.maxRequests) return refused("collector-request-bound", "the closure needs more reads than the collector's request budget");
  const out = [];
  for (const name of names) {
    const r = await boundedRead(`${limits.origins.npm}/${name.replace("/", "%2f")}`, limits, fetchImpl);
    const doc = r.ok ? json(r.body) : null;
    for (const a of npm.filter((x) => x.name === name)) {
      const v = doc?.versions?.[a.version];
      if (!doc || !v) { out.push(reading(a, limits.origins.npm, now, { sourceDigest: digestOf(r), error: doc ? "absent" : failure(r) })); continue; }
      const time = doc.time ?? {};
      out.push(reading(a, limits.origins.npm, now, {
        integrity: hexIntegrity(v.dist?.integrity), publishedAt: time[a.version] ?? null, createdAt: time.created ?? null, modifiedAt: time.modified ?? null, sourceDigest: digestOf(r),
        versions: Object.entries(time).filter(([k, t]) => STABLE.test(k) && STABLE.test(a.version) && later(k, a.version) && typeof t === "string").map(([version, publishedAt]) => ({ version, publishedAt })),
      }));
    }
  }
  for (const a of tools) {
    const asset = toolchain.find((t) => t.kind === a.name && t.version === a.version);
    const origin = asset ? new URL(asset.url).origin : null;
    if (!asset) { out.push(reading(a, "none", now, { error: "absent" })); continue; }
    const sums = await boundedRead(asset.checksumsUrl, limits, fetchImpl);
    const head = await boundedRead(asset.url, limits, fetchImpl, "HEAD");
    const sum = sums.ok ? publishedChecksum(sums.body.toString("utf8"), asset.archive) : null;
    if (!sums.ok || !head.ok) { out.push(reading(a, origin, now, { error: failure(sums.ok ? head : sums) })); continue; }
    out.push(reading(a, origin, now, { integrity: sum ? `sha256:${sum}` : null, publishedAt: iso(head.lastModified), sourceDigest: digestOf(sums) }));
  }
  return { ok: true, value: out };
}

/** The `heniochos/distribution-evidence@1` bundle of a closure's readings, at an explicit instant. */
export const bundleOf = ({ closure, readings, policyDigest, evaluatedAt, expectationsDigest = null, reviews = [] }) => ({
  schema: IDS.bundle, closure, policyDigest, evaluatedAt, evidence: readings, expectationsDigest, reviews: [...reviews].sort(), collectorVersions: [COLLECTOR],
});
