// T91 D4's ledger half (REQ-EVAL-306; SD-161; ADR-290): `createRun`'s optional `causes` is every
// header draft's envelope cause, so a scoring run's header is caused by its subject's terminal event.
// `ledger.run.created`'s body is unchanged. A cause in the store's scope that names no committed record
// is refused `cause_unresolved` and nothing is written, a causes value that is no list is refused
// `causes_invalid`, and a header with no causes carries none, on the memory store and on a SQLite store
// in a temporary directory.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EventEnvelope, RecordRef, StoreScope } from "@heniochos/contracts";
import type { RunHeader } from "@heniochos/contracts/run";
import { type StoreAdapter, createLedger, createMemoryStore } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t91",
  storeEpoch: 0,
} as StoreScope;
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a91",
  principal: "p-1",
  participantClass: "native",
  start: "started",
} as RunHeader;
const PRODUCERS = [{ part: "ledger" }, { part: "evals" }];
const TERMINAL = {
  kind: "ledger.run.completed",
  schema: {
    id: "heniochos/terminal-outcome@1",
    digest: "sha256:8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4",
  },
  payload: {
    kind: "completed",
    reason: "answered",
    cause: "subject",
    verification: { required: false, status: "not-run" },
  },
} as const;
const dir = mkdtempSync(join(tmpdir(), "heniochos-t91-header-causes-"));
const opened: { close(): void }[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
const stores: [string, () => StoreAdapter][] = [
  ["memory", () => createMemoryStore({ scope: SCOPE })],
  [
    "sqlite",
    () => {
      const s = openSqliteStore({
        scope: SCOPE,
        path: join(dir, "causes.db"),
        busyTimeoutMs: 1000,
      });
      opened.push(s);
      return s;
    },
  ],
];

const all = async (ledger: ReturnType<typeof createLedger>, run: RecordRef["stream"]["ref"]) => {
  const out: EventEnvelope[] = [];
  for await (const e of ledger.reader.events(run as never)) {
    out.push(e);
  }
  return out;
};

describe.each(stores)("a header's envelope causes on the %s store", (_, open) => {
  it("puts the subject's terminal on every header draft, refuses an unresolved cause and a non-list, and adds nothing without causes", async () => {
    const ledger = createLedger({}, { store: open() });
    const subject = await ledger.createRun(HEADER, PRODUCERS);
    expect(subject.ok).toBe(true);
    if (!subject.ok) {
      return;
    }
    const receipt = await subject.value.append([TERMINAL]);
    const terminal: RecordRef = {
      stream: { kind: "run", ref: subject.value.run },
      seq: receipt.last,
      hash: receipt.head.hash,
    };
    const scoring = await ledger.createRun(HEADER, PRODUCERS, undefined, undefined, {
      causes: [terminal],
    });
    expect(scoring.ok).toBe(true);
    if (!scoring.ok) {
      return;
    }
    const header = await all(ledger, scoring.value.run);
    expect(header.map((e) => e.kind)).toEqual(["ledger.run.created", "ledger.run.started"]);
    expect(header.map((e) => e.causes)).toEqual([[terminal], [terminal]]);
    // The created body is the one T23 states: no cause member is added to it.
    expect(Object.keys(header[0]?.payload as object)).not.toContain("causes");

    const forged = { ...terminal, hash: `sha256:${"0".repeat(64)}` } as RecordRef;
    const unresolved = await ledger.createRun(HEADER, PRODUCERS, undefined, undefined, {
      causes: [forged],
    });
    expect(unresolved.ok ? null : unresolved.error).toMatchObject({
      code: "refused",
      reason: "ref_unresolved",
      detail: { code: "cause_unresolved" },
    });
    const invalid = await ledger.createRun(HEADER, PRODUCERS, undefined, undefined, {
      causes: terminal as never,
    });
    expect(invalid.ok ? null : invalid.error).toMatchObject({ detail: { code: "causes_invalid" } });

    const plain = await ledger.createRun(HEADER, PRODUCERS);
    expect(plain.ok).toBe(true);
    if (plain.ok) {
      expect((await all(ledger, plain.value.run)).map((e) => e.causes)).toEqual([[], []]);
    }
    // Only the subject's two header events, its terminal and the two valid headers were written.
    const runs = await ledger.open();
    expect(runs.length).toBe(2);
  });
});
