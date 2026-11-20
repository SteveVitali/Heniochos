/**
 * The captured-content byte scan (SD-186; ADR-244; REQ-RUN-220). `scanStoreFiles(files, canaries)`
 * reads each file of a SQLite store whole and reports every place a canary's bytes occur, by file,
 * file kind, canary index and byte offset only: the report never holds a canary or the bytes around
 * it, so a finding can be printed and committed. A canary is the plaintext of a captured item the
 * caller sealed, and a clean store holds none. `storeFiles(path)` lists the files of the store (or
 * projection store) at `path` that exist now. T100's harness and every leg ticket run it, beside
 * `checkLedger`, over each leg's stores.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { RefusedError, refusal } from "@heniochos/contracts";

/** What a SQLite store's files hold: the database, its WAL, its shared-memory index and a rollback journal. */
export const STORE_FILE_KINDS = ["database", "wal", "shm", "journal"] as const;
export type StoreFileKind = (typeof STORE_FILE_KINDS)[number];
const SUFFIX: Readonly<Record<StoreFileKind, string>> = {
  database: "",
  wal: "-wal",
  shm: "-shm",
  journal: "-journal",
};
/** At most this many findings are kept per file and canary; `truncated` says when more were found. */
export const SCAN_FINDING_LIMIT = 100;

export interface StoreFile {
  readonly path: string;
  readonly kind: StoreFileKind;
  /** The ledger's store, or a projection store beside it. */
  readonly role: "ledger" | "projection";
}
/** One place a canary occurs: where, never what. */
export interface ScanFinding {
  readonly path: string;
  readonly kind: StoreFileKind;
  readonly role: StoreFile["role"];
  readonly canary: number;
  readonly offset: number;
}
export interface ByteScanReport {
  readonly files: readonly (StoreFile & { readonly bytes: number })[];
  readonly findings: readonly ScanFinding[];
  readonly truncated: boolean;
}

/** The files of the SQLite store at `path` that exist now, each with its kind. */
export function storeFiles(path: string, role: StoreFile["role"] = "ledger"): StoreFile[] {
  return STORE_FILE_KINDS.map((kind) => ({ path: `${path}${SUFFIX[kind]}`, kind, role })).filter(
    (f) => existsSync(f.path) && statSync(f.path).isFile(),
  );
}

/** Scans `files` for every canary; an empty canary is refused, since it would match everywhere. */
export function scanStoreFiles(
  files: readonly StoreFile[],
  canaries: readonly Uint8Array[],
): ByteScanReport {
  if (canaries.some((c) => c.byteLength === 0)) {
    throw new RefusedError(
      "ledger",
      refusal("canary_empty", "a canary holds at least one byte", ["canaries"]),
    );
  }
  const findings: ScanFinding[] = [];
  let truncated = false;
  const scanned = files.map((f) => {
    const bytes = readFileSync(f.path);
    canaries.forEach((c, canary) => {
      let found = 0;
      for (let at = bytes.indexOf(c); at >= 0; at = bytes.indexOf(c, at + 1)) {
        if (found === SCAN_FINDING_LIMIT) {
          truncated = true;
          break;
        }
        findings.push({ path: f.path, kind: f.kind, role: f.role, canary, offset: at });
        found += 1;
      }
    });
    return { ...f, bytes: bytes.byteLength };
  });
  return { files: scanned, findings, truncated };
}
