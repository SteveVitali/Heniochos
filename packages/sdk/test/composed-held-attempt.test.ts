import "./no-network.js";
// T94n.8a AC5 (deliverable 5; D-T94c-1 with D-T89-5's takeover clause; REQ-KRN-616; ADR-362), on the
// composed run over the SQLite store and the fixture backend, each resume a fresh composition over the
// same world (`recovery-support`):
// - the held attempt: crashed at its test command's settle, after its dispatch recorded its probe, the
//   resumed run surfaces the command `unknown`, its gate holds the attempt (an `escalate` with no drafts)
//   and the turn closes `awaiting_input`, with no second attempt, verdict or budget admission;
// - the read-back: crashed at a `shell` call's settle after a refuted first round, and resumed with the
//   run's clock 60 s past the first attempt's recorded instant, the gate reads round 1 and that instant
//   back from the store, so its next decision is round 2's, before the deadline.
// Fake credentials only; every root is temporary.
import { type EventEnvelope, type RunRef, unwrap } from "@heniochos/contracts";
import { steppedClock } from "@heniochos/testkit";
import { TEST_COMMAND_TOOL, VERIFICATION_LIMITS, foldAttempts } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { type Block, CHECK, eventsOf, ofKind } from "./composed-support.js";
import { crashedAt, resumedBy, settleOf } from "./recovery-support.js";

const DONE: readonly Block[] = [{ text: "Done" }];
/** A granted program other than the test command's: its call is the read-back's crash point. */
const OTHER = "/fixture/bin/other";
const toolOf = (e: EventEnvelope) => (e.payload as { tool?: { id?: string } }).tool?.id;
const effectOf = (e: EventEnvelope) => (e.scope as { effect?: number } | undefined)?.effect;
const attemptsOf = (events: readonly EventEnvelope[]) =>
  ofKind(events, "effects.effect.intended").filter((e) => toolOf(e) === TEST_COMMAND_TOOL);
/**
 * The test command whose first `fails` rounds fail (exit 1, one assertion failed) and each later one passes,
 * as `composed-context.test.ts`' validation case answers it: the backend's `passes` answers exit 0 with a
 * failed assertion, which the gate reads `unproven`, not refuted.
 */
function failing(fails: number) {
  let round = 0;
  return async () => {
    round += 1;
    const failed = round <= fails ? 1 : 0;
    return {
      kind: "completed",
      completion: {
        environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
        exit: { kind: "code", code: failed },
        ms: 1,
      },
      stdout: new Blob([`${JSON.stringify({ executed: 1, failed })}\n`]).stream(),
      stderr: new Blob([]).stream(),
    };
  };
}

describe("an attempt in doubt is held across a takeover (T94n.8a AC5; D-T94c-1)", () => {
  it("holds the test command crashed at its settle: surfaced unknown, the turn closed awaiting input, and no second attempt, verdict or admission", async () => {
    const s = await crashedAt("held-attempt", 61, [], settleOf(TEST_COMMAND_TOOL));
    const before = await eventsOf(s.k, s.request.run as RunRef);
    const ordinal = effectOf(attemptsOf(before)[0] as EventEnvelope);
    const scoped = (events: readonly EventEnvelope[], kind: string) =>
      ofKind(events, kind).filter((e) => effectOf(e) === ordinal);
    // Dispatched with its probe recorded, and never settled.
    expect([
      typeof ordinal,
      scoped(before, "effects.effect.dispatched").length,
      ofKind(before, "sandbox.probe.recorded").length > 0,
      scoped(before, "effects.effect.settled").length,
    ]).toEqual(["number", 1, true, 0]);
    const r = await resumedBy(s, [DONE]);
    const since = r.events.slice(before.length);
    // Recovery surfaces the command `unknown` (ADR-335 decision 4).
    expect(scoped(since, "effects.effect.settled").map((e) => e.payload)).toMatchObject([
      { outcome: { kind: "unknown", tool: TEST_COMMAND_TOOL } },
    ]);
    // The gate holds the finish (an `escalate` with no drafts): the step's close, then only the turn's, awaiting input,
    // ahead of which the run's closing group lists the command in doubt (REQ-RUN-342).
    const kinds = since.map((e) => e.kind);
    const closed = kinds.indexOf("ledger.turn.closed");
    expect(kinds.slice(closed - 2, closed)).toEqual([
      "ledger.step.closed",
      "effects.effect.resolved",
    ]);
    expect(since[closed]?.payload).toMatchObject({
      outcome: { kind: "awaiting_input" },
      directive: { kind: "finish" },
    });
    // At that hold or any later one: no second attempt, no verdict, and only the model calls charged.
    expect(attemptsOf(since)).toEqual([]);
    expect(kinds.filter((kind) => kind.startsWith("verify."))).toEqual([]);
    const calls = ofKind(since, "model.call.completed").length;
    const failed = ofKind(since, "model.call.failed").length;
    expect(ofKind(since, "budget.usage.consumed")).toHaveLength(calls + failed);
    // No input answers the hold, so the run ends typed in its close's group: only the terminal follows
    // the close, so no turn opens and no model request follows it (FIX.20; ADR-442).
    expect(r.exit).toMatchObject({
      outcome: {
        kind: "failed",
        reason: "verification_unavailable",
        cause: "instrument",
        errorClass: "verification_held",
      },
    });
    expect(kinds.slice(closed + 1)).toEqual(["ledger.run.failed"]);
  });

  it("reads round 1 and its instant back on the resume: the next decision is round 2's, before the deadline", async () => {
    const shell = { tool: "shell", id: "toolu_1", input: { argv: [OTHER] } };
    const s = await crashedAt("held-readback", 62, [DONE, [shell]], settleOf("shell"), {
      host: { programs: [OTHER] },
      backend: { programs: { [CHECK]: failing(2) as never } },
    });
    const run = s.request.run as RunRef;
    const before = await eventsOf(s.k, run);
    // Round 1 refuted, read back from the store with its first attempt's instant.
    const folded = await foldAttempts(unwrap(s.k.c.store(), "test").ledger.reader, run);
    expect(folded).toMatchObject({ durable: true, rounds: 1, attempts: 1, last: "refuted" });
    const started = folded.started as number;
    const r = await resumedBy(s, [DONE], {
      host: { programs: [OTHER] },
      deps: (d) => ({ ...d, clock: steppedClock(started + 60_000, 1) }),
    });
    expect(60_000).toBeLessThan(VERIFICATION_LIMITS.deadlineMs);
    // The resumed gate's first decision is round 2's retry, not the deadline's; round 3 then passes.
    const decisions = ofKind(r.events.slice(before.length), "verify.task.verdict").map(
      (e) => (e.payload as { decision: object }).decision,
    );
    expect(decisions).toEqual([{ kind: "retry", round: 2, rounds: 3 }, { kind: "allow" }]);
    expect(r.exit).toMatchObject({
      outcome: { kind: "completed", verification: { status: "passed" } },
    });
  });
});
