import "./no-network.js";
// T94k AC3's mutant (ADR-319): without `context`'s fold rule, a declared workspace's
// materialisation, now a top-level effect at the header, folds as any other tool's settle, and the
// first request of the run carries its `WorkspaceMaterializedBody` as the user's text. The mutant
// renames the settle's tool before the real fold, so the rule never sees `sandbox`'s reserved id.
import type { EventEnvelope } from "@heniochos/contracts";
import type * as ContextPart from "@heniochos/context";
import { describe, expect, it, vi } from "vitest";
import { materialized } from "./composed-support.js";

vi.mock("@heniochos/context", async (original) => {
  const m = await original<typeof ContextPart>();
  const renamed = (e: EventEnvelope): EventEnvelope => {
    const p = e.payload as { outcome?: { tool?: string } } | null;
    return e.kind === "effects.effect.settled" && p?.outcome?.tool === "workspace.materialize"
      ? ({ ...e, payload: { ...p, outcome: { ...p.outcome, tool: "workspace.copy" } } } as never)
      : e;
  };
  return {
    ...m,
    foldLineage: (lineage: readonly EventEnvelope[]) => m.foldLineage(lineage.map(renamed)),
  };
});

describe("the materialisation's fold rule, removed (AC3's mutant)", () => {
  it("carries the materialisation into the first request", async () => {
    const { k, r } = await materialized("fold-mutant", 7, { "a.txt": "a\n" });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(new TextDecoder().decode(k.bodies[0])).toContain("workspaceManifest");
  });
});
