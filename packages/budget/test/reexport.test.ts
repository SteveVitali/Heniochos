// T34 AC8 (SD-065; ADR-146): `budget` re-exports the canonical accounting functions unchanged. Each
// export is the very `contracts` function or constant; T36 adds the meter's own (SD-066; ADR-151), and
// nothing else is exported.
import * as contracts from "@heniochos/contracts";
import * as model from "@heniochos/contracts/model";
import * as budget from "@heniochos/budget";
import { describe, expect, it } from "vitest";

const T34 = {
  contracts: ["ACCOUNTING_REFUSAL_CODES", "ROUNDING_MODES", "TIMING_INTERVALS", "addDecimal", "addMoney", "addQuantity", "checkDecimal", "checkMoney", "compareDecimal", "compareMoney", "compareQuantity", "convertMoney", "differenceCounts", "divideDecimal", "elapsedTotal", "foldValues", "formatDecimal", "intervalDuration", "knownValue", "missingValue", "multiplyDecimal", "observeCount", "parseDecimal", "roundDecimal", "subtractDecimal", "subtractMoney", "subtractQuantity", "sumCounts", "sumMoney", "timingOf", "unknownValue"],
  model: ["USAGE_PURPOSES", "callMetadata", "callTiming", "captureReceipt", "checkCost", "checkPurpose", "combineIterations", "normalizeInput", "purposeLines", "usageBreakdown", "usageCharge", "usageProvenance"],
} as const;
const T36 = ["BUDGET_EVENT_SCHEMAS", "CLOSURE_POOLS", "DIMENSION_KINDS", "DIMENSION_LAWS", "METER_REFUSAL_CODES", "PROJECTED_DIMENSIONS", "UNCERTAIN_CAUSES", "accountingProjection", "admitClosure", "balances", "closeResult", "combine", "createBudgetMeter", "createLedgerJournal", "createMemoryJournal", "dimensionOf", "isAdditive", "narrows", "requestCommitter"];

describe("budget re-exports the accounting values unchanged (AC8)", () => {
  it("each export is the identical contracts value, and nothing else is exported", () => {
    const b = budget as Record<string, unknown>;
    for (const name of T34.contracts) expect(b[name], name).toBe((contracts as Record<string, unknown>)[name]);
    for (const name of T34.model) expect(b[name], name).toBe((model as Record<string, unknown>)[name]);
    expect(Object.keys(budget).sort()).toEqual([...T34.contracts, ...T34.model, ...T36].sort());
    for (const name of T36) expect((contracts as Record<string, unknown>)[name], name).toBeUndefined();
  });
});
