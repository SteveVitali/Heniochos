import "./no-network.js";
// The coordinator's worker ruling 1 for T94k.3 (ADR-323): the census's two tools rows, each against
// the form the run had before. Under `around`, the run's tools plane runs the built-ins it built, not
// the plan's `tools/provider@1` filler; under `own`, the built-ins present through `tools`' own
// `present`, not the `tools/output@1` filler. Each mutant leaves its row unexercised and fails the
// census, and with both the run records the facts the census's run records.
import * as compose from "@heniochos/compose";
import type * as ToolsPart from "@heniochos/tools";
import { describe, expect, it, vi } from "vitest";
import type * as RunTools from "../dist/defaults/run-tools.js";
import { type ShippedCensusCell, cellCensus, cellRun, shippedCells } from "./census.js";

const mutant = vi.hoisted(() => ({ around: false, own: false }));
vi.mock("@heniochos/tools", async (original) => {
  const m = await original<typeof ToolsPart>();
  return {
    ...m,
    codingToolsWithOutput: (...a: Parameters<typeof m.codingToolsWithOutput>) =>
      mutant.own ? m.codingTools(a[0], a[1]) : m.codingToolsWithOutput(...a),
  };
});
vi.mock("../dist/defaults/run-tools.js", async (original) => {
  const m = await original<typeof RunTools>();
  let built: ReturnType<typeof m.runCodingTools> | undefined;
  return {
    ...m,
    runCodingTools: (...a: Parameters<typeof m.runCodingTools>) => (built = m.runCodingTools(...a)),
    composedToolPlane: (inputs: Parameters<typeof m.composedToolPlane>[0]) =>
      m.composedToolPlane(mutant.around && built ? { ...inputs, coding: built } : inputs),
  };
});

const reference = shippedCells().find((c) => c.compiled.cell === "reference") as ShippedCensusCell;
/** The reference cell's census under the mutants named, its rows by kind. */
async function under(around: boolean, own: boolean) {
  Object.assign(mutant, { around, own });
  try {
    const r = await cellCensus(compose, reference);
    const verdict = (kind: string) => r.report.rows.find((x) => x.kind === kind)?.verdict;
    return {
      passed: r.passed,
      tools: verdict("@heniochos/tools#codingTools"),
      output: verdict("@heniochos/tools#present"),
    };
  } finally {
    Object.assign(mutant, { around: false, own: false });
  }
}

describe("the census's tools rows against the run's earlier form (worker ruling 1)", () => {
  it("leaves coding-tools unexercised when the plane runs the built-ins around the filler", async () => {
    expect(await under(true, false)).toEqual({
      passed: false,
      tools: "unexercised",
      output: "passed",
    });
  });

  it("leaves output unexercised when the built-ins present through tools' own present", async () => {
    expect(await under(false, true)).toEqual({
      passed: false,
      tools: "passed",
      output: "unexercised",
    });
  });

  it("records the same facts with the filler and the presenter as through the earlier form", async () => {
    const facts = async (around: boolean) => {
      Object.assign(mutant, { around, own: around });
      try {
        const { exit, events } = await cellRun(compose, reference);
        return {
          exit,
          events: events.map((e) => [e.kind, e.producer]),
        };
      } finally {
        Object.assign(mutant, { around: false, own: false });
      }
    };
    const now = await facts(false);
    expect(now.exit).toMatchObject({ outcome: { kind: "completed", reason: "submitted" } });
    expect(now).toEqual(await facts(true));
  });
});
