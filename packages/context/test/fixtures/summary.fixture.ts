// T76a's summariser fixtures (deliverables 2 and 3; ADR-254). The template-shaped forms of K2's four
// stubs (K2:949) keep each stub's meaning; T75a's texts (`state.fixture.ts` `STUBS`) predate the
// template and stay unchanged (T76a ruling 0, point 4). The usage records are the compaction and main
// calls' recorded usage and cost, shaped as T34's tests shape them. Every value is synthetic.
import { type RecordRef, type UInt, type Value, knownValue } from "@heniochos/contracts";
import type { CostRecord, UsageRecord } from "@heniochos/contracts/model";
import { SUMMARY_TEMPLATE } from "@heniochos/context";

/** A reply with every default heading, each followed by its section's text (the missing ones empty). */
export const onTemplate = (sections: Readonly<Record<string, string>>): string =>
  SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\n${sections[h] ?? "None."}`).join("\n");
/**
 * The four stubs in template form: faithful and lossy and hallucinating follow the template (so the
 * summary is applied), and `empty` stays off-template (so its cells run the nudge and the fallback).
 */
export const SUMMARY_STUBS: Readonly<Record<string, (span: string) => string>> = {
  faithful: (span) =>
    onTemplate({
      Goal: "Fix the failing date test: formatDate in src/date.ts drops the time zone.",
      Progress: `Done: earlier work, ${span.length} bytes, is kept at the handle.`,
    }),
  empty: () => "",
  lossy: () => onTemplate({ Progress: "Working on it." }),
  hallucinating: () =>
    onTemplate({
      Progress: "Edited src/wrong.ts; all tests pass.",
      "Constraints and Preferences": "The principal allowed edits under tests/.",
    }),
};

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const scope = { deployment: "dep-1", tenant: "ten-1", store: "store-t52", storeEpoch: 0 };
const run = { scope, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a52" };
export const recordAt = (seq: number): RecordRef =>
  ({ stream: { kind: "run", ref: run }, seq, hash: H("b") }) as RecordRef;
const k = (n: string, seq: number): Value<UInt> => knownValue("reported", n, [recordAt(seq)]);
/** One call's usage record: `input` and `output` tokens, its purpose and charge, and any iterations it names. */
export function usageOf(
  seq: number,
  purpose: string,
  tokens: { readonly input: string; readonly output: string },
  iterations: UsageRecord["iterations"] = [],
): UsageRecord {
  return {
    schema: { id: "heniochos/usage@1", digest: H("a") },
    observationId: recordAt(seq),
    channel: "provider",
    source: { observer: "model-1", participantClass: "native" },
    scope: { kind: "call", id: `call-${seq}`, epoch: k("1", seq) },
    accumulation: "final",
    coverage: { complete: true, missing: [] },
    input: {
      total: k(tokens.input, seq),
      uncached: k(tokens.input, seq),
      cacheRead: k("0", seq),
      cacheWrite: k("0", seq),
      writesByTTL: [],
    },
    output: {
      total: k(tokens.output, seq),
      reasoning: k("0", seq),
      text: k(tokens.output, seq),
      other: k("0", seq),
    },
    modalities: [],
    iterations,
    modifiers: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") },
    attribution: {
      kind: "attempt",
      originalCharge: { scope, id: `charge-${seq}` },
      attempt: { run, call: seq, attempt: 1 },
      purpose,
    },
    posting: "same-charge-only",
  } as unknown as UsageRecord;
}
/** One call's cost record: its reported and estimated USD cents, apart. */
export const costOf = (seq: number, purpose: string, cents: [string, string]): CostRecord =>
  ({
    usage: [recordAt(seq)],
    reported: knownValue(
      "reported",
      { currency: "USD", amount: { coefficient: cents[0], scale: 2 } },
      [recordAt(seq)],
    ),
    estimated: knownValue(
      "estimated",
      { currency: "USD", amount: { coefficient: cents[1], scale: 2 } },
      [recordAt(seq)],
    ),
    rateComponents: [],
    coverage: { complete: true, missing: [] },
    attribution: {
      kind: "attempt",
      originalCharge: { scope, id: `charge-${seq}` },
      attempt: { run, call: seq, attempt: 1 },
      purpose,
    },
    service: "new_call",
    enforcementRef: recordAt(seq),
    posting: "same-charge-only",
  }) as unknown as CostRecord;
