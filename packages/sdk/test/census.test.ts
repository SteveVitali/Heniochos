import "./no-network.js";
// T94k.3 AC1 (deliverable 1; REQ-DX-330; ADR-323): the `sdk` census over every shipped cell, through
// the start's own code. Each cell's census passes with compose's invariants, and every missing-binder
// mutant fails; every slot's instance, `coding-tools` and `output` among them (worker ruling 1), is
// exercised; each cell's component list equals its census rows; the `instructions` row is exercised
// through its filler; `compact`'s oracle keeps its row non-vacuous; an unbound forwarder never passes.
import * as compose from "@heniochos/compose";
import { SUMMARIZE_OLDEST } from "@heniochos/context";
import { describe, expect, it } from "vitest";
import {
  ORACLES,
  type ShippedCensusCell,
  cellCensus,
  cellRun,
  shippedCells,
  shippedCensus,
} from "./census.js";
import { WIDE, exchange } from "./census-world.js";

let shipped: ReturnType<typeof shippedCensus> | undefined;
/** The four cells' census, run once for this file (49 composed runs). */
const once = () => (shipped ??= shippedCensus(compose));
const cell = (name: string) =>
  shippedCells().find((c) => c.compiled.cell === name) as ShippedCensusCell;
/** The kinds a shipped cell may hold: the eight its oracles name, the two strategies among them. */
const KINDS = Object.keys(ORACLES);

describe("the sdk census over the shipped cells (AC1)", () => {
  it("passes each cell's census, with every slot's instance and every seam exercised, and fails every missing-binder mutant", async () => {
    const { cells, passed } = await once();
    expect(cells.map((c) => c.cell)).toEqual(["reference", "A1", "A3", "conversation"]);
    for (const { cell: name, result } of cells) {
      const slots = new Set(result.report.rows.map((r) => r.slot)).size;
      expect(
        result.report.rows.filter((r) => r.verdict !== "passed"),
        name,
      ).toEqual([]);
      expect(
        result.report.rows.every((r) => r.calls > 0),
        name,
      ).toBe(true);
      expect(
        result.report.seams.map((s) => [s.seam, s.calls > 0]),
        name,
      ).toEqual(["decide", "budget", "model", "effects", "exec"].map((s) => [s, true]));
      expect(
        result.report.invariants.every((i) => i.holds),
        name,
      ).toBe(true);
      expect(
        result.mutants.map((m) => m.failed),
        name,
      ).toEqual(Array(slots + 5).fill(true));
      expect(result.passed, name).toBe(true);
    }
    expect(passed).toBe(true);
    // Worker ruling 1's case: the built-ins and their presentation are calls on the plan's own instances.
    const rows = cells.flatMap((c) => c.result.report.rows);
    for (const kind of ["@heniochos/tools#codingTools", "@heniochos/tools#present"]) {
      expect(
        rows.filter((r) => r.kind === kind).map((r) => r.verdict),
        kind,
      ).toEqual(Array(4).fill("passed"));
    }
  });

  it("equals each cell's published component list to its census rows by instance, kind and slot (D-T94-3)", async () => {
    const { cells } = await once();
    const published = shippedCells().map((c) =>
      c.compiled.components.map((p) => [p.instance, p.kind, p.slot]),
    );
    expect(cells.map((c) => c.result.report.rows.map((r) => [r.instance, r.kind, r.slot]))).toEqual(
      published,
    );
  });

  it("holds no skill, tools-mcp, trust, content-release or governance kind in any shipped cell", () => {
    for (const c of shippedCells()) {
      expect(
        c.compiled.components.filter((p) => !KINDS.includes(p.kind)),
        c.compiled.cell,
      ).toEqual([]);
    }
  });

  it("exercises the instructions row through its filler, whose instance's first record is instruction.discovered", async () => {
    const reference = cell("reference");
    const { events, calls } = await cellRun(compose, reference);
    const instance = reference.compiled.components.find(
      (p) => p.kind === "@heniochos/instructions#compileInstructions",
    )?.instance as string;
    expect(calls(instance)).toBeGreaterThan(0);
    const first = events.find((e) => (e.producer as { instance?: string }).instance === instance);
    expect(first?.kind).toBe("instruction.discovered");
  });

  it("passes a run that never compacts under a permissive compact oracle, and fails it as oracle-failed under the census's own", async () => {
    // One output past the trigger with nothing older to evict: `compact` is called and records, but applies nothing.
    const done = exchange([{ text: "Done." }]);
    const quiet = {
      ...cell("reference"),
      answers: [exchange([{ tool: "shell", input: { argv: [WIDE] } }]), done, done],
    };
    const row = async (permissive: boolean) =>
      (
        await cellCensus(
          compose,
          quiet,
          permissive ? { oracles: { [SUMMARIZE_OLDEST]: () => true } } : {},
        )
      ).report.rows.find((r) => r.kind === SUMMARIZE_OLDEST);
    expect((await row(true))?.verdict).toBe("passed");
    expect(await row(false)).toMatchObject({ verdict: "oracle-failed", oracle: "failed" });
  });

  it("fails a census run whose forwarder is left unbound: the run ends typed, and the census never passes", async () => {
    const a1 = cell("A1");
    const { exit } = await cellRun(compose, a1, "budget");
    expect(exit).toMatchObject({ outcome: { kind: "failed", reason: "budget_meter_unavailable" } });
    for (const unbound of ["budget", "instructions"]) {
      const r = await cellCensus(compose, a1, { unbound });
      expect([r.report.passed, r.passed], unbound).toEqual([false, false]);
    }
  });
});
