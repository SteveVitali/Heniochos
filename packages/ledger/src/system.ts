/**
 * The store-wide system stream and its fold (SD-071; T71; REQ-RUN-214; R2 §3.3 `system()` and §7; X3
 * §5.1; spec §2.6). One stream per store, the store's operations control stream that T25 already
 * records maintenance facts on, receives every maintenance fact and nothing else: retention,
 * redaction, erasure, projection rebuilds, the store's maintenance fence and migration steps, and the
 * `data.*` governance facts (L6:469). It is fenced and hash-chained like every stream, and a closed run
 * never takes one. `foldSystem` reads it into the index content reads and the governance module use.
 */
import type {
  ContentRef,
  EventEnvelope,
  RecordRef,
  StoreScope,
  StreamRef,
} from "@heniochos/contracts";
import type {
  CopyPublishedBody,
  EraseFrozenBody,
  ErasureAppliedBody,
  ErasureScopeRef,
  RedactionAppliedBody,
} from "@heniochos/contracts/authority";
import type { ContentResult } from "@heniochos/contracts/run";

/**
 * The maintenance kinds, which only the system stream takes and which take no other stream: the
 * composition swaps (REQ-RUN-214), the registered `data.*` facts (L6:469) and the ledger's family-15
 * and store kinds. T83 states the erase coordinator's `data.erase.*` and `data.copy.reserved` kinds;
 * the swap, retention, projection and policy kinds are unstated until their tickets (C1, T84).
 */
export const SYSTEM_KINDS: readonly string[] = Object.freeze([
  "compose.swap.attempted",
  "compose.swap.completed",
  "compose.swap.rolled_back",
  "data.copy.published",
  "data.copy.reserved",
  "data.erase.blocked",
  "data.erase.completed",
  "data.erase.copy_result",
  "data.erase.frozen",
  "data.erase.key_destroyed",
  "data.erase.requested",
  "data.policy.changed",
  "data.retention.expired",
  "ledger.erasure.applied",
  "ledger.maintenance.fence_released",
  "ledger.maintenance.fence_taken",
  "ledger.migration.step_applied",
  "ledger.projection.rebuilt",
  "ledger.redaction.applied",
  "ledger.retention.applied",
]);

/** The system stream of `scope`: its operations control stream, partition `ledger`, stream `maintenance`. */
export const systemStream = (scope: StoreScope): StreamRef =>
  ({
    kind: "control",
    ref: { scope, partition: "ledger", domain: "operations", stream: "maintenance" },
  }) as StreamRef;

/** An erasure scope epoch's key in the index, field by field so the key's member order never matters. */
export const scopeKey = (s: ErasureScopeRef, epoch: number): string =>
  JSON.stringify([
    s.scope.deployment,
    s.scope.tenant,
    s.scope.store,
    s.scope.storeEpoch,
    s.erasureScope,
    epoch,
  ]);

/** What the system stream says about content: erasures, redactions, freezes and the provenance index. */
export interface SystemIndex {
  /** Each erased scope epoch's `ledger.erasure.applied` record. */
  readonly erased: ReadonlyMap<string, RecordRef>;
  /** Each redacted digest's record and replacement. */
  readonly redacted: ReadonlyMap<
    string,
    { readonly by: RecordRef; readonly replacement?: ContentRef }
  >;
  /** Each frozen scope epoch's `data.erase.frozen` record and body. */
  readonly frozen: ReadonlyMap<string, { readonly by: RecordRef; readonly body: EraseFrozenBody }>;
  /** The provenance index: every copy and export, in record order. */
  readonly copies: readonly { readonly by: RecordRef; readonly body: CopyPublishedBody }[];
}

/** Folds a system stream's records, in position order, into its index. */
export function foldSystem(records: Iterable<EventEnvelope>): SystemIndex {
  const erased = new Map<string, RecordRef>();
  const redacted = new Map<string, { by: RecordRef; replacement?: ContentRef }>();
  const frozen = new Map<string, { by: RecordRef; body: EraseFrozenBody }>();
  const copies: { by: RecordRef; body: CopyPublishedBody }[] = [];
  for (const e of records) {
    const by = { stream: e.stream, seq: e.seq, hash: e.hash } as RecordRef;
    if (e.kind === "ledger.erasure.applied") {
      const b = e.payload as ErasureAppliedBody;
      erased.set(scopeKey(b.scope, b.epoch), by);
    } else if (e.kind === "ledger.redaction.applied") {
      const b = e.payload as RedactionAppliedBody;
      redacted.set(b.ref.digest, { by, ...(b.replacement ? { replacement: b.replacement } : {}) });
    } else if (e.kind === "data.erase.frozen") {
      const b = e.payload as EraseFrozenBody;
      frozen.set(scopeKey(b.scope, b.epoch), { by, body: b });
    } else if (e.kind === "data.copy.published") {
      copies.push({ by, body: e.payload as CopyPublishedBody });
    }
  }
  return { erased, redacted, frozen, copies };
}

/** The state that stands in for a captured ref the system stream erased or redacted, if it did. */
export function removedState(index: SystemIndex, ref: ContentRef): ContentResult | undefined {
  const scope = { scope: ref.origin, erasureScope: ref.erasureScope } as ErasureScopeRef;
  const erasure = index.erased.get(scopeKey(scope, ref.epoch));
  if (erasure) {
    return { state: "erased", scope, by: erasure };
  }
  const r = index.redacted.get(ref.digest);
  return r
    ? { state: "redacted", by: r.by, ...(r.replacement ? { replacement: r.replacement } : {}) }
    : undefined;
}
