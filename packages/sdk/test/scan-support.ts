// T94n.6a's byte scan of one composed world (ADR-356; REQ-RUN-220, REQ-RUN-208; D-T53-3; ADR-244), after
// its runs exit, in three passes:
// - the store files: `scanStoreFiles` over the scope's `ledger.db` and the keystore's `keys.db`, each with
//   its journal files;
// - every committed record: every TEXT column of every table the store's `sqlite_master` lists;
// - every stored blob: each `blobs` row's stored bytes, whole, so a canary SQLite split across overflow
//   pages is still found.
// The record and blob passes read the store read-only through `node:sqlite`. A pass that reads nothing,
// or misses its positive control, fails the report. It reports locations only, never a canary or the
// bytes around it. It loads no guard (it takes the importing test's), reads no environment and builds
// no host port.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { scanStoreFiles, storeFiles } from "@heniochos/ledger/sqlite";

const utf8 = (s: string) => new TextEncoder().encode(s);
const layout = (home: string) => join(home, ".heniochos");

/** The `kek-file` custody's key files' bytes under `home`. */
export function kekOf(home: string): Uint8Array[] {
  const dir = join(layout(home), "custody/root");
  return readdirSync(dir)
    .filter((f) => /^kek-\d+\.key$/u.test(f))
    .map((f) => new Uint8Array(readFileSync(join(dir, f))));
}

/**
 * Each canary in every form the store could hold (ADR-244: an encoding not supplied is not searched):
 * a text canary's UTF-8 bytes, which are also its form in a record's JSON since it holds no character
 * JSON escapes; a key's raw bytes, lowercase hex and base64.
 */
export function canaryForms(c: {
  readonly text: readonly string[];
  readonly keys: readonly Uint8Array[];
}): Uint8Array[] {
  if (
    c.text.some((t) => [...t].some((ch) => ch === '"' || ch === "\\" || ch.charCodeAt(0) < 0x20))
  ) {
    throw new Error("a text canary holds a character JSON escapes");
  }
  const b = (k: Uint8Array) => Buffer.from(k);
  return [
    ...c.text.map(utf8),
    ...c.keys.flatMap((k) => [k, utf8(b(k).toString("hex")), utf8(b(k).toString("base64"))]),
  ];
}

/** A built-in tool's description, plaintext in each run's surface declarations artifact: the blob pass's control. */
export const SHELL_DESCRIPTION = "Run one command in the sandbox: argv runs with no shell";
/** A clean report: no canary found, no pass vacuous, no control missed. */
export const CLEAN = { found: [], vacuous: [], missed: [] };

/** Where each pass found a canary or a control, by location only. */
export interface ScanReport {
  /** The file pass's files, as `<role>:<kind>:<base name>`. */
  readonly files: readonly string[];
  /** Each canary found: `file <name>@<offset>`, `record <table>.<column> <kind>#<seq>` (`#<row id>` for a row that is not an event) or `blob <digest>@<offset>`. */
  readonly found: readonly string[];
  /** Each pass that read nothing. */
  readonly vacuous: readonly string[];
  /** Each control each pass missed: `files:principal`, `keys:no-escrow`, `records:principal`, `blobs:description`. */
  readonly missed: readonly string[];
}
/** A pass's input emptied (AC4's mutants). */
export type ScanCut = "no-files" | "no-keys" | "no-records" | "no-blobs";

/**
 * Scans the world under `home` for `canaries` (each in the form it is to be searched), with the run's
 * `principal` (the file and record passes' control) and a declared tool's `description` (the blob
 * pass's); `keys.db`'s control is its custody header's `no-escrow`.
 */
export function scanWorld(
  home: string,
  canaries: readonly Uint8Array[],
  controls: { readonly principal: string; readonly description: string },
  cut?: ScanCut,
): ScanReport {
  const n = canaries.length;
  const [principal, description, escrow] = [n, n + 1, n + 2];
  const all = [
    ...canaries,
    utf8(controls.principal),
    utf8(controls.description),
    utf8("no-escrow"),
  ];
  const db = join(layout(home), "data/ledger.db");
  const files = [
    ...(cut === "no-files" ? [] : storeFiles(db)),
    ...(cut === "no-files" || cut === "no-keys"
      ? []
      : storeFiles(join(layout(home), "keys/keys.db"))),
  ];
  const byFile = scanStoreFiles(files, all);
  const name = (p: string) => p.slice(p.lastIndexOf("/") + 1);
  const found = byFile.findings
    .filter((f) => f.canary < n)
    .map((f) => `file ${name(f.path)}@${String(f.offset)}`);
  const hit = new Set(byFile.findings.map((f) => `${name(f.path)}:${String(f.canary)}`));
  const vacuous = files.length === 0 ? ["files"] : [];
  const missed = [
    ...(byFile.findings.some(
      (f) => f.role === "ledger" && f.canary === principal && name(f.path).startsWith("ledger.db"),
    )
      ? []
      : ["files:principal"]),
    ...(hit.has(`keys.db:${String(escrow)}`) ? [] : ["keys:no-escrow"]),
  ];
  const store = new DatabaseSync(db, { readOnly: true });
  try {
    // Every TEXT column of every table: each committed record's columns, and the store's own rows.
    let records = 0;
    let seen = false;
    const tables = store
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as { name: string }[];
    for (const { name: table } of cut === "no-records" ? [] : tables) {
      const columns = (
        store.prepare(`PRAGMA table_info("${table}")`).all() as { name: string; type: string }[]
      ).filter((c) => c.type.toUpperCase() === "TEXT");
      for (const r of store.prepare(`SELECT rowid AS _row, * FROM "${table}"`).iterate()) {
        const row = r as Record<string, unknown>;
        // An event by its kind and sequence; any other row by its row id.
        const at =
          typeof row.kind === "string" ? `${row.kind}#${String(row.seq)}` : `#${String(row._row)}`;
        records += 1;
        for (const { name: column } of columns) {
          const v = row[column];
          const bytes = typeof v === "string" ? Buffer.from(v) : undefined;
          all.forEach((c, i) => {
            if (bytes !== undefined && bytes.indexOf(c) >= 0) {
              if (i < n) {
                found.push(`record ${table}.${column} ${at}`);
              }
              seen ||= i === principal;
            }
          });
        }
      }
    }
    // Every stored blob, whole.
    let blobs = 0;
    let described = false;
    const stored =
      cut === "no-blobs" ? [] : store.prepare("SELECT digest, bytes FROM blobs").iterate();
    for (const row of stored) {
      const { digest, bytes } = row as { digest: string; bytes: Uint8Array };
      blobs += 1;
      all.forEach((c, i) => {
        const at = Buffer.from(bytes).indexOf(c);
        if (at >= 0 && i < n) {
          found.push(`blob ${digest}@${String(at)}`);
        }
        described ||= at >= 0 && i === description;
      });
    }
    return {
      files: byFile.files.map((f) => `${f.role}:${f.kind}:${name(f.path)}`),
      found,
      vacuous: [
        ...vacuous,
        ...(records === 0 ? ["records"] : []),
        ...(blobs === 0 ? ["blobs"] : []),
      ],
      missed: [
        ...missed,
        ...(seen ? [] : ["records:principal"]),
        ...(described ? [] : ["blobs:description"]),
      ],
    };
  } finally {
    store.close();
  }
}

/**
 * An appended scan (T94n.6a AC4): the fake keys `keys` the world imports, as text, and its `kek-file`
 * key, under the world's `principal`.
 */
export const scanKeys = (home: string, keys: readonly string[], principal = "principal-1") =>
  scanWorld(home, canaryForms({ text: keys, keys: kekOf(home) }), {
    principal,
    description: SHELL_DESCRIPTION,
  });
