import "./no-network.js";
// T95b AC1: the conversation view (REQ-DX-312's "session view", its C0 slice) over T95a.1's
// composed world. Every start and restart is the world's `start()`; a case that resumes a stopped
// run drains its engine and starts it again first. The view reads through the Session only and
// appends nothing.
// - **The runs.** A coding run resumed once to its verified completion; a parked run, then its
//   unpark held at the transport (a run its engine holds), then its cancel.
// - **The mutants.** A `revert` action added fails the rollback scan; a parked run shown as
//   suspended fails the parked reading.
import { describe, expect, it } from "vitest";
import {
  type ConversationView,
  conversationOfRecords,
  requestFlow,
  conversationLines,
  listRuns,
  conversationView,
} from "../src/index.js";
import type { Captured } from "./flow-support.js";
import { answer, composedWorld, parkedRun, recordsOf, sessionOf, until } from "./composed-world.js";
import { LATER } from "./support.js";

type Run = Parameters<typeof recordsOf>[1];
/** Rollback wording, which no view text or action carries. */
const ROLLBACK = /\b(?:roll ?back|revert|undo|reset|restor)/iu;
const rollbackIn = (view: ConversationView) =>
  [...conversationLines(view), ...view.controls.map((c) => c.control)].filter((t) =>
    ROLLBACK.test(t),
  );
/** What a parked run's view shows: parked, never suspended, and its unpark offered. */
const parkedIssues = (view: ConversationView) =>
  [
    view.state === "parked" || `state ${view.state}`,
    view.holds.parked || "no park hold",
    view.controls.some((c) => c.control === "unpark") || "no unpark",
  ].filter((issue) => issue !== true);

async function viewOf(e: Captured, run: Run): Promise<ConversationView> {
  const before = await recordsOf(e, run);
  const answered = await requestFlow(e.engine, sessionOf(e), "sessions", { run });
  if (!answered.ok) {
    throw new Error(answered.error.code);
  }
  // The view is a projection: it appends nothing.
  expect(await recordsOf(e, run)).toEqual(before);
  return answered.value as ConversationView;
}
async function startCoding(e: Captured): Promise<Run> {
  const started = await sessionOf(e).runs.start({
    operationId: "op-start",
    definition: { tag: "coding" },
  } as never);
  if (started.kind !== "result" || started.value.class !== "success") {
    throw new Error(JSON.stringify(started));
  }
  return (started.value.receipt.result as { readonly run: Run }).run;
}
const kindsIn = (view: ConversationView) => view.lineage.map((l) => l.kind);

describe("the conversation view over the composed world (AC1)", () => {
  it("shows a run resumed once to its verified completion, as its records hold it", async () => {
    const cw = composedWorld("view-resumed", [answer("Done")], { check: true });
    const first = await cw.start();
    const held = cw.holdRequest();
    const run = await startCoding(first);
    await held.reached;
    await first.engine.close(LATER);
    const e = await cw.start();
    await until(async () =>
      (await recordsOf(e, run)).some((r) => r.kind === "ledger.run.completed"),
    );

    const records = await recordsOf(e, run);
    const view = await viewOf(e, run);
    const bound = records.find((r) => r.kind === "compose.plan.bound")?.payload as {
      readonly binding: { readonly planDigest: string; readonly definitionDigest: string };
    };
    expect(await listRuns(sessionOf(e))).toEqual({ ok: true, value: [run] });
    const [created] = view.lineage;
    expect([created?.kind, created?.detail.principal]).toEqual([
      "ledger.run.created",
      e.identity.owner.principal,
    ]);
    expect(typeof created?.detail.conversation).toBe("string");
    expect(kindsIn(view).filter((k) => k === "ledger.run.resumed")).toHaveLength(1);
    expect(kindsIn(view)).toEqual(
      expect.arrayContaining(["ledger.turn.opened", "ledger.run.suspended"]),
    );
    expect(view.binding).toEqual({
      planDigest: bound.binding.planDigest,
      definitionDigest: bound.binding.definitionDigest,
      probes: [expect.objectContaining({ placement: "exec-t95a1", level: "full" })],
    });
    expect(view.state).toBe("ended");
    expect(view.terminal?.outcome).toEqual(records.at(-1)?.payload);
    expect(view.terminal?.outcome).toMatchObject({
      kind: "completed",
      verification: { required: true, status: "passed" },
    });
    // The terminal outcome is immutable: an ended run offers no control at all.
    expect(view.controls).toEqual([]);
    expect(view.holds).toEqual({ parked: false, runHeld: false, storeHeld: false });
    expect(conversationOfRecords(run, records, true).holds.storeHeld).toBe(true);
    expect(rollbackIn(view)).toEqual([]);

    const reverting = { control: "revert", summary: "Revert the workspace to its base" };
    const mutant = { ...view, controls: [...view.controls, reverting] } as ConversationView;
    expect(rollbackIn(mutant)).not.toEqual([]);
  });

  it("shows a parked run, then its unpark held by its engine, then its cancel", async () => {
    const cw = composedWorld("view-parked");
    const { e, run } = await parkedRun(cw);
    const parked = await viewOf(e, run);
    expect(parkedIssues(parked)).toEqual([]);
    expect(parked.controls.map((c) => c.control)).toEqual(["unpark", "cancel"]);
    expect(kindsIn(parked).slice(-2)).toEqual(["ledger.run.resumed", "ledger.run.parked"]);
    expect(parked.terminal).toBeUndefined();
    expect(rollbackIn(parked)).toEqual([]);
    const suspended = { ...parked, state: "suspended", holds: { ...parked.holds, parked: false } };
    expect(parkedIssues(suspended as ConversationView)).not.toEqual([]);

    const next = cw.holdRequest();
    const unpark = { operationId: "op-unpark", run, reason: "the crash is fixed" };
    const unparked = await requestFlow(e.engine, sessionOf(e), "unpark", unpark);
    expect(unparked.ok).toBe(true);
    await next.reached;
    const running = await viewOf(e, run);
    expect([running.state, running.holds]).toEqual([
      "running",
      { parked: false, runHeld: true, storeHeld: false },
    ]);
    expect(kindsIn(running).slice(kindsIn(parked).length)).toContain("ledger.run.unparked");
    expect(running.controls.map((c) => c.control)).toEqual(["cancel"]);

    const cancelled = await sessionOf(e).runs.cancel({
      operationId: "op-cancel",
      run,
      reason: "done",
    });
    expect(cancelled.kind).toBe("result");
    await until(async () =>
      (await recordsOf(e, run)).some((r) => r.kind === "ledger.run.cancelled"),
    );
    const ended = await viewOf(e, run);
    expect([ended.state, ended.terminal?.outcome.kind, ended.controls]).toEqual([
      "ended",
      "cancelled",
      [],
    ]);
    expect(rollbackIn(ended)).toEqual([]);
    const unknown = { ...run, run: "019b0000-0000-7000-8000-000000000000" } as Run;
    expect(await conversationView(sessionOf(e), unknown)).toMatchObject({
      ok: false,
    });
  });
});
