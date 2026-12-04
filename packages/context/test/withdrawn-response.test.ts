import "./no-network.js";
// T94n.1a deliverable 1 (ADR-337; D-T94m.2-1; REQ-KRN-513, REQ-KRN-550 and REQ-KRN-539 bound): the
// P-transcript withdraws a response whose calls are never answered, its step closed `error` or its
// call retried, and nothing else. The negatives fold lineages a run records and keep every answered
// response; C8 passes a response withdrawn between an overflow's compaction and its retry, and
// still fails any other item the retry's request drops. Re-folded from the fake ledger alone; every
// fixture is synthetic.
import { ok } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import { bindHandles, checkStatePreservation, foldLineage, printHandle } from "@heniochos/context";
import { describe, expect, it } from "vitest";
import { LAYOUTS } from "./fixtures/assembly.fixture.js";
import { harness, step } from "./harness.js";
import { type Rig, fx, rig, spec } from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const fixture = (kind: string, payload: object): EventDraft =>
  ({ kind, schema: { id: `heniochos/fixture/${kind}@1`, digest: H("0") }, payload }) as EventDraft;
/** A step's close, as the kernel records it (its body names no call). */
const closed = (stop: string, proposed = 0) =>
  fixture("ledger.step.closed", { turn: 1, step: 1, stop, proposed, truncated: false });
const retried = (call: number, errorClass: string) =>
  fixture("kernel.retry.scheduled", {
    call,
    attempt: 2,
    delayMs: 0,
    errorClass,
    decision: { by: "policy" },
  });
/** The calls whose responses the fold holds, in order. */
const responses = async (r: Rig) =>
  (await r.fold()).transcript.items.flatMap((i) => (i.source === "model" ? [i.call] : []));

describe("the withdrawal touches no answered response (deliverable 1's negatives)", () => {
  it.each([
    [
      "(a) a step closed `error` before its request is recorded, after an answered step that proposed a call",
      async (r: Rig) => [
        fx.requested(1, "main"),
        fx.completed(1, await r.text("calls read")),
        closed("tool_use", 1),
        fx.settled(1, await r.text("read's result")),
        closed("error"),
      ],
      [1],
      [1],
    ],
    [
      "(b) a judge step closed `error` after its call completed",
      async (r: Rig) => [
        fx.requested(1, "main"),
        fx.completed(1, await r.text("calls read")),
        closed("tool_use", 1),
        fx.settled(1, await r.text("read's result")),
        fx.requested(2, "judge"),
        fx.completed(2, await r.text("a verdict")),
        closed("error"),
      ],
      [1],
      [1],
    ],
    [
      "(c) a text-only response's step closed normally, then a later step closed `error` before its request",
      async (r: Rig) => [
        fx.requested(1, "main"),
        fx.completed(1, await r.text("all done")),
        closed("end_turn"),
        closed("error"),
      ],
      [1],
      [1],
    ],
    [
      "(d) a summariser's call before a step's main call, the step closed `error` after the main call completed",
      async (r: Rig) => [
        fx.requested(1, "main"),
        fx.completed(1, await r.text("all done")),
        closed("end_turn"),
        fx.requested(2, "compaction"),
        fx.completed(2, await r.text("a summary")),
        fx.requested(3, "main"),
        fx.completed(3, await r.text("calls read")),
        closed("error"),
      ],
      [1],
      [1, 3],
    ],
  ] as const)("%s keeps it", async (_name, lineage, kept, opened) => {
    const r = rig();
    await r.fixture([fx.created(await r.text("fix the failing test"))]);
    // The open step's call after each event: a judge's or a summariser's call is never one.
    const seen = new Set<number>();
    for (const e of await lineage(r)) {
      await r.fixture([e]);
      const open = (await r.fold()).transcript.openCall;
      if (open !== undefined) {
        seen.add(open);
      }
    }
    expect(await responses(r)).toEqual(kept);
    expect([...seen]).toEqual(opened);
    expect((await r.fold()).transcript.openCall).toBeUndefined();
  });
});

describe("C8 passes a response withdrawn between the overflow's compaction and its retry (ADR-337)", () => {
  /**
   * A path-5 lineage: an answered response, the overflow's response, the overflow's compaction
   * (the task covered, its handle printed in the summary), the retry, and the retry's recorded
   * request, which the new fold assembles without the overflow's response. The harness numbers each
   * recorded request as the next call; C8 reads only its chunks. `drop` also leaves the answered
   * response out of it.
   */
  async function checked(drop: boolean) {
    const h = await harness(LAYOUTS.bounded);
    await step(h, {}, "the first answer");
    await step(h, {}, "Too long.");
    const fold = await h.r.fold();
    const task = fold.transcript.items[0]?.item as never;
    const bound = bindHandles(fold.handles, [spec("hist", task, await h.r.text("the task"))]);
    const handles = bound.ok ? bound.value : [];
    const summary = await h.r.text(`The task is at ${printHandle(handles[0]?.id as never)}.`);
    await h.r.fixture([fx.compaction(1, [task], summary, handles), retried(2, "context_overflow")]);
    const view = (await h.r.fold()).transcript;
    expect(view.items.flatMap((i) => (i.source === "model" ? [i.call] : []))).toEqual([1]);
    await step(h, drop ? { view: { ...view, items: view.items.filter((i) => i.call !== 1) } } : {});
    const lineage = await h.r.events();
    const report = await checkStatePreservation(
      lineage,
      { content: (a) => h.r.store.content(a), render: () => Promise.resolve(ok({ chunks: [] })) },
      { checks: ["C8"] },
    );
    expect(foldLineage(lineage).transcript.items.some((i) => i.call === 2)).toBe(false);
    return report.ok ? report.value.map((c) => c.checks) : report.error.code;
  }

  it("passes the lineage", async () => {
    expect(await checked(false)).toEqual([[{ id: "C8", outcome: "passed" }]]);
  });

  it("still fails it with an earlier answered item also dropped from the retry's request", async () => {
    expect(await checked(true)).toEqual([
      [
        {
          id: "C8",
          outcome: "failed",
          reason: expect.stringMatching(/is neither shown nor named$/u) as unknown,
        },
      ],
    ]);
  });
});
