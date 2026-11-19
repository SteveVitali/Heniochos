// The effects kit's T39 cases (deliverable 7), for T73's kit: `recover` over a ledger store. Like
// T28's and T37's ledger cases they run in the package suite until T73's kit admits SD-080's stores
// (D-T28-3). They import only public entry points and the shared fixtures.
import type { RecoveryReport } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import { PRODUCERS, gateRig, proposal } from "./fixtures/gate.fixture.js";
import {
  type FenceMode,
  VARIANTS,
  type Variant,
  actions,
  fence,
  memoryWorld,
  reservations,
  revalidator,
} from "./fixtures/recovery.fixture.js";

/** An earlier writer dispatches one effect per variant and stops; a new writer recovers under a fence of `mode`. */
async function recovered(names: readonly Variant[], mode: FenceMode) {
  const r = await gateRig();
  const before = r.gate();
  const world = memoryWorld();
  for (const v of names) {
    const t = await before.begin(proposal(VARIANTS[v]), r.context);
    if (!t.ok || !(await before.dispatch(t.value)).ok) {
      throw new Error("the earlier writer could not dispatch");
    }
  }
  const leased = await r.acquire(2, [...PRODUCERS, { part: "sandbox" }]);
  const holds = reservations();
  const gate = r.gate(
    {},
    {
      lease: leased.lease,
      fence: fence(mode, () => leased.writer, r.ledger.reader),
      revalidator: revalidator(),
      reservations: holds,
    },
    leased.writer,
  );
  const report = await gate.recover({
    takeover: leased.resumed,
    placements: ["placement-1"] as never,
    context: r.context,
    actions: actions(world, (e) => names[e - 1] as Variant),
  });
  if (!report.ok) {
    throw new Error(report.error.code);
  }
  const row = (e: number) => report.value.effects[e - 1] as RecoveryReport["effects"][number];
  return { report: report.value, row, world, holds };
}

/** T39's recovery cases (REQ-RUN-340, -313, -314, -333, REQ-ARCH-801, -919, REQ-SEC-717). */
export const EFFECTS_RECOVERY_CASES: readonly Scenario[] = [
  {
    id: "recovers-in-order-per-plan-after-recorded-stop",
    run: async () => {
      const { report, row, world } = await recovered(["Ik", "Cp", "X"], "confirmed");
      return [
        {
          name: "the five steps run in their one order",
          holds: report.steps.join(",") === "acquire,fence,fold,act,report",
        },
        {
          name: "the stop is confirmed by recorded evidence",
          holds: report.stop.kind === "confirmed",
        },
        {
          name: "a keyed effect is re-executed, a probed one re-dispatched once after not-applied, an irreversible one surfaced",
          holds:
            [row(1).action, row(2).action, row(3).action].join(",") === "reexecute,probe,surface" &&
            world.applied(2) === 1 &&
            world.applied(3) === 0,
        },
      ];
    },
  },
  {
    id: "quarantines-at-most-once-recovery-without-stop-evidence",
    run: async () => {
      const { report, row, world, holds } = await recovered(["Cp", "X"], "cooperative");
      return [
        { name: "a cooperative cancel is never a stop", holds: report.stop.kind === "unproven" },
        {
          name: "the probed effect is quarantined, untouched, and says why",
          holds:
            row(1).action === "quarantine" &&
            row(1).state === "in_doubt" &&
            row(1).reason === "stop_unsupported" &&
            world.applied(1) === 0,
        },
        {
          name: "the lost irreversible outcome settles unknown, keeps its reservation, and refuses a success closure",
          holds:
            row(2).state === "settled_unknown" &&
            holds.release(2) === "reservation_held" &&
            report.successClosure === "refused",
        },
      ];
    },
  },
];
