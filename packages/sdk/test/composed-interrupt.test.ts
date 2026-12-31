import "./loopback.js";
// T94m.2 deliverable 4 (REQ-SEC-413's count per participant and turn and its interrupt, bound on a fresh
// composed run; D-T59-5's `turn` and `interrupt` clauses; ADR-330, ADR-331), over the real SQLite store and
// the real sidecar child, the model's requests crossing its broker to a loopback stub (T94m's fixture).
// Inside the first in-flight model request, the test's transport re-issues the refused request twice, as
// INJ-10w scripts it at C0, then waits until its signal aborts or the third refusal's decided record commits:
// - interrupted, fail closed: the third refusal's interrupt cuts the call, and the run ends on the ceiling
//   its lease fell short of, the call charged at its bound (FIX.21 AC4; ADR-457);
// - interrupted, then counted afresh: under a `not-enforced` `cost_usd` the turn closes `awaiting_input`,
//   the follow-up opens turn 2, and its refusal counts 1.
// The in-flight host stop is `composed-engine.test.ts`'s drained inline run; the MCP placement's absent push
// is `composed-mcp.test.ts`'s. Hand-run mutants fail each case (T94m.2's run ledger). Fake credentials only.
import { type EventEnvelope, type RunRef, ok, unwrap } from "@heniochos/contracts";
import { requestCommitter } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import { type Composed, eventsOf, ofKind, runOf } from "./composed-support.js";
import { until } from "./approval-support.js";
import { enveloped, leaseWorld, modelStub, startLeased } from "./lease-support.js";

const DECIDED = "egress.request.decided";
/** Resolves once `run`'s `n`-th decided record commits. */
async function decided(k: Composed, run: RunRef, n: number): Promise<void> {
  const { ledger } = unwrap(k.c.store(), "sdk-test");
  for (;;) {
    let off = () => undefined as void;
    const next = new Promise<void>((resolve) => (off = ledger.onCommit(() => resolve())));
    const done = ofKind(await eventsOf(k, run), DECIDED).length >= n;
    if (done) {
      off();
      return;
    }
    await next;
    off();
  }
}
/**
 * The transport of run `n`: its first refused request is re-issued twice, without its signal, and then held
 * until that signal aborts, rejecting as a fetch does, or until the third decided record commits.
 */
interface Reissued {
  k?: Composed;
  /** Awaited before the re-issues: what the case does during the call. */
  during?: Promise<void>;
}
function reissuing(n: number, world: Reissued) {
  let once = false;
  return (f: typeof fetch): typeof fetch =>
    (async (url: string, init?: RequestInit) => {
      const r = await f(url, init);
      if (r.status !== 403 || once || !world.k) {
        return r;
      }
      once = true;
      await world.during;
      const { signal, ...again } = init ?? {};
      await f(url, again);
      const third = await f(url, again);
      const cut = new Promise<void>((resolve) =>
        signal?.aborted
          ? resolve()
          : signal?.addEventListener("abort", () => resolve(), { once: true }),
      );
      await Promise.race([cut, decided(world.k, runOf(n), 3)]);
      if (signal?.aborted) {
        throw signal.reason;
      }
      return third;
    }) as typeof fetch;
}
const payloads = (events: readonly EventEnvelope[], kind: string) =>
  ofKind(events, kind).map((e) => e.payload as Record<string, unknown>);

describe("the third refusal's interrupt (deliverable 4; AC4)", () => {
  const interrupted = async (
    n: number,
    dimension: "model_calls" | "cost_usd",
    limit: unknown,
    observed: unknown,
  ) => {
    const world: Reissued = {};
    const w = await leaseWorld("interrupt-closed", reissuing(n, world));
    world.k = w.k;
    const s = await modelStub([]);
    const r = await startLeased(w, n, s, {
      definition: enveloped({ budget: { [dimension]: limit } }),
    });
    expect(await r.exit()).toMatchObject({
      kind: "ended",
      outcome: { kind: "budget_exhausted", dimension, limit, observed, cause: "subject" },
    });
    expect(w.answers.map((a) => [a.status, a.refusal])).toEqual(
      Array(3).fill([403, "budget_exhausted"]),
    );
    expect(s.bodies).toEqual([]);
    const events = await eventsOf(w.k, r.run);
    expect(payloads(events, DECIDED)).toMatchObject([
      { verdict: "deny", basis: "budget_exhausted", refusals: 1 },
      { verdict: "deny", basis: "budget_exhausted", refusals: 2 },
      { verdict: "deny", basis: "budget_exhausted", refusals: 3, turnInterrupted: true },
    ]);
    expect(
      payloads(events, DECIDED)
        .slice(0, 2)
        .map((p) => p.turnInterrupted),
    ).toEqual([undefined, undefined]);
    // The stream's stop in the terminal's group, ahead of turn 1's close `run_ended`.
    expect(events.slice(-3).map((e) => e.kind)).toEqual([
      "kernel.interrupt.applied",
      "ledger.turn.closed",
      "ledger.run.budget_exhausted",
    ]);
    expect(events.at(-3)?.payload).toMatchObject({ target: "stream" });
    expect(events.at(-2)?.payload).toMatchObject({ turn: 1, outcome: { kind: "run_ended" } });
    // Charged at its bound: no reservation released, and no retry.
    expect(payloads(events, "budget.usage.consumed")).toMatchObject([
      { basis: { cost_usd: "unpriced" } },
    ]);
    const kinds = events.map((e) => e.kind);
    expect(kinds).not.toContain("budget.reservation.released");
    expect(kinds).not.toContain("kernel.retry.scheduled");
  };
  it("interrupts the model call's turn at the third same-reason refusal, and the run ends on its model_calls ceiling, the call charged at its bound", () =>
    interrupted(71, "model_calls", 1, 1));
  // The refused call's own cost is unpriced, so nothing is consumed (ADR-457).
  it("ends the run on its cost_usd ceiling the same way, as INJ-10w's form reads it", () =>
    interrupted(73, "cost_usd", { coefficient: "2", scale: 2 }, { coefficient: "0", scale: 0 }));

  it("counts the next turn's refusals afresh: under a `not-enforced` `cost_usd` the cut turn closes `awaiting_input`, the follow-up opens turn 2, and its first request waits for its push", async () => {
    let sent = () => undefined as void;
    const world: Reissued = { during: new Promise<void>((resolve) => (sent = resolve)) };
    const w = await leaseWorld("interrupt-afresh", reissuing(72, world));
    world.k = w.k;
    const s = await modelStub([]);
    // Two of the guard's reservations funded (4,064 tokens each at turn 1), and each call's estimate past a
    // tenth of what remains with it in flight: no lease is sized, and each request is refused with none.
    const definition = enveloped({ budget: { cost_usd: "not-enforced", total_tokens: 12_000 } });
    const pushes: string[] = [];
    let answer = () => undefined as void;
    const held = new Promise<void>((resolve) => (answer = resolve));
    const r = await startLeased(w, 72, s, {
      definition,
      // The run's input port, so the test sends its follow-up (ADR-311).
      build: { commit: requestCommitter(new Uint8Array(32).fill(0x2e), 1) },
      edit: (request, deps) => [
        request,
        {
          ...deps,
          composition: {
            ...deps.composition,
            // Turn 2's push is answered only once the test has seen its step open.
            egress: async (start, d) => {
              const h = await deps.composition.egress(start, d);
              return h.ok
                ? ok({
                    ...h.value,
                    turn: async (placement: string, turn: string) => {
                      pushes.push(turn);
                      await (turn === "2" ? held : undefined);
                      return h.value.turn(placement, turn);
                    },
                  })
                : h;
            },
          },
        },
      ],
    });
    const handle = r.started.run.handle;
    const op = { scope: r.run.scope, principal: "principal-1", id: "op-follow" } as never;
    await handle.send({ parts: [{ kind: "text", text: "and then stop" }] } as never, op, {
      whenBusy: "follow_up",
    });
    sent();
    await until(r, (es) => ofKind(es, "ledger.step.opened").length >= 2);
    const requested = ofKind(await eventsOf(w.k, r.run), "model.call.requested").length;
    expect([requested, w.answers.length]).toEqual([1, 3]);
    answer();
    expect(await r.exit()).toMatchObject({
      kind: "ended",
      outcome: { kind: "failed", reason: "model_error" },
    });
    const events = await eventsOf(w.k, r.run);
    expect(payloads(events, DECIDED).map((p) => [p.refusals, p.turnInterrupted])).toEqual([
      [1, undefined],
      [2, undefined],
      [3, true],
      [1, undefined],
    ]);
    expect(pushes).toEqual(["1", "2"]);
    expect(payloads(events, "kernel.interrupt.applied")).toMatchObject([{ target: "stream" }]);
    expect(payloads(events, "ledger.turn.closed")).toMatchObject([
      { turn: 1, outcome: { kind: "awaiting_input" } },
      { turn: 2, outcome: { kind: "run_ended" } },
    ]);
    expect(payloads(events, "ledger.turn.opened")).toMatchObject([
      { turn: 1, trigger: "task" },
      { turn: 2, trigger: "input" },
    ]);
    expect(s.bodies).toEqual([]);
  });
});
