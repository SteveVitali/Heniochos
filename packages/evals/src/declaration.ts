/**
 * Scorer declarations and score values (SD-159; ADR-281; REQ-EVAL-100, REQ-EVAL-101; E1:630–631).
 * A declaration states its scale, its direction and, when it gates, the pass threshold that fits
 * the scale; a value is checked against the declared scale; a mapping of named values is checked
 * entry by entry. Every check returns a typed refusal, never a coerced value.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  ScoreScalar,
  ScoreValue,
  ScorerDeclaration,
  ScorerRef,
} from "@heniochos/contracts/measurement";

/** The part id this package's refusals carry. */
export const PART = "evals";

type Scale = ScorerDeclaration["scale"];
type Threshold = NonNullable<ScorerDeclaration["threshold"]>;
const no = (code: string, reason: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, reason, path));
const distinct = (xs: readonly string[]) => new Set(xs).size === xs.length;

/** The declaration's content address: T3's digest of its canonical form. */
export const declarationDigest = (d: ScorerDeclaration): Result<Digest, Refusal> => digest(d);

/** Whether `ref` names the scorer `d` declares. */
export const declares = (d: ScorerDeclaration, ref: ScorerRef): boolean =>
  d.scorer.id === ref.id && d.scorer.version === ref.version;

/** Whether `t` is a threshold of `scale`'s kind and inside it. */
function fits(scale: Scale, t: Threshold): boolean {
  switch (scale.kind) {
    case "binary":
      return typeof t === "boolean";
    case "numeric":
      return typeof t === "number" && Number.isFinite(t) && t >= scale.min && t <= scale.max;
    case "ordinal":
      return typeof t === "string" && scale.levels.includes(t);
    case "categorical":
      return (
        Array.isArray(t) &&
        t.length > 0 &&
        distinct(t) &&
        t.every((c: string) => scale.categories.includes(c))
      );
  }
}

/**
 * REQ-EVAL-100: refuses a numeric scale without finite min below max, repeated levels or
 * categories, a direction its scale does not take, a gating declaration without its threshold,
 * and a threshold that does not fit the scale.
 */
export function checkDeclaration(d: ScorerDeclaration): Result<ScorerDeclaration, Refusal> {
  const { scale } = d;
  const valid =
    scale.kind === "numeric"
      ? Number.isFinite(scale.min) && Number.isFinite(scale.max) && scale.min < scale.max
      : scale.kind === "binary" ||
        distinct(scale.kind === "ordinal" ? scale.levels : scale.categories);
  if (!valid) {
    return no(
      "scale_invalid",
      "a numeric scale has finite bounds, min below max; levels and categories are distinct",
      ["scale"],
    );
  }
  if ((scale.kind === "categorical") !== (d.direction === "unordered")) {
    return no("direction_invalid", "a categorical scale is unordered, and only it", ["direction"]);
  }
  if (d.gating && d.threshold === undefined) {
    return no("threshold_missing", "a gating declaration states its pass threshold", ["threshold"]);
  }
  if (d.threshold !== undefined && !fits(scale, d.threshold)) {
    return no("threshold_invalid", "the pass threshold is of the scale's kind and inside it", [
      "threshold",
    ]);
  }
  return ok(d);
}

/** Why `v` is not a value of `scale`, or null. */
function scalarIssue(scale: Scale, v: ScoreScalar): string | null {
  switch (scale.kind) {
    case "binary":
      return v.kind === "assertion" ? null : "a binary scale takes an assertion";
    case "numeric":
      return v.kind === "number" &&
        Number.isFinite(v.value) &&
        v.value >= scale.min &&
        v.value <= scale.max
        ? null
        : "a numeric value is finite and between the scale's min and max";
    case "ordinal":
      return v.kind === "label" && scale.levels.includes(v.value)
        ? null
        : "an ordinal value is one of the scale's labelled levels";
    case "categorical":
      return v.kind === "label" && scale.categories.includes(v.value)
        ? null
        : "a categorical value is one of the scale's categories";
  }
}

/** REQ-EVAL-101: `value` against `d`'s scale; a mapping's every named value is checked. */
export function checkValue(d: ScorerDeclaration, value: ScoreValue): Result<ScoreValue, Refusal> {
  if (value.kind === "mapping") {
    for (const [name, v] of Object.entries(value.values)) {
      const issue = scalarIssue(d.scale, v);
      if (issue) {
        return no("value_invalid", issue, ["values", name]);
      }
    }
    return ok(value);
  }
  const issue = scalarIssue(d.scale, value);
  return issue ? no("value_invalid", issue) : ok(value);
}

/** Whether one value meets `d`'s threshold, in its direction. */
function scalarPasses(d: ScorerDeclaration, t: Threshold, v: ScoreScalar): boolean {
  const { scale } = d;
  if (scale.kind === "categorical") {
    return v.kind === "label" && Array.isArray(t) && t.includes(v.value);
  }
  if (scale.kind === "binary") {
    return v.kind === "assertion" && v.value === t;
  }
  const at = (x: number | string) =>
    typeof x === "number" ? x : scale.kind === "ordinal" ? scale.levels.indexOf(x) : Number.NaN;
  const [value, bar] = [at(v.value as number | string), at(t as number | string)];
  return d.direction === "higher" ? value >= bar : value <= bar;
}

/** Whether a checked `value` passes a gating declaration; a mapping passes when every named value does. */
export function passes(d: ScorerDeclaration, value: ScoreValue): boolean {
  const t = d.threshold;
  if (!d.gating || t === undefined) {
    return false;
  }
  return value.kind === "mapping"
    ? Object.values(value.values).every((v) => scalarPasses(d, t, v))
    : scalarPasses(d, t, value);
}
