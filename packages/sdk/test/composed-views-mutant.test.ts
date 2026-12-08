import "./no-network.js";
// T94n.6a AC2's dropped-handles mutant (ADR-356): with `inspect`'s `projections.handles` dropped, the
// view at the head still shows the spilled item's handle in the transcript, but no handle table.
import type * as Replay from "@heniochos/effects/replay";
import { describe, expect, it, vi } from "vitest";
import { runOf } from "./composed-support.js";
import { spill, viewOf, world } from "./views-support.js";

vi.mock("@heniochos/effects/replay", async (original) => {
  const m = await original<typeof Replay>();
  return {
    ...m,
    inspect: (...[deps, run, o]: Parameters<typeof m.inspect>) => {
      const { handles: _dropped, ...kept } = deps.projections ?? {};
      return m.inspect({ ...deps, projections: kept }, run, o);
    },
  };
});

describe("the view without the handle table (AC2's mutant)", () => {
  it("shows the spilled item's handle and no table holding its binding", async () => {
    const k = await world("views-mutant");
    const r = await spill(k, 94);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const view = await viewOf(k, runOf(94));
    const items = view.ok ? (view.value.transcript as { items: { handle?: string }[] }).items : [];
    expect([items.some((i) => i.handle === "out:1"), view.ok && view.value.handles]).toEqual([
      true,
      undefined,
    ]);
  });
});
