import "./no-network.js";
// FIX.11 AC4 (deliverable 4; ADR-403): the installation record in the host port's `trust/`, in
// `host-port.test.ts`' form, with every reader injected over a per-test temporary root.
// - **Reuse.** The first call writes `installation.json` at 0600 (version 1, a 64-hex nonce, four
//   distinct ids); later calls read it back, a different home mints its own, and neither the record
//   nor the binding holds a home path, account name or host name.
// - **Malformed and loosened.** A truncated, non-JSON or widened record is refused at
//   `["installation", …]`; a record at 0644, a link in its place, another uid, and `trust/` at 0755
//   or as a link are refused at `["installation", "mode"]`. None of them writes.
// - **Concurrent.** The write step over a taken name (the lost race's deterministic seam) keeps the
//   record and leaves no sibling; two first starts in their own threads, released together by an
//   atomic gate with no timer (`fixtures/installation-start.worker.mjs`), leave one record that a
//   third start reads back.
// - **The document read.** `operatorFile` answers absent for no file and refuses one at 0644.
import { createHash } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { hostname, userInfo } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { type DeploymentLayout, defaultLayout } from "@heniochos/deployment";
import { describe, expect, it } from "vitest";
import { type InstallationRecord, writeInstallation } from "../src/defaults/host.js";
import { type World, world } from "./live-support.js";

const layoutOf = (w: World): DeploymentLayout => {
  const layout = defaultLayout(w.host.facts());
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  return layout.value;
};
const trustOf = (w: World) => layoutOf(w).trust;
const recordOf = (w: World) => join(trustOf(w), "installation.json");
const listing = (w: World) => readdirSync(trustOf(w)).sort();
const refused = (path: readonly string[]) => ({
  ok: false,
  error: { code: "config_invalid", path },
});
const VALID: InstallationRecord = {
  version: 1,
  nonce: "ab".repeat(32),
  ids: { deployment: "d-1", tenant: "t-1", principal: "p-1", device: "v-1" },
};
const valid = `${JSON.stringify(VALID)}\n`;
/** `w`'s `trust/`, owner-only as the host port makes it, holding `text` at `fileMode`. */
function seeded(w: World, text: string, fileMode = 0o600): void {
  mkdirSync(trustOf(w), { recursive: true, mode: 0o700 });
  writeFileSync(recordOf(w), text, { mode: fileMode });
  chmodSync(recordOf(w), fileMode);
}

describe("the installation record is written once and read back (AC4)", () => {
  it("writes it owner-only at the first start and reuses it after, per home, naming no host", () => {
    const w = world("record");
    const first = w.host.installation(layoutOf(w));
    if (!first.ok) {
      throw new Error(first.error.code);
    }
    expect(statSync(recordOf(w)).mode & 0o777).toBe(0o600);
    const bytes = readFileSync(recordOf(w), "utf8");
    const record = JSON.parse(bytes) as InstallationRecord;
    expect(Object.keys(record)).toEqual(["version", "nonce", "ids"]);
    expect(record.version).toBe(1);
    expect(record.nonce).toMatch(/^[0-9a-f]{64}$/u);
    expect(new Set(Object.values(record.ids)).size).toBe(4);
    const digest = createHash("sha256").update(Buffer.from(record.nonce, "hex")).digest("hex");
    expect(first.value).toEqual({ installation: `sha256:${digest}`, ids: record.ids });
    expect(w.host.installation(layoutOf(w))).toEqual(first);
    expect([readFileSync(recordOf(w), "utf8"), listing(w)]).toEqual([bytes, ["installation.json"]]);
    const other = world("record-other");
    const elsewhere = other.host.installation(layoutOf(other));
    if (!elsewhere.ok) {
      throw new Error(elsewhere.error.code);
    }
    expect(elsewhere.value.installation).not.toBe(first.value.installation);
    const ids = new Set([...Object.values(record.ids), ...Object.values(elsewhere.value.ids)]);
    expect(ids.size).toBe(8);
    const held = `${bytes}${JSON.stringify(first.value)}`;
    for (const needle of [w.home, w.root, userInfo().username, hostname()]) {
      expect(held.includes(needle)).toBe(false);
    }
  });

  it("refuses a truncated, non-JSON or widened record at installation, with no write", () => {
    for (const [text, path] of [
      [valid.slice(0, 40), ["installation"]],
      ["not json", ["installation"]],
      [JSON.stringify({ ...VALID, extra: 1 }), ["installation", "extra"]],
    ] as const) {
      const w = world("malformed");
      seeded(w, text);
      expect(w.host.installation(layoutOf(w))).toMatchObject(refused(path));
      expect([readFileSync(recordOf(w), "utf8"), listing(w)]).toEqual([
        text,
        ["installation.json"],
      ]);
    }
  });

  it("refuses a loosened record or trust/ at installation/mode, with no write", () => {
    const wide = world("loose-file");
    seeded(wide, valid, 0o644);
    const linked = world("loose-link");
    mkdirSync(trustOf(linked), { recursive: true, mode: 0o700 });
    writeFileSync(join(trustOf(linked), "real.json"), valid, { mode: 0o600 });
    symlinkSync(join(trustOf(linked), "real.json"), recordOf(linked));
    const stranger = world("loose-uid", { uid: () => (process.getuid?.() ?? 0) + 1 });
    seeded(stranger, valid);
    for (const w of [wide, linked, stranger]) {
      const before = listing(w);
      expect(w.host.installation(layoutOf(w))).toMatchObject(refused(["installation", "mode"]));
      expect([readFileSync(recordOf(w), "utf8"), listing(w)]).toEqual([valid, before]);
    }
    const open = world("loose-trust");
    mkdirSync(trustOf(open), { recursive: true, mode: 0o700 });
    chmodSync(trustOf(open), 0o755);
    const via = world("loose-trust-link");
    mkdirSync(join(via.root, "real-trust"), { mode: 0o700 });
    mkdirSync(join(via.home, ".heniochos"), { recursive: true, mode: 0o700 });
    symlinkSync(join(via.root, "real-trust"), trustOf(via));
    for (const w of [open, via]) {
      expect(w.host.installation(layoutOf(w))).toMatchObject(refused(["installation", "mode"]));
      expect(listing(w)).toEqual([]);
    }
  });

  it("keeps a record whose name was taken first, and two starts together leave one record", async () => {
    const w = world("race");
    seeded(w, valid);
    const lost = writeInstallation(trustOf(w), { ...VALID, nonce: "cd".repeat(32) });
    expect(lost).toMatchObject(refused(["installation", "created"]));
    expect([readFileSync(recordOf(w), "utf8"), listing(w)]).toEqual([valid, ["installation.json"]]);
    const pair = world("pair");
    const gate = new SharedArrayBuffer(4);
    const started = [0, 1].map(
      () =>
        new Promise<unknown>((resolve, reject) => {
          const workerData = { gate, home: pair.home, layout: layoutOf(pair) };
          const at = new URL("./fixtures/installation-start.worker.mjs", import.meta.url);
          new Worker(at, { workerData }).once("message", resolve).once("error", reject);
        }),
    );
    const results = (await Promise.all(started)) as { ok: boolean }[];
    const third = pair.host.installation(layoutOf(pair));
    expect(listing(pair)).toEqual(["installation.json"]);
    expect(third.ok && results.some((r) => r.ok)).toBe(true);
    for (const r of results) {
      expect(r).toMatchObject(r.ok ? third : refused(["installation", "created"]));
    }
  });

  it("reads an operator document as absent when there is none, and refuses one at 0644", () => {
    const w = world("document");
    expect(w.host.operatorFile(layoutOf(w), "agents.json", 4096)).toEqual({
      ok: true,
      value: undefined,
    });
    writeFileSync(join(trustOf(w), "agents.json"), "{}", { mode: 0o644 });
    chmodSync(join(trustOf(w), "agents.json"), 0o644);
    expect(w.host.operatorFile(layoutOf(w), "agents.json", 4096)).toMatchObject(
      refused(["config", "mode"]),
    );
  });
});
