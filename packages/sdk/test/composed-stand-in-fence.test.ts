import "./no-network.js";
// T94n.3 deliverable 6, T94n's cut (D-T94f-2; D-T63-3; REQ-SEC-635, REQ-RUN-315, REQ-RUN-308; ADR-345),
// over the composed run on the SQLite store and the fixture backend, whose stand-in fence gains two
// forms (`recovery-support.ts`). Each run dispatches its call before its host crashes at that call's
// settle (`settleOf`), outside the kernel window, so its probe is recorded; a fresh composition takes it
// over.
// - **The read-back and the fenced repeat.** The recording form's `sandbox.fence.applied` commits through
//   the taken-over writer and `recover` reads it back: the in-doubt `shell` call is surfaced `unknown`
//   with it among its causes. The model's repeat (same tool, same arguments) is decided against it
//   (`repeatFence`): an `irreversible` repeat asks, here with no approval route, so it is system-denied
//   and nothing dispatches.
// - **The unrecorded fence and the unfenced repeat.** The uncommitted form's proof is never appended, so
//   `recover` reads `stop_evidence_unrecorded` and the settle names no stop; the repeat is denied
//   `revalidation-failed`, `stop_evidence_unrecorded`, with no command.
// - **The unfenced re-execution.** A `write` in doubt is re-executed with no confirmed stop (the default
//   stand-in) under its first marker's precondition, not a fresh read; the file changed since, its own
//   check fails and nothing is written over the change.
// The mutant (`stopEvidence` never captured, `composed-run.ts`) fails the fenced repeat. Fake credentials only.
import type { EventEnvelope } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { type Block, CHECK, ofKind } from "./composed-support.js";
import {
  crashedAt,
  recordingFence,
  resumedBy,
  settleOf,
  uncommittedFence,
} from "./recovery-support.js";

const check = (id: string): Block => ({ tool: "shell", id, input: { argv: [CHECK] } });
const effectOf = (e: EventEnvelope | undefined) =>
  (e?.scope as { effect?: number } | undefined)?.effect;
const of = (events: readonly EventEnvelope[], kind: string, effect: number | undefined) =>
  ofKind(events, kind).filter((e) => effectOf(e) === effect);
const intents = (events: readonly EventEnvelope[], tool: string) =>
  ofKind(events, "effects.effect.intended").filter(
    (e) => (e.payload as { tool: { id: string } }).tool.id === tool,
  );

/** A `shell` call in doubt at its takeover under `fence`, then the model's repeat of it on the resume. */
async function repeated(label: string, n: number, fence: typeof recordingFence) {
  const s = await crashedAt(label, n, [[check("toolu_1")]], settleOf("shell"), {
    backend: { fence },
  });
  const r = await resumedBy(s, [[check("toolu_2")]]);
  const [first, repeat] = intents(r.events, "shell");
  const decision = of(r.events, "authority.decision.recorded", effectOf(repeat))[0];
  return {
    r,
    first,
    repeat,
    decision,
    settle: of(r.events, "effects.effect.settled", effectOf(first)),
  };
}

describe("the stand-in fence's read-back and the repeat (T94n.3 deliverable 6)", () => {
  it("reads the recording form's fence record back, surfaces the call unknown with it, and asks before its irreversible repeat", async () => {
    const { r, first, repeat, decision, settle } = await repeated(
      "fence-recorded",
      34,
      recordingFence,
    );
    const [resumed] = ofKind(r.events, "ledger.run.resumed");
    const [fence] = ofKind(r.events, "sandbox.fence.applied");
    expect(fence?.seq).toBeGreaterThan(resumed?.seq ?? Infinity);
    expect(settle.map((e) => (e.payload as { outcome: unknown }).outcome)).toMatchObject([
      { kind: "unknown", reason: "in_doubt" },
    ]);
    expect(settle[0]?.causes).toContainEqual(expect.objectContaining({ seq: fence?.seq }));
    expect(repeat?.payload).toMatchObject({ repeatOf: effectOf(first) });
    expect(decision?.payload).toMatchObject({ verdict: "ask" });
    expect(ofKind(r.events, "authority.approval.resolved")[0]?.payload).toMatchObject({
      resolution: "system-denied",
    });
    expect(of(r.events, "effects.effect.dispatched", effectOf(repeat))).toEqual([]);
  });

  it("reads stop_evidence_unrecorded for the uncommitted form, and denies the unfenced repeat with no command", async () => {
    const { r, repeat, decision, settle } = await repeated(
      "fence-uncommitted",
      35,
      uncommittedFence,
    );
    expect(ofKind(r.events, "sandbox.fence.applied")).toEqual([]);
    // The proof was never appended, so recover's read-back finds none: the settle names no stop.
    expect(settle[0]?.payload).toMatchObject({ outcome: { kind: "unknown", reason: "in_doubt" } });
    expect(settle[0]?.causes.filter((c) => c.seq === 1_000_000)).toEqual([]);
    expect(decision?.payload).toMatchObject({
      verdict: "deny",
      basis: "revalidation-failed",
      code: "stop_evidence_unrecorded",
    });
    expect(of(r.events, "effects.effect.dispatched", effectOf(repeat))).toEqual([]);
  });

  it("re-executes an unfenced write under its first marker's precondition: the changed file fails its check and keeps the change", async () => {
    const write: Block = {
      tool: "write",
      id: "toolu_1",
      input: { path: "notes.txt", content: "alpha\n" },
    };
    const s = await crashedAt("unfenced-write", 36, [[write]], settleOf("write"));
    const files = s.b.files.get(s.request.placement.id);
    expect(new TextDecoder().decode(files?.get("notes.txt"))).toBe("alpha\n");
    // The file changes after the first attempt's marker, before the takeover.
    files?.set("notes.txt", new TextEncoder().encode("changed\n"));
    const r = await resumedBy(s, []);
    const [intent] = intents(r.events, "write");
    const markers = of(r.events, "effects.effect.dispatched", effectOf(intent)).map(
      (e) => (e.payload as { precondition?: unknown }).precondition,
    );
    // The re-execution's marker carries the first marker's precondition (a create's `absent` pre-image),
    // which a fresh read of the changed file could not give: T94n.2b's reader is not consulted.
    expect(markers).toHaveLength(2);
    expect(markers[0]).toMatchObject({ pre: "absent" });
    expect(markers[1]).toEqual(markers[0]);
    expect(of(r.events, "effects.effect.settled", effectOf(intent))[0]?.payload).toMatchObject({
      outcome: { kind: "tool_error", errorClass: "precondition_failed" },
    });
    expect(new TextDecoder().decode(s.b.files.get(s.request.placement.id)?.get("notes.txt"))).toBe(
      "changed\n",
    );
  });
});
