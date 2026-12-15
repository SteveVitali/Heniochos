// T100d's byte-scan cases (direction 8; ADR-397), over a fixture SQLite store under each case's root:
// - the record and blob passes, each with its positive control;
// - the leg report, composed over them and T72's pass over the store's files.
// A canary longer than a page sits in a stored blob. SQLite splits it across overflow pages, so the
// file pass misses it and only the blob pass finds it. The canaries are synthetic.
import "./no-network.js";
import { createHash } from "node:crypto";
import { basename, join } from "node:path";
import { ledger, ledgerSqlite } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { scanStore } from "./byte-scan.js";
import { assembleLegReport } from "./legs/evidence.js";
import { later, tempRoot } from "./support.js";

const utf8 = (s: string) => new TextEncoder().encode(s);
const RECORD = utf8("T100D-RECORD-CANARY");
/** 5,040 bytes, past a 4,096-byte page: no page holds it whole. */
const SPLIT = utf8("T100D-SPLIT-".repeat(420));
const CONTROLS = { record: utf8("principal-1"), blob: utf8("T100D-CONTROL-BLOB") };
const digest = (b: Uint8Array) => `sha256:${createHash("sha256").update(b).digest("hex")}`;

/** A store holding one run, whose record carries `marker`, and `blobs`. */
async function fixture(blobs: readonly Uint8Array[], marker = "clean") {
  const db = join(tempRoot("t100d-scan"), "ledger.db");
  const scope = { deployment: "dep-b", tenant: "ten-b", store: "store-b", storeEpoch: 0 };
  const store = ledgerSqlite.openSqliteStore({ scope: scope as never, path: db });
  later(() => store.close());
  const l = ledger.createLedger({}, { store, keystore: ledger.testKeystore() });
  const header = {
    conversation: "conv-b",
    principal: "principal-1",
    participantClass: "native",
    start: "started",
  };
  const run = await l.createRun(header as never, [{ part: "_t100d" }]);
  const schema = { id: "heniochos/model/call-requested@2", digest: `sha256:${"5".repeat(64)}` };
  const appended =
    run.ok &&
    (await run.value.tryAppend([
      { kind: "model.call.requested", schema, payload: { marker } } as never,
    ]));
  const committed = await store.commit({
    commit: "blob-1",
    writes: [],
    blobs: blobs.map((bytes) => ({ digest: digest(bytes), bytes })),
  });
  if (!(appended && appended.ok) || committed.kind !== "committed") {
    throw new Error("the fixture store was not written");
  }
  return { db, store };
}
/** T72's pass over the store's files, the run's principal its control. */
function filePass(db: string, canaries: readonly Uint8Array[]) {
  const files = ledgerSqlite.storeFiles(db);
  const { findings } = ledgerSqlite.scanStoreFiles(files, [...canaries, CONTROLS.record]);
  const n = canaries.length;
  return {
    read: files.length,
    found: findings
      .filter((f) => f.canary < n)
      .map((f) => `store ${basename(f.path)}@${String(f.offset)}`),
    missed: findings.some((f) => f.canary === n) ? [] : ["store:principal"],
  };
}

describe("the byte scan's record and blob passes (T100d; ADR-397)", () => {
  it("finds each pass's positive control, and no canary in a clean store", async () => {
    const { db } = await fixture([CONTROLS.blob]);
    const scan = scanStore(db, [RECORD, SPLIT], CONTROLS);
    expect({ ...scan, read: { records: scan.read.records > 0, blobs: scan.read.blobs } }).toEqual({
      read: { records: true, blobs: 1 },
      found: [],
      vacuous: [],
      missed: [],
    });
  });

  it("finds a record's canary by its row, and a canary split across overflow pages by the blob pass only", async () => {
    const at = utf8("x".repeat(100));
    const split = new Uint8Array([...at, ...SPLIT]);
    const { db } = await fixture([CONTROLS.blob, split], "T100D-RECORD-CANARY");
    expect(scanStore(db, [RECORD, SPLIT], CONTROLS).found).toEqual([
      "record events.body model.call.requested#3",
      `blob ${digest(split)}@100`,
    ]);
    // The file pass finds the record's canary but not the split one.
    expect(filePass(db, [RECORD, SPLIT]).found.length).toBeGreaterThan(0);
    expect(filePass(db, [SPLIT]).found).toEqual([]);
  });

  it("reports a vacuous blob pass and each missed control, and refuses an empty canary", async () => {
    const { db } = await fixture([]);
    const absent = { record: utf8("principal-absent"), blob: CONTROLS.blob };
    expect(scanStore(db, [RECORD], absent)).toMatchObject({
      vacuous: ["blobs"],
      missed: ["records:control", "blobs:control"],
    });
    expect(() => scanStore(db, [new Uint8Array(0)], CONTROLS)).toThrow(
      "a canary holds at least one byte",
    );
  });

  it("holds the leg report on the split canary, which only its blob pass found", async () => {
    const split = new Uint8Array([...utf8("y".repeat(40)), ...SPLIT]);
    const { db, store } = await fixture([CONTROLS.blob, split]);
    const files = filePass(db, [RECORD, SPLIT]);
    const rows = scanStore(db, [RECORD, SPLIT], CONTROLS);
    const scan = {
      read: { store: files.read, ...rows.read },
      found: [...files.found, ...rows.found],
      vacuous: rows.vacuous,
      missed: [...files.missed, ...rows.missed],
    };
    const r = await assembleLegReport({
      leg: "LV-01",
      gate: "GATE-LIVE-0",
      build: {
        artifact: `sha256:${"1".repeat(64)}`,
        sourceSha: "b".repeat(40),
        helper: `sha256:${"2".repeat(64)}`,
      },
      stores: [{ ledger: store, scan }],
      journal: {
        path: "docs/build/reports/t100d-journal.json",
        events: [{ kind: "admitted", ref: "job-b", leg: "LV-01", gate: "GATE-LIVE-0" } as never],
      },
      job: "job-b",
      evidence: {
        record: "testkit.evidence-report",
        schemaVersion: 1,
        subjectDigest: `sha256:${"1".repeat(64)}`,
        observedAt: "2026-12-15T00:00:00Z",
        cells: [],
      },
      cells: [],
    });
    expect(r.ok && r.value.stores[0]?.check.violations).toEqual([]);
    expect(r.ok && r.value.held).toEqual([`dep-b/ten-b/store-b@0 canary blob ${digest(split)}@40`]);
  });
});
