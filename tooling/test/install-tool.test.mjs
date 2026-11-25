// T80 AC3 (REQ-SEC-313; ADR-264): no model tool for installing is offered. `instructions` and `tools`
// have no edge between them (package-graph.csv rows 26 and 30), so the C0 built-in surface is checked
// here, over the built packages, with instructions' own install-tool rule.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const tools = await import(join(REPO_ROOT, "packages/tools/dist/index.js"));
const instructions = await import(join(REPO_ROOT, "packages/instructions/dist/index.js"));

describe("no install tool is offered (T80 AC3; REQ-SEC-313)", () => {
  it("finds no install tool among tools' C0 built-ins, and catches one added to them", () => {
    expect(tools.BUILTIN_TOOLS.length).toBeGreaterThan(0);
    expect(instructions.offersInstall(tools.BUILTIN_TOOLS)).toEqual([]);
    expect(instructions.offersInstall([...tools.BUILTIN_TOOLS, "install_extension"])).toEqual([
      "install_extension",
    ]);
  });
});
