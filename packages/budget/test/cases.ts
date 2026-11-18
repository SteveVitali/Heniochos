// The budget kit's T34 cases (deliverable 8), for T43's kit to run (D-T34-1): the canonical accounting
// values through `budget`'s re-export. They need no store and no loop, and import only public entry
// points, so a kit can take them over as they are (S1). The package suite runs them now (cases.test.ts).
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

const ref = { stream: { kind: "run", ref: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "run-1" } }, seq: 1, hash: `sha256:${"b".repeat(64)}` } as RecordRef;
const scope = { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 };
const k = (n: string): Value<UInt> => knownValue("reported", n, [ref]);
const dec = (t: string) => (parseDecimal(t) as { value: Parameters<typeof formatDecimal>[0] }).value;
const text = (r: { ok: boolean; value?: unknown; error?: { code: string } }): string => (r.ok ? formatDecimal(r.value as Parameters<typeof formatDecimal>[0]) : `refused:${r.error?.code}`);
const throws = (f: () => unknown, code: string): boolean => {
  try {
    f();
    return false;
  } catch (e) {
    return e instanceof ContractViolation && e.code === code;
  }
};
const usd = (t: string): MoneyIn<"USD"> => ({ currency: "USD", amount: dec(t) });
const attempt = (purpose: unknown) => ({ kind: "attempt", originalCharge: { scope, id: "charge-1" }, attempt: { run: { scope, run: "run-1" }, call: 1, attempt: 1 }, purpose });
const usage = (purpose: unknown): UsageRecord =>
  ({
    schema: { id: "heniochos/usage@1", digest: `sha256:${"a".repeat(64)}` },
    observationId: ref,
    channel: "provider",
    source: { observer: "model-1", participantClass: "native" },
    scope: { kind: "call", id: "call-1", epoch: k("1") },
    accumulation: "final",
    coverage: { complete: true, missing: [] },
    input: { total: k("1300"), uncached: k("100"), cacheRead: k("1000"), cacheWrite: k("200"), writesByTTL: [] },
    output: { total: k("300"), reasoning: k("0"), text: k("300"), other: k("0") },
    modalities: [],
    iterations: [],
    modifiers: { schema: { id: "heniochos/case@1", digest: `sha256:${"c".repeat(64)}` }, digest: `sha256:${"d".repeat(64)}` },
    attribution: attempt(purpose),
    posting: "same-charge-only",
  }) as unknown as UsageRecord;

/** T34's cases (REQ-OBS-300 to -305, -328, -329, REQ-POS-1113; REQ-ARCH-212's exact-arithmetic clause). */
export const ACCOUNTING_CASES: readonly Scenario[] = [
  {
    id: "keeps-unknown-apart-from-zero",
    run: async () => [
      { name: "a fold over a known and an unknown count is unknown, not a number", holds: sumCounts([k("5"), unknownValue("suspect_zero", [ref])]).state === "unknown" },
      { name: "a fold over known counts is their exact sum beyond 2^53", holds: (sumCounts([k("9007199254740993"), k("1")]) as { value: string }).value === "9007199254740994" },
    ],
  },
  {
    id: "computes-decimals-exactly",
    run: async () => [
      { name: "0.1 + 0.2 is exactly 0.3", holds: text(addDecimal(dec("0.1"), dec("0.2"))) === "0.3" },
      { name: "1.10 x 3 is exactly 3.30, at its source precision", holds: text(multiplyDecimal(dec("1.10"), dec("3"))) === "3.30" },
      { name: "1/3 is refused unless a rounding is requested", holds: text(divideDecimal(dec("1"), dec("3"))) === "refused:decimal_inexact" && text(divideDecimal(dec("1"), dec("3"), { scale: 6, mode: "ceiling" })) === "0.333334" },
      { name: "an exponent spelling is refused with a typed code", holds: text(parseDecimal("1e3")) === "refused:decimal_malformed" },
    ],
  },
  {
    id: "keeps-money-in-one-currency",
    run: async () => [
      { name: "dollars plus euros throws contracts/currency_mismatch", holds: throws(() => addMoney(usd("1"), { currency: "EUR", amount: dec("1") } as unknown as MoneyIn<"USD">), "contracts/currency_mismatch") },
      { name: "a conversion is refused at C0", holds: text(convertMoney(usd("1"), "EUR")) === "refused:conversion_unsupported" },
    ],
  },
  {
    id: "guards-dimensions",
    run: async () => {
      const tokens = { dimension: "input_tokens", state: "known", value: "1", basis: "reported", evidence: [] } as QuantityOf<"input_tokens">;
      const calls = { dimension: "model_calls", state: "known", value: "1", basis: "reported", evidence: [] } as unknown as QuantityOf<"input_tokens">;
      return [{ name: "tokens plus calls throws contracts/dimension_mismatch", holds: throws(() => addQuantity(tokens, calls), "contracts/dimension_mismatch") }];
    },
  },
  {
    id: "normalizes-input-once",
    run: async () => {
      const excluded = normalizeInput({ input: k("100"), cacheRead: k("1000"), cacheWrite: k("200"), writesByTTL: [] }, { cacheRead: "excluded", cacheWrite: "excluded" });
      const open = normalizeInput({ input: k("1300"), cacheRead: k("1000"), cacheWrite: k("200"), writesByTTL: [] }, { cacheRead: "unknown", cacheWrite: "included" });
      return [
        { name: "an exclusive dialect's total adds the cache classes once", holds: (excluded.input.total as { value: string }).value === "1300" },
        { name: "an unknown inclusion stays unknown", holds: open.input.total.state === "unknown" && open.raw.inclusion.cacheRead === "unknown" },
      ];
    },
  },
  {
    id: "closes-the-purpose-domain",
    run: async () => {
      const compaction = usageCharge(usage("compaction"));
      return [
        { name: "review and curation are refused purpose_unknown", holds: ["review", "curation"].every((p) => !checkPurpose(p).ok) },
        { name: "an untagged call is refused purpose_missing", holds: (usageCharge(usage(undefined)) as { error?: { code: string } }).error?.code === "purpose_missing" },
        { name: "compaction is charged a call and its tokens and no strategy step", holds: compaction.ok && !("steps" in compaction.value.quantities) && compaction.value.quantities.model_calls.state === "known" },
      ];
    },
  },
  {
    id: "proves-zero-served-spend",
    run: async () => {
      const zero = knownValue("reported", usd("0"), []);
      const base = { usage: [ref], reported: zero, estimated: zero, rateComponents: [], coverage: { complete: true, missing: [] }, attribution: attempt("main"), enforcementRef: ref, posting: "same-charge-only" };
      const served = { ...base, service: "served", servedFrom: { charge: { scope, id: "charge-0" }, event: ref } } as unknown as CostRecord;
      return [
        { name: "a new call's zero spend is refused", holds: !checkCost({ ...base, service: "new_call" } as unknown as CostRecord).ok },
        { name: "zero served spend passes only with its cited no-new-call proof", holds: !checkCost(served).ok && checkCost(served, { noNewCall: [ref] }).ok },
      ];
    },
  },
  {
    id: "keeps-intervals-apart",
    run: async () => {
      const i = (kind: "first_chunk" | "terminal", fromMs: string, toMs: string) => ({ kind, clock: "p", fromMs, toMs, evidence: [] });
      return [
        { name: "a missing interval is missing, not zero", holds: timingOf([i("terminal", "0", "10")]).first_chunk.state === "missing" },
        { name: "overlapping intervals are not summed", holds: elapsedTotal([i("first_chunk", "0", "5"), i("terminal", "0", "10")]).state === "unknown" },
      ];
    },
  },
  {
    id: "captures-request-content",
    run: async () => {
      const m = callMetadata({ stop: ["END"], stream: false, endpoint: { host: "api.example.test", port: 443 } });
      return [{ name: "the stop string is captured content and only its count is metadata", holds: m.ok && m.value.params.stopSequences === 1 && m.value.captured?.class === "content" && !JSON.stringify(m.value.params).includes("END") }];
    },
  },
];
