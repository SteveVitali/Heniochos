/**
 * The `BudgetMeter` (SD-066; ADR-151; REQ-OBS-306, -308, -322, -324, -325; T3 §4.1–§4.5, §5.4), C0
 * single-run slice: `contracts/run`'s seam, implemented over an injected `AccountingJournal`, and
 * nothing declared twice. The meter is a fold over the journal's committed entries, so a restarted
 * meter over the same journal has the same balances; the journal arbitrates every compare-and-set.
 * - **Reserve before dispatch.** `reserve` commits to the journal before it resolves (durably, on a
 *   durable journal), so a caller that dispatches only on an accepted reservation never dispatches
 *   unreserved. Only additive (counter)
 *   keys are reserved, against `available = A − C − R − P`, where `P` is the protected closure capacity.
 * - **Closure capacity.** Four independently sized pools (failure, skip, hold, release) that normal
 *   work never draws on; `reserveClosure` draws on one pool only.
 * - **The conserved cursor.** `account` folds one committed suffix `(from, through]` of the owner run's
 *   stream: the cursor, the source range and the balance transfer are one record. A gap is refused, a
 *   range at or below the cursor is a no-op, and the excess over the reservations is posted as
 *   overrun, never clipped.
 * - **Uncertain costs.** `hold` keeps a reservation unavailable for an abort, crash, lost receipt,
 *   erased evidence or inbox expiry; `settle` refuses it; only `reconcile`'s proved-unused, disjoint
 *   capacity is released.
 * - **C0 refusals.** `transfer` (carves are C1), `correct` (REQ-OBS-310), `restore` (REQ-OBS-311) and
 *   `late` (REQ-OBS-323) refuse with typed reasons, and a released reservation never resurrects.
 * Every outcome is X1's `ControlOutcome`: an operation replayed with its request returns its first
 * receipt, and with another request is refused `operation_conflict`, never charged twice.
 */
import {
  type AccountRef,
  type CallOptions,
  type Digest,
  type JsonValue,
  MIN_KEY_BYTES,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RequestCommitment,
  type Result,
  type RunRef,
  type StoreScope,
  callSignal,
  canonicalize,
  digest,
  err,
  keyedDigest,
  ok,
  refusal,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import {
  type AccountVector,
  type AccountingAdvance,
  type AccountingCursor,
  type BudgetAccountReconciledBody,
  type BudgetMeter,
  type ClosureAdmission,
  type ClosureDemand,
  type ClosureProfile,
  type ControlOutcome,
  type FundingState,
  type InFlightBound,
  type JournalLimits,
  type LedgerReader,
  type OperationRef,
  type ReservationRequest,
  type ReservationSettlement,
  type StoreCapabilities,
  evaluateClosure,
} from "@heniochos/contracts/run";
import { dimensionOf, isAdditive } from "./dimensions.js";
import {
  type AccountingJournal,
  BUDGET_EVENT_SCHEMAS,
  type CommittedEntry,
  type JournalCapabilities,
  type JournalEntry,
} from "./journal.js";

const PART = "budget";
/** The protected closure pools, each sized on its own (REQ-OBS-325). */
export const CLOSURE_POOLS = ["failure", "skip", "hold", "release"] as const;
export type ClosurePool = (typeof CLOSURE_POOLS)[number];
/** The uncertain-cost causes a reservation is held for until authoritative reconciliation (REQ-OBS-322). */
export const UNCERTAIN_CAUSES = [
  "abort",
  "crash",
  "lost-receipt",
  "erased-evidence",
  "inbox-expiry",
] as const;
export type UncertainCause = (typeof UNCERTAIN_CAUSES)[number];
/** The meter's closed refusal codes. */
export const METER_REFUSAL_CODES = [
  "account_open",
  "revision_stale",
  "operation_conflict",
  "amount_invalid",
  "dimension_not_additive",
  "dimension_unbudgeted",
  "owner_not_funded",
  "budget_exhausted",
  "closure_capacity_exhausted",
  "pool_unknown",
  "reservation_exists",
  "reservation_unknown",
  "reservation_closed",
  "reservation_held",
  "reservation_not_held",
  "stream_invalid",
  "range_empty",
  "range_gap",
  "cursor_stale",
  "cursor_mismatch",
  "advance_split_invalid",
  "settlement_unaccounted",
  "evidence_invalid",
  "cause_unknown",
  "reconciliation_not_disjoint",
  "transfer_unsupported",
  "correction_unsupported",
  "carve_restore_unsupported",
  "post_terminal_unsupported",
] as const;
type Code = (typeof METER_REFUSAL_CODES)[number];
const REASONS = {
  id: "heniochos/budget/meter-refusal@1",
  digest: unwrap(digest(METER_REFUSAL_CODES), PART),
};
const EVIDENCE_LIMIT = 4;

/** A scoped request commitment: the keyed digest a replay is matched on. */
export type RequestCommitter = (scope: StoreScope, request: unknown) => RequestCommitment;
/** The committer over the scope's request key (at least `MIN_KEY_BYTES` bytes) at its epoch. */
export function requestCommitter(key: Uint8Array, epoch: number): RequestCommitter {
  if (
    !(key instanceof Uint8Array) ||
    key.byteLength < MIN_KEY_BYTES ||
    !Number.isSafeInteger(epoch) ||
    epoch < 0
  ) {
    throw new RefusedError(
      PART,
      refusal(
        "request_key_invalid",
        `a request key is at least ${MIN_KEY_BYTES} bytes, at a non-negative epoch`,
      ),
    );
  }
  return (scope, request) => ({
    scope,
    domain: "scoped-request@1",
    epoch,
    digest: unwrap(keyedDigest(key, { scope, request }), PART),
  });
}

export interface BudgetMeterConfig {
  readonly account: AccountRef;
  /** The run the account funds: at C0, one run. */
  readonly owner: RunRef;
  /** The authorized vector `A`, closure capacity included. */
  readonly allocation: AccountVector;
  /** The protected closure pools, carved out of `A` and never available to normal work. */
  readonly closure?: Partial<Readonly<Record<ClosurePool, AccountVector>>>;
}
export interface BudgetMeterDeps {
  readonly journal: AccountingJournal;
  readonly commit: RequestCommitter;
  /** The run store's reader: when given, every record of an account step's suffix must be committed as named. */
  readonly reader?: LedgerReader;
}
interface Revised {
  readonly account: AccountRef;
  readonly reservation: ReservationRequest["reservation"];
  readonly evidence: readonly RecordRef[];
  readonly expectedRevision: number;
}
export interface HoldRequest extends Revised {
  readonly cause: UncertainCause;
}
/** An authoritative reconciliation of a held reservation: the consumption it establishes, and the capacity it proves unused and disjoint from it. */
export interface ReconcileRequest extends Revised {
  readonly consumed: AccountVector;
  readonly unused: AccountVector;
}
/** The four balances per key, the closure capacity, and the overrun and deficit stated apart, never clipped into another balance. */
export interface Balances {
  readonly authorized: AccountVector;
  readonly consumed: AccountVector;
  readonly reserved: AccountVector;
  readonly closure: AccountVector;
  readonly available: AccountVector;
  readonly overrun: AccountVector;
  readonly deficit: AccountVector;
}
/** `contracts/run`'s `BudgetMeter`, with the C0 operations beyond it. */
export interface AccountMeter extends BudgetMeter {
  /** Opens the account in the journal; nothing else is accepted before. */
  open(operation: OperationRef, options?: CallOptions): Promise<ControlOutcome>;
  /** Reserves from one protected closure pool only. */
  reserveClosure(
    request: ReservationRequest & { readonly pool: ClosurePool },
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  hold(
    request: HoldRequest,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  reconcile(
    request: ReconcileRequest,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  /** A carve restore: refused at C0 (REQ-OBS-311). */
  restore(
    request: unknown,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  /** Late billing, usage or stop evidence after the run's terminal event: refused at C0 (REQ-OBS-323). */
  late(request: unknown, operation: OperationRef, options?: CallOptions): Promise<ControlOutcome>;
}

type Vec = Map<string, bigint>;
type Pool = "work" | ClosurePool;
interface Reservation {
  readonly owner: RunRef;
  readonly pool: Pool;
  readonly record: RecordRef;
  remaining: Vec;
  state: "reserved" | "held" | "released";
  evidence: readonly RecordRef[];
}
interface Book {
  open: boolean;
  revision: number;
  head: RecordRef | undefined;
  owner: RunRef | undefined;
  allocation: Vec;
  pools: Record<ClosurePool, Vec>;
  committed: Vec;
  overrun: Vec;
  reservations: Map<string, Reservation>;
  cursors: Map<
    string,
    { cursor: AccountingCursor; ranges: { through: number; record: RecordRef }[] }
  >;
  operations: Map<string, { request: RequestCommitment; outcome: ControlOutcome }>;
}
type Plan =
  { readonly refuse: Code } | { readonly noop: RecordRef } | { readonly step: JournalEntry };

const key = (v: unknown): string => unwrap(canonicalize(v), PART);
const UINT = /^(?:0|[1-9][0-9]{0,127})$/u;
const toVec = (v: AccountVector | undefined): Vec =>
  new Map(Object.entries(v ?? {}).map(([k, n]) => [k, BigInt(n)]));
const fromVec = (v: Vec): AccountVector =>
  Object.fromEntries([...v].filter(([, n]) => n !== 0n).map(([k, n]) => [k, n.toString()]));
const get = (v: Vec, k: string): bigint => v.get(k) ?? 0n;
const add = (v: Vec, k: string, n: bigint): void => void v.set(k, get(v, k) + n);
const sum = (vs: readonly Vec[]): Vec => {
  const out: Vec = new Map();
  for (const v of vs) {
    for (const [k, n] of v) {
      add(out, k, n);
    }
  }
  return out;
};
/** A well-formed account vector: at most 24 keys, each a metered dimension, each amount a canonical integer. */
function checkVec(v: unknown): Vec | undefined {
  if (typeof v !== "object" || v === null || Array.isArray(v) || Object.keys(v).length > 24) {
    return undefined;
  }
  for (const [k, n] of Object.entries(v)) {
    if (
      dimensionOf(k) === undefined ||
      (k.startsWith("money:") && !/^money:[A-Z]{3}$/u.test(k)) ||
      typeof n !== "string" ||
      !UINT.test(n)
    ) {
      return undefined;
    }
  }
  return toVec(v as AccountVector);
}
const open = (b: Book): Reservation[] =>
  [...b.reservations.values()].filter((r) => r.state !== "released");
const poolTotal = (b: Book): Vec => sum(CLOSURE_POOLS.map((p) => b.pools[p]));
/** What normal work may still reserve, per key: `A − C − R − P`, which may be negative (a deficit). */
const headroom = (b: Book, k: string): bigint =>
  get(b.allocation, k) -
  get(b.committed, k) -
  get(sum(open(b).map((r) => r.remaining)), k) -
  get(poolTotal(b), k);

function emptyBook(): Book {
  return {
    open: false,
    revision: -1,
    head: undefined,
    owner: undefined,
    allocation: new Map(),
    pools: { failure: new Map(), skip: new Map(), hold: new Map(), release: new Map() },
    committed: new Map(),
    overrun: new Map(),
    reservations: new Map(),
    cursors: new Map(),
    operations: new Map(),
  };
}

/** Releases what remains of a reservation: to the account, or back to its closure pool. */
function release(b: Book, r: Reservation, amounts: Vec): void {
  for (const [k, n] of amounts) {
    add(r.remaining, k, -n);
    if (r.pool !== "work") {
      add(b.pools[r.pool], k, n);
    }
  }
  if ([...r.remaining.values()].every((n) => n === 0n)) {
    r.state = "released";
  }
}

const METHOD: Record<string, string> = {
  reserve: "reserve",
  account: "account",
  reconcile: "reconcile",
  release: "settle",
};
const methodOf = (e: JournalEntry): string => {
  if (e.kind === "budget.account.opened") {
    return "open";
  }
  if (e.kind === "budget.reservation.held") {
    return "hold";
  }
  return e.body.kind === "reserve" && e.body.pool !== "work"
    ? "reserveClosure"
    : (METHOD[e.body.kind] as string);
};

/** Folds one committed entry of this account into the book: the meter's only state change. */
function apply(b: Book, { entry, record }: CommittedEntry, stream: RecordRef["stream"]): void {
  const e = entry;
  b.revision = e.body.revision;
  b.head = record;
  b.operations.set(e.body.operation.id, {
    request: e.body.request,
    outcome: {
      kind: "accepted",
      receipt: {
        accepted: record,
        result: { revision: e.body.revision },
        operation: e.body.operation,
        binding: {
          schema: BUDGET_EVENT_SCHEMAS[e.kind],
          target: stream,
          method: methodOf(e),
          requestDigest: e.body.request,
        },
        targets: [],
        replayed: false,
      },
    },
  });
  if (e.kind === "budget.account.opened") {
    Object.assign(b, { open: true, owner: e.body.owner, allocation: toVec(e.body.allocation) });
    for (const p of CLOSURE_POOLS) {
      b.pools[p] = toVec(e.body.closure[p]);
    }
    return;
  }
  if (e.kind === "budget.reservation.held") {
    const r = b.reservations.get(e.body.reservation) as Reservation;
    Object.assign(r, { state: "held", evidence: e.body.evidence });
    return;
  }
  const s = e.body;
  if (s.kind === "reserve") {
    const amount = toVec(s.amount);
    if (s.pool !== "work") {
      for (const [k, n] of amount) {
        add(b.pools[s.pool], k, -n);
      }
    }
    b.reservations.set(s.reservation, {
      owner: s.owner,
      pool: s.pool,
      record,
      remaining: amount,
      state: "reserved",
      evidence: [record],
    });
  } else if (s.kind === "account") {
    // The consumption moves out of the owner's open reservations in reservation order, and C takes it with the uncovered overrun.
    for (const [k, n] of toVec(s.consumed)) {
      let need = n;
      for (const r of open(b)) {
        const take = need < get(r.remaining, k) ? need : get(r.remaining, k);
        add(r.remaining, k, -take);
        need -= take;
      }
      add(b.committed, k, n);
    }
    for (const [k, n] of toVec(s.overrun)) {
      add(b.committed, k, n);
      add(b.overrun, k, n);
    }
    const c = b.cursors.get(key(s.stream)) ?? {
      cursor: { stream: s.stream, head: s.from },
      ranges: [],
    };
    b.cursors.set(key(s.stream), {
      cursor: { stream: s.stream, head: s.through },
      ranges: [...c.ranges, { through: s.through.seq, record }],
    });
  } else if (s.kind === "reconcile") {
    const r = b.reservations.get(s.reservation) as Reservation;
    for (const [k, n] of toVec(s.consumed)) {
      add(r.remaining, k, -n);
      add(b.committed, k, n);
    }
    release(b, r, toVec(s.unused));
  } else {
    const r = b.reservations.get(s.reservation) as Reservation;
    release(b, r, toVec(s.released));
    r.state = "released";
  }
}

/** The account's balances (REQ-OBS-306): what is authorized, consumed and reserved, what normal work may still reserve, and the overrun and deficit apart. */
export function balances(state: FundingState): Balances {
  const [a, c, r, p] = [
    state.allocation,
    state.committed,
    state.reserved,
    state.closureReserve,
  ].map(toVec) as [Vec, Vec, Vec, Vec];
  const available: Vec = new Map();
  const deficit: Vec = new Map();
  for (const k of new Set([...a.keys(), ...c.keys(), ...r.keys(), ...p.keys()])) {
    const free = get(a, k) - get(c, k) - get(r, k) - get(p, k);
    (free >= 0n ? available : deficit).set(k, free >= 0n ? free : -free);
  }
  return {
    authorized: state.allocation,
    consumed: state.committed,
    reserved: state.reserved,
    closure: state.closureReserve,
    available: Object.fromEntries([...available].map(([k, n]) => [k, n.toString()])),
    overrun: state.observedOverrun,
    deficit: fromVec(deficit),
  };
}

/**
 * Admits an atomic-closure claim (REQ-OBS-324) only over public journal limits and known serialized
 * maxima for every transition the profile declares: limits the journal cannot state refuse
 * `journal_limits_unknown`, an unknown maximum `closure_maximum_unknown`; then T9's `evaluateClosure`
 * decides the fit against those limits.
 */
export function admitClosure(
  capabilities: JournalCapabilities,
  profile: ClosureProfile,
  demand: ClosureDemand,
): ClosureAdmission | Refusal {
  if (capabilities.limits === "unknown") {
    return refusal(
      "journal_limits_unknown",
      "an atomic-closure claim needs the journal's public limits",
    );
  }
  const at = profile.transitions.findIndex((t) => t.maxEncodedBytes === "unknown");
  if (at >= 0) {
    return {
      kind: "refused",
      code: "closure_maximum_unknown",
      reason: "every closure transition needs its canonical serialized maximum",
      path: ["profile", "transitions", at],
    };
  }
  // `evaluateClosure` reads only the store's journal limits, which the journal states.
  return evaluateClosure(profile, { limits: capabilities.limits } as StoreCapabilities, demand);
}

/** A post-dispatch result closed as itself when its record fits, or by a bounded reference to its authoritative receipt. */
export type ClosedResult =
  | { readonly kind: "inline"; readonly result: JsonValue; readonly bytes: number }
  | {
      readonly kind: "reference";
      readonly receipt: RecordRef;
      readonly digest: Digest;
      readonly bytes: number;
    };

/**
 * Closes a result produced after dispatch (REQ-OBS-325): inline when its canonical bytes fit the
 * journal's record limit, otherwise by a bounded reference (the authoritative receipt, the result's
 * digest and size). It takes the result, never its producer, so closing never runs the producer again.
 */
export function closeResult(
  result: JsonValue,
  receipt: RecordRef,
  limits: JournalLimits | "unknown",
): Result<ClosedResult, Refusal> {
  const text = canonicalize(result);
  if (!text.ok) {
    return err(text.error);
  }
  const bytes = new TextEncoder().encode(text.value).length;
  if (limits !== "unknown" && bytes <= limits.maxRecordBytes) {
    return ok({ kind: "inline", result, bytes });
  }
  return ok({ kind: "reference", receipt, digest: unwrap(digest(result), PART), bytes });
}

const CONFIG = {
  type: "object",
  required: ["account", "owner", "allocation"],
  additionalProperties: false,
  properties: {
    account: { type: "object" },
    owner: { type: "object" },
    allocation: { type: "object" },
    closure: {
      type: "object",
      additionalProperties: false,
      properties: Object.fromEntries(CLOSURE_POOLS.map((p) => [p, { type: "object" }])),
    },
  },
} as const;

/** The meter of one account over `deps.journal`. */
export function createBudgetMeter(config: BudgetMeterConfig, deps: BudgetMeterDeps): AccountMeter {
  const c = validateConfig<BudgetMeterConfig>(PART, CONFIG, config);
  requireSeams(PART, deps, ["journal", "commit"]);
  const allocation = checkVec(c.allocation);
  const closure = CLOSURE_POOLS.map((p) => checkVec(c.closure?.[p] ?? {}));
  if (!allocation || closure.includes(undefined) || ![...allocation.keys()].every(isAdditive)) {
    throw new RefusedError(
      PART,
      refusal(
        "config_invalid",
        "the allocation and closure pools are account vectors of additive keys",
        ["config"],
      ),
    );
  }
  for (const [k, n] of sum(closure as Vec[])) {
    if (n > get(allocation, k)) {
      throw new RefusedError(
        PART,
        refusal("config_invalid", "the closure pools are carved out of the allocation", [
          "config",
          "closure",
        ]),
      );
    }
  }
  const account = key(c.account);
  const { journal } = deps;
  const book = emptyBook();
  let folded = 0;
  const refusals = new Map<string, { request: RequestCommitment; outcome: ControlOutcome }>();
  /** The book after every committed entry of this account. */
  const sync = (): Book => {
    const entries = journal.entries();
    for (; folded < entries.length; folded += 1) {
      const e = entries[folded] as CommittedEntry;
      if (key(e.entry.body.account) === account) {
        apply(book, e, journal.stream);
      }
    }
    return book;
  };
  const reason = (code: string) => ({ code, schema: REASONS });

  async function run(
    method: string,
    request: unknown,
    operation: OperationRef,
    options: CallOptions | undefined,
    plan: (b: Book, requestDigest: RequestCommitment) => Plan | Promise<Plan>,
  ): Promise<ControlOutcome> {
    callSignal(options)?.throwIfAborted();
    const requestDigest = deps.commit(operation.scope, { method, request });
    const replay = (b: Book): ControlOutcome | undefined => {
      const prior = b.operations.get(operation.id) ?? refusals.get(operation.id);
      if (!prior) {
        return undefined;
      }
      if (key(prior.request) !== key(requestDigest)) {
        return {
          kind: "refused",
          reason: reason("operation_conflict"),
          fence:
            prior.outcome.kind === "accepted"
              ? prior.outcome.receipt.accepted
              : (b.head as RecordRef),
          operation,
          requestDigest,
          definitive: true,
        };
      }
      return prior.outcome.kind === "accepted"
        ? { kind: "accepted", receipt: { ...prior.outcome.receipt, replayed: true } }
        : prior.outcome;
    };
    const refuse = (b: Book, code: Code): ControlOutcome => {
      const outcome: ControlOutcome = {
        kind: "refused",
        reason: reason(code),
        fence: b.head as RecordRef,
        operation,
        requestDigest,
        definitive: true,
      };
      refusals.set(operation.id, { request: requestDigest, outcome });
      return outcome;
    };
    const b = sync();
    const prior = replay(b);
    if (prior) {
      return prior;
    }
    const named = (request as { readonly account?: unknown } | null)?.account;
    if (method !== "open" && (!b.open || (named !== undefined && key(named) !== account))) {
      throw new RefusedError(
        PART,
        refusal(
          b.open ? "account_unknown" : "account_not_open",
          "the meter answers only for the account it has opened",
        ),
      );
    }
    const p = await plan(b, requestDigest);
    if ("refuse" in p) {
      return refuse(b, p.refuse);
    }
    if ("noop" in p) {
      return {
        kind: "accepted",
        receipt: {
          accepted: p.noop,
          result: { revision: b.revision, noop: true },
          operation,
          binding: {
            schema: BUDGET_EVENT_SCHEMAS["budget.account.reconciled"],
            target: journal.stream,
            method,
            requestDigest,
          },
          targets: [],
          replayed: false,
        },
      };
    }
    const r = await journal.transact(p.step, options);
    const after = sync();
    if (r.kind === "failed") {
      return { kind: "unknown", reason: reason(r.refusal.code), operation, requestDigest };
    }
    // Committed: the fold recorded this operation's first receipt. A conflict: another call moved the account first.
    return r.kind === "committed"
      ? (after.operations.get(operation.id)?.outcome as ControlOutcome)
      : (replay(after) ?? refuse(after, "revision_stale"));
  }

  /** The common head of a step body, at the book's revision. */
  const head = (b: Book, operation: OperationRef, request: RequestCommitment) => ({
    account: c.account,
    operation,
    request,
    before: b.revision,
    revision: b.revision + 1,
  });
  const reconciled = (body: BudgetAccountReconciledBody): Plan => ({
    step: { kind: "budget.account.reconciled", body },
  });
  /** The checks every step on an existing reservation shares. */
  const target = (b: Book, r: Revised): Code | Reservation => {
    if (r.expectedRevision !== b.revision) {
      return "revision_stale";
    }
    const res = b.reservations.get(r.reservation);
    if (!res) {
      return "reservation_unknown";
    }
    if (res.state === "released") {
      return "reservation_closed";
    }
    return Array.isArray(r.evidence) &&
      r.evidence.length >= 1 &&
      r.evidence.length <= EVIDENCE_LIMIT
      ? res
      : "evidence_invalid";
  };

  function reservePlan(req: ReservationRequest, pool: Pool) {
    return (b: Book, request: RequestCommitment, operation: OperationRef): Plan => {
      if (req.expectedRevision !== b.revision) {
        return { refuse: "revision_stale" };
      }
      const existing = b.reservations.get(req.reservation);
      if (existing) {
        return {
          refuse: existing.state === "released" ? "reservation_closed" : "reservation_exists",
        };
      }
      if (key(req.owner) !== key(b.owner)) {
        return { refuse: "owner_not_funded" };
      }
      const amount = checkVec(req.amount);
      if (!amount || amount.size === 0) {
        return { refuse: "amount_invalid" };
      }
      for (const [k, n] of amount) {
        if (!isAdditive(k)) {
          return { refuse: "dimension_not_additive" };
        }
        if (!b.allocation.has(k)) {
          return { refuse: "dimension_unbudgeted" };
        }
        if (pool === "work" ? n > headroom(b, k) : n > get(b.pools[pool], k)) {
          return { refuse: pool === "work" ? "budget_exhausted" : "closure_capacity_exhausted" };
        }
      }
      return reconciled({
        ...head(b, operation, request),
        kind: "reserve",
        reservation: req.reservation,
        owner: req.owner,
        binding: req.binding,
        pool,
        amount: fromVec(amount),
      });
    };
  }

  function accountPlan(adv: AccountingAdvance) {
    return async (
      b: Book,
      request: RequestCommitment,
      operation: OperationRef,
      options?: CallOptions,
    ): Promise<Plan> => {
      const stream = adv.through?.stream;
      if (
        key(adv.from?.stream) !== key(stream) ||
        stream.kind !== "run" ||
        key(stream.ref) !== key(b.owner)
      ) {
        return { refuse: "stream_invalid" };
      }
      const at = b.cursors.get(key(stream));
      const cursor: { readonly seq: number; readonly hash?: string } = at?.cursor.head ?? {
        seq: 0,
      };
      const revision = b.revision;
      if (adv.through.head.seq <= adv.from.head.seq) {
        return { refuse: "range_empty" };
      }
      if (adv.through.head.seq <= cursor.seq) {
        return {
          noop:
            at?.ranges.find((x) => x.through >= adv.through.head.seq)?.record ??
            (b.head as RecordRef),
        };
      }
      if (adv.expectedRevision !== b.revision) {
        return { refuse: "revision_stale" };
      }
      if (adv.from.head.seq > cursor.seq) {
        return { refuse: "range_gap" };
      }
      if (adv.from.head.seq < cursor.seq) {
        return { refuse: "cursor_stale" };
      }
      if (at && adv.from.head.hash !== cursor.hash) {
        return { refuse: "cursor_mismatch" };
      }
      const n = adv.through.head.seq - adv.from.head.seq;
      // Read as `unknown`, so the check does not widen the declared suffix to `any[]`.
      const suffix = Array.isArray(adv.suffix as unknown) ? adv.suffix : [];
      const contiguous =
        suffix.length === n &&
        suffix.every(
          (r, i) => key(r.stream) === key(stream) && r.seq === adv.from.head.seq + 1 + i,
        ) &&
        suffix.at(-1)?.hash === adv.through.head.hash;
      if (!contiguous) {
        return { refuse: "range_gap" };
      }
      if (
        deps.reader &&
        !(await committedAsNamed(deps.reader, stream.ref, suffix, adv.from.head.seq, options))
      ) {
        return { refuse: "range_gap" };
      }
      // The book may have moved while the store was read: a plan is made at one revision only.
      if (b.revision !== revision) {
        return { refuse: "revision_stale" };
      }
      const consumed = checkVec(adv.consumed);
      const overrun = checkVec(adv.overrun);
      if (!consumed || !overrun) {
        return { refuse: "amount_invalid" };
      }
      for (const k of new Set([...consumed.keys(), ...overrun.keys()])) {
        if (!isAdditive(k)) {
          return { refuse: "dimension_not_additive" };
        }
        if (!b.allocation.has(k)) {
          return { refuse: "dimension_unbudgeted" };
        }
        const reserved = get(sum(open(b).map((r) => r.remaining)), k);
        // Consumption comes out of the reservations first; only what exceeds them is overrun, so neither hides the other.
        if (
          get(consumed, k) > reserved ||
          (get(overrun, k) > 0n && get(consumed, k) !== reserved)
        ) {
          return { refuse: "advance_split_invalid" };
        }
      }
      return reconciled({
        ...head(b, operation, request),
        kind: "account",
        stream,
        from: adv.from.head,
        through: adv.through.head,
        records: n,
        suffix: unwrap(digest(suffix), PART),
        consumed: fromVec(consumed),
        overrun: fromVec(overrun),
      });
    };
  }

  const refuseWith = (code: Code) => (): Plan => ({ refuse: code });
  const meter: AccountMeter = {
    open: (operation, options) =>
      // The request commits to everything the account opens with, so a different opening of the same account conflicts.
      run(
        "open",
        { account: c.account, owner: c.owner, allocation: c.allocation, closure: c.closure ?? {} },
        operation,
        options,
        (b, request) =>
          b.open
            ? { refuse: "account_open" }
            : {
                step: {
                  kind: "budget.account.opened",
                  body: {
                    account: c.account,
                    operation,
                    request,
                    revision: 0,
                    owner: c.owner,
                    allocation: fromVec(allocation),
                    closure: Object.fromEntries(
                      CLOSURE_POOLS.map((p, i) => [p, fromVec(closure[i] as Vec)]),
                    ) as Record<ClosurePool, AccountVector>,
                  },
                },
              },
      ),
    reserve: (req, operation, options) =>
      run("reserve", req, operation, options, (b, r) => reservePlan(req, "work")(b, r, operation)),
    reserveClosure: (req, operation, options) =>
      run("reserveClosure", req, operation, options, (b, r) =>
        CLOSURE_POOLS.includes(req.pool)
          ? reservePlan(req, req.pool)(b, r, operation)
          : { refuse: "pool_unknown" },
      ),
    account: (adv, operation, options) =>
      run("account", adv, operation, options, (b, r) => accountPlan(adv)(b, r, operation, options)),
    settle: (s: ReservationSettlement, operation, options) =>
      run("settle", s, operation, options, (b, request) => {
        const res = target(b, { ...s, evidence: s.proof });
        if (typeof res === "string") {
          return { refuse: res };
        }
        if (res.state === "held") {
          return { refuse: "reservation_held" };
        }
        const accounted = b.cursors.get(key({ kind: "run", ref: res.owner }))?.cursor.head.seq ?? 0;
        if (
          !s.proof.every(
            (p) => key(p.stream) === key({ kind: "run", ref: res.owner }) && p.seq <= accounted,
          )
        ) {
          return { refuse: "settlement_unaccounted" };
        }
        return reconciled({
          ...head(b, operation, request),
          kind: "release",
          reservation: s.reservation,
          released: fromVec(res.remaining),
          proof: s.proof,
        });
      }),
    hold: (h, operation, options) =>
      run("hold", h, operation, options, (b, request) => {
        const res = target(b, h);
        if (typeof res === "string") {
          return { refuse: res };
        }
        if (res.state === "held") {
          return { refuse: "reservation_held" };
        }
        if (!UNCERTAIN_CAUSES.includes(h.cause)) {
          return { refuse: "cause_unknown" };
        }
        return {
          step: {
            kind: "budget.reservation.held",
            body: {
              ...head(b, operation, request),
              reservation: h.reservation,
              cause: h.cause,
              held: fromVec(res.remaining),
              evidence: h.evidence,
            },
          },
        };
      }),
    reconcile: (rq, operation, options) =>
      run("reconcile", rq, operation, options, (b, request) => {
        const res = target(b, rq);
        if (typeof res === "string") {
          return { refuse: res };
        }
        if (res.state !== "held") {
          return { refuse: "reservation_not_held" };
        }
        const consumed = checkVec(rq.consumed);
        const unused = checkVec(rq.unused);
        if (!consumed || !unused) {
          return { refuse: "amount_invalid" };
        }
        // Disjoint: the established consumption and the proved-unused capacity never overlap, so together they fit within what is held.
        for (const k of new Set([...consumed.keys(), ...unused.keys()])) {
          if (get(consumed, k) + get(unused, k) > get(res.remaining, k)) {
            return { refuse: "reconciliation_not_disjoint" };
          }
        }
        return reconciled({
          ...head(b, operation, request),
          kind: "reconcile",
          reservation: rq.reservation,
          consumed: fromVec(consumed),
          unused: fromVec(unused),
          evidence: rq.evidence,
        });
      }),
    transfer: (t, operation, options) =>
      run("transfer", t, operation, options, refuseWith("transfer_unsupported")),
    correct: (k, operation, options) =>
      run("correct", k, operation, options, refuseWith("correction_unsupported")),
    restore: (r, operation, options) =>
      run("restore", r, operation, options, refuseWith("carve_restore_unsupported")),
    late: (l, operation, options) =>
      run("late", l, operation, options, refuseWith("post_terminal_unsupported")),
    async view(ref, options) {
      callSignal(options)?.throwIfAborted();
      const b = sync();
      if (key(ref) !== account || !b.open) {
        return refusal(
          b.open ? "account_unknown" : "account_not_open",
          "the meter answers only for the account it has opened",
        );
      }
      const res = open(b);
      const state = [...b.allocation.keys()].some((k) => headroom(b, k) < 0n)
        ? "deficit"
        : res.some((r) => r.state === "held")
          ? "held"
          : "active";
      return {
        account: c.account,
        revision: b.revision,
        allocation: fromVec(b.allocation),
        committed: fromVec(b.committed),
        reserved: fromVec(sum(res.map((r) => r.remaining))),
        closureReserve: fromVec(poolTotal(b)),
        observedOverrun: fromVec(b.overrun),
        state,
        cursors: [...b.cursors.values()].map((x) => x.cursor),
      };
    },
    async exposure(ref, options) {
      callSignal(options)?.throwIfAborted();
      const b = sync();
      if (key(ref) !== account || !b.open) {
        return refusal(
          b.open ? "account_unknown" : "account_not_open",
          "the meter answers only for the account it has opened",
        );
      }
      const res = [...b.reservations].filter(([, r]) => r.state !== "released");
      const exposures = res.map(([id, r]) => ({
        account: c.account,
        reservation: id as never,
        amount: fromVec(r.remaining),
        cause: r.state === "held" ? ("outcome-unknown" as const) : ("dispatched" as const),
        evidence: r.evidence,
      }));
      const bound: InFlightBound = {
        account: c.account,
        exposures,
        tariff: {},
        retry: {},
        closure: fromVec(poolTotal(b)),
        bound: fromVec(sum([...res.map(([, r]) => r.remaining), poolTotal(b)])),
      };
      return bound;
    },
  };
  return meter;
}

/** Whether the store holds exactly `suffix` after `after` in the run's stream: each position present, with the hash the range names. */
async function committedAsNamed(
  reader: LedgerReader,
  run: RunRef,
  suffix: readonly RecordRef[],
  after: number,
  options?: CallOptions,
): Promise<boolean> {
  const until = after + suffix.length;
  let i = 0;
  for await (const e of reader.events(run, {
    ...options,
    after: after as never,
    until: until as never,
  })) {
    const want = suffix[i];
    if (e.seq !== want?.seq || e.hash !== want.hash) {
      return false;
    }
    i += 1;
  }
  return i === suffix.length;
}
