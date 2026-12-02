import "./no-network.js";
// T94j.1 deliverable 2 (the coordinator's ruling 2 for T94j, point 1; ADR-318): the decider's own egress
// effect builder, exported so a recorded egress ask's effect is rebuilt from the record alone. For the
// same miss the decider's effect equals the builder's, built from the origin, the stored arguments'
// reference and their parsed value; the builder stores nothing, and the mediation constant stays
// unexported, so no composition restates it.
import type { ContentRef, JsonValue, RunRef } from "@heniochos/contracts";
import type { Decision, DecisionContext, ProposedEffect } from "@heniochos/contracts/authority";
import * as egress from "@heniochos/egress";
import { createEgressDecider, egressEffect } from "@heniochos/egress";
import { describe, expect, it } from "vitest";

const RUN = { scope: { store: "st-1", storeEpoch: 1 }, run: "run-1" } as unknown as RunRef;
const refOf = (value: JsonValue): ContentRef =>
  ({
    digest: `hmac-sha256:${String(JSON.stringify(value).length).padStart(64, "0")}`,
    byteLength: JSON.stringify(value).length,
  }) as unknown as ContentRef;

describe("the egress effect builder (AC1)", () => {
  it("gives the decider's effect for the same miss, stores nothing itself, and leaves the mediation unexported", async () => {
    const stored: JsonValue[] = [];
    const decided: ProposedEffect[] = [];
    const decider = createEgressDecider({
      point: {
        decide: async (effect: ProposedEffect) => (
          decided.push(effect),
          { verdict: "deny", reason: { code: "default_deny" } } as unknown as Decision
        ),
      } as never,
      context: () => ({ run: RUN }) as unknown as DecisionContext,
      content: async (value) => (stored.push(value), refOf(value)),
      record: async () => undefined,
    });
    const verdict = await decider.decide({
      placement: "exec-1",
      origin: 7,
      mode: "tunnel",
      host: "203.0.113.9",
      port: 8443,
      protocol: "https",
      sni: "203.0.113.9",
    } as never);
    expect(verdict).toEqual({ verdict: "deny", basis: "default_deny" });
    const [value] = stored;
    const [effect] = decided;
    expect(stored).toHaveLength(1);
    const origin = { run: RUN, ordinal: 7 } as unknown as ProposedEffect["effect"];
    const rebuilt = egressEffect(origin, refOf(value as JsonValue), value as JsonValue);
    expect(rebuilt).toEqual(effect);
    expect(stored).toHaveLength(1);
    // Only the normalized facts: the arguments name the origin's ordinal, the requirement the origin itself.
    expect(value).toEqual({
      kind: "net.connect",
      scope: {
        host: "203.0.113.9",
        port: 8443,
        protocol: "https",
        sni: "203.0.113.9",
        origin: { ordinal: 7 },
      },
    });
    expect(rebuilt.requirements).toEqual([
      {
        kind: "net.connect",
        scope: { host: "203.0.113.9", port: 8443, protocol: "https", sni: "203.0.113.9", origin },
      },
    ]);
    expect(Object.values(egress)).not.toContain(rebuilt.mediation);
    expect(Object.keys(egress).filter((k) => /mediation/iu.test(k))).toEqual([]);
  });
});
