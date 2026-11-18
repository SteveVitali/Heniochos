// T34 AC8 (SD-065; ADR-146): `budget` re-exports the canonical accounting functions unchanged. Each
// export is the very `contracts` function or constant, and `budget` adds none of its own.
import * as contracts from "@heniochos/contracts";
import * as model from "@heniochos/contracts/model";
import * as budget from "@heniochos/budget";
import { describe, expect, it } from "vitest";

const T34 = {
  contracts: ["ACCOUNTING_REFUSAL_CODES", "ROUNDING_MODES", "TIMING_INTERVALS", "addDecimal", "addMoney", "addQuantity", "checkDecimal", "checkMoney", "compareDecimal", "compareMoney", "compareQuantity", "convertMoney", "differenceCounts", "divideDecimal", "elapsedTotal", "foldValues", "formatDecimal", "intervalDuration", "knownValue", "missingValue", "multiplyDecimal", "observeCount", "parseDecimal", "roundDecimal", "subtractDecimal", "subtractMoney", "subtractQuantity", "sumCounts", "sumMoney", "timingOf", "unknownValue"],
  model: ["USAGE_PURPOSES", "callMetadata", "callTiming", "captureReceipt", "checkCost", "checkPurpose", "combineIterations", "normalizeInput", "purposeLines", "usageBreakdown", "usageCharge", "usageProvenance"],
} as const;

describe("budget re-exports the accounting values unchanged (AC8)", () => {
  it("each export is the identical contracts value, and nothing else is exported", () => {
    const b = budget as Record<string, unknown>;
    for (const name of T34.contracts) expect(b[name], name).toBe((contracts as Record<string, unknown>)[name]);
    for (const name of T34.model) expect(b[name], name).toBe((model as Record<string, unknown>)[name]);
    expect(Object.keys(budget).sort()).toEqual([...T34.contracts, ...T34.model].sort());
  });
});
