// Bounded read-only collectors (SD-011; REQ-PLAT-219, REQ-DX-510; ADR-081): the network side of
// admission, kept apart from the offline wrapper. They GET (or HEAD) over HTTPS from the pinned
// origins only, with no credentials and no redirects, under a request budget, a byte bound per
// response and a timeout, and they write nothing. Each publish instant they read is recorded with
// its basis (`origin-tls`), the raw response's digest and the collection instant; a failure is a
// typed reading (absent, unavailable, over-bound), never suppressed and never an error body. They
// run only in LV-11 on the operator's runner (T106, T121); every test injects recorded responses.
// T15 adds `collectSupply` (ADR-084, ADR-085): registry keys and signatures, the provenance statements
// of direct dependencies, and one OSV feed snapshot, whose batch query is the one POST it makes.
import { createHash } from "node:crypto";
import { publishedChecksum } from "../toolchain/install.mjs";
import { hexIntegrity } from "./closure.mjs";
import { IDS } from "./schemas.mjs";

export const COLLECTOR = { name: "heniochos-registry-collector", version: "1" };
export const DEFAULT_LIMITS = Object.freeze({
  origins: Object.freeze({
    npm: "https://registry.npmjs.org",
    node: "https://nodejs.org",
    rust: "https://static.rust-lang.org",
    osv: "https://api.osv.dev",
  }),
  maxRequests: 512,
  maxResponseBytes: 64 * 1024 * 1024,
  timeoutMs: 30_000,
});
const STABLE = /^\d+\.\d+\.\d+$/;
const later = (x, y) => {
  const a = x.split(".").map(Number);
  const b = y.split(".").map(Number);
  return (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0;
};
const refused = (code, reason) => ({
  ok: false,
  error: { kind: "refused", code: `supply-chain/${code}`, reason },
});

/** One bounded read: { status, body, lastModified } or { error: "over-bound" | "unavailable" | "origin-refused" }. A POST carries a JSON query and nothing else. */
export async function boundedRead(url, limits, fetchImpl, method = "GET", query = undefined) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !Object.values(limits.origins).includes(u.origin)) {
    return { error: "origin-refused" };
  }
  try {
    const body =
      method === "POST"
        ? {
            body: JSON.stringify(query),
            headers: { accept: "application/json", "content-type": "application/json" },
          }
        : { headers: { accept: "application/json" } };
    const res = await fetchImpl(url, {
      method,
      redirect: "error",
      credentials: "omit",
      ...body,
      signal: AbortSignal.timeout(limits.timeoutMs),
    });
    if (Number(res.headers.get("content-length") ?? 0) > limits.maxResponseBytes) {
      await res.body?.cancel();
      return { error: "over-bound" };
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body ?? []) {
      size += chunk.byteLength;
      if (size > limits.maxResponseBytes) {
        return { error: "over-bound" };
      }
      chunks.push(chunk);
    }
    return {
      status: res.status,
      ok: res.ok,
      body: Buffer.concat(chunks),
      lastModified: res.headers.get("last-modified"),
    };
  } catch {
    return { error: "unavailable" };
  }
}

const json = (buf) => {
  try {
    return JSON.parse(buf.toString("utf8"));
  } catch {
    return null;
  }
};
const iso = (t) =>
  t && !Number.isNaN(Date.parse(t)) ? new Date(Date.parse(t)).toISOString() : (t ?? null);
const reading = (a, origin, now, x) => ({
  schema: IDS.reading,
  artifact: a.id,
  integrity: null,
  publishedAt: null,
  createdAt: null,
  modifiedAt: null,
  basis: "origin-tls",
  origin,
  sourceDigest: null,
  collectedAt: now().toISOString(),
  collector: COLLECTOR,
  error: null,
  versions: [],
  ...x,
});
const digestOf = (r) =>
  r.body ? `sha256:${createHash("sha256").update(r.body).digest("hex")}` : null;
const failure = (r) =>
  r.error === "over-bound" ? "over-bound" : r.status === 404 ? "absent" : "unavailable";

/**
 * Publish-instant readings for every closure artifact: one packument per npm name; for a toolchain
 * archive, its published checksum (which binds the digest) and its Last-Modified instant.
 * `toolchain` is the toolchain manifest's assets, which give each archive's official URLs.
 */
export async function collectReadings(
  closure,
  {
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
    limits = DEFAULT_LIMITS,
    toolchain = [],
    onDocument = () => undefined,
  } = {},
) {
  const npm = closure.artifacts.filter((a) => a.ecosystem === "npm");
  const tools = closure.artifacts.filter((a) => a.ecosystem === "toolchain");
  const names = [...new Set(npm.map((a) => a.name))].sort();
  if (names.length + 2 * tools.length > limits.maxRequests) {
    return refused(
      "collector-request-bound",
      "the closure needs more reads than the collector's request budget",
    );
  }
  const out = [];
  for (const name of names) {
    const r = await boundedRead(
      `${limits.origins.npm}/${name.replace("/", "%2f")}`,
      limits,
      fetchImpl,
    );
    const doc = r.ok ? json(r.body) : null;
    onDocument(name, doc, r);
    for (const a of npm.filter((x) => x.name === name)) {
      const v = doc?.versions?.[a.version];
      if (!doc || !v) {
        out.push(
          reading(a, limits.origins.npm, now, {
            sourceDigest: digestOf(r),
            error: doc ? "absent" : failure(r),
          }),
        );
        continue;
      }
      const time = doc.time ?? {};
      out.push(
        reading(a, limits.origins.npm, now, {
          integrity: hexIntegrity(v.dist?.integrity),
          publishedAt: time[a.version] ?? null,
          createdAt: time.created ?? null,
          modifiedAt: time.modified ?? null,
          sourceDigest: digestOf(r),
          versions: Object.entries(time)
            .filter(
              ([k, t]) =>
                STABLE.test(k) &&
                STABLE.test(a.version) &&
                later(k, a.version) &&
                typeof t === "string",
            )
            .map(([version, publishedAt]) => ({ version, publishedAt })),
        }),
      );
    }
  }
  for (const a of tools) {
    const asset = toolchain.find((t) => t.kind === a.name && t.version === a.version);
    const origin = asset ? new URL(asset.url).origin : null;
    if (!asset) {
      out.push(reading(a, "none", now, { error: "absent" }));
      continue;
    }
    const sums = await boundedRead(asset.checksumsUrl, limits, fetchImpl);
    const head = await boundedRead(asset.url, limits, fetchImpl, "HEAD");
    const sum = sums.ok ? publishedChecksum(sums.body.toString("utf8"), asset.archive) : null;
    if (!sums.ok || !head.ok) {
      out.push(reading(a, origin, now, { error: failure(sums.ok ? head : sums) }));
      continue;
    }
    out.push(
      reading(a, origin, now, {
        integrity: sum ? `sha256:${sum}` : null,
        publishedAt: iso(head.lastModified),
        sourceDigest: digestOf(sums),
      }),
    );
  }
  return { ok: true, value: out };
}

/** The `heniochos/distribution-evidence@1` bundle of a closure's readings, at an explicit instant. */
export const bundleOf = ({
  closure,
  readings,
  policyDigest,
  evaluatedAt,
  expectationsDigest = null,
  reviews = [],
}) => ({
  schema: IDS.bundle,
  closure,
  policyDigest,
  evaluatedAt,
  evidence: readings,
  expectationsDigest,
  reviews: [...reviews].sort(),
  collectorVersions: [COLLECTOR],
});

const hexOf = (b64) => Buffer.from(String(b64 ?? ""), "base64").toString("hex");
/** npm's `SHA256:<base64>` key id as a record digest, or null. */
const keyidOf = (k) =>
  /^SHA256:[A-Za-z0-9+/]{43}$/.test(k ?? "") ? `sha256:${hexOf(k.slice(7))}` : null;
const base = (x) => ({
  origin: x.origin,
  sourceDigest: x.sourceDigest ?? null,
  collectedAt: x.now().toISOString(),
  collector: COLLECTOR,
  error: x.error ?? null,
});

/** The SLSA statement fields of an npm attestations document: predicate type, subject digest, repository, workflow path and builder. */
export function statementOf(doc, predicateTypes) {
  const att = (doc?.attestations ?? []).find((x) => predicateTypes.includes(x?.predicateType));
  const payload = att
    ? json(Buffer.from(String(att.bundle?.dsseEnvelope?.payload ?? ""), "base64"))
    : null;
  if (!payload) {
    return null;
  }
  const sha = payload.subject?.[0]?.digest?.sha512;
  const wf = payload.predicate?.buildDefinition?.externalParameters?.workflow ?? {};
  const s = (v) => (typeof v === "string" && v ? v : null);
  return {
    predicateType: att.predicateType,
    subjectDigest: /^[0-9a-f]{128}$/.test(sha ?? "") ? `sha512:${sha}` : null,
    repository: s(wf.repository),
    workflow: s(wf.path),
    builder: s(payload.predicate?.runDetails?.builder?.id),
  };
}

/**
 * The supply readings for a closure (T15): the registry's keys, each npm artifact's signatures from the
 * packuments `collectReadings` already read (`documents`, name to document), each direct dependency's
 * provenance statement, and one OSV snapshot with each advisory's severity. Read-only and bounded like
 * the release-age collectors; no credentials and no account.
 */
export async function collectSupply(
  closure,
  policy,
  { documents, fetchImpl = globalThis.fetch, now = () => new Date(), limits = DEFAULT_LIMITS } = {},
) {
  const npm = closure.artifacts.filter((a) => a.ecosystem === "npm");
  const direct = new Set(
    closure.direct
      .filter((d) => !d.version.startsWith("link:"))
      .map((d) => `npm:${d.name}@${d.version.split("(")[0]}`),
  );
  const rules = policy.rules.supply;
  let budget = limits.maxRequests;
  const read = async (url, method, query) =>
    budget-- > 0 ? boundedRead(url, limits, fetchImpl, method, query) : { error: "over-bound" };
  const out = [];
  const keys = await read(`${limits.origins.npm}/-/npm/v1/keys`);
  const keyDoc = keys.ok ? json(keys.body) : null;
  out.push({
    schema: IDS.registryKeys,
    ...base({
      origin: limits.origins.npm,
      sourceDigest: digestOf(keys),
      now,
      error: keyDoc ? null : failure(keys),
    }),
    keys: (keyDoc?.keys ?? [])
      .filter((k) => keyidOf(k.keyid))
      .map((k) => ({
        keyid: keyidOf(k.keyid),
        publicKey: hexOf(k.key),
        expiresAt: k.expires ? new Date(Date.parse(k.expires)).toISOString() : null,
      })),
  });
  for (const a of npm) {
    const doc = documents.get(a.name);
    const v = doc?.versions?.[a.version];
    const error = !doc ? "unavailable" : !v ? "absent" : null;
    out.push({
      schema: IDS.signatureReading,
      artifact: a.id,
      integrity: hexIntegrity(v?.dist?.integrity),
      ...base({ origin: limits.origins.npm, now, error }),
      signatures: (v?.dist?.signatures ?? [])
        .filter((x) => keyidOf(x.keyid))
        .map((x) => ({ keyid: keyidOf(x.keyid), sig: hexOf(x.sig) })),
    });
    if (!direct.has(a.id)) {
      continue;
    }
    const url = v?.dist?.attestations?.url;
    const r = url ? await read(url) : null;
    const st = r?.ok ? statementOf(json(r.body), rules.provenance.predicateTypes) : null;
    out.push({
      schema: IDS.provenanceReading,
      artifact: a.id,
      basis: "origin-tls",
      ...base({
        origin: limits.origins.npm,
        sourceDigest: r ? digestOf(r) : null,
        now,
        error: error ?? (r && !r.ok ? failure(r) : null),
      }),
      statement: st,
    });
  }
  const scoped = closure.artifacts.filter((a) => rules.feed.ecosystems.includes(a.ecosystem));
  const q = await read(`${limits.origins.osv}/v1/querybatch`, "POST", {
    queries: scoped.map((a) => ({
      package: { name: a.name, ecosystem: a.ecosystem },
      version: a.version,
    })),
  });
  const results = q.ok ? json(q.body)?.results : null;
  const ids =
    Array.isArray(results) && results.length === scoped.length
      ? results.map((x) => (x?.vulns ?? []).map((v) => String(v.id)))
      : null;
  const severity = new Map();
  for (const id of [...new Set((ids ?? []).flat())].sort()) {
    const d = await read(`${limits.origins.osv}/v1/vulns/${encodeURIComponent(id)}`);
    severity.set(
      id,
      d.ok ? String(json(d.body)?.database_specific?.severity ?? "UNKNOWN").toUpperCase() : null,
    );
  }
  const incomplete = !ids || [...severity.values()].includes(null);
  out.push({
    schema: IDS.feedSnapshot,
    feed: rules.feed.id,
    ...base({
      origin: limits.origins.osv,
      sourceDigest: digestOf(q),
      now,
      error: incomplete
        ? q.error === "over-bound" || budget < 0
          ? "over-bound"
          : "unavailable"
        : null,
    }),
    entries: incomplete
      ? []
      : scoped.map((a, i) => ({
          artifact: a.id,
          advisories: ids[i].map((id) => ({ id, severity: severity.get(id) })),
        })),
  });
  return out;
}
