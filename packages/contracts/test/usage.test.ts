// T34 AC3–AC5 (REQ-OBS-302, -303, -304, -305, REQ-POS-1113; SD-065; ADR-146). Normalization counts
// each input token once over inclusive and exclusive dialects and cache-TTL classes, keeps the raw
// mapping and keeps an unknown inclusion unknown; each provenance field varies on its own in one
// record; the purpose domain is closed (SR-11: REQ-OBS-304 governs REQ-POS-1113's review and
// curation), compaction is charged calls and tokens with no strategy step, and segment estimates
// carry residuals; the three valuations stay separate, feed no charge, and zero served spend needs
// original-charge provenance and a no-new-call proof. The output/reasoning-overlap clause is the later
// slice (Amendment 1, A-18) and is not built.
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type RecordRef,
  type UInt,
  type Value,
  check,
  knownValue,
  missingValue,
  unknownValue,
} from "../src/index.js";
import {
  type CostRecord,
  type RawInputUsage,
  USAGE_PURPOSES,
  type UsageCharge,
  type UsageRecord,
  checkCost,
  checkPurpose,
  combineIterations,
  normalizeInput,
  purposeLines,
  usageBreakdown,
  usageCharge,
  usageProvenance,
} from "../src/model/index.js";
import { CostRecordSchema, UsagePurposeSchema, UsageRecordSchema } from "../src/sources/model.js";
import { H, immutableRef, runRef, scope } from "./support/values.js";
/** Validating against the large usage, cost and quantity schemas takes seconds under the parallel suite (chain notes: heavy suites). */
const HEAVY = 60_000;

const ref = (seq: number): RecordRef =>
  ({ stream: { kind: "run", ref: runRef }, seq, hash: H("b") }) as RecordRef;
const k = (n: string, seq = 1): Value<UInt> => knownValue("reported", n, [ref(seq)]);
const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const charge = (id: string) => ({ scope, id });
const raw = (
  input: Value<UInt>,
  cacheRead: Value<UInt>,
  cacheWrite: Value<UInt>,
  writesByTTL: RawInputUsage["writesByTTL"] = [],
): RawInputUsage => ({ input, cacheRead, cacheWrite, writesByTTL });

function usage(over: Partial<Record<string, unknown>> = {}): UsageRecord {
  return {
    schema: { id: "heniochos/usage@1", digest: H("a") },
    observationId: ref(1),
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
      writesByTTL: [{ ttl: "5m", tokens: k("200") }],
    },
    output: {
      total: k("300"),
      reasoning: k("120"),
      text: unknownValue("unsupported", []),
      other: missingValue("not_reported", []),
    },
    modalities: [],
    iterations: [],
    modifiers: immutableRef,
    attribution: {
      kind: "attempt",
      originalCharge: charge("charge-1"),
      attempt: { run: runRef, call: 1, attempt: 1 },
      purpose: "main",
    },
    posting: "same-charge-only",
    ...over,
  } as unknown as UsageRecord;
}

describe("input normalization counts each token once (AC3; REQ-OBS-302)", () => {
  it("a dialect whose wire input excludes the cache classes: the total adds them", () => {
    const n = normalizeInput(raw(k("100"), k("1000"), k("200")), {
      cacheRead: "excluded",
      cacheWrite: "excluded",
    });
    expect(n.input).toMatchObject({
      total: { value: "1300" },
      uncached: { value: "100" },
      cacheRead: { value: "1000" },
      cacheWrite: { value: "200" },
    });
  });
  it("a dialect whose wire input includes them: the uncached count subtracts them, and nothing is added twice", () => {
    const n = normalizeInput(raw(k("1300"), k("1000"), k("200")), {
      cacheRead: "included",
      cacheWrite: "included",
    });
    expect(n.input).toMatchObject({ total: { value: "1300" }, uncached: { value: "100" } });
    const mixed = normalizeInput(raw(k("1100"), k("1000"), k("200")), {
      cacheRead: "included",
      cacheWrite: "excluded",
    });
    expect(mixed.input).toMatchObject({ total: { value: "1300" }, uncached: { value: "100" } });
  });
  it("whenever all four counts are known, uncached + cacheRead + cacheWrite equals the total", () => {
    for (const cacheRead of ["included", "excluded"] as const) {
      for (const cacheWrite of ["included", "excluded"] as const) {
        const wire = String(
          100 + (cacheRead === "included" ? 1000 : 0) + (cacheWrite === "included" ? 200 : 0),
        );
        const { input } = normalizeInput(raw(k(wire), k("1000"), k("200")), {
          cacheRead,
          cacheWrite,
        });
        const parts = [input.uncached, input.cacheRead, input.cacheWrite].map((v) =>
          BigInt((v as { value: string }).value),
        );
        expect(parts.reduce((a, b) => a + b, 0n).toString(), `${cacheRead}/${cacheWrite}`).toBe(
          (input.total as { value: string }).value,
        );
      }
    }
  });
  it("cache-write TTL buckets are parts of cacheWrite, never more input; a disagreeing total is unknown", () => {
    const buckets = [
      { ttl: "5m", tokens: k("150") },
      { ttl: "1h", tokens: k("50") },
    ];
    const n = normalizeInput(raw(k("100"), k("0"), missingValue("not_reported", []), buckets), {
      cacheRead: "excluded",
      cacheWrite: "excluded",
    });
    expect(n.input).toMatchObject({
      total: { value: "300" },
      cacheWrite: { value: "200", basis: "derived" },
    });
    expect(n.input.writesByTTL).toHaveLength(2);
    const off = normalizeInput(raw(k("100"), k("0"), k("999"), buckets), {
      cacheRead: "excluded",
      cacheWrite: "excluded",
    });
    expect(off.input.cacheWrite).toMatchObject({ state: "unknown", reason: "inconsistent" });
    expect(off.input.total.state).toBe("unknown");
    expect(
      normalizeInput(raw(k("1"), k("0"), k("0"), [{ ttl: "24 hours", tokens: k("0") }]), {
        cacheRead: "excluded",
        cacheWrite: "excluded",
      }).input.writesByTTL[0]?.ttl,
    ).toBe("unknown");
  });
  it("an unknown inclusion stays unknown, a missing class stays missing, and the raw mapping is kept as reported", () => {
    const wire = raw(k("1300"), k("1000"), k("200"));
    const n = normalizeInput(wire, { cacheRead: "unknown", cacheWrite: "included" });
    expect(n.input.total).toMatchObject({ state: "unknown", reason: "unresolved" });
    expect(n.input.uncached).toMatchObject({ state: "unknown", reason: "unresolved" });
    expect(n.raw).toEqual({
      usage: wire,
      inclusion: { cacheRead: "unknown", cacheWrite: "included" },
    });
    expect(
      normalizeInput(raw(k("100"), k("0"), k("0")), { cacheRead: "unknown", cacheWrite: "unknown" })
        .input.total,
    ).toMatchObject({ value: "100" });
    expect(
      normalizeInput(raw(k("100"), missingValue("not_reported", []), k("0")), {
        cacheRead: "excluded",
        cacheWrite: "excluded",
      }).input.total.state,
    ).toBe("missing");
    const inconsistent = normalizeInput(raw(k("100"), k("1000"), k("0")), {
      cacheRead: "included",
      cacheWrite: "excluded",
    });
    expect(inconsistent.input.uncached).toMatchObject({ state: "unknown", reason: "inconsistent" });
  });
  it(
    "the normalized input fills a valid UsageRecord",
    () => {
      const n = normalizeInput(
        raw(k("100"), k("1000"), k("200"), [{ ttl: "5m", tokens: k("200") }]),
        { cacheRead: "excluded", cacheWrite: "excluded" },
      );
      expect(valid(UsageRecordSchema, usage({ input: n.input }))).toBe(true);
    },
    HEAVY,
  );
  it("internal iterations: only excluded ones are added, each identity once; an unknown inclusion is unresolved", () => {
    expect(
      combineIterations(k("500"), [{ identity: "it-1", inclusion: "included", tokens: k("100") }]),
    ).toMatchObject({ value: "500" });
    const twice = { identity: "it-2", inclusion: "excluded" as const, tokens: k("80") };
    expect(combineIterations(k("500"), [twice, twice])).toMatchObject({ value: "580" });
    expect(combineIterations(k("500"), [twice, { ...twice, tokens: k("81") }])).toMatchObject({
      state: "unknown",
      reason: "inconsistent",
    });
    expect(
      combineIterations(k("500"), [{ identity: "it-3", inclusion: "unknown", tokens: k("90") }]),
    ).toMatchObject({ state: "unknown", reason: "unresolved" });
  });
});

describe("provenance fields stay orthogonal in one record (AC3; REQ-OBS-303)", () => {
  const variations: Record<string, readonly unknown[]> = {
    channel: ["provider", "gateway", "egress", "participant", "estimator", "local_meter"],
    source: [
      { observer: "model-1", participantClass: "native" },
      { observer: "hosting-1", transport: "egress-1", participantClass: "hosted" },
    ],
    scope: [
      { kind: "call", id: "c", epoch: k("1") },
      { kind: "turn", id: "t", epoch: k("1") },
      { kind: "session", id: "s", epoch: missingValue("scope_gap", []) },
      { kind: "resource_interval", id: "r", epoch: k("2") },
    ],
    accumulation: ["final", "cumulative", "incremental"],
    coverage: [
      { complete: true, missing: [] },
      { complete: false, through: { epoch: "3", sequence: "41" }, missing: ["output.reasoning"] },
    ],
    attribution: [
      {
        kind: "attempt",
        originalCharge: charge("charge-1"),
        attempt: { run: runRef, call: 1, attempt: 1 },
        purpose: "main",
      },
      {
        kind: "attempt",
        originalCharge: charge("charge-2"),
        attempt: { run: runRef, call: 2, attempt: 1 },
        purpose: "main",
      },
    ],
  };
  it(
    "varying any one field over its domain changes only that field of the provenance, and every record validates",
    () => {
      const base = usageProvenance(usage());
      const project = {
        source: "source",
        channel: "channel",
        scope: "scope",
        accumulation: "accumulation",
        coverage: "coverage",
        attribution: "charge",
      } as const;
      for (const [field, values] of Object.entries(variations)) {
        for (const v of values) {
          const record = usage({ [field]: v });
          expect(valid(UsageRecordSchema, record), `${field}=${JSON.stringify(v)}`).toBe(true);
          const p = usageProvenance(record);
          const changed = (Object.keys(base) as (keyof typeof base)[]).filter(
            (key) => JSON.stringify(p[key]) !== JSON.stringify(base[key]),
          );
          expect(
            changed.every((key) => key === project[field as keyof typeof project]),
            `${field} moved ${changed.join()}`,
          ).toBe(true);
        }
      }
    },
    HEAVY,
  );
  it("each count's basis is read per field and is not changed by the channel it was observed through", () => {
    const via = usage({
      channel: "egress",
      input: { ...usage().input, cacheRead: knownValue("measured", "1000", [ref(2)]) },
    });
    expect(usageProvenance(via).basis).toEqual({
      "input.total": "reported",
      "input.uncached": "reported",
      "input.cacheRead": "measured",
      "input.cacheWrite": "reported",
      "output.total": "reported",
      "output.reasoning": "reported",
      "output.text": "unknown",
      "output.other": "missing",
    });
    const aggregate = {
      kind: "aggregate",
      coverageGroup: { scope, id: "group-1" },
      boundRuns: [runRef],
      candidateCharges: [],
      purposes: { kind: "unknown" },
      reconciliation: "unmatched",
    };
    expect(
      usageProvenance(usage({ attribution: aggregate, posting: "evidence-only" })).charge,
    ).toEqual({ kind: "aggregate", coverageGroup: { scope, id: "group-1" } });
  });
});

describe("the closed purpose domain (AC4; REQ-OBS-304, REQ-POS-1113 under SR-11)", () => {
  it("is T10's eight purposes, the registered schema's domain, including tool, compaction and judge", () => {
    expect([...USAGE_PURPOSES].sort()).toEqual(
      [...(UsagePurposeSchema.anyOf as { const: string }[]).map((s) => s.const)].sort(),
    );
    for (const p of ["tool", "compaction", "judge", "main"]) {
      expect(checkPurpose(p)).toEqual({ ok: true, value: p });
    }
  });
  it("rejects a call without a purpose tag, or with one outside the set: review and curation are superseded", () => {
    for (const tag of [undefined, null, ""]) {
      expect(checkPurpose(tag)).toMatchObject({ ok: false, error: { code: "purpose_missing" } });
    }
    for (const tag of ["review", "curation", "Main", "learning", 3]) {
      expect(checkPurpose(tag)).toMatchObject({ ok: false, error: { code: "purpose_unknown" } });
    }
    const untagged = usage({ attribution: { ...usage().attribution, purpose: undefined } });
    expect(usageCharge(untagged)).toMatchObject({ ok: false, error: { code: "purpose_missing" } });
    expect(
      usageCharge(usage({ attribution: { ...usage().attribution, purpose: "review" } })),
    ).toMatchObject({ ok: false, error: { code: "purpose_unknown" } });
  });
  it("compaction usage is charged its call and tokens and no strategy step, and is a separable line", () => {
    const compaction = usageCharge(
      usage({
        attribution: {
          ...usage().attribution,
          originalCharge: charge("charge-c"),
          purpose: "compaction",
        },
      }),
    );
    expect(compaction.ok).toBe(true);
    const c = (compaction as { value: UsageCharge }).value;
    expect(Object.keys(c.quantities).sort()).toEqual([
      "input_tokens",
      "model_calls",
      "output_tokens",
      "total_tokens",
    ]);
    expect(c.quantities).toMatchObject({
      model_calls: { dimension: "model_calls", value: "1" },
      input_tokens: { value: "1300" },
      output_tokens: { value: "300" },
      total_tokens: { value: "1600" },
    });
    expectTypeOf<UsageCharge["quantities"]>().not.toHaveProperty("steps");
    const main = (usageCharge(usage()) as { value: UsageCharge }).value;
    const lines = purposeLines([main, c, main]);
    expect(Object.keys(lines).sort()).toEqual(["compaction", "main"]);
    expect(lines.main?.model_calls).toMatchObject({ value: "1" });
    expect(lines.compaction?.total_tokens).toMatchObject({ value: "1600" });
  });
  it("an unknown token count is charged unknown, never 0, and an aggregate observation is not chargeable", () => {
    const unknownTokens = usage({
      output: { ...usage().output, total: unknownValue("aborted", [ref(4)]) },
    });
    const u = (usageCharge(unknownTokens) as { value: UsageCharge }).value;
    expect(u.quantities.output_tokens).toMatchObject({ state: "unknown", reason: "aborted" });
    expect(u.quantities.total_tokens.state).toBe("unknown");
    const aggregate = {
      kind: "aggregate",
      coverageGroup: { scope, id: "group-1" },
      boundRuns: [],
      candidateCharges: [],
      purposes: { kind: "unknown" },
      reconciliation: "unmatched",
    };
    expect(usageCharge(usage({ attribution: aggregate, posting: "evidence-only" }))).toMatchObject({
      ok: false,
      error: { code: "usage_not_chargeable" },
    });
  });
  it(
    "per-tier and per-source estimates carry residuals; an estimate never reads as a provider count",
    () => {
      const segment = (tier: string, source: number, n: string, allocation = "estimated") => ({
        tier,
        source: ref(source),
        tokens: k(n),
        allocation,
        manifest: H("f"),
      });
      const record = usage({
        segments: [
          segment("stable", 10, "600"),
          segment("history", 11, "400"),
          segment("history", 12, "100", "exact"),
        ],
      });
      expect(valid(UsageRecordSchema, record)).toBe(true);
      const b = usageBreakdown(record);
      expect(b.byTier.tiers.stable).toMatchObject({ value: "600", basis: "estimated" });
      expect(b.byTier.tiers.history).toMatchObject({ value: "500", basis: "estimated" });
      expect(b.byTier.tiers.context).toMatchObject({ state: "missing" });
      expect(b.byTier.residual).toMatchObject({ state: "known", value: "200", basis: "estimated" });
      expect(b.bySource.sources.map((s) => (s.tokens as { value: string }).value)).toEqual([
        "600",
        "400",
        "100",
      ]);
      expect(b.bySource.sources[2]?.tokens).toMatchObject({ basis: "reported" });
      expect(b.bySource.residual).toMatchObject({ value: "200", basis: "estimated" });
      expect(
        usageBreakdown(usage({ segments: [segment("stable", 10, "2000")] })).byTier.residual,
      ).toMatchObject({ state: "unknown", reason: "inconsistent" });
      expect(usageBreakdown(usage()).byTier.residual).toMatchObject({ value: "1300" });
    },
    HEAVY,
  );
});

const usd = (coefficient: string, scale = 2) => ({
  currency: "USD",
  amount: { coefficient, scale },
});
function cost(over: Record<string, unknown> = {}): CostRecord {
  return {
    usage: [ref(1)],
    reported: knownValue("reported", usd("120"), [ref(1)]),
    estimated: knownValue("estimated", usd("118"), [ref(1)]),
    rateComponents: [],
    coverage: { complete: true, missing: [] },
    attribution: {
      kind: "attempt",
      originalCharge: charge("charge-9"),
      attempt: { run: runRef, call: 9, attempt: 1 },
      purpose: "main",
    },
    service: "new_call",
    enforcementRef: ref(5),
    posting: "same-charge-only",
    ...over,
  } as unknown as CostRecord;
}

describe("valuations stay apart from enforcement, and zero served spend needs its proof (AC5; REQ-OBS-305)", () => {
  it(
    "reported, estimated and billed valuations are separate fields, returned untouched, and no charge reads them",
    () => {
      const c = cost({ billing: knownValue("reported", usd("125"), [ref(2)]) });
      expect(valid(CostRecordSchema, c)).toBe(true);
      expect(checkCost(c)).toEqual({ ok: true, value: c });
      expectTypeOf<Parameters<typeof usageCharge>>().toEqualTypeOf<[record: UsageRecord]>();
      const u = usage();
      expect(usageCharge(u)).toEqual(usageCharge(u));
      expect(
        checkCost(
          cost({
            reported: knownValue(
              "reported",
              { currency: "USD", amount: { coefficient: "1e2", scale: 0 } },
              [],
            ),
          }),
        ),
      ).toMatchObject({ ok: false, error: { code: "decimal_malformed" } });
    },
    HEAVY,
  );
  it("a new call reporting zero spend is refused: free is declared, never a default", () => {
    const zero = {
      reported: knownValue("reported", usd("0"), []),
      estimated: knownValue("estimated", usd("0", 0), []),
    };
    expect(checkCost(cost(zero))).toMatchObject({
      ok: false,
      error: { code: "zero_spend_unproven" },
    });
    expect(checkCost(cost({ ...zero, service: "declared_free" })).ok).toBe(true);
    expect(
      checkCost(
        cost({
          reported: unknownValue("unresolved", []),
          estimated: missingValue("not_captured", []),
        }),
      ).ok,
    ).toBe(true);
  });
  it(
    "zero served spend passes only with original-charge provenance and a no-new-call proof the record cites",
    () => {
      const proof = ref(30);
      const served = cost({
        reported: knownValue("reported", usd("0"), []),
        estimated: knownValue("estimated", usd("0"), []),
        service: "served",
        servedFrom: { charge: charge("charge-1"), event: ref(20) },
        usage: [ref(1), proof],
      });
      expect(valid(CostRecordSchema, served)).toBe(true);
      expect(checkCost(served, { noNewCall: [proof] })).toEqual({ ok: true, value: served });
      expect(checkCost(served)).toMatchObject({
        ok: false,
        error: { code: "zero_spend_unproven" },
      });
      expect(checkCost(served, { noNewCall: [ref(31)] })).toMatchObject({
        ok: false,
        error: { code: "zero_spend_unproven" },
      });
      const selfServed = {
        ...served,
        servedFrom: { charge: charge("charge-9"), event: ref(20) },
      } as CostRecord;
      expect(checkCost(selfServed, { noNewCall: [proof] })).toMatchObject({
        ok: false,
        error: { code: "zero_spend_unproven" },
      });
      expect(
        checkCost({ ...served, reported: knownValue("reported", usd("3"), []) } as CostRecord).ok,
      ).toBe(true);
    },
    HEAVY,
  );
});
