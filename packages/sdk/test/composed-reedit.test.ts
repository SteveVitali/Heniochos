import "./no-network.js";
// T94n deliverable 2 (ADR-335; D-T69-5; AC2): a run whose host crashed between an edit's write and its settle
// is taken over by a fresh composition over the same SQLite store and fixture backend. Recovery re-executes
// the edit through `tools`' `intake` and `dispatch` under the precondition its first marker recorded, so it
// settles once, `alreadyApplied`, and the file keeps its post-image.
import type { EventEnvelope } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { ofKind } from "./composed-support.js";
import { crashedAt, resumedBy, settleOf } from "./recovery-support.js";

const scoped = (e: EventEnvelope) => (e.scope as { effect?: number } | undefined)?.effect;
const intents = (events: readonly EventEnvelope[], tool: string) =>
  ofKind(events, "effects.effect.intended").filter(
    (e) => (e.payload as { tool: { id: string } }).tool.id === tool,
  );
const settles = (events: readonly EventEnvelope[], n: number | undefined) =>
  ofKind(events, "effects.effect.settled")
    .filter((e) => scoped(e) === n)
    .map((e) => (e.payload as { outcome: { kind: string; result?: unknown } }).outcome);

describe("the action table's re-executed edit (AC2)", () => {
  it("re-executes an edit in doubt under its recorded precondition: it settles once, alreadyApplied", async () => {
    const s = await crashedAt(
      "reedit",
      75,
      [
        [{ tool: "write", id: "toolu_1", input: { path: "notes.txt", content: "alpha\n" } }],
        [
          {
            tool: "edit",
            id: "toolu_2",
            input: { path: "notes.txt", edits: [{ old_text: "alpha", new_text: "beta" }] },
          },
        ],
      ],
      settleOf("edit"),
    );
    const resumed = await resumedBy(s, []);
    const [edit] = intents(resumed.events, "edit");
    const n = scoped(edit as EventEnvelope);
    const outcomes = settles(resumed.events, n);
    const store = resumed.k.c.store();
    const message = (outcomes[0] as { message?: unknown } | undefined)?.message;
    const said =
      store.ok && message ? await store.value.ledger.reader.content(message as never) : undefined;
    const why = said?.state === "ok" ? new TextDecoder().decode(said.bytes) : "";
    expect(outcomes, why).toMatchObject([{ kind: "ok" }]);
    const result = (outcomes[0]?.result as { content?: unknown } | undefined)?.content;
    const read =
      store.ok && result ? await store.value.ledger.reader.content(result as never) : undefined;
    const body = read?.state === "ok" ? new TextDecoder().decode(read.bytes) : "";
    expect(body).toContain("already applied to notes.txt");
    expect(new TextDecoder().decode(s.b.files.get(s.request.placement.id)?.get("notes.txt"))).toBe(
      "beta\n",
    );
  });
});
