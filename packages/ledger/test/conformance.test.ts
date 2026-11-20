// T23 AC1–AC8, T24 AC7, T25 AC1, AC2 and AC5, and T72 AC1 (SD-060, SD-061): the memory and SQLite
// stores pass every case of the one store conformance suite, on each Node line the matrix runs, and
// each C0 clause of REQ-RUN-207 has a case that a store breaking its rule fails. A case that is
// removed, or whose check stops holding on either store, fails here. Each SQLite store is a file in a
// temporary directory removed after.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type StoreScope, kindTable } from "@heniochos/contracts";
import { STORE_CASES, createMemoryStore, ledgerConformance } from "@heniochos/ledger";
import { type SqliteStore, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 0,
} as StoreScope;

describe("the store conformance suite over the memory store (AC1)", () => {
  it("passes every registered case, each check holding", async () => {
    const results = await ledgerConformance((deps) => createMemoryStore({ scope: SCOPE }, deps));
    expect(results.map((r) => r.id)).toEqual(STORE_CASES.map((c) => c.id));
    for (const r of results) {
      expect(r.checks.filter((c) => !c.holds).map((c) => `${r.id}: ${c.name}`)).toEqual([]);
    }
    expect(results.every((r) => r.holds && r.checks.length > 0)).toBe(true);
  }, 30_000);

  it("registers a case for each requirement the contract places on every store", () => {
    const covered = new Set(STORE_CASES.flatMap((c) => c.requirements));
    for (const id of [
      "REQ-ARCH-902",
      "REQ-ARCH-903",
      "REQ-POS-801",
      "REQ-POS-900",
      "REQ-POS-903",
      "REQ-RUN-100",
      "REQ-RUN-101",
      "REQ-RUN-103",
      "REQ-RUN-105",
      "REQ-RUN-201",
      "REQ-RUN-202",
      "REQ-RUN-203",
      "REQ-RUN-204",
      "REQ-RUN-230",
    ]) {
      expect(covered.has(id), id).toBe(true);
    }
    // T25: the lease, takeover and maintenance-fence cases, on every store.
    for (const id of [
      "REQ-RUN-330",
      "REQ-RUN-331",
      "REQ-SCOPE-307",
      "REQ-DX-148",
      "REQ-DX-154",
      "REQ-ARCH-904",
      "REQ-ARCH-920",
      "REQ-ARCH-814",
    ]) {
      expect(covered.has(id), id).toBe(true);
    }
  });

  it("fails a store that breaks a rule: one that writes part of a failed group", async () => {
    const torn = (deps: { readonly fault?: (point: number) => void }) => {
      const store = createMemoryStore({ scope: SCOPE });
      // The fault fires after the store has already committed: the group is torn, not rolled back.
      return {
        ...store,
        async commit(request: Parameters<typeof store.commit>[0]) {
          const outcome = await store.commit(request);
          try {
            request.writes.forEach((w) => w.records.forEach((_, i) => deps.fault?.(i)));
          } catch {
            return { kind: "unavailable" as const, cause: "write_failed" };
          }
          return outcome;
        },
      };
    };
    const results = await ledgerConformance(
      torn,
      STORE_CASES.filter((c) => c.id === "commits-a-group-atomically"),
    );
    expect(results[0]?.holds).toBe(false);
    expect(kindTable.length).toBeGreaterThan(0);
  }, 30_000);
});

/** REQ-RUN-207's C0 clauses (the server tier's idempotent retry is C1) and the case that holds each on every store. */
const RUN_207: readonly (readonly [string, string])[] = [
  ["dense positions after an injected failure", "commits-a-group-atomically"],
  ["fence refusal after a takeover", "takes-over-only-by-rule"],
  ["intent uniqueness", "collapses-duplicate-intents"],
  ["header order", "orders-the-header-group"],
  ["chain verification and tamper detection", "verifies-the-chain"],
  ["crypto-erasure", "erases-a-scope-by-its-keys-and-ciphertext"],
  [
    "no reference to an uncommitted blob after a takeover",
    "sends-a-blob-until-a-commit-confirms-it",
  ],
];
type Memory = ReturnType<typeof createMemoryStore>;
/** A memory store with one rule broken, for each REQ-RUN-207 clause: the matching case must fail on it. */
const BROKEN: Readonly<Record<string, (s: Memory) => Partial<Memory>>> = {
  // A store that never compares an append's fence: a superseded writer's group still commits.
  "takes-over-only-by-rule": (s) => ({
    commit: (r) =>
      s.commit({
        ...r,
        writes: r.writes.map((w) => (w.lease ? w : { ...w, fence: Number.MAX_SAFE_INTEGER })),
      }),
  }),
  "collapses-duplicate-intents": (s) => ({
    commit: (r) => s.commit({ ...r, writes: r.writes.map((w) => ({ ...w, intents: [] })) }),
  }),
  "orders-the-header-group": (s) => ({
    async *read(x, range) {
      const all = [];
      for await (const e of s.read(x, range)) {
        all.push(e);
      }
      yield* all.reverse();
    },
  }),
  "verifies-the-chain": (s) => ({
    async *read(x, range) {
      for await (const e of s.read(x, range)) {
        yield e.seq === 4 ? { ...e, payload: { n: 9 } } : e;
      }
    },
  }),
  "erases-a-scope-by-its-keys-and-ciphertext": (s) => ({
    commit: ({ erase: _kept, ...r }) => s.commit(r),
  }),
  "sends-a-blob-until-a-commit-confirms-it": (s) => ({
    commit: (r) => s.commit({ ...r, blobs: [] }),
  }),
};

describe("the suite's closure over REQ-RUN-207 (T72 AC1)", () => {
  it("registers a case for each C0 clause, on every store", () => {
    const ids = STORE_CASES.map((c) => c.id);
    for (const [clause, id] of RUN_207) {
      expect(ids, clause).toContain(id);
    }
    expect(Object.keys(BROKEN).every((id) => RUN_207.some(([, c]) => c === id))).toBe(true);
  });

  it("fails the matching case on a store that breaks each clause's rule", async () => {
    for (const [id, broken] of Object.entries(BROKEN)) {
      const results = await ledgerConformance(
        (deps) => ((s) => ({ ...s, ...broken(s) }))(createMemoryStore({ scope: SCOPE }, deps)),
        STORE_CASES.filter((c) => c.id === id),
      );
      expect(results[0]?.holds, id).toBe(false);
    }
  }, 60_000);
});

describe("the store conformance suite over the SQLite store (T24 AC7)", () => {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-t24-suite-"));
  const opened: SqliteStore[] = [];
  afterAll(() => {
    for (const s of opened) {
      s.close();
    }
    rmSync(dir, { recursive: true, force: true });
  });

  it("passes every registered case, each check holding, with one logical schema", async () => {
    const results = await ledgerConformance((deps) =>
      ((s) => (opened.push(s), s))(
        openSqliteStore(
          { scope: SCOPE, path: join(dir, `${opened.length}.db`), busyTimeoutMs: 1000 },
          deps,
        ),
      ),
    );
    expect(results.map((r) => r.id)).toEqual(STORE_CASES.map((c) => c.id));
    for (const r of results) {
      expect(r.checks.filter((c) => !c.holds).map((c) => `${r.id}: ${c.name}`)).toEqual([]);
    }
    expect(results.every((r) => r.holds && r.checks.length > 0)).toBe(true);
    expect(opened.length).toBeGreaterThan(STORE_CASES.length);
  }, 60_000);
});
