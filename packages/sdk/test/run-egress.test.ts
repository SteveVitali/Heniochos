import "./no-network.js";
// T94j.1 deliverable 1 (REQ-SEC-421; ADR-318): the run's decider answers the broker only once the miss's
// decision has committed on the run's writer, inside the broker's deadline: its verdict waits on the
// record's append, so a decider that answered first would let a 403 precede its decision.
import type { ContentRef, RunRef } from "@heniochos/contracts";
import type { Decision, DecisionContext } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import { foldPresented, modelRouteStandIn, runEgress } from "../src/defaults/run-egress.js";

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

// T94n.4 (deliverable 2; ADR-346): a resume folds no proposing step from a credential consult's ask,
// whose decision's kinds hold no `net.connect`, nor from a decision with no effect scope (a weakening
// refusal's): only a `net.connect` egress ask is rebuilt.
describe("the resume fold's pass-by (T94n.4)", () => {
  it("rebuilds a net.connect egress ask and passes by a credential consult's ask and an unscoped decision", async () => {
    const value = { kind: "net.connect", scope: { host: "127.0.0.1", port: 9, protocol: "http" } };
    const preview = { digest: `hmac-sha256:${"2".repeat(64)}` } as unknown as ContentRef;
    const decided = (ordinal: number | undefined, payload: object) => ({
      kind: "authority.decision.recorded",
      scope: ordinal === undefined ? {} : { effect: ordinal },
      payload,
    });
    const asked = (ordinal: number) => ({
      kind: "authority.approval.requested",
      scope: { effect: ordinal },
      payload: { effect: { ordinal }, preview },
    });
    const events = [
      decided(1, { origin: "egress", kinds: ["net.connect", "secret.use"] }),
      asked(1),
      decided(undefined, { subject: "weakening", verdict: "deny" }),
      decided(2, { origin: "egress", kinds: ["secret.use"] }),
      asked(2),
    ];
    const reader = {
      async *events() {
        yield* events;
      },
      content: async () => ({ bytes: new TextEncoder().encode(JSON.stringify(value)) }),
    };
    const folded = await foldPresented(reader as never, RUN, undefined);
    expect([...folded.keys()]).toEqual([1]);
    expect(folded.get(1)?.origin).toBe("egress");
  });
});

// T94n.4 worker ruling 1, point 5 (ADR-346): the model route's listed interim stand-in, removed by
// T94n.4b. A credential consult with no origin is permitted only for the model placement's route
// binding; any other binding is denied, and nothing is decided, recorded or minted.
describe("the model route's interim stand-in (T94n.4)", () => {
  it("permits a no-origin credential consult for the model placement's binding only, recording nothing", async () => {
    const appended: unknown[] = [];
    const egress = runEgress({
      run: RUN,
      point: { decide: () => Promise.reject(new RangeError("never decided")) } as never,
      drafts: () => [],
      context: () => ({ run: RUN }) as unknown as DecisionContext,
      content: () => Promise.reject(new RangeError("never stored")),
      writer: () => ({ append: async (d: unknown) => void appended.push(d) }) as never,
      reader: { events: () => [][Symbol.iterator]() } as never,
      channel: () => false,
      revalidator: () => undefined,
      issue: async () => undefined,
      push: async () => undefined,
      wake: async () => undefined,
      // The loaded route's own binding: the model placement's, or the exec placement's tool key.
      binding: (facts) => (facts.placement === "model-1" ? "b-model" : "b-tool"),
      use: {
        secretUse: () => undefined,
        check: async () => ({ verdict: "deny" }),
        request: modelRouteStandIn(() => "b-model"),
      },
    });
    const consult = (placement: string, binding: string) =>
      egress.decider.decide({
        placement,
        mode: "route",
        host: "127.0.0.1",
        port: 9,
        protocol: "http",
        credential: { binding, request: `sha256:${"3".repeat(64)}` },
      });
    expect(await consult("model-1", "b-model")).toEqual({ verdict: "permit", binding: "b-model" });
    expect(await consult("exec-1", "b-tool")).toEqual({ verdict: "deny", basis: "default_deny" });
    expect(appended).toEqual([]);
  });
});
