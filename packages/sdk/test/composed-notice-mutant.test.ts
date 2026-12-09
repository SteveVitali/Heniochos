import "./no-network.js";
// T94o AC3's mutant (ADR-365): a reader that keeps the first warning in the lineage. `context`'s
// `budgetNotice` is replaced (`vi.mock`, with its original spread) by one whose reader answers the
// first warning it was ever given, so the request after the run's second warning carries the first
// one's line, which `composed-notice.test.ts`' case refuses.
import type * as Context from "@heniochos/context";
import { describe, expect, it, vi } from "vitest";
import { noticeRun } from "./budget-notice-support.js";

vi.mock("@heniochos/context", async (original) => {
  const c = await original<typeof Context>();
  let first: Context.BudgetWarning | null = null;
  const budgetNotice: typeof c.budgetNotice = (id, warnings) =>
    c.budgetNotice(id, (view, step) => (first ??= warnings(view, step)));
  return { ...c, budgetNotice };
});

describe("the budget notice's first-warning mutant (T94o AC3)", () => {
  it("carries the first warning's line after the second warning, failing the case", async () => {
    const { warned, requests } = await noticeRun("notice-mutant", 96);
    const [first, last] = warned;
    const next = requests.find((q) => q.seq > (last?.seq ?? Infinity));
    expect(next?.lines).toEqual([`Budget: 4 steps used, 1 steps remaining.`]);
    expect(next?.notices).toEqual([
      { provider: "budget-notice", key: `budget-steps-${String(first?.seq)}` },
    ]);
  });
});
