import "./no-network.js";
// T77a AC3 (REQ-KRN-134, REQ-KRN-511; D-T67-3; ADR-234, ADR-257): the budget part's stated warning body
// feeds T67's `BudgetWarning` with no conversion. Its `dimension`, `consumed` and `remaining` members
// have the reader's types (the projection below compiles under the typecheck), the committed schema
// states the same domains (every budget dimension; a count or an exact decimal), and the notice renders
// from a projected record.
import { readFileSync } from "node:fs";
import type { EventRef } from "@heniochos/contracts";
import { BUDGET_DIMENSIONS, type BudgetLimitWarnedBody } from "@heniochos/contracts/run";
import { type BudgetWarning, budgetNotice } from "@heniochos/context";
import { describe, expect, it } from "vitest";

const SCHEMA = JSON.parse(
  readFileSync(
    new URL("../../contracts/schemas/budget-limit-warned.1.json", import.meta.url),
    "utf8",
  ),
) as { properties: Record<string, { anyOf: { const?: string; type: string }[] }> };
/** T94's reader: the run's last `budget.limit.warned`, projected member for member (D-T67-3). */
const project = (event: EventRef, body: BudgetLimitWarnedBody): BudgetWarning => ({
  event,
  dimension: body.dimension,
  consumed: body.consumed,
  remaining: body.remaining,
});

describe("the warning body T67's notice reads (T77a AC3)", () => {
  it("states every budget dimension, and a count or an exact decimal for consumed and remaining", () => {
    const p = SCHEMA.properties;
    expect(p.dimension?.anyOf.map((x) => x.const).sort()).toEqual([...BUDGET_DIMENSIONS].sort());
    for (const k of ["consumed", "remaining"]) {
      expect(p[k]?.anyOf.map((x) => x.type)).toEqual(["integer", "object"]);
    }
  });

  it("renders the notice from a projected record, with no conversion", () => {
    const body = {
      dimension: "steps",
      ceiling: 10,
      consumed: 8,
      remaining: 2,
      fraction: { coefficient: "8", scale: 1 },
    } as unknown as BudgetLimitWarnedBody;
    const event = { seq: 41 } as unknown as EventRef;
    const notice = budgetNotice("budget", () => project(event, body)).render(
      {} as never,
      {} as never,
    );
    expect(notice).toEqual({
      key: "budget-steps-41",
      text: "Budget: 8 steps used, 2 steps remaining.",
    });
  });
});
