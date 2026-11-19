// T36 AC9 (SD-066; ADR-152): the ledger-backed journal over a real ledger. `budget`'s source never imports
// the ledger: the journal takes `contracts/run` seams only, and this suite composes them over `@heniochos/ledger`,
// a devDependency SD-080 allows a budget suite (ADR-048), and never a kit edge (the kit's module-load
// probe admits graph edges only, as for effects, D-T28-3). The parity cases run here over the memory and
// SQLite stores; the cases below add what only a store shows: where the records land, the joint commit
// with the run records they account for, and the adapter's refusals.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EventEnvelope, Head, KindSpec, RecordRef, StreamRef } from "@heniochos/contracts";
import type { AppendReceipt, EventDraft, EventSink, RunHeader } from "@heniochos/contracts/run";
import { type AccountingJournal, createLedgerJournal } from "@heniochos/budget";
import {
  AppendFailed,
  type LedgerWriter,
  type RunLedger,
  type StoreAdapter,
  type StreamGroup,
  createLedger,
  createMemoryStore,
  emptyHead,
  loadKindRegistry,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { type JournalRig, journalCases } from "./cases.js";
import {
  ACCOUNT,
  ACCOUNTING,
  H,
  OWNER,
  SCOPE,
  advance,
  meterOver,
  op,
  reservation,
} from "./fixtures/meter.fixture.js";

const LOOP = "_t36";
const NOTE = `${LOOP}.usage.noted`;
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "unknown",
  participantClass: "native",
  start: "started",
  run: OWNER.run,
} as unknown as RunHeader;
const CONTEXT = {
  producers: [{ part: "budget" }, { part: LOOP }],
  conversation: HEADER.conversation,
};
const note = (n: number): EventDraft =>
  ({
    kind: NOTE,
    schema: { id: "heniochos/t36/usage-noted@1", digest: H("9") },
    payload: { n },
  }) as EventDraft;
const registry = () =>
  loadKindRegistry({
    extensions: [
      {
        kind: NOTE,
        prefix: LOOP,
        owner: LOOP,
        category: "durable-event",
        durability: "durable",
        streams: ["run"],
        status: "adopter-registered",
        versions: [1],
        retention: "eval",
        contentSlots: [],
        maxBodyBytes: 1024,
        tier: "C0",
        intent: false,
        sources: ["packages/budget/test/ledger-journal.test.ts:1"],
      } as unknown as KindSpec,
    ],
  });
const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) {
    rmSync(d, { recursive: true, force: true });
  }
});

async function all(ledger: RunLedger, stream: StreamRef): Promise<EventEnvelope[]> {
  const out: EventEnvelope[] = [];
  for await (const e of ledger.reader.stream(stream)) {
    out.push(e);
  }
  return out;
}
/** The code a construction throws, or `undefined`. */
const thrown = (f: () => unknown): string | undefined => {
  try {
    f();
    return undefined;
  } catch (e) {
    return (e as { code?: string }).code;
  }
};
const headOf = (events: readonly EventEnvelope[], stream: StreamRef): Head => {
  const last = events.at(-1);
  return last ? ({ kind: "committed", seq: last.seq, hash: last.hash } as Head) : emptyHead(stream);
};

/**
 * The composer's accounting sink: each group commits on the accounting control stream, conditional on
 * the head it last saw, in one ledger transaction with any run-stream groups `joint` hands it.
 */
function accountingSink(
  ledger: RunLedger,
  start: Head,
  joint: () => readonly StreamGroup[] = () => [],
): EventSink {
  let expected = start;
  return {
    async append(group) {
      const r = await ledger.transact(
        [...joint(), { to: { stream: ACCOUNTING, expected }, group }],
        CONTEXT,
      );
      if (!r.ok) {
        throw new AppendFailed(r.error.error);
      }
      const receipt = r.value.at(-1) as AppendReceipt;
      expected = receipt.head;
      return receipt;
    },
  };
}

interface Store {
  readonly name: string;
  open(): StoreAdapter;
}
const STORES: readonly Store[] = [
  { name: "memory", open: () => createMemoryStore({ scope: SCOPE }) },
  {
    name: "sqlite",
    open: () => {
      const dir = mkdtempSync(join(tmpdir(), "budget-t36-"));
      dirs.push(dir);
      return openSqliteStore({ scope: SCOPE, path: join(dir, "ledger.db") });
    },
  },
];

async function ledgerRig(
  store: Store,
): Promise<JournalRig & { readonly ledger: RunLedger; readonly writer: LedgerWriter }> {
  const ledger = createLedger({}, { store: store.open(), registry: registry() });
  const created = await ledger.createRun(HEADER, [{ part: LOOP }]);
  if (!created.ok) {
    throw new Error(`createRun refused: ${created.error.code}`);
  }
  const writer = created.value;
  const journal = createLedgerJournal(
    { stream: ACCOUNTING },
    { sink: accountingSink(ledger, emptyHead(ACCOUNTING)), store: ledger, reader: ledger.reader },
  );
  let given = 0;
  return {
    ledger,
    writer,
    journal,
    reader: ledger.reader,
    async usage(n) {
      for (let i = 0; i < n; i += 1) {
        await writer.append([note(i)]);
      }
      // Every record the run stream holds that no earlier call returned: on the first call, its header group too.
      const events = (await all(ledger, { kind: "run", ref: OWNER })).slice(given);
      given += events.length;
      return events.map((e) => ({ stream: e.stream, seq: e.seq, hash: e.hash }) as RecordRef);
    },
    async reopen() {
      const history = await all(ledger, ACCOUNTING);
      return createLedgerJournal(
        { stream: ACCOUNTING },
        {
          sink: accountingSink(ledger, headOf(history, ACCOUNTING)),
          store: ledger,
          reader: ledger.reader,
          history,
        },
      );
    },
  };
}

for (const store of STORES) {
  describe(`the parity cases over the ledger-backed journal (${store.name} store)`, () => {
    for (const c of journalCases(() => ledgerRig(store))) {
      it(
        c.id,
        async () => {
          const checks = await c.run(undefined as never);
          for (const r of checks) {
            expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
          }
        },
        30_000,
      );
    }
  });

  describe(`the ledger-backed journal's placement (${store.name} store)`, () => {
    it("writes only the accounting control stream of the run's own store, and states the store's capabilities", async () => {
      const r = await ledgerRig(store);
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      await m.reserve(reservation("res-1", { input_tokens: "10" }, 0), op(1));
      const refs = await r.usage(1);
      await m.account(advance(refs, undefined, { input_tokens: "3" }, 1), op(2));
      const control = await all(r.ledger, ACCOUNTING);
      const run = await all(r.ledger, { kind: "run", ref: OWNER });
      expect(control.map((e) => e.kind)).toEqual([
        "budget.account.opened",
        "budget.account.reconciled",
        "budget.account.reconciled",
      ]);
      expect(control.every((e) => e.producer.part === "budget")).toBe(true);
      expect(run.some((e) => e.kind.startsWith("budget."))).toBe(false);
      expect(r.journal.entries().map((e) => e.record)).toEqual(
        control.map((e) => ({ stream: e.stream, seq: e.seq, hash: e.hash })),
      );
      const caps = r.journal.capabilities();
      expect(caps).toMatchObject({
        fencedCAS: true,
        atomicCursorAndBalance: true,
        atomicTransfer: false,
        postTerminalEvidence: false,
        durable: r.ledger.describe().capabilities.durableCommit,
      });
      expect(caps.limits).toEqual(r.ledger.describe().capabilities.limits);
    }, 30_000);

    it("commits each record in the same transaction as the run records composed with it", async () => {
      const r = await ledgerRig(store);
      const pending: EventDraft[] = [];
      const joint = () => (pending.length ? [{ to: r.writer, group: pending.splice(0) }] : []);
      const journal = createLedgerJournal(
        { stream: ACCOUNTING },
        {
          sink: accountingSink(r.ledger, emptyHead(ACCOUNTING), joint),
          store: r.ledger,
          reader: r.ledger.reader,
        },
      );
      const m = meterOver(journal, r.reader);
      await m.open(op(0));
      pending.push(note(1));
      await m.reserve(reservation("res-1", { input_tokens: "10" }, 0), op(1));
      const [control, run] = [
        await all(r.ledger, ACCOUNTING),
        await all(r.ledger, { kind: "run", ref: OWNER }),
      ];
      const reserved = control.at(-1) as EventEnvelope;
      expect(run.find((e) => e.kind === NOTE)?.commit).toBe(reserved.commit);
      // A failed joint commit writes neither stream, and the meter reports the outcome unknown, never accepted.
      pending.push({ ...note(2), kind: "_t36.unregistered.kind" } as EventDraft);
      const failed = await m.reserve(reservation("res-2", { input_tokens: "10" }, 1), op(2));
      expect(failed.kind).toBe("unknown");
      expect((await all(r.ledger, ACCOUNTING)).length).toBe(control.length);
      expect((await all(r.ledger, { kind: "run", ref: OWNER })).length).toBe(run.length);
      expect(journal.entries().length).toBe(control.length);
    }, 30_000);

    it("refuses a stream outside the run store's accounting domain, and a history that is not its own", async () => {
      const r = await ledgerRig(store);
      const deps = {
        sink: accountingSink(r.ledger, emptyHead(ACCOUNTING)),
        store: r.ledger,
        reader: r.ledger.reader,
      };
      const other = {
        ...ACCOUNTING,
        ref: { ...ACCOUNTING.ref, scope: { ...SCOPE, store: "store-other" } },
      } as StreamRef;
      const authority = {
        ...ACCOUNTING,
        ref: { ...ACCOUNTING.ref, domain: "authority" },
      } as StreamRef;
      for (const stream of [other, authority, { kind: "run", ref: OWNER } as StreamRef]) {
        expect(thrown(() => createLedgerJournal({ stream }, deps))).toBe(
          "budget/journal_stream_invalid",
        );
      }
      const run = await all(r.ledger, { kind: "run", ref: OWNER });
      expect(
        thrown(() => createLedgerJournal({ stream: ACCOUNTING }, { ...deps, history: run })),
      ).toBe("budget/journal_history_invalid");
      const lacking = {
        describe: () => ({
          ...r.ledger.describe(),
          capabilities: { ...r.ledger.describe().capabilities, conditionalControlAppend: false },
        }),
        admit: r.ledger.admit.bind(r.ledger),
      };
      expect(
        thrown(() => createLedgerJournal({ stream: ACCOUNTING }, { ...deps, store: lacking })),
      ).toBe("budget/journal_cas_unavailable");
      expect(
        thrown(() =>
          createLedgerJournal({ stream: ACCOUNTING }, { ...deps, sink: undefined as never }),
        ),
      ).toBe("budget/seam_missing");
    }, 30_000);

    it("stops at once when another writer reached its stream", async () => {
      const r = await ledgerRig(store);
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      // A second journal over the same stream commits first; the first journal's next commit is then not at its next position.
      const rival = await r.reopen();
      const rivalMeter = meterOver(rival, r.reader);
      await rivalMeter.reserve(reservation("res-r", { input_tokens: "1" }, 0), op("r"));
      const stale = await m.reserve(reservation("res-1", { input_tokens: "1" }, 0), op(1));
      const after = await m.reserve(reservation("res-2", { input_tokens: "1" }, 0), op(2));
      // The stale journal's own sink conditioned its append on the head it saw, so the ledger refused it.
      expect(stale.kind).toBe("unknown");
      expect(after.kind === "refused" || after.kind === "unknown").toBe(true);
      expect((await all(r.ledger, ACCOUNTING)).length).toBe(2);
      // A sink that does not condition on its head lets a stale commit land past the next position: the journal detects it and stops.
      const opened = (await all(r.ledger, ACCOUNTING)).slice(0, 1);
      const loose: EventSink = {
        append: async (group) =>
          accountingSink(r.ledger, headOf(await all(r.ledger, ACCOUNTING), ACCOUNTING)).append(
            group,
          ),
      };
      const behind = meterOver(
        createLedgerJournal(
          { stream: ACCOUNTING },
          { sink: loose, store: r.ledger, reader: r.ledger.reader, history: opened },
        ),
        r.reader,
      );
      const landed = await behind.reserve(reservation("res-3", { input_tokens: "1" }, 0), op(3));
      const stopped = await behind.reserve(reservation("res-4", { input_tokens: "1" }, 1), op(4));
      expect(landed.kind).toBe("accepted");
      expect(stopped.kind === "unknown" && stopped.reason.code === "journal_diverged").toBe(true);
    }, 30_000);
  });
}

describe("the ledger-backed journal over a fresh process (memory store)", () => {
  it("a journal taken over from the stream's history resumes at its revision with its receipts", async () => {
    const r = await ledgerRig(STORES[0] as Store);
    const m = meterOver(r.journal as AccountingJournal, r.reader);
    await m.open(op(0));
    const first = await m.reserve(reservation("res-1", { model_calls: "1" }, 0), op(1));
    const taken = meterOver(await r.reopen(), r.reader);
    const next = await taken.reserve(reservation("res-2", { model_calls: "1" }, 1), op(2));
    const replay = await taken.reserve(reservation("res-1", { model_calls: "1" }, 0), op(1));
    expect(next.kind).toBe("accepted");
    expect(
      replay.kind === "accepted" &&
        first.kind === "accepted" &&
        replay.receipt.replayed &&
        replay.receipt.accepted.seq === first.receipt.accepted.seq,
    ).toBe(true);
    expect(
      ((await taken.view(ACCOUNT)) as { reserved: Record<string, string> }).reserved.model_calls,
    ).toBe("2");
  }, 30_000);
});
