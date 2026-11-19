/**
 * The `BudgetMeter` seam (SD-033; ADR-053; spec §4.1 and §5.3; T3 §4.1–§4.2, X1 §6), C0 slice:
 * declared here over the generated types of the records it carries; `budget` implements it (T36),
 * and the kernel, a hand-rolled loop and hosting adapters receive it injected. Every mutation is an
 * operation with its own `OperationRef` and resolves to the X1 `ControlOutcome`, so a lost reply is
 * looked up, never repeated as a second charge.
 */
import type { CallOptions } from "../cancellation.js";
import type {
  AccountRef,
  AccountingAdvance,
  BudgetDimension,
  ChargeCorrection,
  ControlOutcome,
  ExecutionEnvelopePolicy,
  FundingState,
  InFlightBound,
  OperationRef,
  Refusal,
  ReservationRequest,
  ReservationSettlement,
  ReservationTransfer,
} from "../generated/types.js";

export interface BudgetMeter {
  /** Reserves the declared vector durably before any external dispatch, or refuses; a reservation never exceeds the non-negative available balance. */
  reserve(
    request: ReservationRequest,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  /** Rebinds one funded reservation to a child, trial or activation; the same key and binding returns its receipt, a changed binding refuses. */
  transfer(
    transfer: ReservationTransfer,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  /** Folds one committed suffix: the cursor and the account delta commit together or not at all; a gap refuses without advancing. */
  account(
    advance: AccountingAdvance,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  /** A signed per-key correction of one charge; at C0 it refuses with a typed reason (REQ-OBS-310). */
  correct(
    correction: ChargeCorrection,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  /** Releases a reservation on its closure evidence; only proved-unused capacity returns to the account. */
  settle(
    settlement: ReservationSettlement,
    operation: OperationRef,
    options?: CallOptions,
  ): Promise<ControlOutcome>;
  /** The account's balances, holds and cursors. */
  view(account: AccountRef, options?: CallOptions): Promise<FundingState | Refusal>;
  /** Every held exposure with the tariff, retry and closure terms: the conservative bound hard admission uses. */
  exposure(account: AccountRef, options?: CallOptions): Promise<InFlightBound | Refusal>;
}

/** One budget dimension's ceiling in a resolved execution envelope (SD-191; ADR-072): a value in its unit, or `not-enforced`, never absent. */
export type Ceiling<D extends BudgetDimension = BudgetDimension> =
  ExecutionEnvelopePolicy["budget"][D];
