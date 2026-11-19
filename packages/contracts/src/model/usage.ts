/**
 * The canonical usage semantics (SD-065; ADR-146; REQ-OBS-302 to -305 and REQ-POS-1113 as SR-11 reads
 * it; T3 §3.2–§3.3), over T10's `UsageRecord` and `CostRecord` (SD-033; ADR-053). Pure and I/O-free:
 * - normalization counts each input token once, keeps the raw mapping, and keeps an unknown inclusion
 *   unknown (REQ-OBS-302; its output/reasoning-overlap clause is the later slice, Amendment 1 A-18);
 * - the provenance fields stay orthogonal and are read back field by field (REQ-OBS-303);
 * - the purpose domain is closed, a model attempt's charge consumes calls and tokens and never a
 *   strategy step, and segment estimates carry their residuals (REQ-OBS-304);
 * - the three valuations stay separate, feed no charge, and zero served spend needs its proof (REQ-OBS-305).
 */
import type { QuantityOf, Value } from "../accounting.js";
import { checkMoney, compareDecimal } from "../arithmetic.js";
import { canonicalize } from "../canonical.js";
import { refusal } from "../errors.js";
import type {
  ChargeRef,
  CostRecord,
  RecordRef,
  Refusal,
  UInt,
  UsagePurpose,
  UsageRecord,
} from "../generated/types.js";
import { type Result, err, ok } from "../result.js";
import {
  addQuantity,
  differenceCounts,
  knownValue,
  mergeEvidence,
  missingValue,
  sumCounts,
  unknownValue,
} from "../values.js";
import { USAGE_PURPOSES } from "./vocabulary.js";

type Inclusion = "included" | "excluded" | "unknown";
const key = (x: unknown): string => {
  const c = canonicalize(x);
  return c.ok ? c.value : `\u0000${String(x)}`;
};
const nonEmpty = <T>(xs: readonly T[]): xs is readonly [T, ...T[]] => xs.length > 0;

/** A purpose tag checked against the closed domain: absent is `purpose_missing`, any other tag (`review`, `curation` among them) `purpose_unknown`. */
export function checkPurpose(tag: unknown): Result<UsagePurpose, Refusal> {
  if (tag === undefined || tag === null || tag === "") {
    return err(refusal("purpose_missing", "every model call's usage carries a purpose tag"));
  }
  if ((USAGE_PURPOSES as readonly unknown[]).includes(tag)) {
    return ok(tag as UsagePurpose);
  }
  return err(
    refusal(
      "purpose_unknown",
      "a purpose is one of USAGE_PURPOSES; review and curation are not purposes (SR-11: REQ-OBS-304 governs REQ-POS-1113)",
    ),
  );
}

/** A dialect's raw input counts, each already a typed value: its one wire input count and the cache classes it reports beside it. */
export interface RawInputUsage {
  readonly input: Value<UInt>;
  readonly cacheRead: Value<UInt>;
  readonly cacheWrite: Value<UInt>;
  readonly writesByTTL: readonly { readonly ttl: string; readonly tokens: Value<UInt> }[];
}
/** The dialect's mapping contract: whether its wire input count already includes each cache class. */
export interface InputInclusion {
  readonly cacheRead: "included" | "excluded" | "unknown";
  readonly cacheWrite: "included" | "excluded" | "unknown";
}
export interface NormalizedInput {
  /** `UsageRecord.input`: the total includes uncached input, cache reads and cache writes, each token once. */
  readonly input: UsageRecord["input"];
  /** The raw mapping, as reported: the wire counts and the inclusion contract they were read under. */
  readonly raw: { readonly usage: RawInputUsage; readonly inclusion: InputInclusion };
}

const TTL = /^(?:[1-9][0-9]{0,5}[mh]|provider|unknown)$/u;
const isZero = (v: Value<UInt>): boolean => v.state === "known" && v.value === "0";

/** Cache-write TTL buckets are disjoint parts of `cacheWrite`, never more input: they fill a missing total, and a disagreeing known total is `unknown/inconsistent`. */
function reconcileWrites(cacheWrite: Value<UInt>, buckets: readonly Value<UInt>[]): Value<UInt> {
  if (!nonEmpty(buckets)) {
    return cacheWrite;
  }
  const parts = sumCounts(buckets);
  if (parts.state !== "known") {
    return cacheWrite;
  }
  if (cacheWrite.state === "missing") {
    return knownValue("derived", parts.value, mergeEvidence([cacheWrite.evidence, parts.evidence]));
  }
  if (cacheWrite.state === "known" && cacheWrite.value !== parts.value) {
    return unknownValue("inconsistent", mergeEvidence([cacheWrite.evidence, parts.evidence]));
  }
  return cacheWrite;
}

/**
 * Normalizes a dialect's input counts (T3 §3.3 rules 1–2). An excluded cache class is added to the
 * wire count for the inclusive total; an included one is subtracted from it for the uncached count;
 * so `uncached + cacheRead + cacheWrite = total` whenever all four are known. A class whose inclusion
 * is unknown (and is not a known zero) leaves the total and the uncached count `unknown/unresolved`.
 */
export function normalizeInput(raw: RawInputUsage, inclusion: InputInclusion): NormalizedInput {
  const cacheWrite = reconcileWrites(
    raw.cacheWrite,
    raw.writesByTTL.map((b) => b.tokens),
  );
  const classes: readonly (readonly [Inclusion, Value<UInt>])[] = [
    [inclusion.cacheRead, raw.cacheRead],
    [inclusion.cacheWrite, cacheWrite],
  ];
  const writesByTTL = raw.writesByTTL.map((b) => ({
    ttl: TTL.test(b.ttl) ? b.ttl : "unknown",
    tokens: b.tokens,
  }));
  const out = (total: Value<UInt>, uncached: Value<UInt>): NormalizedInput => ({
    input: { total, uncached, cacheRead: raw.cacheRead, cacheWrite, writesByTTL },
    raw: { usage: raw, inclusion },
  });
  const open = classes.filter(([i, v]) => i !== "included" && i !== "excluded" && !isZero(v));
  if (open.length) {
    const unresolved = unknownValue(
      "unresolved",
      mergeEvidence([raw.input.evidence, ...open.map(([, v]) => v.evidence)]),
    );
    return out(unresolved, unresolved);
  }
  const excluded = classes.filter(([i]) => i !== "included").map(([, v]) => v);
  const included = classes.filter(([i]) => i === "included").map(([, v]) => v);
  return out(sumCounts([raw.input, ...excluded]), included.reduce(differenceCounts, raw.input));
}

/**
 * A top-level count with a provider's internal iterations (T3 §3.3 rule 3): only excluded iterations
 * are added, each identity once; an included one is already in the count; an iteration whose
 * inclusion is unknown leaves the total `unknown/unresolved` rather than double-counting it.
 */
export function combineIterations(
  top: Value<UInt>,
  iterations: readonly {
    readonly identity: string;
    readonly inclusion: "included" | "excluded" | "unknown";
    readonly tokens: Value<UInt>;
  }[],
): Value<UInt> {
  const evidence = mergeEvidence([top.evidence, ...iterations.map((i) => i.tokens.evidence)]);
  if (iterations.some((i) => i.inclusion !== "included" && i.inclusion !== "excluded")) {
    return unknownValue("unresolved", evidence);
  }
  const excluded = new Map<string, Value<UInt>>();
  for (const i of iterations.filter((x) => x.inclusion === "excluded")) {
    const seen = excluded.get(i.identity);
    if (seen === undefined) {
      excluded.set(i.identity, i.tokens);
    } else if (
      key(seen.state === "known" ? seen.value : seen.state) !==
      key(i.tokens.state === "known" ? i.tokens.value : i.tokens.state)
    ) {
      return unknownValue("inconsistent", evidence);
    }
  }
  return sumCounts([top, ...excluded.values()]);
}

type UsageField =
  | "input.total"
  | "input.uncached"
  | "input.cacheRead"
  | "input.cacheWrite"
  | "output.total"
  | "output.reasoning"
  | "output.text"
  | "output.other";
const FIELDS: readonly UsageField[] = [
  "input.total",
  "input.uncached",
  "input.cacheRead",
  "input.cacheWrite",
  "output.total",
  "output.reasoning",
  "output.text",
  "output.other",
];

/** A usage record's provenance, field by field: each member varies on its own, and none is inferred from another. */
export interface UsageProvenance {
  readonly channel: UsageRecord["channel"];
  readonly source: UsageRecord["source"];
  readonly scope: UsageRecord["scope"];
  readonly accumulation: UsageRecord["accumulation"];
  readonly coverage: UsageRecord["coverage"];
  /** The original charge an attempt observation posts to, or the aggregate coverage group that is evidence only. */
  readonly charge:
    | { readonly kind: "attempt"; readonly originalCharge: ChargeRef }
    | {
        readonly kind: "aggregate";
        readonly coverageGroup: Extract<
          UsageRecord["attribution"],
          { readonly kind: "aggregate" }
        >["coverageGroup"];
      };
  /** Each count's basis, or its state when it is not known. */
  readonly basis: Readonly<
    Record<
      | "input.total"
      | "input.uncached"
      | "input.cacheRead"
      | "input.cacheWrite"
      | "output.total"
      | "output.reasoning"
      | "output.text"
      | "output.other",
      "measured" | "reported" | "derived" | "estimated" | "missing" | "unknown"
    >
  >;
}

/** Reads the canonical record's orthogonal provenance (REQ-OBS-303): where it was observed, who observed it, its scope, accumulation, coverage, charge identity and per-field basis. */
export function usageProvenance(record: UsageRecord): UsageProvenance {
  const value = (path: UsageField): Value<UInt> => {
    const [side, name] = path.split(".") as ["input" | "output", string];
    return (record[side] as unknown as Record<string, Value<UInt>>)[name] as Value<UInt>;
  };
  const a = record.attribution;
  return {
    channel: record.channel,
    source: record.source,
    scope: record.scope,
    accumulation: record.accumulation,
    coverage: record.coverage,
    charge:
      a.kind === "attempt"
        ? { kind: "attempt", originalCharge: a.originalCharge }
        : { kind: "aggregate", coverageGroup: a.coverageGroup },
    basis: Object.fromEntries(
      FIELDS.map((f) => [f, ((v) => (v.state === "known" ? v.basis : v.state))(value(f))]),
    ) as UsageProvenance["basis"],
  };
}

type Tier = "stable" | "context" | "history" | "volatile";
const TIERS: readonly Tier[] = ["stable", "context", "history", "volatile"];

/** Per-tier and per-source token estimates, each view with its residual: the input tokens no segment accounts for. */
export interface UsageBreakdown {
  readonly byTier: {
    readonly tiers: Readonly<Record<"stable" | "context" | "history" | "volatile", Value<UInt>>>;
    readonly residual: Value<UInt>;
  };
  readonly bySource: {
    readonly sources: readonly { readonly source: RecordRef; readonly tokens: Value<UInt> }[];
    readonly residual: Value<UInt>;
  };
}

/**
 * The record's segments by tier and by source (T3 §3.3 rule 4), for inspection, never billing. An
 * estimated allocation stays `estimated`, so its sums never read as provider counts; a tier with no
 * segment is `missing`, never `0`; each residual is the input total less that view's segments, and
 * stays visible (a negative one is `unknown/inconsistent`).
 */
export function usageBreakdown(record: UsageRecord): UsageBreakdown {
  const segments = (record.segments ?? []).map((s) => ({
    ...s,
    tokens:
      s.allocation === "estimated" && s.tokens.state === "known"
        ? knownValue("estimated", s.tokens.value, s.tokens.evidence)
        : s.tokens,
  }));
  const residual = (parts: readonly Value<UInt>[]): Value<UInt> =>
    nonEmpty(parts) ? differenceCounts(record.input.total, sumCounts(parts)) : record.input.total;
  const tiers = Object.fromEntries(
    TIERS.map((t) => {
      const of = segments.filter((s) => s.tier === t).map((s) => s.tokens);
      return [t, nonEmpty(of) ? sumCounts(of) : missingValue("not_captured", [])];
    }),
  ) as Record<Tier, Value<UInt>>;
  const bySource = new Map<string, { source: RecordRef; parts: Value<UInt>[] }>();
  for (const s of segments) {
    const entry = bySource.get(key(s.source)) ?? { source: s.source, parts: [] };
    entry.parts.push(s.tokens);
    bySource.set(key(s.source), entry);
  }
  const sources = [...bySource.values()].map(({ source, parts }) => ({
    source,
    tokens: sumCounts(parts as [Value<UInt>, ...Value<UInt>[]]),
  }));
  return {
    byTier: {
      tiers,
      residual: residual(
        TIERS.filter((t) => segments.some((s) => s.tier === t)).map((t) => tiers[t]),
      ),
    },
    bySource: { sources, residual: residual(sources.map((s) => s.tokens)) },
  };
}

/** One model attempt's enforcement quantities, under its original charge and purpose. There is no strategy-step member: steps are counted by step identity, never by a model call. */
export interface UsageCharge {
  readonly purpose: UsagePurpose;
  readonly originalCharge: ChargeRef;
  readonly observation: RecordRef;
  readonly quantities: {
    readonly model_calls: QuantityOf<"model_calls">;
    readonly input_tokens: QuantityOf<"input_tokens">;
    readonly output_tokens: QuantityOf<"output_tokens">;
    readonly total_tokens: QuantityOf<"total_tokens">;
  };
}

const quantity = <D extends "model_calls" | "input_tokens" | "output_tokens" | "total_tokens">(
  dimension: D,
  v: Value<UInt>,
): QuantityOf<D> => ({ ...v, dimension }) as unknown as QuantityOf<D>;

/**
 * An attempt observation's charge (T3 §3.3 rule 5): one model call and its tokens, unknown kept
 * unknown, for every purpose alike. A compaction call is charged its calls and tokens and no strategy
 * step. The record's valuations take no part: the charge reads usage only. An aggregate observation
 * is evidence and posts to no charge (`usage_not_chargeable`); a missing or unknown purpose is refused.
 */
export function usageCharge(record: UsageRecord): Result<UsageCharge, Refusal> {
  const a = record.attribution;
  if (a?.kind !== "attempt") {
    return err(
      refusal(
        "usage_not_chargeable",
        "an aggregate observation is evidence only and posts to no charge",
      ),
    );
  }
  const purpose = checkPurpose(a.purpose);
  if (!purpose.ok) {
    return purpose;
  }
  return ok({
    purpose: purpose.value,
    originalCharge: a.originalCharge,
    observation: record.observationId,
    quantities: {
      model_calls: quantity("model_calls", knownValue("derived", "1", [record.observationId])),
      input_tokens: quantity("input_tokens", record.input.total),
      output_tokens: quantity("output_tokens", record.output.total),
      total_tokens: quantity("total_tokens", sumCounts([record.input.total, record.output.total])),
    },
  });
}

/**
 * The charges by purpose, so compaction, judging and tool-internal model use are each a separable
 * line (REQ-POS-1113). Each original charge counts once: a second observation of it corroborates and
 * is not added.
 */
export function purposeLines(
  charges: readonly UsageCharge[],
): Partial<Readonly<Record<UsagePurpose, UsageCharge["quantities"]>>> {
  const seen = new Set<string>();
  const lines: Partial<Record<UsagePurpose, UsageCharge["quantities"]>> = {};
  for (const c of charges) {
    if (seen.has(key(c.originalCharge))) {
      continue;
    }
    seen.add(key(c.originalCharge));
    const line = lines[c.purpose];
    const q = c.quantities;
    lines[c.purpose] = line
      ? {
          model_calls: addQuantity(line.model_calls, q.model_calls),
          input_tokens: addQuantity(line.input_tokens, q.input_tokens),
          output_tokens: addQuantity(line.output_tokens, q.output_tokens),
          total_tokens: addQuantity(line.total_tokens, q.total_tokens),
        }
      : q;
  }
  return lines;
}

const ZERO = { coefficient: "0", scale: 0 } as const;

/**
 * A cost record's valuation rules (REQ-OBS-305; T3 §3.3 rule 6). The reported, estimated and billed
 * valuations are checked one by one and returned untouched: none is merged into another, and none is
 * an enforcement charge or hold. A record whose known valuations are all zero is admitted only as
 * `declared_free`, or as `served` naming a different original charge with a no-new-call proof whose
 * records the record cites in its `usage`; otherwise it is refused `zero_spend_unproven`.
 */
export function checkCost(
  record: CostRecord,
  proof: { readonly noNewCall?: readonly RecordRef[] } = {},
): Result<CostRecord, Refusal> {
  const valuations = [
    record.reported,
    record.estimated,
    ...(record.billing ? [record.billing] : []),
  ];
  for (const v of valuations) {
    if (v.state !== "known") {
      continue;
    }
    const m = checkMoney(v.value);
    if (!m.ok) {
      return m;
    }
  }
  const known = valuations.flatMap((v) => (v.state === "known" ? [v.value] : []));
  const zero = known.length > 0 && known.every((m) => compareDecimal(m.amount, ZERO) === "equal");
  if (!zero || record.attribution.kind !== "attempt" || record.service === "declared_free") {
    return ok(record);
  }
  if (record.service !== "served") {
    return err(
      refusal(
        "zero_spend_unproven",
        "a new call's zero spend is declared free or it is not zero; zero is never a default",
      ),
    );
  }
  if (key(record.servedFrom.charge) === key(record.attribution.originalCharge)) {
    return err(
      refusal(
        "zero_spend_unproven",
        "a served call names the original charge that paid for it, not its own",
      ),
    );
  }
  const cited = new Set(record.usage.map(key));
  const noNewCall = proof.noNewCall ?? [];
  if (noNewCall.length === 0 || !noNewCall.every((r) => cited.has(key(r)))) {
    return err(
      refusal(
        "zero_spend_unproven",
        "zero new served spend needs a no-new-call proof that the record cites in its usage",
      ),
    );
  }
  return ok(record);
}
