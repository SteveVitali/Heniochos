import "./no-network.js";
// T94k.2 AC5's mutant (ADR-322): with the later surface recorded with no `refresh_prefix` edit, as a
// composition that skipped `toolSetChange` would, the assembler refuses the next request
// `tool_change_unrecorded`, and the run ends `failed/internal`.
import { ok } from "@heniochos/contracts";
import type * as ContextPart from "@heniochos/context";
import { describe, expect, it, vi } from "vitest";
import { composed, ofKind } from "./composed-support.js";
import { listChange } from "./mcp-support.js";

const refused = vi.hoisted(() => [] as string[]);
vi.mock("@heniochos/context", async (original) => {
  const m = await original<typeof ContextPart>();
  return {
    ...m,
    toolSetChange: () => ok([]),
    // Each refusal the assembler answers a request with.
    contextFromAssembly: (a: Parameters<typeof m.contextFromAssembly>[0]) => {
      const bound = m.contextFromAssembly(a);
      return {
        ...bound,
        assemble: async (...args: Parameters<typeof bound.assemble>) => {
          const r = await bound.assemble(...args);
          if (!r.ok) {
            refused.push(r.error.code);
          }
          return r;
        },
      };
    },
  };
});

describe("a later surface recorded with no edit (AC5's mutant)", () => {
  it("fails the next request tool_change_unrecorded", async () => {
    const k = await composed("list-change-mutant");
    const { exit, events } = await listChange(k, 69);
    expect(ofKind(events, "tools.surface.recorded")).toHaveLength(2);
    expect(exit.outcome).toMatchObject({ kind: "failed", reason: "internal" });
    expect(refused).toEqual(["tool_change_unrecorded"]);
  });
});
