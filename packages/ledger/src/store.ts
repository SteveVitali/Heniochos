/**
 * The store adapter (SD-057; ADR-111; REQ-ARCH-902, REQ-ARCH-903; R2 §3.3 and §3.5; X3 §5.1): what a
 * backend gives the ledger, independent of any database. One adapter holds the streams of one
 * `StoreScope` (spec §2.6, D1): run streams, the control streams and the per-subject recovery
 * streams. It keeps the records the ledger built and never interprets them. The ledger validates,
 * positions and chains every group, and the adapter commits a transaction across any streams of its
 * scope under a compare-and-set on each stream's (fence, expected head), writing all of it or
 * nothing. There is no update or delete: a committed record is never rewritten.
 */
import { type Digest, type EventEnvelope, type Head, type StoreScope, type StreamRef, digest, unwrap } from "@heniochos/contracts";
import type { StoreDescriptor } from "@heniochos/contracts/run";

/** A stream's committed state. A stream nothing has committed to is empty, at fence 1. */
export interface StreamState {
  readonly head: Head;
  readonly fence: number;
  /** A run stream's terminal event, once it has one; the stream then takes no later record. */
  readonly terminal?: { readonly seq: number; readonly hash: Digest };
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
}
/** A transaction's outcome. Every outcome but `committed` wrote nothing; `index` names the refused write. */
export type CommitOutcome =
  | { readonly kind: "committed"; readonly heads: readonly Head[] }
  | { readonly kind: "superseded"; readonly index: number; readonly current: number }
  | { readonly kind: "conflict"; readonly index: number; readonly actual: Head }
  | { readonly kind: "closed"; readonly index: number; readonly terminal: number }
  | { readonly kind: "intent_duplicate"; readonly index: number; readonly record: number }
  | { readonly kind: "unavailable"; readonly cause: string };

export interface StoreAdapter {
  readonly scope: StoreScope;
  /** The store's descriptor, with the capabilities it actually provides (X3 §5.1). */
  describe(): StoreDescriptor;
  state(stream: StreamRef): Promise<StreamState>;
  /** Committed records after `after` and up to `until`, in position order. */
  read(stream: StreamRef, range?: { readonly after?: number; readonly until?: number }): AsyncIterable<EventEnvelope>;
  /** The committed record holding an intent key on `stream`. */
  intent(stream: StreamRef, key: string): Promise<EventEnvelope | undefined>;
  blob(digest: string): Promise<Uint8Array | undefined>;
  /**
   * One transaction. For each write, in order: a stream fence above the write's is `superseded`; a
   * closed stream is `closed`; a head other than `expected` is `conflict`; an intent key already held
   * is `intent_duplicate`. Then every record and blob is written, or, on any failure, none is.
   */
  commit(request: CommitRequest): Promise<CommitOutcome>;
  /** Raises a stream's fence from `expected` by one, by compare-and-set: the takeover primitive, whose rules are T25's. */
  raiseFence(stream: StreamRef, expected: number): Promise<{ readonly kind: "raised"; readonly fence: number } | { readonly kind: "conflict"; readonly current: number }>;
}

/** A stream's key within its scope: its discriminant and its id. */
export function streamKey(ref: StreamRef): string {
  if (ref.kind === "run") return `run/${ref.ref.run}`;
  if (ref.kind === "control") return `control/${ref.ref.partition}/${ref.ref.domain}/${ref.ref.stream}`;
  return `recovery/${ref.ref.subject.run}/${ref.ref.stream}`;
}

/** The store scope a stream lives in. */
export const scopeOf = (ref: StreamRef): StoreScope => ref.ref.scope;

/** A stream's empty head: position 0, hashed as the genesis of the stream's chain. Every store reports this one. */
export const emptyHead = (ref: StreamRef): Head => ({ kind: "empty", seq: 0, hash: unwrap(digest({ genesis: ref }), "ledger") }) as Head;
