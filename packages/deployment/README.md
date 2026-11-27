# @heniochos/deployment

The deployment part, part label `platform`, validates a local deployment profile and starts custody, the store and the engine in that order, over ports the caller injects. When custody is lost, the deployment fails closed, reads `degraded` with its reason, and never weakens its profile. `drain` stops the roles with custody last. The part sits outside the 40-part map (Amendment 1). It is a standalone core package with `@heniochos/contracts` as its only dependency, and importing it has no side effect. C0 builds the local topology only: the embedded SDK and the local CLI.

This package contains no third-party proprietary material.

## The profile and `validate`

This is T85's core (ADR-279):

- **The profile.** `heniochos/deployment@1` (`DEPLOYMENT_SCHEMA`, checked against `PROFILE_SCHEMA`) names its topology and its target platform, one of `C0_PLATFORMS` (macOS and Linux). It binds each role of `DEPLOYMENT_ROLES` (custody, the store and the engine) and sets its readiness limits.
- **The C0 limits.** Readiness bounds two limits at C0, the run limit `activeRuns` and the maintenance limit `gcBatch` (`DEPLOYMENT_LIMITS`). Each must be set as a positive integer. The upload and client-queue limits are C1, and a profile that sets one is refused `limit_unavailable`, never run without it.
- **`validate`.** It asks each role's port to check its binding. A valid profile gives a `DeploymentReport`: the deployment id, the platform, the profile's digest, the role versions and the admitted limits, with no path in it. Anything else gives a `DeploymentRefusal` whose issues each name their path: `role_missing`, `limit_unset`, `limit_unavailable`, `target_unsupported`, `target_mismatch`, `listener_unavailable`, `host_unavailable`, and each role port's own issues.
- **The refused topologies.** `TOPOLOGIES` gives each topology its tier. C0 refuses the local daemon, the team server and cloud templates with `feature_unavailable`, and a hosted service with `topology_out_of_scope`, before any port is called.

## The supervisor

- **Construction.** `createDeploymentSupervisor({ deployment }, { host, custody, store, engine, clock })` refuses `config_invalid` without the deployment id and `seam_missing` without one of the four ports, and calls no port. `clock` is optional.
- **The start order and the custody gate.** `start` validates the profile, then starts custody, the store and the engine, in that order. No role starts while an earlier one is not ready, so no engine is admitted while custody is not ready. The engine receives the admitted limits, the store's id and the `DeploymentGate`, its only path to admission and to custody. While custody is lost, the gate's brokered `call` and token `verify` answer `custody_unavailable`. A token of an earlier custody generation is refused `token_stale`, and nothing falls back to a server-secret file.
- **Degraded, recovery and drain.** A lost role puts the deployment in `degraded`, with the reason `<role>_unavailable`. `status` gives a `DeploymentHealth`: the state, its reason, each role's state and the admitted limits, which no later state changes. `recover` restarts the lost roles in start order. `drain` stops admission, drains the engine by its deadline and stops the roles with custody last. Its `DrainReport` reports a drain that fails as forced, never as complete.

## The layout

`defaultLayout({ platform, home })` gives L5 §5.1's home and data-root layout from host facts the caller injects. `<home>/.heniochos` holds `data/ledger.db`, `trust/`, `keys/keys.db` and `custody/root/`, and `CUSTODY_MODES` gives the custody root 0700 and its key file 0600. A home that is not absolute and normal is refused `home_invalid`, and Windows `target_unsupported`. The supervisor reads the host facts through its `HostPort`. Nothing in this package reads the real home directory or the environment. The production host port that reads them is the composition's to bind (T94; D-T85-3).

## Adopting `deployment` by hand

The smallest adopter is `test/adopter.ts`, shown below as it is. A hand-rolled loop, here testkit's bare loop, adopts the supervisor through T85's fake ports (`test/fakes.ts`) and the local profile fixture, with no reference agent, kernel or composer. It validates and starts the profile before the loop runs, and at the loop's end reads `status` and drains. The loop's run fails unless the roles started custody first, then the store, then the engine, `status` read ready and the drain completed. The indexed example, `examples/platform/local.ts`, does the same with its own in-memory ports.

```ts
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
```

## Standalone ports

| port | its type | what the adopter supplies |
|---|---|---|
| `DeploymentDeps.host` | `HostPort` | the injected home `/fixture/home/adopter` and the platform `darwin` |
| `DeploymentDeps.custody` | `CustodyPort` | an in-memory custody whose tokens carry its generation, which a test can lose |
| `DeploymentDeps.store` | `StorePort` | an in-memory store with a fixed id |
| `DeploymentDeps.engine` | `EnginePort` | an in-memory engine that drains at once |
| `DeploymentDeps.clock`, optional | the clock seam of contracts | testkit's stepped clock |

The custody, store and engine ports each check a binding and start a role. The supervisor hands custody only its key roots (`CustodyRoots`) and the store only its data roots (`StoreRoots`), and the engine its `EngineStart`.

## The conformance kit

`test/kit.ts` runs on testkit's stage runner over the bare loop. A part outside the 40-part map owes S0 to S4. S5, a foreign loop, is C1, and S6 is not applicable, because the part has no real backend.

- **Construction** is `createDeploymentSupervisor`, with no check of the kit's own. A configuration without `deployment`, or ports without `host`, `custody`, `store` or `engine`, is the part's own typed refusal.
- **S2** checks that the construction is a plain library, and runs the adopter above on the bare loop. Its module-load probe admits only `contracts`, `testkit` and this part.
- **S3** holds the runner's obligatory cases: the refusal of the configuration key and of each port, teardown, and the scan of each event's namespace and event envelope. `platform` states no event kind, so the kit and the adopter write no event.
- **S4** shows that `deployment`, the configuration's one key, names the deployment in `validate`'s report. No limit case applies, because the supervisor trips no load against `activeRuns` or `gcBatch`.

## The packed loop

`test/packed.test.ts` packs `contracts`, `deployment` and `testkit`, extracts them into a fresh box, and links `typebox`, the one third-party package `contracts` depends on, from the worktree's install. No installer runs and nothing is fetched. A plain Node process runs a hand-rolled loop over the supervisor there, with T85's fake ports copied beside it under type stripping. The loop sees the start order custody, store and engine, the ready state, `degraded` after custody's loss with the reason `custody_unavailable`, and the drain.

## The topology-transcript template

[`topology-transcript.md`](topology-transcript.md) is the template that the release gate fills for each published topology. It has five sections, installation, fault, recovery, erasure and restore, each with a cell per promised platform, and an unverified-cells list. It is reported `release-gate`: it is filled at the first operator-approved release gate, never at round-1 exit, and every cell starts unfilled. It stays in the repository, and the package's tarball does not carry it.

## Claims and their evidence layers

Each claim names the layer its evidence reached, in BM-STATUS-01's words. Nothing here is above `fixture-verified`, and every live leg is owed.

| claim | layer | evidence | the rest is owed to |
|---|---|---|---|
| `validate`: the profile's located issues, the C0 limits and the refused topologies | fixture-verified | `test/profile.test.ts` | LV-01 (T101, then T121) |
| The start order, the custody gate, the degraded state and `drain` | fixture-verified | `test/supervisor.test.ts` | LV-01 (T101, then T121); LV-05 (T104, then T121) |
| The layout from an injected home and platform, with nothing reading the real home | fixture-verified | `test/profile.test.ts` and `test/host-safety.test.ts` | LV-01 (T101, then T121) |
| The part adopts alone, with no reference agent, kernel or composer | fixture-verified | the kit's S2 over `test/adopter.ts` through CI-11a's `runKit`, and `test/packed.test.ts` | LV-11's CI-11a, kit stage S2 (T121) |
| The topology transcripts | engineered | `topology-transcript.md`, a template with no cell filled | the first operator-approved release gate |
| This page and its adopter, as shown | fixture-verified | `test/docs.test.ts`, in the build worktree | LV-11's CI-11a (T121) |

## Scope and the owed legs

- **Scope.** This page states no deployment legal scope: HUMAN-H10 withholds deployment-scope claims until the first public release. C0 builds the local topology only, the embedded SDK and the local CLI. It refuses the local daemon, the team server, cloud templates and a hosted service, as `validate` does.
- **The owed legs.** REQ-PLAT-300 and REQ-PLAT-323 close on LV-01 (T101, then T121), and REQ-PLAT-310 on LV-05 (T104, then T121). REQ-PLAT-325 closes on LV-11's CI-11a at kit stage S2 (T121). REQ-PLAT-324 closes at the first operator-approved release gate, through the template.
