/**
 * The scope journal (T58; ADR-209; spec §2.6 D1, ADR-06; REQ-ARCH-903): `contracts`' `ScopeJournal` seam
 * over this ledger's one transaction. A part with no `ledger` edge (`authority`'s approval stages) commits
 * a group to a control stream of the run's scope, such as the run's authority journal, or groups to
 * several streams at once, all or nothing, and reads them back. Every group is validated as `transact`
 * validates it: each kind only on a stream its registry entry allows, under its kind owner's producer.
 */
import { err } from "@heniochos/contracts";
import type { Head, StreamRef } from "@heniochos/contracts";
import type { ScopeGroup, ScopeJournal } from "@heniochos/contracts/run";
import type { LedgerWriter, RunLedger, StreamGroup, WriterContext } from "./ledger.js";
import { emptyHead } from "./store.js";

const target = (to: ScopeGroup["to"]): StreamGroup["to"] =>
  "stream" in to && "expected" in to
    ? { stream: to.stream, expected: to.expected }
    : (to as LedgerWriter);

/** `ledger`'s `ScopeJournal` for one writer context: the producers its drafts are attributed to and the run's conversation. */
export function scopeJournal(ledger: RunLedger, context: WriterContext): ScopeJournal {
  return {
    scope: ledger.reader.scope,
    async commit(groups, options) {
      options?.signal?.throwIfAborted();
      try {
        return await ledger.transact(
          groups.map((g) => ({ to: target(g.to), group: g.group })),
          context,
        );
      } catch {
        // A group naming no writer of this ledger and no stream of the scope: nothing was written.
        return err({ at: 0, error: { code: "unavailable", cause: "store_error" } });
      }
    },
    async head(stream: StreamRef, options): Promise<Head> {
      let last: { seq: number; hash: string } | undefined;
      for await (const e of ledger.reader.stream(stream)) {
        options?.signal?.throwIfAborted();
        last = e;
      }
      return last
        ? ({ kind: "committed", seq: last.seq, hash: last.hash } as Head)
        : emptyHead(stream);
    },
    read: (stream, options) =>
      ledger.reader.stream(stream, options?.after === undefined ? {} : { after: options.after }),
  };
}
