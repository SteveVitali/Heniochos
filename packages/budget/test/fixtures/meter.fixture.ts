// The meter's fixtures (T36): one account funding one run, over a journal a case supplies. Every
// identity is fictitious; the request key is a patterned, test-only key that seals nothing.
import type { AccountRef, RecordRef, RunRef, StoreScope, StreamRef } from "@heniochos/contracts";
import type {
  AccountingAdvance,
  LedgerReader,
  OperationRef,
  ReservationRequest,
} from "@heniochos/contracts/run";
import {
  type AccountMeter,
  type AccountingJournal,
  type BudgetMeterConfig,
  createBudgetMeter,
  requestCommitter,
} from "@heniochos/budget";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t36",
  storeEpoch: 0,
} as StoreScope;
export const OWNER = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a36" } as RunRef;
export const RUN_STREAM: StreamRef = { kind: "run", ref: OWNER };
export const ACCOUNT = { scope: SCOPE, id: "acct-1" } as AccountRef;
export const ACCOUNTING = {
  kind: "control",
  ref: { scope: SCOPE, partition: "principal-1", domain: "accounting", stream: "acct-1" },
} as StreamRef;
/** A patterned test-only request key (`MIN_KEY_BYTES` bytes). */
export const TEST_KEY = new Uint8Array(32).fill(0x5a);
export const H = (c: string) => `sha256:${c.repeat(64)}` as const;
export const op = (n: number | string): OperationRef =>
  ({ scope: SCOPE, principal: "principal-1", id: `op-${n}` }) as OperationRef;

/** A = 10 calls, 1000 input and 500 output tokens, 1000 USD quanta and 100 ledger events; P = 12 events in four pools sized apart. */
export const CONFIG: BudgetMeterConfig = {
  account: ACCOUNT,
  owner: OWNER,
  allocation: {
    model_calls: "10",
    input_tokens: "1000",
    output_tokens: "500",
    "money:USD": "1000",
    ledger_events: "100",
  },
  closure: {
    failure: { ledger_events: "6" },
    skip: { ledger_events: "2" },
    hold: { ledger_events: "2" },
    release: { ledger_events: "2" },
  },
};

export const meterOver = (
  journal: AccountingJournal,
  reader?: LedgerReader,
  config: BudgetMeterConfig = CONFIG,
): AccountMeter =>
  createBudgetMeter(config, {
    journal,
    commit: requestCommitter(TEST_KEY, 0),
    ...(reader ? { reader } : {}),
  });

export const reservation = (
  id: string,
  amount: Record<string, string>,
  expectedRevision: number,
): ReservationRequest =>
  ({
    account: ACCOUNT,
    owner: OWNER,
    reservation: id,
    amount,
    binding: H("b"),
    expectedRevision,
  }) as ReservationRequest;

/** The accounting step over `refs`, the committed suffix after `from` (0: the stream's start). */
export function advance(
  refs: readonly RecordRef[],
  from: RecordRef | undefined,
  consumed: Record<string, string>,
  expectedRevision: number,
  overrun: Record<string, string> = {},
): AccountingAdvance {
  const head = from
    ? { kind: "committed", seq: from.seq, hash: from.hash }
    : { kind: "empty", seq: 0, hash: H("0") };
  const last = refs.at(-1) as RecordRef;
  return {
    account: ACCOUNT,
    expectedRevision,
    from: { stream: RUN_STREAM, head },
    through: { stream: RUN_STREAM, head: { kind: "committed", seq: last.seq, hash: last.hash } },
    suffix: refs,
    consumed,
    overrun,
  } as AccountingAdvance;
}

/** The revision a view reports, or -1 when it is a refusal. */
export async function revision(meter: AccountMeter): Promise<number> {
  const v = await meter.view(ACCOUNT);
  return "revision" in v ? v.revision : -1;
}
