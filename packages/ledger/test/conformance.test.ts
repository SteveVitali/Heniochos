// T23 AC1–AC8, T24 AC7 and T25 AC1, AC2 and AC5 (SD-060, SD-061): the memory and SQLite stores pass every case of the one store
// conformance suite, on each Node line the matrix runs. A case that is removed, or whose check stops
// holding on either store, fails here. Each SQLite store is a file in a temporary directory removed after.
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
