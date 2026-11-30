// Shared fixtures for T94b's `LiveCoreComposition` tests. Every root is a per-test temporary directory,
// and the host port's readers are all injected: a platform, a home under that root, an environment
// object the test owns and an installed-release root beside it, so no test reads the real host. The
// engine's seams are stand-ins until T94h binds them (D-T77-4, D-T79-8). Every credential is a fake
// one, and each sidecar child is stopped by the drain of the composition its test started, or killed
// by its own pid.
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type StoreScope, err, refusal } from "@heniochos/contracts";
import { requestCommitter } from "@heniochos/budget";
import type { DeploymentProfile } from "@heniochos/deployment";
import type { EngineDeps } from "@heniochos/kernel";
import {
  type CompositionHost,
  type HostReaders,
  type LiveCoreComposition,
  type LiveCoreConfig,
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

/** The engine's seams as stand-ins (T94h binds them): no principal is authorized, no receipt is kept. */
export function engineSeams(): EngineDeps {
  return {
    authority: {
      authorize: () => err(refusal("unauthorized", "the stand-in authority authorizes nothing")),
    },
    receipts: { load: () => Promise.resolve([]), record: () => Promise.resolve() },
    commit: requestCommitter(new Uint8Array(32).fill(0x5a), 0),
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
    ...readers,
  });
  return { root, home, env, release, host };
}
/** A composition over `w`, drained after the test when it is still started. */
export function compose(
  w: World,
  config: Partial<LiveCoreConfig> = {},
  fetch: typeof globalThis.fetch = () => Promise.reject(new Error("no transport in this test")),
): LiveCoreComposition {
  const c = createLiveCoreComposition(
    { deployment: "local-t94b", scope: SCOPE, ...config },
    { host: w.host, fetch, engine: engineSeams(), clock: steppedClock(Date.UTC(2026, 0, 1), 1000) },
  );
  later(async () => {
    const { state } = c.status();
    if (state === "ready" || state === "degraded") {
      await c.drain(new Date(Date.UTC(2026, 0, 2)).toISOString());
    }
  });
  return c;
}
