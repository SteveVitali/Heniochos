import "./loopback.js";
// T94n.1a deliverable 3 (ADR-331 decision 12; ruling 4 for T94n, point 3; D-T59-5; REQ-SEC-413
// bound for its count and its interrupt, REQ-KRN-122 for the cut; ADR-337), over T94n.1's kill
// support (`recovery-support`): each resume is a fresh composition over the same SQLite store and
// fixture backend.
// - A holder killed inside its second model call, after one settled dispatch (whose probe report a
//   resumed dispatch needs, K1:375; so no step holds unanswered proposed calls) and before the
//   group holding that call's completion, with its lease left to lapse, keeps turn 1 open. The
//   resume pushes that turn once, after its admission and before its first model request, and the
//   turn's dispatch counts its refusals under it.
// - The third same-reason refusal interrupts it through the resumed handle. An event naming it on a
//   placement not pushed for it (the exec placement, before the resume's first dispatch) interrupts
//   nothing.
// - After a recorded host stop the resume keeps no turn, and the turn it opens is pushed through
//   the observed writer before its first model request.
// No resume is stopped or killed. Hand-run mutants fail each case (the run ledger). Fake
// credentials only.
import { type EventEnvelope, ok } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import type { BrokerClientDeps, EgressBrokerHandle } from "@heniochos/egress";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { steppedClock } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { CHECK, PLACEMENT, REFUSED, ofKind, refusing } from "./composed-support.js";
import { crashedAt, evictedAfter, holding, resumedBy } from "./recovery-support.js";

const HOST = { programs: [REFUSED] };
const payloads = (events: readonly EventEnvelope[], kind: string) =>
  ofKind(events, kind).map((e) => e.payload as Record<string, unknown>);
const closes = (events: readonly EventEnvelope[]) =>
  payloads(events, "ledger.turn.closed").map((p) => [p.turn, (p.outcome as { kind: string }).kind]);
/** What a resume's broker and model client were asked, in order, and the client's interrupt. */
interface Watched {
  readonly calls: string[];
  broker?: EgressBrokerHandle;
  interrupt?: BrokerClientDeps["interrupt"];
}
/**
 * `d`, its broker's pushes and mints and each model request recorded in `seen`; `first` runs at the
 * first request.
 */
const watching =
  (seen: Watched, first?: () => void) =>
  (d: ComposedRunDeps): ComposedRunDeps => ({
    ...d,
    composition: {
      ...d.composition,
      egress: async (start, c) => {
        seen.interrupt = c.interrupt;
        const h = await d.composition.egress(start, c);
        if (h.ok) {
          seen.broker = h.value;
        }
        return h.ok
          ? ok({
              ...h.value,
              turn: (p: string, t: string) => (
                seen.calls.push(`turn ${p}:${t}`),
                h.value.turn(p, t)
              ),
              mint: (p: Parameters<typeof h.value.mint>[0]) => (
                seen.calls.push(`mint ${p.id}`),
                h.value.mint(p)
              ),
            })
          : h;
      },
      model: (q) => {
        const m = d.composition.model(q);
        return m.ok
          ? ok({
              ...m.value,
              client: {
                capabilities: (model, o) => m.value.client.capabilities(model, o),
                estimate: (r) => m.value.client.estimate(r),
                stream: (r, call, o) => {
                  if (!seen.calls.includes("request")) {
                    first?.();
                  }
                  seen.calls.push("request");
                  return m.value.client.stream(r, call, o);
                },
              },
            })
          : m;
      },
    },
  });
/**
 * The second group holding a model call's completion: turn 1 is still open, after its first
 * dispatch.
 */
const second = () => {
  let n = 0;
  return (g: readonly EventDraft[]) => holding("model.call.completed")(g) && (n += 1) === 2;
};
/**
 * Run `n`, its model proposing one granted command, killed inside its second model call before the
 * group holding its completion, its lease left to lapse, then resumed past the lease's expiry, its
 * model proposing the refusing command: the resume's events from its takeover on.
 */
async function crashedResume(label: string, n: number, seen: Watched, first?: () => void) {
  const backend = { brokerHop: true, programs: refusing(() => seen.broker) };
  const check = [{ tool: "shell", id: "toolu_0", input: { argv: [CHECK] } }];
  const s = await crashedAt(label, n, [check], second(), {
    lapse: true,
    host: HOST,
    backend,
  });
  const r = await resumedBy(s, [[{ tool: "shell", id: "toolu_1", input: { argv: [REFUSED] } }]], {
    clock: steppedClock(Date.UTC(2026, 0, 1, 12), 1000),
    host: HOST,
    deps: watching(seen, first),
  });
  expect((r.exit as { outcome?: object }).outcome).toMatchObject({ kind: "completed" });
  const since = r.events.slice(r.events.findIndex((e) => e.kind === "ledger.run.resumed"));
  return { model: `model-${s.request.run.run}`, since };
}

describe("a crashed holder's kept turn (deliverable 3; AC3)", () => {
  it("pushes the kept turn once, after the admission and before the first model request, and counts its refusals under it", async () => {
    const seen: Watched = { calls: [] };
    const { model, since } = await crashedResume("resumed-push", 77, seen);
    expect(seen.calls.slice(0, 3)).toEqual([`mint ${model}`, `turn ${model}:1`, "request"]);
    expect(seen.calls.filter((c) => c === `turn ${model}:1`)).toHaveLength(1);
    // The dispatch pushes the kept turn on the exec placement before its mint, so its refusals
    // count under it.
    const exec = seen.calls.filter((c) => c.includes(PLACEMENT));
    expect(exec.slice(0, 2)).toEqual([`turn ${PLACEMENT}:1`, `mint ${PLACEMENT}`]);
    expect(
      payloads(since, "egress.request.decided")
        .filter((p) => p.placement === PLACEMENT)
        .map((p) => p.refusals),
    ).toEqual([1, 2, 3]);
  });

  it("interrupts the kept turn through the resumed handle at its third refusal, and not for a placement not pushed for it", async () => {
    const seen: Watched = { calls: [] };
    // At the resumed first model request, the kernel holding turn 1: an event naming it on the exec
    // placement.
    const { since } = await crashedResume("resumed-binding", 78, seen, () =>
      seen.interrupt?.({ placement: PLACEMENT, turn: "1", reason: "host_not_allowed", count: 3 }),
    );
    expect(payloads(since, "kernel.interrupt.applied")).toMatchObject([{ target: "tool" }]);
    expect(closes(since)).toEqual([
      [1, "awaiting_input"],
      [2, "run_ended"],
    ]);
  });
});

describe("the turn a resume opens after a recorded host stop (deliverable 3; AC3)", () => {
  it("is pushed through the observed writer before its first model request", async () => {
    // Stopped `evicted` as its first model request is sent: the stop closes turn 1, so none is
    // kept.
    const s = await evictedAfter("resumed-opened", 79, []);
    expect(s.exit).toMatchObject({ kind: "suspended" });
    const seen: Watched = { calls: [] };
    const r = await resumedBy(s, [], { deps: watching(seen) });
    expect((r.exit as { outcome?: object }).outcome).toMatchObject({ kind: "completed" });
    const model = `model-${s.request.run.run}`;
    expect(closes(r.events)[0]).toEqual([1, "suspended"]);
    expect(seen.calls.slice(0, 3)).toEqual([`mint ${model}`, `turn ${model}:2`, "request"]);
  });
});
