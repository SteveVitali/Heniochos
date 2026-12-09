import "./no-network.js";
// T94o AC2's seam case and its no-`firstParty` mutant (deliverable 1; ADR-365), each through the
// run-plan module's input or answer: `resolveRunPlan` is replaced (`vi.mock`, with its original
// spread) by one that adds a test admission id to an identified plan's binding, which the started
// run's `compose.plan.bound` lists, so the start binds the function's result; and by one that
// passes no first-party digests, which refuses every component `trust/not_admitted` before any
// header record.
import { type Issue, ok } from "@heniochos/contracts";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it, vi } from "vitest";
import type * as RunPlan from "../dist/defaults/run-plan.js";
import { MODEL, composed, eventsOf, install, runOf, runScripted } from "./composed-support.js";

const TEST_ADMISSION = "adm-t94o-seam";
const m = vi.hoisted(() => ({ mode: undefined as "admission" | "no-first-party" | undefined }));
vi.mock("../dist/defaults/run-plan.js", async (original) => {
  const p = await original<typeof RunPlan>();
  const resolveRunPlan: typeof p.resolveRunPlan = async (compiled, inputs) => {
    if (m.mode === "no-first-party") {
      return p.resolveRunPlan(compiled, { ...inputs, firstParty: [] });
    }
    const r = await p.resolveRunPlan(compiled, inputs);
    if (m.mode !== "admission" || !r.ok || !compiled.plan.identified) {
      return r;
    }
    const trust = { admissions: [TEST_ADMISSION], domains: [] };
    return ok({ ...r.value, binding: { ...r.value.binding, trust } } as unknown as typeof r.value);
  };
  return { ...p, resolveRunPlan };
});

const coding = () => referenceCodingDefinition({ model: MODEL });
const KINDS = coding().plan.components.map((c) => c.declaration.kind);
/** Run `n` of the reference cell over a fresh world, the run-plan module in `mode`. */
async function under(mode: typeof m.mode, n: number) {
  const k = await composed(`plan-${String(mode)}`);
  install(k.w, KINDS);
  m.mode = mode;
  try {
    return { k, r: await runScripted(k, n, []) };
  } finally {
    m.mode = undefined;
  }
}

describe("the start binds the run-plan function's result (T94o AC2)", () => {
  it("lists the admission id the replaced function adds on the started run's compose.plan.bound", async () => {
    const { r } = await under("admission", 1);
    const bound = r.events?.find((e) => e.kind === "compose.plan.bound")?.payload as {
      binding: { trust?: unknown };
    };
    expect(bound.binding.trust).toEqual({ admissions: [TEST_ADMISSION], domains: [] });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
  });

  it("refuses the start trust/not_admitted before any header record when no first-party digest is passed", async () => {
    const { k, r } = await under("no-first-party", 2);
    const codes = new Set((r.refused as readonly Issue[]).map((i) => i.code));
    expect([...codes]).toEqual(["trust/not_admitted"]);
    expect(r.started).toBeUndefined();
    expect(await eventsOf(k, runOf(2))).toEqual([]);
  });
});
