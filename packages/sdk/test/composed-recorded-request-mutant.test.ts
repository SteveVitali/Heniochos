import "./no-network.js";
// T94n.6 AC5's mutant (ADR-355): with the plane's prior read from the first run that asks, as a reader
// over another run's stream would, the second run's first request records that run's request as its
// reuse, and so does its next one, which AC5's two-run case refuses.
import type * as ContextPart from "@heniochos/context";
import type { RunRef } from "@heniochos/contracts";
import { describe, expect, it, vi } from "vitest";
import { flowWorld, twoRuns } from "./flow-support.js";

vi.mock("@heniochos/context", async (original) => {
  const m = await original<typeof ContextPart>();
  let first: RunRef | undefined;
  return {
    ...m,
    lastRequest: (...[reader, run, o]: Parameters<typeof m.lastRequest>) =>
      m.lastRequest(reader, (first ??= run), o),
  };
});

describe("the prior read from another run (AC5's mutant)", () => {
  it("records the first run's request as the second run's reuse", async () => {
    const k = await flowWorld("recorded-two-runs-mutant");
    const [a, b] = await twoRuns(k, 70);
    expect([a?.outcome, b?.outcome]).toMatchObject([{ kind: "completed" }, { kind: "completed" }]);
    expect(b?.reuse).toMatchObject([
      { from: { run: { run: a?.run } } },
      { from: { run: { run: a?.run } } },
    ]);
  });
});
