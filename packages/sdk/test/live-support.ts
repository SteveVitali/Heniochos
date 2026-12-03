// Shared fixtures for T94b's `LiveCoreComposition` tests. Every root is a per-test temporary directory,
// and the host port's readers are all injected: a platform, a home under that root, an environment
// object the test owns and an installed-release root beside it, so no test reads the real host. The
// engine's seams are the composition's own since T94h (ADR-311); its run inputs here are a local
// identity over the scope, no policy layer, no shipped definition and no run. Every credential is a
// fake one, and each sidecar child is stopped by the drain of the composition its test started, or
// killed by its own pid.
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Clock, type StoreScope, err, refusal } from "@heniochos/contracts";
import { type LocalIdentity, bootstrapLocalIdentity } from "@heniochos/authority";
import type { DeploymentProfile } from "@heniochos/deployment";
import { type InstructionFiles, nodeFiles } from "@heniochos/instructions";
import {
  type CompositionHost,
  type HostReaders,
  type LiveCoreComposition,
  type LiveCoreConfig,
  type LiveCoreDeps,
  type LiveRuns,
  createCompositionHost,
  createLiveCoreComposition,
} from "@heniochos/sdk";
import { steppedClock } from "@heniochos/testkit";
import { afterEach } from "vitest";

export const SCOPE = {
  deployment: "dep-t94b",
  tenant: "ten-t94b",
  store: "store-t94b",
  storeEpoch: 0,
} as StoreScope;
/** A C0 local profile on macOS: custody `kek-file`, store `sqlite`, engine `embedded` (T85's local profile). */
export const PROFILE: DeploymentProfile = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "darwin" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 4, gcBatch: 256 },
  listen: "none",
};
export const FACTS = { os: "darwin", arch: "arm64", kernel: "23.4.0" } as const;

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) {
    await cleanup();
  }
});
/** Registers `f` to run after the current test, latest first. */
export const later = (f: () => unknown) => void cleanups.push(f);

/** A per-test temporary root, removed after the test. */
export function tempRoot(label: string): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), `t94b-${label}-`)));
  later(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
/** Whether `pid` is a live process. */
export function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
/** The test process's own children, less the `ps` that lists them (by its fixed path). */
export function children(): number[] {
  const ps = spawnSync("/bin/ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8" });
  return ps.stdout
    .trim()
    .split("\n")
    .map((l) => l.trim().split(/\s+/u).map(Number))
    .filter(([pid, ppid]) => ppid === process.pid && pid !== ps.pid)
    .map(([pid]) => pid as number);
}
/** Waits, by event-loop turns and never by a wall-clock sleep, until `ready()` holds. */
export async function until(ready: () => boolean, turns = 200_000): Promise<void> {
  for (let n = 0; n < turns && !ready(); n += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  if (!ready()) {
    throw new Error("the awaited condition never held");
  }
}

/** The host's local identity over the scope's store, as the trusted local host bootstraps it (T31). */
export function localIdentity(): LocalIdentity {
  const ids = [
    "dep-c",
    "ten-c",
    "principal-1",
    "dev-c",
    ...Array.from({ length: 64 }, (_, n) => `s-${n}`),
  ];
  const identity = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: `sha256:${"1".repeat(64)}`,
      operator: "op-c",
      ids: () => ids.shift() ?? "none",
    },
    {
      stores: [{ store: SCOPE.store, storeEpoch: SCOPE.storeEpoch }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }) as never,
    },
  );
  if (!identity.ok) {
    throw new Error(identity.error.code);
  }
  return identity.value;
}
/** The engine's run inputs where a test drives no run: the local identity, no policy layer, no definition. */
export function runInputs(): LiveRuns {
  return {
    identity: localIdentity(),
    authority: { roots: [] },
    definitions: {},
    run: () => {
      throw new Error("this test drives no run");
    },
  };
}
/**
 * `instructions`' `nodeFiles`, refusing every root whose resolved path lies outside `root`, so no
 * test's instruction reader reaches a file outside its own temporary root (T94k; ADR-319).
 */
export function filesUnder(root: string): InstructionFiles {
  const files = nodeFiles();
  const inside = (p: string) => p === root || p.startsWith(`${root}/`);
  const outside = () =>
    err(refusal("path_escape", "a test reads instruction files under its own temporary root only"));
  return {
    async root(path) {
      const r = await files.root(path);
      return r.ok && !inside(r.value) ? outside() : r;
    },
    list: async (at, dir) => (inside(at) ? files.list(at, dir) : outside()),
    read: async (at, path, identity) => (inside(at) ? files.read(at, path, identity) : outside()),
  };
}
/** One test's world: its root, its home, its environment object and its installed-release root. */
export interface World {
  readonly root: string;
  readonly home: string;
  readonly env: Record<string, string | undefined>;
  readonly release: string;
  readonly host: CompositionHost;
}
/** A world over `readers`, which replace the injected defaults. */
export function world(label: string, readers: Partial<HostReaders> = {}): World {
  const root = tempRoot(label);
  const home = join(root, "home");
  const release = join(root, "release");
  const env: Record<string, string | undefined> = { PATH: "/usr/bin:/bin" };
  const host = createCompositionHost({
    platform: () => "darwin",
    home: () => home,
    environment: () => env,
    macosFacts: () => FACTS,
    checkHelper: () => ({ state: "present" }),
    packageDir: (name) => join(release, name),
    instructionFiles: () => filesUnder(root),
    ...readers,
  });
  return { root, home, env, release, host };
}
/** A composition over `w`, drained after the test when it is still started. */
export function compose(
  w: World,
  config: Partial<LiveCoreConfig> = {},
  fetch: typeof globalThis.fetch = () => Promise.reject(new Error("no transport in this test")),
  runs: LiveRuns = runInputs(),
  clock: Clock = steppedClock(Date.UTC(2026, 0, 1), 1000),
  more: Pick<LiveCoreDeps, "exports" | "restore"> = {},
  create: typeof createLiveCoreComposition = createLiveCoreComposition,
): LiveCoreComposition {
  const c = create(
    { deployment: "local-t94b", scope: SCOPE, ...config },
    { host: w.host, fetch, runs, clock, ...more },
  );
  later(async () => {
    const { state } = c.status();
    if (state === "ready" || state === "degraded") {
      await c.drain(new Date(Date.UTC(2026, 0, 2)).toISOString());
    }
  });
  return c;
}
