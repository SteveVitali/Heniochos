// The deployment part's conformance kit (SD-048; ADR-101; T85a; REQ-PLAT-325), for part `platform`.
// The part sits outside the 40-part map, so it owes S0–S4 (spec §2.3's kit rule).
// - Construction is `createDeploymentSupervisor`, the part's one constructor. A configuration without
//   `deployment`, or deps without the host, custody, store or engine seam, is its own typed refusal;
//   the kit adds no check of its own. `clock` is optional and defaults to the system clock.
// - S2 adopts the supervisor on testkit's bare loop through T85's fake ports (adopter.ts).
// - S3 holds only the runner's obligatory cases. `platform` states no kind, so nothing writes an event.
// - S4 shows that `deployment`, the configuration's one key, names the deployment in `validate`'s
//   report. No limit case applies: `activeRuns` and `gcBatch` are profile members, admitted at
//   readiness and handed to the engine, and the supervisor trips no load against them.
// The part has no real backend, so S6 is not applicable. CI-11a runs the kit from a transpiled copy,
// so it imports only public entry points (S1), and nothing outside `contracts`, `testkit` and the part.
import {
  type DeploymentConfig,
  type DeploymentDeps,
  type DeploymentSupervisor,
  createDeploymentSupervisor,
} from "@heniochos/deployment";
import type { KnobCase, StandaloneKit } from "@heniochos/testkit";
import { HOME, adopt } from "./adopter.js";
import { fakeDeployment } from "./fakes.js";
import { LOCAL_PROFILE } from "./fixtures/profiles.fixture.js";

const CONFIG: DeploymentConfig = { deployment: "kit" };

/** The construction under test. */
export const construct = (config: DeploymentConfig, deps: DeploymentDeps): DeploymentSupervisor =>
  createDeploymentSupervisor(config, deps);

/** Fresh fake ports over the injected home; construction calls none of them. */
const deps = (): DeploymentDeps => fakeDeployment({ home: HOME }).deps;

/** S4: each configuration key takes effect, observed through `make`, the construction under test. */
export function knobsFor(make: typeof construct): readonly KnobCase[] {
  return [
    {
      // The deployment id names the deployment in the report `validate` and `start` give.
      name: "deployment",
      values: ["kit", "kit-other"],
      observe: async (_ctx, value) => {
        // The value is one of the two ids above.
        const supervisor = make({ ...CONFIG, deployment: value as string }, deps());
        const report = await supervisor.validate(LOCAL_PROFILE);
        return report.kind === "valid" ? report.deployment : report.code;
      },
    },
  ];
}

export const kit: StandaloneKit<DeploymentConfig, DeploymentDeps> = {
  part: "platform",
  tier: "C0",
  config: CONFIG,
  deps,
  construct,
  required: { config: ["deployment"], seams: ["host", "custody", "store", "engine"] },
  adopt,
  knobs: knobsFor(construct),
};
