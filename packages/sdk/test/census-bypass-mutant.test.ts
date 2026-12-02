import "./no-network.js";
// T94k.3 AC3 (deliverable 3; T94k's deliverable 1, its fourth test; ADR-323): `.fillers`' removed
// stand-in restored as a mutant that bypasses the set holder. The run reads the set past compose's
// guard, through the holder's getters, at every read: each request's and the static prefix's
// admission, both through `runContextPlane`'s `instructions` input over the assembly's filler. So the
// census's `instructions` row reads `unexercised`, and the census fails.
import * as compose from "@heniochos/compose";
import type * as InstructionsPart from "@heniochos/instructions";
import { describe, expect, it, vi } from "vitest";
import { type ShippedCensusCell, cellCensus, shippedCells } from "./census.js";

vi.mock("@heniochos/instructions", async (original) => {
  const m = await original<typeof InstructionsPart>();
  return {
    ...m,
    // Each filler's `current()` answers the guarded filler itself, whose getters compose does not count.
    instructionsFromAssembly: (a: Parameters<typeof m.instructionsFromAssembly>[0]) =>
      m.instructionsFromAssembly(a).map((h) => ({ current: () => h })),
  };
});

const reference = shippedCells().find((c) => c.compiled.cell === "reference") as ShippedCensusCell;

describe("the set holder bypassed (AC3)", () => {
  it("reads the census's instructions row unexercised, and fails the census", async () => {
    const r = await cellCensus(compose, reference);
    const unpassed = r.report.rows.filter((x) => x.verdict !== "passed");
    expect(unpassed.map((x) => [x.kind, x.calls, x.verdict])).toEqual([
      ["@heniochos/instructions#compileInstructions", 0, "unexercised"],
    ]);
    expect([r.report.passed, r.passed]).toEqual([false, false]);
  });
});
