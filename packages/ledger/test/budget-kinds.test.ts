// T77a AC1 (REQ-KRN-134 to -136; ADR-105, ADR-134, ADR-257): the budget guard's three new kinds on a
// real store. Each stated draft appends to a SQLite store in a temporary directory under producer
// `budget`, reads back unchanged, and matches its committed body schema; the committed schema refuses
// an unknown member and a float fraction; the store refuses inline content; and each kind stated
// with its X1 semantic owner (`accounting/guard`, which names no part) is refused `owner_unresolved`.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type KindSpec, type StoreScope, check, kindTable } from "@heniochos/contracts";
import type { EventDraft, RunHeader } from "@heniochos/contracts/run";
import { createLedger, loadKindRegistry, validateDraft } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { CONVERSATION, STATED_DRAFTS } from "./fixtures/drafts.fixture.js";

const KINDS = {
  "budget.limit.warned": "budget-limit-warned",
  "budget.guard.tripped": "budget-guard-tripped",
  "budget.reservation.released": "budget-reservation-released",
} as const;
const committed = (file: string) =>
  JSON.parse(
    readFileSync(new URL(`../../contracts/schemas/${file}.1.json`, import.meta.url), "utf8"),
  ) as object;
const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 0,
} as StoreScope;
const HEADER = {
  conversation: CONVERSATION,
  principal: "p-1",
  participantClass: "native",
  start: "started",
} as unknown as RunHeader;
const dir = mkdtempSync(join(tmpdir(), "heniochos-t77a-budget-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const registry = loadKindRegistry();
const budget = { registry, producer: { part: "budget" }, conversation: CONVERSATION } as never;

describe("the guard's warning, trip and release kinds on a real store (T77a AC1)", () => {
  it("appends each stated draft under producer budget to SQLite, reads it back, and matches its committed schema", async () => {
    const store = openSqliteStore({
      scope: SCOPE,
      path: join(dir, "t77a.db"),
      busyTimeoutMs: 1000,
    });
    try {
      const ledger = createLedger({}, { store, registry });
      const w = await ledger.createRun(HEADER, [{ part: "budget" }]);
      if (!w.ok) {
        throw new Error(JSON.stringify(w.error));
      }
      for (const kind of Object.keys(KINDS) as (keyof typeof KINDS)[]) {
        const r = await w.value.append([STATED_DRAFTS[kind] as unknown as EventDraft]);
        expect(r.first, kind).toBe(r.last);
      }
      const read = [];
      for await (const e of ledger.reader.events(w.value.run, { kinds: Object.keys(KINDS) })) {
        read.push(e);
      }
      expect(read.map((e) => [e.kind, e.producer.part])).toEqual(
        Object.keys(KINDS).map((k) => [k, "budget"]),
      );
      for (const e of read) {
        expect(e.payload, e.kind).toEqual(STATED_DRAFTS[e.kind as keyof typeof KINDS].payload);
        expect(check(committed(KINDS[e.kind as keyof typeof KINDS]), e.payload).ok, e.kind).toBe(
          true,
        );
      }
      await w.value.lease.release();
    } finally {
      store.close();
    }
  });

  it("refuses an unknown member or a float fraction by the committed schema, and inline content at append", () => {
    const warned = STATED_DRAFTS["budget.limit.warned"];
    const schema = committed(KINDS["budget.limit.warned"]);
    expect(check(schema, { ...warned.payload, note: "x" }).ok).toBe(false);
    expect(check(schema, { ...warned.payload, fraction: 0.8 }).ok).toBe(false);
    for (const kind of Object.keys(KINDS) as (keyof typeof KINDS)[]) {
      const d = STATED_DRAFTS[kind];
      expect(check(committed(KINDS[kind]), { ...d.payload, extra: 1 }).ok, kind).toBe(false);
      const r = validateDraft(
        { ...d, payload: { ...d.payload, output: "the model's reply" } },
        budget,
      );
      expect(r.ok ? "ok" : r.error.code, kind).toBe("refused");
      expect(r.ok ? undefined : (r.error as { reason?: string }).reason, kind).toBe(
        "content_inline",
      );
    }
  });

  it("refuses each kind stated with its X1 semantic owner, owner_unresolved, and loads it under budget", () => {
    for (const kind of Object.keys(KINDS)) {
      const spec = kindTable.find((k) => k.kind === kind) as KindSpec;
      expect(registry.get(kind)?.ownerPart, kind).toBe("budget");
      const r = loadKindRegistry({ table: [{ ...spec, owner: "accounting/guard" }] });
      expect(
        r.refused().map((x) => [x.kind, x.refusal.code]),
        kind,
      ).toEqual([[kind, "owner_unresolved"]]);
    }
  });
});
