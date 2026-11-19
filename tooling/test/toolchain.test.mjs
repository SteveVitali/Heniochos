// AC6 (REQ-PLAT-112): the installer over recorded stand-in archives; no network fetch.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, readJson } from "../lib/common.mjs";
import {
  MANIFEST,
  checkToolchain,
  installAsset,
  isOfficial,
  verifyAsset,
} from "../toolchain/install.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const FIXTURES = join(REPO_ROOT, "tooling", "fixtures", "toolchain");
const recorded = readJson(join(FIXTURES, "recorded.json"));
const [asset, pnpm] = recorded.assets;
const DAY = 86_400_000;
const after = (days) => new Date(Date.parse(asset.publishedAt) + days * DAY);

/** Serves the recorded responses; `tamper` rewrites a body, and every requested URL is logged. */
function fixtureFetch({ tamper = (url, body) => body, log = [] } = {}) {
  return async (url) => {
    log.push(url);
    const r = recorded.responses[url];
    if (!r) {
      return { ok: false, body: Buffer.alloc(0), lastModified: null };
    }
    return {
      ok: true,
      body: tamper(url, readFileSync(join(FIXTURES, r.file))),
      lastModified: r.lastModified ?? null,
    };
  };
}

const rootWith = (exceptions = [], assets = [asset]) =>
  writeTree(tempDir(), {
    "tooling/release-age/exceptions.json": { exceptions },
    [MANIFEST]: { assets },
  });
const review = {
  artifact: asset.archive,
  integrity: asset.checksum,
  advisory: "advisory ref",
  releaseNotes: "notes ref",
  reviewedBy: "a reviewer",
  reviewedAt: "2000-01-02T00:00:00Z",
};

describe("toolchain installer (REQ-PLAT-112)", () => {
  it("installs verified, floor-cleared archives and records asset, checksum and floor", async () => {
    const root = rootWith([], [asset, pnpm]);
    for (const a of [asset, pnpm]) {
      const r = await installAsset(root, a, fixtureFetch(), after(30));
      expect(r.ok).toBe(true);
      expect(r.record).toMatchObject({
        asset: { url: a.url, archive: a.archive },
        checksum: a.checksum,
        floor: { cleared: true, floorSeconds: 604800, ageSeconds: 30 * 86400, exception: null },
      });
    }
    const { findings, details } = checkToolchain(root);
    expect(findings).toEqual([]);
    expect(details.assets.map((r) => [r.id, r.checksum])).toEqual([
      ["node-v24", asset.checksum],
      ["pnpm", pnpm.checksum],
    ]);
  });

  it("refuses an archive whose checksum does not match the published one", async () => {
    for (const a of [asset, pnpm]) {
      const tamper = (url, body) =>
        url === a.url ? Buffer.concat([body, Buffer.from("x")]) : body;
      expect(await verifyAsset(rootWith(), a, fixtureFetch({ tamper }), after(30))).toMatchObject({
        ok: false,
        code: "checksum-mismatch",
      });
      expect(
        await verifyAsset(
          rootWith(),
          { ...a, checksum: "0".repeat(64) },
          fixtureFetch(),
          after(30),
        ),
      ).toMatchObject({ ok: false, code: "pinned-checksum-mismatch" });
    }
    const otherDoc = (url, body) =>
      url === pnpm.checksumsUrl
        ? Buffer.from(
            JSON.stringify({ name: "pnpm", version: "9.0.0", dist: { integrity: pnpm.checksum } }),
          )
        : body;
    expect(
      await verifyAsset(rootWith(), pnpm, fixtureFetch({ tamper: otherDoc }), after(30)),
    ).toMatchObject({ ok: false, code: "published-checksum-unavailable" });
  });

  it("refuses an asset that is not an official release asset, without fetching it", async () => {
    const log = [];
    for (const bad of [
      { ...asset, url: asset.url.replace("nodejs.org", "nodejs.example") },
      { ...asset, checksumsUrl: "https://mirror.example/SHASUMS256.txt" },
      { ...asset, kind: "deno" },
      { ...asset, kind: "toString" },
      { ...asset, archive: "node-renamed.tar.gz" },
      { ...pnpm, url: "https://registry.example/pnpm/-/pnpm-10.99.0.tgz" },
      { ...pnpm, checksumsUrl: "https://registry.npmjs.org/pnpm" },
    ]) {
      expect(isOfficial(bad)).toBe(false);
      expect(await verifyAsset(rootWith(), bad, fixtureFetch({ log }), after(30))).toMatchObject({
        ok: false,
        code: "not-official-asset",
      });
    }
    expect(log).toEqual([]);
  });

  it("refuses an archive inside the release-age floor unless a complete exception is recorded", async () => {
    expect(await verifyAsset(rootWith(), asset, fixtureFetch(), after(3))).toMatchObject({
      ok: false,
      code: "inside-release-age-floor",
    });
    const { advisory: _advisory, ...incomplete } = review;
    expect(
      await verifyAsset(rootWith([incomplete]), asset, fixtureFetch(), after(3)),
    ).toMatchObject({ ok: false, code: "inside-release-age-floor" });
    const ok = await verifyAsset(rootWith([review]), asset, fixtureFetch(), after(3));
    expect(ok).toMatchObject({
      ok: true,
      record: { floor: { cleared: false, exception: asset.archive } },
    });
    expect(
      await verifyAsset(
        rootWith(),
        { ...asset, publishedAt: null },
        async (u) => ({ ...(await fixtureFetch()(u)), lastModified: null }),
        after(30),
      ),
    ).toMatchObject({ ok: false, code: "publish-time-unknown" });
  });

  it("declares only official, pinned archives in the committed manifest, the matrix lines and pnpm among them", () => {
    const assets = readJson(join(REPO_ROOT, MANIFEST)).assets;
    for (const a of assets) {
      expect(isOfficial(a)).toBe(true);
      expect(a.checksum).toMatch(/^([0-9a-f]{64}|sha512-[A-Za-z0-9+/]{86}==)$/);
    }
    expect(assets.map((a) => a.id)).toEqual(
      expect.arrayContaining(["node-v24", "node-v26", "pnpm", "rust"]),
    );
  });
});
