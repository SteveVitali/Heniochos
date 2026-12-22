import "../no-network.js";
// T101c's AC5 (ADR-412; D-T35-3): the Haiku 5.5 price table, capability snapshot and tariff (`haiku.ts`).
// `checkPriceTable` and `bindSnapshots` accept them, the committed schemas admit them, each source is the
// retrieval as fetched, every stated capability field cites its line, and the tariff prices at the
// lower tier with the 5-minute cache write. The mutants (the higher tier restored, the source digest
// dropped, the tariff's cache-write term dropped, a field set without a cited line) each fail a case here.
import { readFileSync } from "node:fs";
import { budget, contracts, model } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  CITED,
  HAIKU_5_5,
  HAIKU_CAPABILITIES,
  HAIKU_PRICE,
  HAIKU_PRICES,
  HAIKU_TARIFF,
  PRICE_SOURCES,
} from "./haiku.js";

const schema = (name: string): unknown =>
  JSON.parse(
    readFileSync(new URL(`../../../contracts/schemas/${name}`, import.meta.url), "utf8"),
  ) as unknown;
const usd = (x: contracts.Decimal) => Number(x.coefficient) / 10 ** x.scale;
/** Every field of `v` by its path, a path `CITED` names read whole; the stated ones are not `unknown`. */
function stated(v: unknown, at = ""): string[] {
  if (at in CITED || typeof v !== "object" || v === null || Array.isArray(v)) {
    return v === "unknown" ? [] : [at];
  }
  return Object.entries(v).flatMap(([k, x]) => stated(x, at ? `${at}.${k}` : k));
}

describe("the Haiku 5.5 price table, snapshot and tariff (T101c, AC5)", () => {
  it("is accepted by checkPriceTable and bindSnapshots, and admitted by the committed schemas", () => {
    expect(model.checkPriceTable(HAIKU_PRICES).ok).toBe(true);
    const bound = contracts.unwrap(
      model.bindSnapshots(HAIKU_PRICES, [HAIKU_CAPABILITIES]),
      "t101c",
    );
    expect(bound.bindings).toEqual({
      priceTable: HAIKU_PRICES.digest,
      capabilities: model.capabilitySnapshotDigest([HAIKU_CAPABILITIES]),
    });
    expect(bound.capabilitiesOf(HAIKU_5_5)).toEqual(HAIKU_CAPABILITIES);
    for (const [name, value] of [
      ["price.1.json", HAIKU_PRICE],
      ["prices.1.json", HAIKU_PRICES],
      ["model-capabilities.1.json", HAIKU_CAPABILITIES],
    ] as const) {
      expect([name, contracts.check(schema(name), value).ok]).toEqual([name, true]);
    }
  });

  it("cites each retrieval as fetched, both prompt-length tiers, and only cited capability facts", () => {
    const fetched = {
      url: "https://platform.claude.com/docs/en/about-claude/pricing.md",
      retrievedAt: "2026-12-21T18:07:11Z",
      digest: "sha256:6a0af8753acf19844612b1de8a4594c15db72301e46071c5ddb196ab93c4e99f",
    };
    expect(HAIKU_PRICE.source).toEqual({ kind: "official", ...fetched });
    expect([HAIKU_PRICE.validFrom, HAIKU_PRICE.validUntil]).toEqual([
      fetched.retrievedAt,
      undefined,
    ]);
    expect(HAIKU_CAPABILITIES.source).toEqual({ catalogue: PRICE_SOURCES.overview.digest });
    expect(HAIKU_PRICE.key).toEqual({ endpoint: "anthropic", model: "claude-haiku-5-5" });
    const tiers = [HAIKU_PRICE.rates, ...(HAIKU_PRICE.tiers ?? []).map((t) => t.rates)].map((r) => [
      usd(r.input),
      usd(r.cacheWrite?.["5m"] as contracts.Decimal),
      usd(r.cacheWrite?.["1h"] as contracts.Decimal),
      usd(r.cacheRead as contracts.Decimal),
      usd(r.output),
    ]);
    // pricing.md:36 and :37, per MTok; the higher tier past 100,000 prompt tokens (:230).
    expect(tiers).toEqual([
      [0.1, 0.125, 0.2, 0.01, 0.5],
      [0.5, 0.625, 1, 0.05, 2.5],
    ]);
    expect(HAIKU_PRICE.tiers?.map((t) => t.when)).toEqual([{ promptTokensAbove: "100000" }]);
    expect(stated(HAIKU_CAPABILITIES).sort()).toEqual(Object.keys(CITED).sort());
    expect(
      stated({ ...HAIKU_CAPABILITIES, sampling: { temperature: true, topP: "unknown" } }),
    ).toContain("sampling.temperature");
    expect(HAIKU_CAPABILITIES.reasoning.modes).not.toContain("budget");
    expect(model.checkNeeds(HAIKU_CAPABILITIES, ["reasoning:budget"])).toEqual(
      contracts.err(expect.objectContaining({ code: "capability_unsupported" })),
    );
  });

  it("prices every call at the lower tier, its input rate the 5-minute cache write", () => {
    expect(HAIKU_TARIFF.priceRecord).toBe(model.priceRecordDigest(HAIKU_PRICE));
    expect(HAIKU_TARIFF.change.kind).toBe("agreed");
    const priced = (input: number, output: number) =>
      usd(budget.priceTokens(HAIKU_TARIFF, input, output));
    // USD 0.125 and 0.50 per MTok (pricing.md:36), whatever the call's prompt length.
    expect([priced(1_000_000, 0), priced(0, 1_000_000), priced(1_000_000, 1_000_000)]).toEqual([
      0.125, 0.5, 0.625,
    ]);
  });
});
