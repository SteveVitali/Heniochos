// A third party's store adapter, hand-rolled in plain JavaScript against the published `StoreAdapter`
// contract of `@heniochos/ledger` (T72 AC1; REQ-POS-308). It keeps one scope's streams in plain objects,
// checks every write of a transaction before it stages any, and swaps the staged copies in at once.
// `broken.intents` makes it forget intent keys, the rule the suite's intent case holds. It imports only
// the two installed packages' public entry points; the packed-suite test runs it from a tarball install.
import { digest, unwrap } from "@heniochos/contracts";
import { emptyHead, movesMaintenance, sameLease, streamKey } from "@heniochos/ledger";

const ref = (id) => ({
  schema: { id, digest: unwrap(digest(id), "hand-rolled") },
  digest: unwrap(digest({ store: id }), "hand-rolled"),
});

export function handRolledStore(scope, deps = {}, broken = {}) {
  const clock = deps.clock ?? { now: () => Date.now() };
  const streams = new Map();
  const blobs = new Map();
  let maintenance = { generation: 0, fenced: false };
  const descriptor = {
    store: scope.store,
    epoch: scope.storeEpoch,
    createdAt: new Date(clock.now()).toISOString(),
    recoveryHold: false,
    profile: ref("example/hand-rolled-store@1"),
    capabilities: {
      atomicFencedAppend: true,
      multiStreamAtomicCommit: true,
      conditionalControlAppend: true,
      durableOperationDedupe: true,
      uniqueEffectSlot: true,
      atomicCursorPosting: true,
      durableCommit: false,
      durability: { mode: "memory", evidence: ref("example/hand-rolled-durability@1") },
      limits: {
        maxEventsPerGroup: 64,
        maxMetadataBytesPerGroup: 262_144,
        maxEncryptedContentBytesPerGroup: 16_777_216,
        maxRecordBytes: 65_536,
      },
      migration: {
        mode: "maintenance-fence-drain",
        minWriter: ref("heniochos/ledger@1").schema,
        minReader: ref("heniochos/ledger@1").schema,
      },
      content: { inline: true },
    },
  };
  const at = (key) => streams.get(key) ?? { fence: 1, records: [], intents: new Map() };
  const headOf = (stream) => {
    const last = at(streamKey(stream)).records.at(-1);
    return last ? { kind: "committed", seq: last.seq, hash: last.hash } : emptyHead(stream);
  };
  const stateOf = (stream) => {
    const s = at(streamKey(stream));
    return {
      head: headOf(stream),
      fence: s.fence,
      ...(s.terminal ? { terminal: s.terminal } : {}),
      ...(s.lease ? { lease: s.lease } : {}),
    };
  };
  /** The first write the committed state refuses, as its outcome, or undefined. */
  const refusal = (writes) => {
    for (const [index, w] of writes.entries()) {
      const s = at(streamKey(w.stream));
      const head = headOf(w.stream);
      if (s.fence > w.fence) {
        return { kind: "superseded", index, current: s.fence };
      }
      if (s.terminal) {
        return { kind: "closed", index, terminal: s.terminal.seq };
      }
      if (head.seq !== w.expected.seq || head.hash !== w.expected.hash) {
        return { kind: "conflict", index, actual: head };
      }
      const lease = w.lease;
      if (
        lease &&
        (s.fence !== lease.from || (!lease.force && !sameLease(s.lease, lease.expected)))
      ) {
        return { kind: "lease_changed", index };
      }
      const held = w.intents.find((i) => s.intents.has(i.key));
      if (held) {
        return { kind: "intent_duplicate", index, record: held.index };
      }
    }
    return undefined;
  };
  return {
    scope,
    describe: () => descriptor,
    state: async (stream) => stateOf(stream),
    async *read(stream, range = {}) {
      const after = range.after ?? 0;
      const until = range.until ?? Number.MAX_SAFE_INTEGER;
      yield* at(streamKey(stream)).records.filter((r) => r.seq > after && r.seq <= until);
    },
    streams: async () => [...streams.values()].flatMap((s) => (s.ref ? [s.ref] : [])),
    async intent(stream, key) {
      const s = at(streamKey(stream));
      return s.intents.has(key) ? s.records[s.intents.get(key) - 1] : undefined;
    },
    blob: async (d) => blobs.get(d),
    async commit(request) {
      const m = request.maintenance;
      const unfenced = maintenance.fenced ? "store_maintenance" : maintenance;
      const next = m ? movesMaintenance(maintenance, m) : unfenced;
      if (typeof next === "string") {
        return { kind: "refused", code: next };
      }
      if (request.migration) {
        return { kind: "refused", code: "migration_unsupported" };
      }
      const refused = refusal(request.writes);
      if (refused) {
        return refused;
      }
      const staged = new Map();
      let point = 0;
      try {
        request.blobs.forEach(() => deps.fault?.(point++));
        for (const w of request.writes) {
          const key = streamKey(w.stream);
          const s = staged.get(key) ?? at(key);
          const lease = w.lease
            ? { holder: w.lease.holder, expiresAt: clock.now() + w.lease.leaseMs, released: false }
            : s.lease;
          const copy = {
            ref: w.stream,
            fence: w.lease ? w.fence : s.fence,
            records: [...s.records],
            intents: new Map(s.intents),
            terminal: s.terminal,
            lease,
          };
          for (const r of w.records) {
            deps.fault?.(point++);
            copy.records.push(r);
          }
          for (const i of broken.intents ? [] : w.intents) {
            copy.intents.set(i.key, w.records[i.index].seq);
          }
          const last = w.records.at(-1);
          if (w.closes && last) {
            copy.terminal = { seq: last.seq, hash: last.hash };
          }
          staged.set(key, copy);
        }
      } catch {
        return { kind: "unavailable", cause: "write_failed" };
      }
      staged.forEach((s, key) => streams.set(key, s));
      request.blobs.forEach((b) => blobs.set(b.digest, b.bytes));
      (request.erase ?? []).forEach((d) => blobs.delete(d));
      maintenance = next;
      return { kind: "committed", heads: request.writes.map((w) => headOf(w.stream)) };
    },
    async raiseFence(stream, expected) {
      const key = streamKey(stream);
      const s = at(key);
      if (s.fence !== expected) {
        return { kind: "conflict", current: s.fence };
      }
      streams.set(key, { ...s, fence: expected + 1 });
      return { kind: "raised", fence: expected + 1 };
    },
    now: () => clock.now(),
    async keep(stream, request) {
      if (maintenance.fenced) {
        return { kind: "refused", code: "store_maintenance" };
      }
      const key = streamKey(stream);
      const s = at(key);
      const release = "release" in request;
      const holder = s.lease?.holder.instance === request.instance;
      if (!s.lease || s.fence !== request.fence || !holder || (s.lease.released && !release)) {
        return { kind: "superseded", current: s.fence };
      }
      const lease = release
        ? { ...s.lease, released: true }
        : { ...s.lease, expiresAt: clock.now() + request.leaseMs };
      streams.set(key, { ...s, lease });
      return { kind: "kept", lease };
    },
    leases: async () =>
      [...streams.values()].flatMap((s) =>
        s.ref && s.lease && !s.terminal ? [{ stream: s.ref, lease: s.lease }] : [],
      ),
    maintenance: async () => maintenance,
  };
}
