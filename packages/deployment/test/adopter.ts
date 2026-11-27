// The deployment part's smallest adopter (L5 §3.2, standalone adoption): a hand-rolled loop adopts the
// supervisor through T85's fake ports and the part's public exports, with no reference agent, kernel or
// composer. It validates the local profile and starts it before the loop runs, and at the loop's end
// reads `status` and drains. The layout comes from an injected home and platform, never the real home.
// The kit's S2 runs `adopt` on testkit's bare loop, and the docs page shows this file as it is.
import { createDeploymentSupervisor } from "@heniochos/deployment";
import type { KitAdoption } from "@heniochos/testkit";
import { type FakeDeployment, fakeDeployment } from "./fakes.js";
import { LOCAL_PROFILE } from "./fixtures/profiles.fixture.js";

/** The injected home: a fixed absolute path that nothing creates, reads or lists. */
export const HOME = "/fixture/home/adopter";
/** The drain deadline the loop passes. */
const DEADLINE = "2026-01-01T00:10:00.000Z";
const START_ORDER = ["custody.start", "store.start", "engine.start"];

/** Adopts the supervisor over `fake`'s ports; the run fails from `onEnd` unless every check held. */
export async function adoptWith(fake: FakeDeployment): Promise<KitAdoption> {
  const problems: string[] = [];
  const supervisor = createDeploymentSupervisor({ deployment: "adopter" }, fake.deps);
  const report = await supervisor.validate(LOCAL_PROFILE);
  if (report.kind !== "valid") {
    problems.push(`validate refused ${report.code}`);
  }
  const started = await supervisor.start(LOCAL_PROFILE);
  if (started.kind !== "started") {
    problems.push(`start refused ${started.code}`);
  }

  return {
    attach: {
      onEnd: async () => {
        const health = supervisor.status();
        const drained = await supervisor.drain(DEADLINE);
        const order = fake.log.filter((line) => line.endsWith(".start"));
        if (order.join() !== START_ORDER.join()) {
          problems.push(`start order ${order.join()}`);
        }
        if (health.state !== "ready") {
          problems.push(`status ${health.state}`);
        }
        if (drained.kind !== "drained" || !drained.completed) {
          problems.push("a drain that did not complete");
        }
        if (problems.length) {
          throw new Error(problems.join("; "));
        }
      },
    },
  };
}

/** The kit's S2 adoption, over fresh fake ports on macOS. */
export const adopt = (): Promise<KitAdoption> =>
  adoptWith(fakeDeployment({ home: HOME, platform: "darwin" }));
