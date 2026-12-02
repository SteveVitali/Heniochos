// T34 AC8 (SD-065; ADR-146): `budget` re-exports the canonical accounting functions unchanged. Each
// export is the very `contracts` function or constant; T36 adds the meter's own (SD-066; ADR-151), T43
// the admission bound, leases, the guard and the profiles (SD-075, SD-076; ADR-165, ADR-166), and
// nothing else is exported.
import * as contracts from "@heniochos/contracts";
import * as model from "@heniochos/contracts/model";
import * as budget from "@heniochos/budget";
import { describe, expect, it } from "vitest";

const T34 = {
  contracts: [
    "ACCOUNTING_REFUSAL_CODES",
    "ROUNDING_MODES",
    "TIMING_INTERVALS",
    "addDecimal",
    "addMoney",
    "addQuantity",
    "checkDecimal",
    "checkMoney",
    "compareDecimal",
    "compareMoney",
    "compareQuantity",
    "convertMoney",
    "differenceCounts",
    "divideDecimal",
    "elapsedTotal",
    "foldValues",
    "formatDecimal",
    "intervalDuration",
    "knownValue",
    "missingValue",
    "multiplyDecimal",
    "observeCount",
    "parseDecimal",
    "roundDecimal",
    "subtractDecimal",
    "subtractMoney",
    "subtractQuantity",
    "sumCounts",
    "sumMoney",
    "timingOf",
    "unknownValue",
  ],
  model: [
    "USAGE_PURPOSES",
    "callMetadata",
    "callTiming",
    "captureReceipt",
    "checkCost",
    "checkPurpose",
    "combineIterations",
    "normalizeInput",
    "purposeLines",
    "usageBreakdown",
    "usageCharge",
    "usageProvenance",
  ],
} as const;
const T43 = [
  "ADMISSION_REFUSAL_CODES",
  "C0_FINITE_DIMENSIONS",
  "DEFAULT_EXECUTION_ENVELOPE",
  "ESTIMATE_BOUNDS",
  "EXECUTION_ENVELOPE_PROFILES",
  "GUARD_EVENT_SCHEMAS",
  "checkEstimate",
  "createDisclosureGate",
  "createExecutionGuard",
  "createLeaseBroker",
  "createMemoryLeaseLog",
  "hardAdmissionBound",
  "priceTokens",
  "reportedPlusDelta",
  "residualExposure",
  "resolveExecutionEnvelope",
  "turnBoundary",
];
/** T94m's slice (ADR-328). */
const T94M = ["callVector", "renewLease"];
const T36 = [
  "BUDGET_EVENT_SCHEMAS",
  "CLOSURE_POOLS",
  "DIMENSION_KINDS",
  "DIMENSION_LAWS",
  "METER_REFUSAL_CODES",
  "PROJECTED_DIMENSIONS",
  "UNCERTAIN_CAUSES",
  "accountingProjection",
  "admitClosure",
  "balances",
  "closeResult",
  "combine",
  "createBudgetMeter",
  "createLedgerJournal",
  "createMemoryJournal",
  "dimensionOf",
  "isAdditive",
  "narrows",
  "requestCommitter",
];

describe("budget re-exports the accounting values unchanged (AC8)", () => {
  it("each export is the identical contracts value, and nothing else is exported", () => {
    const b = budget as Record<string, unknown>;
    for (const name of T34.contracts) {
      expect(b[name], name).toBe((contracts as Record<string, unknown>)[name]);
    }
    for (const name of T34.model) {
      expect(b[name], name).toBe((model as Record<string, unknown>)[name]);
    }
    expect(Object.keys(budget).sort()).toEqual(
      [...T34.contracts, ...T34.model, ...T36, ...T43, ...T94M].sort(),
    );
    for (const name of [...T36, ...T43, ...T94M]) {
      expect((contracts as Record<string, unknown>)[name], name).toBeUndefined();
    }
  });
});
