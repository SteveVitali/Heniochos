// T42 (SD-074): the listing, advance and start-up sweep over one store's open runs, on fixture time.
// The resume is a stand-in of the injected seam that takes the run over through `Ledger.acquire`
// (T25), as T41's resumer does first; the effects suite runs the real resumer. AC4: an advance under
// another holder's lease, or one that loses the fence, appends nothing; the holder's renewal is
// unaffected. AC5: parked lineage, live, engine-bound, gate-refused and lease-expired runs are skipped
// with nothing appended; roots before children; the bound; listing with no client.
import type { RunRef } from "@heniochos/contracts";
import type { RunWriter, WaitRecord } from "@heniochos/contracts/run";
import {
  type SweepOutcome,
  type SweeperDeps,
  createSweeper,
  suspendedDraft,
} from "@heniochos/ledger";
import { describe, expect, it } from "vitest";
import {
  COUNTERS,
  PRODUCERS,
  type Rig,
  cancelledDraft,
  parkedDraft,
  rig,
} from "./fixtures/waits.fixture.js";

const input = (id: string): WaitRecord =>
  ({
    id,
    source: { kind: "input", operation: `op-${id}` },
    tier: "manual",
    ttl: { kind: "held" },
  }) as WaitRecord;
const timer = (id: string, at: string): WaitRecord =>
  ({ id, source: { kind: "timer", at }, tier: "wait", ttl: { kind: "held" } }) as WaitRecord;
/** Suspends the run at a durable boundary with `waits`, then releases its lease (a clean stop). */
async function suspend(
  w: RunWriter & { lease: { release(): Promise<void> } },
  waits: readonly WaitRecord[],
  r: Rig,
) {
  const d = suspendedDraft({ waits, counters: COUNTERS }, { clock: r.time.clock });
  if (!d.ok) {
    throw new Error(d.error.code);
  }
  await w.append([d.value]);
  await w.lease.release();
}
function sweeper(r: Rig, over: Partial<SweeperDeps> & { refuse?: Set<string> } = {}) {
  const calls: string[] = [];
  const resume = async (run: RunRef): Promise<SweepOutcome> => {
    calls.push(run.run);
    if (over.refuse?.has(run.run)) {
      return { kind: "refused", code: "resume_code_mismatch" };
    }
    const t = await r.process(9).acquire(run, PRODUCERS);
    return t.ok
      ? { kind: "resumed", writer: t.value.writer }
      : { kind: "refused", code: t.error.code };
  };
  return {
    calls,
    s: createSweeper({ ledger: r.process(8), resume, clock: r.time.clock, ...over }),
  };
}
const heads = async (r: Rig, runs: readonly RunRef[]) => Promise.all(runs.map((x) => r.head(x)));

describe("listing without a client (REQ-PLAT-316)", () => {
  it("returns every open run's standing: parked, actionable, waiting, live and unproven, appending nothing", async () => {
    const r = rig();
    const [due, waiting, parked, live, expired, crashed] = [
      await r.run(1),
      await r.run(1),
      await r.run(1),
      await r.run(2),
      await r.run(3),
      await r.run(4),
    ];
    await suspend(due as never, [timer("t", "2026-11-01T00:00:10.000Z")], r);
    await suspend(waiting as never, [input("i")], r);
    await parked.append([parkedDraft()]);
    await parked.lease.release();
    r.dead.add(4);
    r.time.advance(20_000);
    await live.lease.renew();
    r.time.advance(15_000);
    await live.lease.renew();
    const runs = [due, waiting, parked, live, expired, crashed].map((w) => w.run);
    const before = await heads(r, runs);
    const listed = await sweeper(r).s.list();
    const by = (w: RunWriter) => listed.find((x) => x.run.run === w.run.run);
    expect([
      by(due)?.standing,
      by(waiting)?.standing,
      by(parked)?.standing,
      by(live)?.standing,
      by(expired)?.standing,
      by(crashed)?.standing,
    ]).toEqual(["actionable", "waiting", "parked", "live", "unproven", "actionable"]);
    expect([by(expired)?.lease, by(crashed)?.lease, by(due)?.lease]).toEqual([
      "expired",
      "holder_dead",
      "released",
    ]);
    expect(by(parked)?.parked).toMatchObject({ seq: 3 });
    expect(by(due)?.waits.map((x) => x.state)).toEqual(["due"]);
    expect(await heads(r, runs)).toEqual(before);
    // A cancelled run is no longer open, so no listing returns it.
    const c = await r.process(5).acquire(parked.run, PRODUCERS);
    if (!c.ok) {
      throw new Error(c.error.code);
    }
    await c.value.writer.append([cancelledDraft()]);
    expect((await sweeper(r).s.list()).some((x) => x.run.run === parked.run.run)).toBe(false);
  });
});

describe("advances under the lease and fence (REQ-RUN-606)", () => {
  it("refuses an advance under another holder's lease with nothing appended, leaves its renewal alone, and lets one of two racing advances take the fence", async () => {
    const r = rig();
    const held = await r.run(1);
    const before = await r.head(held.run);
    const { s } = sweeper(r);
    expect(await s.advance(held.run)).toEqual({ skipped: "live" });
    // The stand-in resume, asked directly while the lease is held, is refused `held` by the ledger.
    expect(await r.process(9).acquire(held.run, PRODUCERS)).toMatchObject({
      ok: false,
      error: { code: "held" },
    });
    expect(await r.head(held.run)).toBe(before);
    const expiry = held.lease.expiresAt;
    r.time.advance(10_000);
    expect(await held.lease.renew()).toMatchObject({ kind: "held" });
    expect(Date.parse(held.lease.expiresAt)).toBe(Date.parse(expiry) + 10_000);
    expect(await s.advance(held.run)).toEqual({ skipped: "live" });
    // Released at a durable boundary: two advances race, one takes the fence, the other appends nothing.
    await suspend(held as never, [], r);
    const at = await r.head(held.run);
    const [a, b] = await Promise.all([s.advance(held.run), s.advance(held.run)]);
    const kinds = [a, b].map((x) => ("advanced" in x ? x.advanced.kind : x.skipped)).sort();
    expect(kinds).toEqual(["refused", "resumed"]);
    expect(await r.head(held.run)).toBe(at + 1);
    expect(
      await s.advance({ ...held.run, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4aff" } as RunRef),
    ).toEqual({ skipped: "closed" });
  });
});

describe("the start-up sweep (REQ-PLAT-315, REQ-RUN-610, REQ-ARCH-220)", () => {
  it("skips a parked run and its whole lineage until an authorized unpark, and live, engine-bound, gate-refused and lease-expired runs, with nothing appended", async () => {
    const r = rig();
    const root = await r.run(1);
    const mid = await r.run(1, root.run);
    const leaf = await r.run(1, mid.run);
    for (const w of [root, leaf]) {
      await suspend(w as never, [], r);
    }
    await mid.append([parkedDraft()]);
    await mid.lease.release();
    const bound = await r.run(1);
    const gated = await r.run(1);
    for (const w of [bound, gated]) {
      await suspend(w as never, [], r);
    }
    const expired = await r.run(3);
    const live = await r.run(2);
    r.time.advance(31_000);
    await live.lease.renew();
    const runs = [root, mid, leaf, bound, gated, expired, live].map((w) => w.run);
    const before = await heads(r, runs);
    const gate = {
      check: async (q: { run: RunRef }) =>
        q.run.run === gated.run.run
          ? { verdict: "refuse", reason: { code: "erased" } }
          : { verdict: "admit" },
    } as never;
    const { s, calls } = sweeper(r, { bound: (x) => x.run === bound.run.run, gate });
    const report = await s.sweep({ limit: 10 });
    const of = (w: RunWriter) => report.visited.find((v) => v.run.run === w.run.run)?.standing;
    expect([of(root), of(mid), of(leaf), of(bound), of(gated), of(expired), of(live)]).toEqual([
      "lineage_parked",
      "parked",
      "lineage_parked",
      "engine_bound",
      "gate_refused",
      "unproven",
      "live",
    ]);
    expect([report.advanced, calls]).toEqual([0, []]);
    expect(await heads(r, runs)).toEqual(before);
    // An authorized unpark (recorded first in its takeover group, T41) moves the park; then the lineage is eligible.
    const u = await r.process(5).acquire(mid.run, PRODUCERS, {
      unpark: { by: { kind: "principal", id: "pr-1" }, operation: "op-unpark-1" },
    } as never);
    if (!u.ok) {
      throw new Error(u.error.code);
    }
    await u.value.lease.release();
    const after = await createSweeper({
      ledger: r.process(8),
      resume: async () => ({ kind: "parked" }),
      clock: r.time.clock,
    }).list();
    expect(
      [root, mid, leaf].map((w) => after.find((x) => x.run.run === w.run.run)?.standing),
    ).toEqual(["actionable", "actionable", "actionable"]);
  });

  it("visits roots before children, stops at its bound, holds a child whose parent did not resume, and records a crashed holder's stop", async () => {
    const r = rig();
    const roots = [await r.run(1), await r.run(1), await r.run(1)];
    const child = await r.run(1, roots[0]?.run);
    const orphan = await r.run(1, roots[1]?.run);
    const grand = await r.run(1, orphan.run);
    for (const w of [...roots, child, orphan, grand]) {
      await suspend(w as never, [], r);
    }
    const crashed = await r.run(4);
    r.dead.add(4);
    // The second root's resume is refused (its recorded code differs): its child is not advanced on its own.
    const { s, calls } = sweeper(r, { refuse: new Set([roots[1]?.run.run as string]) });
    const bounded = await s.sweep({ limit: 2 });
    expect(bounded.advanced).toBe(2);
    expect(bounded.truncated).toBe(true);
    const order = bounded.visited.map((v) => v.run.run);
    for (const c of [child, orphan]) {
      for (const p of roots) {
        expect(order.indexOf(c.run.run)).toBeGreaterThan(order.indexOf(p.run.run));
      }
    }
    expect(order.indexOf(grand.run.run)).toBeGreaterThan(order.indexOf(orphan.run.run));
    expect(calls).toEqual(
      order.filter((x) => [...roots, crashed].some((w) => w.run.run === x)).slice(0, 2),
    );
    const all = await sweeper(r, { refuse: new Set([roots[1]?.run.run as string]) }).s.sweep({
      limit: 10,
    });
    expect(
      [orphan, grand].map((w) => all.visited.find((v) => v.run.run === w.run.run)?.skipped),
    ).toEqual(["ancestor_held", "ancestor_held"]);
    expect(
      [...bounded.visited, ...all.visited].filter(
        (v) => v.run.run === crashed.run.run && v.advanced?.kind === "resumed",
      ),
    ).toHaveLength(1);
    // The crashed holder left no boundary: its stop is reconstructed after the takeover, counters carried.
    const last = [];
    for await (const e of r.process(8).reader.events(crashed.run)) {
      last.push(e);
    }
    expect(last.map((e) => e.kind).slice(-2)).toEqual([
      "ledger.run.resumed",
      "ledger.run.suspended",
    ]);
    expect(last.at(-1)?.payload).toMatchObject({
      driverStop: "crashed",
      reconstructed: true,
      waits: [],
      clock: { uncertain: {} },
    });
  });
});
