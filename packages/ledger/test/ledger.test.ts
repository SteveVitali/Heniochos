// T23 beyond the store suite: the ledger's start-time refusals, the thrown form of an AppendError on the
// EventSink seam, wake-ups that never affect a commit, the reader's scope, the header kinds stated in the
// generated table, and the header schema digests held equal to the committed schemas; T25's lease defaults.
import { readFileSync } from "node:fs";
import { HeniochosError, RefusedError, type StoreScope, digest } from "@heniochos/contracts";
import type { RunHeader } from "@heniochos/contracts/run";
import { AppendFailed, HEADER_SCHEMAS, LEASE_SCHEMAS, TERMINAL_KINDS, createLedger, createMemoryStore, loadKindRegistry } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";

const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 } as StoreScope;
const HEADER = { conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b", principal: "unknown", participantClass: "native", start: "started" } as RunHeader;
const NOTE = { kind: "_acme.note.recorded", prefix: "_acme", owner: "_acme", category: "durable-event", durability: "durable", streams: ["run"], status: "adopter-registered", versions: [1], retention: "eval", contentSlots: [], maxBodyBytes: 256, tier: "C0", intent: false, sources: ["test"] } as const;
const note = (n: number, kind: string = NOTE.kind) => ({ kind, schema: { id: "heniochos/acme/note@1", digest: `sha256:${"a".repeat(64)}` }, payload: { n } }) as never;
const open = (store = createMemoryStore({ scope: SCOPE })) => ({ store, ledger: createLedger({ extensions: [NOTE] as never }, { store }) });
const run = async (l: ReturnType<typeof open>["ledger"]) => ((r) => (r.ok ? r.value : Promise.reject(new Error(r.error.code))))(await l.createRun(HEADER, [{ part: "_acme" }]));

describe("createLedger", () => {
  it("refuses invalid configuration, a missing store, and a descriptor naming another store", () => {
    const refused = (f: () => unknown) => {
      try {
        f();
        return null;
      } catch (e) {
        return e instanceof RefusedError ? e.refusal.code : "untyped";
      }
    };
    const store = createMemoryStore({ scope: SCOPE });
    expect(refused(() => createLedger({ workers: 0 }, { store }))).toBe("config_invalid");
    expect(refused(() => createLedger({}, {} as never))).toBe("seam_missing");
    expect(refused(() => createLedger({}, { store: { ...store, scope: { ...SCOPE, store: "other" } as StoreScope } }))).toBe("store_descriptor_mismatch");
    expect(refused(() => createLedger({ workers: 4 }, { store }))).toBeNull();
  });
});

describe("the run writer on the EventSink seam", () => {
  it("rejects a refused group with AppendFailed, carrying the typed AppendError and writing nothing", async () => {
    const { store, ledger } = open();
    const w = await run(ledger);
    await store.raiseFence({ kind: "run", ref: w.run }, 1);
    const thrown = await w.append([note(1)]).catch((e: unknown) => e);
    expect(thrown).toBeInstanceOf(AppendFailed);
    expect(HeniochosError.is(thrown)).toBe(true);
    expect([(thrown as AppendFailed).code, (thrown as AppendFailed).error.code, (thrown as AppendFailed).retryable]).toEqual(["ledger/superseded", "superseded", false]);
    const refused = await (await run(ledger)).append([note(1, "_acme.unknown.kind")]).catch((e: unknown) => e);
    expect((refused as AppendFailed).code).toBe("ledger/unknown_kind");
    expect(await ledger.reader.head(w.run)).toMatchObject({ seq: 2 });
  });

  it("an unavailable store is a retryable failure", () => {
    expect(new AppendFailed({ code: "unavailable", cause: "write_failed" }).retryable).toBe(true);
  });
});

describe("wake-ups and the reader", () => {
  it("a throwing listener never affects a commit, and an unsubscribed one hears nothing", async () => {
    const { ledger } = open();
    const heard: number[] = [];
    ledger.onCommit(() => {
      throw new Error("listener fault");
    });
    const off = ledger.onCommit((w) => void heard.push(w.head.seq));
    const w = await run(ledger);
    expect((await w.tryAppend([note(1)])).ok).toBe(true);
    off();
    expect((await w.tryAppend([note(2)])).ok).toBe(true);
    expect(heard).toEqual([2, 3]);
  });

  it("reads only its own scope, filters by kind and checks a reference's hash", async () => {
    const { ledger } = open();
    const w = await run(ledger);
    await w.append([note(1), note(2)]);
    const all = [];
    for await (const e of ledger.reader.events(w.run, { kinds: [NOTE.kind], after: 3 as never })) all.push(e.seq);
    expect(all).toEqual([4]);
    const other = { ...w.run, scope: { ...SCOPE, store: "store-2" } as StoreScope };
    const none = [];
    for await (const e of ledger.reader.events(other)) none.push(e);
    expect(none).toEqual([]);
    expect([(await ledger.reader.head(other)).kind, await ledger.reader.intent(other, NOTE.kind, "x")]).toEqual(["empty", undefined]);
    const third = await ledger.reader.get({ run: w.run, seq: 3, hash: (await ledger.reader.head(w.run)).hash } as never);
    expect(third).toBeUndefined();
    expect((await ledger.reader.get({ run: w.run, seq: 4, hash: (await ledger.reader.head(w.run)).hash } as never))?.seq).toBe(4);
  });
});

describe("the run lease's local-tier defaults (T25; R3 §5.2)", () => {
  it("takes a 30 s lease on the store's clock and renews it every 10 s, and refuses a lease length or request out of bounds", async () => {
    const every: number[] = [];
    const store = createMemoryStore({ scope: SCOPE }, { clock: { now: () => 5_000 } });
    const ledger = createLedger({ extensions: [NOTE] as never }, { store, timers: { every: (ms) => (every.push(ms), () => undefined) } });
    const w = await run(ledger);
    expect([every, w.lease.expiresAt]).toEqual([[10_000], new Date(5_000 + 30_000).toISOString()]);
    expect(() => createLedger({ leaseMs: 2 }, { store })).toThrow(RefusedError);
    await expect(ledger.acquire(w.run, [{ part: "_acme" }], { leaseMs: 1 })).rejects.toThrow(RefusedError);
    await expect(ledger.acquire(w.run, [])).rejects.toThrow(RefusedError);
  });
});

describe("the header kinds", () => {
  it("the ledger's header and terminal kinds and compose.plan.bound load from the generated table", () => {
    const registry = loadKindRegistry();
    for (const k of ["ledger.run.created", "ledger.run.started", "compose.plan.bound", ...TERMINAL_KINDS]) expect(registry.get(k)?.durability, k).toBe("durable");
    expect(TERMINAL_KINDS).toEqual(["ledger.run.completed", "ledger.run.failed", "ledger.run.cancelled", "ledger.run.budget_exhausted", "ledger.run.refused"]);
  });

  it("each header schema reference names its committed schema by its canonical digest", () => {
    const committed = (path: string) => digest(JSON.parse(readFileSync(new URL(`../../contracts/schemas/${path}`, import.meta.url), "utf8")));
    const paths: Record<string, string> = { "heniochos/ledger/run-created@1": "ledger/run-created.1.json", "heniochos/compose/plan-bound@1": "compose/plan-bound.1.json", "heniochos/ledger/run-started@1": "ledger/run-started.1.json", "heniochos/terminal-outcome@1": "terminal-outcome.1.json" };
    for (const ref of Object.values(HEADER_SCHEMAS)) expect(committed(paths[ref.id] as string), ref.id).toEqual({ ok: true, value: ref.digest });
    // T25's kinds: each loads from the generated table, and its reference names its committed body.
    const registry = loadKindRegistry();
    for (const [kind, ref] of Object.entries(LEASE_SCHEMAS)) {
      expect(registry.get(kind)?.retention, kind).toBe("audit");
      expect(committed(`${ref.id.slice("heniochos/".length).replace("@", ".")}.json`), ref.id).toEqual({ ok: true, value: ref.digest });
    }
  });
});
