/**
 * The in-memory store (SD-057, SD-060; ADR-111; R2 §3.1): the reference adapter every other store is
 * held to by `ledgerConformance`. It keeps one scope's streams for its process's lifetime, declaring
 * durability `memory`. It provides every C0 capability but `durableCommit`, since memory is never a
 * durable profile: the fenced compare-and-set append, one transaction across the scope's streams,
 * intent and effect-slot uniqueness, and blobs committed with their records. A transaction checks
 * every write before it writes anything and stages every record before any becomes visible, so an
 * injected `fault` at any write point leaves the store unchanged.
 */
import { type AmbientDeps, type Digest, type EventEnvelope, type ImmutableRef, type StoreScope, type StreamRef, ambient, digest, unwrap } from "@heniochos/contracts";
import type { JournalLimits, StoreDescriptor } from "@heniochos/contracts/run";
import { type StoreAdapter, type StreamState, emptyHead, streamKey } from "./store.js";

export interface MemoryStoreConfig {
  readonly scope: StoreScope;
  /** Per-group journal limits (X1 §13.1); each defaults to `MEMORY_JOURNAL_LIMITS`. */
  readonly limits?: Partial<JournalLimits>;
}
export interface MemoryStoreDeps extends AmbientDeps {
  /** A fault injected before the store writes record or blob `point` of a transaction (0, 1, …); a throw aborts it. */
  readonly fault?: (point: number) => void;
}

interface Stream {
  fence: number;
  records: EventEnvelope[];
  terminal?: { readonly seq: number; readonly hash: Digest };
  intents: Map<string, number>;
}

/**
 * The memory store's default per-group limits: 64 events, 256 KiB of metadata, 16 MiB of encrypted
 * content and 64 KiB per record. No design note fixes C0 values (X1 §13.1 declares the shape); each
 * store states its own, and `limits` overrides these.
 */
export const MEMORY_JOURNAL_LIMITS: JournalLimits = { maxEventsPerGroup: 64, maxMetadataBytesPerGroup: 262_144, maxEncryptedContentBytesPerGroup: 16_777_216, maxRecordBytes: 65_536 } as JournalLimits;
const ref = (id: string): ImmutableRef => ({ schema: { id, digest: unwrap(digest(id), "ledger") }, digest: unwrap(digest({ store: id }), "ledger") }) as ImmutableRef;

/** A store holding `config.scope`'s streams in this process's memory. */
export function createMemoryStore(config: MemoryStoreConfig, deps: MemoryStoreDeps = {}): StoreAdapter {
  const { clock } = ambient(deps);
  const streams = new Map<string, Stream>();
  const blobs = new Map<string, Uint8Array>();
  const descriptor: StoreDescriptor = {
    store: config.scope.store,
    epoch: config.scope.storeEpoch,
    createdAt: new Date(clock.now()).toISOString(),
    recoveryHold: false,
    profile: ref("heniochos/ledger/memory-store@1"),
    capabilities: {
      atomicFencedAppend: true,
      multiStreamAtomicCommit: true,
      conditionalControlAppend: true,
      durableOperationDedupe: true,
      uniqueEffectSlot: true,
      atomicCursorPosting: true,
      // Memory is never durable: an effect-capable run's requirement is refused on it (REQ-PLAT-303).
      durableCommit: false,
      durability: { mode: "memory", evidence: ref("heniochos/ledger/memory-durability@1") },
      limits: { ...MEMORY_JOURNAL_LIMITS, ...config.limits },
      migration: { mode: "maintenance-fence-drain", minWriter: ref("heniochos/ledger@1").schema, minReader: ref("heniochos/ledger@1").schema },
      content: { inline: true },
    },
  } as StoreDescriptor;
  const at = (key: string): Stream => streams.get(key) ?? { fence: 1, records: [], intents: new Map() };
  const stateOf = (stream: StreamRef): StreamState => {
    const s = at(streamKey(stream));
    const last = s.records.at(-1);
    return { head: last ? { kind: "committed", seq: last.seq, hash: last.hash } : emptyHead(stream), fence: s.fence, ...(s.terminal ? { terminal: s.terminal } : {}) };
  };
  return {
    scope: config.scope,
    describe: () => descriptor,
    state: async (stream) => stateOf(stream),
    async *read(stream, range = {}) {
      for (const r of [...at(streamKey(stream)).records]) if (r.seq > (range.after ?? 0) && r.seq <= (range.until ?? Number.MAX_SAFE_INTEGER)) yield r;
    },
    async intent(stream, key) {
      const s = at(streamKey(stream));
      const seq = s.intents.get(key);
      return seq === undefined ? undefined : s.records[seq - 1];
    },
    blob: async (d) => blobs.get(d),
    async commit(request) {
      // Check every write against the committed state before anything is staged.
      const keys = request.writes.map((w) => streamKey(w.stream));
      for (const [index, w] of request.writes.entries()) {
        const s = at(keys[index] as string);
        const head = stateOf(w.stream).head;
        if (s.fence > w.fence) return { kind: "superseded", index, current: s.fence };
        if (s.terminal) return { kind: "closed", index, terminal: s.terminal.seq };
        if (head.seq !== w.expected.seq || head.hash !== w.expected.hash) return { kind: "conflict", index, actual: head };
        for (const i of w.intents) if (s.intents.has(i.key)) return { kind: "intent_duplicate", index, record: i.index };
      }
      // Stage: copies of every touched stream, then one swap. A fault discards the copies.
      const staged = new Map<string, Stream>();
      const stagedBlobs: (readonly [string, Uint8Array])[] = [];
      let point = 0;
      try {
        for (const b of request.blobs) deps.fault?.(point++), stagedBlobs.push([b.digest, b.bytes]);
        for (const [index, w] of request.writes.entries()) {
          const key = keys[index] as string;
          const s = staged.get(key) ?? at(key);
          const copy: Stream = { fence: s.fence, records: [...s.records], intents: new Map(s.intents), ...(s.terminal ? { terminal: s.terminal } : {}) };
          for (const r of w.records) deps.fault?.(point++), copy.records.push(r);
          for (const i of w.intents) copy.intents.set(i.key, (w.records[i.index] as EventEnvelope).seq);
          const last = w.records.at(-1);
          if (w.closes && last) copy.terminal = { seq: last.seq, hash: last.hash };
          staged.set(key, copy);
        }
      } catch {
        return { kind: "unavailable", cause: "write_failed" };
      }
      for (const [key, s] of staged) streams.set(key, s);
      for (const [d, b] of stagedBlobs) blobs.set(d, b);
      return { kind: "committed", heads: request.writes.map((w) => stateOf(w.stream).head) };
    },
    async raiseFence(stream, expected) {
      const key = streamKey(stream);
      const s = at(key);
      if (s.fence !== expected) return { kind: "conflict", current: s.fence };
      streams.set(key, { ...s, fence: expected + 1 });
      return { kind: "raised", fence: expected + 1 };
    },
  };
}
