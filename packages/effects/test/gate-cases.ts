// The effects kit's T37 cases (deliverable 7), for T73's kit: the gate over a ledger store. Like
// T28's ledger cases they run in the package suite until T73's kit admits SD-080's stores
// (D-T28-3). They import only public entry points and the shared fixtures.
import type { EffectOutcome } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import { cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";

const done = (tool = "acme-send") =>
  ({ kind: "ok", tool, result: { content: cref("7"), label: cref("8") } }) as EffectOutcome;
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);

/** T37's gate cases (REQ-RUN-300, -301, -302, -303, -305, REQ-POS-505). */
export const EFFECTS_GATE_CASES: readonly Scenario[] = [
  {
    id: "decides-and-journals-before-any-dispatch",
    run: async () => {
      const r = await gateRig();
      const gate = r.gate();
      let markersWhenRun = -1;
      const permitted = await gate.run(
        proposal(spec()),
        r.context,
        async () => (
          (markersWhenRun = (await r.events(["effects.effect.dispatched"])).length),
          done()
        ),
      );
      r.decide.verdict = "deny";
      let deniedRan = false;
      const denied = await gate.run(
        proposal(spec(), cref("b")),
        r.context,
        async () => ((deniedRan = true), done()),
      );
      const groups = (await r.groups()).map((g) => g.join("+"));
      return [
        {
          name: "the intent commits with its decision, and the marker is durable before the action",
          holds:
            permitted.ok &&
            markersWhenRun === 1 &&
            groups[0] === "effects.effect.intended+authority.decision.recorded",
        },
        {
          name: "a deny settles in the decide group and never runs",
          holds:
            denied.ok &&
            !deniedRan &&
            groups.at(-1) ===
              "effects.effect.intended+authority.decision.recorded+effects.effect.settled",
        },
        {
          name: "each effect has a run-local ordinal",
          holds:
            permitted.ok &&
            denied.ok &&
            permitted.value.effect.ordinal === 1 &&
            denied.value.effect.ordinal === 2,
        },
      ];
    },
  },
  {
    id: "folds-an-unsettled-effect-unknown-and-never-redispatches-it",
    run: async () => {
      const r = await gateRig();
      const before = r.gate();
      const begun = await before.begin(proposal(spec()), r.context);
      if (!begun.ok) {
        throw new Error(begun.error.code);
      }
      await before.dispatch(begun.value);
      const w2 = await r.takeOver(2);
      const after = r.gate({}, { lease: w2.lease }, w2);
      const v = await after.view(1);
      return [
        {
          name: "a marker with no settle folds in_doubt, its outcome unknown",
          holds: v.ok && v.value.state === "in_doubt" && v.value.outcome.kind === "unknown",
        },
        {
          name: "the gate refuses to dispatch it again",
          holds:
            code(await after.dispatch(begun.value)) === "effect_in_doubt" &&
            (await r.events(["effects.effect.dispatched"])).length === 1,
        },
        {
          name: "a settled effect is never dispatched again",
          holds:
            (
              await after.settle(1, {
                kind: "unknown",
                tool: "acme-send",
                reason: "in_doubt",
              } as EffectOutcome)
            ).ok && code(await after.dispatch(begun.value)) === "effect_settled",
        },
      ];
    },
  },
];
