import "./no-network.js";
// T94k.3 (ADR-323; the coordinator's worker ruling 1 for T94k.3): the coding tools take a presenter
// through one additive export, `codingToolsWithOutput`, so a composition presents every built-in's
// output through its plan's `tools/output@1` filler. `codingTools` stays the built-ins over `present`.
import { describe, expect, it } from "vitest";
import {
  type ToolOutputStrategy,
  codingTools,
  codingToolsWithOutput,
  present,
} from "@heniochos/tools";
import { CONFIG, PERMIT, memorySpill, spyExec } from "./coding-support.js";

const CALLS = [
  ["read", { path: "a.txt" }],
  ["grep", { pattern: "b" }],
  ["shell", { argv: ["echo", "hi"] }],
] as const;
/** Each call's shown content over a fresh workspace, from `make`'s built-ins. */
async function shown(
  make: (spill: ReturnType<typeof memorySpill>["seam"]) => {
    run: ReturnType<typeof codingTools>["run"];
  },
) {
  const s = spyExec({ "a.txt": "a b a\n" });
  const tools = make(memorySpill().seam);
  const out: string[] = [];
  for (const [tool, args] of CALLS) {
    const r = await tools.run(
      { tool, args },
      { exec: s.exec, authorization: PERMIT.authorization },
    );
    out.push(r.kind === "result" && typeof r.content === "string" ? r.content : r.kind);
  }
  return out;
}

describe("the coding tools' presenter (codingToolsWithOutput)", () => {
  it("presents each built-in's output through the given presenter", async () => {
    const seen: string[] = [];
    const output: ToolOutputStrategy = async (text, budget, seam) => {
      seen.push(text);
      const r = await present(text, budget, seam);
      return { ...r, text: `presented: ${r.text}` };
    };
    const out = await shown((spill) => codingToolsWithOutput(CONFIG, { spill }, output));
    expect(seen).toHaveLength(CALLS.length);
    expect(out.every((t) => t.startsWith("presented: "))).toBe(true);
  });

  it("keeps codingTools on tools' own present, with the same output as the presenter given present", async () => {
    const own = await shown((spill) => codingTools(CONFIG, { spill }));
    const given = await shown((spill) => codingToolsWithOutput(CONFIG, { spill }, present));
    expect(own.some((t) => t.startsWith("presented: "))).toBe(false);
    expect(given).toEqual(own);
  });
});
