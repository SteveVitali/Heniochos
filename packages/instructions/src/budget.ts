/**
 * Prompt accounting and budgets (K5 §3.4 and §7; REQ-KRN-733, -734, REQ-SCOPE-309; SD-198, ADR-200).
 * Tokens come only from an injected counter that names its method; with none, a count is `unknown`,
 * never zero and never guessed. Required sources that do not fit refuse; optional ones are excluded
 * whole, in set order, with a recorded reason; nothing is truncated. `checkStaticPrefix` is the one
 * static-prefix × maximum-iterations consistency check.
 */
import { type Digest, type Refusal, type Result, err, ok } from "@heniochos/contracts";
import type { TokenCount } from "@heniochos/contracts/harness";
import type { BudgetVector } from "@heniochos/contracts/run";
import { EXCLUSION_REASON, refuse } from "./kinds.js";

/** The token counter seam. Its counts carry their method; only an `exact` or `conservative` bound over a full request admits a hard limit. */
export interface TokenCounter {
  readonly method: TokenCount["method"];
  readonly bound: "exact" | "conservative" | "empirical" | "unknown";
  readonly fullRequest: boolean;
  count(bytes: Uint8Array): TokenCount | "unknown";
}
export interface InstructionBudget {
  readonly bytes?: number;
  readonly tokens?: number;
  readonly fileBytes?: number;
  readonly hard?: boolean;
}
/** K5 §3.4's proposed C0 caps, uncalibrated finite bounds. The token cap applies only with a counter. */
export const C0_CAPS = Object.freeze({
  roots: 8,
  files: 64,
  principal: 16,
  depth: 32,
  entries: 65_536,
  fileBytes: 65_536,
  tokens: 6_000,
  targets: 16,
  bindings: 16,
});

export interface SegmentAccount {
  readonly source: string;
  readonly version: Digest;
  readonly tier: "context";
  readonly loadStage: "startup" | "on-demand";
  readonly bytes: number;
  readonly tokens: TokenCount | "unknown";
  readonly inclusion: "included" | "excluded";
  readonly reason?: string;
}
/** Bytes and tokens by source and version, the wrapper apart, and the residual (the rendered request's remainder is the assembler's to measure). */
export interface InstructionAccounting {
  readonly method: TokenCount["method"] | "none";
  readonly segments: readonly SegmentAccount[];
  readonly wrapper: { readonly bytes: number; readonly tokens: TokenCount | "unknown" };
  readonly residual: "unknown";
}
export interface Candidate {
  readonly source: string;
  readonly version: Digest;
  readonly required: boolean;
  readonly bytes: Uint8Array;
  /** The file's size when its bytes were not read because it exceeds the per-file cap. */
  readonly size?: number;
  /** The source's rendered wrapper with no text: accounted apart from the source's own bytes. */
  readonly wrapper: string;
  readonly loadStage: "startup" | "on-demand";
}

const enc = new TextEncoder();
const tokensOf = (counter: TokenCounter | undefined, b: Uint8Array): TokenCount | "unknown" =>
  counter ? counter.count(b) : "unknown";
const sum = (
  ts: readonly (TokenCount | "unknown")[],
  method: TokenCount["method"],
): TokenCount | "unknown" =>
  ts.some((t) => t === "unknown")
    ? "unknown"
    : { value: ts.reduce((n, t) => n + (t as TokenCount).value, 0), method };

/** Accounts `candidates` (in set order) against `budget` and decides each one's inclusion, deterministically. */
export function selectWithinBudget(
  candidates: readonly Candidate[],
  budget: InstructionBudget,
  counter: TokenCounter | undefined,
): Result<InstructionAccounting, Refusal> {
  if (
    budget.hard &&
    !(
      counter &&
      (counter.bound === "exact" || counter.bound === "conservative") &&
      counter.fullRequest
    )
  ) {
    return err(
      refuse(
        "estimate_not_hard",
        "only an exact or conservative full-request bound admits a hard limit",
      ),
    );
  }
  if (budget.tokens !== undefined && !counter) {
    return err(refuse("seam_missing", "a token budget needs a token counter; no count is guessed"));
  }
  const tokenCap = budget.tokens ?? (counter ? C0_CAPS.tokens : undefined);
  const rows = candidates.map((c) => {
    const wrapper = enc.encode(c.wrapper);
    return {
      c,
      tokens: tokensOf(counter, c.bytes),
      wrapper: { bytes: wrapper.length, tokens: tokensOf(counter, wrapper) },
    };
  });
  let usedBytes = 0;
  let usedTokens = 0;
  const fits = (r: (typeof rows)[number]): boolean => {
    if ((r.c.size ?? r.c.bytes.length) > (budget.fileBytes ?? C0_CAPS.fileBytes)) {
      return false;
    }
    if (
      budget.bytes !== undefined &&
      usedBytes + r.c.bytes.length + r.wrapper.bytes > budget.bytes
    ) {
      return false;
    }
    if (tokenCap === undefined) {
      return true;
    }
    return (
      r.tokens !== "unknown" &&
      r.wrapper.tokens !== "unknown" &&
      usedTokens + r.tokens.value + r.wrapper.tokens.value <= tokenCap
    );
  };
  const included = new Set<string>();
  const take = (r: (typeof rows)[number]) => {
    usedBytes += r.c.bytes.length + r.wrapper.bytes;
    usedTokens +=
      r.tokens === "unknown" || r.wrapper.tokens === "unknown"
        ? 0
        : r.tokens.value + r.wrapper.tokens.value;
    included.add(r.c.source);
  };
  // Required sources first, in set order: one that does not fit refuses the whole set.
  for (const r of rows.filter((x) => x.c.required)) {
    if (!fits(r)) {
      return err(
        refuse(
          "required_over_budget",
          "required instructions exceed a byte or token cap; nothing is truncated",
          [r.c.source],
        ),
      );
    }
    take(r);
  }
  for (const r of rows.filter((x) => !x.c.required)) {
    if (fits(r)) {
      take(r);
    }
  }
  const kept = rows.filter((r) => included.has(r.c.source));
  const segments = rows.map(({ c, tokens }): SegmentAccount => ({
    source: c.source,
    version: c.version,
    tier: "context",
    loadStage: c.loadStage,
    bytes: c.bytes.length,
    tokens,
    ...(included.has(c.source)
      ? { inclusion: "included" }
      : { inclusion: "excluded", reason: EXCLUSION_REASON }),
  }));
  const method = counter?.method ?? "none";
  const wrapper = {
    bytes: kept.reduce((n, r) => n + r.wrapper.bytes, 0),
    tokens: counter
      ? sum(
          kept.map((r) => r.wrapper.tokens),
          counter.method,
        )
      : ("unknown" as const),
  };
  return ok({ method, segments, wrapper, residual: "unknown" });
}

/** A static instruction asset with its declared token budget (REQ-SCOPE-309). */
export interface StaticAsset {
  readonly name: string;
  readonly text: string;
  readonly budget: { readonly tokens: number };
}
/** The frame each delivered instruction is rendered in: guidance with its source and trust, never authority. */
export const INSTRUCTION_WRAPPER = Object.freeze({
  open: '<instructions source="{source}" origin="{origin}" trust="{trust}">',
  close: "</instructions>",
});
/** The change notice: a changed file is pending for the next run, never applied to this one. */
export const PENDING_NOTICE =
  "An instruction file changed during this run. The change is pending and applies from the next run; this run keeps the version it bound.";
/** The part's own static instruction assets and their declared token budgets; `checkStaticAssets` enforces them in a test. */
export const STATIC_ASSETS: readonly StaticAsset[] = Object.freeze([
  {
    name: "instructions/wrapper",
    text: `${INSTRUCTION_WRAPPER.open}\n\n${INSTRUCTION_WRAPPER.close}`,
    budget: { tokens: 96 },
  },
  { name: "instructions/pending-notice", text: PENDING_NOTICE, budget: { tokens: 160 } },
]);
/** `text` in the wrapper, labelled with its source id, origin and trust. */
export const wrapInstruction = (
  source: string,
  origin: string,
  trust: string,
  text: string,
): string =>
  `${INSTRUCTION_WRAPPER.open.replace("{source}", source).replace("{origin}", origin).replace("{trust}", trust)}\n${text}\n${INSTRUCTION_WRAPPER.close}`;

/** Counts each asset with `counter` and refuses the first one over its declared budget. */
export function checkStaticAssets(
  assets: readonly StaticAsset[],
  counter: TokenCounter | undefined,
): Result<readonly { readonly name: string; readonly tokens: TokenCount }[], Refusal> {
  if (!counter) {
    return err(refuse("seam_missing", "a static asset budget is checked with a token counter"));
  }
  const out: { readonly name: string; readonly tokens: TokenCount }[] = [];
  for (const a of assets) {
    const tokens = counter.count(enc.encode(a.text));
    if (tokens === "unknown") {
      return err(refuse("token_count_unknown", "a static asset's count is unknown", [a.name]));
    }
    if (tokens.value > a.budget.tokens) {
      return err(
        refuse("static_asset_over_budget", "a static asset counts more tokens than its budget", [
          a.name,
        ]),
      );
    }
    out.push({ name: a.name, tokens });
  }
  return ok(out);
}

export interface StaticPrefixReport {
  readonly iterations: number | "unbounded";
  readonly staticPrefixTokens: TokenCount | "unknown";
  readonly inputTokens: number | "unbounded";
}
/**
 * SD-198 (ADR-200): the one consistency check between a static prefix and the iteration and token
 * ceilings (REQ-SCOPE-309; REQ-KRN-509 as Amendment 1 amends it, A-09). The iteration ceiling is the
 * smaller of `steps` and `model_calls`. With both it and `input_tokens` set, the configuration is
 * consistent only when iterations × static prefix is at most the input ceiling; otherwise it is
 * refused `budget_insufficient`, never warned. An unknown prefix under both ceilings is refused too.
 * T67's admission calls this, injected by the composition, and implements no second check.
 */
export function checkStaticPrefix(
  staticPrefixTokens: TokenCount | "unknown",
  ceilings: BudgetVector,
): Result<StaticPrefixReport, Refusal> {
  const caps = [ceilings.steps, ceilings.model_calls].filter((n): n is number => n !== undefined);
  const report: StaticPrefixReport = {
    iterations: caps.length ? Math.min(...caps) : "unbounded",
    staticPrefixTokens,
    inputTokens: ceilings.input_tokens ?? "unbounded",
  };
  if (report.iterations === "unbounded" || report.inputTokens === "unbounded") {
    return ok(report);
  }
  if (staticPrefixTokens === "unknown") {
    return err(
      refuse(
        "token_count_unknown",
        "the static prefix has no count, so its consistency with the ceilings cannot be shown",
      ),
    );
  }
  const need = BigInt(report.iterations) * BigInt(staticPrefixTokens.value);
  return need > BigInt(report.inputTokens)
    ? err(
        refuse(
          "budget_insufficient",
          "the step or call ceiling times the static prefix exceeds the input-token ceiling",
          ["input_tokens"],
        ),
      )
    : ok(report);
}
