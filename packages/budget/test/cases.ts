// The budget kit's cases, for T43's kit to run. T34's (deliverable 8; D-T34-1): the canonical accounting
// values through `budget`'s re-export. T36's (deliverable 7; D-T36-1): the meter over a journal, one
// parity suite that every journal passes (`journalCases`), here over the memory journal (`METER_CASES`);
// `ledger-journal.test.ts` runs the same cases over the ledger-backed journal. They import only public
// entry points and fixtures, so a kit can take them over as they are (S1). The package suite runs them
// now (cases.test.ts).
import {
  ContractViolation,
  type MoneyIn,
  type QuantityOf,
  type RecordRef,
  type UInt,
  type Value,
  formatDecimal,
} from "@heniochos/contracts";
import type { CostRecord, UsageRecord } from "@heniochos/contracts/model";
import {
  addDecimal,
  addMoney,
  addQuantity,
  callMetadata,
  checkCost,
  checkPurpose,
  convertMoney,
  divideDecimal,
  elapsedTotal,
  knownValue,
  multiplyDecimal,
  normalizeInput,
  parseDecimal,
  sumCounts,
  timingOf,
  unknownValue,
  usageCharge,
} from "@heniochos/budget";
import type { Scenario } from "@heniochos/testkit";
import {
  type AccountingJournal,
  UNCERTAIN_CAUSES,
  balances,
  createMemoryJournal,
} from "@heniochos/budget";
import type { ControlOutcome, FundingState, LedgerReader } from "@heniochos/contracts/run";
import {
  ACCOUNT,
  ACCOUNTING,
  H,
  OWNER,
  RUN_STREAM,
  advance,
  meterOver,
  op,
  reservation,
  revision,
} from "./fixtures/meter.fixture.js";

const ref = {
  stream: {
    kind: "run",
    ref: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "run-1" },
  },
  seq: 1,
  hash: `sha256:${"b".repeat(64)}`,
} as RecordRef;
const scope = { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 };
const k = (n: string): Value<UInt> => knownValue("reported", n, [ref]);
const dec = (t: string) =>
  (parseDecimal(t) as { value: Parameters<typeof formatDecimal>[0] }).value;
const text = (r: { ok: boolean; value?: unknown; error?: { code: string } }): string =>
  r.ok ? formatDecimal(r.value as Parameters<typeof formatDecimal>[0]) : `refused:${r.error?.code}`;
const throws = (f: () => unknown, code: string): boolean => {
  try {
    f();
    return false;
  } catch (e) {
    return e instanceof ContractViolation && e.code === code;
  }
};
const usd = (t: string): MoneyIn<"USD"> => ({ currency: "USD", amount: dec(t) });
const attempt = (purpose: unknown) => ({
  kind: "attempt",
  originalCharge: { scope, id: "charge-1" },
  attempt: { run: { scope, run: "run-1" }, call: 1, attempt: 1 },
  purpose,
});
const usage = (purpose: unknown): UsageRecord =>
  ({
    schema: { id: "heniochos/usage@1", digest: `sha256:${"a".repeat(64)}` },
    observationId: ref,
    channel: "provider",
    source: { observer: "model-1", participantClass: "native" },
    scope: { kind: "call", id: "call-1", epoch: k("1") },
    accumulation: "final",
    coverage: { complete: true, missing: [] },
    input: {
      total: k("1300"),
      uncached: k("100"),
      cacheRead: k("1000"),
      cacheWrite: k("200"),
      writesByTTL: [],
    },
    output: { total: k("300"), reasoning: k("0"), text: k("300"), other: k("0") },
    modalities: [],
    iterations: [],
    modifiers: {
      schema: { id: "heniochos/case@1", digest: `sha256:${"c".repeat(64)}` },
      digest: `sha256:${"d".repeat(64)}`,
    },
    attribution: attempt(purpose),
    posting: "same-charge-only",
  }) as unknown as UsageRecord;

/** T34's cases (REQ-OBS-300 to -305, -328, -329, REQ-POS-1113; REQ-ARCH-212's exact-arithmetic clause). */
export const ACCOUNTING_CASES: readonly Scenario[] = [
  {
    id: "keeps-unknown-apart-from-zero",
    run: async () => [
      {
        name: "a fold over a known and an unknown count is unknown, not a number",
        holds: sumCounts([k("5"), unknownValue("suspect_zero", [ref])]).state === "unknown",
      },
      {
        name: "a fold over known counts is their exact sum beyond 2^53",
        holds:
          (sumCounts([k("9007199254740993"), k("1")]) as { value: string }).value ===
          "9007199254740994",
      },
    ],
  },
  {
    id: "computes-decimals-exactly",
    run: async () => [
      {
        name: "0.1 + 0.2 is exactly 0.3",
        holds: text(addDecimal(dec("0.1"), dec("0.2"))) === "0.3",
      },
      {
        name: "1.10 x 3 is exactly 3.30, at its source precision",
        holds: text(multiplyDecimal(dec("1.10"), dec("3"))) === "3.30",
      },
      {
        name: "1/3 is refused unless a rounding is requested",
        holds:
          text(divideDecimal(dec("1"), dec("3"))) === "refused:decimal_inexact" &&
          text(divideDecimal(dec("1"), dec("3"), { scale: 6, mode: "ceiling" })) === "0.333334",
      },
      {
        name: "an exponent spelling is refused with a typed code",
        holds: text(parseDecimal("1e3")) === "refused:decimal_malformed",
      },
    ],
  },
  {
    id: "keeps-money-in-one-currency",
    run: async () => [
      {
        name: "dollars plus euros throws contracts/currency_mismatch",
        holds: throws(
          () =>
            addMoney(usd("1"), { currency: "EUR", amount: dec("1") } as unknown as MoneyIn<"USD">),
          "contracts/currency_mismatch",
        ),
      },
      {
        name: "a conversion is refused at C0",
        holds: text(convertMoney(usd("1"), "EUR")) === "refused:conversion_unsupported",
      },
    ],
  },
  {
    id: "guards-dimensions",
    run: async () => {
      const tokens = {
        dimension: "input_tokens",
        state: "known",
        value: "1",
        basis: "reported",
        evidence: [],
      } as QuantityOf<"input_tokens">;
      const calls = {
        dimension: "model_calls",
        state: "known",
        value: "1",
        basis: "reported",
        evidence: [],
      } as unknown as QuantityOf<"input_tokens">;
      return [
        {
          name: "tokens plus calls throws contracts/dimension_mismatch",
          holds: throws(() => addQuantity(tokens, calls), "contracts/dimension_mismatch"),
        },
      ];
    },
  },
  {
    id: "normalizes-input-once",
    run: async () => {
      const excluded = normalizeInput(
        { input: k("100"), cacheRead: k("1000"), cacheWrite: k("200"), writesByTTL: [] },
        { cacheRead: "excluded", cacheWrite: "excluded" },
      );
      const open = normalizeInput(
        { input: k("1300"), cacheRead: k("1000"), cacheWrite: k("200"), writesByTTL: [] },
        { cacheRead: "unknown", cacheWrite: "included" },
      );
      return [
        {
          name: "an exclusive dialect's total adds the cache classes once",
          holds: (excluded.input.total as { value: string }).value === "1300",
        },
        {
          name: "an unknown inclusion stays unknown",
          holds: open.input.total.state === "unknown" && open.raw.inclusion.cacheRead === "unknown",
        },
      ];
    },
  },
  {
    id: "closes-the-purpose-domain",
    run: async () => {
      const compaction = usageCharge(usage("compaction"));
      return [
        {
          name: "review and curation are refused purpose_unknown",
          holds: ["review", "curation"].every((p) => !checkPurpose(p).ok),
        },
        {
          name: "an untagged call is refused purpose_missing",
          holds:
            (usageCharge(usage(undefined)) as { error?: { code: string } }).error?.code ===
            "purpose_missing",
        },
        {
          name: "compaction is charged a call and its tokens and no strategy step",
          holds:
            compaction.ok &&
            !("steps" in compaction.value.quantities) &&
            compaction.value.quantities.model_calls.state === "known",
        },
      ];
    },
  },
  {
    id: "proves-zero-served-spend",
    run: async () => {
      const zero = knownValue("reported", usd("0"), []);
      const base = {
        usage: [ref],
        reported: zero,
        estimated: zero,
        rateComponents: [],
        coverage: { complete: true, missing: [] },
        attribution: attempt("main"),
        enforcementRef: ref,
        posting: "same-charge-only",
      };
      const served = {
        ...base,
        service: "served",
        servedFrom: { charge: { scope, id: "charge-0" }, event: ref },
      } as unknown as CostRecord;
      return [
        {
          name: "a new call's zero spend is refused",
          holds: !checkCost({ ...base, service: "new_call" } as unknown as CostRecord).ok,
        },
        {
          name: "zero served spend passes only with its cited no-new-call proof",
          holds: !checkCost(served).ok && checkCost(served, { noNewCall: [ref] }).ok,
        },
      ];
    },
  },
  {
    id: "keeps-intervals-apart",
    run: async () => {
      const i = (kind: "first_chunk" | "terminal", fromMs: string, toMs: string) => ({
        kind,
        clock: "p",
        fromMs,
        toMs,
        evidence: [],
      });
      return [
        {
          name: "a missing interval is missing, not zero",
          holds: timingOf([i("terminal", "0", "10")]).first_chunk.state === "missing",
        },
        {
          name: "overlapping intervals are not summed",
          holds:
            elapsedTotal([i("first_chunk", "0", "5"), i("terminal", "0", "10")]).state ===
            "unknown",
        },
      ];
    },
  },
  {
    id: "captures-request-content",
    run: async () => {
      const m = callMetadata({
        stop: ["END"],
        stream: false,
        endpoint: { host: "api.example.test", port: 443 },
      });
      return [
        {
          name: "the stop string is captured content and only its count is metadata",
          holds:
            m.ok &&
            m.value.params.stopSequences === 1 &&
            m.value.captured?.class === "content" &&
            !JSON.stringify(m.value.params).includes("END"),
        },
      ];
    },
  },
];

// ---- T36: the meter over a journal (REQ-OBS-306, -308, -310, -311, -316, -322, -323, -325) ----

/** A journal to run the parity cases over, with the owner run's stream to account. */
export interface JournalRig {
  readonly journal: AccountingJournal;
  readonly reader?: LedgerReader;
  /** Commits `n` more records to the owner run's stream; their references, in order. */
  usage(n: number): Promise<readonly RecordRef[]>;
  /** The journal a process taking the stream over opens, from what the stream committed. */
  reopen(): Promise<AccountingJournal>;
}
/** The memory journal's rig: the run's records are references only, since there is no store. */
export async function memoryRig(): Promise<JournalRig> {
  const journal = createMemoryJournal({
    stream: ACCOUNTING,
    limits: {
      maxEventsPerGroup: 64,
      maxMetadataBytesPerGroup: 262_144,
      maxEncryptedContentBytesPerGroup: 16_777_216,
      maxRecordBytes: 65_536,
    } as never,
  });
  let seq = 0;
  return {
    journal,
    usage: async (n) =>
      Array.from(
        { length: n },
        () => ({ stream: RUN_STREAM, seq: (seq += 1), hash: H(String(seq % 10)) }) as RecordRef,
      ),
    reopen: async () => journal,
  };
}
const code = (o: ControlOutcome): string => (o.kind === "refused" ? o.reason.code : o.kind);
const fund = async (m: ReturnType<typeof meterOver>) => (await m.view(ACCOUNT)) as FundingState;

/** The parity cases: every journal passes each, with the same outcomes. */
export const journalCases = (open: () => Promise<JournalRig>): readonly Scenario[] => [
  {
    id: "reserves-before-dispatch",
    run: async () => {
      const r = await open();
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      // The fake dispatcher observes the journal: a dispatch is sound only when its reservation has committed.
      const dispatched: boolean[] = [];
      const dispatch = (id: string) =>
        dispatched.push(
          r.journal
            .entries()
            .some(
              ({ entry }) =>
                entry.kind === "budget.account.reconciled" &&
                entry.body.kind === "reserve" &&
                entry.body.reservation === id,
            ),
        );
      const o = await m.reserve(
        reservation("res-1", { model_calls: "1", input_tokens: "100" }, 0),
        op(1),
      );
      if (o.kind === "accepted") {
        dispatch("res-1");
      }
      dispatch("res-2"); // the reordered fixture: a dispatch before its reservation
      await m.reserve(reservation("res-2", { model_calls: "1" }, 1), op(2));
      const over = await m.reserve(reservation("res-3", { input_tokens: "989" }, 2), op(3));
      const f = await fund(m);
      const b = balances(f);
      return [
        {
          name: "a dispatch after an accepted reservation finds it committed",
          holds: o.kind === "accepted" && dispatched[0] === true,
        },
        {
          name: "the reordered fixture, a dispatch before its reservation, is caught",
          holds: dispatched[1] === false,
        },
        {
          name: "a reservation past the available balance is refused budget_exhausted and nothing dispatches",
          holds: code(over) === "budget_exhausted",
        },
        {
          name: "the four balances are exposed: authorized, consumed, reserved and available, with the closure capacity apart",
          holds:
            b.authorized.input_tokens === "1000" &&
            b.consumed.input_tokens === undefined &&
            b.reserved.input_tokens === "100" &&
            b.available.input_tokens === "900" &&
            b.closure.ledger_events === "12" &&
            b.available.ledger_events === "88",
        },
      ];
    },
  },
  {
    id: "posts-overrun-explicitly",
    run: async () => {
      const r = await open();
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      await m.reserve(reservation("res-1", { input_tokens: "100" }, 0), op(1));
      const refs = await r.usage(2);
      const hidden = await m.account(
        advance(refs, undefined, { input_tokens: "90" }, 1, { input_tokens: "30" }),
        op(2),
      );
      const inflated = await m.account(advance(refs, undefined, { input_tokens: "120" }, 1), op(3));
      const ok = await m.account(
        advance(refs, undefined, { input_tokens: "100" }, 1, { input_tokens: "20" }),
        op(4),
      );
      const f = await fund(m);
      return [
        {
          name: "an overrun beside unconsumed reservation is refused advance_split_invalid",
          holds: code(hidden) === "advance_split_invalid",
        },
        {
          name: "consumption beyond the reservations is refused unless posted as overrun",
          holds: code(inflated) === "advance_split_invalid",
        },
        {
          name: "the excess is posted as overrun and consumed in full, never clipped",
          holds:
            ok.kind === "accepted" &&
            f.committed.input_tokens === "120" &&
            f.observedOverrun.input_tokens === "20" &&
            f.reserved.input_tokens === undefined,
        },
        {
          name: "the cursor moved with the balance, in one record",
          holds:
            f.cursors.length === 1 &&
            f.cursors[0]?.head.seq === refs.at(-1)?.seq &&
            r.journal.entries().length === 3,
        },
      ];
    },
  },
  {
    id: "compare-and-sets-the-cursor",
    run: async () => {
      const r = await open();
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      await m.reserve(reservation("res-1", { input_tokens: "500" }, 0), op(1));
      // The first range ends two records before the stream's last; a rig may hold header records first.
      const refs = await r.usage(4);
      const n = refs.length;
      const [first, rest] = [refs.slice(0, n - 2), refs.slice(n - 2)];
      const step = (rev: number) => advance(first, undefined, { input_tokens: "10" }, rev);
      const [a, b] = await Promise.all([m.account(step(1), op(2)), m.account(step(1), op(3))]);
      const retried = await m.account(step(2), op(4));
      const gap = await m.account(advance(rest.slice(1), rest[0], { input_tokens: "5" }, 2), op(5));
      const holed = await m.account(
        advance(rest.slice(1), first.at(-1), { input_tokens: "5" }, 2),
        op(6),
      );
      const next = await m.account(advance(rest, first.at(-1), { input_tokens: "5" }, 2), op(7));
      const replay = await m.account(advance(rest, first.at(-1), { input_tokens: "5" }, 2), op(7));
      const f = await fund(m);
      return [
        {
          name: "of two concurrent account steps at one revision exactly one wins, the other is refused revision_stale",
          holds:
            [a, b].filter((x) => x.kind === "accepted").length === 1 &&
            [a, b].some((x) => code(x) === "revision_stale"),
        },
        {
          name: "the loser's retry on the new version finds its range already applied, and changes nothing",
          holds:
            retried.kind === "accepted" &&
            (retried.receipt.result as { noop?: boolean }).noop === true,
        },
        {
          name: "a range after a gap is refused range_gap, and so is a suffix with a hole",
          holds: code(gap) === "range_gap" && code(holed) === "range_gap",
        },
        {
          name: "the same range twice changes the balance once",
          holds:
            next.kind === "accepted" &&
            replay.kind === "accepted" &&
            replay.receipt.replayed &&
            f.committed.input_tokens === "15" &&
            f.revision === 3,
        },
      ];
    },
  },
  {
    id: "holds-uncertain-costs",
    run: async () => {
      const r = await open();
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      const out: { name: string; holds: boolean }[] = [];
      for (const [i, cause] of UNCERTAIN_CAUSES.entries()) {
        const id = `res-${cause}`;
        let rev = await revision(m);
        await m.reserve(reservation(id, { input_tokens: "100" }, rev), op(`r${i}`));
        const before = balances(await fund(m)).available.input_tokens;
        rev = await revision(m);
        await m.hold(
          {
            account: ACCOUNT,
            reservation: id as never,
            cause,
            evidence: (await r.usage(1)) as never,
            expectedRevision: rev,
          },
          op(`h${i}`),
        );
        rev = await revision(m);
        const settled = await m.settle(
          {
            account: ACCOUNT,
            reservation: id as never,
            proof: (await r.usage(1)) as never,
            expectedRevision: rev,
          },
          op(`s${i}`),
        );
        const overlapping = await m.reconcile(
          {
            account: ACCOUNT,
            reservation: id as never,
            consumed: { input_tokens: "60" },
            unused: { input_tokens: "50" },
            evidence: (await r.usage(1)) as never,
            expectedRevision: rev,
          },
          op(`o${i}`),
        );
        const kept = balances(await fund(m)).available.input_tokens;
        const proved = await m.reconcile(
          {
            account: ACCOUNT,
            reservation: id as never,
            consumed: { input_tokens: "30" },
            unused: { input_tokens: "50" },
            evidence: (await r.usage(1)) as never,
            expectedRevision: rev,
          },
          op(`p${i}`),
        );
        const after = balances(await fund(m));
        const exposure = await m.exposure(ACCOUNT);
        const held =
          "exposures" in exposure
            ? exposure.exposures.find((e) => e.reservation === id)
            : undefined;
        out.push({
          name: `${cause}: the held amount stays until a reconciliation record, and only its proved-unused, disjoint part returns`,
          holds:
            code(settled) === "reservation_held" &&
            code(overlapping) === "reconciliation_not_disjoint" &&
            kept === before &&
            proved.kind === "accepted" &&
            BigInt(after.available.input_tokens ?? "0") === BigInt(before ?? "0") + 50n &&
            held?.amount.input_tokens === "20" &&
            held.cause === "outcome-unknown",
        });
      }
      return out;
    },
  },
  {
    id: "protects-closure-capacity",
    run: async () => {
      const r = await open();
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      const work = await m.reserve(reservation("w-1", { ledger_events: "88" }, 0), op(1));
      const more = await m.reserve(reservation("w-2", { ledger_events: "1" }, 1), op(2));
      const failure = await m.reserveClosure(
        { ...reservation("c-1", { ledger_events: "6" }, 1), pool: "failure" },
        op(3),
      );
      const beyond = await m.reserveClosure(
        { ...reservation("c-2", { ledger_events: "1" }, 2), pool: "failure" },
        op(4),
      );
      const skip = await m.reserveClosure(
        { ...reservation("c-3", { ledger_events: "2" }, 2), pool: "skip" },
        op(5),
      );
      const f = await fund(m);
      return [
        {
          name: "normal work reserves up to A − C − R − P and never draws the protected pools",
          holds: work.kind === "accepted" && code(more) === "budget_exhausted",
        },
        {
          name: "a closure reservation draws only its own pool, sized apart from the others",
          holds:
            failure.kind === "accepted" &&
            code(beyond) === "closure_capacity_exhausted" &&
            skip.kind === "accepted",
        },
        {
          name: "the closure reserve is what the pools still hold",
          holds: f.closureReserve.ledger_events === "4" && f.reserved.ledger_events === "96",
        },
      ];
    },
  },
  {
    id: "refuses-the-later-slices",
    run: async () => {
      const r = await open();
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      await m.reserve(reservation("res-1", { input_tokens: "10" }, 0), op(1));
      const refs = await r.usage(1);
      await m.account(advance(refs, undefined, { input_tokens: "4" }, 1), op(2));
      const released = await m.settle(
        {
          account: ACCOUNT,
          reservation: "res-1" as never,
          proof: refs as never,
          expectedRevision: 2,
        },
        op(3),
      );
      const before = r.journal.entries().length;
      const correction = await m.correct(
        {
          correction: "corr-1",
          charge: { scope: OWNER.scope, id: "charge-1" },
          account: ACCOUNT,
          evidence: H("e"),
          reason: { code: "refund", schema: { id: "heniochos/fixture@1", digest: H("f") } },
          delta: { input_tokens: { coefficient: "-2", scale: 0 } },
        } as never,
        op(4),
      );
      const restore = await m.restore({ account: ACCOUNT, reservation: "res-1" }, op(5));
      const late = await m.late({ account: ACCOUNT, run: OWNER, evidence: refs }, op(6));
      const transfer = await m.transfer(
        {
          from: ACCOUNT,
          to: { ...ACCOUNT, id: "acct-2" },
          reservation: "res-1",
          amount: { input_tokens: "1" },
          target: OWNER,
          binding: H("c"),
          expectedRevision: 3,
        } as never,
        op(7),
      );
      const resurrect = await m.reserve(reservation("res-1", { input_tokens: "1" }, 3), op(8));
      const f = await fund(m);
      return [
        {
          name: "the released reservation returned its unused part once",
          holds:
            released.kind === "accepted" &&
            f.committed.input_tokens === "4" &&
            balances(f).available.input_tokens === "996",
        },
        {
          name: "a correction vector is refused correction_unsupported at C0",
          holds: code(correction) === "correction_unsupported",
        },
        {
          name: "a carve restore is refused carve_restore_unsupported at C0",
          holds: code(restore) === "carve_restore_unsupported",
        },
        {
          name: "a post-terminal accounting write is refused post_terminal_unsupported at C0",
          holds: code(late) === "post_terminal_unsupported",
        },
        {
          name: "a carve transfer is refused transfer_unsupported at C0",
          holds: code(transfer) === "transfer_unsupported",
        },
        {
          name: "a released reservation never resurrects",
          holds: code(resurrect) === "reservation_closed",
        },
        {
          name: "no refusal wrote the journal or moved a balance",
          holds: r.journal.entries().length === before && f.revision === 3,
        },
      ];
    },
  },
  {
    id: "rebuilds-from-the-journal",
    run: async () => {
      const r = await open();
      const m = meterOver(r.journal, r.reader);
      await m.open(op(0));
      const first = await m.reserve(reservation("res-1", { model_calls: "2" }, 0), op(1));
      const again = meterOver(await r.reopen(), r.reader);
      const replay = await again.reserve(reservation("res-1", { model_calls: "2" }, 0), op(1));
      const conflict = await again.reserve(reservation("res-1", { model_calls: "3" }, 0), op(1));
      const reopen = await again.open(op(9));
      const [v1, v2] = [await m.view(ACCOUNT), await again.view(ACCOUNT)];
      return [
        {
          name: "a meter over the journal another process committed has the same funding state",
          holds:
            JSON.stringify(v1) === JSON.stringify(v2) &&
            (v2 as FundingState).reserved.model_calls === "2",
        },
        {
          name: "a replayed operation returns its first receipt, never a second charge",
          holds:
            first.kind === "accepted" &&
            replay.kind === "accepted" &&
            replay.receipt.replayed &&
            JSON.stringify(replay.receipt.accepted) === JSON.stringify(first.receipt.accepted),
        },
        {
          name: "the same operation with another request is refused operation_conflict",
          holds: code(conflict) === "operation_conflict",
        },
        { name: "an opened account is not opened twice", holds: code(reopen) === "account_open" },
        {
          name: "every record is on the journal's accounting control stream",
          holds:
            r.journal
              .entries()
              .every(
                ({ record }) => JSON.stringify(record.stream) === JSON.stringify(r.journal.stream),
              ) && r.journal.stream.kind === "control",
        },
      ];
    },
  },
];

/** T36's cases over the memory journal. */
export const METER_CASES: readonly Scenario[] = journalCases(memoryRig);
