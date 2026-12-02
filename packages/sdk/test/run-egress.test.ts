import "./no-network.js";
// T94j.1 deliverable 1 (REQ-SEC-421; ADR-318): the run's decider answers the broker only once the miss's
// decision has committed on the run's writer, inside the broker's deadline: its verdict waits on the
// record's append, so a decider that answered first would let a 403 precede its decision.
import type { ContentRef, RunRef } from "@heniochos/contracts";
import type { Decision, DecisionContext } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import { runEgress } from "../src/defaults/run-egress.js";

const RUN = { scope: { store: "st-1", storeEpoch: 0 }, run: "run-1" } as unknown as RunRef;
const turns = async (n: number) => {
  for (let i = 0; i < n; i += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
};

describe("the run's decider (AC1)", () => {
  it("answers the verdict only after its decision's record commits, scoped to the origin's ordinal", async () => {
    let release = () => undefined as void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const appended: EventDraft[][] = [];
    const deny = { verdict: "deny", reason: { code: "default_deny" } } as unknown as Decision;
    const egress = runEgress({
      run: RUN,
      point: { decide: async () => deny } as never,
      drafts: () => [{ kind: "authority.decision.recorded", payload: {} } as unknown as EventDraft],
      context: () => ({ run: RUN }) as unknown as DecisionContext,
      content: async () => ({ digest: `hmac-sha256:${"1".repeat(64)}` }) as unknown as ContentRef,
      writer: () =>
        ({
          append: async (drafts: readonly EventDraft[]) => {
            await held;
            appended.push([...drafts]);
          },
        }) as never,
      // The record path reads nothing; a resolution is never read here.
      reader: { events: () => [][Symbol.iterator]() } as never,
      channel: () => true,
      revalidator: () => undefined,
      issue: async () => undefined,
      push: async () => undefined,
      wake: async () => undefined,
      binding: () => undefined,
    });
    let answered = false;
    const verdict = egress.decider
      .decide({
        placement: "exec-1",
        origin: 4,
        mode: "tunnel",
        host: "127.0.0.1",
        port: 9,
        protocol: "https",
      } as never)
      .then((v) => ((answered = true), v));
    await turns(20);
    expect([answered, appended]).toEqual([false, []]);
    release();
    expect(await verdict).toEqual({ verdict: "deny", basis: "default_deny" });
    expect(appended.map((g) => g.map((d) => (d.scope as { effect?: number }).effect))).toEqual([
      [4],
    ]);
  });
});
