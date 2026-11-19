import "./no-network.js";
import { steppedClock } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  DEFINITION,
  POLICY,
  type Rig,
  kinds,
  okOutcome,
  plane,
  rig,
  runKernel,
  withBudget,
} from "./support.js";

const tools = () => plane((tool) => okOutcome(tool, "fixture"));
/** What a run decided and recorded, without the model's own events. */
const decisions = (r: Rig) => ({
  directives: r.strategy.decided,
  events: r.ledger.log.filter((e) => !e.kind.startsWith("model.")).map((e) => [e.kind, e.payload]),
});

describe("determinism (REQ-KRN-102; AC6)", () => {
  it.each([
    ["an answered run with a retry and a tool turn", POLICY],
    ["a run its step ceiling ends", withBudget({ steps: 2 })],
  ])(
    "replays %s, with each model call served from the record, to the same decisions and records",
    async (_name, policy) => {
      const script = [
        { error: "overloaded" as const },
        { calls: ["read", "grep"] },
        { text: "done" },
      ];
      const first = await rig(script, { tools: tools() }, policy);
      const recorded = await runKernel(first, { ...DEFINITION, envelope: policy });
      // The replay serves every call from the first run's record, under another clock: only the model is stochastic.
      const replay = await rig(
        [],
        { tools: tools(), clock: steppedClock(10_000, 7) },
        policy,
        first.model.recorded,
      );
      const replayed = await runKernel(replay, { ...DEFINITION, envelope: policy });
      expect(replayed.exit).toEqual(recorded.exit);
      expect(decisions(replay)).toEqual(decisions(first));
      expect(kinds(replay)).toEqual(kinds(first));
      expect(replay.model.requests).toEqual(first.model.requests);
    },
  );
});
