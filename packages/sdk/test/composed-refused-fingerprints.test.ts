import "./no-network.js";
// T94n.3, observation O1 (the coordinator's amendment note of 2026-12-07 on its contract; worker ruling 4
// for T94n.2b, point 4; D-T94n.2b-1 reading (7); ADR-345). A run granted a second imported secret, the
// tool key at the stub preset's route, is stopped `evicted`; a fresh composition over the same world that
// imports only the model key resumes it. The restarted broker's `fingerprints` is refused
// `secret_unavailable`, and the resume answers that refusal with the run's broker closed. Unfixed,
// `connectRunBroker` closed the broker without first shutting the run's writer, so the broker's queued
// `egress.broker.lifecycle` group waited on a header that never commits and the close never settled:
// this case then times out at its own bound. Fake credentials only.
import { resumeComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TOOL_KEY, TOOL_KEY_NAME, stubGrants, stubPreset } from "./broker-support.js";
import { NAME, composed, depsOf, eventsOf, seamsFor } from "./composed-support.js";
import { evictedAfter } from "./recovery-support.js";

/** The drain's deadline, after every fixture clock's instant. */
const LATER = new Date(Date.UTC(2026, 0, 2)).toISOString();
/** The stub preset's port: nothing listens there, and no call reaches it. */
const NOWHERE = 9;

describe("a resume whose host lacks a granted secret (T94n.3, O1)", () => {
  it("answers the restarted broker's refused fingerprints with the run's broker closed", async () => {
    const host = { grants: stubGrants(NOWHERE) };
    const s = await evictedAfter("refused-fingerprints", 31, [], {
      env: { [TOOL_KEY_NAME]: TOOL_KEY },
      // The record states the loopback broker hop a network grant needs, as the macOS backend's does.
      backend: { brokerHop: true },
      host,
      edit: (q, d) => [{ ...q, placement: { ...q.placement, presets: [stubPreset(NOWHERE)] } }, d],
    });
    expect(s.exit).toMatchObject({ kind: "suspended" });
    const head = (await eventsOf(s.k, s.request.run)).length;
    await s.k.c.drain(LATER);
    // The resuming host imports the model key only.
    const k = await composed("refused-fingerprints", { w: s.k.w });
    const r = await resumeComposedRun(s.request, depsOf(k, seamsFor({ history: [] }), s.b, host));
    expect(r).toMatchObject({ ok: false, error: { code: "secret_unavailable" } });
    expect(k.fingerprinted.map((n) => [...n].sort())).toEqual([[NAME, TOOL_KEY_NAME].sort()]);
    // The run's broker is closed: its client answers no further call, and nothing was appended.
    const after = await k.brokers[0]?.fingerprints([]);
    expect(after).toMatchObject({ ok: false, error: { code: "egress_unavailable" } });
    expect((await eventsOf(k, s.request.run)).length).toBe(head);
  });
});
