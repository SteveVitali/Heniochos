// The sdk docs page's second snippet, shown there as it is (REQ-DX-110): it builds the composition through
// `createLiveCoreComposition`, starts it, starts the reference coding definition's run on it through
// `startComposedRun`, and returns the run's exit, draining the composition after the run. Its fixtures
// are its parameter: the host port, transport, roots and custody the composition takes, the run's
// request and deps, and the run's sandbox, so it reads no real host and holds no secret.
// `test/docs.test.ts` runs it over the composed world.
import type { DeploymentProfile } from "@heniochos/deployment";
import {
  type ComposedRun,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type LiveCoreConfig,
  type LiveCoreDeps,
  createLiveCoreComposition,
  referenceCodingDefinition,
  startComposedRun,
} from "@heniochos/sdk";

/** What the run is started from: the composition's configuration and fixtures, and the run's own. */
export interface RunFixtures {
  readonly config: LiveCoreConfig;
  readonly deps: LiveCoreDeps;
  readonly profile: DeploymentProfile;
  /** The model the definition binds, by reference. */
  readonly model: { readonly endpoint: string; readonly model: string };
  readonly request: Omit<ComposedRunRequest, "definition">;
  readonly run: Omit<ComposedRunDeps, "composition" | "host">;
  /** The run's sandbox; on a host, the composition's own `sandbox` field. */
  readonly sandbox: ComposedRunDeps["composition"]["sandbox"];
  /** The instant the composition's drain must finish by. */
  readonly deadline: string;
}

/** Starts the reference coding run on a fresh composition and resolves the run's exit. */
export async function startReferenceRun(
  fixtures: RunFixtures,
): Promise<Awaited<ComposedRun["handle"]["exit"]>> {
  const composition = createLiveCoreComposition(fixtures.config, fixtures.deps);
  const started = await composition.start(fixtures.profile);
  if (started.kind !== "started") {
    throw new Error("the composition did not start");
  }

  try {
    const definition = referenceCodingDefinition({ model: fixtures.model });
    const run = await startComposedRun(
      { ...fixtures.request, definition },
      {
        ...fixtures.run,
        host: fixtures.deps.host,
        composition: {
          store: () => composition.store(),
          model: (request) => composition.model(request),
          keystore: () => composition.keystore(),
          egress: (start, deps) => composition.egress(start, deps),
          sandbox: fixtures.sandbox,
        },
      },
    );
    if (!run.ok) {
      throw new Error("the run was refused");
    }
    return await run.value.handle.exit;
  } finally {
    await composition.drain(fixtures.deadline);
  }
}
