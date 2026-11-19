// T24 AC1–AC4 and AC6 on the SQLite store, at the database itself: the settings it opens with and
// reads back, the durable profile at admission, the normalized rows against the memory store's
// envelopes, the tenant and StoreId qualifiers, and the chain against bytes changed under the store;
// and T25 AC5, the maintenance fence kept apart from the writer fence in the schemas and the tables.
// Every database is a file in a temporary directory that is removed after the tests.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  type ContentRef,
  RefusedError,
  type RunRef,
  type StoreScope,
  type StreamRef,
  canonicalize,
} from "@heniochos/contracts";
import type { EventDraft, RunHeader } from "@heniochos/contracts/run";
import {
  EFFECT_CAPABLE_RUN,
  type RunLedger,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  emptyHead,
} from "@heniochos/ledger";
import {
  type SqliteSettings,
  type SqliteStore,
  type SqliteStoreConfig,
  durabilityOf,
  openSqliteStore,
} from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 0,
} as StoreScope;
/** A created run's writer: a refusal fails the test with an error that carries it. */
const writerOf = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) {
    throw new Error("the run was not created", { cause: r.error });
  }
  return r.value;
};
const KINDS = [
  { kind: "_acme.note.recorded", contentSlots: [] },
  { kind: "_acme.content.attached", contentSlots: ["content"] },
].map((k) => ({
  ...k,
  prefix: "_acme",
  owner: "_acme",
  category: "durable-event",
  durability: "durable",
  streams: ["run", "control"],
  status: "adopter-registered",
  versions: [1],
  retention: "eval",
  maxBodyBytes: 1024,
  tier: "C0",
  intent: false,
  sources: ["test"],
})) as never;
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "p-7",
  participantClass: "native",
  correlate: { experiment: "exp-1" },
  start: "started",
} as RunHeader;
const PRODUCERS = [{ part: "_acme", version: "1.2.3" }];
const note = (n: unknown, extra: Partial<EventDraft> = {}) =>
  ({
    kind: "_acme.note.recorded",
    schema: { id: "heniochos/acme/note@1", digest: `sha256:${"a".repeat(64)}` },
    payload: { n },
    ...extra,
  }) as EventDraft;
const content = (c: string) =>
  ({
    origin: SCOPE,
    erasureScope: "conv-1",
    epoch: 1,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as ContentRef;
const attached = (c: string) =>
  ({
    kind: "_acme.content.attached",
    schema: { id: "heniochos/acme/attached@1", digest: `sha256:${"b".repeat(64)}` },
    payload: { content: content(c) },
  }) as EventDraft;
const DARWIN = process.platform === "darwin";

const dir = mkdtempSync(join(tmpdir(), "heniochos-t24-sqlite-"));
const opened: { close(): void }[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
let files = 0;
const file = () => join(dir, `s${(files += 1)}.db`);
const open = (config: Partial<SqliteStoreConfig> = {}): SqliteStore =>
  ((s) => (opened.push(s), s))(
    openSqliteStore({ scope: SCOPE, path: file(), busyTimeoutMs: 1000, ...config }),
  );
const raw = (path: string) => ((d) => (opened.push(d), d))(new DatabaseSync(path));
/** A fixed clock and a seeded random source, so two ledgers mint the same ids and stamps. */
const fixed = () => {
  let seed = 7;
  return {
    clock: { now: () => 1_762_000_000_000 },
    random: { next: () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647 },
  };
};
const ledgerOver = (store: StoreAdapter, deterministic = false): RunLedger =>
  createLedger({ extensions: KINDS }, { store, ...(deterministic ? fixed() : {}) });
const refusalOf = (f: () => unknown): string | null => {
  try {
    f();
    return null;
  } catch (e) {
    return e instanceof RefusedError ? e.refusal.code : "untyped";
  }
};
const runOf = (run: RunRef): StreamRef => ({ kind: "run", ref: run });
const all = async (l: RunLedger, s: StreamRef) => {
  const out = [];
  for await (const e of l.reader.stream(s)) {
    out.push(e);
  }
  return out;
};

describe("open settings, recorded on every run (AC1; REQ-PLAT-102, REQ-RUN-205)", () => {
  it("reads back WAL, synchronous=FULL, fullfsync on and foreign keys on, and states its durability from them", () => {
    const s = open();
    const v = new DatabaseSync(":memory:");
    const version = v.prepare("SELECT sqlite_version() AS v").get()?.v;
    v.close();
    expect(s.settings()).toEqual({
      sqliteVersion: version,
      journalMode: "wal",
      synchronous: "FULL",
      fullfsync: true,
      foreignKeys: true,
      busyTimeoutMs: 1000,
      durability: "durable",
    });
    const caps = s.describe().capabilities;
    expect([caps.durability.mode, caps.durableCommit]).toEqual([
      DARWIN ? "sqlite-wal-full-fullfsync" : "sqlite-wal-full",
      true,
    ]);
    expect(caps.atomicFencedAppend).toBe(true);
  });

  it("records sqlite_version() and the opened settings in every run's metadata", async () => {
    const s = open();
    const l = ledgerOver(s);
    const writers = [];
    for (let i = 0; i < 3; i += 1) {
      writers.push(writerOf(await l.createRun(HEADER, PRODUCERS)));
    }
    const { sqliteVersion } = s.settings();
    for (const w of writers) {
      expect(s.runMetadata(w.run)).toEqual({
        run: w.run.run,
        conversation: HEADER.conversation,
        principal: "p-7",
        participantClass: "native",
        correlate: { experiment: "exp-1" },
        settings: {
          sqliteVersion,
          journalMode: "wal",
          synchronous: "FULL",
          fullfsync: true,
          durability: "durable",
        },
      });
    }
    expect(
      s.runMetadata({ ...writers[0]?.run, scope: { ...SCOPE, store: "store-2" } } as RunRef),
    ).toBeUndefined();
  });

  it("refuses durability 'process' unless the deployment grants it, and records synchronous=NORMAL on the run when it does", async () => {
    expect(refusalOf(() => open({ durability: "process" }))).toBe(
      "process_durability_not_configured",
    );
    expect(
      refusalOf(() => open({ durability: "process", deployment: { processDurability: false } })),
    ).toBe("process_durability_not_configured");
    const s = open({ durability: "process", deployment: { processDurability: true } });
    expect([s.settings().synchronous, s.settings().durability]).toEqual(["NORMAL", "process"]);
    const w = await ledgerOver(s).createRun(HEADER, PRODUCERS);
    expect(w.ok && s.runMetadata(w.value.run)?.settings).toMatchObject({
      synchronous: "NORMAL",
      durability: "process",
      journalMode: "wal",
    });
    expect([
      s.describe().capabilities.durability.mode,
      s.describe().capabilities.durableCommit,
    ]).toEqual(["sqlite-wal-normal", false]);
  });

  it("refuses invalid configuration, an unopenable path, settings no mode describes, a newer schema, and a file that holds another store scope", () => {
    expect(refusalOf(() => open({ busyTimeoutMs: 0 }))).toBe("config_invalid");
    expect(refusalOf(() => open({ path: "" }))).toBe("config_invalid");
    expect(refusalOf(() => open({ path: join(dir, "missing", "x.db") }))).toBe("store_open_failed");
    // An in-memory database reads back journal_mode=memory: no durability mode describes it, so it never opens as a store.
    expect(refusalOf(() => open({ path: ":memory:" }))).toBe("store_settings_unmet");
    const newer = file();
    const d = new DatabaseSync(newer);
    d.exec("PRAGMA user_version=2");
    d.close();
    expect(refusalOf(() => openSqliteStore({ scope: SCOPE, path: newer }))).toBe(
      "store_schema_newer",
    );
    const path = file();
    opened.push(openSqliteStore({ scope: SCOPE, path }));
    for (const other of [
      { store: "store-2" },
      { tenant: "ten-2" },
      { storeEpoch: 1 },
      { deployment: "dep-2" },
    ]) {
      expect(
        refusalOf(() => openSqliteStore({ scope: { ...SCOPE, ...other } as StoreScope, path })),
        JSON.stringify(other),
      ).toBe("store_scope_mismatch");
    }
    const [again, third] = [
      openSqliteStore({ scope: SCOPE, path }),
      openSqliteStore({ scope: SCOPE, path }),
    ];
    opened.push(again, third);
    expect(again.describe().createdAt).toBe(third.describe().createdAt);
  });
});

describe("the durable profile at admission (AC2; REQ-PLAT-303)", () => {
  const MODEL_ONLY = { feature: "run.model-only", needs: ["atomicFencedAppend"] } as const;
  const settings = (over: Partial<SqliteSettings> = {}): SqliteSettings => ({
    sqliteVersion: "3.53.4",
    journalMode: "wal",
    synchronous: "FULL",
    fullfsync: true,
    foreignKeys: true,
    busyTimeoutMs: 5000,
    durability: "durable",
    ...over,
  });

  it("derives the mode and the durable profile from a read-back, per platform", () => {
    const at = (p: string, o: Partial<SqliteSettings> = {}) =>
      Object.values(durabilityOf(settings(o), p));
    expect(at("darwin")).toEqual(["sqlite-wal-full-fullfsync", true]);
    expect(at("darwin", { fullfsync: false })).toEqual(["sqlite-wal-full", false]);
    expect(at("linux", { fullfsync: false })).toEqual(["sqlite-wal-full", true]);
    expect(at("linux")).toEqual(["sqlite-wal-full", true]);
    expect(at("darwin", { synchronous: "EXTRA" })).toEqual(["sqlite-wal-full-fullfsync", true]);
    for (const p of ["darwin", "linux"]) {
      expect(at(p, { synchronous: "NORMAL" })).toEqual(["sqlite-wal-normal", false]);
      expect(at(p, { foreignKeys: false })[1]).toBe(false);
      expect(at(p, { journalMode: "delete" })[1]).toBe(false);
    }
  });

  it("admits an effect-capable run on a durable store and refuses it, typed, on a process store; a model-only run is unaffected", () => {
    const durable = ledgerOver(open());
    expect(durable.admit(EFFECT_CAPABLE_RUN).kind).toBe("admitted");
    const proc = ledgerOver(
      open({ durability: "process", deployment: { processDurability: true } }),
    );
    expect(proc.admit(EFFECT_CAPABLE_RUN)).toMatchObject({
      kind: "refused",
      code: "store_capability_missing",
      missing: ["durableCommit"],
    });
    expect(proc.admit(MODEL_ONLY).kind).toBe("admitted");
    const memory = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) });
    expect([memory.admit(EFFECT_CAPABLE_RUN).kind, memory.admit(MODEL_ONLY).kind]).toEqual([
      "refused",
      "admitted",
    ]);
  });

  it("reads the settings back at each admission: a read-back that no longer meets the profile refuses the next effect-capable run", () => {
    const s = open();
    let readBack = s.settings();
    // A store whose connection now reads back other settings, as a changed pragma or filesystem would make it.
    const drifting: StoreAdapter = {
      ...s,
      describe() {
        const d = s.describe();
        const x = durabilityOf(readBack, process.platform);
        return {
          ...d,
          capabilities: {
            ...d.capabilities,
            durableCommit: x.durableCommit,
            durability: { ...d.capabilities.durability, mode: x.mode },
          },
        };
      },
    };
    const l = ledgerOver(drifting);
    expect(l.admit(EFFECT_CAPABLE_RUN).kind).toBe("admitted");
    readBack = { ...readBack, synchronous: "NORMAL", fullfsync: false };
    const refused = l.admit(EFFECT_CAPABLE_RUN);
    expect(refused).toMatchObject({
      kind: "refused",
      code: "store_capability_missing",
      missing: ["durableCommit"],
    });
    expect(l.admit(MODEL_ONLY).kind).toBe("admitted");
  });
});

describe("normalized rows and one logical schema (AC3; REQ-RUN-209, REQ-RUN-245)", () => {
  const columns = (path: string, table: string) =>
    (raw(path).prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(
      (c) => c.name,
    );

  it("keeps per-event fields on the event row, run constants on the run row, and producers in their own table", () => {
    const path = file();
    opened.push(openSqliteStore({ scope: SCOPE, path }));
    const events = columns(path, "events");
    expect(events).toEqual([
      "tenant",
      "store",
      "stream",
      "seq",
      "kind",
      "schema_id",
      "schema_digest",
      "commit_id",
      "at",
      "producer",
      "context",
      "turn",
      "step",
      "effect",
      "child_run",
      "causes",
      "evidence",
      "attrs",
      "body",
      "hash",
    ]);
    for (const run of [
      "conversation",
      "principal",
      "correlate",
      "participant_class",
      "durability",
      "retention",
      "part",
      "instance",
      "version",
      "participant",
      "previous",
    ]) {
      expect(events, run).not.toContain(run);
    }
    expect(columns(path, "runs")).toEqual(
      expect.arrayContaining([
        "conversation",
        "principal",
        "correlate",
        "participant_class",
        "sqlite_version",
        "journal_mode",
        "synchronous",
        "fullfsync",
        "durability",
      ]),
    );
    expect(columns(path, "producers")).toEqual([
      "tenant",
      "store",
      "id",
      "part",
      "instance",
      "version",
      "participant",
    ]);
    const fks = raw(path).prepare("PRAGMA foreign_key_list(events)").all() as {
      table: string;
      from: string;
    }[];
    expect(
      fks
        .filter((f) => f.table === "producers")
        .map((f) => f.from)
        .sort(),
    ).toEqual(["producer", "store", "tenant"]);
    for (const k of ["durability", "retention"]) {
      expect(
        columns(path, "streams").concat(columns(path, "runs").filter((c) => c !== "durability")),
      ).not.toContain(k);
    }
  });

  it("reads back the same logical envelopes as the memory store for the same appends", async () => {
    const script = async (store: StoreAdapter) => {
      const l = ledgerOver(store, true);
      const writer = writerOf(await l.createRun(HEADER, PRODUCERS));
      await writer.append([
        note(1, { scope: { turn: 1, step: 1 } } as never),
        note(2, {
          scope: { step: 2, effect: 1, childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61" },
        } as never),
      ]);
      const [first] = await all(l, runOf(writer.run));
      await writer.append([
        note(3, {
          causes: [{ stream: runOf(writer.run), seq: 1, hash: first?.hash }],
          attrs: { resource: "not-applicable" },
        } as never),
        attached("c"),
      ]);
      const c: StreamRef = {
        kind: "control",
        ref: { scope: SCOPE, partition: "principal-1", domain: "operations", stream: "s-1" },
      } as StreamRef;
      await l.transact([{ to: { stream: c, expected: emptyHead(c) }, group: [note("op")] }], {
        producers: [{ part: "_acme" }],
        conversation: "conv-other",
        correlate: { trial: "tr-1" },
      } as never);
      // A run-stream group written under another conversation than the run's keeps that conversation.
      await l.transact(
        [{ to: { stream: runOf(writer.run), expected: writer.head, fence: 1 }, group: [note(4)] }],
        {
          producers: [{ part: "_acme", instance: "acme-main" }],
          conversation: "conv-elsewhere",
        } as never,
      );
      return [...(await all(l, runOf(writer.run))), ...(await all(l, c))];
    };
    const memory = await script(createMemoryStore({ scope: SCOPE }));
    const sqlite = await script(open());
    expect(memory.length).toBe(8);
    expect(sqlite).toEqual(memory);
    expect(
      sqlite.map((e) => canonicalize(e).ok && (canonicalize(e) as { value: string }).value),
    ).toEqual(memory.map((e) => (canonicalize(e) as { value: string }).value));
    expect(Object.isFrozen(sqlite[2]?.payload)).toBe(true);
  });
});

describe("tenant and StoreId qualifiers (AC4; REQ-PLAT-501)", () => {
  it("qualifies every table by tenant and StoreId, enforces foreign keys, and rejects a row under another StoreId", async () => {
    const path = file();
    const s = openSqliteStore({ scope: SCOPE, path });
    opened.push(s);
    const w = await ledgerOver(s).createRun(HEADER, PRODUCERS);
    expect(w.ok && s.settings().foreignKeys).toBe(true);
    const db = raw(path);
    const tables = (
      db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all() as { name: string }[]
    ).map((t) => t.name);
    expect(tables.sort()).toEqual([
      "blobs",
      "contexts",
      "events",
      "intents",
      "producers",
      "runs",
      "stores",
      "streams",
    ]);
    for (const t of tables) {
      const cols = (db.prepare(`PRAGMA table_info(${t})`).all() as { name: string; pk: number }[])
        .filter((c) => c.pk > 0)
        .map((c) => c.name);
      expect(cols.slice(0, 2), t).toEqual(["tenant", "store"]);
      if (t === "stores") {
        continue;
      }
      const fks = db.prepare(`PRAGMA foreign_key_list(${t})`).all() as {
        from: string;
        to: string;
      }[];
      expect(fks.length, t).toBeGreaterThan(0);
      for (const id of new Set(fks.map((f) => (f as unknown as { id: number }).id))) {
        expect(
          fks
            .filter((f) => (f as unknown as { id: number }).id === id)
            .map((f) => f.from)
            .slice(0, 2)
            .sort(),
          t,
        ).toEqual(["store", "tenant"]);
      }
    }
    expect(db.prepare("PRAGMA foreign_keys").get()?.foreign_keys).toBe(1);
    const row = db.prepare("SELECT * FROM events LIMIT 1").get() as Record<
      string,
      string | number | null
    >;
    const insert = (over: Record<string, string | number>) => () =>
      db
        .prepare(
          `INSERT INTO events VALUES (${Object.keys(row)
            .map(() => "?")
            .join(", ")})`,
        )
        .run(...Object.values({ ...row, seq: 99, ...over }));
    expect(insert({ store: "store-2" })).toThrow(/FOREIGN KEY/u);
    expect(insert({ tenant: "ten-2" })).toThrow(/FOREIGN KEY/u);
    expect(() =>
      db
        .prepare(
          "INSERT INTO streams VALUES ('ten-1', 'store-2', 9, 'run/x', '{}', 1, 0, 'h', NULL, NULL)",
        )
        .run(),
    ).toThrow(/FOREIGN KEY/u);
    expect(insert({})).not.toThrow();
  });
});

describe("the chain against bytes changed under the store (AC6; REQ-RUN-230)", () => {
  it("reports the first bad position for a changed byte in any covered column, ignores content bytes, and moves with an artifact reference", async () => {
    const path = file();
    const s = openSqliteStore({ scope: SCOPE, path });
    opened.push(s);
    const l = ledgerOver(s);
    const w = await l.createRun(HEADER, PRODUCERS);
    if (!w.ok) {
      throw new Error("header refused");
    }
    await w.value.append([
      note(1, {
        scope: { turn: 1, step: 1, effect: 1, childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61" },
      } as never),
      note(2),
    ]);
    await w.value.append([attached("c"), note(3)]);
    await s.commit({
      commit: "blob-1",
      writes: [],
      blobs: [{ digest: content("c").digest, bytes: new Uint8Array([1, 2, 3]) }],
    });
    const c: StreamRef = {
      kind: "control",
      ref: { scope: SCOPE, partition: "principal-1", domain: "trace", stream: "s-1" },
    } as StreamRef;
    await l.transact([{ to: { stream: c, expected: emptyHead(c) }, group: [note("op")] }], {
      producers: [{ part: "_acme" }],
      conversation: "conv-other",
    });
    const s1 = runOf(w.value.run);
    expect(await l.verify(s1)).toMatchObject({ kind: "verified", checked: 6 });
    const db = raw(path);
    const where = "WHERE stream = (SELECT stream FROM runs WHERE run = ?) AND seq = ?";
    const value = (col: string, seq: number) =>
      db.prepare(`SELECT ${col} AS v FROM events ${where}`).get(w.value.run.run, seq)?.v;
    const set = (col: string, seq: number, v: unknown) =>
      db.prepare(`UPDATE events SET ${col} = ? ${where}`).run(v as never, w.value.run.run, seq);
    // One byte changed in each stored column of the event at seq 3, then put back.
    const flip = (v: unknown): unknown =>
      typeof v === "number"
        ? v + 1
        : typeof v === "string"
          ? `${v.slice(0, -2)}${v.at(-2) === "1" ? "2" : "1"}${v.at(-1)}`
          : v;
    const other = (col: string): number =>
      Number(
        db
          .prepare(`SELECT max(id) AS v FROM ${col === "producer" ? "producers" : "contexts"}`)
          .get()?.v,
      );
    const results: Record<string, unknown> = {};
    for (const col of [
      "seq",
      "kind",
      "schema_id",
      "schema_digest",
      "commit_id",
      "at",
      "producer",
      "context",
      "turn",
      "step",
      "effect",
      "child_run",
      "causes",
      "evidence",
      "attrs",
      "body",
      "hash",
    ]) {
      const before = value(col, 3);
      const swap = (c: string) => (before === other(c) ? 1 : other(c));
      set(
        col,
        3,
        col === "seq" ? 99 : col === "producer" || col === "context" ? swap(col) : flip(before),
      );
      const report = await l.verify(s1);
      results[col] = report.kind === "broken" && report.firstBad === 3 ? "first-bad" : report;
      if (col === "seq") {
        set("seq", 99, 3);
      } else {
        set(col, 3, before);
      }
    }
    expect(
      Object.values(results).every((r) => r === "first-bad"),
      JSON.stringify(results),
    ).toBe(true);
    expect(await l.verify(s1)).toMatchObject({ kind: "verified", checked: 6 });
    // Run constants and producer identity live in their own rows, and the chain covers them there.
    db.prepare("UPDATE runs SET conversation = 'conv-x' WHERE run = ?").run(w.value.run.run);
    expect(await l.verify(s1)).toMatchObject({
      kind: "broken",
      firstBad: 1,
      reason: "hash_mismatch",
    });
    db.prepare("UPDATE runs SET conversation = ? WHERE run = ?").run(
      HEADER.conversation,
      w.value.run.run,
    );
    db.prepare(
      "UPDATE producers SET version = '9.9.9' WHERE part = '_acme' AND version = '1.2.3'",
    ).run();
    expect(await l.verify(s1)).toMatchObject({ kind: "broken", firstBad: 3 });
    db.prepare("UPDATE producers SET version = '1.2.3' WHERE version = '9.9.9'").run();
    // Content bytes are outside the chain; an artifact reference is inside it.
    db.prepare("UPDATE blobs SET bytes = ?").run(new Uint8Array([9]));
    expect([...((await s.blob(content("c").digest)) ?? [])]).toEqual([9]);
    expect(await l.verify(s1)).toMatchObject({ kind: "verified", checked: 6 });
    set("body", 5, (value("body", 5) as string).replace("cccc", "dddd"));
    expect(await l.verify(s1)).toMatchObject({
      kind: "broken",
      firstBad: 5,
      reason: "hash_mismatch",
    });
    expect(
      await l.verify(s1, { anchor: { seq: 5, hash: (await all(l, s1))[4]?.hash as never } }),
    ).toMatchObject({ kind: "verified", from: 5, checked: 1 });
    db.prepare(
      "DELETE FROM events WHERE stream = (SELECT stream FROM runs WHERE run = ?) AND seq = 6",
    ).run(w.value.run.run);
    expect(
      await l.verify(s1, { anchor: { seq: 5, hash: (await all(l, s1))[4]?.hash as never } }),
    ).toMatchObject({ kind: "broken", firstBad: 6, reason: "head_mismatch" });
    expect(await l.verify(c)).toMatchObject({ kind: "verified", checked: 1 });
  }, 30_000);
});

describe("the maintenance fence and the writer fence never share a record (T25 AC5)", () => {
  const MAINTENANCE = ["generation", "purpose", "drainMs", "outcome", "minWriter", "minReader"];
  const WRITER = ["fence", "previousFence", "holder", "previous", "instance", "expiresAt", "lease"];
  const schema = (id: string) =>
    JSON.parse(
      readFileSync(
        new URL(
          `../../contracts/schemas/${id.replace(/^heniochos\//u, "").replace("@", ".")}.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    ) as { properties?: object; anyOf?: unknown[] };
  const members = (x: { properties?: object; anyOf?: unknown[] }): string[] => [
    ...Object.keys(x.properties ?? {}),
    ...(x.anyOf ?? []).flatMap((m) => members(m as never)),
  ];

  it("names no writer fence, lease or holder in a maintenance record, and no maintenance member in a writer-fence record", () => {
    for (const id of [
      "heniochos/ledger/maintenance-fence-taken@1",
      "heniochos/ledger/maintenance-fence-released@1",
      "heniochos/ledger/migration-step-applied@1",
    ]) {
      expect(
        members(schema(id)).filter((m) => WRITER.includes(m)),
        id,
      ).toEqual([]);
    }
    for (const id of [
      "heniochos/writer-fence@1",
      "heniochos/lease-holder@1",
      "heniochos/lease-status@1",
      "heniochos/ledger/run-resumed@1",
      "heniochos/takeover-refusal@1",
      "heniochos/ledger/run-started@1",
    ]) {
      expect(
        members(schema(id)).filter((m) => MAINTENANCE.includes(m)),
        id,
      ).toEqual([]);
    }
  });

  it("keeps the maintenance fence and minimum versions on the store row, the writer fence on the stream row and the lease on the run row", () => {
    const path = file();
    opened.push(openSqliteStore({ scope: SCOPE, path }));
    const cols = (t: string) =>
      (raw(path).prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name);
    expect(cols("stores")).toEqual(
      expect.arrayContaining([
        "min_writer",
        "min_reader",
        "maintenance_generation",
        "maintenance_fenced",
      ]),
    );
    expect(cols("runs")).toEqual(
      expect.arrayContaining([
        "lease_host",
        "lease_pid",
        "lease_process_start",
        "lease_instance",
        "lease_expires_at",
        "lease_released",
      ]),
    );
    expect(cols("streams")).toContain("fence");
    for (const t of ["streams", "runs", "events", "intents"]) {
      expect(
        cols(t).filter((c) => /maintenance|^min_/u.test(c)),
        t,
      ).toEqual([]);
    }
    for (const t of ["stores", "streams", "events"]) {
      expect(
        cols(t).filter((c) => c.startsWith("lease_")),
        t,
      ).toEqual([]);
    }
    for (const t of ["stores", "runs"]) {
      expect(cols(t), t).not.toContain("fence");
    }
  });
});
