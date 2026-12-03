import "./no-network.js";
// T94n worker ruling 1, point 2 (ADR-335; ADR-319 decision 9; D-T48-3's composed clause; AC3's open
// materialisation): the interim. A composed run stopped inside its start's workspace copy, after the copy's
// marker and fact and before its settle and its instruction compile, is never resumed at C0: a fresh
// composition's resume is refused `instruction_not_bound` before any takeover, appending nothing, so no
// effect is re-executed and the materialisation stays open in the record (REC.2's to rule; D-T94n-2).
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import { MATERIALIZE_TOOL, loadWorkspaceManifest } from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import { eventsOf, ofKind } from "./composed-support.js";
import { crashedAt, resumeOf, settleOf } from "./recovery-support.js";

const scoped = (e: EventEnvelope) => (e.scope as { effect?: number } | undefined)?.effect;

describe("a run stopped inside its start's materialisation (worker ruling 1 for T94n, point 2)", () => {
  it("is refused instruction_not_bound before any takeover: the head unchanged, nothing re-executed, the copy still open", async () => {
    const s = await crashedAt("copy-resume", 77, [], settleOf(MATERIALIZE_TOOL), {
      edit: (q, d, k) => {
        const manifest = loadWorkspaceManifest({
          schema: "heniochos/workspace-manifest@1",
          entries: { "seed.txt": { kind: "file", content: { text: "seed\n" } } },
        });
        if (!manifest.ok) {
          throw new Error(JSON.stringify(manifest.error));
        }
        return [
          { ...q, workspace: { manifest: manifest.value, root: `${k.w.root}/workspace` } },
          d,
        ];
      },
    });
    const run = s.request.run as RunRef;
    const before = await eventsOf(s.k, run);
    const [copy] = ofKind(before, "effects.effect.intended");
    const n = scoped(copy as EventEnvelope);
    expect((copy?.payload as { tool: { id: string } }).tool.id).toBe(MATERIALIZE_TOOL);
    expect(before.map((e) => e.kind).slice(-2)).toEqual([
      "effects.effect.dispatched",
      "sandbox.workspace.materialized",
    ]);
    expect(ofKind(before, "instruction.discovered")).toEqual([]);
    const commands = s.seen.length;
    const { k, result } = await resumeOf(s);
    expect(result).toMatchObject({ ok: false, error: { code: "instruction_not_bound" } });
    const after = await eventsOf(k, run);
    // Before any takeover: nothing appended, the head unchanged.
    expect(after.map((e) => e.hash)).toEqual(before.map((e) => e.hash));
    // No effect re-executed, and the copy still open: its intent and marker, and no settle.
    expect(s.seen.length).toBe(commands);
    expect(ofKind(after, "effects.effect.settled").filter((e) => scoped(e) === n)).toEqual([]);
  });
});
