// T38 AC3 and AC10's fixture layer (REQ-RUN-241, REQ-POS-1007; SD-069): P-live delivers a committed
// event only after its commit returns, tags each ephemeral delta with the committed position it
// follows, and a view resumed from a position replays committed events only. Turn, approval and
// steering facts ride adopter kinds here, standing in for their producers' kinds (kernel, approvals).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type LiveItem,
  type StoreAdapter,
  createLedger,
  createLive,
  createMemoryStore,
  loadKindRegistry,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { H, extension } from "./fixtures/drafts.fixture.js";
import { SCOPE, append, open, requested } from "./fixtures/projection.fixture.js";

const FACTS = [
  "_t38.turn.opened",
  "_t38.approval.pending",
  "_t38.input.steered",
  "_t38.turn.closed",
];
const registry = loadKindRegistry({
  extensions: FACTS.map((k) => extension(k, { contentSlots: [] })),
});
const fact = (kind: string): EventDraft =>
  ({
    kind,
    schema: { id: "heniochos/t38/fact@1", digest: H("a") },
    payload: { note: kind },
  }) as EventDraft;
const ticks = async (n = 5) => {
  for (let i = 0; i < n; i += 1) {
    await new Promise((r) => setImmediate(r));
  }
};
const dir = mkdtempSync(join(tmpdir(), "heniochos-t38-live-"));
const closers: (() => void)[] = [];
afterAll(() => {
  for (const c of closers) {
    c();
  }
  rmSync(dir, { recursive: true, force: true });
});
const STORES = [
  { name: "memory", open: (): StoreAdapter => createMemoryStore({ scope: SCOPE }) },
  {
    name: "SQLite",
    open: (): StoreAdapter => {
      const s = openSqliteStore({ scope: SCOPE, path: join(dir, "live.db") });
      closers.push(() => s.close());
      return s;
    },
  },
];
const seqs = (items: readonly LiveItem[]) =>
  items.map((i) => (i.kind === "event" ? i.event.seq : `d${i.after}`));

describe.each(STORES)("P-live in process on the $name store (AC3)", ({ open: openStore }) => {
  it("delivers nothing while a commit is held open, and the event once the commit returns", async () => {
    const inner = openStore();
    let release = (): void => undefined;
    // The store reads it before the first hold is set, so it starts `undefined`.
    let held: Promise<void> | undefined = undefined;
    const store: StoreAdapter = {
      ...inner,
      commit: async (request) => (await held, inner.commit(request)),
    };
    const ledger = createLedger({}, { store });
    const live = createLive(ledger);
    const w = await open(ledger);
    const seen: LiveItem[] = [];
    live.subscribe(w.run, (i) => seen.push(i));
    await live.idle();
    const before = seqs(seen);
    held = new Promise((r) => (release = r));
    const pending = append(w, [requested(1)]);
    await ticks();
    await live.idle();
    expect([seqs(seen), (await ledger.reader.head(w.run)).seq]).toEqual([before, before.length]);
    release();
    await pending;
    await live.idle();
    expect(seqs(seen)).toEqual([...before, before.length + 1]);
    live.close();
  });
});

describe("P-live (AC3)", () => {
  it("tags each delta with the committed position it follows, publishes only ephemeral kinds, and replays committed events only to a resumed view", async () => {
    const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }), registry });
    const live = createLive(ledger);
    const w = await open(ledger);
    const seen: LiveItem[] = [];
    live.subscribe(w.run, (i) => seen.push(i));
    await append(w, [fact("_t38.turn.opened"), requested(1)]);
    const first = await live.publish(w.run, {
      kind: "model.call.delta",
      payload: { call: 1, text: "fix" },
    });
    await append(w, [fact("_t38.approval.pending")]);
    await append(w, [fact("_t38.input.steered")]);
    const second = await live.publish(w.run, {
      kind: "model.call.delta",
      payload: { call: 1, text: "ture" },
    });
    await append(w, [fact("_t38.turn.closed")]);
    expect(
      [
        await live.publish(w.run, { kind: "model.call.requested", payload: {} }),
        await live.publish(w.run, { kind: "_t38.nothing.known", payload: {} }),
      ].map((r) => !r.ok && r.error.code),
    ).toEqual(["kind_not_ephemeral", "kind_unknown"]);
    await live.idle();
    expect([first.ok && first.value.after, second.ok && second.value.after]).toEqual([4, 6]);
    expect(seqs(seen)).toEqual([1, 2, 3, 4, "d4", 5, 6, "d6", 7]);
    const resumed: LiveItem[] = [];
    live.subscribe(w.run, (i) => resumed.push(i), { from: 3 });
    await live.idle();
    expect(resumed.map((i) => (i.kind === "event" ? [i.event.seq, i.event.kind] : i.kind))).toEqual(
      [
        [4, "model.call.requested"],
        [5, "_t38.approval.pending"],
        [6, "_t38.input.steered"],
        [7, "_t38.turn.closed"],
      ],
    );
    // Nothing a view saw as a delta reached the ledger.
    const kinds: string[] = [];
    for await (const e of ledger.reader.events(w.run)) {
      kinds.push(e.kind);
    }
    expect(kinds).not.toContain("model.call.delta");
    live.close();
  });

  it("keeps a throwing view from affecting another view or the commit", async () => {
    const ledger = createLedger({}, { store: createMemoryStore({ scope: SCOPE }) });
    const live = createLive(ledger);
    const w = await open(ledger);
    const seen: LiveItem[] = [];
    live.subscribe(w.run, () => {
      throw new Error("view fault");
    });
    live.subscribe(w.run, (i) => seen.push(i));
    await append(w, [requested(1)]);
    await live.idle();
    expect(seqs(seen)).toEqual([1, 2, 3]);
    live.close();
  });
});
