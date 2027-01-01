// T105h's byte scan of a store's copy (ADR-466), in T103h's and T104h's job files' form: over a second copy
// that holds a blob control, so the evidence copy is never written, it runs T72's scan of the store's files
// and T94n.6a's of its records and blobs, each pass with its control. It sits outside `test/legs/`, whose
// modules import no `byte-scan.ts`. It reports locations only, never a value.
import { copyFileSync } from "node:fs";
import { basename, join } from "node:path";
import { contracts, ledgerSqlite } from "@heniochos/sdk";
import { scanStore } from "./byte-scan.js";
import type { ByteScan } from "./legs/evidence.js";
import { SCOPE, tempRoot } from "./support.js";

const utf8 = (s: string) => new TextEncoder().encode(s);
/** The fixture runs' principal, which every store's files and records name. */
const PRINCIPAL = utf8("principal-1");
const BLOB = "T105H-CONTROL-BLOB";

/** The store copy at `copy` scanned for `canaries` in its files, records and blobs. */
export async function copyScan(copy: string, canaries: readonly string[]): Promise<ByteScan> {
  const dir = tempRoot("t105h-scan");
  for (const f of ledgerSqlite.storeFiles(copy)) {
    copyFileSync(f.path, join(dir, basename(f.path)));
  }
  const db = join(dir, basename(copy));
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    const digest = contracts.unwrap(contracts.digest(BLOB), "t105h");
    const blobs = [{ digest, bytes: utf8(BLOB) }];
    await store.commit({ commit: "t105h-control", writes: [], blobs } as never);
  } finally {
    store.close();
  }
  const needles = canaries.map(utf8);
  const files = ledgerSqlite.storeFiles(db);
  const { findings } = ledgerSqlite.scanStoreFiles(files, [...needles, PRINCIPAL]);
  const rows = scanStore(db, needles, { record: PRINCIPAL, blob: utf8(BLOB) });
  const found = findings
    .filter((f) => f.canary < needles.length)
    .map((f) => `store ${basename(f.path)}@${String(f.offset)}`);
  const isControlled = findings.some((f) => f.canary === needles.length);
  return {
    read: { store: files.length, ...rows.read },
    found: [...found, ...rows.found],
    vacuous: [...(files.length === 0 ? ["store"] : []), ...rows.vacuous],
    missed: [...(isControlled ? [] : ["store:principal"]), ...rows.missed],
  };
}
