import "./no-network.js";
// T94o AC3 (deliverable 2; REQ-KRN-511 bound; ADR-365): `context`'s `budgetNotice` on the composed
// run's context plane, reading the run's last committed `budget.limit.warned` in the lineage each
// request is folded from. A run warned on `steps` and then on `model_calls` carries no budget line
// before its first warning, and after its second exactly one: the last warning's, keyed by its
// dimension and its record's seq. The first-warning reader is `composed-notice-mutant.test.ts`'
// mutant.
import { describe, expect, it } from "vitest";
import { noticeRun } from "./budget-notice-support.js";

describe("the budget notice on the composed run (T94o AC3)", () => {
  it("carries no line before the first warning, and the last warning's one line after the second", async () => {
    const { warned, requests, sent, exit } = await noticeRun("notice", 95);
    expect(exit?.outcome).toMatchObject({ kind: "completed" });
    expect(requests).toHaveLength(sent);
    const [first, last] = warned;
    expect(warned.map((e) => (e.payload as { dimension: string }).dimension)).toEqual([
      "steps",
      "model_calls",
    ]);
    const before = requests.filter((q) => q.seq < (first?.seq ?? 0));
    expect(before.length).toBeGreaterThan(0);
    expect(before.map((q) => [q.lines, q.notices])).toEqual(before.map(() => [[], []]));
    // The next request after the second warning: one line, rendered from that record's own figures.
    const next = requests.find((q) => q.seq > (last?.seq ?? Infinity));
    const { consumed, remaining } = last?.payload as { consumed: number; remaining: number };
    expect([consumed, remaining]).toEqual([4, 1]);
    expect(next?.lines).toEqual([`Budget: 4 model calls used, 1 model calls remaining.`]);
    expect(next?.notices).toEqual([
      { provider: "budget-notice", key: `budget-model_calls-${String(last?.seq)}` },
    ]);
  });
});
