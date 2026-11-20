/**
 * The store adapter (SD-057; ADR-111; REQ-ARCH-902, REQ-ARCH-903; R2 §3.3 and §3.5; X3 §5.1): what a
 * backend gives the ledger, independent of any database. One adapter holds the streams of one
 * `StoreScope` (spec §2.6, D1): run streams, the control streams and the per-subject recovery
 * streams. It keeps the records the ledger built and never interprets them. The ledger validates,
 * positions and chains every group, and the adapter commits a transaction across any streams of its
 * scope under a compare-and-set on each stream's (fence, expected head), writing all of it or
 * nothing. There is no update or delete of a record: a committed record is never rewritten. Only
 * ciphertext is deleted, in the commit of the system-stream record that erases or redacts it (SD-071). A run's lease is
 * kept on its row beside the stream's writer fence (SD-061), and the store's maintenance fence on the
 * store's own record: the two fences never share a record (spec D.3).
 */
import {
  type Digest,
  type EventEnvelope,
  type Head,
  type StoreScope,
  type StreamRef,
  digest,
  unwrap,
} from "@heniochos/contracts";
import type { LeaseHolder, StoreDescriptor } from "@heniochos/contracts/run";

/** A run's lease as its row holds it (R3 §5.2): its holder, and its expiry in milliseconds on the store's clock. */
export interface LeaseRecord {
  readonly holder: LeaseHolder;
  readonly expiresAt: number;
  readonly released: boolean;
}
/** A stream's committed state. A stream nothing has committed to is empty, at fence 1. */
export interface StreamState {
  readonly head: Head;
  readonly fence: number;
  /** A run stream's terminal event, once it has one; the stream then takes no later record. */
  readonly terminal?: { readonly seq: number; readonly hash: Digest };
  /** A run stream's lease, from its header commit on. */
  readonly lease?: LeaseRecord;
}
/**
 * A write's new lease (a run's header, or a takeover raising the fence from `from` to the write's
 * fence), by compare-and-set: the stored fence must be `from` and the stored lease `expected`
 * (`null`: none), unless `force` compares the fence alone. The expiry is the store's clock plus `leaseMs`.
 */
export interface LeaseWrite {
  readonly holder: LeaseHolder;
  readonly leaseMs: number;
  readonly from: number;
  readonly expected: LeaseRecord | null;
  readonly force?: boolean;
}
/** A lease kept by its holder: renewed for `leaseMs`, or released. Conditional on the fence and the holder instance; never an event. */
export type LeaseKeep = { readonly fence: number; readonly instance: string } & (
  { readonly leaseMs: number } | { readonly release: true }
);
export type KeepOutcome =
  | { readonly kind: "kept"; readonly lease: LeaseRecord }
  | { readonly kind: "superseded"; readonly current: number }
  | { readonly kind: "refused"; readonly code: string };
/** The store-maintenance fence (X3 §5.1): its generation, and whether writers are fenced out. */
export interface MaintenanceState {
  readonly generation: number;
  readonly fenced: boolean;
}
/**
 * A numbered, forward-only store schema step (REQ-ARCH-814; R2 §7.5): the version it moves the store
 * to, the minimum writer and reader versions it declares, and its change, which only its backend reads.
 */
export interface StoreMigration {
  readonly version: number;
  readonly minWriter: number;
  readonly minReader: number;
  readonly change: string;
}
/** A store's schema versions: its own, the minimums it admits, and the version this store code writes. */
export interface StoreVersions {
  readonly schema: number;
  readonly minWriter: number;
  readonly minReader: number;
  readonly writer: number;
}
/** One stream's part of a transaction: its records, positioned and chained after `expected`. */
export interface StreamWrite {
  readonly stream: StreamRef;
  /** The writer fence the group was appended under. */
  readonly fence: number;
  /** The head the records were positioned after. */
  readonly expected: Head;
  readonly records: readonly EventEnvelope[];
  /** Each intent record's uniqueness key (its kind and correlation id), by record index. */
  readonly intents: readonly { readonly index: number; readonly key: string }[];
  /** True when the last record is the run's terminal event. */
  readonly closes: boolean;
  readonly lease?: LeaseWrite;
}
/** Captured bytes committed with the records that reference them (REQ-RUN-203). */
export interface BlobWrite {
  readonly digest: string;
  readonly bytes: Uint8Array;
}
export interface CommitRequest {
  readonly commit: string;
  readonly writes: readonly StreamWrite[];
  readonly blobs: readonly BlobWrite[];
  /**
   * The maintenance fence this request holds or moves: taking it (the next generation, fenced),
   * holding it, or releasing it. A request without it is refused `store_maintenance` while the store is fenced.
   */
  readonly maintenance?: MaintenanceState;
  /** A schema step, committed with the records; one that raises a minimum needs the held maintenance fence. */
  readonly migration?: StoreMigration;
  /** Blob digests deleted in the same transaction: an erasure's or a redaction's ciphertext (SD-071). An absent blob is no failure. */
  readonly erase?: readonly string[];
}
/** A transaction's outcome. Every outcome but `committed` wrote nothing; `index` names the refused write. */
export type CommitOutcome =
  | { readonly kind: "committed"; readonly heads: readonly Head[] }
  | { readonly kind: "superseded"; readonly index: number; readonly current: number }
  | { readonly kind: "conflict"; readonly index: number; readonly actual: Head }
  | { readonly kind: "closed"; readonly index: number; readonly terminal: number }
  | { readonly kind: "intent_duplicate"; readonly index: number; readonly record: number }
  | { readonly kind: "lease_changed"; readonly index: number }
  /** The store refused the request as a whole: `store_maintenance`, `writer_below_minimum`, `maintenance_changed`, or a migration's refusal. */
  | { readonly kind: "refused"; readonly code: string }
  | { readonly kind: "unavailable"; readonly cause: string };

export interface StoreAdapter {
  readonly scope: StoreScope;
  /** The store's descriptor, with the capabilities it actually provides (X3 §5.1). */
  describe(): StoreDescriptor;
  state(stream: StreamRef): Promise<StreamState>;
  /** Committed records after `after` and up to `until`, in position order. */
  read(
    stream: StreamRef,
    range?: { readonly after?: number; readonly until?: number },
  ): AsyncIterable<EventEnvelope>;
  /** Every stream the store holds, as each was first written. */
  streams(): Promise<readonly StreamRef[]>;
  /** The committed record holding an intent key on `stream`. */
  intent(stream: StreamRef, key: string): Promise<EventEnvelope | undefined>;
  blob(digest: string): Promise<Uint8Array | undefined>;
  /**
   * One transaction. A store fenced for maintenance refuses a request that does not hold the fence.
   * For each write, in order: a stream fence above the write's is `superseded`; a closed stream is
   * `closed`; a head other than `expected` is `conflict`; a lease write whose fence or lease moved is
   * `lease_changed`; an intent key already held is `intent_duplicate`. Then every record, blob, lease,
   * maintenance move and schema step is written, or, on any failure, none is.
   */
  commit(request: CommitRequest): Promise<CommitOutcome>;
  /** Raises a stream's fence from `expected` by one, by compare-and-set: the bare primitive under T25's takeover rules. */
  raiseFence(
    stream: StreamRef,
    expected: number,
  ): Promise<
    | { readonly kind: "raised"; readonly fence: number }
    | { readonly kind: "conflict"; readonly current: number }
  >;
  /** The store's clock, in milliseconds: every lease expiry is on it. */
  now(): number;
  /** Renews or releases a run's lease; refused `store_maintenance` while the store is fenced. */
  keep(stream: StreamRef, request: LeaseKeep): Promise<KeepOutcome>;
  /** The open runs' leases (no terminal event yet), which a drain waits on. */
  leases(): Promise<readonly { readonly stream: StreamRef; readonly lease: LeaseRecord }[]>;
  maintenance(): Promise<MaintenanceState>;
  /** A store with a physical schema: its versions, and the steps above its schema this code knows. */
  versions?(): { readonly current: StoreVersions; readonly pending: readonly StoreMigration[] };
}

/** Whether two lease records are the same lease state: the compare-and-set's comparison (absent equals `null`). */
export const sameLease = (
  a: LeaseRecord | null | undefined,
  b: LeaseRecord | null | undefined,
): boolean =>
  a == null || b == null
    ? a == null && b == null
    : a.holder.instance === b.holder.instance &&
      a.expiresAt === b.expiresAt &&
      a.released === b.released;

/** The maintenance state a request moves the store to, or why it is refused: it takes the next generation, holds, or releases the current one. */
export function movesMaintenance(
  now: MaintenanceState,
  m: MaintenanceState,
): MaintenanceState | string {
  const take = m.fenced && !now.fenced && m.generation === now.generation + 1;
  const holdOrRelease = now.fenced && m.generation === now.generation;
  return take || holdOrRelease ? m : "maintenance_changed";
}

/** A stream's key within its scope: its discriminant and its id. */
export function streamKey(ref: StreamRef): string {
  if (ref.kind === "run") {
    return `run/${ref.ref.run}`;
  }
  if (ref.kind === "control") {
    return `control/${ref.ref.partition}/${ref.ref.domain}/${ref.ref.stream}`;
  }
  return `recovery/${ref.ref.subject.run}/${ref.ref.stream}`;
}

/** The store scope a stream lives in. */
export const scopeOf = (ref: StreamRef): StoreScope => ref.ref.scope;

/** A stream's empty head: position 0, hashed as the genesis of the stream's chain. Every store reports this one. */
export const emptyHead = (ref: StreamRef): Head =>
  ({ kind: "empty", seq: 0, hash: unwrap(digest({ genesis: ref }), "ledger") }) as Head;
