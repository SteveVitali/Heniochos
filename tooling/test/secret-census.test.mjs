// T97c (REQ-SEC-445, as a part; ADR-382): the census scanner and its seeded leaks. A leak seeded
// into each of S4 §6's seven sinks is found at its location, in each canary form; Host is seeded by
// a fixture file standing for a hosted participant's environment, since no C0 path reaches it.
// Every credential is a fake built at run time by T3's convention, and every sink is the case's
// own, under its own temporary root. No assertion prints a report or an output before its leak
// check has passed.
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { loadParts, reportLines, scanCensus } from "../scan/secret-census.mjs";

const parts = await loadParts();
const { credentialFingerprint, fakeCredential } = parts;
const SCRIPT = join(REPO_ROOT, "tooling", "scan", "secret-census.mjs");

/** The custody's key canary and the run's fingerprint key: bytes made at run time. */
const KEY = Uint8Array.from({ length: 32 }, (_, i) => (i * 37 + 11) % 256);
const FINGERPRINT_KEY = Uint8Array.from({ length: 32 }, (_, i) => (i * 53 + 7) % 256);
/** The bound credential, and a pattern-shaped value that is not a canary. */
const TEXT = fakeCredential("anthropic-api-key", 3);
const OTHER = fakeCredential("github-token", 2);

const registered = (values) => ({
  key: FINGERPRINT_KEY,
  fingerprints: values.map((value) => credentialFingerprint(FINGERPRINT_KEY, value).value),
});
const SECRETS = { canaries: { text: [TEXT], keys: [KEY] }, registered: registered([TEXT, OTHER]) };

/**
 * Each canary form, built here and not by the scanner, so that a form the scanner drops is missed.
 */
const raw = Buffer.from(KEY);
const FORMS = [
  ["text#0 utf8", Buffer.from(TEXT)],
  ["key#0 raw", raw],
  ["key#0 hex", Buffer.from(raw.toString("hex"))],
  ["key#0 base64", Buffer.from(raw.toString("base64"))],
  ["key#0 base64url", Buffer.from(raw.toString("base64url"))],
];
const VALUES = FORMS.map(([, bytes]) => bytes);
/** Every printable form of a secret, and every registered fingerprint: none may reach a report. */
const SECRET_TEXTS = [
  TEXT,
  OTHER,
  ...VALUES.slice(2).map((bytes) => bytes.toString()),
  ...SECRETS.registered.fingerprints,
];
/** How many secrets `output` holds, the raw key among them as bytes or as Latin-1 text. */
const leaks = (output) => {
  const bytes = Buffer.from(output);
  const texts = SECRET_TEXTS.filter((secret) => bytes.includes(secret)).length;
  const isRaw = bytes.includes(raw) || String(output).includes(raw.toString("latin1"));
  return texts + (isRaw ? 1 : 0);
};
/** The report, once no secret is in it or in its lines. */
const checked = (report) => {
  expect(leaks(JSON.stringify(report)) + leaks(reportLines(report).join("\n"))).toBe(0);
  return report;
};

/**
 * Each sink kind with a row of S4 §6 that reaches it, the form it is given in, and its location.
 */
const KINDS = [
  ["Ctx", 1, "bytes", "the model request's messages"],
  ["Tool", 3, "bytes", "a tool result"],
  ["Env", 2, "bytes", "a spawned command's environment"],
  ["Log", 14, "file", "the sidecar's argv and log"],
  ["Exp", 16, "file", "a span export"],
  ["Ldg", 17, "store", "the run's ledger"],
  ["Host", 18, "file", "a hosted participant's environment (fixture)"],
];

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});
/** The case's own temporary root, resolved as the landed cases resolve theirs. */
function caseRoot() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "t97c-census-")));
  roots.push(root);
  return root;
}

/** The control's line, then each value on its own line: the bytes and each value's offset. */
function seeded(control, values) {
  const chunks = [Buffer.from(`${control}\n`)];
  const at = [];
  let length = chunks[0].byteLength;
  for (const bytes of values) {
    at.push(length);
    chunks.push(bytes, Buffer.from("\n"));
    length += bytes.byteLength + 1;
  }
  return { bytes: Buffer.concat(chunks), at };
}

/**
 * A SQLite store at `path`, with `texts` in a TEXT column and `blobs` in a BLOB column, a row each.
 */
function storeAt(path, texts, blobs) {
  const store = new DatabaseSync(path);
  try {
    store.exec("CREATE TABLE records (body TEXT); CREATE TABLE blobs (bytes BLOB)");
    for (const text of texts) {
      store.prepare("INSERT INTO records VALUES (?)").run(text);
    }
    for (const bytes of blobs) {
      store.prepare("INSERT INTO blobs VALUES (?)").run(bytes);
    }
  } finally {
    store.close();
  }
  return path;
}

/**
 * One sink of the entry's kind, under `root`, holding `values`, and where each value is: as bytes
 * or a file, the control's line and then each value's; as a store, the control as a record, then
 * the blob control and each value as a blob.
 */
function sinkOf(root, [kind, row, form, location], values) {
  const sink = { kind, row, location, control: `${kind} control` };
  const { bytes, at } = seeded(sink.control, values);
  if (form === "store") {
    const blob = `${kind} blob control`;
    const store = storeAt(join(root, `${kind}.db`), [sink.control], [Buffer.from(blob), ...values]);
    return {
      sink: { ...sink, blob, store },
      at: values.map((_, i) => `blob blobs.bytes row ${i + 2}@0`),
    };
  }
  const file = join(root, `${kind}.sink`);
  if (form === "file") {
    writeFileSync(file, bytes);
  }
  const given = form === "file" ? { file } : { bytes };
  return { sink: { ...sink, ...given }, at: at.map((offset) => `${form}@${offset}`) };
}

describe("the census scanner (T97c deliverables 1 and 2)", () => {
  it("finds a leak seeded into each of the seven sink kinds at its location, in each canary form", () => {
    const root = caseRoot();
    const expected = [];
    const sinks = KINDS.map((entry) => {
      const [kind, row, form, location] = entry;
      const { sink, at } = sinkOf(root, entry, VALUES);
      const where = { kind, row, location };
      const inFile = { ...where, at: expect.stringMatching(/^database@\d+$/u) };
      for (const [index, [name]] of FORMS.entries()) {
        expected.push({ ...where, pass: `canary ${name}`, at: at[index] });
        if (form === "store") {
          expected.push({ ...inFile, pass: `canary ${name}` });
        }
      }
      expected.push(
        { ...where, pass: "pattern anthropic-api-key", at: at[0] },
        { ...where, pass: "fingerprint anthropic-api-key", at: at[0] },
      );
      return sink;
    });

    const report = checked(scanCensus({ sinks }, SECRETS, parts));

    expect(report.status).toBe("findings");
    expect(report.kinds).toEqual(["Ctx", "Tool", "Env", "Log", "Exp", "Ldg", "Host"]);
    expect(report.found).toEqual(expect.arrayContaining(expected));
    expect([report.vacuous, report.missed, report.setup]).toEqual([[], [], []]);
  });

  it("reports a pattern-shaped value whose fingerprint is registered as a fingerprint find, at its location", () => {
    const location = "a tool result";
    const line = "Tool control\nconfig: ";
    const bytes = Buffer.from(`${line}${OTHER}\nand ${fakeCredential("npm-token", 1)}\n`);
    const sink = { kind: "Tool", row: 3, location, control: "Tool control", bytes };
    const at = `bytes@${line.length}`;
    const npm = `bytes@${line.length + OTHER.length + 5}`;

    const report = checked(scanCensus({ sinks: [sink] }, SECRETS, parts));

    expect(report.found).toEqual([
      { kind: "Tool", row: 3, location, pass: "pattern github-token", at },
      { kind: "Tool", row: 3, location, pass: "fingerprint github-token", at },
      { kind: "Tool", row: 3, location, pass: "pattern npm-token", at: npm },
    ]);
  });

  it("finds a store's leak in its files, its TEXT values and its blobs, each blob read whole", () => {
    const path = join(caseRoot(), "ledger.db");
    const named = `CREATE TABLE "${VALUES[2]}" ("${TEXT}" TEXT)`;
    const body = `{"output":"key ${TEXT}"}`;
    const large = Buffer.concat([Buffer.alloc(9000, 0x2e), raw, Buffer.alloc(3000, 0x2e)]);
    const writer = new DatabaseSync(path);
    try {
      writer.exec("PRAGMA journal_mode = WAL; CREATE TABLE events (kind TEXT, body TEXT)");
      writer.exec("CREATE TABLE blobs (digest TEXT, bytes BLOB)");
      writer.prepare("INSERT INTO events VALUES (?, ?)").run("run.started", "principal-1");
      writer.prepare("INSERT INTO events VALUES (?, ?)").run("tool.result", body);
      writer.prepare("INSERT INTO blobs VALUES (?, ?)").run("d1", Buffer.from("shell: argv"));
      writer.prepare("INSERT INTO blobs VALUES (?, ?)").run("d2", large);
      writer.exec(named);
      writer.prepare(`INSERT INTO "${VALUES[2]}" VALUES (?)`).run(TEXT);
      const control = { control: "principal-1", blob: "shell: argv", store: path };
      const sink = { kind: "Ldg", row: 17, location: "the run's ledger", ...control };
      const where = { kind: "Ldg", row: 17, location: "the run's ledger" };

      const report = checked(scanCensus({ sinks: [sink] }, SECRETS, parts));

      expect(report.status).toBe("findings");
      expect(report.found).toEqual(
        expect.arrayContaining([
          { ...where, pass: "canary text#0 utf8", at: expect.stringMatching(/^wal@\d+$/u) },
          { ...where, pass: "canary text#0 utf8", at: "record events.body row 2@15" },
          { ...where, pass: "pattern anthropic-api-key", at: "record events.body row 2@15" },
          { ...where, pass: "canary key#0 raw", at: "blob blobs.bytes row 2@9000" },
          { ...where, pass: "canary text#0 utf8", at: "record table#1.column#1 row 1@0" },
        ]),
      );
      expect([report.vacuous, report.missed]).toEqual([[], []]);
    } finally {
      writer.close();
    }
  });

  it("reports nothing for a clean census, and passes only with each pass's positive control found", () => {
    const root = caseRoot();
    const clean = { sinks: KINDS.map((entry) => sinkOf(root, entry, []).sink) };
    const env = { kind: "Env", row: 2, location: "a spawned command's environment" };
    const label = "Env row 2 a spawned command's environment";
    const ledger = { kind: "Ldg", row: 17, location: "a ledger", control: "c", blob: "b" };
    const unkeyed = { fingerprints: SECRETS.registered.fingerprints };
    const noPatterns = { ...parts, patterns: { version: 1, patterns: [] } };
    const cases = [
      [{ sinks: [{ ...env, control: "PATH=", bytes: Buffer.from("HOME=/h\n") }] }, SECRETS, parts],
      [{ sinks: [{ ...env, control: "PATH=", bytes: Buffer.alloc(0) }] }, SECRETS, parts],
      [{ sinks: [{ ...env, control: "PATH=", bytes: Buffer.from(TEXT) }] }, SECRETS, parts],
      [{ sinks: [{ ...ledger, store: storeAt(join(root, "a.db"), ["c"], []) }] }, SECRETS, parts],
      [{ sinks: [] }, SECRETS, parts],
      [clean, { ...SECRETS, canaries: { text: [], keys: [] } }, parts],
      [clean, { ...SECRETS, registered: unkeyed }, parts],
      [clean, { ...SECRETS, registered: { key: FINGERPRINT_KEY, fingerprints: [] } }, parts],
      [clean, SECRETS, { ...parts, findCredentials: () => [] }],
      [clean, SECRETS, noPatterns],
    ];
    const failed = [
      { vacuous: [], missed: [`${label}: bytes control`] },
      { vacuous: [`${label}: bytes`], missed: [`${label}: bytes control`] },
      { vacuous: [], missed: [`${label}: bytes control`] },
      { vacuous: ["Ldg row 17 a ledger: blobs"], missed: ["Ldg row 17 a ledger: blobs control"] },
      { vacuous: ["sinks"], missed: [] },
      { vacuous: ["canary"], missed: [] },
      { vacuous: [], missed: ["fingerprint control"] },
      { vacuous: ["fingerprint"], missed: [] },
      { vacuous: [], missed: ["pattern control", "fingerprint control"] },
      { vacuous: ["pattern"], missed: ["pattern control", "fingerprint control"] },
    ];

    expect(checked(scanCensus(clean, SECRETS, parts))).toEqual({
      status: "clean",
      kinds: KINDS.map(([kind]) => kind),
      found: [],
      vacuous: [],
      missed: [],
      setup: [],
    });
    const reports = cases.map(([census, secrets, given]) =>
      checked(scanCensus(census, secrets, given)),
    );
    expect(reports.map(({ status, vacuous, missed }) => ({ status, vacuous, missed }))).toEqual(
      failed.map((expected) => ({ status: "failed", ...expected })),
    );
  });

  it("refuses an invalid census or canary as setup, naming what is wrong and where, never a value", async () => {
    const root = caseRoot();
    const sink = { kind: "Tool", row: 3, location: "a tool result", control: "c", bytes: raw };
    const log = { kind: "Log", row: 14, location: "a log", control: "c" };
    const ledger = { kind: "Ldg", row: 17, location: "a ledger", control: "c" };
    const census = {
      sinks: [
        sink,
        { ...sink, row: 14 },
        { ...sink, kind: "Wire" },
        { ...sink, location: `the result of ${TEXT}` },
        { ...sink, location: `key ${raw.toString("hex")}` },
        { ...sink, location: `key ${raw.toString("latin1")}` },
        { ...sink, location: `print ${SECRETS.registered.fingerprints[1]}` },
        { ...sink, control: "" },
        { ...sink, file: join(root, "a.sink") },
        { ...log, file: join(root, "absent") },
        { ...log, file: "relative.log" },
        { ...ledger, store: join(root, "a.sink") },
        { ...ledger, blob: "b", store: join(root, "absent.db") },
      ],
    };
    const escaped = { ...SECRETS, canaries: { text: ['a"b'], keys: [] } };
    writeFileSync(join(root, "a.sink"), "c");

    const report = checked(scanCensus(census, SECRETS, parts));

    expect(report).toEqual({
      status: "setup",
      kinds: [],
      found: [],
      vacuous: [],
      missed: [],
      setup: [
        "sink-row 1",
        "sink-row 2",
        "sink-location 3",
        "sink-location 4",
        "sink-location 5",
        "sink-location 6",
        "sink-invalid 7",
        "sink-invalid 8",
        "sink-unreadable 9",
        "sink-unreadable 10",
        "sink-invalid 11",
        "sink-unreadable 12",
      ],
    });
    expect(scanCensus({ sinks: [sink] }, escaped, parts).setup).toEqual(["canary-invalid"]);
    expect(await loadParts(root)).toBe(null);
  });
});

describe("the census command (T97c deliverable 1)", () => {
  /**
   * The command run on `census` with `secrets` on its standard input, in a test-only environment.
   */
  function command(root, census, secrets, args = ["--census", join(root, "census.json")]) {
    writeFileSync(join(root, "census.json"), JSON.stringify(census));
    const run = spawnSync(process.execPath, [SCRIPT, ...args], {
      cwd: root,
      env: { HOME: root },
      input: secrets,
    });
    return { status: run.status, output: Buffer.concat([run.stdout, run.stderr]) };
  }
  const asJson = ({ sink, at }) => ({
    sink: sink.bytes === undefined ? sink : { ...sink, bytes: sink.bytes.toString("base64") },
    at,
  });

  it("exits 0 on a clean census, 1 on a finding and 2 on setup, and prints locations only", () => {
    const entries = [KINDS[2], KINDS[3], KINDS[5]];
    const [cleanRoot, leakyRoot, root] = [caseRoot(), caseRoot(), caseRoot()];
    const clean = entries.map((entry) => asJson(sinkOf(cleanRoot, entry, [])).sink);
    const leaky = entries.map((entry) => asJson(sinkOf(leakyRoot, entry, VALUES)));
    const secretsOf = (text, keys) =>
      JSON.stringify({
        canaries: { text, keys },
        registered: {
          key: Buffer.from(FINGERPRINT_KEY).toString("base64"),
          fingerprints: SECRETS.registered.fingerprints,
        },
      });
    const secrets = secretsOf([TEXT], [raw.toString("base64")]);
    const noCanaries = secretsOf([], []);

    const runs = [
      command(cleanRoot, { version: 1, sinks: clean }, secrets),
      command(leakyRoot, { version: 1, sinks: leaky.map(({ sink }) => sink) }, secrets),
      command(root, { version: 1, sinks: [] }, secrets),
      command(cleanRoot, { version: 1, sinks: clean }, noCanaries),
      command(root, { version: 2, sinks: [] }, "not json"),
      command(root, { version: 1, sinks: [] }, secrets, []),
      command(root, { version: 1, sinks: [] }, secrets, ["--values"]),
    ];

    expect(runs.map(({ output }) => leaks(output))).toEqual(runs.map(() => 0));
    expect(runs.map(({ status }) => status)).toEqual([0, 1, 2, 2, 2, 2, 2]);
    const lines = runs.map(({ output }) => output.toString().split("\n"));
    expect(lines[0]).toContain("secret-census: clean (0 found; kinds Env,Log,Ldg)");
    expect(lines[1]).toEqual(
      expect.arrayContaining([
        `found Env row 2 a spawned command's environment: canary key#0 hex ${leaky[0].at[2]}`,
        `found Log row 14 the sidecar's argv and log: canary text#0 utf8 ${leaky[1].at[0]}`,
        `found Ldg row 17 the run's ledger: canary key#0 base64url ${leaky[2].at[4]}`,
        expect.stringMatching(/^secret-census: findings \(\d+ found; kinds Env,Log,Ldg\)$/u),
      ]),
    );
    expect(lines[2]).toContain("vacuous sinks");
    expect(lines[3]).toContain("vacuous canary");
    expect(lines[4]).toEqual(
      expect.arrayContaining(["setup census-unreadable", "setup secrets-unreadable"]),
    );
    expect(lines[5]).toContain("setup census-unreadable");
    expect(lines[6]).toEqual(expect.arrayContaining([expect.stringMatching(/^error: \w+ at /u)]));
  });

  it("reads a store's TEXT and BLOB values only, past its INTEGER, REAL and NULL values (T97c.1; ADR-383)", () => {
    /** A store whose one table holds INTEGER, REAL and NULL values beside the TEXT and the BLOB. */
    const typed = (root, body) => {
      const path = join(root, "typed.db");
      const store = new DatabaseSync(path);
      try {
        store.exec("CREATE TABLE events (seq INTEGER, at REAL, note TEXT, body TEXT, bytes BLOB)");
        const insert = store.prepare("INSERT INTO events VALUES (?, ?, ?, ?, ?)");
        insert.run(1, 0.5, null, "principal-1", Buffer.from("shell: argv"));
        insert.run(2, 1.5, null, body, null);
      } finally {
        store.close();
      }
      const sink = { kind: "Ldg", row: 17, location: "a typed ledger", control: "principal-1" };
      return { version: 1, sinks: [{ ...sink, blob: "shell: argv", store: path }] };
    };
    const secrets = JSON.stringify({
      canaries: { text: [TEXT], keys: [raw.toString("base64")] },
      registered: {
        key: Buffer.from(FINGERPRINT_KEY).toString("base64"),
        fingerprints: SECRETS.registered.fingerprints,
      },
    });
    const [cleanRoot, leakyRoot] = [caseRoot(), caseRoot()];

    const runs = [
      command(cleanRoot, typed(cleanRoot, "run.started"), secrets),
      command(leakyRoot, typed(leakyRoot, `key ${TEXT}`), secrets),
    ];

    expect(runs.map(({ output }) => leaks(output))).toEqual([0, 0]);
    expect(runs.map(({ status }) => status)).toEqual([0, 1]);
    const [clean, leaky] = runs.map(({ output }) => output.toString().split("\n"));
    expect(clean).toContain("secret-census: clean (0 found; kinds Ldg)");
    expect(leaky).toEqual(
      expect.arrayContaining([
        "found Ldg row 17 a typed ledger: canary text#0 utf8 record events.body row 2@4",
        "found Ldg row 17 a typed ledger: pattern anthropic-api-key record events.body row 2@4",
      ]),
    );
    expect(leaky.filter((line) => /^(vacuous|missed|setup) /u.test(line))).toEqual([]);
  });
});
