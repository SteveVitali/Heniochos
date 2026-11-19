/**
 * Estimates and the hard admission bound (SD-075; ADR-165; REQ-OBS-313, -314, -315, -317; T3 §5.1 and
 * §5.3), C0 slice. Pure and exact.
 * - **Labels.** Every token estimate carries its method and version, its request/model/dialect domain
 *   and its bound kind: `exact`, `conservative` (an independently justified finite error), `empirical`
 *   (sample statistics, descriptive only) or `unknown`. Only the first two admit a hard ceiling.
 * - **Reported-plus-delta** is an advisory trigger estimate: the prior inclusive reported input plus
 *   every appended or changed chunk, valid only while the anchor's report is complete and not suspect
 *   and the model, dialect, rendering and unchanged prefix match. Each invalidation is typed.
 * - **Hard admission** binds the rendered whole request's bound, the declared output bound and a
 *   finite tariff over every reachable tier, route and modifier, and refuses a required enforcement
 *   the route cannot provide. Unknown is never zero: a missing bound refuses, never defaults.
 * - **Residual exposure** is the sum over each unique simultaneous attempt of its unreserved
 *   worst-case exposure, plus a bounded unmediated-host exposure; any unbounded term refuses.
 */
import {
  type Decimal,
  type Digest,
  type Refusal,
  type Result,
  addDecimal,
  compareDecimal,
  err,
  multiplyDecimal,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { BudgetDimension } from "@heniochos/contracts/run";

const PART = "budget";
const UINT = /^(?:0|[1-9][0-9]{0,127})$/u;
const ZERO: Decimal = { coefficient: "0", scale: 0 };
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const label = (v: unknown): boolean => typeof v === "string" && v.length > 0 && v.length <= 256;
const isDecimal = (v: unknown): v is Decimal =>
  isRecord(v) &&
  typeof v.coefficient === "string" &&
  UINT.test(v.coefficient) &&
  Number.isInteger(v.scale) &&
  (v.scale as number) >= 0 &&
  (v.scale as number) <= 18;
const dec = (n: bigint | number | string): Decimal => ({
  coefficient: BigInt(n).toString(),
  scale: 0,
});
const add = (a: Decimal, b: Decimal): Decimal => unwrap(addDecimal(a, b), PART);
const mul = (a: Decimal, b: Decimal): Decimal => unwrap(multiplyDecimal(a, b), PART);
const max = (a: Decimal, b: Decimal): Decimal => (compareDecimal(a, b) === "less" ? b : a);

/** The four bound kinds an estimate declares (REQ-OBS-313). */
export const ESTIMATE_BOUNDS = ["exact", "conservative", "empirical", "unknown"] as const;
export type EstimateBound =
  | { readonly kind: "exact" }
  | {
      readonly kind: "conservative";
      readonly maxError: string;
      readonly evidence: Digest;
      readonly domain: string;
    }
  | {
      readonly kind: "empirical";
      readonly n: number;
      readonly min: string;
      readonly max: string;
      readonly corpus: Digest;
    }
  | { readonly kind: "unknown" };
/** A token estimate with its four labels: method and version, domain, and bound. */
export interface TokenEstimate {
  readonly method: string;
  readonly version: string;
  readonly domain: { readonly request: Digest; readonly model: string; readonly dialect: string };
  readonly tokens: string;
  readonly bound: EstimateBound;
}

/** The admission layer's closed refusal codes. */
export const ADMISSION_REFUSAL_CODES = [
  "estimate_unlabelled",
  "estimate_not_hard",
  "request_bound_missing",
  "output_bound_missing",
  "tariff_bound_missing",
  "tariff_unbounded",
  "unsupported_enforcement",
  "context_exceeded",
  "anchor_prefix_edited",
  "anchor_compacted",
  "anchor_model_changed",
  "anchor_rendering_changed",
  "anchor_report_suspect",
  "exposure_unbounded",
] as const;

/** An estimate with its four labels well formed, or `estimate_unlabelled` at the first missing label. */
export function checkEstimate(e: unknown): Result<TokenEstimate, Refusal> {
  const bad = (path: string, reason: string) =>
    err(refusal("estimate_unlabelled", reason, ["estimate", ...path.split(".")]));
  if (!isRecord(e)) {
    return bad("method", "an estimate is a labelled record");
  }
  if (!label(e.method)) {
    return bad("method", "an estimate names its method");
  }
  if (!label(e.version)) {
    return bad("version", "an estimate names its method's version");
  }
  const d = e.domain;
  if (!isRecord(d) || typeof d.request !== "string" || !label(d.model) || !label(d.dialect)) {
    return bad("domain", "an estimate names its request, model and dialect domain");
  }
  if (typeof e.tokens !== "string" || !UINT.test(e.tokens)) {
    return bad("tokens", "an estimate's tokens are a canonical non-negative integer");
  }
  const b = e.bound;
  const kind = isRecord(b) ? b.kind : undefined;
  if (!(ESTIMATE_BOUNDS as readonly unknown[]).includes(kind)) {
    return bad("bound", "an estimate declares its bound kind");
  }
  if (
    kind === "conservative" &&
    (typeof (b as Record<string, unknown>).maxError !== "string" ||
      !UINT.test((b as Record<string, string>).maxError as string))
  ) {
    return bad("bound.maxError", "a conservative bound states its finite maximum error");
  }
  return ok(e as unknown as TokenEstimate);
}

/** The anchor reported-plus-delta needs (T3 §5.1): the prior inclusive reported input and what it was reported under. */
export interface PrefixAnchor {
  readonly reportedInput: string;
  readonly model: string;
  readonly dialect: string;
  /** The adapter rendering and tool-schema digest the report was made under. */
  readonly rendering: Digest;
  /** The digest of the request prefix the report covered (its unchanged-prefix manifest). */
  readonly prefix: Digest;
  readonly report: "complete" | "suspect" | "incomplete";
}
/** The request now: what it is rendered under, its anchored prefix as rendered now, and every appended or changed chunk's estimate. */
export interface PromptState {
  readonly request: Digest;
  readonly model: string;
  readonly dialect: string;
  readonly rendering: Digest;
  readonly prefix: Digest;
  readonly compacted: boolean;
  readonly appended: readonly string[];
}

/**
 * The reported-plus-delta estimate (REQ-OBS-314): the anchor's reported input plus every appended or
 * changed chunk, labelled `reported_plus_delta` with an `unknown` bound, so it is advisory and never
 * admits a hard ceiling. A suspect or incomplete report, a compaction, a prefix edit or a model,
 * dialect or rendering change refuses with that invalidation's code; the caller falls back to full
 * estimation, never carrying the stale value.
 */
export function reportedPlusDelta(
  anchor: PrefixAnchor,
  now: PromptState,
  version = "1",
): Result<TokenEstimate, Refusal> {
  const invalid = (code: (typeof ADMISSION_REFUSAL_CODES)[number], reason: string) =>
    err(refusal(code, reason, ["anchor"]));
  if (anchor.report !== "complete") {
    return invalid("anchor_report_suspect", "a suspect or incomplete report anchors nothing");
  }
  if (now.compacted) {
    return invalid("anchor_compacted", "a compaction invalidates the unchanged-prefix anchor");
  }
  if (now.prefix !== anchor.prefix) {
    return invalid("anchor_prefix_edited", "an edited prefix invalidates the anchor");
  }
  if (now.model !== anchor.model || now.dialect !== anchor.dialect) {
    return invalid("anchor_model_changed", "a different model or dialect invalidates the anchor");
  }
  if (now.rendering !== anchor.rendering) {
    return invalid(
      "anchor_rendering_changed",
      "a changed rendering or tool schema invalidates the anchor",
    );
  }
  if (!UINT.test(anchor.reportedInput) || !now.appended.every((t) => UINT.test(t))) {
    return invalid("anchor_report_suspect", "every count is a canonical non-negative integer");
  }
  const tokens = now.appended.reduce((s, t) => s + BigInt(t), BigInt(anchor.reportedInput));
  return ok({
    method: "reported_plus_delta",
    version,
    domain: { request: now.request, model: now.model, dialect: now.dialect },
    tokens: tokens.toString(),
    bound: { kind: "unknown" },
  });
}

/** A finite tariff bound (REQ-OBS-315): per-token USD rates for every reachable tier, route and modifier, and the price-change bound over the request's lifetime. */
export interface TariffBound {
  readonly priceRecord: Digest;
  readonly currency: "USD";
  readonly rates: readonly { readonly input: Decimal; readonly output: Decimal }[];
  readonly change:
    | { readonly kind: "agreed" }
    | { readonly kind: "bounded"; readonly fraction: Decimal }
    | { readonly kind: "unbounded" };
}
/** What hard admission binds: the rendered whole request's estimate, the declared output bound, the tariff, and the enforcement the route can provide before dispatch. */
export interface HardAdmissionInput {
  readonly request?: TokenEstimate;
  readonly output?: number;
  readonly tariff?: TariffBound;
  /** The dimensions whose hard enforcement this call requires. */
  readonly required: readonly BudgetDimension[];
  /** The dimensions the call's route enforces before dispatch. */
  readonly supported: readonly BudgetDimension[];
  readonly contextWindow?: number;
}
/** The conservative upper bound of one call: tokens, and cost in USD or `unpriced` when no tariff prices it. */
export interface HardBound {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly totalTokens: number;
  readonly cost: Decimal | "unpriced";
}

/** The USD cost of `input` and `output` tokens at the tariff's highest reachable rate for each class, exact. */
export function priceTokens(tariff: TariffBound, input: number, output: number): Decimal {
  const [first, ...rest] = tariff.rates;
  if (!first) {
    return ZERO;
  }
  const top = rest.reduce(
    (m, r) => ({ input: max(m.input, r.input), output: max(m.output, r.output) }),
    first,
  );
  return add(mul(top.input, dec(input)), mul(top.output, dec(output)));
}

/**
 * The hard admission bound of one call (REQ-OBS-313, -315): the input upper bound from an `exact` or
 * `conservative` estimate of the rendered whole request (estimate plus its maximum error), the declared
 * output bound, and their cost at the highest reachable rate, scaled by the price-change bound. It
 * refuses, typed, a missing or unlabelled request estimate, an empirical or unknown bound, a missing
 * output bound, a missing or unbounded tariff when cost is required, a required enforcement the route
 * does not support, and a request that cannot fit the context window.
 */
export function hardAdmissionBound(input: HardAdmissionInput): Result<HardBound, Refusal> {
  const unsupported = input.required.find((d) => !input.supported.includes(d));
  if (unsupported) {
    return err(
      refusal(
        "unsupported_enforcement",
        "a required enforcement the route cannot provide before dispatch is refused, never weakened",
        ["required", unsupported],
      ),
    );
  }
  if (input.request === undefined) {
    return err(
      refusal(
        "request_bound_missing",
        "hard admission needs a bound on the rendered whole request",
        ["request"],
      ),
    );
  }
  const e = checkEstimate(input.request);
  if (!e.ok) {
    return e;
  }
  const b = e.value.bound;
  if (b.kind !== "exact" && b.kind !== "conservative") {
    return err(
      refusal(
        "estimate_not_hard",
        "only an exact or conservative bound admits a hard ceiling; empirical maxima are descriptive",
        ["request", "bound"],
      ),
    );
  }
  if (input.output === undefined || !Number.isSafeInteger(input.output) || input.output < 0) {
    return err(
      refusal("output_bound_missing", "hard admission needs the declared output bound", ["output"]),
    );
  }
  const inputTokens = Number(
    BigInt(e.value.tokens) + (b.kind === "conservative" ? BigInt(b.maxError) : 0n),
  );
  if (!Number.isSafeInteger(inputTokens)) {
    return err(
      refusal("estimate_not_hard", "the input bound is a safe integer", ["request", "tokens"]),
    );
  }
  const totalTokens = inputTokens + input.output;
  if (input.contextWindow !== undefined && totalTokens > input.contextWindow) {
    return err(
      refusal(
        "context_exceeded",
        "the bounded request and its output do not fit the context window",
        ["contextWindow"],
      ),
    );
  }
  const priced = input.required.includes("cost_usd");
  if (input.tariff === undefined) {
    return priced
      ? err(
          refusal("tariff_bound_missing", "a cost ceiling needs a valid finite tariff bound", [
            "tariff",
          ]),
        )
      : ok({ inputTokens, outputTokens: input.output, totalTokens, cost: "unpriced" });
  }
  const t = input.tariff;
  if (t.change.kind === "unbounded") {
    return err(
      refusal(
        "tariff_unbounded",
        "hard spend admission needs an agreed tariff or a finite price-change bound",
        ["tariff", "change"],
      ),
    );
  }
  if (t.rates.length === 0 || !t.rates.every((r) => isDecimal(r.input) && isDecimal(r.output))) {
    return err(
      refusal(
        "tariff_bound_missing",
        "the tariff states every reachable tier, route and modifier rate",
        ["tariff", "rates"],
      ),
    );
  }
  if (t.change.kind === "bounded" && !isDecimal(t.change.fraction)) {
    return err(
      refusal("tariff_unbounded", "a price-change bound is a finite non-negative fraction", [
        "tariff",
        "change",
      ]),
    );
  }
  const base = priceTokens(t, inputTokens, input.output);
  const cost = t.change.kind === "bounded" ? mul(base, add(dec(1), t.change.fraction)) : base;
  return ok({ inputTokens, outputTokens: input.output, totalTokens, cost });
}

/** One unique simultaneous attempt's unreserved worst-case exposure in USD (0 when its bound is reserved in full). */
export interface InFlightAttempt {
  readonly attempt: string;
  readonly unreserved: Decimal | "unbounded";
}
/**
 * The finite residual exposure (REQ-OBS-317, T3 §5.3): the sum over each unique attempt, counted once
 * however often it is listed, of its unreserved exposure, plus the bounded unmediated-host exposure.
 * A reservation already held is not added again. Any unbounded term gives no finite guarantee and
 * refuses `exposure_unbounded`.
 */
export function residualExposure(
  attempts: readonly InFlightAttempt[],
  hosted: Decimal = ZERO,
): Result<Decimal, Refusal> {
  const unique = new Map(attempts.map((a) => [a.attempt, a.unreserved]));
  let total = hosted;
  for (const [attempt, u] of unique) {
    if (u === "unbounded" || !isDecimal(u)) {
      return err(
        refusal("exposure_unbounded", "an unbounded attempt gives no finite overshoot guarantee", [
          "attempts",
          attempt,
        ]),
      );
    }
    total = add(total, u);
  }
  return ok(total);
}
