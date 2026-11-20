/**
 * The projection runner (SD-069, SD-187; ADR-156, ADR-158; spec §5.1, §2.6; R2 §6.2; REQ-RUN-109,
 * REQ-RUN-240, REQ-RUN-242). A projector keeps one projection's rows from the run ledger:
 * - **Facts from the ledger only.** A feed or a commit wake-up only says that a run has moved; the
 *   projector reads the run's committed events after its cursor through the `LedgerReader` and
 *   applies them in position order. Redelivered, reordered or made-up feed items change nothing, and
 *   no part or participant writes a row: the projector has no method that takes one.
 * - **Per-run cursors and idempotent upserts.** The store moves a run's cursor and its changed rows
 *   in one step, each row keyed by (run, key) with the position that changed it, and ignores a step
 *   at or below the run's cursor. It is the one idempotency authority for every projector writing it.
 * - **Rebuild, never migrate.** A projection whose stored schema version differs is refused until
 *   rebuilt; `assertRebuildEqualsIncremental` checks the maintained rows against a rebuild from empty.
 * - **Cursors name their store (T71; REQ-PLAT-306).** A projection's cursors are bound to the
 *   `StoreScope` they were read from. Over another store, a restored one included, the projector
 *   refuses `store_changed` until `rebuild` resyncs it from empty under the new store.
 * The memory store is here; the SQLite store is `@heniochos/ledger/sqlite`'s.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventSeq,
  type JsonValue,
  RefusedError,
  type RunRef,
  type StoreScope,
  canonicalize,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import {
  type LedgerReader,
  type Projection,
  type ProjectionCursor,
  type ProjectionDeclaration,
  projectEvent,
} from "@heniochos/contracts/run";

const PART = "ledger";
/** One stored row: its run, its key within the run, the position that last changed it, and the row. */
export interface StoredRow<Row = JsonValue> {
  readonly run: string;
  readonly key: string;
  readonly seq: number;
  readonly row: Row;
}
/** A projection's rows and per-run cursors. Rows are stored as canonical JSON, so every store reads them back alike. */
export interface ProjectionStore {
  /** The schema version the projection's rows were written under, or `undefined` when it has none. */
  schema(projection: string): Promise<number | undefined>;
  /** The last position of `run` applied; 0 before any. */
  cursor(projection: string, run: string): Promise<number>;
  /** The projection's rows, of one run or of all, ordered by run and key. */
  rows(projection: string, run?: string): Promise<readonly StoredRow[]>;
  /** One atomic step: when `seq` is above the run's cursor, upserts each row with `seq` as its applied position and moves the cursor to `seq`; otherwise changes nothing and returns false. */
  apply(
    projection: string,
    schemaVersion: number,
    run: string,
    seq: number,
    rows: readonly { readonly key: string; readonly row: JsonValue }[],
  ): Promise<boolean>;
  /** Drops the projection's rows and cursors and records `schemaVersion`: where a rebuild starts. */
  clear(projection: string, schemaVersion: number): Promise<void>;
  /** The store the projection's cursors were read from, or `undefined` before its first catch-up. */
  bound(projection: string): Promise<string | undefined>;
  bind(projection: string, store: string): Promise<void>;
}
/** A feed of committed events, possibly across runs, redelivered or out of order; to a projector each item is a wake-up. */
export type ProjectionFeed = AsyncIterable<EventEnvelope> | Iterable<EventEnvelope>;
export interface ProjectorDeps {
  readonly reader: LedgerReader;
  readonly store: ProjectionStore;
}
/** One projection kept from the ledger. It reads and drives; it takes no row and no fact from its caller. */
export interface Projector<Row extends JsonValue> {
  readonly projection: Projection<Row>;
  readonly declaration: ProjectionDeclaration;
  /** Applies `run`'s committed events after its cursor, up to `until` (default: its head), in position order. */
  catchUp(
    run: RunRef,
    options?: CallOptions & { readonly until?: number },
  ): Promise<ProjectionCursor>;
  /** Takes each item as a wake-up for its run, up to its position; the facts are read from the ledger, never from the item. */
  consume(feed: ProjectionFeed, options?: CallOptions): Promise<void>;
  /** Catches up each run a commit wakes, after the commit returns; returns the unsubscribe function. */
  follow(ledger: {
    onCommit(listener: (wake: { readonly stream: EventEnvelope["stream"] }) => void): () => void;
  }): () => void;
  /** Resolves once every catch-up started so far has settled. */
  idle(): Promise<void>;
  cursor(run: RunRef): Promise<ProjectionCursor>;
  row(run: RunRef, key?: string): Promise<Row | undefined>;
  rows(run?: RunRef): Promise<readonly StoredRow<Row>[]>;
  /** Drops every row and cursor, binds the cursors to the reader's store, then catches each of `runs` up from position 0. */
  rebuild(runs: readonly RunRef[], options?: CallOptions): Promise<void>;
}

const encode = (row: JsonValue): string => unwrap(canonicalize(row), PART);
/** A store's identity as a cursor binding: its deployment, tenant, StoreId and epoch. */
const storeKey = (s: StoreScope): string =>
  JSON.stringify([s.deployment, s.tenant, s.store, s.storeEpoch]);
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byRunKey = (a: StoredRow, b: StoredRow) =>
  a.run === b.run ? order(a.key, b.key) : a.run < b.run ? -1 : 1;

/** The in-process projection store. */
export function createMemoryProjectionStore(): ProjectionStore {
  const schemas = new Map<string, number>();
  const stores = new Map<string, string>();
  const cursors = new Map<string, Map<string, number>>();
  const tables = new Map<
    string,
    Map<string, { run: string; key: string; seq: number; text: string }>
  >();
  const at = <V>(m: Map<string, Map<string, V>>, p: string) => {
    const table = m.get(p) ?? new Map<string, V>();
    m.set(p, table);
    return table;
  };
  return {
    schema: async (p) => schemas.get(p),
    cursor: async (p, run) => cursors.get(p)?.get(run) ?? 0,
    bound: async (p) => stores.get(p),
    bind: async (p, store) => void stores.set(p, store),
    rows: async (p, run) =>
      [...(tables.get(p)?.values() ?? [])]
        .filter((r) => run === undefined || r.run === run)
        .map((r) => ({ run: r.run, key: r.key, seq: r.seq, row: JSON.parse(r.text) as JsonValue }))
        .sort(byRunKey),
    async apply(p, version, run, seq, rows) {
      if (seq <= (cursors.get(p)?.get(run) ?? 0)) {
        return false;
      }
      const texts = rows.map((r) => ({ key: r.key, text: encode(r.row) }));
      const table = at(tables, p);
      for (const r of texts) {
        table.set(JSON.stringify([run, r.key]), { run, key: r.key, seq, text: r.text });
      }
      at(cursors, p).set(run, seq);
      schemas.set(p, version);
      return true;
    },
    async clear(p, version) {
      tables.delete(p);
      cursors.delete(p);
      schemas.set(p, version);
    },
  };
}

/** A projector of `projection` over `deps.reader`, keeping its rows in `deps.store`. */
export function createProjector<Row extends JsonValue>(
  projection: Projection<Row>,
  deps: ProjectorDeps,
): Projector<Row> {
  const { reader, store } = deps;
  const { id, schemaVersion } = projection.declaration;
  const queues = new Map<string, Promise<unknown>>();
  const applied = new Map<string, number>();
  const cursorOf = (run: RunRef, seq: number) => ({ projection: id, run, seq }) as ProjectionCursor;
  // One catch-up at a time per run, so a run's events are applied in order by this projector.
  const serial = <T>(run: string, f: () => Promise<T>): Promise<T> => {
    const next = (queues.get(run) ?? Promise.resolve()).then(f, f);
    queues.set(
      run,
      next.catch(() => undefined),
    );
    return next;
  };

  async function pass(
    run: RunRef,
    until: number | undefined,
    options: CallOptions,
  ): Promise<ProjectionCursor> {
    const stored = await store.schema(id);
    if (stored !== undefined && stored !== schemaVersion) {
      throw new RefusedError(
        PART,
        refusal(
          "projection_rebuild_required",
          `${id}'s rows were written under schema version ${stored}, and a schema change is a rebuild, never a migration of rows`,
          ["schemaVersion"],
        ),
      );
    }
    const here = storeKey(reader.scope);
    const bound = await store.bound(id);
    if (bound === undefined) {
      await store.bind(id, here);
    } else if (bound !== here) {
      throw new RefusedError(
        PART,
        refusal(
          "store_changed",
          `${id}'s cursors were read from another store; rebuild it to resync before replay`,
          ["store"],
        ),
      );
    }
    let cursor = await store.cursor(id, run.run);
    const rows = new Map((await store.rows(id, run.run)).map((r) => [r.key, r.row as Row]));
    let last = cursor;
    for await (const e of reader.events(run, {
      after: cursor as EventSeq,
      ...(until === undefined ? {} : { until: until as EventSeq }),
      ...(options.signal ? { signal: options.signal } : {}),
    })) {
      last = e.seq;
      const out = projectEvent(projection, e, (key) => rows.get(key));
      if (!out) {
        continue;
      }
      if (await store.apply(id, schemaVersion, run.run, e.seq, [out])) {
        rows.set(out.key, out.row);
      }
      // Another projector of the same store applied this position first: its rows stand.
      else {
        for (const r of await store.rows(id, run.run)) {
          rows.set(r.key, r.row as Row);
        }
      }
      cursor = e.seq;
    }
    // Events that changed no row still move the cursor, so they are not read again.
    if (last > cursor && (await store.apply(id, schemaVersion, run.run, last, []))) {
      cursor = last;
    }
    cursor = Math.max(cursor, await store.cursor(id, run.run));
    applied.set(run.run, Math.max(applied.get(run.run) ?? 0, cursor));
    return cursorOf(run, cursor);
  }

  const self: Projector<Row> = {
    projection,
    declaration: projection.declaration,
    catchUp: (run, options = {}) => serial(run.run, () => pass(run, options.until, options)),
    async consume(feed, options = {}) {
      for await (const e of feed) {
        options.signal?.throwIfAborted();
        if (
          e?.stream?.kind !== "run" ||
          !Number.isSafeInteger(e.seq) ||
          e.seq <= (applied.get(e.stream.ref.run) ?? 0)
        ) {
          continue;
        }
        await self.catchUp(e.stream.ref, { ...options, until: e.seq });
      }
    },
    follow: (ledger) =>
      ledger.onCommit(
        (wake) =>
          void (wake.stream.kind === "run"
            ? self.catchUp(wake.stream.ref).catch(() => undefined)
            : undefined),
      ),
    idle: async () => void (await Promise.all(queues.values())),
    cursor: async (run) => cursorOf(run, await store.cursor(id, run.run)),
    row: async (run, key = "") =>
      (await store.rows(id, run.run)).find((r) => r.key === key)?.row as Row | undefined,
    rows: async (run) => (await store.rows(id, run?.run)) as readonly StoredRow<Row>[],
    async rebuild(runs, options = {}) {
      await store.clear(id, schemaVersion);
      await store.bind(id, storeKey(reader.scope));
      applied.clear();
      for (const run of runs) {
        await self.catchUp(run, options);
      }
    },
  };
  return self;
}

/**
 * REQ-RUN-242's check: catches `incremental` up on each of `runs`, rebuilds the same projection from
 * empty into a fresh memory store, and throws `ledger/rebuild_mismatch` at the first row whose value
 * or applied position differs. Returns the counts it compared.
 */
export async function assertRebuildEqualsIncremental<Row extends JsonValue>(
  incremental: Projector<Row>,
  runs: readonly RunRef[],
  reader: LedgerReader,
): Promise<{ readonly runs: number; readonly rows: number }> {
  const fresh = createProjector(incremental.projection, {
    reader,
    store: createMemoryProjectionStore(),
  });
  await fresh.rebuild(runs);
  let rows = 0;
  for (const run of runs) {
    await incremental.catchUp(run);
    const text = (r: StoredRow<Row>) => `${r.key} ${r.seq} ${encode(r.row)}`;
    const [a, b] = [(await incremental.rows(run)).map(text), (await fresh.rows(run)).map(text)];
    const at = a.findIndex((x, i) => x !== b[i]);
    if (at >= 0 || a.length !== b.length) {
      throw new RefusedError(
        PART,
        refusal(
          "rebuild_mismatch",
          `${incremental.declaration.id}'s maintained rows of run ${run.run} differ from a rebuild from empty`,
          ["rows", run.run, at >= 0 ? at : Math.min(a.length, b.length)],
        ),
      );
    }
    rows += a.length;
  }
  return { runs: runs.length, rows };
}

/** Each run's committed events, interleaved across `runs` one event at a time: the source feed a projector or the fault wrapper takes. */
export async function* ledgerFeed(
  reader: LedgerReader,
  runs: readonly RunRef[],
  options: CallOptions = {},
): AsyncGenerator<EventEnvelope> {
  const lists: EventEnvelope[][] = [];
  for (const run of runs) {
    const list: EventEnvelope[] = [];
    for await (const e of reader.events(run, options.signal ? { signal: options.signal } : {})) {
      list.push(e);
    }
    lists.push(list);
  }
  for (let i = 0; lists.some((l) => i < l.length); i += 1) {
    for (const l of lists) {
      if (i < l.length) {
        yield l[i] as EventEnvelope;
      }
    }
  }
}

/** The faults the wrapper injects, as a test or a leg asks: extra deliveries per source item, and reversal within windows. */
export interface FeedFaults {
  /** Extra deliveries of the source item at `index` (default 0). An item of an at-most-once effect is never redelivered. */
  readonly redeliver?: (event: EventEnvelope, index: number) => number;
  /** Items are delivered in windows of this many, each window reversed (default 1: in order). */
  readonly reorderWindow?: number;
}

/**
 * The redelivery and reorder wrapper over a projection feed (SD-187; INJ-01a): it delivers `feed`
 * with `faults` injected, and honours T28's delivery table as each effect's intent recorded it. An
 * event of an effect whose recorded plan is `at-most-once` (`compensable`, `irreversible`) is
 * delivered once only, so the wrapper never injects a redelivery the delivery table rules out.
 */
export async function* perturbFeed(
  feed: ProjectionFeed,
  faults: FeedFaults = {},
): AsyncGenerator<EventEnvelope> {
  const window = Math.max(1, Math.floor(faults.reorderWindow ?? 1));
  const atMostOnce = new Set<string>();
  let buffer: EventEnvelope[] = [];
  let index = 0;
  for await (const e of feed) {
    const run = e.stream.kind === "run" ? e.stream.ref.run : "";
    const effect = (e.scope as { readonly effect?: number } | undefined)?.effect;
    const plan = (
      e.payload as
        { readonly delivery?: { readonly recovery?: { readonly delivery?: string } } } | undefined
    )?.delivery?.recovery?.delivery;
    if (e.kind === "effects.effect.intended" && plan === "at-most-once") {
      atMostOnce.add(`${run}#${effect}`);
    }
    const once = effect !== undefined && atMostOnce.has(`${run}#${effect}`);
    // At most 64 extra deliveries, and a non-number asks for none: the wrapper never drops an item.
    const asked = Math.floor(Number(faults.redeliver?.(e, index) ?? 0));
    const extra = once || !Number.isFinite(asked) ? 0 : Math.min(64, Math.max(0, asked));
    index += 1;
    for (let i = 0; i <= extra; i += 1) {
      buffer.push(e);
    }
    while (buffer.length >= window) {
      yield* buffer.slice(0, window).reverse();
      buffer = buffer.slice(window);
    }
  }
  yield* buffer.reverse();
}
