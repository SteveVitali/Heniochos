import "./no-network.js";
// T94k deliverable 3's fold rule (ADR-319; ADR-196 as ADR-310 decisions 11 and 13 amend it): an
// effect whose settle names the workspace materialisation (`sandbox`'s reserved tool id) leaves no
// item in the P-transcript, nested or not. A top-level one's dispatch takes a place while it is
// pending, and its settle removes that place and adds nothing. A nested one, and any other tool's
// top-level effect, fold as before. Re-folded from the fake ledger alone; every fixture is
// synthetic.
import type { EventDraft } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import { type Rig, fx, rig } from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const draft = (kind: string, payload: object, effect: number): EventDraft =>
  ({
    kind,
    schema: { id: `heniochos/fixture/${kind}@1`, digest: H("0") },
    scope: { effect },
    payload,
  }) as EventDraft;
const dispatched = (effect: number) =>
  draft("effects.effect.dispatched", { correlationId: `e${effect}.a1`, attempt: 1 }, effect);
const settled = async (r: Rig, effect: number, tool: string) =>
  draft(
    "effects.effect.settled",
    {
      correlationId: `e${effect}`,
      outcome: { kind: "ok", tool, result: { content: await r.text(`${tool} body`) } },
    },
    effect,
  );
const items = async (r: Rig) =>
  (await r.fold()).transcript.items.map((i) => ({ role: i.role, effect: i.effect }));

describe("the workspace materialisation's fold rule (T94k deliverable 3)", () => {
  it("removes a top-level materialisation's place at its settle and folds nothing for it", async () => {
    const r = rig();
    await r.fixture([fx.created(await r.text("t94k fixture task"))]);
    await r.fixture([dispatched(1)]);
    // While it is pending, its dispatch holds a place, as every effect's does.
    expect(await items(r)).toEqual([
      { role: "user", effect: undefined },
      { role: "tool", effect: 1 },
    ]);
    await r.fixture([await settled(r, 1, "workspace.materialize")]);
    expect(await items(r)).toEqual([{ role: "user", effect: undefined }]);
    // A failed one is the same effect: its typed outcome answers nothing either.
    await r.fixture([dispatched(2)]);
    await r.fixture([
      draft(
        "effects.effect.settled",
        {
          correlationId: "e2",
          outcome: { kind: "tool_error", tool: "workspace.materialize", errorClass: "refused" },
        },
        2,
      ),
    ]);
    expect(await items(r)).toEqual([{ role: "user", effect: undefined }]);
  });

  it("folds a nested materialisation, and another tool's top-level effect, as before", async () => {
    const r = rig();
    await r.fixture([fx.created(await r.text("t94k fixture task"))]);
    // Nested inside a pending command's dispatch: no place, no item; the command answers.
    await r.fixture([dispatched(1), dispatched(2)]);
    await r.fixture([await settled(r, 2, "workspace.materialize")]);
    await r.fixture([await settled(r, 1, "shell")]);
    expect(await items(r)).toEqual([
      { role: "user", effect: undefined },
      { role: "tool", effect: 1 },
    ]);
    // Another tool's top-level effect keeps its place and its answer.
    await r.fixture([dispatched(3)]);
    await r.fixture([await settled(r, 3, "read")]);
    const folded = (await r.fold()).transcript.items;
    expect(folded.map((i) => [i.role, i.effect, i.source])).toEqual([
      ["user", undefined, "principal"],
      ["tool", 1, "tool"],
      ["tool", 3, "tool"],
    ]);
  });
});
