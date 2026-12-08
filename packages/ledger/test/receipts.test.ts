// T94n.7 deliverable 2 (ADR-357; D-T77-4; REQ-DX-204, REQ-POS-306 bound): `createRun`'s `submission`
// writes `ledger.run.created` at revision 2, and without it revision 1 as before; a malformed or
// other-scope submission is refused and nothing commits. The receipt journal rebuilds a `runs/start`
// receipt in the kernel's form from a revision-2 header, gives none and throws for none for a header it
// cannot own, appends nothing, accepts a start's receipt only on its own run's header, and holds every
// other method's receipt for its life. On the memory store and a SQLite store in a temporary directory.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type EventEnvelope,
  type RunRef,
  type StoreScope,
  type StreamRef,
  check,
  digest,
  unwrap,
} from "@heniochos/contracts";
import { ENGINE_METHODS, ENGINE_PROTOCOL } from "@heniochos/contracts/engine";
import type { OperationReceipt, RunHeader } from "@heniochos/contracts/run";
import {
  type CreateRunOptions,
  HEADER_SCHEMAS,
  type LedgerStreamReader,
  RUN_CREATED_REVISION,
  SEARCH_PROJECTION,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  createReceiptJournal,
  decodeEvent,
  headerGroup,
  readWaits,
  systemStream,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";

const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t94n7",
  storeEpoch: 0,
} as StoreScope;
const OTHER = { ...SCOPE, store: "store-other" } as StoreScope;
const DEFINITION = `sha256:${"d".repeat(64)}`;
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a97",
  principal: "p-1",
  participantClass: "native",
  plan: {
    plan: {
      origin: SCOPE,
      erasureScope: "conv-1.content",
      epoch: 0,
      digest: `hmac-sha256:${"1".repeat(64)}`,
      digestDomain: "keyed-content@1",
      byteLength: 10,
    },
    planDigest: `sha256:${"2".repeat(64)}`,
    definitionDigest: DEFINITION,
    identified: true,
    bindings: {},
  },
  start: "started",
} as unknown as RunHeader;
const PRODUCERS = [{ part: "ledger" }, { part: "compose" }];
const submission = (id = "op-1", principal = "p-1") => ({
  operation: { scope: SCOPE, principal, id },
  request: {
    domain: "scoped-request@1",
    scope: SCOPE,
    epoch: 0,
    digest: `hmac-sha256:${"a".repeat(64)}`,
  },
});
type Submission = ReturnType<typeof submission>;
// The kernel's schema reference for the method: its params schema, round-tripped through JSON.
const START = {
  id: ENGINE_PROTOCOL,
  digest: unwrap(
    digest(
      JSON.parse(
        JSON.stringify(ENGINE_METHODS.find((m) => m.name === "runs/start")?.params),
      ) as object,
    ),
  ),
};
/** The receipt the kernel builds for the start whose header group is `header` (`createEngine`'s `mutate`). */
const kernelReceipt = (header: readonly EventEnvelope[], s: Submission) => {
  const end = header.at(-1) as EventEnvelope;
  const run = end.stream.ref as RunRef;
  return {
    operation: s.operation,
    binding: { method: "runs/start", schema: START, target: end.stream, requestDigest: s.request },
    accepted: { stream: end.stream, seq: end.seq, hash: end.hash },
    targets: [],
    result: { run, header: { run, seq: end.seq }, definition: DEFINITION },
    replayed: false,
  } as unknown as OperationReceipt;
};
/** A reader serving each header group given under its own run stream, named in descending order. */
const stub = (headers: readonly (readonly EventEnvelope[])[]) => {
  const runs = new Map<string, readonly EventEnvelope[]>();
  const refs = headers.map((h, n) => {
    const stream = {
      kind: "run",
      ref: { scope: SCOPE, run: `run-${String.fromCharCode(122 - n)}` },
    } as StreamRef;
    runs.set(
      (stream.ref as RunRef).run,
      h.map((e) => ({ ...e, stream })),
    );
    return stream;
  });
  return {
    streams: () => Promise.resolve([...refs, systemStream(SCOPE)]),
    stream: (ref: StreamRef) =>
      (async function* () {
        yield* runs.get((ref.ref as RunRef).run) ?? [];
      })(),
  } as unknown as Pick<LedgerStreamReader, "streams" | "stream">;
};
/** A header group with its `ledger.run.created` body changed by `body` and its `at` set. */
const changed = (
  header: readonly EventEnvelope[],
  body: (b: Record<string, unknown>) => unknown,
  at?: string,
) =>
  header.map((e, n) => ({
    ...e,
    ...(at ? { at } : {}),
    ...(n === 0 ? { payload: body(e.payload as Record<string, unknown>) } : {}),
  })) as EventEnvelope[];

const dir = mkdtempSync(join(tmpdir(), "heniochos-t94n7-receipts-"));
const opened: { close(): void }[] = [];
afterAll(() => {
  for (const s of opened) {
    s.close();
  }
  rmSync(dir, { recursive: true, force: true });
});
let made = 0;
const stores: [string, () => StoreAdapter][] = [
  ["memory", () => createMemoryStore({ scope: SCOPE })],
  [
    "sqlite",
    () => {
      made += 1;
      const s = openSqliteStore({
        scope: SCOPE,
        path: join(dir, `receipts-${made}.db`),
        busyTimeoutMs: 1000,
      });
      opened.push(s);
      return s;
    },
  ],
];
const committed = JSON.parse(
  readFileSync(
    new URL("../../contracts/schemas/ledger/run-created.2.json", import.meta.url),
    "utf8",
  ),
) as object;

describe.each(stores)("the durable run receipt on the %s store", (name, open) => {
  const world = async () => {
    const store = open();
    const ledger = createLedger({}, { store });
    const start = async (s?: unknown, header: RunHeader = HEADER) => {
      const r = await ledger.createRun(header, PRODUCERS, undefined, undefined, {
        ...(s === undefined ? {} : { submission: s as CreateRunOptions["submission"] & object }),
      });
      if (!r.ok) {
        return { ok: false as const, error: r.error };
      }
      const events: EventEnvelope[] = [];
      for await (const e of ledger.reader.events(r.value.run)) {
        events.push(e);
      }
      return { ok: true as const, run: r.value.run, events };
    };
    const started = async (s?: unknown, header?: RunHeader) => {
      const r = await start(s, header);
      expect(r.ok).toBe(true);
      return r as Extract<typeof r, { ok: true }>;
    };
    return { store, ledger, start, started };
  };

  it("writes revision 2 with a submission and revision 1 without one, and refuses a malformed or other-scope submission, committing nothing", async () => {
    const { store, ledger, start, started } = await world();
    const plain = await started();
    const [created] = plain.events;
    // Revision 1 exactly as `headerGroup` states it, with no submission.
    const expected = headerGroup(HEADER, plain.run)[0];
    expect(created?.schema).toEqual(HEADER_SCHEMAS["ledger.run.created"]);
    expect(created?.payload).toEqual(expected?.payload);

    const own = await started(submission());
    expect(own.events.map((e) => e.kind)).toEqual(plain.events.map((e) => e.kind));
    expect(own.events[0]?.schema).toEqual(RUN_CREATED_REVISION);
    expect(own.events[0]?.payload).toEqual({
      ...(expected?.payload as object),
      submission: submission(),
    });
    expect(check(committed, own.events[0]?.payload).ok).toBe(true);
    // AC5: the spec version, the runs row, the run search, the wait facts and the header reads read revision 2.
    expect(decodeEvent(own.events[0] as EventEnvelope, ledger.registry)).toMatchObject({
      ok: true,
      value: { version: 2 },
    });
    // The SQLite store's runs row; the memory store keeps none.
    const row = (store as { runMetadata?: (r: RunRef) => unknown }).runMetadata?.(own.run);
    if (name === "sqlite") {
      expect(row).toMatchObject({ principal: "p-1", participantClass: "native" });
    } else {
      expect(row).toBeUndefined();
    }
    expect(SEARCH_PROJECTION.apply(own.events[0] as EventEnvelope, undefined)).toMatchObject({
      conversation: HEADER.conversation,
    });
    expect(await readWaits(ledger.reader, own.run, 0)).toMatchObject({ run: own.run });
    expect(await ledger.reader.erasureScope(own.run)).toEqual(
      await ledger.reader.erasureScope(plain.run),
    );

    const before = (await ledger.reader.streams()).length;
    const s = submission();
    const keyed = `sha256:${"a".repeat(64)}`;
    for (const bad of [
      "op-1",
      { operation: s.operation },
      { ...s, extra: 1 },
      { ...s, request: { ...s.request, digest: keyed } },
      { ...s, operation: { ...s.operation, scope: OTHER } },
      { ...s, request: { ...s.request, scope: OTHER } },
    ]) {
      const r = await start(bad);
      expect(r.ok ? null : r.error).toMatchObject({
        code: "refused",
        reason: "envelope_invalid",
        index: 0,
        detail: { code: "submission_invalid", path: ["submission"] },
      });
    }
    expect((await ledger.reader.streams()).length).toBe(before);
    expect((await ledger.open()).length).toBe(2);
  });

  it("load rebuilds a start's receipt in the kernel's form, and skips every header it cannot own without throwing", async () => {
    const { ledger, started } = await world();
    const own = await started(submission());
    const later = await started(submission("op-2"));
    await started();
    await started(submission("op-3", "p-2"));
    for (const link of [
      { parent: { run: own.run.run } },
      { forkOf: { run: own.run.run, before: 2 } },
      { continues: { run: own.run.run } },
    ]) {
      await started(submission("op-4"), { ...HEADER, ...link } as RunHeader);
    }
    const { plan: _, ...unplanned } = HEADER;
    await started(submission("op-5"), unplanned as RunHeader);

    const journal = createReceiptJournal(ledger.reader, SCOPE);
    expect(await journal.load()).toEqual([
      kernelReceipt(own.events, submission()),
      kernelReceipt(later.events, submission("op-2")),
    ]);
    // Served by a stub reader, since `createRun` refuses each: a malformed or other-scope submission,
    // a body that is no object, a header with no end; none is a receipt and none an error. The owned
    // headers come back by `at`, then run id.
    const h = own.events;
    const s = submission();
    const sub = (v: unknown) => (b: Record<string, unknown>) => ({ ...b, submission: v });
    const reader = stub([
      changed(h, sub({ ...s, request: { ...s.request, digest: `sha256:${"a".repeat(64)}` } })),
      changed(h, sub({ ...s, request: "r" })),
      changed(h, sub("s")),
      changed(h, sub({ ...s, operation: { ...s.operation, scope: OTHER } })),
      changed(h, sub({ ...s, request: { ...s.request, scope: OTHER } })),
      changed(h, () => null),
      h.slice(0, -1),
      changed(h, (b) => b, "2026-12-02T00:00:00Z"),
      changed(h, sub(submission("op-6")), "2026-12-01T00:00:00Z"),
      changed(h, sub(submission("op-7")), "2026-12-01T00:00:00Z"),
    ]);
    const receipts = await createReceiptJournal(reader, SCOPE).load();
    expect(receipts.map((r) => [r.operation.id, (r.result as { run: RunRef }).run.run])).toEqual([
      ["op-7", "run-q"],
      ["op-6", "run-r"],
      ["op-1", "run-s"],
    ]);
    // Another scope's journal over the store's reader owns none of its headers.
    expect(await createReceiptJournal(ledger.reader, OTHER).load()).toEqual([]);
  });

  it("record accepts a start's receipt only on its own run's header, and holds every other method's receipt for its life", async () => {
    const { ledger, started } = await world();
    const own = await started(submission());
    const plain = await started();
    const elsewhere = await started(submission("op-3", "p-2"));
    const journal = createReceiptJournal(ledger.reader, SCOPE);
    const receipt = kernelReceipt(own.events, submission());
    await expect(journal.record(receipt)).resolves.toBeUndefined();

    const s = submission();
    for (const wrong of [
      kernelReceipt(plain.events, s),
      kernelReceipt(elsewhere.events, submission("op-3", "p-2")),
      { ...receipt, operation: { ...s.operation, id: "op-9" } },
      {
        ...receipt,
        binding: {
          ...receipt.binding,
          requestDigest: { ...s.request, digest: `hmac-sha256:${"b".repeat(64)}` },
        },
      },
      {
        ...receipt,
        binding: {
          ...receipt.binding,
          target: { kind: "run", ref: { scope: OTHER, run: own.run.run } },
        },
      },
    ] as OperationReceipt[]) {
      await expect(journal.record(wrong)).rejects.toThrow();
    }
    // A header `load` skips, its operation another principal's, served by a stub reader.
    const [served] = await createReceiptJournal(stub([own.events]), SCOPE).load();
    const skipped = stub([changed(own.events, (b) => ({ ...b, principal: "p-2" }))]);
    await expect(
      createReceiptJournal(stub([own.events]), SCOPE).record(served as OperationReceipt),
    ).resolves.toBeUndefined();
    await expect(
      createReceiptJournal(skipped, SCOPE).record(served as OperationReceipt),
    ).rejects.toThrow();

    // A `runs/send` receipt is held in memory: `load` returns it for this journal's life only.
    const send = {
      ...receipt,
      operation: { ...s.operation, id: "op-send" },
      binding: { ...receipt.binding, method: "runs/send" },
    } as OperationReceipt;
    await journal.record(send);
    expect(await journal.load()).toEqual([receipt, send]);
    expect(await createReceiptJournal(ledger.reader, SCOPE).load()).toEqual([receipt]);
    // The journal appended nothing.
    expect((await ledger.open()).length).toBe(3);
  });
});
