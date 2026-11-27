// T86 AC3 (REQ-EVAL-103; SD-159; ADR-281; Amendment 1 A-01): the not-scorable vocabulary is the
// registered domain, restated once. `NOT_SCORABLE_REASONS` equals `reserved-values-amendment-1.csv`
// row for row and the generated registry entry for entry, each value kept with its declaring note,
// and the record's schema admits exactly those 18 qualified values.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type JsonSchema, admitReason, validator, valueEntries } from "../src/index.js";
import {
  NOT_SCORABLE_HANDLING,
  NOT_SCORABLE_REASONS,
  NOT_SCORABLE_REASON_DOMAIN,
} from "../src/measurement/index.js";
import { NotScorableReasonSchema } from "../src/sources/measurement.js";

const CSV = new URL(
  "../../../docs/2_canonical_spec_artifacts/reserved-values-amendment-1.csv",
  import.meta.url,
);
/** The CSV's rows: domain, value and source are its first three, unquoted, columns. */
const rows = readFileSync(CSV, "utf8")
  .trim()
  .split("\n")
  .slice(1)
  .map((line) => line.split(","))
  .map(([domain, value, source]) => ({ domain, value, source: source ?? "" }));
/** The declaring note of a source path, and the cause E3 declares at its line (E3:463–464). */
const noteOf = (source: string) => (source.includes("/K6_") ? "K6" : "E3");
const causeOf = (source: string) =>
  source.endsWith(":463") ? "instrument" : source.endsWith(":464") ? "infrastructure" : undefined;

describe("the not-scorable vocabulary (T86 AC3)", () => {
  it("equals the adopted CSV row for row, with each value's note and E3's declared cause", () => {
    expect(rows.every((r) => r.domain === NOT_SCORABLE_REASON_DOMAIN)).toBe(true);
    expect(
      NOT_SCORABLE_REASONS.map((r) => ({
        value: r.value,
        qualifier: r.qualifier,
        cause: "cause" in r ? r.cause : undefined,
      })),
    ).toEqual(
      rows.map((r) => ({ value: r.value, qualifier: noteOf(r.source), cause: causeOf(r.source) })),
    );
    expect(NOT_SCORABLE_REASONS).toHaveLength(18);
  });

  it("equals the generated registry's entries, each admitted only with its note", () => {
    const registered = valueEntries.filter((v) => v.domain === NOT_SCORABLE_REASON_DOMAIN);
    expect(registered.map((v) => [v.value, v.qualifier])).toEqual(
      NOT_SCORABLE_REASONS.map((r) => [r.value, r.qualifier]),
    );
    for (const r of NOT_SCORABLE_REASONS) {
      expect(admitReason(NOT_SCORABLE_REASON_DOMAIN, r.value, r.qualifier).ok, r.value).toBe(true);
    }
    const bare = admitReason(NOT_SCORABLE_REASON_DOMAIN, "verifier_timeout");
    expect(bare.ok ? null : bare.error.code).toBe("qualifier_required");
  });

  it("gives the record a schema of exactly the 18 qualified values, the two verifier_timeout entries apart", () => {
    const check = validator(NotScorableReasonSchema as unknown as JsonSchema);
    for (const r of NOT_SCORABLE_REASONS) {
      expect(check({ value: r.value, qualifier: r.qualifier }).ok, r.value).toBe(true);
    }
    expect(check({ value: "verifier_timeout", qualifier: "K6" }).ok).toBe(true);
    expect(check({ value: "verifier_timeout", qualifier: "E3" }).ok).toBe(true);
    for (const bad of [
      { value: "reward_missing", qualifier: "K6" },
      { value: "unsupported", qualifier: "E3" },
      { value: "unknown_cause", qualifier: "K6" },
      { value: "verifier_timeout" },
    ]) {
      expect(check(bad).ok, JSON.stringify(bad)).toBe(false);
    }
  });

  it("gives a validator no not-scorable handling that passes", () => {
    expect(NOT_SCORABLE_HANDLING).toEqual(["block", "retry", "escalate"]);
  });
});
