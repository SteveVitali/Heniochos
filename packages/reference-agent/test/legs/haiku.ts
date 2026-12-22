// T101c's Claude Haiku 5.5 price table, capability snapshot and tariff (ADR-412; D-T35-3; ruling 2 for
// T101, points 3 and 4). Every value is read from the coordinator's retrieval of 2026-12-21, each file
// fetched by plain HTTPS GET and kept byte for byte (`_coordinator/2026-12-21-pricing-retrieval/`,
// gitignored); no value is entered from memory:
// - `pricing.md` (https://platform.claude.com/docs/en/about-claude/pricing.md, fetched
//   2026-12-21T18:07:11Z, SHA256 6a0af875…): line 15 the table's header (base input, 5m cache writes, 1h
//   cache writes, cache hits and refreshes, output tokens); line 36 Haiku 5.5 for prompts up to 100,000
//   tokens; line 37 over 100,000; line 230 the prompt-length rule (every input token, cache reads and
//   writes included, counts, and each request is priced on its own); lines 248–250 and 265 the tool-use
//   system prompt for tool choices `auto`, `none`, `any` and `tool`.
// - `models-overview.md` (https://platform.claude.com/docs/en/about-claude/models/overview.md, fetched
//   2026-12-21T18:07:23Z, SHA256 c287d636…): line 33 the API id; line 34 thinking "Adaptive", where Fable
//   5.2 and Opus 5.5 read "Adaptive (always on)" (so `off` is read as a mode); line 35 default effort
//   `medium`; line 36 a 1M-token context; line 37 128K output tokens; line 51 extended thinking (the
//   `budget` mode) "not accepted on later models", Haiku 5.5 read among them.
// - `thinking.md` (https://platform.claude.com/docs/en/build-with-claude/thinking, its own line 3, fetched
//   2026-12-21T18:35:40Z, SHA256 b7849904…): lines 83 and 579 the signed blocks sent back unchanged
//   (`opaque`); line 316 a block with no text (`omitted`); line 320 `display: "summarized"` (`summary`).
// - `prompt-caching.md` (…/build-with-claude/prompt-caching.md, fetched 2026-12-21T19:03:49Z, SHA256
//   2f7ff5ac…): lines 735 and 736 `cache_creation_input_tokens` and `cache_read_input_tokens`.
// - `thinking-pricing.md` (…/build-with-claude/thinking/pricing.md, fetched 2026-12-21T19:03:55Z, SHA256
//   6381d1f8…): line 47 `usage.output_tokens_details.thinking_tokens`. Lines 47–58 here and 735–753 of
//   `prompt-caching.md` show token counts only, so no cost is reported (`cost: "none"`, a reading).
// Every other capability field is `unknown`, or absent where the schema allows. The endpoint label is
// configuration, not a retrieved value. `validFrom` is the price retrieval's instant (a reading).
import { type budget, type contracts, type contractsModel, model } from "@heniochos/sdk";

/** The model, by reference: `models-overview.md:33`'s API id on the `anthropic` endpoint label. */
export const HAIKU_5_5 = Object.freeze({ endpoint: "anthropic", model: "claude-haiku-5-5" });
const sha = (hex: string) => `sha256:${hex}` as contracts.Digest;
/** Each retrieval as fetched: its URL, its fetch instant and the SHA256 of its bytes. */
export const PRICE_SOURCES = Object.freeze({
  pricing: {
    url: "https://platform.claude.com/docs/en/about-claude/pricing.md",
    retrievedAt: "2026-12-21T18:07:11Z",
    digest: sha("6a0af8753acf19844612b1de8a4594c15db72301e46071c5ddb196ab93c4e99f"),
  },
  overview: {
    url: "https://platform.claude.com/docs/en/about-claude/models/overview.md",
    retrievedAt: "2026-12-21T18:07:23Z",
    digest: sha("c287d636826aaca6fdb8c0feac6d289e7ea5f90b1d454a085f2d6ce08f16e7e5"),
  },
});
const d = (coefficient: string, scale: number) => ({ coefficient, scale }) as contracts.Decimal;
/** USD per 1,000,000 tokens: `pricing.md:36` (up to 100,000 prompt tokens) and `:37` (over). */
export const HAIKU_PRICE: contractsModel.PriceRecord = Object.freeze({
  key: { ...HAIKU_5_5 },
  kind: "list",
  currency: "USD",
  denominator: "1000000",
  rates: {
    input: d("1", 1),
    cacheWrite: { "5m": d("125", 3), "1h": d("2", 1) },
    cacheRead: d("1", 2),
    output: d("5", 1),
  },
  tiers: [
    {
      when: { promptTokensAbove: "100000" },
      rates: {
        input: d("5", 1),
        cacheWrite: { "5m": d("625", 3), "1h": d("1", 0) },
        cacheRead: d("5", 2),
        output: d("25", 1),
      },
    },
  ],
  source: { kind: "official", ...PRICE_SOURCES.pricing },
  validFrom: PRICE_SOURCES.pricing.retrievedAt,
} as contractsModel.PriceRecord);
export const HAIKU_PRICES: contractsModel.PriceTable = Object.freeze({
  entries: [HAIKU_PRICE],
  digest: model.priceTableDigest([HAIKU_PRICE]),
});

const big = (x: contracts.Decimal, scale: number) =>
  BigInt(x.coefficient) * 10n ** BigInt(scale - x.scale);
/** The larger of `a` and `b`, per token: the record's rate is per `denominator` (10^6) tokens. */
function perToken(a: contracts.Decimal, b?: contracts.Decimal): contracts.Decimal {
  const top = b && big(b, 18) > big(a, 18) ? b : a;
  return d(top.coefficient, top.scale + 6);
}
/**
 * The tariff at the tier up to 100,000 prompt tokens, per token (coordinator rulings 12 and 13 for
 * T101e; ADR-420): the input rate the larger of base input and the 5-minute cache write (a 1-hour write
 * is never sent, D-T44-2), so `priceTokens` prices every call at USD 0.125 and 0.50 per MTok. No sent
 * prompt reaches the higher tier: T101's slot refuses a body over `MAX_BODY_BYTES`. `agreed`: a run
 * keeps the table it starts with, and each request is priced on its own at its retrieved rate
 * (`pricing.md:230`).
 */
export const HAIKU_TARIFF: budget.TariffBound = Object.freeze({
  priceRecord: model.priceRecordDigest(HAIKU_PRICE),
  currency: "USD",
  rates: [HAIKU_PRICE.rates].map((r) => ({
    input: perToken(r.input, r.cacheWrite?.["5m"]),
    output: perToken(r.output),
  })),
  change: { kind: "agreed" as const },
});

/** Each stated field of the snapshot, by its path, and the retrieved lines that state it. */
export const CITED: Readonly<Record<string, readonly string[]>> = Object.freeze({
  model: ["models-overview.md:33"],
  "source.catalogue": ["models-overview.md (SHA256)"],
  "limits.contextTokens": ["models-overview.md:36"],
  "limits.maxOutputTokens": ["models-overview.md:37"],
  "tools.supported": ["pricing.md:248–250", "pricing.md:265"],
  "tools.forcedChoice": ["pricing.md:248–250", "pricing.md:265"],
  "reasoning.modes": ["models-overview.md:34", "models-overview.md:35", "models-overview.md:51"],
  "reasoning.display": ["thinking.md:316", "thinking.md:320"],
  "reasoning.continuity": ["thinking.md:83", "thinking.md:579"],
  "usageFields.cacheWrite": ["prompt-caching.md:735"],
  "usageFields.cacheRead": ["prompt-caching.md:736"],
  "usageFields.reasoning": ["thinking-pricing.md:47"],
  "usageFields.cost": ["thinking-pricing.md:47–58", "prompt-caching.md:735–753"],
});
const U = "unknown" as const;
/** The capability snapshot: what the cited lines state, the rest `unknown` (D-T35-3). */
export const HAIKU_CAPABILITIES: contractsModel.ModelCapabilities = Object.freeze({
  model: { ...HAIKU_5_5 },
  source: { catalogue: PRICE_SOURCES.overview.digest },
  limits: { contextTokens: 1_000_000, maxOutputTokens: 128_000 },
  tools: {
    supported: true,
    parallel: U,
    forcedChoice: true,
    strictSchemas: U,
    deferral: U,
    freeform: U,
    providerTools: U,
  },
  reasoning: {
    modes: ["adaptive", "effort", "off"],
    display: ["omitted", "summary"],
    continuity: "opaque",
    bindsToModel: U,
  },
  cache: { mode: U },
  context: { nativeCompaction: U },
  prompt: { midConversationSystem: U },
  sampling: { temperature: U, topP: U },
  usageFields: { cacheRead: true, cacheWrite: true, reasoning: true, cost: "none" },
} as unknown as contractsModel.ModelCapabilities);
