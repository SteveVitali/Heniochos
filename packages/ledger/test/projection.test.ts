// T38 AC1, AC2 and AC7's reduce-order fixture (REQ-RUN-109, -240, -242, -446; SD-069, SD-187): the
// projection runner, P-search, the projection stores and the rebuild check, on the memory and SQLite
// stores. These cases read through the `LedgerReader` seam, not the store adapter, so they live in
// the package suite rather than the shared store conformance suite (ADR-156).
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type EventEnvelope, type JsonValue, type RunRef, check } from "@heniochos/contracts";
import { PROJECTION_DROPPABLE_FIELDS, type Projection } from "@heniochos/contracts/run";
import {
  LIVE_DECLARATION,
  type ProjectionStore,
  type RunLedger,
  SEARCH_PROJECTION,
  type SearchRow,
  type StoredRow,
  assertRebuildEqualsIncremental,
  createLedger,
  createMemoryProjectionStore,
  createMemoryStore,
  createProjector,
  ledgerFeed,
  perturbFeed,
} from "@heniochos/ledger";
import { openSqliteProjectionStore, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { SCOPE, twoRuns } from "./fixtures/projection.fixture.js";
import { LEDGER_PROJECTION_CASES } from "./projection-cases.js";

const dir = mkdtempSync(join(tmpdir(), "heniochos-t38-projection-"));
const closers: (() => void)[] = [];
afterAll(() => {
  for (const c of closers) {
    c();
  }
  rmSync(dir, { recursive: true, force: true });
});
let files = 0;
const sqliteProjections = (path = join(dir, `p-${(files += 1)}.db`)) => {
  const s = openSqliteProjectionStore({ path });
  closers.push(() => s.close());
  return s;
};
const STORES = [
  {
    name: "memory",
    ledger: () => createLedger({}, { store: createMemoryStore({ scope: SCOPE }) }),
    projections: (): ProjectionStore => createMemoryProjectionStore(),
  },
  {
    name: "SQLite",
    ledger: () => {
      const s = openSqliteStore({ scope: SCOPE, path: join(dir, `l-${(files += 1)}.db`) });
      closers.push(() => s.close());
      return createLedger({}, { store: s });
    },
    projections: (): ProjectionStore => sqliteProjections(),
  },
];
const code = (e: unknown) => (e as { refusal?: { code: string } }).refusal?.code;
const thrown = async (f: () => Promise<unknown>) =>
  f().then(
    () => undefined,
    (e: unknown) => code(e),
  );
/** A store that drops the idempotency key's applied position: no cursor, and every step writes. */
function droppingPositions(): ProjectionStore {
  const rows = new Map<string, StoredRow>();
  return {
    schema: async () => 1,
    cursor: async () => 0,
    rows: async (_p, run) => [...rows.values()].filter((r) => run === undefined || r.run === run),
    apply: async (_p, _v, run, seq, upserts) => (
      upserts.forEach((u) =>
        rows.set(JSON.stringify([run, u.key]), { run, key: u.key, seq, row: u.row }),
      ),
      true
    ),
    clear: async () => rows.clear(),
    bound: async () => undefined,
    bind: async () => undefined,
  };
}

describe.each(STORES)(
  "the projection runner on the $name store (AC1)",
  ({ ledger: makeLedger, projections }) => {
    it("keeps P-search after each commit equal to a rebuild from empty, and to one in-order pass under redelivery and reordering", async () => {
      const ledger = makeLedger();
      const followed = createProjector(SEARCH_PROJECTION, {
        reader: ledger.reader,
        store: projections(),
      });
      const stop = followed.follow(ledger);
      const runs = await twoRuns(ledger);
      await followed.idle();
      stop();
      expect(await assertRebuildEqualsIncremental(followed, runs, ledger.reader)).toEqual({
        runs: 2,
        rows: 2,
      });
      const [a, b] = (await Promise.all(runs.map((r) => followed.row(r)))) as SearchRow[];
      expect([
        a?.status,
        a?.outcome,
        a?.modelCalls,
        a?.modelFailures,
        b?.status,
        b?.modelCalls,
        b?.outcome,
      ]).toEqual(["ended", "completed", 2, 1, "running", 1, null]);
      const faulted = createProjector(SEARCH_PROJECTION, {
        reader: ledger.reader,
        store: projections(),
      });
      await faulted.consume(
        perturbFeed(ledgerFeed(ledger.reader, runs), { redeliver: () => 2, reorderWindow: 5 }),
      );
      expect(await faulted.rows()).toEqual(await followed.rows());
      expect((await faulted.cursor(runs[0] as RunRef)).seq).toBe(
        (await ledger.reader.head(runs[0] as RunRef)).seq,
      );
    });

    it("ignores an update at or below a run's cursor, keyed by run and key with the applied position", async () => {
      const s = projections();
      expect(await s.apply("P-test", 1, "run-1", 5, [{ key: "", row: { n: 5 } }])).toBe(true);
      expect([
        await s.apply("P-test", 1, "run-1", 3, [{ key: "", row: { n: 3 } }]),
        await s.apply("P-test", 1, "run-1", 5, [{ key: "", row: { n: 6 } }]),
      ]).toEqual([false, false]);
      expect(await s.apply("P-test", 1, "run-2", 1, [{ key: "step-1", row: { n: 1 } }])).toBe(true);
      expect(await s.rows("P-test")).toEqual([
        { run: "run-1", key: "", seq: 5, row: { n: 5 } },
        { run: "run-2", key: "step-1", seq: 1, row: { n: 1 } },
      ]);
      expect([
        await s.cursor("P-test", "run-1"),
        await s.cursor("P-test", "run-3"),
        await s.schema("P-test"),
      ]).toEqual([5, 0, 1]);
    });

    it("fails the rebuild check on a store that drops the idempotency key's applied position", async () => {
      const ledger = makeLedger();
      const mutant = createProjector(SEARCH_PROJECTION, {
        reader: ledger.reader,
        store: droppingPositions(),
      });
      const runs = await twoRuns(ledger);
      await mutant.consume(perturbFeed(ledgerFeed(ledger.reader, runs), { redeliver: () => 1 }));
      expect(await thrown(() => assertRebuildEqualsIncremental(mutant, runs, ledger.reader))).toBe(
        "rebuild_mismatch",
      );
    });
  },
);

describe("the projection contract (AC1, AC2)", () => {
  it("gives no part a way to write a row: the projector takes none, and a made-up feed item changes nothing", async () => {
    const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) });
    const runs = await twoRuns(ledger);
    const p = createProjector(SEARCH_PROJECTION, {
      reader: ledger.reader,
      store: createMemoryProjectionStore(),
    });
    expect(Object.keys(p).sort()).toEqual([
      "catchUp",
      "consume",
      "cursor",
      "declaration",
      "follow",
      "idle",
      "projection",
      "rebuild",
      "row",
      "rows",
    ]);
    const real: EventEnvelope[] = [];
    for await (const e of ledgerFeed(ledger.reader, runs)) {
      real.push(e);
    }
    const forged = real.map(
      (e) => ({ ...e, kind: "model.call.requested", payload: { call: 99 } }) as EventEnvelope,
    );
    const beyond = { ...(real.at(-1) as EventEnvelope), seq: 1000 } as EventEnvelope;
    await p.consume([
      ...forged,
      beyond,
      { ...beyond, stream: { kind: "control" } } as unknown as EventEnvelope,
    ]);
    const truth = createProjector(SEARCH_PROJECTION, {
      reader: ledger.reader,
      store: createMemoryProjectionStore(),
    });
    await truth.rebuild(runs);
    expect(await p.rows()).toEqual(await truth.rows());
  });

  it("refuses rows of another schema version until rebuilt", async () => {
    const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) });
    const runs = await twoRuns(ledger);
    const store = createMemoryProjectionStore();
    await createProjector(SEARCH_PROJECTION, { reader: ledger.reader, store }).rebuild(runs);
    const v2 = createProjector(
      { ...SEARCH_PROJECTION, declaration: { ...SEARCH_PROJECTION.declaration, schemaVersion: 2 } },
      { reader: ledger.reader, store },
    );
    expect(await thrown(() => v2.catchUp(runs[0] as RunRef))).toBe("projection_rebuild_required");
    await v2.rebuild(runs);
    expect([await store.schema("P-search"), (await v2.rows()).length]).toEqual([2, 2]);
  });

  it("keeps rows and cursors in the SQLite projection file across a reopen", async () => {
    const path = join(dir, "durable.db");
    const first = sqliteProjections(path);
    await first.apply("P-test", 1, "run-1", 4, [{ key: "", row: { n: [1, "x"] } }]);
    first.close();
    const again = sqliteProjections(path);
    expect([await again.cursor("P-test", "run-1"), await again.rows("P-test", "run-1")]).toEqual([
      4,
      [{ run: "run-1", key: "", seq: 4, row: { n: [1, "x"] } }],
    ]);
  });

  it("declares each C0 projection's sources, drops and maximum lag in a record its committed schema accepts", () => {
    const schema = JSON.parse(
      readFileSync(
        new URL("../../contracts/schemas/projection-declaration.1.json", import.meta.url),
        "utf8",
      ),
    ) as unknown;
    const registry = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) }).registry;
    for (const d of [SEARCH_PROJECTION.declaration, LIVE_DECLARATION]) {
      expect(check(schema, d).ok, d.id).toBe(true);
      expect(
        d.drops.every((f) => (PROJECTION_DROPPABLE_FIELDS as readonly string[]).includes(f)),
      ).toBe(true);
      expect(
        d.maxLagMs === "synchronous" || (Number.isInteger(d.maxLagMs) && d.maxLagMs >= 0),
      ).toBe(true);
      if (d.sources !== "all") {
        for (const k of d.sources) {
          expect(registry.get(k), k).toBeDefined();
        }
      }
    }
    expect(check(schema, { ...LIVE_DECLARATION, drops: ["seq"] }).ok).toBe(false);
    expect(check(schema, { ...LIVE_DECLARATION, maxLagMs: undefined }).ok).toBe(false);
  });
});

describe("reducers see facts in position order (AC7's fixture, REQ-RUN-446)", () => {
  it("applies each run's events once, in position order, without its dropped fields, however the feed arrives", async () => {
    const ledger: RunLedger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) });
    const runs = await twoRuns(ledger);
    const seen: { run: string; seq: number; payload: boolean }[] = [];
    const recording: Projection<JsonValue> = {
      declaration: {
        id: "P-order",
        schemaVersion: 1,
        sources: "all",
        ephemeral: false,
        drops: ["payload"],
        maxLagMs: "synchronous",
        rows: "per-run",
        update: "on-demand",
      },
      apply: (e, cur) => (
        seen.push({
          run: e.stream.kind === "run" ? e.stream.ref.run : "",
          seq: e.seq,
          payload: "payload" in e,
        }),
        ((cur as number | undefined) ?? 0) + 1
      ),
    };
    await createProjector(recording, {
      reader: ledger.reader,
      store: createMemoryProjectionStore(),
    }).consume(
      perturbFeed(ledgerFeed(ledger.reader, runs), {
        redeliver: (_e, i) => i % 2,
        reorderWindow: 7,
      }),
    );
    for (const r of runs) {
      const head = (await ledger.reader.head(r)).seq;
      expect(seen.filter((s) => s.run === r.run).map((s) => s.seq)).toEqual(
        Array.from({ length: head }, (_, i) => i + 1),
      );
    }
    expect(seen.some((s) => s.payload)).toBe(false);
  });
});

describe("the ledger kit's T38 cases", () => {
  for (const c of LEDGER_PROJECTION_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }
});
