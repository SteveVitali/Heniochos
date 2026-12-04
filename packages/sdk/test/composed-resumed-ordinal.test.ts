import "./no-network.js";
// T94n.2b deliverable 6, the ordinal case (D-T94j-1 item 4; ADR-309 decision 6; ADR-317 decision 8), over
// T94n's re-attached placement. A run whose lineage holds a summariser's call between two steps, each
// step's command output on the placement, is killed inside a later model call, at the group that would
// commit its `model.call.completed`, and resumed by a fresh composition. The first step's command opened
// the placement, so its probe is recorded. The resumed step's call takes the ordinal past the
// summariser's (`max(call, calls)`), and its request refolds both steps' items in T94g.1's form. Fake
// credentials only; every root is temporary; no real sandbox-exec.
import type { EventEnvelope } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import { SUMMARY_TEMPLATE } from "@heniochos/context";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type Block, CAPABILITIES, MODEL, bodyTurns, ofKind } from "./composed-support.js";
import { crashedAt, resumedBy } from "./recovery-support.js";

const call = (tool: string, id: string, input: object): Block => ({ tool, id, input });
/** A command that answers `n` repeats of `c` on its stdout. */
const talk = (n: number, c: string) => async (): Promise<unknown> => ({
  kind: "completed",
  completion: {
    environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
    exit: { kind: "code", code: 0 },
    ms: 1,
  },
  stdout: new Blob([c.repeat(n)]).stream(),
  stderr: new Blob([]).stream(),
});
const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"];
/** The fourth step's command: a short output, so the next request does not reach the trigger again. */
const SHORT = "/fixture/bin/talk-short";
/** The summariser's reply on the template: each heading, then a line. */
const ON_TEMPLATE = SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\nThe span's ${h}.`).join("\n");
/** The model's capability record with a stated window, and the summariser's role (T94g.1's compacting set-up). */
const compacting = (d: ComposedRunDeps): ComposedRunDeps => ({
  ...d,
  seams: {
    ...d.seams,
    model: {
      endpoint: MODEL.endpoint,
      capabilities: [
        { ...(CAPABILITIES as object), limits: { contextTokens: 30_000, maxOutputTokens: 256 } },
      ] as never,
    },
    summariser: { role: "summariser" },
  } as ComposedRunDeps["seams"],
});
const programs = {
  ...Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")])),
  [SHORT]: talk(8, "e"),
};
/** Picks the group that would commit the sixth `model.call.completed`: call 6, the fifth step's. */
function sixthCompleted() {
  let completed = 0;
  return (g: readonly EventDraft[]) =>
    g.some((d) => d.kind === "model.call.completed") && (completed += 1) === 6;
}
const callsOf = (events: Parameters<typeof ofKind>[0]) =>
  ofKind(events, "model.call.requested").map((e) => {
    const p = e.payload as { call: number; purpose: string };
    return [p.call, p.purpose] as const;
  });

describe("the ordinal case: a resumed step's call past a summariser's (T94n.2b deliverable 6; AC6)", () => {
  it("re-enters the killed step at max(call, calls), and its request refolds both steps' items", async () => {
    const stopped = await crashedAt(
      "resumed-ordinal",
      91,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        [call("shell", "toolu_3", { argv: [TALK[2]] })],
        [{ text: ON_TEMPLATE }],
        [call("shell", "toolu_4", { argv: [SHORT] })],
      ],
      sixthCompleted(),
      {
        backend: { programs },
        host: { programs: [...TALK, SHORT] },
        edit: (q, d) => [q, compacting(d)],
      },
    );
    const store = stopped.k.c.store();
    if (!store.ok) {
      throw new Error(store.error.code);
    }
    const before: EventEnvelope[] = [];
    for await (const e of store.value.ledger.reader.events(stopped.request.run)) {
      before.push(e);
    }
    // The first step's command opened the placement: its probe is recorded.
    expect(ofKind(before, "sandbox.probe.recorded").length).toBeGreaterThan(0);
    // The summariser's call takes its own ordinal between steps 3 and 4; step 5's call 6 was requested
    // and answered, and its completion is the group the kill took.
    expect(callsOf(before)).toEqual([
      [1, "main"],
      [2, "main"],
      [3, "main"],
      [4, "compaction"],
      [5, "main"],
      [6, "main"],
    ]);
    expect(ofKind(before, "model.call.completed")).toHaveLength(5);
    expect(ofKind(before, "context.compaction.recorded")).toHaveLength(1);
    const killed = bodyTurns(stopped.k, 5).flatMap((m) => m.blocks);

    const resumed = await resumedBy(stopped, [], { deps: compacting });
    expect(resumed.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const after = resumed.events.slice(before.length);
    expect(after[0]?.kind).toBe("ledger.run.resumed");
    // The re-entered step's call is call 6, past the summariser's, never its step number (5): its
    // next attempt, by `retry_step`.
    expect(callsOf(after)[0]).toEqual([6, "retry"]);
    expect(ofKind(after, "context.compaction.recorded")).toEqual([]);
    // Its request refolds both steps' items in T94g.1's form: the head's text, then the kept turn
    // and the fourth step, each call paired with its answer, as the killed request carried them.
    const refolded = bodyTurns(resumed.k, 0).flatMap((m) => m.blocks);
    expect(refolded).toEqual(killed);
    expect(refolded.some((b) => b.startsWith(`text ## ${SUMMARY_TEMPLATE.headings[0]}`))).toBe(
      true,
    );
    expect(refolded.filter((b) => / toolu_[34]/u.test(b)).map((b) => b.slice(0, 20))).toEqual([
      "use toolu_3 shell",
      expect.stringMatching(/^result toolu_3: "c/u),
      "use toolu_4 shell",
      expect.stringMatching(/^result toolu_4: "e/u),
    ]);
  });
});
