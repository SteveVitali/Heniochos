import {
  type KindRegistry,
  type OpenStore,
  type StoreAdapter,
  checkLedger,
  ledgerConformance,
} from "@heniochos/ledger";
import { scanStoreFiles, storeFiles } from "@heniochos/ledger/sqlite";

/** A backend's own test: the ids of the suite's cases its store fails (none, for a conforming store). */
export async function failingCases(open: OpenStore): Promise<readonly string[]> {
  return (await ledgerConformance(open)).filter((c) => !c.holds).map((c) => c.id);
}

/** After a run: each invariant violation, and each place a captured item's plaintext sits in the store's files. */
export async function audit(
  store: StoreAdapter,
  path: string,
  captured: readonly Uint8Array[],
  registry?: KindRegistry,
) {
  const { violations } = await checkLedger(store, registry ? { registry } : {});
  const { findings } = scanStoreFiles(storeFiles(path), captured);
  return { violations, findings };
}
