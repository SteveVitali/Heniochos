#!/usr/bin/env node
// The toolchain installer and its LV-11 check (REQ-PLAT-112; OQ-16 A as extended by the 2026-11-12
// T1 ruling). An archive is used only if it is an official release asset, matches the checksum its
// project publishes (and the manifest pin), and cleared the release-age floor or holds a recorded
// Q-47 exception. It installs inside the checkout, under .toolchain/<id>, and its install record
// carries asset, checksum and floor. Dependency-free, so it runs from a bare checkout.
import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  FLOOR_SECONDS,
  REPO_ROOT,
  finding,
  lineOf,
  readJson,
  rel,
  run,
  sha256,
} from "../lib/common.mjs";
import { recordedException } from "../release-age/exceptions.mjs";

export const MANIFEST = "tooling/toolchain/manifest.json";
export const TOOLCHAIN_DIR = ".toolchain";

/** The sha256 a SHASUMS256.txt or .sha256 body publishes for `file`, or null. */
export function publishedChecksum(text, file) {
  for (const line of text.split("\n")) {
    const m = /^([0-9a-f]{64})\s+\*?(\S+)$/.exec(line.trim());
    if (m && m[2] === file) {
      return m[1];
    }
  }
  return null;
}

const tarballs = (prefix) => ["gz", "xz"].map((x) => `${prefix}.tar.${x}`);
const json = (body) => {
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    return null;
  }
};
/** Per kind: the official archive URLs, where the checksum is published, how to read and compute it, the binary and its version line. */
const KINDS = {
  node: {
    archives: (a) =>
      tarballs(`https://nodejs.org/dist/v${a.version}/node-v${a.version}-${a.platform}`),
    checksums: (a) => `https://nodejs.org/dist/v${a.version}/SHASUMS256.txt`,
    published: (body, a) => publishedChecksum(body.toString("utf8"), a.archive),
    digest: sha256,
    binary: "node",
    reports: (out, a) => out === `v${a.version}`,
  },
  rust: {
    archives: (a) => tarballs(`https://static.rust-lang.org/dist/rust-${a.version}-${a.platform}`),
    checksums: (a) => `${a.url}.sha256`,
    published: (body, a) => publishedChecksum(body.toString("utf8"), a.archive),
    digest: sha256,
    binary: "rustc",
    reports: (out, a) => out.startsWith(`rustc ${a.version} `),
  },
  pnpm: {
    archives: (a) => [`https://registry.npmjs.org/pnpm/-/pnpm-${a.version}.tgz`],
    checksums: (a) => `https://registry.npmjs.org/pnpm/${a.version}`,
    published: (body, a) => {
      const doc = json(body);
      return doc?.name === "pnpm" && doc.version === a.version
        ? (doc.dist?.integrity ?? null)
        : null;
    },
    digest: (buf) => `sha512-${createHash("sha512").update(buf).digest("base64")}`,
    binary: "pnpm",
    reports: (out, a) => out === a.version,
  },
};

/** True only for an official release asset of its kind: the project's own host and file naming. */
export function isOfficial(a) {
  const kind = Object.hasOwn(KINDS, a.kind ?? "") ? KINDS[a.kind] : null;
  if (
    !kind ||
    !/^\d+\.\d+\.\d+$/.test(a.version ?? "") ||
    !/^[a-z0-9_-]+$/.test(a.platform ?? "")
  ) {
    return false;
  }
  return (
    kind.archives(a).includes(a.url) &&
    a.archive === basename(a.url) &&
    a.checksumsUrl === kind.checksums(a)
  );
}

/** Verifies one asset before use. `fetchAsset(url)` resolves to { ok, body: Buffer, lastModified }. */
export async function verifyAsset(root, a, fetchAsset, now = new Date()) {
  const refuse = (code) => ({ ok: false, id: a.id, code });
  if (!isOfficial(a)) {
    return refuse("not-official-asset");
  }
  const kind = KINDS[a.kind];
  const sums = await fetchAsset(a.checksumsUrl);
  const published = sums.ok ? kind.published(sums.body, a) : null;
  if (!published) {
    return refuse("published-checksum-unavailable");
  }
  if (a.checksum !== published) {
    return refuse("pinned-checksum-mismatch");
  }
  const archive = await fetchAsset(a.url);
  if (!archive.ok) {
    return refuse("archive-unavailable");
  }
  const actual = kind.digest(archive.body);
  if (actual !== published) {
    return refuse("checksum-mismatch");
  }
  // The later of the recorded instant and the host's Last-Modified: the younger reading governs.
  const instants = [a.publishedAt, archive.lastModified]
    .map((t) => Date.parse(t ?? ""))
    .filter((t) => !Number.isNaN(t));
  if (!instants.length) {
    return refuse("publish-time-unknown");
  }
  const publishedAt = Math.max(...instants);
  if (publishedAt > now.getTime()) {
    return refuse("publish-time-future");
  }
  const ageSeconds = Math.floor((now.getTime() - publishedAt) / 1000);
  const exception = ageSeconds < FLOOR_SECONDS ? recordedException(root, a.archive, actual) : null;
  if (ageSeconds < FLOOR_SECONDS && !exception) {
    return refuse("inside-release-age-floor");
  }
  return {
    ok: true,
    bytes: archive.body,
    record: {
      id: a.id,
      kind: a.kind,
      version: a.version,
      asset: { url: a.url, archive: a.archive, checksumsUrl: a.checksumsUrl },
      checksum: actual,
      floor: {
        publishedAt: new Date(publishedAt).toISOString(),
        evaluatedAt: now.toISOString(),
        ageSeconds,
        floorSeconds: FLOOR_SECONDS,
        cleared: !exception,
        exception: exception?.artifact ?? null,
      },
    },
  };
}

export async function installAsset(root, a, fetchAsset, now = new Date()) {
  const v = await verifyAsset(root, a, fetchAsset, now);
  if (!v.ok) {
    return v;
  }
  const base = join(root, TOOLCHAIN_DIR);
  const dest = join(base, a.id);
  const work = join(base, `${a.id}.extract`);
  const archivePath = join(base, a.archive);
  for (const p of [dest, work]) {
    rmSync(p, { recursive: true, force: true });
  }
  mkdirSync(work, { recursive: true });
  writeFileSync(archivePath, v.bytes);
  const fail = (code) => ({ ok: false, id: a.id, code });
  if (run("tar", ["-xf", archivePath, "-C", work, "--strip-components", "1"]).status !== 0) {
    return fail("extract-failed");
  }
  rmSync(archivePath);
  if (a.kind === "rust") {
    if (
      run("sh", [
        join(work, "install.sh"),
        `--prefix=${dest}`,
        "--without=rust-docs",
        "--disable-ldconfig",
      ]).status !== 0
    ) {
      return fail("install-failed");
    }
    rmSync(work, { recursive: true, force: true });
  } else {
    renameSync(work, dest);
  }
  if (a.kind === "pnpm") {
    // The npm tarball's bin entry is bin/pnpm.cjs; give it the executable name the tools call.
    if (!existsSync(join(dest, "bin", "pnpm.cjs"))) {
      return fail("install-failed");
    }
    chmodSync(join(dest, "bin", "pnpm.cjs"), 0o755);
    symlinkSync("pnpm.cjs", join(dest, "bin", "pnpm"));
  }
  const record = {
    ...v.record,
    installedAt: new Date().toISOString(),
    binDir: rel(root, join(dest, "bin")),
  };
  writeFileSync(join(base, `${a.id}.install.json`), `${JSON.stringify(record, null, 2)}\n`);
  return { ok: true, record };
}

/** The verified binary `name` of toolchain asset `id`, inside `root`'s checkout. */
export const toolchainBin = (id, name, root = REPO_ROOT) =>
  join(root, TOOLCHAIN_DIR, id, "bin", name);

/** LV-11: every declared asset is official, installed from its pinned archive, floor-cleared and live. */
export function checkToolchain(root) {
  const text = readFileSync(join(root, MANIFEST), "utf8");
  const findings = [];
  const assets = [];
  for (const a of JSON.parse(text).assets) {
    const F = (code) =>
      findings.push(finding("REQ-PLAT-112", code, MANIFEST, lineOf(text, `"id": "${a.id}"`)));
    if (!isOfficial(a)) {
      F("not-official-asset");
      continue;
    }
    const recordPath = join(root, TOOLCHAIN_DIR, `${a.id}.install.json`);
    if (!existsSync(recordPath)) {
      F("not-installed");
      continue;
    }
    const record = readJson(recordPath);
    if (record.checksum !== a.checksum || record.version !== a.version) {
      F("install-record-mismatch");
      continue;
    }
    if (!record.floor?.cleared && !recordedException(root, a.archive, a.checksum)) {
      F("floor-not-cleared");
    }
    const kind = KINDS[a.kind];
    if (
      !kind.reports(run(join(root, record.binDir, kind.binary), ["--version"]).stdout.trim(), a)
    ) {
      F("binary-version-mismatch");
    }
    assets.push(record);
  }
  return { findings, details: { assets } };
}

export const check = { run: ({ root }) => checkToolchain(root) };

async function officialFetch(url) {
  const r = await fetch(url, { redirect: "error" });
  return {
    ok: r.ok,
    body: Buffer.from(await r.arrayBuffer()),
    lastModified: r.headers.get("last-modified"),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2);
  let failed = 0;
  for (const a of readJson(join(REPO_ROOT, MANIFEST)).assets.filter(
    (x) => !only.length || only.includes(x.id),
  )) {
    const r = await installAsset(REPO_ROOT, a, officialFetch);
    console.log(
      r.ok
        ? `installed ${a.id} ${a.version} ${r.record.checksum} age ${r.record.floor.ageSeconds}s`
        : `refused ${a.id}: ${r.code}`,
    );
    if (!r.ok) {
      failed++;
    }
  }
  process.exit(failed ? 1 : 0);
}
