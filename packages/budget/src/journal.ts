/**
 * The `AccountingJournal` (SD-066; ADR-151, ADR-152; T3 §4.1): the durable record of one store's
 * accounts, on the accounting control stream, behind declared capabilities. The meter is a fold over
 * its committed entries, and the journal is the compare-and-set arbiter: an entry commits only when
 * its account is at the revision the entry names. Two implementations pass one parity suite:
 * - `createMemoryJournal`: volatile and fixture-only; it never claims durability.
 * - `createLedgerJournal`: the ledger-backed journal. It reaches the ledger only through `contracts/run`
 *   seams, injected (gap MAP-RUN G-12, ADR-152): an `EventSink` the composer binds to the run store's
 *   accounting control stream, the `StoreProfile` that states the store's capabilities and limits, and
 *   the `LedgerReader` whose scope the stream must be in. It never imports the `ledger` part.
 * Each entry is one commit group of one record, so a cursor and its balance transfer commit together.
 */
import {
  type CallOptions,
  type EventEnvelope,
  HeniochosError,
  callSignal,
  type RecordRef,
  type Refusal,
  type StreamRef,
  canonicalize,
  digest,
  refusal,
  RefusedError,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type {
  BudgetAccountOpenedBody,
  BudgetAccountReconciledBody,
  BudgetReservationHeldBody,
  EventDraft,
  EventSink,
  JournalLimits,
  LedgerReader,
  StoreProfile,
} from "@heniochos/contracts/run";

const PART = "budget";

/** The committed body schemas of the journal's three kinds, by id and the digest of the committed file; a test holds each equal to its file in `packages/contracts/schemas/`. */
export const BUDGET_EVENT_SCHEMAS = Object.freeze({
  "budget.account.opened": {
    id: "heniochos/budget-account-opened@1",
    digest: "sha256:17854ddc9214798f95cd587a238979797e2a690ed4fafac9d201c6c901aa87bd",
  },
  "budget.account.reconciled": {
    id: "heniochos/budget-account-reconciled@1",
    digest: "sha256:32aa4049ba97e365b4171d76e6e3107ebef773c2b983c9bf53782b9f36bc423e",
  },
  "budget.reservation.held": {
    id: "heniochos/budget-reservation-held@1",
    digest: "sha256:e4046837c97c82a45232d132045c89b18a899cc368ee14baa9c60465e50ae0eb",
  },
} as const);
export type JournalKind = keyof typeof BUDGET_EVENT_SCHEMAS;

/** One journal entry: a kind and its body. */
export type JournalEntry =
  | { readonly kind: "budget.account.opened"; readonly body: BudgetAccountOpenedBody }
  | { readonly kind: "budget.account.reconciled"; readonly body: BudgetAccountReconciledBody }
  | { readonly kind: "budget.reservation.held"; readonly body: BudgetReservationHeldBody };
/** A committed entry and the record that holds it. */
export interface CommittedEntry {
  readonly entry: JournalEntry;
  readonly record: RecordRef;
}

/**
 * What a journal can promise (T3 §4.1). At C0 no journal transfers between accounts or records
 * post-terminal evidence, and a journal whose limits are unknown cannot back an atomic-closure claim.
 */
export interface JournalCapabilities {
  /** Its commits survive a process restart. */
  readonly durable: boolean;
  /** A commit is conditional on the account's revision and on the stream's head. */
  readonly fencedCAS: boolean;
  /** A cursor and its balance transfer commit as one record. */
  readonly atomicCursorAndBalance: boolean;
  readonly atomicTransfer: false;
  readonly postTerminalEvidence: false;
  readonly limits: JournalLimits | "unknown";
}

/** A transaction's outcome: committed at a record, a conflict at the account's current revision, or a failure that left the account as it was. */
export type JournalOutcome =
  | { readonly kind: "committed"; readonly record: RecordRef }
  | { readonly kind: "conflict"; readonly revision: number | undefined }
  | { readonly kind: "failed"; readonly refusal: Refusal };

export interface AccountingJournal {
  /** The accounting control stream the journal writes, and no other. */
  readonly stream: StreamRef;
  capabilities(): JournalCapabilities;
  /** Commits `entry` iff its account is at the revision the entry moves it from (unopened, for an opening); durable before it resolves when the journal is. */
  transact(entry: JournalEntry, options?: CallOptions): Promise<JournalOutcome>;
  /** Every committed entry, in commit order. */
  entries(): readonly CommittedEntry[];
}

const KINDS = Object.keys(BUDGET_EVENT_SCHEMAS) as readonly JournalKind[];
const key = (v: unknown): string => unwrap(canonicalize(v), PART);
const accountOf = (e: JournalEntry): string => key(e.body.account);

/** The account's revision after the committed entries, or `undefined` while it is unopened. */
function revisions(entries: readonly CommittedEntry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const { entry } of entries) {
    out.set(accountOf(entry), entry.body.revision);
  }
  return out;
}

/** The compare-and-set rule both journals share: an opening needs an unopened account, every other step the revision it names, moving it by one. */
function conflict(current: Map<string, number>, e: JournalEntry): JournalOutcome | undefined {
  const at = current.get(accountOf(e));
  if (e.kind === "budget.account.opened") {
    return at === undefined ? undefined : { kind: "conflict", revision: at };
  }
  return at !== undefined && e.body.before === at && e.body.revision === at + 1
    ? undefined
    : { kind: "conflict", revision: at };
}

/** One transaction at a time per journal, so the revision check and the commit are one step in this process. */
function serial(): <T>(f: () => Promise<T>) => Promise<T> {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(f: () => Promise<T>): Promise<T> => {
    const run = tail.then(f, f);
    tail = run.catch(() => undefined);
    return run;
  };
}

const isAccountingStream = (s: StreamRef): boolean =>
  s?.kind === "control" && s.ref?.domain === "accounting";

/** The volatile journal: fixture-only, in this process's memory. It never claims a durable commit. */
export function createMemoryJournal(config: {
  readonly stream: StreamRef;
  readonly limits?: JournalLimits;
}): AccountingJournal {
  const c = validateConfig<{ readonly stream: StreamRef; readonly limits?: JournalLimits }>(
    PART,
    {
      type: "object",
      required: ["stream"],
      additionalProperties: false,
      properties: { stream: { type: "object" }, limits: { type: "object" } },
    },
    config,
  );
  if (!isAccountingStream(c.stream)) {
    throw new RefusedError(
      PART,
      refusal("journal_stream_invalid", "a journal writes an accounting control stream", [
        "config",
        "stream",
      ]),
    );
  }
  const committed: CommittedEntry[] = [];
  const queue = serial();
  return {
    stream: c.stream,
    capabilities: () => ({
      durable: false,
      fencedCAS: true,
      atomicCursorAndBalance: true,
      atomicTransfer: false,
      postTerminalEvidence: false,
      limits: c.limits ?? "unknown",
    }),
    entries: () => committed.slice(),
    transact: (entry, options) =>
      queue(async () => {
        callSignal(options)?.throwIfAborted();
        const refused = conflict(revisions(committed), entry);
        if (refused) {
          return refused;
        }
        const previous = committed.at(-1)?.record.hash ?? null;
        const record: RecordRef = {
          stream: c.stream,
          seq: (committed.length + 1) as RecordRef["seq"],
          hash: unwrap(digest({ previous, entry }), PART),
        };
        committed.push({ entry, record });
        return { kind: "committed", record };
      }),
  };
}

export interface LedgerJournalDeps {
  /** The append capability of the accounting control stream, which the composer binds in the run store (`contracts/run`'s `EventSink`). */
  readonly sink: EventSink;
  /** The store's declared capabilities and journal limits (`contracts/run`'s `StoreProfile`; a `Ledger` is one). */
  readonly store: StoreProfile;
  /** The run store's reader: the journal's stream must be in its scope. */
  readonly reader: LedgerReader;
  /** The stream's committed records, for a process that takes the journal over; folded in order at construction. */
  readonly history?: readonly EventEnvelope[];
}

/**
 * The ledger-backed journal over `contracts/run` seams. It refuses at construction a stream that is not
 * an accounting control stream of the reader's scope, a store that cannot condition a control append
 * on its head, and a history that is not this stream's own `budget` records in order. A commit that
 * lands anywhere but the next position means another writer reached the stream: the entry is kept and
 * every later transaction fails `journal_diverged`, so the meter stops rather than act on a stale view.
 */
export function createLedgerJournal(
  config: { readonly stream: StreamRef },
  deps: LedgerJournalDeps,
): AccountingJournal {
  const c = validateConfig<{ readonly stream: StreamRef }>(
    PART,
    {
      type: "object",
      required: ["stream"],
      additionalProperties: false,
      properties: { stream: { type: "object" } },
    },
    config,
  );
  requireSeams(PART, deps, ["sink", "store", "reader"]);
  if (!isAccountingStream(c.stream) || key(c.stream.ref.scope) !== key(deps.reader.scope)) {
    throw new RefusedError(
      PART,
      refusal(
        "journal_stream_invalid",
        "the journal writes an accounting control stream of the run store's own scope",
        ["config", "stream"],
      ),
    );
  }
  const store = deps.store.describe().capabilities;
  if (!store.conditionalControlAppend || !store.atomicFencedAppend) {
    throw new RefusedError(
      PART,
      refusal(
        "journal_cas_unavailable",
        "a durable journal needs the store's conditional control append",
        ["deps", "store"],
      ),
    );
  }
  const committed: CommittedEntry[] = [];
  for (const [i, e] of (deps.history ?? []).entries()) {
    if (
      key(e.stream) !== key(c.stream) ||
      e.seq !== i + 1 ||
      !KINDS.includes(e.kind as JournalKind)
    ) {
      throw new RefusedError(
        PART,
        refusal(
          "journal_history_invalid",
          "the history is this stream's own budget records, from its first, in order",
          ["deps", "history", i],
        ),
      );
    }
    committed.push({
      entry: { kind: e.kind, body: e.payload } as JournalEntry,
      record: { stream: e.stream, seq: e.seq, hash: e.hash },
    });
  }
  let diverged = false;
  const queue = serial();
  return {
    stream: c.stream,
    capabilities: () => ({
      durable: store.durableCommit,
      fencedCAS: true,
      atomicCursorAndBalance: true,
      atomicTransfer: false,
      postTerminalEvidence: false,
      limits: store.limits,
    }),
    entries: () => committed.slice(),
    transact: (entry, options) =>
      queue(async (): Promise<JournalOutcome> => {
        if (diverged) {
          return {
            kind: "failed",
            refusal: refusal(
              "journal_diverged",
              "another writer reached the journal's stream; take the journal over from its history",
            ),
          };
        }
        const refused = conflict(revisions(committed), entry);
        if (refused) {
          return refused;
        }
        const draft = {
          kind: entry.kind,
          schema: BUDGET_EVENT_SCHEMAS[entry.kind],
          payload: entry.body,
        } as unknown as EventDraft;
        let receipt;
        try {
          receipt = await deps.sink.append([draft], options);
        } catch (e) {
          if (e instanceof HeniochosError) {
            return {
              kind: "failed",
              refusal: refusal(
                "journal_append_failed",
                `the accounting append wrote nothing (${e.code})`,
              ),
            };
          }
          throw e;
        }
        const record: RecordRef = { stream: c.stream, seq: receipt.last, hash: receipt.head.hash };
        diverged = receipt.first !== receipt.last || receipt.last !== committed.length + 1;
        committed.push({ entry, record });
        return { kind: "committed", record };
      }),
  };
}
