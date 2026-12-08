import "./no-network.js";
// T94n.6a AC3's hard-coded-strict mutant (ADR-356): with the recorder's strict value put back to
// ADR-302 decision 7's `{ requested: false, applied: false }`, each main call under the strict record
// reads `strict_not_requested`, never AC3's `strict_downgraded`.
import type * as ModelPart from "@heniochos/model";
import { describe, expect, it, vi } from "vitest";
import { runOf, runScripted } from "./composed-support.js";
import {
  ANSWERED,
  ON_TEMPLATE,
  summarising,
  summarisingTurns,
  viewOf,
  world,
} from "./views-support.js";

vi.mock("@heniochos/model", async (original) => {
  const m = await original<typeof ModelPart>();
  return {
    ...m,
    requestedAssemblyDraft: (...[input, assembly]: Parameters<typeof m.requestedAssemblyDraft>) =>
      m.requestedAssemblyDraft(
        { ...input, strict: { requested: false, applied: false } },
        assembly,
      ),
  };
});

describe("the hard-coded strict value (AC3's mutant)", () => {
  it("reads strict_not_requested on each main call under the strict record", async () => {
    const k = await world("strict-mutant");
    const r = await runScripted(
      k,
      92,
      summarisingTurns([ON_TEMPLATE, ANSWERED]),
      summarising({ strict: true }),
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const view = await viewOf(k, runOf(92));
    expect(view.ok && view.value.strict.map((s) => s.warnings[0]?.code ?? s.state)).toEqual([
      "strict_not_requested",
      "strict_not_requested",
      "strict_not_requested",
      "consistent",
      "strict_not_requested",
    ]);
  });
});
