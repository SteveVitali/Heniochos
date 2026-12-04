import "./loopback.js";
// T94n.1 deliverable 1, AC5's resume cases (D-T94f-2; D-T77a-1's charge and release; D-T69-5's refold;
// ADR-336). Each run is killed or stopped outside the kernel finding's window and taken over by a fresh
// composition over the same SQLite store: a call completed before the kill is charged its recorded usage,
// one cut off is released once at its bound before the next model call, a broker that died holding an
// unappended batch restarts with `egress.journal.gap` first, and the spill handle table is refolded.
import { type EventEnvelope, ok } from "@heniochos/contracts";
import { HANDLE_TABLE, type HandleTable } from "@heniochos/context";
import type { EgressBrokerHandle } from "@heniochos/egress";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { connectVia } from "./broker-support.js";
import { BIG, type Composed, ofKind } from "./composed-support.js";
import { crashedAt, evictedAfter, holding, resumedBy } from "./recovery-support.js";

const COMPLETED = "model.call.completed";
const DECIDED = "egress.request.decided";
/** A loopback literal no placement's policy names: every tunnel to it is refused `host_not_allowed`, and observed. */
const AWAY = "127.0.0.1:9";
/** A run's broker: its listener's port, its child's pid, its first minted route token and one tunnel's answer. */
interface Kept {
  port?: number;
  pid?: number;
  token?: string;
  tunnel?: Awaited<ReturnType<typeof connectVia>>;
}
/** `d` whose broker is kept in `w`; `minted` runs once, with the first route token the broker mints. */
function kept(
  d: ComposedRunDeps,
  w: Kept,
  minted?: (token: string, h: EgressBrokerHandle) => Promise<void>,
): ComposedRunDeps {
  return {
    ...d,
    composition: {
      ...d.composition,
      egress: async (start, deps) => {
        const h = await d.composition.egress(start, deps);
        if (!h.ok) {
          return h;
        }
        [w.port, w.pid] = [(h.value.endpoint as { port: number }).port, h.value.pid];
        return ok({
          ...h.value,
          mint: async (p) => {
            const m = await h.value.mint(p);
            if (m.ok && w.token === undefined) {
              w.token = m.value.routeToken;
              await minted?.(w.token, h.value);
            }
            return m;
          },
        });
      },
    },
  };
}
const RELEASED = "budget.reservation.released";
const after = (events: readonly EventEnvelope[], kind: string) =>
  events.slice(events.findIndex((e) => e.kind === kind) + 1);
const firstOf = (events: readonly EventEnvelope[], kind: string) =>
  events.findIndex((e) => e.kind === kind);
type Spend = { reservation?: string; basis: { input_tokens: string }; charged: object };

describe("the spend across the hand-over (AC5; REQ-KRN-136)", () => {
  it("charges a call completed before the kill its recorded usage at the resume, with no release", async () => {
    // Killed at the consumption's group: the call's record committed, its charge never did.
    const s = await crashedAt("charged", 91, [], holding("budget.usage.consumed"));
    const r = await resumedBy(s, []);
    const since = after(r.events, "ledger.run.resumed");
    expect(ofKind(since, RELEASED)).toEqual([]);
    const [charge] = ofKind(since, "budget.usage.consumed");
    // The fixture's exchange reports 3 input and 2 output tokens: the charge is that usage, not the bound.
    // Its basis is the recorded usage's: its inclusive input total is derived (K4 §3.5 rule 2), never estimated.
    expect(charge?.payload).toMatchObject({
      basis: { input_tokens: "derived" },
      charged: { model_calls: 1, input_tokens: 3, output_tokens: 2 },
    });
    const next = firstOf(since, "model.call.requested");
    expect(next < 0 || since.indexOf(charge as EventEnvelope) < next).toBe(true);
  });

  it("releases a call cut off before its response once at its bound before the next model call, and nothing more after a second kill", async () => {
    const s = await crashedAt("released", 92, [], holding(COMPLETED));
    // The first resume is killed again inside its own model call, the second takes it over.
    const first = await resumedBy(s, [], { crash: holding(COMPLETED) });
    const since = after(first.events, "ledger.run.resumed");
    const [release] = ofKind(since, RELEASED);
    expect(release?.payload).toMatchObject({
      reason: "no_recorded_consumption",
      basis: { input_tokens: "estimated", output_tokens: "estimated" },
    });
    expect(since.indexOf(release as EventEnvelope)).toBeLessThan(
      firstOf(since, "model.call.requested"),
    );
    const second = await resumedBy(s, [], { after: first.k });
    expect((second.exit as { outcome?: object }).outcome).toMatchObject({ kind: "completed" });
    const reservation = (release?.payload as Spend).reservation;
    const named = (kind: string) =>
      ofKind(second.events, kind).filter((e) => (e.payload as Spend).reservation === reservation);
    expect([named(RELEASED).length, named("budget.usage.consumed").length]).toEqual([1, 0]);
    // The second resume releases only the first resume's own cut-off call.
    expect(ofKind(second.events, RELEASED)).toHaveLength(2);
  });
});

describe("the broker's restart after an unclean end (AC5; REQ-SEC-423)", () => {
  it("records egress.journal.gap first, from the first unappended position, after a kill that took the broker's batch", async () => {
    // Inside the first model call, a tunnel through the run's broker is refused and observed; the host
    // dies at the group that would append the broker's batch, and the test kills the sidecar child there.
    const [first, second]: [Kept, Kept] = [{}, {}];
    let k: Composed | undefined;
    const s = await crashedAt(
      "gap",
      93,
      [],
      (g) => holding(DECIDED)(g) && (process.kill(first.pid as number, "SIGKILL"), true),
      {
        edit: (q, d, at) => ((k = at), [q, kept(d, first)]),
        started: () => {
          const host = k as Composed;
          const sent = host.before;
          host.before = async (init) => {
            await sent?.(init);
            first.tunnel ??= await connectVia(first.port as number, first.token as string, AWAY);
            // The host is gone before the call answers.
            return new Promise(() => undefined);
          };
        },
      },
    );
    expect(first.tunnel).toEqual({ status: 403, refusal: "host_not_allowed" });
    // The resumed run's first minted placement tunnels once through the restarted broker, whose batch is
    // then drained onto the run's stream.
    const r = await resumedBy(s, [], {
      deps: (d) =>
        kept(d, second, async (token, h) => {
          second.tunnel = await connectVia(second.port as number, token, AWAY);
          await h.flush();
        }),
    });
    expect(second.tunnel).toEqual({ status: 403, refusal: "host_not_allowed" });
    const taken = firstOf(r.events, "ledger.run.resumed");
    const before = r.events.slice(0, taken);
    // The batch the child held was never appended.
    expect(ofKind(before, DECIDED)).toEqual([]);
    const since = r.events.slice(taken);
    const [batch] = ofKind(since, DECIDED);
    const group = since.filter((e) => e.commit === batch?.commit);
    expect(group.map((e) => e.kind)).toEqual(["egress.journal.gap", DECIDED]);
    expect(group[0]?.payload).toMatchObject({ fromSeq: 1, toSeq: 1 });
    // The restarted broker's lifecycle record is a group of its own.
    const restarted = since.find(
      (e) =>
        e.kind === "egress.broker.lifecycle" &&
        (e.payload as { state: string }).state === "restarted",
    );
    expect(since.filter((e) => e.commit === restarted?.commit)).toEqual([restarted]);
  });
});

describe("the spill handle table refolded across the resume (AC5; D-T69-5)", () => {
  it("holds out:1 after the resume, and binds the next spill out:2", async () => {
    let n = 0;
    const big = async () => ({
      kind: "completed",
      completion: {
        environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
        exit: { kind: "code", code: 0 },
        ms: 1,
      },
      stdout: new Blob([String((n += 1)).repeat(40_000)]).stream(),
      stderr: new Blob([]).stream(),
    });
    const shell = (id: string) => [{ tool: "shell", id, input: { argv: [BIG] } }];
    // Stopped as its next model request is sent, after the spilling call's dispatch ran.
    const s = await evictedAfter("refold", 94, [shell("toolu_1")], {
      backend: { programs: { [BIG]: big } },
    });
    const r = await resumedBy(s, [shell("toolu_2")]);
    const fold = (events: readonly EventEnvelope[]) => {
      let table: HandleTable | undefined;
      for (const e of events) {
        table = HANDLE_TABLE.apply(e, table) ?? table;
      }
      return Object.keys(table?.bound ?? {});
    };
    const taken = firstOf(r.events, "ledger.run.resumed");
    expect(fold(r.events.slice(0, taken + 1))).toEqual(["out:1"]);
    const spills = ofKind(r.events, "effects.effect.settled").flatMap((e) =>
      ((e.payload as { spill?: { id: { kind: string; ordinal: number } }[] }).spill ?? []).map(
        (b) => `${b.id.kind}:${String(b.id.ordinal)}`,
      ),
    );
    expect(spills).toEqual(["out:1", "out:2"]);
    expect(fold(r.events)).toEqual(["out:1", "out:2"]);
  });
});
