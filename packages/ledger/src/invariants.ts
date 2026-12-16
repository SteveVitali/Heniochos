/**
 * The ledger invariant checker (SD-186; ADR-244). `checkLedger(store)` reads every stream a store
 * holds through its adapter and reports each violation of `LEDGER_INVARIANTS` by invariant, source
 * row and location (a stream key and a position), never by value: a report quotes no record body.
 * Each invariant is one spec row's rule over committed records, and the set is ADR-244's, with
 * ADR-402's tenth row (`plan-resolves`). The chain and position rules are T24's `verifyChain`, so a
 * store's checker and its `verify` agree by construction. T100's harness and every leg ticket run it
 * over each leg's stores, beside the byte scan on the SQLite subpath (`scanStoreFiles`).
 */
import type { ContentRef, EventEnvelope, StoreScope, StreamRef } from "@heniochos/contracts";
import type { ArtifactRef } from "@heniochos/contracts/run";
import { checkMetadataBody } from "./append.js";
import { verifyChain } from "./chain.js";
import { isArtifactRef, readContent } from "./content.js";
import { TERMINAL_KINDS, headerOrderBreak } from "./header.js";
import { type KindRegistry, loadKindRegistry } from "./registry.js";
import { type StoreAdapter, emptyHead, streamKey } from "./store.js";
import { SYSTEM_KINDS, foldSystem, removedState, systemStream } from "./system.js";

/** One invariant: its id, the spec row it is taken from, and its rule. */
export interface LedgerInvariant {
  readonly id: string;
  readonly source: string;
  readonly rule: string;
}
/** The invariant set (ADR-244), each taken from its cited row. */
export const LEDGER_INVARIANTS = Object.freeze([
  {
    id: "positions-dense",
    source: "REQ-RUN-100",
    rule: "every stream's positions run 1 to its head with no gap or repeat",
  },
  {
    id: "chain-links",
    source: "REQ-RUN-230",
    rule: "each record links to the one before, its hash recomputes, and the head is the last record",
  },
  {
    id: "record-on-its-stream",
    source: "REQ-RUN-200",
    rule: "a record's stream identity is the stream that holds it",
  },
  {
    id: "header-order",
    source: "REQ-RUN-202",
    rule: "a run's first commit group is its header, and no later group holds a header kind",
  },
  {
    id: "terminal-last",
    source: "REQ-RUN-214",
    rule: "a run's terminal lifecycle event is its last record",
  },
  {
    id: "intent-unique",
    source: "REQ-RUN-103",
    rule: "an intent kind is unique per run, correlation id and kind",
  },
  {
    id: "maintenance-on-system-stream",
    source: "REQ-RUN-214",
    rule: "maintenance kinds are on the system stream, and the system stream holds nothing else",
  },
  {
    id: "metadata-only",
    source: "REQ-RUN-210",
    rule: "a record body carries metadata only, with captured content by reference in its slots",
  },
  {
    id: "content-resolves",
    source: "REQ-RUN-219",
    rule: "every reference to this store's captured content names a committed blob, or a removal the system stream records",
  },
  // ADR-244's table gains this row in ADR-402: the plan's ref is structural, so `content-resolves` never reads it.
  {
    id: "plan-resolves",
    source: "REQ-KRN-207",
    rule: "a run's compose.plan.bound names its plan as a structural artifact this store holds, whose bytes hash to the reference",
  },
] as const) satisfies readonly LedgerInvariant[];
export type LedgerInvariantId = (typeof LEDGER_INVARIANTS)[number]["id"];
/** One violation, by invariant and location only. */
export interface LedgerViolation {
  readonly invariant: LedgerInvariantId;
  readonly source: string;
  /** The stream's key in its scope (`run/<id>`, `control/…`). */
  readonly stream: string;
  readonly seq: number;
  /** A snake_case reason code. */
  readonly reason: string;
}
export interface LedgerCheckReport {
  readonly streams: number;
  readonly records: number;
  readonly violations: readonly LedgerViolation[];
}

const SOURCE = new Map<string, string>(LEDGER_INVARIANTS.map((i) => [i.id, i.source]));
const sameScope = (a: StoreScope | undefined, b: StoreScope): boolean =>
  a?.deployment === b.deployment &&
  a.tenant === b.tenant &&
  a.store === b.store &&
  a.storeEpoch === b.storeEpoch;
const keyed = (v: unknown, out: ContentRef[] = []): ContentRef[] => {
  if (isArtifactRef(v)) {
    if (v.digestDomain === "keyed-content@1") {
      out.push(v as ContentRef);
    }
  } else if (typeof v === "object" && v !== null) {
    Object.values(v).forEach((x) => keyed(x, out));
  }
  return out;
};

/** Checks every stream of `store` against `LEDGER_INVARIANTS`; `registry` states the kinds the records use (default: the C0 table). */
export async function checkLedger(
  store: StoreAdapter,
  options: { readonly registry?: KindRegistry } = {},
): Promise<LedgerCheckReport> {
  const registry = options.registry ?? loadKindRegistry();
  const violations: LedgerViolation[] = [];
  const add = (invariant: LedgerInvariantId, stream: string, seq: number, reason: string) =>
    void violations.push({
      invariant,
      source: SOURCE.get(invariant) as string,
      stream,
      seq,
      reason,
    });
  const system = streamKey(systemStream(store.scope));
  const all: [StreamRef, readonly EventEnvelope[]][] = [];
  const unreadable = new Set<string>();
  for (const ref of await store.streams()) {
    const records: EventEnvelope[] = [];
    try {
      for await (const e of store.read(ref)) {
        records.push(e);
      }
    } catch {
      // A record the store cannot read breaks the chain after the last one read; the rest is judged as read.
      add("chain-links", streamKey(ref), records.length + 1, "record_unreadable");
      unreadable.add(streamKey(ref));
    }
    all.push([ref, records]);
  }
  const index = foldSystem(all.find(([r]) => streamKey(r) === system)?.[1] ?? []);
  for (const [ref, records] of all) {
    const key = streamKey(ref);
    const chain = unreadable.has(key)
      ? undefined
      : await verifyChain(
          records,
          { seq: 0, hash: emptyHead(ref).hash },
          (await store.state(ref)).head,
        );
    if (chain?.kind === "broken") {
      const gap = chain.reason === "position_gap";
      add(gap ? "positions-dense" : "chain-links", key, chain.firstBad, chain.reason);
    }
    const stray = records.find((e) => streamKey(e.stream) !== key);
    if (stray) {
      add("record-on-its-stream", key, stray.seq, "stream_mismatch");
    }
    if (ref.kind === "run" && records.length > 0) {
      const first = records.filter((e) => e.commit === records[0]?.commit);
      const at = headerOrderBreak(
        first.map((e) => e.kind),
        true,
      );
      const late = records.slice(first.length).find((e) => headerOrderBreak([e.kind], false) >= 0);
      if (at >= 0 || late) {
        add("header-order", key, late?.seq ?? at + 1, late ? "header_kind_late" : "header_order");
      }
      const end = records.findIndex((e) => TERMINAL_KINDS.includes(e.kind));
      if (end >= 0 && end < records.length - 1) {
        add("terminal-last", key, (records[end + 1] as EventEnvelope).seq, "after_terminal");
      }
      const intents = new Set<string>();
      for (const e of records.filter((x) => registry.get(x.kind)?.intent === true)) {
        const id = JSON.stringify([
          e.kind,
          (e.payload as { correlationId?: unknown } | null)?.correlationId,
        ]);
        if (intents.has(id)) {
          add("intent-unique", key, e.seq, "intent_duplicate");
        }
        intents.add(id);
      }
    }
    const misplaced = records.find((e) => SYSTEM_KINDS.includes(e.kind) !== (key === system));
    if (misplaced) {
      add("maintenance-on-system-stream", key, misplaced.seq, "stream_kind_mismatch");
    }
    for (const e of records) {
      const kind = registry.get(e.kind);
      const inline = kind
        ? checkMetadataBody(e.payload, kind.contentSlots, {
            opaque: kind.ownerPart.startsWith("_"),
            positions: kind.structuralPositions,
          })
        : [];
      if (inline.length > 0) {
        add("metadata-only", key, e.seq, inline[0]?.code ?? "content_inline");
      }
      for (const r of keyed(e.payload)) {
        const mine = sameScope(r.origin, store.scope);
        if (mine && !removedState(index, r) && (await store.blob(r.digest)) === undefined) {
          add("content-resolves", key, e.seq, "blob_missing");
        }
      }
      if (e.kind === "compose.plan.bound") {
        // The stored plan, read by its structural ref and checked against it (REQ-KRN-207; ADR-402).
        const plan = (e.payload as { binding?: { plan?: ArtifactRef } } | null)?.binding?.plan;
        const read = await readContent(store, undefined, plan as ArtifactRef);
        if (read.state !== "ok") {
          add(
            "plan-resolves",
            key,
            e.seq,
            read.state === "missing" ? "blob_missing" : "blob_corrupt",
          );
        }
      }
    }
  }
  return {
    streams: all.length,
    records: all.reduce((n, [, r]) => n + r.length, 0),
    violations,
  };
}
