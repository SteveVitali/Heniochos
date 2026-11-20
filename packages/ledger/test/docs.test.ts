// T72 AC2: the ledger's docs page names the suite's closure, the checker's invariants and the byte
// scan, and shows `test/docs-snippets.ts` as it is; the snippets run here against the kit's fixtures
// (the memory store, and the checker fixture's clean ledger on a SQLite file in a temporary directory).
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { StoreScope } from "@heniochos/contracts";
import { LEDGER_INVARIANTS, createMemoryStore } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { describe, expect, it } from "vitest";
import { audit, failingCases } from "./docs-snippets.js";
import { CHECKER_REGISTRY, cleanStore } from "./fixtures/checker.fixture.js";

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const PAGE = read("../README.md");
const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-docs",
  storeEpoch: 0,
} as StoreScope;

describe("the ledger's docs page (T72 AC2)", () => {
  it("names the suite's closure, each invariant with its source row, and the byte scan, and shows the snippets as they are", () => {
    const section = PAGE.slice(PAGE.indexOf("## Checking a store"));
    for (const name of [
      "ledgerConformance",
      "content_unresolved",
      "erases-a-scope-by-its-keys-and-ciphertext",
      "checkLedger",
      "scanStoreFiles",
      "storeFiles",
      "LIVE_CASES",
      ...LEDGER_INVARIANTS.flatMap((i) => [i.id, i.source]),
    ]) {
      expect(PAGE, name).toContain(name);
    }
    expect(/```ts\n([\s\S]*?)```/u.exec(section)?.[1]).toBe(read("./docs-snippets.ts"));
  });

  it("runs the snippets: the memory store fails no case, and a clean store audits clean", async () => {
    expect(await failingCases((deps) => createMemoryStore({ scope: SCOPE }, deps))).toEqual([]);
    const dir = mkdtempSync(join(tmpdir(), "heniochos-t72-docs-"));
    try {
      const store = openSqliteStore({ scope: SCOPE, path: join(dir, "docs.db") });
      await cleanStore(store);
      const plaintext = new TextEncoder().encode("checker fixture capture, kept");
      expect(await audit(store, join(dir, "docs.db"), [plaintext], CHECKER_REGISTRY)).toEqual({
        violations: [],
        findings: [],
      });
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
