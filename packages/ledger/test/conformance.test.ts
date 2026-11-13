// AC1–AC8 (SD-060): the memory store passes every case of the store conformance suite, which T24's
// store and every later store run too. A case that is removed, or whose check stops holding, fails here.
import { type StoreScope, kindTable } from "@heniochos/contracts";
import { STORE_CASES, createMemoryStore, ledgerConformance } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";

const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 } as StoreScope;

describe("the store conformance suite over the memory store (AC1)", () => {
  it("passes every registered case, each check holding", async () => {
    const results = await ledgerConformance((deps) => createMemoryStore({ scope: SCOPE }, deps));
    expect(results.map((r) => r.id)).toEqual(STORE_CASES.map((c) => c.id));
    for (const r of results) expect(r.checks.filter((c) => !c.holds).map((c) => `${r.id}: ${c.name}`)).toEqual([]);
    expect(results.every((r) => r.holds && r.checks.length > 0)).toBe(true);
  }, 30_000);

  it("registers a case for each requirement the contract places on every store", () => {
    const covered = new Set(STORE_CASES.flatMap((c) => c.requirements));
    for (const id of ["REQ-ARCH-902", "REQ-ARCH-903", "REQ-POS-801", "REQ-POS-900", "REQ-POS-903", "REQ-RUN-100", "REQ-RUN-101", "REQ-RUN-103", "REQ-RUN-105", "REQ-RUN-201", "REQ-RUN-202", "REQ-RUN-203", "REQ-RUN-204"]) expect(covered.has(id), id).toBe(true);
  });

  it("fails a store that breaks a rule: one that writes part of a failed group", async () => {
    const torn = (deps: { readonly fault?: (point: number) => void }) => {
      const store = createMemoryStore({ scope: SCOPE });
      // The fault fires after the store has already committed: the group is torn, not rolled back.
      return { ...store, async commit(request: Parameters<typeof store.commit>[0]) {
        const outcome = await store.commit(request);
        try { request.writes.forEach((w) => w.records.forEach((_, i) => deps.fault?.(i))); } catch { return { kind: "unavailable" as const, cause: "write_failed" }; }
        return outcome;
      } };
    };
    const results = await ledgerConformance(torn, STORE_CASES.filter((c) => c.id === "commits-a-group-atomically"));
    expect(results[0]?.holds).toBe(false);
    expect(kindTable.length).toBeGreaterThan(0);
  }, 30_000);
});
