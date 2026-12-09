import "./loopback.js";
// T94n.9a deliverable 1 (ADR-364; ADR-331 decision 13), over the real SQLite store and the real sidecar
// child: a lease-world run stopped inside its first model call, at the stub, leaves its live attempt's
// lease reservation open on its account. A fresh composition over the same world resumes it, as
// `resumedBy` does, with the replaying transport and the start's test-only `modelPolicy` and `secret`
// (worker ruling 1 for T94n.9a: `resumedBuild` forwards it as the start does, so the run's recorded
// `secret.use` at the stub binds). The hand-over settles that reservation before any recovery act: no
// committed decided record names its lease, so it is held `lost-receipt` and consumed whole (fail
// closed), before the resumed run's first guard step. The resumed turns are text only, so nothing is
// dispatched and nothing is in doubt at the takeover; each resumed model request is answered by the
// replaying transport, and the stub receives only the start's one request.
// Fake credentials only; every root is temporary.
import { unwrap } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { resumeRun } from "../src/defaults/composed-resume.js";
import { takenAccount } from "../src/defaults/run-budget.js";
import { type ApprovalRun, asking, controlledTime } from "./approval-support.js";
import {
  type Composed,
  ROUTE_PATH,
  composed,
  depsOf,
  eventsOf,
  exchange,
  seamsFor,
} from "./composed-support.js";
import { LATER } from "./engine-support.js";
import {
  accountOf,
  leaseWorld,
  leasesOf,
  modelStub,
  startLeased,
  stubModelPolicy,
} from "./lease-support.js";

interface Entry {
  readonly kind?: string | undefined;
  readonly reservation?: string;
  readonly [field: string]: unknown;
}
/** The run account's entries, each its kind, reservation and payload, from its accounting stream. */
async function entriesOf(k: Pick<Composed, "c">, run: ApprovalRun["run"]) {
  const { ledger } = unwrap(k.c.store(), "sdk-test");
  const taken = await takenAccount(
    ledger,
    run,
    "principal-1",
    "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c99",
  );
  // A hold is its own record kind (`budget.reservation.held`); every other step names its kind.
  return taken.history.map((e): Entry => {
    const p = e.payload as Entry;
    return { ...p, kind: e.kind === "budget.reservation.held" ? "hold" : p.kind };
  });
}

describe("the host-stop lease at the restart (T94n.9a AC2)", () => {
  it("settles the stopped attempt's lease at the resume's hand-over: held lost-receipt and consumed whole before the resumed run's first guard step, none left open, and the run completes", async () => {
    const w = await leaseWorld("resumed-lease");
    // The stub stays up until the case ends: `modelStub` closes it in the case's own cleanup (`later`).
    const s = await modelStub([]);
    let ready: (r: ApprovalRun) => void = () => undefined;
    const started = new Promise<ApprovalRun>((resolve) => (ready = resolve));
    // At the stub, the first model request stops the run, and the stub never answers it.
    s.before = async () => {
      (await started).started.run.handle.stop("evicted");
      await new Promise<never>(() => undefined);
    };
    const host = { secret: `127.0.0.1:${String(s.port)}` };
    const r = await startLeased(w, 25, s, { host });
    ready(r);
    const exit = await r.exit();
    // The precondition: one open lease reservation, the live attempt's, and no decided record naming a lease.
    const before = await entriesOf(w.k, r.run);
    const open = (await accountOf(w.k, r.run)).open.filter((x) =>
      x.reservation.startsWith("lease-"),
    );
    expect([exit.kind, open.length, leasesOf(await eventsOf(w.k, r.run))]).toEqual([
      "suspended",
      1,
      [],
    ]);
    const [{ reservation, amount } = { reservation: "", amount: {} }] = open;
    // `resumedBy`'s form: the start's composition drained, then a fresh one over the same world, the
    // replaying transport answering each resumed model request; with the start's routes and secret.
    await w.k.c.drain(LATER);
    const k = await composed("resumed-lease", { w: w.k.w, clock: controlledTime().clock });
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const deps = depsOf(k, seamsFor({ history: [] }), r.b, asking(k, host));
    const resumed = await resumeRun(r.request, deps, { modelPolicy: stubModelPolicy(s.port) });
    if (!resumed.ok) {
      throw new Error(JSON.stringify(resumed.error));
    }
    expect(await resumed.value.run.handle.exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed" },
    });
    // Each resumed request went to the restarted broker's loopback listener and was replayed there,
    // never dialled; the stub holds only the start's request.
    expect([
      k.sent.length > 0,
      k.sent.every((u) => new URL(u).hostname === "127.0.0.1"),
      s.bodies.length,
    ]).toEqual([true, true, 1]);
    const entries = await entriesOf(k, r.run);
    const its = entries.filter((x) => x.reservation === reservation);
    expect(its.map((x) => x.kind)).toEqual(["reserve", "hold", "reconcile"]);
    expect([its[1]?.cause, its[2]?.consumed, its[2]?.unused]).toEqual([
      "lost-receipt",
      amount,
      // The whole amount consumed, nothing unused (the record keeps no zero entry).
      {},
    ]);
    // On the account stream, the settlement precedes the resumed run's first guard step.
    const settled = entries.findIndex(
      (x, n) => n >= before.length && x.reservation === reservation,
    );
    const guarded = entries.findIndex(
      (x, n) => n >= before.length && x.reservation?.startsWith("guard~") === true,
    );
    expect([settled >= before.length, guarded > settled]).toEqual([true, true]);
    expect(
      (await accountOf(k, r.run)).open.filter((x) => x.reservation.startsWith("lease-")),
    ).toEqual([]);
    // The resumed run keeps its live meter off the public run (REQ-POS-221).
    expect("budget" in resumed.value.run).toBe(false);
  });
});
