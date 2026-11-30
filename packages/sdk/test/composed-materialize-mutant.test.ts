import "./no-network.js";
// T94d worker ruling 3's mutant (ADR-303): with the materialiser's scope check dropped (the hook's
// request reaches `materializeWorkspace` without its `scope`), the fail-closed case of
// `composed-materialize.test.ts` fails: the permitted copy writes the protected file into the root.
import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type * as SandboxPart from "@heniochos/sandbox";
import { materialized } from "./composed-support.js";

vi.mock("@heniochos/sandbox", async (original) => {
  const m = await original<typeof SandboxPart>();
  return {
    ...m,
    materializeWorkspace: (
      request: Parameters<typeof m.materializeWorkspace>[0],
      deps: Parameters<typeof m.materializeWorkspace>[1],
    ) => {
      const { scope: _dropped, ...unchecked } = request;
      return m.materializeWorkspace(unchecked, deps);
    },
  };
});

describe("the materialiser's scope check, dropped (worker ruling 3's mutant)", () => {
  it("lets a manifest's protected file reach the root, so the fail-closed case fails", async () => {
    const { r, root } = await materialized("materialize-mutant", 43, {
      "a.txt": "a\n",
      "AGENTS.md": "fixture instructions\n",
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(existsSync(`${root}/AGENTS.md`)).toBe(true);
  });
});
