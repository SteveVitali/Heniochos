// T94m.3's restored-store world (deliverables 1 and 3; ADR-334), beside T94l's governance support. A
// composed store and its keystore are backed up under the test's temporary root, the store's backup is
// restored into a new StoreId at the layout's one ledger path, the source's file first moved aside inside
// that root (`restore_target_exists`), and the composition starts again over it on the same home and
// custody root, so custody's restore finds the backup's KEK epoch. Custody is `kek-file` there.
import { existsSync, renameSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { EventEnvelope, StoreScope, StreamRef } from "@heniochos/contracts";
import { restoreSqliteStore } from "@heniochos/ledger/sqlite";
import type { RestoreSources } from "@heniochos/sdk";
import type { Composed } from "./composed-support.js";
import { started } from "./custody-support.js";
import { type EngineWorld, engineWorld } from "./engine-support.js";
import { streamOf, systemOf } from "./governance-support.js";
import { SCOPE } from "./live-support.js";

/** The restored store's scope: a new StoreId in the tests' deployment and tenant. */
export const RESTORED = { ...SCOPE, store: "store-t94m3-restored" } as StoreScope;
/** Every custody fact on the restored store's own custody stream, `factsOf`'s form over its scope. */
export const restoredFacts = (k: Composed): Promise<EventEnvelope[]> =>
  streamOf(k, {
    kind: "control",
    ref: { scope: RESTORED, partition: "keystore", domain: "custody", stream: "keystore-custody" },
  } as StreamRef);

type Options = Parameters<typeof engineWorld>[1];
/** The restore sources over `r`: its keystore backup, a fenced source and the source's latest journal. */
export const sources = (r: Restored, over: Partial<RestoreSources> = {}): RestoreSources => ({
  keys: r.keys,
  source: async () => ({ kind: "fenced", evidence: `sha256:${"f".repeat(64)}` }),
  journal: async () => r.journal,
  ...over,
});
/** The source world, drained; the keystore backup's path; and the source's latest system stream. */
export interface Restored {
  readonly source: EngineWorld;
  readonly keys: string;
  readonly journal: readonly EventEnvelope[];
  /** An engine world over the restored store, on the source's home and custody root. */
  start(o?: Options): Promise<EngineWorld>;
}

/** A source engine world, `prepare` run on it, its keystore and store backed up, its store restored as `RESTORED`. */
export async function restoredWorld(
  label: string,
  o: Options & { readonly prepare?: (e: EngineWorld) => Promise<void> } = {},
): Promise<Restored> {
  const { prepare, ...options } = o;
  const source = await engineWorld(label, options);
  await prepare?.(source);
  const { root, home } = source.k.w;
  const keys = join(root, "keys.backup");
  const exported = await started(source.k).keystore.backup.export(keys);
  if (exported.kind !== "exported") {
    throw new Error(exported.code);
  }
  const journal = await systemOf(source.k);
  const ledger = join(home, ".heniochos", "data", "ledger.db");
  const backup = join(root, "store.backup");
  const db = new DatabaseSync(ledger, { readOnly: true });
  db.prepare("VACUUM INTO ?").run(backup);
  db.close();
  await source.k.c.drain(new Date(Date.UTC(2026, 0, 2)).toISOString());
  for (const suffix of ["", "-wal", "-shm"]) {
    if (existsSync(`${ledger}${suffix}`)) {
      renameSync(`${ledger}${suffix}`, join(root, `source.db${suffix}`));
    }
  }
  restoreSqliteStore({ backup, path: ledger, scope: RESTORED });
  return {
    source,
    keys,
    journal,
    start: (more = {}) => engineWorld(label, { w: source.k.w, scope: RESTORED, ...more }),
  };
}
