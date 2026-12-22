// T96c's byte scan of one headless case (REQ-DX-315; ADR-378), after its run and its client have ended,
// in `sdk`'s composed scan's form (T94n.6a): canaries as UTF-8 with no character JSON escapes, a
// positive control found in each pass, and locations only reported, never a canary or the bytes
// around it. Two passes:
// - **The paths:** every regular file under the case's root, read whole: its world's home (with the
//   store under it), its workspace and, for a child, the temporary root its `TMPDIR`, `TMP` and `TEMP`
//   name. Each root's control: the home's user policy names the imported secret's grant; the case
//   writes a control file into each other root before the scan.
// - **The store's files:** `ledgerSqlite.storeFiles` and `scanStoreFiles` over the scope's `ledger.db`
//   and the keystore's `keys.db`, each with its journal files; their controls are the run's principal
//   in `ledger.db` and the custody header's `no-escrow` in `keys.db`.
// T100d adds T94n.6a's other two passes (`scanStore`; ADR-397), over one SQLite store read-only through
// `node:sqlite`, each with its caller's positive control:
// - **The records:** every TEXT column of every row of every table `sqlite_master` lists.
// - **The blobs:** every `blobs` row's bytes, whole, so a canary SQLite split across overflow pages,
//   which no file read finds, is still found.
import { lstatSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { deployment, ledgerSqlite } from "@heniochos/sdk";
import { NAME } from "./composed-world.js";
import type { World } from "./support.js";

const utf8 = (s: string) => new TextEncoder().encode(s);
/** The run's principal, plaintext in the store's records: the store pass's control. */
const PRINCIPAL = "principal-1";
/** A root's control file and its text. */
const CONTROL = { file: "t96c-control.txt", text: "T96C-CONTROL-ROOT" };

/** Where a scan found a canary or missed a control, by location only. */
export interface ScanReport {
  /** How many files each pass read. */
  readonly read: { readonly paths: number; readonly store: number };
  /** Each canary found: `path <relative path>@<offset>` or `store <base name>@<offset>`. */
  readonly found: readonly string[];
  /** Each pass that read nothing. */
  readonly vacuous: readonly string[];
  /** Each control a pass missed: `paths:<root>` or `store:principal`, `store:no-escrow`. */
  readonly missed: readonly string[];
}
/** A clean report: no canary found, no pass vacuous, no control missed. */
export const CLEAN = { found: [], vacuous: [], missed: [] };

/** Each canary's UTF-8 bytes, its form in a record's JSON too, since it holds no escaped character. */
function forms(canaries: readonly string[]): Uint8Array[] {
  if (canaries.some((t) => [...t].some((c) => c === '"' || c === "\\" || c.charCodeAt(0) < 0x20))) {
    throw new Error("a canary holds a character JSON escapes");
  }
  return canaries.map(utf8);
}
/** Every regular file under `dir`, never following a link. */
function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      return filesUnder(path);
    }
    return stat.isFile() ? [path] : [];
  });
}
/** Writes each root's control file: a root the case owns, which no run writes to on its own. */
export function controlled(roots: readonly string[]): void {
  for (const root of roots) {
    writeFileSync(join(root, CONTROL.file), CONTROL.text);
  }
}

/** A case's own controls: its run's principal in `ledger.db`, and the imported key's name in its home's policy. */
export interface ScanControls {
  readonly principal: string;
  readonly name: string;
}
/**
 * Scans `w`'s root for `canaries`, the paths pass's controls the home's policy and each of `others`'
 * control file (`controlled`), and the store's files with theirs. `controls` are the case's own
 * (T101b; ADR-411): a gate run's principal and key name are not the fixture's, which are the default.
 */
export function scanCase(
  w: World,
  canaries: readonly string[],
  others: readonly string[],
  controls: ScanControls = { principal: PRINCIPAL, name: NAME },
) {
  const all = [
    ...forms(canaries),
    utf8(controls.name),
    utf8(CONTROL.text),
    utf8(controls.principal),
    utf8("no-escrow"),
  ];
  const n = canaries.length;
  const [name, control, principal, escrow] = [n, n + 1, n + 2, n + 3];
  const found: string[] = [];
  const hit = new Set<string>();
  // The paths: every file under the case's root, whole.
  const paths = filesUnder(w.root);
  for (const path of paths) {
    const bytes = readFileSync(path);
    all.forEach((c, i) => {
      for (let at = bytes.indexOf(c); at >= 0; at = bytes.indexOf(c, at + 1)) {
        if (i < n) {
          found.push(`path ${relative(w.root, path)}@${String(at)}`);
        }
        hit.add(`${path}:${String(i)}`);
      }
    });
  }
  const isHit = (root: string, i: number) =>
    paths.some((p) => p.startsWith(`${root}/`) && hit.has(`${p}:${String(i)}`));
  const missed = [
    ...(isHit(w.home, name) ? [] : ["paths:home"]),
    ...others.flatMap((r) => (isHit(r, control) ? [] : [`paths:${relative(w.root, r)}`])),
  ];
  // The store's files.
  const layout = deployment.defaultLayout(w.host.facts());
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  const files = [
    ...ledgerSqlite.storeFiles(layout.value.ledger),
    ...ledgerSqlite.storeFiles(layout.value.keysDb),
  ];
  const store = ledgerSqlite.scanStoreFiles(files, all);
  const base = (p: string) => p.slice(p.lastIndexOf("/") + 1);
  for (const f of store.findings) {
    if (f.canary < n) {
      found.push(`store ${base(f.path)}@${String(f.offset)}`);
    }
  }
  const isStored = (i: number, db: string) =>
    store.findings.some((f) => f.canary === i && base(f.path).startsWith(db));
  missed.push(
    ...(isStored(principal, "ledger.db") ? [] : ["store:principal"]),
    ...(isStored(escrow, "keys.db") ? [] : ["store:no-escrow"]),
  );
  const vacuous = [
    ...(paths.length === 0 ? ["paths"] : []),
    ...(files.length === 0 ? ["store"] : []),
  ];
  return {
    read: { paths: paths.length, store: files.length },
    found,
    vacuous,
    missed,
  } satisfies ScanReport;
}

/** The record and blob passes' report, by location only. */
export interface StoreScan {
  /** How many rows and blobs each pass read. */
  readonly read: { readonly records: number; readonly blobs: number };
  /** Each canary found: `record <table>.<column> <kind>#<seq>` (`#<row id>` for a row that is not an event) or `blob <digest>@<offset>`. */
  readonly found: readonly string[];
  /** Each pass that read nothing. */
  readonly vacuous: readonly string[];
  /** Each control a pass missed: `records:control` or `blobs:control`. */
  readonly missed: readonly string[];
}

/**
 * Scans the SQLite store at `db` for `canaries`, each in every encoding the caller searches (ADR-244:
 * an encoding not supplied is not searched): the record pass, whose control is text some committed row
 * holds (a run's principal), and the blob pass, whose control is bytes some stored blob holds.
 */
export function scanStore(
  db: string,
  canaries: readonly Uint8Array[],
  controls: { readonly record: Uint8Array; readonly blob: Uint8Array },
): StoreScan {
  if (canaries.some((c) => c.byteLength === 0)) {
    throw new Error("a canary holds at least one byte");
  }
  const [needles, control, blob] = [
    canaries.map((c) => Buffer.from(c)),
    Buffer.from(controls.record),
    Buffer.from(controls.blob),
  ];
  const found: string[] = [];
  const read = { records: 0, blobs: 0 };
  const seen = { record: false, blob: false };
  const store = new DatabaseSync(db, { readOnly: true });
  try {
    const tables = store
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as { name: string }[];
    for (const { name: table } of tables) {
      const columns = (
        store.prepare(`PRAGMA table_info("${table}")`).all() as { name: string; type: string }[]
      ).filter((c) => c.type.toUpperCase() === "TEXT");
      for (const r of store.prepare(`SELECT rowid AS _row, * FROM "${table}"`).iterate()) {
        const row = r as Record<string, unknown>;
        const at =
          typeof row.kind === "string" ? `${row.kind}#${String(row.seq)}` : `#${String(row._row)}`;
        read.records += 1;
        for (const { name: column } of columns) {
          const v = row[column];
          const bytes = typeof v === "string" ? Buffer.from(v) : Buffer.alloc(0);
          const hits = needles.filter((c) => bytes.includes(c));
          found.push(...hits.map(() => `record ${table}.${column} ${at}`));
          seen.record ||= bytes.includes(control);
        }
      }
    }
    for (const r of store.prepare("SELECT digest, bytes FROM blobs").iterate()) {
      const { digest, bytes } = r as { digest: string; bytes: Uint8Array };
      const whole = Buffer.from(bytes);
      read.blobs += 1;
      for (const at of needles.map((c) => whole.indexOf(c)).filter((x) => x >= 0)) {
        found.push(`blob ${digest}@${String(at)}`);
      }
      seen.blob ||= whole.includes(blob);
    }
  } finally {
    store.close();
  }
  return {
    read,
    found,
    vacuous: Object.entries(read).flatMap(([pass, n]) => (n === 0 ? [pass] : [])),
    missed: [...(seen.record ? [] : ["records:control"]), ...(seen.blob ? [] : ["blobs:control"])],
  };
}
