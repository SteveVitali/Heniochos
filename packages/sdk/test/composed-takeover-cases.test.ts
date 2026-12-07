import "./no-network.js";
// T94n.1 deliverable 2, AC3's three hand-over cases (D-T94f-2; T94f's deliverable 3; ADR-336). A crashed
// host's run is taken over with its stop reconstructed; a run refused after its header is refused at its
// resume before any takeover, and a hand-over whose admission refuses is answered by T94n's port catch,
// releasing the lease with the run left open; a resumed `any` run whose record holds no probe report is
// refused at its first command-path call. Each resume is a fresh composition over the same SQLite store.
import { type EventEnvelope, type RunRef, err, ok, refusal } from "@heniochos/contracts";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { steppedClock } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { CHECK, eventsOf, ofKind } from "./composed-support.js";
import { crashedAt, evictedAfter, holding, resumeOf, resumedBy } from "./recovery-support.js";

const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|refused)$/u;
const at = (events: readonly EventEnvelope[], kind: string) =>
  events.findIndex((e) => e.kind === kind);
const reasons = (events: readonly EventEnvelope[]) =>
  ofKind(events, "ledger.run.resumed").map((e) => (e.payload as { reason?: string }).reason);

describe("a crashed host's run taken over (AC3; REQ-KRN-131)", () => {
  it("records the stop it never recorded, reconstructed, after the takeover and before any model call", async () => {
    // Killed inside a model call, its lease left to lapse: the takeover finds the holder's lease expired.
    const s = await crashedAt("crashed", 95, [], holding("model.call.completed"), { lapse: true });
    const before = await eventsOf(s.k, s.request.run as RunRef);
    expect(ofKind(before, "ledger.run.suspended")).toEqual([]);
    const r = await resumedBy(s, [], { clock: steppedClock(Date.UTC(2026, 0, 1, 12), 1000) });
    const since = r.events.slice(before.length);
    expect(reasons(since)).toEqual(["lease_expired"]);
    const stop = at(since, "ledger.run.suspended");
    expect(since[stop]?.payload).toMatchObject({ driverStop: "crashed", reconstructed: true });
    expect(stop).toBeGreaterThan(at(since, "ledger.run.resumed"));
    expect(stop).toBeLessThan(at(since, "model.call.requested"));
  });
});

describe("a refused hand-over (AC3; ruling 4 for T94f, point 5; ADR-335 decision 8)", () => {
  it("refuses the resume of a run refused after its header instruction_not_bound, before any takeover", async () => {
    // A `secret.use` grant at a destination no route declares refuses the start `secret_unbound` after its header.
    const s = await evictedAfter("refused-start", 96, [], { host: { secret: "198.51.100.7:443" } });
    expect(s.exit).toMatchObject({ kind: "suspended" });
    const before = await eventsOf(s.k, s.request.run as RunRef);
    expect(ofKind(before, "instruction.discovered")).toEqual([]);
    const { k, result } = await resumeOf(s);
    expect(result.ok ? "resumed" : result.error).toMatchObject({ code: "instruction_not_bound" });
    expect(await eventsOf(k, s.request.run as RunRef)).toEqual(before);
  });

  it("answers a hand-over whose admission refuses resume_refused: the lease released, the broker closed, no terminal, and the next takeover reads released", async () => {
    const s = await evictedAfter("refused-handover-mint", 97, []);
    const order: string[] = [];
    let state = () => "";
    // The hand-over's broker refuses the model placement's mint, inside `recover`'s guard.
    const refusing = (d: ComposedRunDeps): ComposedRunDeps => ({
      ...d,
      composition: {
        ...d.composition,
        egress: async (start, c) => {
          const h = await d.composition.egress(start, c);
          if (!h.ok) {
            return h;
          }
          state = () => h.value.state();
          return ok({
            ...h.value,
            flush: async () => (await h.value.flush(), void order.push("flushed")),
            mint: async () => err(refusal("custody_locked", "the fixture's broker refuses a mint")),
          });
        },
      },
    });
    const r = await resumedBy(s, [], { deps: refusing });
    expect(r.exit).toMatchObject({ kind: "resume_refused", refusal: { code: "custody_locked" } });
    expect(reasons(r.events)).toEqual(["released"]);
    expect(r.events.some((e) => TERMINAL.test(e.kind))).toBe(false);
    // What the admission opened is closed: the broker's leases ended (its batch flushed), then the child stopped.
    expect([order, state()]).toEqual([["flushed"], "unavailable"]);
    const next = await resumedBy(s, [], { after: r.k });
    expect(reasons(next.events)).toEqual(["released", "released"]);
    expect((next.exit as { outcome?: object }).outcome).toMatchObject({ kind: "completed" });
  });
});

describe("a resumed any run with no probe report (AC3; K1:375)", () => {
  it("is refused sandbox.probe_none at its first command-path call, and runs no command", async () => {
    // Stopped before any command: the placement was never opened, so no probe report was recorded.
    const s = await evictedAfter("probe-none", 98, []);
    const before = await eventsOf(s.k, s.request.run as RunRef);
    expect(ofKind(before, "sandbox.probe.recorded")).toEqual([]);
    const commands = s.seen.length;
    const r = await resumedBy(s, [[{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }]]);
    // The handling table's `sandbox.probe_none`: refused by the sandbox at the command path, never decided.
    expect(r.exit).toMatchObject({
      outcome: { kind: "refused", by: "sandbox", reason: "enforcement_unavailable" },
      refusal: { code: "enforcement_unavailable", path: ["admission"] },
    });
    expect((r.exit as { refusal: { reason: string } }).refusal.reason).toContain("command path");
    const since = r.events.slice(r.events.findIndex((e) => e.kind === "ledger.run.resumed"));
    // No effect decision since the resume; its model requests are decided under their own subject (T94n.4c).
    const effects = ofKind(since, "authority.decision.recorded").filter(
      (e) => (e.payload as { subject?: string }).subject === "effect",
    );
    expect(effects).toEqual([]);
    expect(s.seen.length).toBe(commands);
    expect(ofKind(r.events, "effects.effect.dispatched")).toEqual([]);
  });
});
