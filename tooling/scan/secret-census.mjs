#!/usr/bin/env node
// The secret-path census scanner (REQ-SEC-445, as a part; ADR-382, serving SD-103). It scans a
// census of S4 §6's sinks for the bound credentials and reports where each was found, never what.
//
//   node tooling/scan/secret-census.mjs --census <file> < <secrets>
//
// A census names each sink: its kind (S4 §6's seven: Ctx, Tool, Env, Log, Exp, Ldg and Host), its
// location, the S4 §6 row that reaches it, a control text the sink is known to hold, and its bytes,
// a file or a SQLite store (with a second control, for its blobs). The secrets come on standard
// input only, so they stay in the caller's memory and pipe: the canaries (text, and keys) and the
// registered keyed fingerprints with their key. Every read of a sink goes through three passes:
// each canary in each form, T3's credential patterns, and each pattern match's keyed fingerprint
// (T60's keys). A store is read through T72's file scan, then every TEXT value and every blob of
// every table, whole and read-only, as T94n.6a reads one. A pass that reads nothing, or misses its
// positive control, fails the report, finds or none. The report names locations only: never a
// value, a fingerprint or the bytes around a find; a location, or a store's table or column name,
// that holds one is refused or named by its ordinal. Exit: 0 clean, 1 findings, 2 setup or failed
// (the parts are not built, the input is invalid, or a pass read nothing or missed its control).
import { existsSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { REPO_ROOT, runCli } from "../lib/common.mjs";

/** S4 §6's seven sinks, in its order. */
export const SINK_KINDS = Object.freeze(["Ctx", "Tool", "Env", "Log", "Exp", "Ldg", "Host"]);

/** The sinks each row of S4 §6 reaches, by row number; row 22 reaches none. */
export const PATH_ROWS = Object.freeze({
  1: ["Ctx", "Ldg"],
  2: ["Env"],
  3: ["Tool", "Ctx", "Ldg"],
  4: ["Tool", "Ctx", "Ldg"],
  5: ["Tool", "Env"],
  6: ["Tool"],
  7: ["Tool"],
  8: ["Ctx", "Log"],
  9: ["Ctx", "Tool", "Ldg"],
  10: ["Tool", "Ctx"],
  11: ["Tool", "Ctx", "Ldg"],
  12: ["Ctx", "Ldg"],
  13: ["Ctx", "Ldg"],
  14: ["Log"],
  15: ["Log"],
  16: ["Exp"],
  17: ["Ldg"],
  18: ["Host", "Env"],
  19: ["Env"],
  20: ["Ctx", "Ldg"],
  21: ["Ctx", "Ldg"],
  22: [],
  23: ["Ldg", "Log"],
  24: ["Exp"],
  25: ["Env", "Host"],
  26: ["Exp"],
  27: ["Env", "Ldg"],
  28: ["Ctx"],
});

/** The forms a key canary is searched in; a text canary is searched as its UTF-8 bytes. */
export const KEY_FORMS = Object.freeze(["raw", "hex", "base64", "base64url"]);

/**
 * Loads T3's patterns and T60's fingerprint functions from the built `contracts`, and T72's store
 * scan from the built `ledger/sqlite`, under `root`. Returns null when either is not built (the
 * command's exit 2), as the build secret scan does.
 */
export async function loadParts(root = REPO_ROOT) {
  const entries = [
    join(root, "packages", "contracts", "dist", "index.js"),
    join(root, "packages", "ledger", "dist", "sqlite.js"),
  ];
  if (!entries.every((entry) => existsSync(entry))) {
    return null;
  }
  const [contracts, ledger] = await Promise.all(
    entries.map((entry) => import(pathToFileURL(entry).href)),
  );
  return {
    patterns: contracts.credentialPatterns,
    findCredentials: contracts.findCredentials,
    fakeCredential: contracts.fakeCredential,
    credentialFingerprint: contracts.credentialFingerprint,
    matchFingerprint: contracts.matchFingerprint,
    storeFiles: ledger.storeFiles,
    scanStoreFiles: ledger.scanStoreFiles,
  };
}

/**
 * Each canary in each form searched, named by its index and form: a text canary's UTF-8 bytes (its
 * form in a record's JSON too, since it holds no character JSON escapes), and a key's raw bytes,
 * lowercase hex, base64 and base64url.
 */
export function canaryForms({ text, keys }) {
  const keyForms = (key, index) => {
    const raw = Buffer.from(key);
    return KEY_FORMS.map((form) => ({
      name: `key#${index} ${form}`,
      bytes: form === "raw" ? raw : Buffer.from(raw.toString(form)),
    }));
  };
  return [
    ...text.map((value, index) => ({ name: `text#${index} utf8`, bytes: Buffer.from(value) })),
    ...keys.flatMap(keyForms),
  ];
}

/** Every offset at which `needle` occurs in `bytes`. */
function offsets(bytes, needle) {
  const out = [];
  for (let at = bytes.indexOf(needle); at >= 0; at = bytes.indexOf(needle, at + 1)) {
    out.push(at);
  }
  return out;
}

/**
 * The pattern and fingerprint passes over one unit: each credential-pattern span, and each span
 * whose keyed fingerprint is registered. The bytes are read as Latin-1, so a span's start is its
 * byte offset.
 */
function patternFinds(unit, registered, parts) {
  const text = Buffer.from(unit.bytes).toString("latin1");
  return parts.findCredentials(text, parts.patterns).flatMap((span) => {
    const at = `${unit.where}@${span.start}`;
    const value = text.slice(span.start, span.end);
    const isRegistered = parts.matchFingerprint(value, registered) !== null;
    return [
      { pass: `pattern ${span.pattern}`, at },
      ...(isRegistered ? [{ pass: `fingerprint ${span.pattern}`, at }] : []),
    ];
  });
}

/**
 * The pattern and fingerprint passes' positive controls: one fake of each pattern, built at run
 * time, and one of them fingerprinted under the caller's key, each found by the passes themselves.
 */
function missedProbes(registered, parts) {
  const ids = parts.patterns.patterns.map((pattern) => pattern.id);
  const fakes = ids.map((id, seed) => parts.fakeCredential(id, seed, parts.patterns));
  const keyed =
    fakes.length > 0 && registered.key !== undefined
      ? parts.credentialFingerprint(registered.key, fakes[0])
      : undefined;
  const probe = { where: "probe", bytes: Buffer.from(fakes.join("\n")) };
  const control = { key: registered.key, fingerprints: keyed?.ok ? [keyed.value] : [] };
  const passes = new Set(patternFinds(probe, control, parts).map((find) => find.pass));
  const isPatternFound = ids.length > 0 && ids.every((id) => passes.has(`pattern ${id}`));
  return [
    ...(isPatternFound ? [] : ["pattern control"]),
    ...(passes.has(`fingerprint ${ids[0]}`) ? [] : ["fingerprint control"]),
  ];
}

/**
 * Whether `text`, printed, would hold a secret: a canary form in its UTF-8 or Latin-1 bytes, a
 * registered fingerprint, or a credential pattern's match.
 */
function isSecretText(text, scan) {
  const encoded = [Buffer.from(text), Buffer.from(text, "latin1")];
  return (
    scan.forms.some((form) => encoded.some((bytes) => bytes.includes(form.bytes))) ||
    scan.registered.fingerprints.some((print) => print !== "" && text.includes(print)) ||
    scan.parts.findCredentials(text, scan.parts.patterns).length > 0
  );
}

/** What is wrong with one sink, or undefined. */
function sinkProblem(sink, scan) {
  const isText = (value) => typeof value === "string" && value !== "";
  const given = ["bytes", "file", "store"].filter((form) => sink[form] !== undefined);
  const isRow = Number.isInteger(sink.row) && Object.hasOwn(PATH_ROWS, sink.row);
  if (!isRow || !PATH_ROWS[sink.row].includes(sink.kind)) {
    return "sink-row";
  }
  const hasBlobControl = sink.store === undefined || isText(sink.blob);
  if (!isText(sink.location) || !isText(sink.control) || given.length !== 1 || !hasBlobControl) {
    return "sink-invalid";
  }
  if (isSecretText(sink.location, scan)) {
    return "sink-location";
  }
  if (sink.bytes !== undefined) {
    return sink.bytes instanceof Uint8Array ? undefined : "sink-invalid";
  }
  const path = sink.file ?? sink.store;
  const isFile = typeof path === "string" && isAbsolute(path) && existsSync(path);
  return isFile && statSync(path).isFile() ? undefined : "sink-unreadable";
}

/** The setup codes for an invalid census or secrets: what is wrong and where, never a value. */
function setupCodes(census, secrets, scan) {
  const { text, keys } = secrets.canaries;
  const isEscaped = (value) =>
    !value.isWellFormed() ||
    [...value].some((ch) => ch === '"' || ch === "\\" || ch.charCodeAt(0) < 0x20);
  const isCanaryInvalid =
    text.some((value) => value === "" || isEscaped(value)) ||
    keys.some((key) => key.byteLength === 0);
  const codes = isCanaryInvalid ? ["canary-invalid"] : [];
  census.sinks.forEach((sink, index) => {
    const code = sinkProblem(sink, scan);
    if (code !== undefined) {
      codes.push(`${code} ${index}`);
    }
  });
  return codes;
}

/**
 * A store's TEXT values and blobs: every value of every row of every table, each whole, read-only
 * through `node:sqlite` (T94n.6a's record passes), each where it is by table, column and row
 * ordinal. A table or column whose name would print a secret is named by its ordinal instead.
 */
function valueReads(sink, scan) {
  const named = (name, what, index) => (isSecretText(name, scan) ? `${what}#${index}` : name);
  const records = { read: "records", control: sink.control, units: [] };
  const blobs = { read: "blobs", control: sink.blob, units: [] };
  const store = new DatabaseSync(sink.store, { readOnly: true });
  try {
    const tables = store
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all();
    for (const [index, { name }] of tables.entries()) {
      const table = named(name, "table", index + 1);
      const rows = store.prepare(`SELECT * FROM "${name.replaceAll('"', '""')}"`).iterate();
      let row = 0;
      for (const values of rows) {
        row += 1;
        for (const [ordinal, [column, value]] of Object.entries(values).entries()) {
          const isText = typeof value === "string";
          const read = isText ? records : value instanceof Uint8Array ? blobs : undefined;
          const where = `${table}.${named(column, "column", ordinal + 1)} row ${row}`;
          read?.units.push({
            where: `${isText ? "record" : "blob"} ${where}`,
            bytes: Buffer.from(value),
          });
        }
      }
    }
  } finally {
    store.close();
  }
  return [records, blobs];
}

/**
 * A sink's reads, each with its units of bytes and the control it must find. A store's files are
 * read, and scanned by T72's `scanStoreFiles`, before the store is opened.
 */
function readsOf(sink, scan) {
  if (sink.store === undefined) {
    const read = sink.bytes === undefined ? "file" : "bytes";
    const bytes = Buffer.from(sink.bytes ?? readFileSync(sink.file));
    return [{ read, control: sink.control, units: [{ where: read, bytes }] }];
  }
  const files = scan.parts.storeFiles(sink.store);
  const needles = [...scan.forms.map((form) => form.bytes), Buffer.from(sink.control)];
  const hits = scan.parts
    .scanStoreFiles(files, needles)
    .findings.map((find) => ({ needle: find.canary, at: `${find.kind}@${find.offset}` }));
  const units = files.map((file) => ({ where: file.kind, bytes: readFileSync(file.path) }));
  return [{ read: "files", control: sink.control, units, hits }, ...valueReads(sink, scan)];
}

/** Every read of one sink through the three passes, each with its own control. */
function scanSink(sink, scan, report) {
  const label = `${sink.kind} row ${sink.row} ${sink.location}`;
  const control = scan.forms.length;
  for (const read of readsOf(sink, scan)) {
    const needles = [...scan.forms.map((form) => form.bytes), Buffer.from(read.control)];
    const hits =
      read.hits ??
      read.units.flatMap((unit) =>
        needles.flatMap((needle, index) =>
          offsets(unit.bytes, needle).map((at) => ({ needle: index, at: `${unit.where}@${at}` })),
        ),
      );
    const finds = [
      ...hits
        .filter((hit) => hit.needle < control)
        .map((hit) => ({ pass: `canary ${scan.forms[hit.needle].name}`, at: hit.at })),
      ...read.units.flatMap((unit) => patternFinds(unit, scan.registered, scan.parts)),
    ];
    const where = { kind: sink.kind, row: sink.row, location: sink.location };
    report.found.push(...finds.map((find) => ({ ...where, ...find })));
    if (read.units.every((unit) => unit.bytes.byteLength === 0)) {
      report.vacuous.push(`${label}: ${read.read}`);
    }
    if (!hits.some((hit) => hit.needle === control)) {
      report.missed.push(`${label}: ${read.read} control`);
    }
  }
}

/**
 * Scans `census` (`{ sinks }`) for `secrets` (`{ canaries: { text, keys }, registered: { key,
 * fingerprints } }`) with the loaded `parts`. The report's `status` is `clean`, `findings`,
 * `failed` (a pass read nothing or missed its control, whatever was found) or `setup` (the input
 * is invalid). Each find names its sink's kind, row and location, its pass and where in the sink,
 * never what.
 */
export function scanCensus(census, secrets, parts) {
  const forms = canaryForms(secrets.canaries);
  const scan = { forms, registered: secrets.registered, parts };
  const setup = setupCodes(census, secrets, scan);
  const report = { kinds: [], found: [], vacuous: [], missed: [], setup };
  if (setup.length > 0) {
    return { status: "setup", ...report };
  }
  report.kinds = SINK_KINDS.filter((kind) => census.sinks.some((sink) => sink.kind === kind));
  report.vacuous.push(
    ...(census.sinks.length === 0 ? ["sinks"] : []),
    ...(forms.length === 0 ? ["canary"] : []),
    ...(parts.patterns.patterns.length === 0 ? ["pattern"] : []),
    ...(secrets.registered.fingerprints.length === 0 ? ["fingerprint"] : []),
  );
  report.missed.push(...missedProbes(secrets.registered, parts));
  for (const sink of census.sinks) {
    scanSink(sink, scan, report);
  }
  const hasFailed = report.vacuous.length > 0 || report.missed.length > 0;
  const status = hasFailed ? "failed" : report.found.length > 0 ? "findings" : "clean";
  return { status, ...report };
}

/** A report that holds only its setup codes. */
const setupReport = (setup) => ({
  status: "setup",
  kinds: [],
  found: [],
  vacuous: [],
  missed: [],
  setup,
});

/** The JSON that `read` returns, or undefined when it cannot be read or parsed. */
function parsed(read) {
  try {
    return JSON.parse(read());
  } catch {
    // An unreadable input is a setup code; the error's message could quote what was read.
    return undefined;
  }
}

const isStrings = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/**
 * The command's input as `scanCensus` takes it: the census file (`{ version: 1, sinks }`, a sink's
 * bytes in base64) and the secrets text from standard input (`{ canaries: { text, keys },
 * registered: { key, fingerprints } }`, each key in base64). Returns `{ census, secrets }`, or
 * `{ setup }` with the codes of what could not be read.
 */
export function readInput(censusFile, secretsText) {
  const census =
    censusFile === undefined ? undefined : parsed(() => readFileSync(censusFile, "utf8"));
  const secrets = parsed(() => secretsText);
  const isCensus =
    census?.version === 1 &&
    Array.isArray(census.sinks) &&
    census.sinks.every((sink) => typeof sink === "object" && sink !== null);
  const isSecrets =
    isStrings(secrets?.canaries?.text) &&
    isStrings(secrets.canaries.keys) &&
    isStrings(secrets.registered?.fingerprints) &&
    ["undefined", "string"].includes(typeof secrets.registered.key);
  if (!isCensus || !isSecrets) {
    return {
      setup: [
        ...(isCensus ? [] : ["census-unreadable"]),
        ...(isSecrets ? [] : ["secrets-unreadable"]),
      ],
    };
  }

  const base64 = (text) => Buffer.from(text, "base64");
  const { key, fingerprints } = secrets.registered;
  return {
    census: {
      sinks: census.sinks.map((sink) =>
        typeof sink.bytes === "string" ? { ...sink, bytes: base64(sink.bytes) } : sink,
      ),
    },
    secrets: {
      canaries: { text: secrets.canaries.text, keys: secrets.canaries.keys.map(base64) },
      registered: { key: key === undefined ? undefined : base64(key), fingerprints },
    },
  };
}

/**
 * The report as lines of text, locations only: its setup codes, finds, vacuous passes and missed
 * controls, then a summary line.
 */
export function reportLines(report) {
  const kinds = report.kinds.length > 0 ? report.kinds.join(",") : "none";
  return [
    ...report.setup.map((code) => `setup ${code}`),
    ...report.found.map(
      (find) => `found ${find.kind} row ${find.row} ${find.location}: ${find.pass} ${find.at}`,
    ),
    ...report.vacuous.map((what) => `vacuous ${what}`),
    ...report.missed.map((what) => `missed ${what}`),
    `secret-census: ${report.status} (${report.found.length} found; kinds ${kinds})`,
  ];
}

/** The command's exit for each status: a pass that failed is never a pass. */
export const EXIT = Object.freeze({ clean: 0, findings: 1, failed: 2, setup: 2 });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(async () => {
    const { values } = parseArgs({ options: { census: { type: "string" } } });
    // The secrets come only through a pipe: a terminal is never read, so it gives no secrets.
    const chunks = [];
    for await (const chunk of process.stdin.isTTY ? [] : process.stdin) {
      chunks.push(chunk);
    }
    const parts = await loadParts();
    const input = readInput(values.census, Buffer.concat(chunks).toString("utf8"));
    let report = setupReport(input.setup ?? []);
    if (parts === null) {
      report = setupReport(["parts-not-built"]);
    } else if (input.setup === undefined) {
      report = scanCensus(input.census, input.secrets, parts);
    }
    for (const line of reportLines(report)) {
      console.log(line);
    }
    return EXIT[report.status];
  });
}
