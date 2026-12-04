import "./no-network.js";
// T94n deliverable 3, T94f's mutants list, "a hand-over that skips the route fails the minted-base case"
// (ADR-335; T94f's deliverable 3, "The hand-over"; ADR-305 decision 11). A run evicted at its first model
// request is resumed by a fresh composition: the hand-over's admission builds the model route over the
// restarted broker's minted credentials, so the resumed run's first model call is sent to that broker's
// own minted base, never the start's, and the run completes.
import { MODEL_ROUTE } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { Composed } from "./composed-support.js";
import { evictedAfter, resumedBy } from "./recovery-support.js";

const baseOf = (k: Composed) =>
  k.minted.find((m) => m.routes[MODEL_ROUTE])?.routes[MODEL_ROUTE]?.baseUrl;

describe("the resumed run's model route (AC3)", () => {
  it("sends the resumed run's first model call to the restarted broker's minted base", async () => {
    const s = await evictedAfter("resumed-route", 80, []);
    expect(s.exit).toMatchObject({ kind: "suspended" });
    const start = baseOf(s.k);
    const r = await resumedBy(s, []);
    expect(r.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const base = baseOf(r.k);
    expect([typeof start, typeof base]).toEqual(["string", "string"]);
    expect(base).not.toBe(start);
    expect(r.k.sent[0]).toBe(`${String(base)}/v1/messages`);
  });
});
