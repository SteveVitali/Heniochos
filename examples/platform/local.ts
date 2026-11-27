// Adopting the `deployment` part with no other Heniochos part (spec §13.4; L5 §3.2, standalone
// adoption): a hand-rolled loop validates a local deployment profile with injected ports, starts custody,
// the store and the engine in that order through its own in-memory ports, and drains them at the loop's
// end, custody last. The layout comes from an injected home and platform, never the real home: the
// production host port is the composition's to bind. No kernel, composer or reference agent is loaded.
import {
  type CustodyPort,
  type DeploymentDeps,
  type DeploymentProfile,
  type EnginePort,
  type RoleConnection,
  type StorePort,
  createDeploymentSupervisor,
} from "@heniochos/deployment";

/** A local profile on Linux: every role bound, and both C0 limits set. */
const PROFILE: DeploymentProfile = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "linux" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 2, gcBatch: 128 },
  listen: "none",
};
const START_ORDER = "custody.start,store.start,engine.start";

/** A started in-memory role: it logs its start and stop, and is never lost. */
function started(role: string, log: string[]): RoleConnection {
  log.push(`${role}.start`);
  return {
    kind: "ready",
    onLost: () => undefined,
    stop: async () => {
      log.push(`${role}.stop`);
    },
  };
}

/** The loop's own ports: an injected home and platform, and in-memory custody, store and engine. */
function ports(log: string[]): DeploymentDeps {
  const check = async () => ({ kind: "ok" as const, version: "1.0.0-example" });
  const custody: CustodyPort = {
    check,
    start: async () => ({
      ...started("custody", log),
      generation: 1,
      call: async (request) => request,
      verify: async (token) => token.value === "token-1",
    }),
  };
  const store: StorePort = {
    check,
    start: async () => ({ ...started("store", log), storeId: "store-example" }),
  };
  const engine: EnginePort = {
    check,
    start: async () => ({
      ...started("engine", log),
      drain: async () => ({ completed: true, suspended: 0 }),
    }),
  };
  return {
    host: { facts: () => ({ platform: "linux", home: "/home/example" }) },
    custody,
    store,
    engine,
    clock: { now: () => Date.UTC(2026, 0, 1) },
  };
}

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(): Promise<{ readonly attach: { onEnd(): Promise<void> } }> {
  const log: string[] = [];
  const supervisor = createDeploymentSupervisor({ deployment: "example" }, ports(log));
  const report = await supervisor.validate(PROFILE);
  const handle = await supervisor.start(PROFILE);
  return {
    attach: {
      onEnd: async () => {
        const health = supervisor.status();
        const drained = await supervisor.drain("2026-01-01T00:10:00.000Z");
        const problems = [
          report.kind === "valid" ? "" : `validate refused ${report.code}`,
          handle.kind === "started" ? "" : `start refused ${handle.code}`,
          log.slice(0, 3).join() === START_ORDER ? "" : `start order ${log.join()}`,
          health.state === "ready" ? "" : `status ${health.state}`,
          drained.kind === "drained" && drained.completed ? "" : "a drain that did not complete",
        ].filter((problem) => problem !== "");
        if (problems.length) {
          throw new Error(problems.join("; "));
        }
      },
    },
  };
}
