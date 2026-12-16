// T72's checker fixture (SD-186; ADR-244). `cleanStore(store)` writes a small, valid ledger into a
// fresh store through the real ledger: a closed run with captured content and a terminal event, an
// open run with a plan (its structural blob committed with the header; ADR-402), an intent and a
// redacted capture, and the redaction on the system stream. Each entry
// of `CORRUPTIONS` seeds exactly one violation of one invariant into what a delegate of that store
// reads back, re-chaining the records it changes so that no other invariant moves. Synthetic values only.
import type { ContentRef, EventEnvelope, KindSpec, StreamRef } from "@heniochos/contracts";
import { err, refusal } from "@heniochos/contracts";
import type { EventDraft, RunHeader } from "@heniochos/contracts/run";
import {
  type LedgerInvariantId,
  type LedgerWriter,
  type StoreAdapter,
  bytesDigest,
  chainHash,
  createGovernance,
  createLedger,
  fixtureTime,
  loadKindRegistry,
  systemStream,
  testKeystore,
} from "@heniochos/ledger";
import { CONVERSATION, H, extension } from "./drafts.fixture.js";

const NOTE = "_fixture.note.recorded";
const INTENT = "_fixture.effect.intended";
const ATTACHED = "_fixture.content.attached";
export const CHECKER_REGISTRY = loadKindRegistry({
  extensions: [
    extension(NOTE, { contentSlots: [] }),
    extension(INTENT, { contentSlots: [], intent: true }),
    extension(ATTACHED, { contentSlots: ["content"] }),
  ] as KindSpec[],
});
const PRODUCERS = [{ part: "_fixture" }];
const header = (conversation: string, plan?: RunHeader["plan"]) =>
  ({
    conversation,
    principal: "unknown",
    participantClass: "native",
    ...(plan ? { plan } : {}),
    start: "started",
  }) as RunHeader;
const draft = (kind: string, payload: unknown) =>
  ({ kind, schema: { id: "heniochos/fixture/checker@1", digest: H("a") }, payload }) as EventDraft;
const COMPLETED = {
  kind: "completed",
  reason: "answered",
  cause: "subject",
  verification: { required: false, status: "not-run" },
};
const utf8 = (t: string) => new TextEncoder().encode(t);

/** What the clean store holds, for the corruptions to aim at. */
export interface CheckerFacts {
  readonly closed: StreamRef;
  readonly open: StreamRef;
  /** The closed run's captured blob, which no removal covers. */
  readonly captured: string;
  /** The open run's structural plan blob. */
  readonly plan: string;
}

/** Writes the clean fixture ledger into `store`. */
export async function cleanStore(store: StoreAdapter): Promise<CheckerFacts> {
  const keystore = testKeystore();
  const ledger = createLedger(
    {},
    { store, registry: CHECKER_REGISTRY, keystore, timers: fixtureTime().timers },
  );
  const text = utf8('{"plan":"checker fixture"}');
  const plan = {
    planDigest: H("f"),
    definitionDigest: "sdk-built",
    identified: false,
    plan: {
      digest: await bytesDigest(text),
      digestDomain: "structural@1",
      byteLength: text.length,
    },
    bindings: {},
  } as RunHeader["plan"];
  const run = async (conversation: string, planned = false): Promise<LedgerWriter> => {
    const w = await ledger.createRun(
      header(conversation, planned ? plan : undefined),
      PRODUCERS,
      undefined,
      undefined,
      planned ? { plan: text } : {},
    );
    if (!w.ok) {
      throw new Error(`createRun refused: ${w.error.code}`);
    }
    return w.value;
  };
  const capture = async (w: LedgerWriter, t: string) => {
    const c = await w.content.capture({ bytes: utf8(t), mediaType: "text/plain" });
    if (!c.ok) {
      throw new Error(`capture refused: ${c.error.code}`);
    }
    return c.value.ref as ContentRef;
  };
  const closed = await run(CONVERSATION);
  const x = await capture(closed, "checker fixture capture, kept");
  await closed.append([draft(NOTE, { n: 1 })]);
  await closed.append([draft(ATTACHED, { content: x })]);
  await closed.append([draft(NOTE, { n: 2 }), draft("ledger.run.completed", COMPLETED)]);
  const open = await run("0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a6c", true);
  const y = await capture(open, "checker fixture capture, redacted");
  await open.append([draft(INTENT, { correlationId: "c-1" })]);
  const attached = await open.append([draft(ATTACHED, { content: y })]);
  const redacted = await createGovernance(ledger, {
    keystore,
    erasureBody: () => err(refusal("unused", "the fixture erases nothing")),
  }).redact({
    target: { run: open.run, seq: attached.last, hash: attached.head.hash },
    ref: y,
    rule: "fixture/redaction",
    by: "p-1",
    redactor: { redact: () => ({ bytes: utf8("[redacted by the fixture]"), losses: [] }) } as never,
  });
  if (!redacted.ok) {
    throw new Error(`redaction refused: ${redacted.error.code}`);
  }
  return {
    closed: { kind: "run", ref: closed.run } as StreamRef,
    open: { kind: "run", ref: open.run } as StreamRef,
    captured: x.digest,
    plan: plan?.plan.digest as string,
  };
}

const key = (s: StreamRef) => JSON.stringify(s);
/** A store that forwards every call to `s` but those `over` replaces (a SQLite store's methods are bound, never spread). */
const delegate = (s: StoreAdapter, over: Partial<StoreAdapter>): StoreAdapter => ({
  scope: s.scope,
  describe: () => s.describe(),
  state: (x) => s.state(x),
  read: (x, range) => s.read(x, range),
  streams: () => s.streams(),
  intent: (x, k) => s.intent(x, k),
  blob: (d) => s.blob(d),
  commit: (req) => s.commit(req),
  raiseFence: (x, expected) => s.raiseFence(x, expected),
  now: () => s.now(),
  keep: (x, request) => s.keep(x, request),
  leases: () => s.leases(),
  maintenance: () => s.maintenance(),
  ...over,
});
/** The records re-chained from their first one's `previous` on: each `previous` and `hash` recomputed. */
async function rechain(records: readonly EventEnvelope[]): Promise<EventEnvelope[]> {
  const out: EventEnvelope[] = [];
  let prev = records[0]?.previous;
  for (const e of records) {
    const linked = { ...e, previous: prev } as EventEnvelope;
    const h = await chainHash(prev as EventEnvelope["previous"], linked);
    if (!h.ok) {
      throw new Error("rechain refused");
    }
    out.push({ ...linked, hash: h.value } as EventEnvelope);
    prev = h.value;
  }
  return out;
}
async function read(store: StoreAdapter, s: StreamRef): Promise<EventEnvelope[]> {
  const out: EventEnvelope[] = [];
  for await (const e of store.read(s)) {
    out.push(e);
  }
  return out;
}
/** A delegate of `store` that reads `stream` as `edit` makes it, with the stream's head moved to match. */
async function reading(
  store: StoreAdapter,
  stream: StreamRef,
  edit: (records: EventEnvelope[]) => EventEnvelope[] | Promise<EventEnvelope[]>,
  over: Partial<StoreAdapter> = {},
): Promise<StoreAdapter> {
  const records = await edit(await read(store, stream));
  const last = records.at(-1) as EventEnvelope;
  return delegate(store, {
    async *read(s, range) {
      yield* key(s) === key(stream) ? records : store.read(s, range);
    },
    async state(s) {
      const st = await store.state(s);
      return key(s) === key(stream)
        ? { ...st, head: { kind: "committed", seq: last.seq, hash: last.hash } as never }
        : st;
    },
    ...over,
  });
}
/** A record appended after `records`' last, as its next position in a commit of its own, then re-chained. */
const appended = async (records: EventEnvelope[], e: Partial<EventEnvelope>) => {
  const last = records.at(-1) as EventEnvelope;
  return [
    ...records.slice(0, -1),
    ...(await rechain([last, { ...last, ...e, seq: last.seq + 1, commit: "c-seeded" } as never])),
  ];
};
const changed = async (records: EventEnvelope[], seq: number, e: Partial<EventEnvelope>) => [
  ...records.slice(0, seq - 1),
  ...(await rechain([{ ...records[seq - 1], ...e } as EventEnvelope, ...records.slice(seq)])),
];

/** One seeded corruption per invariant (ADR-244): each makes exactly one violation of `invariant`. */
export const CORRUPTIONS: readonly {
  readonly invariant: LedgerInvariantId;
  seed(store: StoreAdapter, facts: CheckerFacts): Promise<StoreAdapter>;
}[] = [
  {
    invariant: "positions-dense",
    seed: (s, f) => reading(s, f.closed, (r) => r.filter((e) => e.seq !== 3)),
  },
  {
    invariant: "chain-links",
    seed: (s, f) =>
      reading(s, f.closed, (r) => r.map((e) => (e.seq === 3 ? { ...e, payload: { n: 9 } } : e))),
  },
  {
    invariant: "record-on-its-stream",
    seed: (s, f) => reading(s, f.closed, (r) => changed(r, 3, { stream: f.open as never })),
  },
  {
    invariant: "header-order",
    seed: (s, f) => reading(s, f.closed, (r) => changed(r, 2, { kind: NOTE })),
  },
  {
    invariant: "terminal-last",
    seed: (s, f) =>
      reading(s, f.closed, (r) => appended(r, { kind: NOTE, payload: { n: 3 } as never })),
  },
  {
    invariant: "intent-unique",
    seed: (s, f) =>
      reading(s, f.open, (r) => appended(r, r.find((e) => e.kind === INTENT) as EventEnvelope)),
  },
  {
    invariant: "maintenance-on-system-stream",
    seed: async (s, f) => {
      const redaction = (await read(s, systemStream(s.scope))).at(-1) as EventEnvelope;
      return reading(s, f.open, (r) =>
        appended(r, { ...redaction, stream: f.open as never, causes: [] }),
      );
    },
  },
  {
    invariant: "metadata-only",
    seed: (s, f) =>
      reading(s, f.closed, (r) =>
        changed(r, 2, { payload: { ...(r[1]?.payload as object), command: "seeded" } as never }),
      ),
  },
  {
    invariant: "content-resolves",
    seed: async (s, f) =>
      delegate(s, { blob: async (d) => (d === f.captured ? undefined : s.blob(d)) }),
  },
  {
    invariant: "plan-resolves",
    seed: async (s, f) =>
      delegate(s, { blob: async (d) => (d === f.plan ? undefined : s.blob(d)) }),
  },
];
