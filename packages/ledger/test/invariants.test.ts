// T72 AC4 (SD-186; ADR-244): the ledger invariant checker reports no violation on a clean memory or
// SQLite store and exactly one, named for its invariant and source row, for each seeded corruption;
// the byte scan finds a seeded canary in each file kind of a SQLite store and none of the sealed
// captures in a clean one, reporting locations only. Each SQLite file is in a temporary directory
// removed after.
import { appendFileSync, copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { StoreScope } from "@heniochos/contracts";
import {
  LEDGER_INVARIANTS,
  type StoreAdapter,
  checkLedger,
  createLedger,
  createMemoryStore,
  fixtureTime,
} from "@heniochos/ledger";
import {
  STORE_FILE_KINDS,
  type SqliteStore,
  openSqliteStore,
  scanStoreFiles,
  storeFiles,
} from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { CHECKER_REGISTRY, CORRUPTIONS, cleanStore } from "./fixtures/checker.fixture.js";
import { CONVERSATION, H } from "./fixtures/drafts.fixture.js";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t72",
  storeEpoch: 0,
} as StoreScope;
const dir = mkdtempSync(join(tmpdir(), "heniochos-t72-check-"));
const opened: SqliteStore[] = [];
const closeStore = (s: SqliteStore) => (opened.splice(opened.indexOf(s), 1), s.close());
afterAll(() => {
  opened.forEach((s) => s.close());
  rmSync(dir, { recursive: true, force: true });
});
const sqlite = (name: string): SqliteStore =>
  ((s) => (opened.push(s), s))(openSqliteStore({ scope: SCOPE, path: join(dir, name) }));
const STORES: readonly [string, () => StoreAdapter][] = [
  ["memory", () => createMemoryStore({ scope: SCOPE })],
  ["sqlite", () => sqlite(`check-${opened.length}.db`)],
];
const check = (s: StoreAdapter) => checkLedger(s, { registry: CHECKER_REGISTRY });

describe.each(STORES)("the ledger invariant checker over the %s store (AC4)", (_name, open) => {
  it("reports no violation on the clean fixture ledger, having read every stream", async () => {
    const store = open();
    await cleanStore(store);
    const report = await check(store);
    expect(report.violations).toEqual([]);
    expect([report.streams, report.records]).toEqual([3, 11]);
  });

  it("reports exactly one violation for each seeded corruption, named for its invariant and source row", async () => {
    const store = open();
    const facts = await cleanStore(store);
    expect(CORRUPTIONS.map((c) => c.invariant)).toEqual(LEDGER_INVARIANTS.map((i) => i.id));
    for (const c of CORRUPTIONS) {
      const { violations } = await check(await c.seed(store, facts));
      const source = LEDGER_INVARIANTS.find((i) => i.id === c.invariant)?.source;
      expect(
        violations.map((v) => [v.invariant, v.source]),
        c.invariant,
      ).toEqual([[c.invariant, source]]);
      expect(violations[0]?.stream, c.invariant).toMatch(/^(run|control)\//u);
    }
  }, 60_000);
});

describe("the checker over bytes changed at rest in a SQLite file (AC4)", () => {
  it("names the missing blob and the changed body, and nothing else", async () => {
    const path = join(dir, "at-rest.db");
    const store = sqlite("at-rest.db");
    const facts = await cleanStore(store);
    const db = new DatabaseSync(path);
    db.prepare("DELETE FROM blobs WHERE digest = ?").run(facts.captured);
    db.prepare("UPDATE events SET body = ? WHERE seq = 3 AND body = ?").run('{"n":7}', '{"n":1}');
    db.close();
    const reopened = sqlite("at-rest.db");
    const found = (await check(reopened)).violations.map((v) => `${v.invariant} ${v.seq}`);
    expect(found.sort()).toEqual(["chain-links 3", "content-resolves 4"]);
  });
});

describe("the checker over a stream the store cannot read back (AC4)", () => {
  it("reports it once, as chain-links at the first unread position", async () => {
    const store = createMemoryStore({ scope: SCOPE });
    const facts = await cleanStore(store);
    const failing: StoreAdapter = {
      ...store,
      async *read(s, range) {
        let n = 0;
        for await (const e of store.read(s, range)) {
          n += 1;
          if (JSON.stringify(s) === JSON.stringify(facts.closed) && n === 3) {
            throw new Error("unreadable");
          }
          yield e;
        }
      },
    };
    const found = (await check(failing)).violations.map((v) => [v.invariant, v.seq, v.reason]);
    expect(found).toEqual([["chain-links", 3, "record_unreadable"]]);
  });
});

describe("the captured-content byte scan (AC4; D-T33-1's scan)", () => {
  const canary = (t: string) => new TextEncoder().encode(t);
  const CAPTURES = ["checker fixture capture, kept", "checker fixture capture, redacted"];

  it("finds none of the sealed captures in any file of a clean store, open or closed", async () => {
    const store = sqlite("scan-clean.db");
    await cleanStore(store);
    const files = storeFiles(join(dir, "scan-clean.db"));
    expect(files.map((f) => f.kind)).toEqual(["database", "wal", "shm"]);
    expect(scanStoreFiles(files, CAPTURES.map(canary)).findings).toEqual([]);
    closeStore(store);
    const closed = storeFiles(join(dir, "scan-clean.db"));
    expect(scanStoreFiles(closed, CAPTURES.map(canary)).findings).toEqual([]);
  });

  it("finds a seeded canary in each store file kind, ledger and projection, reporting where and never what", () => {
    sqlite("scan-seed.db");
    const original = storeFiles(join(dir, "scan-seed.db"));
    // A copy of each file the store has, and a stand-in for a kind it has not (a rollback journal), each with the canary written in.
    const files = STORE_FILE_KINDS.flatMap((kind) =>
      (["ledger", "projection"] as const).map((role) => {
        const path = join(dir, `seeded-${role}.db${kind === "database" ? "" : `-${kind}`}`);
        const from = original.find((f) => f.kind === kind);
        if (from) {
          copyFileSync(from.path, path);
        } else {
          writeFileSync(path, new Uint8Array(64));
        }
        appendFileSync(path, "SEEDED-CANARY-T72");
        return { path, kind, role };
      }),
    );
    const report = scanStoreFiles(files, [canary("SEEDED-CANARY-T72")]);
    expect(report.findings.map((f) => `${f.role} ${f.kind}`).sort()).toEqual(
      files.map((f) => `${f.role} ${f.kind}`).sort(),
    );
    expect(report.findings.every((f) => f.canary === 0 && f.offset > 0)).toBe(true);
    expect(JSON.stringify(report)).not.toContain("SEEDED-CANARY");
    expect(() => scanStoreFiles(files, [new Uint8Array(0)])).toThrow(/canary/u);
  });

  it("finds plaintext a writer put inline in metadata, in the WAL the ledger wrote", async () => {
    const store = sqlite("scan-inline.db");
    const ledger = createLedger(
      {},
      { store, registry: CHECKER_REGISTRY, timers: fixtureTime().timers },
    );
    const w = await ledger.createRun(
      {
        conversation: CONVERSATION,
        principal: "unknown",
        participantClass: "native",
        start: "started",
      } as never,
      [{ part: "_fixture" }],
    );
    if (!w.ok) {
      throw new Error("createRun refused");
    }
    await w.value.append([
      {
        kind: "_fixture.note.recorded",
        schema: { id: "heniochos/fixture/checker@1", digest: H("a") },
        payload: { text: "INLINE-CANARY-T72" },
      } as never,
    ]);
    const report = scanStoreFiles(storeFiles(join(dir, "scan-inline.db")), [
      canary("INLINE-CANARY-T72"),
    ]);
    expect(report.findings.map((f) => f.kind)).toContain("wal");
  });
});
