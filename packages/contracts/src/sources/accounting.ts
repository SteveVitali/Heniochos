/**
 * Accounting values and records (SD-033; ADR-053; REQ-ARCH-212; X1 §6, T3 §3.2–§3.4 and §4.2), C0
 * slice: the one TypeBox source of each shape. Amounts are exact: a `UInt` is a canonical decimal
 * integer string, a `Decimal` a bounded signed coefficient with a scale, `Money` a decimal in one
 * currency. Unknown is a state, never zero. Every charge keeps one original identity; a transfer
 * rebinds one funded reservation and never funds twice. Declarations only: T34 implements the
 * arithmetic, T36 the meter and journal. Off the export map (ADR-023).
 */
import { type TSchema, Type } from "typebox";
import { RESOURCE_DIMENSIONS } from "../accounting.js";
import {
  digest,
  eventRef,
  head,
  id,
  literals,
  object,
  recordRef,
  runRef,
  safeUInt,
  scope,
  streamRef,
} from "./identity.js";
import { reason } from "./outcomes.js";

type Dimension = keyof typeof RESOURCE_DIMENSIONS;
export const DIMENSIONS = Object.keys(RESOURCE_DIMENSIONS) as [Dimension, ...Dimension[]];
/** Every dimension but money: each amount an integer count of the dimension's unit. */
export const COUNT_DIMENSIONS = DIMENSIONS.filter((d) => d !== "money") as [
  Exclude<Dimension, "money">,
  ...Exclude<Dimension, "money">[],
];

export const uint = (o: { $id?: string } = {}) =>
  Type.String({ pattern: "^(?:0|[1-9][0-9]*)$", maxLength: 128, ...o });
/** A signed coefficient of at most 128 digits, no leading zero and no negative zero, times 10^-scale (scale 0–18). */
export const decimal = ($id?: string) =>
  object(
    {
      coefficient: Type.String({ pattern: "^(?:0|-?[1-9][0-9]{0,127})$" }),
      scale: Type.Integer({ minimum: 0, maximum: 18 }),
    },
    $id,
  );
/** An ISO 4217 alphabetic code; whether the account admits it is the meter's check. */
export const currency = () => Type.String({ pattern: "^[A-Z]{3}$" });
export const money = ($id?: string) => object({ currency: currency(), amount: decimal() }, $id);
export const dimension = ($id?: string) =>
  Type.Union(literals(DIMENSIONS).anyOf, $id ? { $id } : {});

const evidence = () => Type.Array(recordRef());
const BASES = ["measured", "reported", "derived", "estimated"] as const;
const MISSING = ["not_reported", "not_captured", "scope_gap"] as const;
const UNKNOWN = ["suspect_zero", "inconsistent", "aborted", "unresolved", "unsupported"] as const;
export const knownFields = <V extends TSchema>(value: V) => ({
  state: Type.Literal("known"),
  value,
  basis: literals(BASES),
  evidence: evidence(),
});
export const missingFields = () => ({
  state: Type.Literal("missing"),
  reason: literals(MISSING),
  evidence: evidence(),
});
export const unknownFields = () => ({
  state: Type.Literal("unknown"),
  reason: literals(UNKNOWN),
  evidence: evidence(),
});
/** An instance of `Value<T>`: the value's three states, each closed, so an unknown is never a number. */
export const valueOf = <V extends TSchema>(v: V) =>
  Type.Union([object(knownFields(v)), object(missingFields()), object(unknownFields())]);

export const accountRef = ($id?: string) =>
  object({ scope: scope(), id: id("budget-account") }, $id);
export const chargeRef = ($id?: string) => object({ scope: scope(), id: id("charge") }, $id);

export const UIntSchema = uint({ $id: "heniochos/uint@1" });
export const DecimalSchema = decimal("heniochos/decimal@1");
export const MoneySchema = money("heniochos/money@1");
export const ResourceDimensionSchema = dimension("heniochos/resource-dimension@1");
export const AccountRefSchema = accountRef("heniochos/account-ref@1");
export const ChargeRefSchema = chargeRef("heniochos/charge-ref@1");

export const accountingSources = {
  UInt: UIntSchema,
  Decimal: DecimalSchema,
  Money: MoneySchema,
  ResourceDimension: ResourceDimensionSchema,
  AccountRef: AccountRefSchema,
  ChargeRef: ChargeRefSchema,
} as const;

// ---- Funding, transfer and the conserved cursor (`contracts/run`; X1 §6, T3 §4.2) ----

/** An amount per account key: a count dimension, or `money:<currency>` in the account's declared quantum. */
const ACCOUNT_KEY = `^(?:${COUNT_DIMENSIONS.join("|")}|money:[A-Z]{3})$`;
export const vector = ($id?: string) =>
  Type.Record(Type.String({ pattern: ACCOUNT_KEY }), uint(), {
    additionalProperties: false,
    ...($id ? { $id } : {}),
  });
/** The same vector bounded for a ledger body (T36): at most 24 keys, each amount at most 128 digits by pattern, so its kind's `maxBodyBytes` derives. */
export const boundedVector = () =>
  Type.Record(
    Type.String({ pattern: ACCOUNT_KEY }),
    Type.String({ pattern: "^(?:0|[1-9][0-9]{0,127})$" }),
    { additionalProperties: false, maxProperties: 24 },
  );
const reservation = () => id("reservation");
const revision = () => safeUInt();
const cursor = ($id?: string) => object({ stream: streamRef(), head: head() }, $id);

export const AccountVectorSchema = vector("heniochos/account-vector@1");
/** The original charge identity, minted at the durable intended call or attempt and tied to its run event (T3 §3.3 rule 7). */
const chargeIdentity = ($id?: string) => object({ charge: chargeRef(), minted: eventRef() }, $id);
export const ChargeIdentitySchema = chargeIdentity("heniochos/charge-identity@1");
/**
 * A posted charge. Funded through a transfer or not, it carries the one original identity: there
 * is no member for a second one, so a projection or a parent's inclusive view unions charge
 * identities and never bills a charge again.
 */
export const ChargePostingSchema = object(
  {
    charge: chargeIdentity(),
    account: accountRef(),
    amount: vector(),
    posted: recordRef(),
    via: Type.Union([
      object({ kind: Type.Literal("direct") }),
      object({ kind: Type.Literal("transfer"), reservation: reservation(), from: accountRef() }),
    ]),
  },
  "heniochos/charge-posting@1",
);
/** Rebinds one funded reservation from `from` to `to` for one target run and binding; it never subtracts a second carve. */
export const ReservationTransferSchema = object(
  {
    from: accountRef(),
    to: accountRef(),
    reservation: reservation(),
    amount: vector(),
    target: runRef(),
    binding: digest(),
    expectedRevision: revision(),
  },
  "heniochos/reservation-transfer@1",
);
/** The account's four balances, closure reserve and observed overrun, per key; overrun is never hidden by clipping. */
export const FundingStateSchema = object(
  {
    account: accountRef(),
    revision: revision(),
    allocation: vector(),
    committed: vector(),
    reserved: vector(),
    closureReserve: vector(),
    observedOverrun: vector(),
    state: literals(["active", "held", "deficit", "released"] as const),
    cursors: Type.Array(cursor()),
  },
  "heniochos/funding-state@1",
);
export const AccountingCursorSchema = cursor("heniochos/accounting-cursor@1");
/**
 * One atomic accounting step: the committed suffix `(from, through]` of one stream, folded into the
 * account at `expectedRevision`. The cursor move, the consumption moved from reserved to committed
 * and the uncovered overrun are one record, so the cursor never advances without its delta.
 */
export const AccountingAdvanceSchema = object(
  {
    account: accountRef(),
    expectedRevision: revision(),
    from: cursor(),
    through: cursor(),
    suffix: Type.Array(recordRef(), { minItems: 1 }),
    consumed: vector(),
    overrun: vector(),
  },
  "heniochos/accounting-advance@1",
);
/** One held exposure: a reservation that stays unavailable until its outcome is known (unknown outstanding exposure holds). */
const heldExposure = ($id?: string) =>
  object(
    {
      account: accountRef(),
      reservation: reservation(),
      amount: vector(),
      cause: literals(["dispatched", "outcome-unknown", "closure", "reconciliation"] as const),
      evidence: evidence(),
    },
    $id,
  );
export const HeldExposureSchema = heldExposure("heniochos/held-exposure@1");
/** The all-in-flight bound: every held exposure plus tariff, retry and closure terms, never a one-call overshoot assumption. */
export const InFlightBoundSchema = object(
  {
    account: accountRef(),
    exposures: Type.Array(heldExposure()),
    tariff: vector(),
    retry: vector(),
    closure: vector(),
    bound: vector(),
  },
  "heniochos/in-flight-bound@1",
);
export const ReservationRequestSchema = object(
  {
    account: accountRef(),
    owner: runRef(),
    reservation: reservation(),
    amount: vector(),
    binding: digest(),
    expectedRevision: revision(),
  },
  "heniochos/reservation-request@1",
);
export const ReservationSettlementSchema = object(
  {
    account: accountRef(),
    reservation: reservation(),
    proof: Type.Array(recordRef(), { minItems: 1 }),
    expectedRevision: revision(),
  },
  "heniochos/reservation-settlement@1",
);
/** A signed per-key correction of one charge (T3 §4.3); never one scalar credit across unrelated keys. */
export const ChargeCorrectionSchema = object(
  {
    correction: id("correction"),
    charge: chargeRef(),
    account: accountRef(),
    prior: Type.Optional(recordRef()),
    evidence: digest(),
    reason: reason(),
    delta: Type.Record(Type.String({ pattern: ACCOUNT_KEY }), decimal(), {
      additionalProperties: false,
      minProperties: 1,
    }),
  },
  "heniochos/charge-correction@1",
);

export const budgetSources = {
  AccountVector: AccountVectorSchema,
  ChargeIdentity: ChargeIdentitySchema,
  ChargePosting: ChargePostingSchema,
  ReservationTransfer: ReservationTransferSchema,
  FundingState: FundingStateSchema,
  AccountingCursor: AccountingCursorSchema,
  AccountingAdvance: AccountingAdvanceSchema,
  HeldExposure: HeldExposureSchema,
  InFlightBound: InFlightBoundSchema,
  ReservationRequest: ReservationRequestSchema,
  ReservationSettlement: ReservationSettlementSchema,
  ChargeCorrection: ChargeCorrectionSchema,
} as const;
