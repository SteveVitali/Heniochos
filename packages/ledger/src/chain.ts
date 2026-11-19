/**
 * The per-stream hash chain and its verifier (SD-059; ADR-115; REQ-RUN-230; R2 §7.5, §7.6, F16).
 * Each committed record stores `hash = sha256(prev ‖ JCS(record))`:
 * - `prev` is the 32 bytes of the previous record's digest, or of the stream's genesis head;
 * - `record` is the event envelope's fields at the run's spec version (`heniochos/ledger@1`), its
 *   metadata body and the artifact references in it included, without `previous` and `hash`. Content
 *   bytes live in the content store and are never part of it.
 *
 * The record is picked field by field, so a store that adds a column never moves a hash. Hashing uses
 * the Web Crypto global, so the root entry imports no built-in. `verifyChain` recomputes a stream from
 * its genesis or from a recorded anchor and reports the first bad position; it never repairs.
 */
import {
  type Digest,
  type EventEnvelope,
  type Head,
  type Refusal,
  type Result,
  canonicalize,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";

/** The fields a chain link covers: the event envelope at `heniochos/ledger@1`, without `previous` and `hash`. */
export const CHAIN_FIELDS = [
  "schema",
  "kind",
  "stream",
  "seq",
  "commit",
  "at",
  "producer",
  "scope",
  "correlate",
  "causes",
  "evidence",
  "attrs",
  "payload",
] as const;
export type ChainRecord = Pick<EventEnvelope, Exclude<(typeof CHAIN_FIELDS)[number], "correlate">> &
  Partial<Pick<EventEnvelope, "correlate">>;

const DIGEST = /^sha256:([0-9a-f]{64})$/u;
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/** The record a link covers, picked from `envelope` by `CHAIN_FIELDS`; an absent optional field stays absent. */
export function chainRecord(envelope: EventEnvelope | ChainRecord): ChainRecord {
  const e = envelope as unknown as Record<string, unknown>;
  return Object.fromEntries(
    CHAIN_FIELDS.filter((f) => e[f] !== undefined).map((f) => [f, e[f]]),
  ) as ChainRecord;
}

/** `sha256:` and the lower-case hex SHA-256 of `prev`'s digest bytes followed by the UTF-8 JCS of `record`. */
export async function chainHash(
  prev: Digest,
  record: ChainRecord,
): Promise<Result<Digest, Refusal>> {
  const m = DIGEST.exec(prev);
  if (!m) {
    return err(
      refusal("chain_previous_invalid", "a chain link follows a sha256 digest", ["previous"]),
    );
  }
  const text = canonicalize(chainRecord(record));
  if (!text.ok) {
    return text;
  }
  const body = encoder.encode(text.value);
  const input = new Uint8Array(32 + body.length);
  for (let i = 0; i < 32; i += 1) {
    input[i] = Number.parseInt((m[1] as string).slice(2 * i, 2 * i + 2), 16);
  }
  input.set(body, 32);
  return ok(
    `sha256:${hex(new Uint8Array(await crypto.subtle.digest("SHA-256", input)))}` as Digest,
  );
}

/** Why a chain breaks: a missing or repeated position, a `previous` that is not the prior hash, a recomputed hash that differs, a record that cannot be read, or a stored head the records do not reach. */
export type ChainBreak =
  | "position_gap"
  | "link_broken"
  | "hash_mismatch"
  | "record_unreadable"
  | "head_mismatch"
  | "scope_mismatch";
/** A verification: the chain holds from `from` up to `head`, or it breaks first at `firstBad`. `checked` counts the records that held. */
export type ChainReport =
  | {
      readonly kind: "verified";
      readonly from: number;
      readonly head: Head;
      readonly checked: number;
    }
  | {
      readonly kind: "broken";
      readonly from: number;
      readonly firstBad: number;
      readonly reason: ChainBreak;
      readonly checked: number;
    };
/** Where verification starts: the stream's genesis head, or a recorded `(seq, hash)` anchor whose prefix is trusted. */
export interface ChainAnchor {
  readonly seq: number;
  readonly hash: Digest;
}

/**
 * Recomputes the chain of `records`, which follow `anchor` in position order, and, when `head` is
 * given, checks that they end exactly at that committed head. A record that cannot be read breaks the
 * chain at the position after the last record that held.
 */
export async function verifyChain(
  records: AsyncIterable<EventEnvelope> | Iterable<EventEnvelope>,
  anchor: ChainAnchor,
  head?: Head,
): Promise<ChainReport> {
  const from = anchor.seq;
  let prev = anchor.hash;
  let next = from + 1;
  const broken = (firstBad: number, reason: ChainBreak): ChainReport => ({
    kind: "broken",
    from,
    firstBad,
    reason,
    checked: next - from - 1,
  });
  try {
    for await (const e of records) {
      if (e.seq !== next) {
        return broken(Math.min(e.seq, next), "position_gap");
      }
      if (e.previous !== prev) {
        return broken(e.seq, "link_broken");
      }
      const h = await chainHash(prev, e);
      if (!h.ok || h.value !== e.hash) {
        return broken(e.seq, "hash_mismatch");
      }
      prev = e.hash;
      next += 1;
    }
  } catch {
    return broken(next, "record_unreadable");
  }
  const last = next - 1;
  if (head && (head.seq !== last || head.hash !== prev)) {
    return broken(head.seq === last ? last : Math.min(head.seq, last) + 1, "head_mismatch");
  }
  return {
    kind: "verified",
    from,
    head: head ?? ({ kind: last === 0 ? "empty" : "committed", seq: last, hash: prev } as Head),
    checked: last - from,
  };
}
