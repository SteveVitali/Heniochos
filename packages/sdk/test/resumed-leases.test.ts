import "./no-network.js";
// T94n.9a AC1 (REQ-SEC-413, REQ-OBS-319 bound; ADR-364): a resume's restart settles an earlier child's lease
// reservations, over stand-in frames that answer every `close` `lease_unknown`, as a restarted child does,
// and a stand-in meter that records each step. Seven open reservations in two legs, since the account has
// one run head: (b) alone with nothing accounted, the others under a committed accounted head.
// - (a) a model lease's, recorded on the model placement: released on the head;
// - (b) a model lease's with nothing accounted, (c) an `exec` lease's and (d) an unrecorded `lease-` one:
//   each held `lost-receipt`, then reconciled whole, nothing unused;
// - (g) a model lease's already held: reconciled whole, with no `settle`;
// - (e) a disclosure's and (f) the guard's: no step.
// A reconcile the meter refuses answers `budget_unavailable`, and no renewal is answered after it.
// Source mutants X1, K2, U2, U1, D2 and R2 each fail a leg (the run ledger).
import { type RunRef, err, refusal } from "@heniochos/contracts";
import type { AccountVector } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import { type RecordedLease, leaseReservation, runLeases } from "../src/defaults/run-leases.js";
import { runOf } from "./composed-support.js";

const AMOUNT: AccountVector = { model_calls: "1", input_tokens: "900" };
const NOTHING: AccountVector = { model_calls: "0", input_tokens: "0" };
const HEAD = { kind: "committed", seq: 7, hash: "sha256:ab" } as const;
const run = runOf(30);
/** Each step the meter took on a reservation, in order: its kind, then what it was given. */
type Step = readonly [string, Record<string, unknown>];

/** A stand-in meter over `open` reservations, its run head `head`; `refuse` names a step kind it refuses. */
function standIn(
  open: Record<string, "dispatched" | "outcome-unknown">,
  head?: typeof HEAD,
  refuse?: string,
) {
  const state = new Map(Object.entries(open));
  const steps = new Map<string, Step[]>();
  let revision = 1;
  const step = (kind: string, r: { reservation: string } & Record<string, unknown>) => {
    steps.set(r.reservation, [...(steps.get(r.reservation) ?? []), [kind, r]]);
    if (kind === refuse) {
      return { kind: "refused", reason: { code: "amount_invalid" } };
    }
    revision += 1;
    if (kind === "settle" && state.get(r.reservation) === "outcome-unknown") {
      return { kind: "refused", reason: { code: "reservation_held" } };
    }
    if (kind === "hold") {
      state.set(r.reservation, "outcome-unknown");
    } else {
      state.delete(r.reservation);
    }
    return { kind: "accepted" };
  };
  const meter = {
    view: async () => ({
      revision,
      cursors: head ? [{ stream: { kind: "run", ref: run }, head }] : [],
    }),
    exposure: async () => ({
      exposures: [...state].map(([reservation, cause]) => ({
        reservation,
        amount: AMOUNT,
        cause,
        evidence: [],
      })),
    }),
    settle: async (r: never) => step("settle", r),
    hold: async (r: never) => step("hold", r),
    reconcile: async (r: never) => step("reconcile", r),
  };
  return { meter, steps };
}
/** The run's leases over `meter`, its recorded leases `recorded`; the child it restarts with granted none. */
function restarted(meter: object, recorded: readonly RecordedLease[]) {
  const closed: string[] = [];
  const leases = runLeases({
    run,
    model: "model",
    exec: "exec",
    holds: () => true,
    flush: async () => undefined,
    recorded,
    frames: {
      inputs: async () => undefined,
      estimated: () => ({ model_calls: "1" }),
      grant: async () => err(refusal("lease_unfunded", "a stand-in grants nothing")),
      close: async (lease) => (
        closed.push(lease),
        err(refusal("lease_unknown", "a restarted child granted no earlier lease"))
      ),
      stop: () => undefined,
    },
  });
  const account = { scope: run.scope, id: `acct-${run.run}` };
  const renew = async ({ route }: { route: string }) => route;
  leases.bind({ budget: { meter, account, renew } as never, principal: "p", inputs: {} as never });
  return { leases, closed };
}
const lease = (id: string, of: RunRef = run) => leaseReservation(id, of);
const held = ["hold", expect.objectContaining({ cause: "lost-receipt" })] as const;
const whole = [
  "reconcile",
  expect.objectContaining({ consumed: AMOUNT, unused: NOTHING }),
] as const;

describe("a resume's restart settles an earlier child's leases (AC1)", () => {
  it("releases a recorded model lease on the accounted head and consumes every other lease whole, leaving the rest alone", async () => {
    const [a, c, d, g] = [lease("la"), lease("lc"), lease("ld"), lease("lg")];
    const [e, f] = ["disclosure-dec-1", "guard~0123456789abcdef~att-1"];
    const recorded = [
      { lease: "la", placement: "model" },
      { lease: "lc", placement: "exec" },
      { lease: "lg", placement: "model" },
    ];
    // One account: (a), (c), (d), (e), (f) and (g) together under the committed head.
    const both = standIn(
      {
        [a]: "dispatched",
        [c]: "dispatched",
        [d]: "dispatched",
        [e]: "dispatched",
        [f]: "dispatched",
        [g]: "outcome-unknown",
      },
      HEAD,
    );
    const r = restarted(both.meter, recorded);
    expect(await r.leases.restart()).toEqual({ ok: true, value: undefined });
    const proof = [{ stream: { kind: "run", ref: run }, seq: HEAD.seq, hash: HEAD.hash }];
    expect(Object.fromEntries(both.steps)).toEqual({
      [a]: [["settle", expect.objectContaining({ proof })]],
      [c]: [held, whole],
      [d]: [held, whole],
      [g]: [whole],
    });
    // The restarted child was never asked, and renewals are answered again.
    expect([r.closed, await r.leases.renew("model")]).toEqual([[], "model"]);

    // (b) alone, with nothing accounted: held, then consumed whole.
    const b = lease("lb");
    const alone = standIn({ [b]: "dispatched" });
    const rb = restarted(alone.meter, [{ lease: "lb", placement: "model" }]);
    expect(await rb.leases.restart()).toEqual({ ok: true, value: undefined });
    expect(Object.fromEntries(alone.steps)).toEqual({ [b]: [held, whole] });
  });

  it("refuses budget_unavailable when the meter refuses a step, and answers no renewal after", async () => {
    const c = lease("lc");
    const { meter, steps } = standIn({ [c]: "dispatched" }, HEAD, "reconcile");
    const r = restarted(meter, [{ lease: "lc", placement: "exec" }]);
    expect(await r.leases.renew("model")).toBe("model");
    const refused = await r.leases.restart();
    expect(refused).toMatchObject({
      ok: false,
      error: { code: "budget_unavailable", path: ["budget", "leases"] },
    });
    expect([steps.get(c)?.map(([kind]) => kind), await r.leases.renew("model")]).toEqual([
      ["hold", "reconcile"],
      null,
    ]);
  });
});
