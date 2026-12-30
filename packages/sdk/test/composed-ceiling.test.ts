import "./loopback.js";
// FIX.21 AC1 and AC2 (ADR-457; REQ-KRN-129, REQ-POS-200): the end of a run whose broker refuses a model call
// because no lease could be sized for it, over the real SQLite store and the real sidecar child, the model's
// requests crossing its broker to a loopback stub (T94m's fixture):
// - a token and a cost ceiling each end the run on that ceiling, at the call the lease could not cover;
// - a covered call held at the stub while the broker's background ask finds the next lease short keeps its
//   own end: a cancel's, a host stop's, and a provider error's.
// Hand-run mutants fail each case (FIX.21's run ledger). Fake credentials only.
import { requestCommitter } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import { eventsOf, ofKind } from "./composed-support.js";
import {
  accountOf,
  enveloped,
  estimateOf,
  leaseWorld,
  modelStub,
  startLeased,
} from "./lease-support.js";
import { until as turns } from "./live-support.js";

// A read of `long.txt` grows the next request past twice the first, about a token a character.
const backend = { files: { "notes.txt": "hello", "long.txt": "n".repeat(5_200) } };
const read = (id: string, path: string) => [{ tool: "read", id, input: { path } }];
const usd = (coefficient: string, scale: number) => ({ coefficient, scale });

describe("the ceiling a refused call's lease fell short of (AC1)", () => {
  // Each ceiling is about eleven times the mean of the two calls' estimates: a tenth covers the first alone.
  it.each([
    [81, "total_tokens", 73_000, undefined],
    // One served call, 3 tokens in and 2 out; the refused call's own cost is unpriced.
    [82, "cost_usd", usd("7", 2), usd("7", 6)],
  ])(
    "%i: ends the run on its %s ceiling at the call no lease could cover: nothing of it forwarded, its refusal recorded, no call after it, and no reservation left open",
    async (n, dimension, limit, priced) => {
      const w = await leaseWorld("ceiling");
      const s = await modelStub([read("toolu_1", "long.txt"), read("toolu_2", "notes.txt")]);
      const definition = enveloped({ budget: { [dimension]: limit } });
      const r = await startLeased(w, n, s, { backend, definition });
      const { outcome } = await r.exit();
      const events = await eventsOf(w.k, r.run);
      const charged = ofKind(events, "budget.usage.consumed").map(
        (e) => (e.payload as { charged: { total_tokens: number } }).charged.total_tokens,
      );
      expect(outcome).toMatchObject({
        kind: "budget_exhausted",
        dimension,
        limit,
        observed: priced ?? charged.reduce((a, b) => a + b, 0),
        cause: "subject",
      });
      expect(w.answers.map((a) => [a.status, a.refusal])).toEqual([
        [200, null],
        [403, "budget_exhausted"],
      ]);
      expect([s.bodies.length, ofKind(events, "model.call.requested").length]).toEqual([1, 2]);
      const decided = ofKind(events, "egress.request.decided").map((e) => e.payload);
      expect(decided).toMatchObject([
        { verdict: "permit" },
        { verdict: "deny", basis: "budget_exhausted" },
      ]);
      const { state, open } = await accountOf(w.k, r.run);
      expect([charged.length, state.reserved, open]).toEqual([2, {}, []]);
    },
  );
});

describe("a forwarded call while the next lease is short (AC2; ADR-330)", () => {
  const TURNS = [
    read("toolu_1", "notes.txt"),
    read("toolu_2", "long.txt"),
    read("toolu_3", "notes.txt"),
  ];
  /** Each call's estimated total tokens, read from the same script under the default envelope. */
  const estimates = async () => {
    const s = await modelStub(TURNS);
    const r = await startLeased(await leaseWorld("ceiling-loose"), 83, s, { backend });
    await r.exit();
    return s.bodies.map((b) => Number(estimateOf(b)?.total_tokens));
  };
  /**
   * The run held inside its third call: covered by the lease the second call's background ask was granted,
   * while its own background ask found the next lease short. `answer` lets the stub answer it.
   */
  async function held(n: number) {
    const [, second = 0, third = 0] = await estimates();
    const w = await leaseWorld("ceiling-held");
    const s = await modelStub(TURNS);
    const asked: string[] = [];
    let answer: (status?: number) => void = () => undefined;
    const answered = new Promise<number | undefined>((resolve) => (answer = resolve));
    // Each call waits for its ask, so a lease granted in the background is there for the next.
    s.before = async (call) => {
      await turns(() => asked.length >= call);
      return call === 3 ? answered : undefined;
    };
    const r = await startLeased(w, n, s, {
      backend,
      // Between the third call's ten times, which its lease needs, and eleven, which the next one needs.
      definition: enveloped({
        budget: { total_tokens: 10 * third + second + Math.floor((third - second) / 2) },
      }),
      build: { commit: requestCommitter(new Uint8Array(32).fill(0x2e), 1) },
      edit: (request, d) => {
        const { egress } = d.composition;
        const port: typeof egress = (start, deps) => {
          const renew = async (placement: string) => {
            const lease = (await deps.renew?.(placement)) ?? null;
            asked.push(lease === null ? "short" : "granted");
            return lease;
          };
          // The deps bind their decider late, so they are kept as the prototype and never spread.
          return egress(start, Object.create(deps, { renew: { value: renew } }) as typeof deps);
        };
        return [request, { ...d, composition: { ...d.composition, egress: port } }];
      },
    });
    await turns(() => s.bodies.length === 3 && asked.length === 3);
    expect(asked).toEqual(["granted", "granted", "short"]);
    const { open } = await accountOf(w.k, r.run);
    expect(open.filter((e) => e.reservation.startsWith("lease-"))).toMatchObject([
      { cause: "dispatched" },
    ]);
    return { w, s, r, answer };
  }

  it.each([
    [84, "a cancel", { kind: "ended", outcome: { kind: "cancelled", by: "principal" } }],
    [85, "a host stop", { kind: "suspended", stop: "host_shutdown" }],
  ])("%i: keeps the end %s gives it, the cut call charged at its bound", async (n, by, end) => {
    const { w, s, r } = await held(n);
    const { handle } = r.started.run;
    await (by === "a cancel"
      ? handle.cancel("stop it", "principal")
      : handle.stop("host_shutdown"));
    expect(await r.exit()).toMatchObject(end);
    expect([w.answers.length, s.bodies.length]).toEqual([2, 3]);
    const events = await eventsOf(w.k, r.run);
    expect(ofKind(events, "budget.usage.consumed").at(-1)?.payload).toMatchObject({
      basis: { cost_usd: "unpriced" },
    });
  });

  it("keeps a provider error's end, unpriced", async () => {
    const { w, s, r, answer } = await held(86);
    answer(500);
    expect(await r.exit()).toMatchObject({
      kind: "ended",
      outcome: { kind: "failed", reason: "budget_unpriced", cause: "policy" },
    });
    expect(w.answers.map((a) => [a.status, a.refusal])).toEqual([
      [200, null],
      [200, null],
      [500, null],
    ]);
    expect(s.bodies).toHaveLength(3);
  });
});
