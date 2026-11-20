/**
 * The store conformance suite (SD-060; ADR-113): `ledgerConformance(open)` runs each case of a case
 * registry (default `STORE_CASES`) over fresh stores from `open` and reports every check. The memory
 * and SQLite stores pass it, and every later store must; `verifies-the-chain` (SD-059) holds the chain
 * and `verify` to one format on every store; the lease, takeover and maintenance-fence cases (SD-061,
 * T25) hold the run lease, REQ-RUN-331's takeover rules and the maintenance fence to one behaviour.
 * `open` receives the fault hook its store calls before each write of a transaction, so a case can
 * fail a transaction at any point, and the clock its store reads, so lease time is fixture time: a
 * manual clock and timer move it, and no case waits. The content cases (SD-062 to SD-064, T33) seal
 * through the test-only `Keystore` port (ADR-145) and hold first-write encryption, the two content
 * classes, digest-confirmed dedupe and the request manifest to one behaviour. T72 closes the suite over
 * REQ-RUN-207's C0 clauses (ADR-245): the blob case refuses a writer that took over when it names a blob
 * only its predecessor staged, and `erases-a-scope-by-its-keys-and-ciphertext` holds crypto-erasure on
 * every store. The suite is a plain async function, so a third party's backend runs it without a test
 * runner. Every value here is a synthetic fixture.
 */
import {
  type Clock,
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type KindSpec,
  RefusedError,
  type RunRef,
  type StoreScope,
  type StreamRef,
  canonicalize,
  kindTable,
  ok,
} from "@heniochos/contracts";
import type { ErasureAppliedBody } from "@heniochos/contracts/authority";
import type { EventDraft, PlanBinding, RunHeader } from "@heniochos/contracts/run";
import { checkActionBoundaries, traceActions } from "./boundaries.js";
import { type ChainReport, chainHash } from "./chain.js";
import { bytesDigest, conversationScope, decodeBlob } from "./content.js";
import { createGovernance } from "./governance.js";
import { headerGroup } from "./header.js";
import type { LeaseHost, LeaseTimers, ProcessProbe } from "./lease.js";
import {
  type LedgerDeps,
  type LedgerWriter,
  type RunLedger,
  createLedger,
  fencingKey,
} from "./ledger.js";
import { loadKindRegistry } from "./registry.js";
import { type StoreAdapter, emptyHead } from "./store.js";
import { systemStream } from "./system.js";
import { testKeystore } from "./test-keystore.js";

/** Opens a fresh store; it calls `fault(point)` before writing record or blob `point` of each transaction, and reads `clock`. */
export type OpenStore = (deps: {
  readonly fault?: (point: number) => void;
  readonly clock?: Clock;
}) => StoreAdapter | Promise<StoreAdapter>;
export interface StoreCheck {
  readonly name: string;
  readonly holds: boolean;
}
export interface StoreCase {
  readonly id: string;
  readonly requirements: readonly string[];
  run(open: OpenStore): Promise<readonly StoreCheck[]>;
}
export interface StoreCaseResult extends StoreCase {
  readonly checks: readonly StoreCheck[];
  readonly holds: boolean;
}

const OWNER = "_conformance";
const PRODUCERS = [{ part: OWNER }];
const H = (c: string) => `sha256:${c.repeat(64)}`;
const kind = (k: string, over: Partial<KindSpec> = {}): KindSpec =>
  ({
    kind: k,
    prefix: OWNER,
    owner: OWNER,
    category: "durable-event",
    durability: "durable",
    streams: ["run", "control", "recovery"],
    status: "adopter-registered",
    versions: [1],
    retention: "eval",
    contentSlots: [],
    maxBodyBytes: 1024,
    tier: "C0",
    intent: false,
    sources: ["packages/ledger/src/conformance.ts:1"],
    ...over,
  }) as KindSpec;
const NOTE = `${OWNER}.note.recorded`;
const INTENT = `${OWNER}.effect.intended`;
const ATTACHED = `${OWNER}.content.attached`;
/** The conformance kinds, and `kernel.strategy.bound` stated as a fixture until its owner states it (T51). */
const registry = () =>
  loadKindRegistry({
    extensions: [
      kind(NOTE),
      kind(INTENT, { intent: true, streams: ["run"] }),
      kind(ATTACHED, { contentSlots: ["content"] }),
    ],
    table: kindTable.map((k) =>
      k.kind === "kernel.strategy.bound" && k.maxBodyBytes === "unknown"
        ? {
            ...k,
            versions: [1],
            retention: "eval",
            contentSlots: [],
            maxBodyBytes: 1024,
            tier: "C0",
            intent: false,
          }
        : k,
    ),
  });
const draft = (k: string, payload: unknown, extra: Partial<EventDraft> = {}): EventDraft =>
  ({
    kind: k,
    schema: { id: "heniochos/conformance/fixture@1", digest: H("a") },
    payload,
    ...extra,
  }) as EventDraft;
const note = (n: unknown, extra: Partial<EventDraft> = {}) => draft(NOTE, { n }, extra);
const intent = (id: string) => draft(INTENT, { correlationId: id });
const artifact = (origin: StoreScope, c: string) =>
  ({
    origin,
    erasureScope: "conv-1",
    epoch: 1,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as ContentRef;
const ELSEWHERE = (s: StoreScope): StoreScope =>
  ({ ...s, store: `${s.store}-elsewhere` }) as StoreScope;
/** sha256(prev ‖ JCS(record)) written out here, apart from `chainHash`, over the record without `previous` and `hash`. */
const link = async ({ previous, hash: _hash, ...record }: EventEnvelope): Promise<string> => {
  const text = new TextEncoder().encode((canonicalize(record) as { value: string }).value);
  const prev = Uint8Array.from(
    (previous.slice(7).match(/../gu) ?? []).map((b) => Number.parseInt(b, 16)),
  );
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", Uint8Array.from([...prev, ...text])),
  );
  return `sha256:${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
};
const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
const STRATEGY = {
  schema: { id: "heniochos/kernel/strategy-bound@1", digest: H("b") },
  payload: { id: "strategies/tool-loop#1", version: "1.0.0", knobsHash: H("c") },
} as unknown as NonNullable<RunHeader["strategy"]>;
const COMPLETED = {
  kind: "completed",
  reason: "answered",
  cause: "subject",
  verification: { required: false, status: "not-run" },
};

interface Rig {
  readonly store: StoreAdapter;
  readonly ledger: RunLedger;
  /** Arms the store's fault at a transaction's write point; -1 disarms. */
  arm(point: number): void;
  run(header?: Partial<RunHeader>, producers?: readonly { part: string }[]): Promise<LedgerWriter>;
  all(stream: StreamRef): Promise<readonly EventEnvelope[]>;
}
/** Fixture time for lease cases: a clock and timers that move only when a case moves them. */
export interface FixtureTime {
  readonly clock: Clock;
  readonly timers: LeaseTimers;
  advance(ms: number): void;
  /** The intervals of the timers registered now. */
  intervals(): readonly number[];
  /** Fires every registered timer once and awaits the work each tick started. */
  tick(): Promise<void>;
}
/** A clock that moves only when advanced, and timers that fire only on `tick`: lease time without a real wait. */
export function fixtureTime(startMs = 1_000_000): FixtureTime {
  let t = startMs;
  const timers = new Map<number, { ms: number; tick: () => unknown }>();
  let next = 0;
  return {
    clock: { now: () => t },
    advance: (ms) => void (t += ms),
    timers: {
      every: (ms, tick) =>
        ((k) => (timers.set(k, { ms, tick }), () => void timers.delete(k)))((next += 1)),
    },
    intervals: () => [...timers.values()].map((x) => x.ms),
    tick: async () => void (await Promise.all([...timers.values()].map((x) => x.tick()))),
  };
}

const LEASE = 30_000;
/** Lets queued work run, one event-loop turn at a time, until `done`: a turn is never a wait on the clock, which only `advance` moves. */
const until = async (done: () => boolean) => {
  for (let i = 0; i < 1000 && !done(); i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
};
const host = (
  pid: number,
  probe: (pid: number) => ProcessProbe = () => ({ kind: "running" }),
): LeaseHost => ({
  process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" },
  probe: (h) => probe(h.pid),
});
async function rig(
  open: OpenStore,
  wrap: (s: StoreAdapter) => StoreAdapter = (s) => s,
  time = fixtureTime(),
  lessee: LeaseHost = host(1),
  extra: Partial<LedgerDeps> = {},
): Promise<Rig> {
  let armed = -1;
  const store = wrap(
    await open({
      fault: (p) => {
        if (p === armed) {
          throw new Error("injected fault");
        }
      },
      clock: time.clock,
    }),
  );
  const ledger = createLedger(
    { leaseMs: LEASE },
    { store, registry: registry(), timers: time.timers, host: lessee, ...extra },
  );
  return {
    store,
    ledger,
    arm: (p) => void (armed = p),
    async run(header = {}, producers = PRODUCERS) {
      const r = await ledger.createRun({ ...HEADER, ...header }, producers);
      if (!r.ok) {
        throw new Error(`createRun refused: ${r.error.code}`);
      }
      return r.value;
    },
    async all(stream) {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.reader.stream(stream)) {
        out.push(e);
      }
      return out;
    },
  };
}
const runOf = (w: LedgerWriter): StreamRef => ({ kind: "run", ref: w.run });
const control = (r: Rig, domain: string, stream = "s-1", scope = r.store.scope): StreamRef =>
  ({ kind: "control", ref: { scope, partition: "principal-1", domain, stream } }) as StreamRef;
const code = (r: { readonly ok: boolean; readonly error?: unknown }): string | undefined => {
  if (r.ok) {
    return undefined;
  }
  const e = r.error as { code: string; reason?: string; error?: { code: string; reason?: string } };
  const x = e.error ?? e;
  return x.code === "refused" ? x.reason : x.code;
};
const kinds = (es: readonly { kind: string }[]) => es.map((e) => e.kind).join(",");
const seqs = (es: readonly { seq: number }[]) => es.map((e) => e.seq).join(",");
const throws = (f: () => unknown, c: string): boolean => {
  try {
    f();
    return false;
  } catch (e) {
    return e instanceof RefusedError && e.code === c;
  }
};
/** A store that delegates to `s`, with some of its methods replaced: how a case simulates another backend or a race. */
const delegate = (s: StoreAdapter, over: Partial<StoreAdapter>): StoreAdapter => ({
  scope: s.scope,
  describe: () => s.describe(),
  state: (x) => s.state(x),
  read: (x, range) => s.read(x, range),
  streams: () => s.streams(),
  intent: (x, key) => s.intent(x, key),
  blob: (d) => s.blob(d),
  commit: (req) => s.commit(req),
  raiseFence: (x, expected) => s.raiseFence(x, expected),
  now: () => s.now(),
  keep: (x, request) => s.keep(x, request),
  leases: () => s.leases(),
  maintenance: () => s.maintenance(),
  ...(s.versions
    ? { versions: () => (s.versions as NonNullable<StoreAdapter["versions"]>)() }
    : {}),
  ...over,
});
const utf8 = (t: string) => new TextEncoder().encode(t);
const text1 = (b: Uint8Array) => Array.from(b, (x) => String.fromCharCode(x)).join("");
const has = (hay: Uint8Array | undefined, needle: Uint8Array) =>
  hay !== undefined && text1(hay).includes(text1(needle));
const same = (a: Uint8Array | undefined, b: Uint8Array) =>
  a?.byteLength === b.byteLength && a.every((x, i) => x === b[i]);
/** A rig with the test-only keystore whose commits' blob digests are recorded in `sent`, one list per commit request. */
async function contentRig(open: OpenStore) {
  const keystore = testKeystore();
  const sent: string[][] = [];
  const r = await rig(
    open,
    (s) =>
      delegate(s, { commit: (req) => (sent.push(req.blobs.map((b) => b.digest)), s.commit(req)) }),
    fixtureTime(),
    host(1),
    { keystore },
  );
  return { ...r, keystore, sent };
}
const attach = (ref: unknown) => draft(ATTACHED, { content: ref });
const capabilities =
  (over: Record<string, unknown>) =>
  (s: StoreAdapter): StoreAdapter =>
    delegate(s, {
      describe: () =>
        ((d) =>
          ({ ...d, capabilities: { ...d.capabilities, ...over } }) as ReturnType<
            StoreAdapter["describe"]
          >)(s.describe()),
    });

export const STORE_CASES: readonly StoreCase[] = [
  {
    id: "commits-a-group-atomically",
    requirements: ["REQ-RUN-203", "REQ-RUN-100", "REQ-POS-900"],
    async run(open) {
      const r = await rig(open);
      const wakes: unknown[] = [];
      r.ledger.onCommit((w) => void wakes.push(w));
      const w = await r.run();
      const ok = await w.tryAppend([note(1), note(2), note(3)]);
      const events = await r.all(runOf(w));
      const chained = events.every((e, i) => i === 0 || e.previous === events[i - 1]?.hash);
      const atomic: boolean[] = [];
      for (const point of [0, 1, 2]) {
        const f = await rig(open);
        const fw = await f.run();
        f.arm(point);
        const failed = await fw.tryAppend([note(1), note(2), note(3)]);
        const head = fw.head.seq;
        f.arm(-1);
        const next = await fw.tryAppend([note(4)]);
        atomic.push(
          code(failed) === "unavailable" &&
            head === 2 &&
            (await f.all(runOf(fw))).length === 3 &&
            next.ok &&
            next.value.first === 3,
        );
      }
      const before = (await r.all(runOf(w))).length;
      const stale = await r.ledger.transact(
        [
          {
            to: {
              stream: runOf(w),
              expected: { kind: "committed", seq: 2, hash: events[1]?.hash },
              fence: 1,
            } as never,
            group: [note(9)],
          },
        ],
        { producers: PRODUCERS, conversation: HEADER.conversation },
      );
      // The head's position is current, but its hash is another history's: the compare-and-set covers both (T24).
      const forked = await r.ledger.transact(
        [
          {
            to: {
              stream: runOf(w),
              expected: { kind: "committed", seq: 5, hash: events[3]?.hash },
              fence: 1,
            } as never,
            group: [note(9)],
          },
        ],
        { producers: PRODUCERS, conversation: HEADER.conversation },
      );
      const blob = await rig(open);
      blob.arm(0);
      const lost = await blob.store.commit({
        commit: "c-1",
        writes: [],
        blobs: [{ digest: "b-1", bytes: new Uint8Array([1]) }],
      });
      const absent = (await blob.store.blob("b-1")) === undefined;
      blob.arm(-1);
      const kept = await blob.store.commit({
        commit: "c-2",
        writes: [],
        blobs: [{ digest: "b-1", bytes: new Uint8Array([1]) }],
      });
      return [
        {
          name: "a group of 3 commits at consecutive positions after the header",
          holds:
            ok.ok &&
            ok.value.first === 3 &&
            ok.value.last === 5 &&
            seqs(events) === "1,2,3,4,5" &&
            chained,
        },
        {
          name: "an injected failure at every write point commits none, allocates no position and leaves the head",
          holds: atomic.every(Boolean),
        },
        {
          name: "a stale expected head is refused conflict and writes nothing",
          holds:
            code(stale) === "conflict" &&
            code(forked) === "conflict" &&
            (await r.all(runOf(w))).length === before,
        },
        {
          name: "a blob commits with its transaction, or not at all",
          holds:
            lost.kind === "unavailable" &&
            absent &&
            kept.kind === "committed" &&
            (await blob.store.blob("b-1"))?.[0] === 1,
        },
        {
          name: "a wake-up follows each commit and carries only the stream and head",
          holds:
            wakes.length === 2 &&
            wakes.every(
              (x) =>
                Object.keys(x as object)
                  .sort()
                  .join() === "head,stream",
            ),
        },
      ];
    },
  },
  {
    id: "fences-every-append",
    requirements: ["REQ-RUN-101", "REQ-POS-801", "REQ-POS-903"],
    async run(open) {
      const r = await rig(open);
      const w = await r.run();
      await r.store.raiseFence(runOf(w), 1);
      const superseded = await w.tryAppend([note(1)]);
      let race = false;
      // A takeover lands after the ledger has positioned the group, just before the store commits it.
      const raced = await rig(open, (s) =>
        delegate(s, {
          async commit(request) {
            if (race) {
              race = false;
              await s.raiseFence(request.writes[0]?.stream as StreamRef, 1);
            }
            return s.commit(request);
          },
        }),
      );
      const rw = await raced.run();
      race = true;
      const atCommit = await rw.tryAppend([note(1)]);
      const run = w.run;
      const key = fencingKey({ run, step: 2, attempt: 1 });
      const unfenced = capabilities({ atomicFencedAppend: false });
      const store = await open({});
      return [
        {
          name: "with default config, an append after a takeover is refused superseded and writes nothing",
          holds:
            code(superseded) === "superseded" &&
            (superseded as { error: { fence: number; current: number } }).error.current === 2 &&
            (await r.all(runOf(w))).length === 2 &&
            w.head.seq === 2,
        },
        {
          name: "the store checks the fence atomically with position allocation",
          holds: code(atCommit) === "superseded" && (await raced.all(runOf(rw))).length === 2,
        },
        {
          name: "a fencing key is derived from ledger identity, stable per (run, step, attempt)",
          holds:
            key.ok &&
            key.value === (fencingKey({ run, step: 2, attempt: 1 }) as { value: string }).value &&
            key.value !== (fencingKey({ run, step: 2, attempt: 2 }) as { value: string }).value,
        },
        {
          name: "a fencing key from a transport message id fails",
          holds:
            !fencingKey({ run, step: 2, attempt: 1, messageId: "msg-42" } as never).ok &&
            !fencingKey({ run: { ...run, run: "msg-42" } as RunRef, step: 2, attempt: 1 }).ok,
        },
        {
          name: "more than one worker on a store without a fence is refused at start",
          holds:
            throws(
              () => createLedger({ workers: 2 }, { store: unfenced(store) }),
              "ledger/fence_unavailable",
            ) &&
            throws(() => createLedger({}, { store: unfenced(store) }), "ledger/store_unfenced"),
        },
      ];
    },
  },
  {
    id: "collapses-duplicate-intents",
    requirements: ["REQ-RUN-103"],
    async run(open) {
      const r = await rig(open);
      const w = await r.run();
      const both = await Promise.all([w.tryAppend([intent("e-1")]), w.tryAppend([intent("e-1")])]);
      const first = await r.ledger.reader.intent(w.run, INTENT, "e-1");
      const replay = await w.tryAppend([intent("e-1")]);
      const again = await r.ledger.reader.intent(w.run, INTENT, "e-1");
      const other = await r.run();
      return [
        {
          name: "two concurrent appends of one intent yield one event",
          holds:
            both.filter((x) => x.ok).length === 1 &&
            both.some((x) => code(x) === "intent_duplicate") &&
            (await r.all(runOf(w))).filter((e) => e.kind === INTENT).length === 1,
        },
        {
          name: "a replayed intent is refused and the ledger holds the same event",
          holds:
            code(replay) === "intent_duplicate" &&
            first !== undefined &&
            again?.seq === first.seq &&
            again.hash === first.hash,
        },
        {
          name: "a duplicate within one group is refused at its index",
          holds: ((x) =>
            code(x) === "intent_duplicate" &&
            (x as { error: { index: number } }).error.index === 1)(
            await w.tryAppend([intent("e-2"), intent("e-2")]),
          ),
        },
        {
          name: "an intent names its correlation id, and another run may reuse it",
          holds:
            code(await w.tryAppend([draft(INTENT, {})])) === "envelope_invalid" &&
            (await other.tryAppend([intent("e-1")])).ok,
        },
      ];
    },
  },
  {
    id: "commits-streams-of-one-scope-together",
    requirements: ["REQ-ARCH-902", "REQ-ARCH-903"],
    async run(open) {
      const r = await rig(open);
      const w = await r.run();
      const ctx = { producers: PRODUCERS, conversation: HEADER.conversation };
      const at = (s: StreamRef) => ({ stream: s, expected: emptyHead(s) });
      const [acct, auth] = [control(r, "accounting"), control(r, "authority")];
      const joint = await r.ledger.transact(
        [
          { to: w, group: [note("cursor")] },
          { to: at(acct), group: [note("delta")] },
          { to: at(auth), group: [note("decision")] },
        ],
        ctx,
      );
      const f = await rig(open);
      const fw = await f.run();
      f.arm(2);
      const torn = await f.ledger.transact(
        [
          { to: fw, group: [note(1)] },
          { to: at(control(f, "operations")), group: [note(2)] },
          { to: at(control(f, "authority")), group: [note(3)] },
        ],
        ctx,
      );
      const tornHeads = [
        fw.head.seq,
        (await f.all(control(f, "operations"))).length,
        (await f.all(control(f, "authority"))).length,
      ];
      const other = control(r, "accounting", "s-1", {
        ...r.store.scope,
        store: `${r.store.scope.store}-other`,
      } as RunRef["scope"]);
      const twoScopes = await r.ledger.transact(
        [
          { to: w, group: [note(1)] },
          { to: at(other), group: [note(2)] },
        ],
        ctx,
      );
      const staleControl = await r.ledger.transact([{ to: at(acct), group: [note("late")] }], ctx);
      const open1 = await r.run();
      const recovery = (t: { seq: number; hash: string }): StreamRef =>
        ({
          kind: "recovery",
          ref: {
            scope: r.store.scope,
            subject: open1.run,
            terminal: { run: open1.run, ...t },
            stream: "recovery-1",
          },
        }) as StreamRef;
      const early = await r.ledger.transact(
        [{ to: at(recovery({ seq: 2, hash: open1.head.hash })), group: [note("late")] }],
        ctx,
      );
      const end = await open1.tryAppend([draft("ledger.run.completed", COMPLETED)]);
      const late = end.ok
        ? await r.ledger.transact(
            [
              {
                to: at(recovery({ seq: end.value.last, hash: end.value.head.hash })),
                group: [note("late")],
              },
            ],
            ctx,
          )
        : end;
      const need = {
        feature: "effects.atMostOnce",
        needs: ["atomicFencedAppend", "uniqueEffectSlot"],
      } as const;
      const lacking = await rig(
        open,
        capabilities({ uniqueEffectSlot: false, multiStreamAtomicCommit: false }),
      );
      const refusedAdmit = lacking.ledger.admit(need);
      const lw = await lacking.run();
      const single = await lacking.ledger.transact(
        [
          { to: lw, group: [note(1)] },
          { to: at(control(lacking, "accounting")), group: [note(2)] },
        ],
        ctx,
      );
      const wrongStream = await r.ledger.transact(
        [{ to: at(control(r, "operations")), group: [intent("op-1")] }],
        ctx,
      );
      return [
        {
          name: "a group across the run and two control streams commits in one transaction",
          holds:
            joint.ok &&
            new Set(joint.value.map((x) => x.commit)).size === 1 &&
            (await r.all(acct)).length === 1 &&
            (await r.all(auth)).length === 1 &&
            w.head.seq === 3,
        },
        {
          name: "a failure in the last stream's write leaves every stream unchanged",
          holds: code(torn) === "unavailable" && tornHeads.join() === "2,0,0",
        },
        {
          name: "a group spanning two scopes is refused and writes nothing",
          holds: code(twoScopes) === "envelope_invalid" && w.head.seq === 3,
        },
        {
          name: "a control append is conditional on its expected head",
          holds: code(staleControl) === "conflict",
        },
        {
          name: "a recovery stream takes facts only once its subject is terminal, bound to that event",
          holds: code(early) === "ref_unresolved" && late.ok,
        },
        {
          name: "a feature whose capability the store lacks gets a typed refusal naming it",
          holds:
            r.ledger.admit(need).kind === "admitted" &&
            refusedAdmit.kind === "refused" &&
            refusedAdmit.code === "store_capability_missing" &&
            refusedAdmit.missing.join() === "uniqueEffectSlot",
        },
        {
          name: "a store without the multi-stream commit refuses a multi-stream group",
          holds: code(single) === "envelope_invalid" && lw.head.seq === 2,
        },
        {
          name: "a kind is appended only to the kinds of stream it is registered for",
          holds:
            code(wrongStream) === "envelope_invalid" &&
            (await r.all(control(r, "operations"))).length === 0,
        },
      ];
    },
  },
  {
    id: "orders-the-header-group",
    requirements: ["REQ-RUN-202", "REQ-RUN-201"],
    async run(open) {
      const r = await rig(open);
      const plan = {
        planDigest: H("1"),
        definitionDigest: "sdk-built",
        identified: false,
        plan: {
          origin: r.store.scope,
          erasureScope: "conv-1",
          epoch: 1,
          digest: `hmac-sha256:${"e".repeat(64)}`,
          digestDomain: "keyed-content@1",
          byteLength: 64,
        } as ContentRef,
        bindings: { priceTable: H("2") },
      } as unknown as PlanBinding;
      const header = async (h: Partial<RunHeader>, producers?: readonly { part: string }[]) =>
        r.all(runOf(await r.run(h, producers)));
      const bare = await header({});
      const planned = await header({ plan });
      const full = await header({ plan, strategy: STRATEGY }, [
        { part: "compose" },
        { part: "kernel" },
      ]);
      const kernelOnly = await r.ledger.createRun({ ...HEADER, strategy: STRATEGY }, [
        { part: "kernel" },
      ]);
      const misowned = await r.ledger.createRun({ ...HEADER, plan }, [{ part: "kernel" }]);
      const refusedRun = await r.run({
        start: {
          refused: {
            kind: "refused",
            by: "kernel",
            reason: "unsupported_requirement",
            cause: "policy",
          } as never,
        },
      });
      const afterRefusal = await refusedRun.tryAppend([note(1)]);
      const raw = async (group: readonly EventDraft[]) => {
        const s: StreamRef = {
          kind: "run",
          ref: { scope: r.store.scope, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a77" } as RunRef,
        };
        return r.ledger.transact([{ to: { stream: s, expected: emptyHead(s) }, group }], {
          producers: [{ part: "ledger" }, { part: "compose" }, { part: "kernel" }, ...PRODUCERS],
          conversation: HEADER.conversation,
        });
      };
      const [created, started] = headerGroup(HEADER, {
        scope: r.store.scope,
        run: "x",
      } as RunRef) as [EventDraft, EventDraft];
      const planDraft = headerGroup({ ...HEADER, plan }, {
        scope: r.store.scope,
        run: "x",
      } as RunRef)[1] as EventDraft;
      const strategyDraft = draft("kernel.strategy.bound", STRATEGY.payload, {
        schema: STRATEGY.schema,
      } as never);
      const breaks = await Promise.all(
        [
          [note(1)],
          [created, note(1), started],
          [created, started, note(1)],
          [created, strategyDraft, planDraft, started],
          [created],
          [planDraft, created, started],
        ].map(raw),
      );
      const at = (x: unknown) =>
        (x as { error?: { error?: { index?: number } } }).error?.error?.index;
      const w = await r.run();
      const later = await Promise.all([w.tryAppend([started]), w.tryAppend([created])]);
      const source = await r.run();
      await source.append([note(1), note(2)]);
      const fork = await header({
        forkOf: { run: source.run.run, before: 3 },
      } as Partial<RunHeader>);
      const reused = await r.ledger.createRun(
        { ...HEADER, run: source.run.run } as RunHeader,
        PRODUCERS,
      );
      const notUuid = await r.ledger.createRun(
        { ...HEADER, run: "msg-42" } as RunHeader,
        PRODUCERS,
      );
      const badFork = await Promise.all([
        r.ledger.createRun(
          { ...HEADER, forkOf: { run: source.run.run, before: 99 } } as RunHeader,
          PRODUCERS,
        ),
        r.ledger.createRun(
          {
            ...HEADER,
            forkOf: { run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a99", before: 1 },
          } as RunHeader,
          PRODUCERS,
        ),
      ]);
      return [
        {
          name: "a hand-rolled loop's header is [created, started], by the ledger's producer",
          holds:
            kinds(bare) === "ledger.run.created,ledger.run.started" &&
            bare.every((e) => e.producer.part === "ledger") &&
            seqs(bare) === "1,2",
        },
        {
          name: "a run with a plan has compose.plan.bound at seq 2",
          holds:
            kinds(planned) === "ledger.run.created,compose.plan.bound,ledger.run.started" &&
            planned[1]?.seq === 2,
        },
        {
          name: "a mixed header group is validated draft by draft, each under its own producer",
          holds:
            kinds(full) ===
              "ledger.run.created,compose.plan.bound,kernel.strategy.bound,ledger.run.started" &&
            full.map((e) => e.producer.part).join() === "ledger,compose,kernel,ledger" &&
            kernelOnly.ok,
        },
        {
          name: "a plan with no compose or loop producer is refused owner_mismatch",
          holds: code(misowned) === "owner_mismatch",
        },
        {
          name: "a header ending in the terminal refusal closes the run",
          holds:
            kinds(await r.all(runOf(refusedRun))) === "ledger.run.created,ledger.run.refused" &&
            code(afterRefusal) === "closed",
        },
        {
          name: "any other first group is refused header_order at the first breaking draft",
          holds:
            breaks.every((b) => code(b) === "header_order") &&
            breaks.map(at).join() === "0,1,2,2,1,0",
        },
        {
          name: "header kinds in a later group are refused header_order",
          holds: later.every((x) => code(x) === "header_order") && w.head.seq === 2,
        },
        {
          name: "a run id is a UUIDv7, and one already in use is refused conflict",
          holds: code(reused) === "conflict" && code(notUuid) === "envelope_invalid",
        },
        {
          name: "a fork's header records its source run and exclusive position",
          holds:
            ((b) => b?.forkOf?.run === source.run.run && b.forkOf.before === 3)(
              fork[0]?.payload as { forkOf?: { run: string; before: number } },
            ) && badFork.every((x) => code(x) === "ref_unresolved"),
        },
        {
          name: "a run is a line: the writer has no branch, and a draft cannot name a parent",
          holds:
            Object.keys(w).sort().join() === "append,content,fence,head,lease,run,tryAppend" &&
            code(await w.tryAppend([note(1, { parent: 1 } as never)])) === "envelope_invalid",
        },
      ];
    },
  },
  {
    id: "keeps-committed-events-immutable",
    requirements: ["REQ-RUN-105", "REQ-RUN-201", "REQ-POS-900"],
    async run(open) {
      const r = await rig(open);
      const w = await r.run();
      const live = new Map<number, unknown>();
      for (const [step, n] of [
        [1, "a"],
        [2, "b"],
        [1, "c"],
      ] as const) {
        await w.append([note(n, { scope: { step } } as never)]);
        live.set(step, n);
      }
      const [target] = await r.all(runOf(w)).then((es) => es.filter((e) => e.kind === NOTE));
      let mutable = true;
      try {
        (target?.payload as { n: unknown }).n = "x";
      } catch {
        mutable = false;
      }
      const reread = await r.ledger.reader.get({
        run: w.run,
        seq: target?.seq,
        hash: target?.hash,
      } as never);
      const ref = (seq: number, hash: string) => ({ stream: runOf(w), seq, hash });
      const correction = await w.tryAppend([
        note("fixed", { causes: [ref(target?.seq as number, target?.hash as string)] } as never),
      ]);
      const wrong = await Promise.all([
        w.tryAppend([note("x", { causes: [ref(target?.seq as number, H("f"))] } as never)]),
        w.tryAppend([note("x", { causes: [ref(99, target?.hash as string)] } as never)]),
      ]);
      const fresh = createLedger({}, { store: r.store, registry: registry() });
      const rebuilt = new Map<number, unknown>();
      for await (const e of fresh.reader.events(w.run)) {
        if (e.kind === NOTE && e.scope.step) {
          rebuilt.set(e.scope.step, (e.payload as { n: unknown }).n);
        }
      }
      const surfaces = [r.store, r.ledger, w, r.ledger.reader].flatMap((o) => Object.keys(o));
      const end = await w.tryAppend([note("last"), draft("ledger.run.completed", COMPLETED)]);
      const after = await w.tryAppend([note("after")]);
      const inGroup = await (
        await r.run()
      ).tryAppend([draft("ledger.run.completed", COMPLETED), note("after")]);
      return [
        {
          name: "no store, ledger, writer or reader method updates or deletes a committed event",
          holds:
            surfaces.length > 0 &&
            !surfaces.some((k) => /update|delete|remove|rewrite|truncate|set[A-Z]/u.test(k)),
        },
        {
          name: "a committed event read back is frozen and unchanged",
          holds:
            !mutable &&
            (reread?.payload as { n: unknown }).n === "a" &&
            reread?.hash === target?.hash,
        },
        {
          name: "a correction is a new event that references its target",
          holds:
            correction.ok &&
            (await r.ledger.reader.get({
              run: w.run,
              seq: target?.seq,
              hash: target?.hash,
            } as never)) !== undefined &&
            wrong.every((x) => code(x) === "ref_unresolved"),
        },
        {
          name: "a closed run refuses a further append, and the terminal event is last in its group",
          holds:
            end.ok &&
            code(after) === "closed" &&
            (await r.all(runOf(w))).at(-1)?.kind === "ledger.run.completed" &&
            code(inGroup) === "envelope_invalid",
        },
        {
          name: "the latest result per step, rebuilt from the ledger alone, equals the live state",
          holds: rebuilt.size === live.size && [...live].every(([k, v]) => rebuilt.get(k) === v),
        },
      ];
    },
  },
  {
    id: "checks-action-boundaries",
    requirements: ["REQ-RUN-204"],
    async run(open) {
      const r = await rig(open);
      const producer = async (shape: "conforming" | "early" | "split") => {
        const w = await r.run();
        const t = traceActions(w);
        let durable = false;
        if (shape === "early") {
          const p = t.sink.append([note("pre")]);
          t.action("model");
          await p;
        } else {
          await t.sink.append([note("pre")]);
          if (shape === "split") {
            await t.sink.append([note("pre-2")]);
          }
          durable = (await r.ledger.reader.head(w.run)).seq === (shape === "split" ? 4 : 3);
          t.action("model");
          await t.sink.append([note("post")]);
          t.action("tool");
        }
        return { findings: checkActionBoundaries(t.trace()).map((f) => f.code), durable };
      };
      const [good, early, split] = [
        await producer("conforming"),
        await producer("early"),
        await producer("split"),
      ];
      return [
        {
          name: "a producer whose group is durable before each action passes",
          holds: good.findings.length === 0 && good.durable,
        },
        {
          name: "a producer that starts an action before its group is durable fails",
          holds: early.findings.join() === "action_before_durable",
        },
        {
          name: "a producer that splits events between two actions across groups fails",
          holds: split.findings.join() === "group_split",
        },
      ];
    },
  },
  {
    id: "hashes-only-encoded-values",
    requirements: ["REQ-RUN-203"],
    async run(open) {
      const r = await rig(open);
      const w = await r.run();
      const unencoded = await Promise.all(
        [2 ** 53, Number.NaN, Number.POSITIVE_INFINITY, 10n].map((n) => w.tryAppend([note(n)])),
      );
      const encoded = await w.tryAppend([note("9007199254740993")]);
      const events = await r.all(runOf(w));
      const rehash = (
        await Promise.all(
          events.map(
            async (e) => (await chainHash(e.previous, e)).ok && (await link(e)) === e.hash,
          ),
        )
      ).every(Boolean);
      const s = control(r, "trace");
      const exhausted = await r.ledger.transact(
        [
          {
            to: {
              stream: s,
              expected: {
                ...emptyHead(s),
                kind: "committed",
                seq: Number.MAX_SAFE_INTEGER,
              } as never,
            },
            group: [note(1)],
          },
        ],
        { producers: PRODUCERS, conversation: HEADER.conversation },
      );
      return [
        {
          name: "an integer past 2^53 - 1, a non-finite number or a bigint is refused, never coerced",
          holds: unencoded.every((x) => code(x) === "envelope_invalid") && events.length === 3,
        },
        {
          name: "a large quantity encoded as a decimal string commits and reads back unchanged",
          holds: encoded.ok && (events[2]?.payload as { n: unknown }).n === "9007199254740993",
        },
        { name: "every record's hash is its chain link over its canonical form", holds: rehash },
        {
          name: "a position past 2^53 - 1 is refused, never hashed",
          holds:
            code(exhausted) === "envelope_invalid" &&
            (exhausted as { error?: { error?: { detail?: { code?: string } } } }).error?.error
              ?.detail?.code === "position_exhausted",
        },
      ];
    },
  },
  {
    id: "verifies-the-chain",
    requirements: ["REQ-RUN-230"],
    async run(open) {
      const r = await rig(open);
      const w = await r.run();
      await w.append([note(1), note(2)]);
      // Another store's content: the chain covers the reference, and this store holds no bytes for it.
      await w.append([draft(ATTACHED, { content: artifact(ELSEWHERE(r.store.scope), "a") })]);
      await w.append([note(3)]);
      const s = runOf(w);
      const events = await r.all(s);
      const at = (seq: number) => events[seq - 1] as EventEnvelope;
      const whole = await r.ledger.verify(s);
      const anchored = await r.ledger.verify(s, { anchor: { seq: 3, hash: at(3).hash } });
      const c = control(r, "trace");
      const controlled = await r.ledger.transact(
        [{ to: { stream: c, expected: emptyHead(c) }, group: [note("c-1"), note("c-2")] }],
        { producers: PRODUCERS, conversation: HEADER.conversation },
      );
      const controlReport = await r.ledger.verify(c);
      // A store that alters what it reads back stands in for a stored byte changed under the ledger.
      const reading = (alter: (e: EventEnvelope) => EventEnvelope | undefined, blob?: Uint8Array) =>
        createLedger(
          {},
          {
            registry: registry(),
            store: delegate(r.store, {
              async *read(x, range) {
                for await (const e of r.store.read(x, range)) {
                  const a = alter(e);
                  if (a) {
                    yield a;
                  }
                }
              },
              ...(blob ? { blob: async () => blob } : {}),
            }),
          },
        );
      const tamper = (
        seq: number,
        change: Partial<EventEnvelope> | null,
        anchor?: { seq: number; hash: Digest },
      ) =>
        reading((e) =>
          e.seq !== seq ? e : change === null ? undefined : ({ ...e, ...change } as EventEnvelope),
        ).verify(s, anchor ? { anchor } : {});
      const broke = (x: ChainReport, firstBad: number, reason: string) =>
        x.kind === "broken" && x.firstBad === firstBad && x.reason === reason;
      const [body, hash, previous, ref, gap, tail, anchorWrong, pastTamper] = await Promise.all([
        tamper(4, { payload: { n: 9 } }),
        tamper(3, { hash: H("d") as Digest }),
        tamper(4, { previous: H("e") as Digest }),
        tamper(5, { payload: { content: artifact(r.store.scope, "b") } }),
        tamper(4, null),
        tamper(6, null),
        r.ledger.verify(s, { anchor: { seq: 3, hash: H("f") as Digest } }),
        tamper(2, { payload: { n: 9 } }, { seq: 3, hash: at(3).hash }),
      ]);
      const bytes = await reading((e) => e, new Uint8Array([9])).verify(s);
      const foreign = await r.ledger.verify({
        kind: "run",
        ref: { ...w.run, scope: { ...r.store.scope, store: `${r.store.scope.store}-other` } },
      } as StreamRef);
      const added = await reading((e) => ({ ...e, extra: 1 }) as EventEnvelope).verify(s);
      return [
        {
          name: "verify passes from the start, and from a recorded anchor, up to the committed head",
          holds:
            whole.kind === "verified" &&
            whole.checked === 6 &&
            whole.head.hash === w.head.hash &&
            anchored.kind === "verified" &&
            anchored.from === 3 &&
            anchored.checked === 3,
        },
        {
          name: "a control stream chains and verifies too",
          holds: controlled.ok && controlReport.kind === "verified" && controlReport.checked === 2,
        },
        {
          name: "a changed body or hash reports the first bad position",
          holds:
            broke(body, 4, "hash_mismatch") &&
            broke(hash, 3, "hash_mismatch") &&
            broke(previous, 4, "link_broken"),
        },
        {
          name: "a changed artifact reference moves the chain; changed content bytes do not",
          holds: broke(ref, 5, "hash_mismatch") && bytes.kind === "verified",
        },
        {
          name: "a missing position, a truncated head, a wrong anchor and another scope's stream are reported",
          holds:
            broke(gap, 4, "position_gap") &&
            broke(tail, 6, "head_mismatch") &&
            broke(anchorWrong, 4, "link_broken") &&
            broke(foreign, 1, "scope_mismatch"),
        },
        {
          name: "an anchor trusts its prefix, and a member outside the spec version's fields never moves the chain",
          holds: pastTamper.kind === "verified" && added.kind === "verified",
        },
      ];
    },
  },
  {
    id: "holds-the-run-lease",
    requirements: ["REQ-RUN-330", "REQ-SCOPE-307", "REQ-DX-154", "REQ-DX-148"],
    async run(open) {
      const time = fixtureTime();
      let keeps = 0;
      let down = false;
      const r = await rig(
        open,
        (s) =>
          delegate(s, {
            keep: (x, q) => (
              (keeps += 1),
              down ? Promise.resolve({ kind: "refused", code: "store_error" }) : s.keep(x, q)
            ),
          }),
        time,
      );
      const w = await r.run();
      const row = (await r.store.state(runOf(w))).lease;
      const [created, firstExpiry, intervals] = [
        time.clock.now(),
        w.lease.expiresAt,
        time.intervals(),
      ];
      const foreign = await r.store.keep(runOf(w), {
        fence: 1,
        instance: "another-holder",
        leaseMs: LEASE,
      });
      await w.append([note("call")]);
      // The loop is now blocked on a call that never returns; only the timer runs.
      let blockedLoop = false;
      void (async () => ((blockedLoop = true), await new Promise(() => undefined)))();
      const expiries: boolean[] = [];
      for (let i = 0; i < 6; i += 1) {
        time.advance(LEASE / 3);
        await time.tick();
        expiries.push(
          (await r.store.state(runOf(w))).lease?.expiresAt === time.clock.now() + LEASE,
        );
      }
      const [events, stillHeld] = [await r.all(runOf(w)), w.lease.lost === undefined];
      time.advance(LEASE - LEASE / 6);
      const margin = await w.lease.assertDispatchable(LEASE / 3);
      const renewedTo = time.clock.now() + LEASE;
      const lost: string[] = [];
      const other = await r.run();
      other.lease.onLost((why) => void lost.push(why));
      down = true;
      time.advance(LEASE / 3);
      await time.tick();
      const early = [
        other.lease.lost,
        (await other.tryAppend([note("before expiry")])).ok,
      ] as const;
      const blocked = await other.lease.assertDispatchable(LEASE);
      time.advance(LEASE);
      await time.tick();
      down = false;
      const after = await other.tryAppend([note("after loss")]);
      const timersBefore = time.intervals().length;
      const ending = await r.run();
      await ending.append([draft("ledger.run.completed", COMPLETED)]);
      const closedStops = time.intervals().length === timersBefore;
      return [
        {
          name: "a run's lease holds its fence, holder host, pid, process start and instance, and an expiry on the store's clock",
          holds:
            row?.holder.host === "host-1" &&
            row.holder.pid === 1 &&
            row.holder.processStart === "2026-01-01T00:00:00.000Z" &&
            /^[0-9a-f-]{36}$/u.test(row.holder.instance) &&
            row.expiresAt === created + LEASE &&
            w.lease.fence.fence === 1 &&
            w.fence.fence === 1 &&
            firstExpiry === new Date(created + LEASE).toISOString(),
        },
        {
          name: "a timer renews it every leaseMs / 3 while the loop is blocked, keeping it past its first expiry",
          holds:
            intervals.join() === String(LEASE / 3) &&
            blockedLoop &&
            keeps >= 6 &&
            expiries.length === 6 &&
            expiries.every(Boolean) &&
            stillHeld,
        },
        {
          name: "a renewal is conditional on the fence and the holder instance",
          holds: foreign.kind === "superseded",
        },
        {
          name: "no renewal is a ledger event",
          holds:
            events.length === 3 &&
            w.head.seq === 3 &&
            kinds(events) === `ledger.run.created,ledger.run.started,${NOTE}`,
        },
        {
          name: "with less than the margin left, the pre-dispatch check renews first; failing that, it refuses dispatch",
          holds:
            margin.kind === "held" &&
            Date.parse(margin.expiresAt) === renewedTo &&
            blocked.kind === "expiring",
        },
        {
          name: "a failed renewal keeps the lease until it expires; past expiry the holder stops, once, and its next append is refused",
          holds:
            early[0] === undefined &&
            early[1] &&
            other.lease.lost === "unavailable" &&
            lost.join() === "unavailable" &&
            code(after) === "unavailable" &&
            (after as { error: { cause: string } }).error.cause === "lease_lost" &&
            other.head.seq === 3,
        },
        { name: "a closed run's renewal timer stops", holds: closedStops },
        {
          name: "the writer exposes its run, fence and head with numeric positions over the minimal append seam",
          holds:
            typeof w.head.seq === "number" &&
            typeof w.fence.fence === "number" &&
            w.run.run === (runOf(w).ref as RunRef).run &&
            typeof w.append === "function",
        },
      ];
    },
  },
  {
    id: "takes-over-only-by-rule",
    requirements: ["REQ-RUN-331", "REQ-RUN-101", "REQ-POS-801", "REQ-ARCH-904"],
    async run(open) {
      const time = fixtureTime();
      const gone = new Set<number>();
      const restarted = new Set<number>();
      let raceRenewal: StreamRef | undefined;
      // A delegate whose next commit is preceded by the holder's renewal: the takeover decided on a lease that then moved.
      const a = await rig(
        open,
        (s) =>
          delegate(s, {
            async commit(request) {
              const target = raceRenewal;
              raceRenewal = undefined;
              const l = target && (await s.state(target)).lease;
              if (target && l) {
                await s.keep(target, { fence: 1, instance: l.holder.instance, leaseMs: LEASE });
              }
              return s.commit(request);
            },
          }),
        time,
      );
      const peer = (s: StoreAdapter, lessee: LeaseHost) =>
        createLedger(
          { leaseMs: LEASE },
          { store: s, registry: registry(), timers: time.timers, host: lessee },
        );
      const b = peer(
        a.store,
        host(2, (pid) =>
          gone.has(pid)
            ? { kind: "gone" }
            : restarted.has(pid)
              ? { kind: "running", processStart: "2026-02-01T00:00:00.000Z" }
              : { kind: "running" },
        ),
      );
      const take = (w: LedgerWriter, request?: { force?: { operator: string } }) =>
        b.acquire(w.run, PRODUCERS, request as never);
      const reasonOf = async (w: LedgerWriter, request?: { force?: { operator: string } }) =>
        ((x) => (x.ok ? x.value.resumed.reason : x.error.code))(await take(w, request));
      const live = await a.run();
      const held = await take(live);
      const [heldExpiry, heldHead] = [
        live.lease.expiresAt,
        (await a.store.state(runOf(live))).head.seq,
      ];
      const elsewhere = await peer(a.store, {
        ...host(3, () => ({ kind: "gone" })),
        process: { host: "host-2", pid: 3, processStart: "2026-01-01T00:00:00.000Z" },
      }).acquire(live.run, PRODUCERS);
      const quiet = await a.run();
      const told: string[] = [];
      live.lease.onLost((why) => void told.push(why));
      time.advance(LEASE);
      const expired = await take(live);
      const stale = await live.tryAppend([note("stale")]);
      const lostByAppend = [live.lease.lost, told.join()];
      const staleRenewal = await live.lease.renew();
      const quietTaken = await take(quiet);
      const quietRenewal = await quiet.lease.renew();
      const renewing = await a.run();
      time.advance(LEASE);
      raceRenewal = runOf(renewing);
      const renewedFirst = await take(renewing);
      const released = await a.run();
      await released.lease.release();
      const [dead, reused, forced, raced] = [
        await a.run(),
        await a.run(),
        await a.run(),
        await a.run(),
      ];
      gone.add(1);
      const deadReason = await reasonOf(dead);
      gone.delete(1);
      const alive = await reasonOf(reused);
      restarted.add(1);
      const reusedReason = await reasonOf(reused);
      restarted.delete(1);
      const forcedReason = await take(forced, { force: { operator: "operator-1" } });
      time.advance(LEASE);
      const both = await Promise.all([
        take(raced),
        peer(a.store, host(4)).acquire(raced.run, PRODUCERS),
      ]);
      const closed = await a.run();
      await closed.append([draft("ledger.run.completed", COMPLETED)]);
      const resumed = expired.ok ? (await a.all(runOf(live))).at(-1) : undefined;
      const next = expired.ok ? await expired.value.writer.tryAppend([note("resumed")]) : undefined;
      return [
        {
          name: "a live holder's lease refuses a takeover as held, naming its holder and expiry, and writes nothing",
          holds:
            !held.ok &&
            held.error.code === "held" &&
            held.error.holder.pid === 1 &&
            held.error.expiresAt === heldExpiry &&
            !elsewhere.ok &&
            elsewhere.error.code === "held" &&
            heldHead === 2,
        },
        {
          name: "an expired lease is taken over: the fence is raised by compare-and-set and ledger.run.resumed records the reason",
          holds:
            expired.ok &&
            expired.value.resumed.reason === "lease_expired" &&
            expired.value.resumed.fence === 2 &&
            expired.value.resumed.previousFence === 1 &&
            expired.value.resumed.previous?.pid === 1 &&
            expired.value.writer.fence.fence === 2 &&
            (await a.store.state(runOf(live))).fence === 2 &&
            resumed?.kind === "ledger.run.resumed" &&
            JSON.stringify(resumed.payload) === JSON.stringify(expired.value.resumed) &&
            resumed.producer.part === "ledger",
        },
        {
          name: "the old holder's next append is refused superseded and writes nothing, and its lease is lost, its observers told",
          holds:
            code(stale) === "superseded" &&
            lostByAppend.join() === "superseded,superseded" &&
            staleRenewal.kind === "lost" &&
            !(await a.all(runOf(live))).some((e) => (e.payload as { n?: unknown }).n === "stale"),
        },
        {
          name: "an old holder that renews before it appends finds its lease superseded",
          holds:
            quietTaken.ok &&
            quietRenewal.kind === "lost" &&
            quietRenewal.why === "superseded" &&
            quiet.lease.lost === "superseded",
        },
        {
          name: "a takeover decided on a lease its holder renewed before the commit is refused held",
          holds:
            !renewedFirst.ok &&
            renewedFirst.error.code === "held" &&
            (await a.store.state(runOf(renewing))).fence === 1 &&
            renewing.lease.lost === undefined,
        },
        {
          name: "a released lease, a dead holder on the same host and a pid now another process's are taken over at once",
          holds:
            (await reasonOf(released)) === "released" &&
            deadReason === "holder_dead" &&
            alive === "held" &&
            reusedReason === "holder_dead",
        },
        {
          name: "an operator forces a takeover of a live lease, recorded with the operator",
          holds:
            forcedReason.ok &&
            forcedReason.value.resumed.reason === "operator" &&
            forcedReason.value.resumed.operator === "operator-1",
        },
        {
          name: "two racing takeovers serialize on the compare-and-set: one wins, the other is refused held",
          holds:
            both.filter((x) => x.ok).length === 1 &&
            both.some((x) => !x.ok && x.error.code === "held") &&
            (await a.store.state(runOf(raced))).fence === 2,
        },
        {
          name: "a closed or unknown run is refused, and the new holder appends at the raised fence on a verifying chain",
          holds:
            (await reasonOf(closed)) === "closed" &&
            !(
              await b.acquire(
                { ...live.run, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a99" } as RunRef,
                PRODUCERS,
              )
            ).ok &&
            next?.ok === true &&
            (await a.all(runOf(live))).at(-1)?.payload !== undefined &&
            (await a.ledger.verify(runOf(live))).kind === "verified",
        },
      ];
    },
  },
  {
    id: "fences-maintenance-apart",
    requirements: ["REQ-ARCH-920", "REQ-ARCH-814"],
    async run(open) {
      const time = fixtureTime();
      const r = await rig(open, undefined, time);
      const w = await r.run();
      const before = await r.store.state(runOf(w));
      const pending = r.ledger.migrate({ fence: true, drainMs: 2 * LEASE, pollMs: LEASE / 3 });
      await until(() => time.intervals().length === 2);
      const fenced = await r.store.maintenance();
      const paused = [
        await w.tryAppend([note("paused")]),
        await r.ledger.createRun(HEADER, PRODUCERS),
      ];
      const writerFenceDuring = (await r.store.state(runOf(w))).fence;
      time.advance(LEASE);
      await time.tick();
      const done = await pending;
      const ops = await r.all({
        kind: "control",
        ref: {
          scope: r.store.scope,
          partition: "ledger",
          domain: "operations",
          stream: "maintenance",
        },
      } as StreamRef);
      const after = await r.store.state(runOf(w));
      const taken = await createLedger(
        { leaseMs: LEASE },
        { store: r.store, registry: registry(), timers: time.timers, host: host(2) },
      ).acquire(w.run, PRODUCERS);
      const generation = (await r.store.maintenance()).generation;
      const live = await r.run();
      const timing = r.ledger.migrate({ fence: true, drainMs: LEASE / 3, pollMs: LEASE / 3 });
      await until(() => time.intervals().length === 3);
      time.advance(LEASE / 3);
      await time.tick();
      const timeout = await timing;
      const resumedWrite = await live.tryAppend([note("after timeout")]);
      // A migration that stopped after taking the fence (no release recorded) is resumed, never left fenced.
      const crashed = await rig(open, undefined, time);
      const stuck = await crashed.store.commit({
        commit: "c-crash",
        writes: [],
        blobs: [],
        maintenance: { generation: 1, fenced: true },
      });
      const recovered = await crashed.ledger.migrate({
        fence: true,
        drainMs: LEASE,
        pollMs: LEASE / 3,
      });
      return [
        {
          name: "a fenced migration takes the maintenance fence, and live writers' appends and new runs are refused meanwhile",
          holds:
            fenced.fenced &&
            fenced.generation === 1 &&
            paused.every((x) => code(x) === "unavailable") &&
            (paused[0] as { error: { cause: string } }).error.cause === "store_maintenance",
        },
        {
          name: "the drain waits for every live lease to expire or be released, then releases the fence",
          holds:
            done.ok &&
            done.value.generation === 1 &&
            w.lease.lost === "unavailable" &&
            !(await r.store.maintenance()).fenced,
        },
        {
          name: "the fence's taking and release are recorded on the store's operations stream",
          holds:
            kinds(ops) === "ledger.maintenance.fence_taken,ledger.maintenance.fence_released" &&
            ops.every((e) => (e.payload as { generation: number }).generation === 1) &&
            (ops[1]?.payload as { outcome: string }).outcome === "completed",
        },
        {
          name: "the maintenance fence and the writer fence never share a record: neither moves the other",
          holds:
            writerFenceDuring === 1 &&
            after.fence === before.fence &&
            after.lease?.holder.instance === before.lease?.holder.instance &&
            taken.ok &&
            generation === 1 &&
            ops.every(
              (e) => !("fence" in (e.payload as object)) && !("holder" in (e.payload as object)),
            ),
        },
        {
          name: "a fence a stopped migration left taken is resumed under its generation and released",
          holds:
            stuck.kind === "committed" &&
            recovered.ok &&
            recovered.value.generation === 1 &&
            !(await crashed.store.maintenance()).fenced,
        },
        {
          name: "a drain that times out applies nothing, records why, and lets writers resume",
          holds:
            !timeout.ok &&
            timeout.error.code === "drain_timeout" &&
            ((x) =>
              kinds(x) === "ledger.maintenance.fence_taken,ledger.maintenance.fence_released" &&
              (x[1]?.payload as { outcome: string }).outcome === "drain_timeout")(
              (await r.all(ops[0]?.stream as StreamRef)).slice(2),
            ) &&
            resumedWrite.ok,
        },
      ];
    },
  },
  {
    id: "seals-captured-content-from-its-first-write",
    requirements: ["REQ-RUN-220", "REQ-RUN-224", "REQ-RUN-208", "REQ-RUN-210", "REQ-RUN-221"],
    async run(open) {
      const r = await contentRig(open);
      const plain = utf8("conformance fixture content: the quarterly widget tally, captured");
      const task = utf8("conformance fixture task: summarise the widget ledger");
      const created = await r.ledger.createRun(HEADER, PRODUCERS, undefined, {
        task: { bytes: task, mediaType: "text/plain" },
      });
      const w = created.ok ? created.value : await r.run();
      const head = (await r.all(runOf(w)))[0]?.payload as { task?: ContentRef } | undefined;
      const c = await w.content.capture({ bytes: plain, mediaType: "text/plain" });
      const ref = (c.ok ? c.value.ref : undefined) as ContentRef;
      const appended = await w.tryAppend([attach(ref)]);
      const carried = r.sent.at(-1)?.includes(ref?.digest) === true;
      const blob = await r.store.blob(ref?.digest);
      const read = await r.ledger.reader.content(ref);
      const bytes = utf8('{"plan":"structural fixture"}');
      const st = await w.content.capture({
        bytes,
        mediaType: "application/json",
        class: "structural",
      });
      const sref = st.ok ? st.value.ref : undefined;
      await w.tryAppend([draft(NOTE, { n: 1, plan: sref })]);
      const unknown = await w.content.capture({
        bytes: utf8("conformance fixture of no stated class"),
        mediaType: "text/plain",
        class: "mystery" as never,
      });
      const moved = await r.ledger.reader.content({
        ...ref,
        erasureScope: "conversation:another-conversation",
      } as ContentRef);
      r.keystore.available = false;
      const seq = w.head.seq;
      const refusedCapture = await w.content.capture({
        bytes: utf8("conformance fixture captured while the port is down"),
        mediaType: "text/plain",
      });
      const refusedRun = await r.ledger.createRun(HEADER, PRODUCERS, undefined, {
        task: { bytes: task, mediaType: "text/plain" },
      });
      r.keystore.available = true;
      return [
        {
          name: "captured content is keyed hmac-sha256 in the run's conversation scope and commits with the append that references it",
          holds:
            c.ok &&
            appended.ok &&
            /^hmac-sha256:[0-9a-f]{64}$/u.test(ref.digest) &&
            ref.erasureScope ===
              conversationScope(r.store.scope, HEADER.conversation).erasureScope &&
            carried,
        },
        {
          name: "the stored blob holds no plaintext and reads back through the port",
          holds:
            blob !== undefined &&
            !has(blob, plain) &&
            decodeBlob(blob)?.header.class === "content" &&
            read.state === "ok" &&
            same(read.bytes, plain),
        },
        {
          name: "a structural artifact has a plain sha256 address over its bytes and is stored unencrypted",
          holds:
            sref?.digestDomain === "structural@1" &&
            sref.digest === (await bytesDigest(bytes)) &&
            same(decodeBlob((await r.store.blob(sref.digest)) as Uint8Array)?.body, bytes) &&
            (await r.ledger.reader.content(sref)).state === "ok",
        },
        {
          name: "an artifact of unknown class is captured content",
          holds: unknown.ok && unknown.value.ref.digestDomain === "keyed-content@1",
        },
        {
          name: "a ref moved to another scope does not open",
          holds: moved.state === "corrupt" || moved.state === "unavailable",
        },
        {
          name: "the run's task is referenced from ledger.run.created and committed with the header",
          holds:
            created.ok &&
            head?.task?.digestDomain === "keyed-content@1" &&
            ((x) => x.state === "ok" && same(x.bytes, task))(
              await r.ledger.reader.content(head.task),
            ) &&
            r.sent[0]?.includes(head.task.digest) === true,
        },
        {
          name: "with the port unavailable, capture and a task-bearing header are refused and nothing is written",
          holds:
            !refusedCapture.ok &&
            refusedCapture.error.code === "keystore_unavailable" &&
            !refusedRun.ok &&
            w.head.seq === seq &&
            (await r.all(runOf(w))).length === seq,
        },
      ];
    },
  },
  {
    id: "sends-a-blob-until-a-commit-confirms-it",
    requirements: ["REQ-RUN-219", "REQ-RUN-218", "REQ-RUN-207"],
    async run(open) {
      const r = await contentRig(open);
      const w = await r.run();
      const x = await w.content.capture({
        bytes: utf8("conformance fixture blob x"),
        mediaType: "text/plain",
      });
      const xr = (x.ok ? x.value.ref : undefined) as ContentRef;
      r.arm(0);
      const failed = await w.tryAppend([attach(xr)]);
      r.arm(-1);
      const refusedGroup = await w.tryAppend([attach(xr), draft(INTENT, {})]);
      const kept = await w.tryAppend([attach(xr)]);
      const sentAfter = r.sent.length;
      const again = await w.content.capture({
        bytes: utf8("conformance fixture blob x"),
        mediaType: "text/plain",
      });
      const deduped = await w.tryAppend([attach(again.ok ? again.value.ref : undefined)]);
      const y = await w.content.capture({
        bytes: utf8("conformance fixture blob y, never appended"),
        mediaType: "text/plain",
      });
      const other = createLedger(
        { leaseMs: LEASE },
        {
          store: r.store,
          registry: registry(),
          timers: fixtureTime().timers,
          host: host(2),
          keystore: r.keystore,
        },
      );
      const taken = await other.acquire(w.run, PRODUCERS, {
        force: { operator: "operator-1" },
      } as never);
      const w2 = taken.ok ? taken.value.writer : w;
      // The old writer's staged blob never reached the store: a reference to it is refused, not committed dangling.
      const sentAtTakeover = r.sent.length;
      const dangling = await w2.tryAppend([attach(y.ok ? y.value.ref : undefined)]);
      const danglingSent = r.sent.length - sentAtTakeover;
      const x2 = await w2.content.capture({
        bytes: utf8("conformance fixture blob x"),
        mediaType: "text/plain",
      });
      const y2 = await w2.content.capture({
        bytes: utf8("conformance fixture blob y, never appended"),
        mediaType: "text/plain",
      });
      const after = await w2.tryAppend([
        attach(x2.ok ? x2.value.ref : undefined),
        attach(y2.ok ? y2.value.ref : undefined),
      ]);
      const segments = [
        '{"system":"conformance fixture prompt"}',
        '{"user":"conformance fixture question"}',
        '{"assistant":"conformance fixture answer"}',
      ].map(utf8);
      const m = await w2.content.request(segments);
      const mref = (m.ok ? m.value.ref : undefined) as ContentRef;
      const sent = await w2.tryAppend([attach(mref)]);
      const rebuilt = await other.reader.request(mref);
      const whole = utf8(segments.map((b) => new TextDecoder().decode(b)).join(""));
      const manifest = await other.reader.content(mref);
      const chunks =
        manifest.state === "ok"
          ? (
              JSON.parse(new TextDecoder().decode(manifest.bytes)) as {
                chunks: { digest: string }[];
              }
            ).chunks
          : [];
      return [
        {
          name: "a failed group's blob is discarded with it and sent again with the next group",
          holds:
            code(failed) === "unavailable" &&
            code(refusedGroup) === "envelope_invalid" &&
            kept.ok &&
            r.sent.filter((b) => b.includes(xr.digest)).length === 2 &&
            (await r.store.blob(xr.digest)) !== undefined,
        },
        {
          name: "a blob a committed append confirmed is not sent again",
          holds:
            again.ok &&
            again.value.ref.digest === xr.digest &&
            deduped.ok &&
            r.sent[sentAfter]?.length === 0,
        },
        {
          name: "a writer that takes over starts from the committed set: it skips a committed blob and sends one only staged before",
          holds:
            taken.ok && after.ok && r.sent.at(-2)?.join() === (y2.ok ? y2.value.ref.digest : ""),
        },
        {
          name: "after a takeover no record names a blob committed by no one: a reference to one only the old writer staged is refused",
          holds: code(dangling) === "ref_unresolved" && danglingSent === 0,
        },
        {
          name: "a request is chunks plus a manifest in the conversation scope, committed together, and rebuilds byte for byte",
          holds:
            sent.ok &&
            r.sent.at(-1)?.length === 4 &&
            rebuilt.ok &&
            same(rebuilt.value, whole) &&
            chunks.length === 3 &&
            mref.erasureScope ===
              conversationScope(r.store.scope, HEADER.conversation).erasureScope,
        },
      ];
    },
  },
  {
    id: "erases-a-scope-by-its-keys-and-ciphertext",
    requirements: ["REQ-RUN-222", "REQ-RUN-207", "REQ-RUN-214"],
    async run(open) {
      const r = await contentRig(open);
      const capture = async (w: LedgerWriter, t: string) => {
        const c = await w.content.capture({ bytes: utf8(t), mediaType: "text/plain" });
        if (!c.ok) {
          throw new Error(`capture refused: ${c.error.code}`);
        }
        return c.value.ref;
      };
      const w = await r.run();
      const kept = await r.run({
        conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a6c",
      } as Partial<RunHeader>);
      const x = await capture(w, "conformance fixture blob to erase");
      const k = await capture(kept, "conformance fixture blob to keep");
      await w.append([attach(x), draft("ledger.run.completed", COMPLETED)]);
      await kept.append([attach(k)]);
      const erased = await createGovernance(r.ledger, {
        keystore: r.keystore,
        erasureBody: (receipt: { scope: unknown; epoch: number }, record) =>
          ok({
            ...receipt,
            ...record,
            counts: { keys: 1 },
            state: "complete",
            escrowPending: false,
            kekEpoch: 2,
            completion: "complete",
            receipt: H("7"),
            ratchet: { from: 1, to: 2, liveKeys: 0 },
            residuals: [],
          } as unknown as ErasureAppliedBody),
      }).erase({
        scope: conversationScope(r.store.scope, HEADER.conversation),
        reason: "user_request",
        by: "p-1",
        rootExclusion: { observed: true, evidence: [] } as never,
      });
      const sys = systemStream(r.store.scope);
      const system = await r.all(sys);
      return [
        {
          name: "erase destroys the scope's keys and deletes its ciphertext in the commit of ledger.erasure.applied on the system stream",
          holds:
            erased.ok &&
            erased.value.kind === "erased" &&
            (await r.store.blob(x.digest)) === undefined &&
            system.at(-1)?.kind === "ledger.erasure.applied",
        },
        {
          name: "every reference of the erased scope reads erased, and another scope's content still opens",
          holds:
            (await r.ledger.reader.content(x)).state === "erased" &&
            (await r.ledger.reader.content(k)).state === "ok",
        },
        {
          name: "the run's chain and the system stream's chain still verify",
          holds:
            (await r.ledger.verify(runOf(w))).kind === "verified" &&
            (await r.ledger.verify(sys)).kind === "verified",
        },
      ];
    },
  },
];

/** Runs `cases` against fresh stores from `open`; a case that throws fails with one check. */
export async function ledgerConformance(
  open: OpenStore,
  cases: readonly StoreCase[] = STORE_CASES,
): Promise<readonly StoreCaseResult[]> {
  const out: StoreCaseResult[] = [];
  for (const c of cases) {
    const checks = await c.run(open).catch(() => [{ name: "the case ran", holds: false }]);
    out.push({ ...c, checks, holds: checks.length > 0 && checks.every((x) => x.holds) });
  }
  return out;
}
