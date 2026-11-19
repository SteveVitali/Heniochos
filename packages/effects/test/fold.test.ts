// T37 AC5: the effect-state fold over every C0 kind sequence, from committed facts only; an effect
// with no committed settle reads `unknown`, whatever the state it is in.
import type { RunRef } from "@heniochos/contracts";
import { type EffectTable, foldEvent, stateOf, viewOf } from "@heniochos/effects";
import { describe, expect, it } from "vitest";

const RUN = {
  scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 },
  run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a62",
} as RunRef;
const ev = (kind: string, payload: object = {}) => ({ kind, scope: { effect: 1 }, payload });
const INTENT = ev("effects.effect.intended", {
  correlationId: "e1",
  tool: { id: "acme-send", version: "1.0.0" },
});
const ASK = ev("authority.approval.requested");
const MARKER = ev("effects.effect.dispatched", { attempt: 1, fence: 1 });
const settled = (kind: string) =>
  ev("effects.effect.settled", {
    correlationId: "e1",
    outcome: { kind, tool: "acme-send" },
    mediation: "mediated",
  });
const resolved = (resolution: string) =>
  ev("effects.effect.resolved", { correlationId: "e1", resolution, by: "probe" });

describe("the effect-state fold (AC5)", () => {
  const cases: [string, readonly ReturnType<typeof ev>[], boolean, string][] = [
    ["intended, permitted", [INTENT], false, "permitted"],
    ["intended, asked", [INTENT, ASK], false, "pending_approval"],
    ["marker, attempt held here", [INTENT, MARKER], true, "dispatched"],
    ["marker, attempt not held here", [INTENT, MARKER], false, "in_doubt"],
    ["denied in the decide group", [INTENT, settled("denied")], false, "settled_denied"],
    ["abandoned before a marker", [INTENT, settled("abandoned")], false, "abandoned"],
    ["settled ok", [INTENT, MARKER, settled("ok")], false, "settled"],
    ["settled unknown", [INTENT, MARKER, settled("unknown")], false, "settled_unknown"],
    [
      "resolved applied",
      [INTENT, MARKER, settled("unknown"), resolved("applied")],
      false,
      "resolved",
    ],
    [
      "listed unresolved",
      [INTENT, MARKER, settled("unknown"), resolved("unresolved")],
      false,
      "unresolved",
    ],
  ];
  for (const [name, events, live, state] of cases) {
    it(`${name} → ${state}`, () => {
      const table: EffectTable = new Map();
      for (const e of events) {
        foldEvent(table, e as never);
      }
      const r = table.get(1);
      expect(r && stateOf(r, live)).toBe(state);
      const v = r && viewOf(RUN, r, live);
      // No settle committed: the outcome is unknown, its reason the state; never a fabricated outcome.
      if (!events.some((e) => e.kind === "effects.effect.settled")) {
        expect(v?.outcome).toEqual({ kind: "unknown", tool: "acme-send", reason: state });
      } else {
        expect(v?.outcome.kind).not.toBe(undefined);
      }
      expect(v?.attempts).toBe(events.includes(MARKER) ? 1 : 0);
    });
  }

  it("ignores other kinds and events without an effect ordinal", () => {
    const table: EffectTable = new Map();
    foldEvent(table, { kind: "model.call.completed", scope: { effect: 1 }, payload: {} } as never);
    foldEvent(table, { kind: "effects.effect.intended", payload: {} } as never);
    expect(table.size).toBe(0);
  });
});
