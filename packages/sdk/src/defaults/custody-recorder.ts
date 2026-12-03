/**
 * The custody facts' recorder (D-T50-4; S4 §5.3, §5.8; REQ-DX-110 as a part; ADR-329). It wraps every
 * keystore port custody's start hands out, the `keystore()` field's and each `scoped` one, and records
 * the five custody operations' facts from the value custody returns, through keystore's drafts, on the
 * started store's custody control stream, each committed before the call answers:
 * - `destroyKeys`, and the contracts port's `destroy` inside its evidence's `record`, so before
 *   governance's `ledger.erasure.applied`: `keystore.scope.destroyed`, and its ratchet's
 *   `keystore.kek.rotated`;
 * - `ratchet`, `mac.rotate`, `backup.export` and `backup.restore`: `keystore.kek.rotated`,
 *   `keystore.master.rotated`, `keystore.backup.exported` and `keystore.restore.applied`.
 *
 * Every other member passes through and records nothing. Before custody is called it refuses, calling
 * and recording nothing, an operation whose fact could not commit: with no started store
 * (`store_unavailable`), on a store in recovery hold (`recovery_hold`) but for a restore, whose fact
 * the held store's lane admits (T94m.3), or a destroy whose freeze record the store does not hold
 * (`freeze_unrecorded`), since that record's principal is the fact's `by`. A refused call records
 * nothing, and a refused commit answers `custody_unrecorded`, never the value. Each read-back of the
 * stream and its commit run as one step on the recorder's own queue, so a repeated destroy's facts,
 * matched by the receipt's id and the ratchet's epochs, commit once.
 */
import {
  type EventEnvelope,
  type Head,
  type RecordRef,
  type Refusal,
  type Result,
  type StoreScope,
  type StreamRef,
  refusal,
} from "@heniochos/contracts";
import type { DestroyResult, ScopeFreeze } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type CustodyKeystore,
  type DestroyOptions,
  type DestructionReceipt,
  backupExportedDraft,
  kekRotatedDraft,
  masterRotatedDraft,
  restoreAppliedDraft,
  scopeDestroyedDraft,
} from "@heniochos/keystore";
import { emptyHead, foldSystem, scopeJournal, systemStream } from "@heniochos/ledger";
import type { LiveStore } from "./roles.js";

const CUSTODY = "keystore-custody";
/** The store's custody control stream: the keystore's partition of the `custody` domain (ADR-329). */
export const custodyStream = (scope: StoreScope): StreamRef =>
  ({
    kind: "control",
    ref: { scope, partition: "keystore", domain: "custody", stream: CUSTODY },
  }) as StreamRef;

const isRefused = (r: unknown): r is Refusal =>
  (r as { kind?: unknown } | null)?.kind === "refused";
/** The read-back's key of a fact: a destruction by its receipt's id, a ratchet by its epochs; any other fact is new. */
function keyOf(kind: string, payload: unknown): string | undefined {
  const p = payload as Readonly<Record<string, unknown>>;
  if (kind === "keystore.scope.destroyed") {
    return `receipt:${String(p.receipt)}`;
  }
  return kind === "keystore.kek.rotated" ? `kek:${String(p.from)}:${String(p.to)}` : undefined;
}

/** Records each custody fact of the ports it wraps on the started store `started()` answers. */
export interface CustodyRecorder {
  wrap(port: CustodyKeystore): CustodyKeystore;
}

/** One recorder for a composition's custody starts, with its own queue, over the store role's slot. */
export function custodyRecorder(started: () => LiveStore | undefined): CustodyRecorder {
  let queue: Promise<unknown> = Promise.resolve();
  const serially = <T>(step: () => Promise<T>): Promise<T> => {
    const next = queue.then(step);
    queue = next.catch(() => undefined);
    return next;
  };

  /** The principal of the freeze record `ref` names, when it is one of the store's governance freezes. */
  async function principalOf(live: LiveStore, ref: RecordRef | undefined) {
    const records: EventEnvelope[] = [];
    for await (const e of live.ledger.reader.stream(systemStream(live.scope))) {
      records.push(e);
    }
    for (const f of foldSystem(records).frozen.values()) {
      if (f.by.seq === ref?.seq && f.by.hash === ref.hash) {
        return f.body.by as string;
      }
    }
    return undefined;
  }
  /**
   * The started store a fact can commit to, or the refusal that stops the call before custody. A held
   * store takes a restore's fact only, on its lane (T94m.3).
   */
  async function ready(freeze?: ScopeFreeze, restoring = false): Promise<LiveStore | Refusal> {
    const live = started();
    if (!live) {
      return refusal("store_unavailable", "a custody fact commits on the started store", ["store"]);
    }
    if (!restoring && live.store.describe().recoveryHold) {
      return refusal("recovery_hold", "a store in recovery hold admits no custody fact");
    }
    if (freeze && (await principalOf(live, freeze.freeze)) === undefined) {
      return refusal(
        "freeze_unrecorded",
        "a destroy's fact names its freeze record's principal, which the store must hold",
        ["freeze", "freeze"],
      );
    }
    return live;
  }
  /** One step on the queue: the stream read back, then the facts it does not hold committed at its head. */
  function commit(
    live: LiveStore,
    drafts: readonly Result<EventDraft, Refusal>[],
  ): Promise<Refusal | undefined> {
    const bad = drafts.find((d) => !d.ok);
    if (bad && !bad.ok) {
      return Promise.resolve(bad.error);
    }
    return serially(async () => {
      const stream = custodyStream(live.scope);
      const journal = scopeJournal(live.ledger, {
        producers: [{ part: "keystore" }],
        conversation: CUSTODY,
      });
      try {
        const held = new Set<string>();
        let expected: Head = emptyHead(stream);
        for await (const e of journal.read(stream)) {
          const key = keyOf(e.kind, e.payload);
          if (key !== undefined) {
            held.add(key);
          }
          expected = { kind: "committed", seq: e.seq, hash: e.hash } as Head;
        }
        const fresh = drafts.flatMap((d) => {
          const key = d.ok ? keyOf(d.value.kind, d.value.payload) : undefined;
          return d.ok && (key === undefined || !held.has(key)) ? [d.value] : [];
        });
        if (fresh.length === 0) {
          return undefined;
        }
        const r = await journal.commit([{ to: { stream, expected }, group: fresh }]);
        return r.ok ? undefined : unrecorded(r.error.error.code);
      } catch {
        return unrecorded("store_error");
      }
    });
  }
  const unrecorded = (code: string) =>
    refusal(
      "custody_unrecorded",
      `the custody fact did not commit (${code}), so the call answers this`,
    );
  /** A destruction's facts: its scope's, by its freeze record's principal, and its ratchet's. */
  async function destroyed(live: LiveStore, receipt: DestructionReceipt) {
    if (receipt.status === "blocked") {
      return undefined;
    }
    const by = await principalOf(live, receipt.freeze);
    if (by === undefined) {
      return refusal("freeze_unrecorded", "the receipt's freeze record is not held", ["freeze"]);
    }
    const ratchet = receipt.ratchet ? [kekRotatedDraft(receipt.ratchet, "erasure")] : [];
    return commit(live, [scopeDestroyedDraft(receipt, by), ...ratchet]);
  }

  return {
    wrap(port) {
      const recorded: Pick<
        CustodyKeystore,
        "destroyKeys" | "destroy" | "ratchet" | "mac" | "backup"
      > = {
        async destroyKeys(freeze, options) {
          const live = await ready(freeze);
          if (isRefused(live)) {
            return live;
          }
          const r = await port.destroyKeys(freeze, options);
          return isRefused(r) ? r : ((await destroyed(live, r)) ?? r);
        },
        async destroy(freeze, options?: DestroyOptions): Promise<DestroyResult> {
          const live = await ready(freeze);
          if (isRefused(live)) {
            return live;
          }
          const ev = options?.evidence;
          // The facts commit inside the evidence's record, before the record it wraps appends the erasure.
          const evidence = ev && {
            holders: ev.holders,
            rootExclusion: ev.rootExclusion,
            record: async (receipt: DestructionReceipt) =>
              (await destroyed(live, receipt)) ?? ev.record(receipt),
          };
          return port.destroy(freeze, { ...options, ...(evidence ? { evidence } : {}) });
        },
        async ratchet(options) {
          const live = await ready();
          if (isRefused(live)) {
            return live;
          }
          const r = await port.ratchet(options);
          return isRefused(r) ? r : ((await commit(live, [kekRotatedDraft(r, "manual")])) ?? r);
        },
        mac: Object.freeze({
          ...port.mac,
          async rotate(purpose, options) {
            const live = await ready();
            if (isRefused(live)) {
              return live;
            }
            const r = await port.mac.rotate(purpose, options);
            return isRefused(r) ? r : ((await commit(live, [masterRotatedDraft(r)])) ?? r);
          },
        } satisfies CustodyKeystore["mac"]),
        backup: Object.freeze({
          ...port.backup,
          async export(dest, options) {
            const live = await ready();
            if (isRefused(live)) {
              return live;
            }
            const r = await port.backup.export(dest, options);
            return isRefused(r) ? r : ((await commit(live, [backupExportedDraft(r)])) ?? r);
          },
          async restore(file, options) {
            const live = await ready(undefined, true);
            if (isRefused(live)) {
              return live;
            }
            const r = await port.backup.restore(file, options);
            return isRefused(r) ? r : ((await commit(live, [restoreAppliedDraft(r)])) ?? r);
          },
        } satisfies CustodyKeystore["backup"]),
      };
      return Object.freeze({ ...port, ...recorded });
    },
  };
}
