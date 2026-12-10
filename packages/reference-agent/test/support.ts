// The reference agent's fixture composition support (T95; SD-166), which the later reference agent
// tickets build on. It imports `sdk`'s public entry point only, as the package's source does.
// - **A world** is one test's temporary root, with a home under it, an environment object the test owns
//   and an installed-release root beside it. Every host reader is injected, so no test reads the real
//   host, and instruction files are read under the world's root only.
// - **`reference`** builds and starts the reference engine over a world, with `sdk`'s real composition
//   and its real sidecar child, and drains it after the test.
// - **`fakeComposition`** is a recording stand-in for `createLiveCoreComposition`, for a test that needs
//   the inputs the entry hands the composition and not a started one.
// Every root is removed after its test; every credential is a fake one.
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type CompositionHost,
  type HostReaders,
  type LiveCoreComposition,
  type LiveCoreConfig,
  type LiveCoreDeps,
  authority,
  compositionRoots,
  contracts,
  createCompositionHost,
  createLiveCoreComposition,
  deployment,
  instructions,
} from "@heniochos/sdk";
import { afterEach } from "vitest";
import {
  type ReferenceBindings,
  type ReferenceConfig,
  type ReferenceEngine,
  createReferenceEngine,
} from "../src/index.js";

export const SCOPE = {
  deployment: "dep-t95",
  tenant: "ten-t95",
  store: "store-t95",
  storeEpoch: 0,
} as contracts.StoreScope;
/** A C0 local profile on macOS: custody `kek-file`, store `sqlite`, engine `embedded`. */
export const PROFILE: deployment.DeploymentProfile = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "darwin" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 4, gcBatch: 256 },
  listen: "none",
};
export const MODEL = { endpoint: "fixture-endpoint", model: "fixture-model" };
export const CONFIG: ReferenceConfig = {
  deployment: "local-t95",
  scope: SCOPE,
  profile: PROFILE,
  model: MODEL,
};
export const FACTS = { os: "darwin", arch: "arm64", kernel: "23.4.0" } as const;
/** A drain deadline after every instant the stepped clock gives in a test. */
export const LATER = new Date(Date.UTC(2026, 0, 2)).toISOString();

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
  const root = realpathSync(mkdtempSync(join(tmpdir(), `t95-${label}-`)));
  later(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
/** A clock from 2026-01-01 that steps a second on each read. */
export function steppedClock(): contracts.Clock {
  let t = Date.UTC(2026, 0, 1) - 1000;
  return { now: () => (t += 1000) };
}
/** A transport that refuses every request: no test reaches a model. */
export const noTransport: typeof fetch = () =>
  Promise.reject(new Error("no transport in this test"));

/** `instructions`' file reader, refusing every root that lies outside `root`. */
export function filesUnder(root: string): instructions.InstructionFiles {
  const files = instructions.nodeFiles();
  const inside = (p: string) => p === root || p.startsWith(`${root}/`);
  const outside = () =>
    contracts.err(
      contracts.refusal("path_escape", "a test reads instruction files under its own root only"),
    );
  return {
    async root(path) {
      const r = await files.root(path);
      return r.ok && !inside(r.value) ? outside() : r;
    },
    list: async (at, dir) => (inside(at) ? files.list(at, dir) : outside()),
    read: async (at, path, identity) => (inside(at) ? files.read(at, path, identity) : outside()),
  };
}

/** One test's world: its root, its home, its environment object, its release root and its host. */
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
/** The policy file of `layer` at the path the world's installation layout gives. */
export function policyPath(w: World, layer: "operator" | "user"): string {
  const layout = deployment.defaultLayout(w.host.facts());
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  const file = compositionRoots(layout.value, w.home).policyFiles.find((f) => f.layer === layer);
  if (file === undefined) {
    throw new Error(`no ${layer} policy file`);
  }
  return file.path;
}
/** Writes `text` as the world's `layer` policy file. */
export function writePolicy(
  w: World,
  layer: "operator" | "user",
  text: string | Uint8Array,
): string {
  const path = policyPath(w, layer);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return path;
}

/** The host's local identity over the scope's store, as the trusted local host bootstraps it. */
export function localIdentity(): authority.LocalIdentity {
  const ids = ["dep-c", "ten-c", "principal-1", "dev-c"];
  ids.push(...Array.from({ length: 64 }, (_, n) => `s-${n}`));
  const identity = authority.bootstrapLocalIdentity(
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
/** The bindings over `w`: its host, a refusing transport, the local identity, no run and a stepped clock. */
export function bindings(w: World, more: Partial<ReferenceBindings> = {}): ReferenceBindings {
  return {
    host: w.host,
    fetch: noTransport,
    identity: localIdentity(),
    run: () => {
      throw new Error("this test drives no run");
    },
    clock: steppedClock(),
    ...more,
  };
}

/** A started reference engine, which is drained after the test while its composition is up. */
export async function reference(
  w: World,
  more: Partial<ReferenceBindings> = {},
  config: ReferenceConfig = CONFIG,
): Promise<contracts.Result<ReferenceEngine, contracts.Refusal>> {
  let composition: LiveCoreComposition | undefined;
  const create = (c: LiveCoreConfig, d: LiveCoreDeps) => {
    composition = (more.createComposition ?? createLiveCoreComposition)(c, d);
    return composition;
  };
  later(async () => {
    const state = composition?.status().state;
    if (state === "ready" || state === "degraded") {
      await composition?.drain(LATER);
    }
  });
  return createReferenceEngine(config, bindings(w, { ...more, createComposition: create }));
}
/** A started reference engine, or the test fails with the refusal's code and path. */
export async function started(
  w: World,
  more: Partial<ReferenceBindings> = {},
  config: ReferenceConfig = CONFIG,
): Promise<ReferenceEngine> {
  const r = await reference(w, more, config);
  if (!r.ok) {
    throw new Error(`${r.error.code} ${JSON.stringify(r.error.path)}`);
  }
  return r.value;
}

/** What the entry handed the composition: its configuration and its dependencies, per construction. */
export interface Recorded {
  readonly constructed: { readonly config: LiveCoreConfig; readonly deps: LiveCoreDeps }[];
  /** Each deadline the entry drained the stand-in by. */
  readonly drained: string[];
  readonly create: typeof createLiveCoreComposition;
}
/**
 * A recording stand-in for `createLiveCoreComposition`. By default its `start` answers `refusal`, so
 * the entry returns that refusal after construction and the test reads the inputs. With `started`,
 * its `start` answers a started handle and its `engine` field answers `refusal` instead.
 */
export function fakeComposition(
  refusal: contracts.Refusal = contracts.refusal("engine_unavailable", "a recording stand-in"),
  started = false,
): Recorded {
  const constructed: Recorded["constructed"] = [];
  const drained: string[] = [];
  const create = ((config: LiveCoreConfig, deps: LiveCoreDeps) => {
    constructed.push({ config, deps });
    return {
      start: () => Promise.resolve(started ? { kind: "started" } : { ...refusal, issues: [] }),
      engine: () => contracts.err(refusal),
      drain: (deadline: string) => {
        drained.push(deadline);
        return Promise.resolve({ kind: "drained", completed: true, suspended: 0, stopped: [] });
      },
      status: () => ({ state: "refused" }),
    };
  }) as unknown as typeof createLiveCoreComposition;
  return { constructed, drained, create };
}
