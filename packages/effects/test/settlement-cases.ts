// The effects kit's T40 cases (deliverable 7), for T73's kit: the typed settle on the attempt cap, the
// per-wave cancellation re-read, and the closing group with the terminal subject's recovery stream.
// Like T28's, T37's and T39's ledger cases they run in the package suite until T73's kit admits
// SD-080's stores (D-T28-3). They import only public entry points and the shared fixtures.
import type { EffectOutcome } from "@heniochos/contracts/run";
import { markerDraft } from "@heniochos/effects";
import type { Scenario } from "@heniochos/testkit";
import { cref, gateRig, proposal } from "./fixtures/gate.fixture.js";
import {
  VARIANTS,
  actions,
  fence,
  memoryWorld,
  ok,
  reservations,
  revalidator,
} from "./fixtures/recovery.fixture.js";
import { CLOSING, completed, lastEvent, recoverySink } from "./fixtures/settlement.fixture.js";

const outcome = (e: { readonly payload: unknown }) =>
  (e.payload as { outcome: EffectOutcome }).outcome;

/** T40's settlement cases (REQ-RUN-341, -309, -335, -342, REQ-ARCH-802). */
export const EFFECTS_SETTLEMENT_CASES: readonly Scenario[] = [
  {
    id: "settles-a-capped-effect-typed",
    run: async () => {
      const r = await gateRig({ producers: CLOSING });
      const g = r.gate();
      const t = await g.begin(proposal(VARIANTS.In), r.context);
      if (!t.ok || !(await g.dispatch(t.value)).ok) {
        throw new Error("the earlier writer could not dispatch");
      }
      for (const pid of [2, 3]) {
        const w = (await r.acquire(pid, CLOSING)).writer;
        await w.append([
          markerDraft(1, {
            attempt: pid,
            fence: w.fence.fence,
            deadline: "2026-01-01T00:01:00.000Z",
          }),
        ]);
      }
      const leased = await r.acquire(4, CLOSING);
      const calls: string[] = [];
      const gate = r.gate(
        {},
        {
          lease: leased.lease,
          fence: fence("confirmed", () => leased.writer, r.ledger.reader),
          revalidator: revalidator(),
          reservations: reservations(),
        },
        leased.writer,
      );
      const report = await gate.recover({
        takeover: leased.resumed,
        placements: ["placement-1"] as never,
        context: r.context,
        actions: actions(memoryWorld(), () => "In", { calls }),
      });
      const settled = (await r.events(["effects.effect.settled"])).map(outcome);
      return [
        {
          name: "three durable markers reach the cap and the effect is not executed again",
          holds:
            report.ok &&
            report.value.effects[0]?.reason === "attempt_cap_reached" &&
            calls.length === 0,
        },
        {
          name: "a re-executable effect settles tool_error{resource_limit, crash_loop}",
          holds:
            JSON.stringify(settled) ===
            JSON.stringify([
              {
                kind: "tool_error",
                tool: "acme-send",
                errorClass: "resource_limit",
                reason: "crash_loop",
              },
            ]),
        },
      ];
    },
  },
  {
    id: "abandons-a-wave-after-a-recorded-cancel",
    run: async () => {
      const cancel = new AbortController();
      const r = await gateRig();
      const g = r.gate({}, { cancel: cancel.signal });
      const tickets = [];
      for (const a of ["1", "2"]) {
        const t = await g.begin(proposal(VARIANTS.Ik, cref(a)), r.context);
        if (!t.ok) {
          throw new Error(t.error.code);
        }
        tickets.push(t.value);
      }
      cancel.abort();
      const wave = await g.wave(tickets.map((ticket) => ({ ticket })));
      const settled = await r.events(["effects.effect.settled"]);
      return [
        {
          name: "every effect of the wave is refused cancelled",
          holds: wave.ok && wave.value.every((x) => !x.ok && x.error.code === "cancelled"),
        },
        {
          name: "they settle abandoned{cancelled} in one group, with no marker",
          holds:
            settled.length === 2 &&
            new Set(settled.map((e) => e.commit)).size === 1 &&
            settled.every((e) => outcome(e).kind === "abandoned") &&
            (await r.events(["effects.effect.dispatched"])).length === 0,
        },
      ];
    },
  },
  {
    id: "closes-the-run-in-one-group-then-reconciles-on-the-recovery-stream",
    run: async () => {
      const r = await gateRig({ producers: CLOSING });
      const g = r.gate();
      await g.run(
        proposal(VARIANTS.X),
        r.context,
        async () =>
          ({
            kind: "timeout",
            tool: "acme-send",
            stop: "cooperative",
            acknowledged: false,
          }) as EffectOutcome,
      );
      const t = await g.begin(proposal(VARIANTS.X, cref("b")), r.context);
      if (!t.ok || !(await g.dispatch(t.value)).ok) {
        throw new Error("could not dispatch");
      }
      const before = (await r.events()).length;
      const closed = await g.close([completed()]);
      const group = (await r.events()).slice(before);
      const end = await lastEvent(r);
      const sink = recoverySink(r, { stream: end.stream, seq: end.seq, hash: end.hash } as never);
      const late = await r
        .gate({}, { recovery: sink })
        .resolve(1, { resolution: "applied", by: "late_result" });
      const refused = await g.run(proposal(VARIANTS.O, cref("c")), r.context, async () =>
        ok("acme-send"),
      );
      return [
        {
          name: "the closing group settles the dispatched effect unknown{run_closed} and lists both unknowns unresolved, terminal last",
          holds:
            closed.ok &&
            new Set(group.map((e) => e.commit)).size === 1 &&
            group.map((e) => e.kind).join() ===
              "effects.effect.resolved,effects.effect.settled,effects.effect.resolved,ledger.run.completed",
        },
        {
          name: "a late result goes to the recovery stream, and a new effect is refused",
          holds:
            late.ok &&
            (await sink.read()).length === 1 &&
            (await lastEvent(r)).seq === end.seq &&
            !refused.ok &&
            refused.error.code === "subject_terminal",
        },
      ];
    },
  },
];
