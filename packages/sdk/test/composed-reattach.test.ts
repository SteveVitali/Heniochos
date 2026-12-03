import "./no-network.js";
// T94n deliverable 1 (ADR-335; ADR-311 decision 12; ADR-321 decision 17): a run evicted after its `exec`
// placement, with a file written there, is resumed by a fresh composition over the same SQLite store and
// the same fixture backend, as a real sandbox outlives the process. Its placement is attached to its own
// recorded session, the session's `run` taken from the stream, at the taker's generation: the file is
// still there, the next command runs, and every command carries the taker's generation.
import type { EventEnvelope } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { PLACEMENT, ofKind } from "./composed-support.js";
import { evictedAfter, resumedBy } from "./recovery-support.js";

const KEPT = "kept across the takeover\n";
const takerOf = (events: readonly EventEnvelope[]) =>
  ofKind(events, "ledger.run.resumed").at(-1)?.payload as {
    holder: { instance: string };
    fence: number;
  };

/** Run `n` evicted after a write in its placement, then resumed by a fresh composition that reads the file back. */
async function reattached(label: string, n: number) {
  const r = await evictedAfter(label, n, [
    [{ tool: "write", id: "toolu_1", input: { path: "notes.txt", content: KEPT } }],
  ]);
  const seen = r.seen.length;
  const resumed = await resumedBy(r, [
    [{ tool: "read", id: "toolu_2", input: { path: "notes.txt" } }],
  ]);
  return { r, resumed, after: r.seen.slice(seen) as { request: { fence?: unknown } }[] };
}

describe("the resumed placement's re-attach (AC1)", () => {
  it("attaches a run's recorded placement, its run the stream's own: its file is there, and its next command runs", async () => {
    const { r, resumed } = await reattached("reattach", 91);
    // Attached, not placed afresh: the provider resumed the recorded session, and created none.
    expect(r.b.calls.filter((c) => c === "create")).toHaveLength(1);
    expect(r.b.calls).toContain("resume");
    // The file written before the eviction is still there, and the read after the takeover read it.
    expect(new TextDecoder().decode(r.b.files.get(PLACEMENT)?.get("notes.txt"))).toBe(KEPT);
    const read = ofKind(resumed.events, "effects.effect.settled").find(
      (e) => (e.payload as { outcome: { tool?: string } }).outcome.tool === "read",
    );
    expect(read?.payload).toMatchObject({ outcome: { kind: "ok" } });
    // The next command, the test command, ran there: the run completed with its verification passed.
    expect(resumed.exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", verification: { status: "passed" } },
    });
  });

  it("stamps every command on the re-attached placement with the taker's generation, never the recorded one", async () => {
    const { resumed, after } = await reattached("reattach-generation", 92);
    const taker = takerOf(resumed.events);
    const generation = { holder: taker.holder.instance, generation: taker.fence };
    expect(after.length).toBeGreaterThan(0);
    expect(after.map((x) => x.request.fence)).toEqual(after.map(() => generation));
    expect(resumed.exit).toMatchObject({ outcome: { verification: { status: "passed" } } });
  });
});
