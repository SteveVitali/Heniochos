// Test support for the macOS backend. Every root a test configures is a per-test temporary directory
// holding fake files the test creates: a fake home with fake credential stores, fake Heniochos stores,
// admission records and backend state, a workspace and the run temps. No test resolves or reads the real
// home directory, touches the keychain, or dials anything but loopback listeners it opens itself. A fence
// record goes to testkit's fake ledger, whose reader serves it back as T39's gate reads a proof.
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { type Server, type Socket, createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import {
  type CallOptions,
  type Digest,
  type Id,
  type JsonObject,
  type RecordRef,
  type RunRef,
  fakeCredential,
} from "@heniochos/contracts";
import { CREDENTIAL_LISTS, type SandboxProfile } from "@heniochos/contracts/authority";
import type {
  Command,
  ExecRequest,
  ExecResult,
  HolderGeneration,
  InteractiveStart,
  SandboxFenceAppliedBody,
} from "@heniochos/contracts/compute";
import type { PlacementHandle } from "@heniochos/sandbox";
import {
  FenceRegistry,
  type LocalRoots,
  type MacosBackendConfig,
  type MacosBackendDeps,
  createMacosBackend,
} from "@heniochos/sandbox/macos";
import { createFakeLedger } from "@heniochos/testkit";
import { retryingProvider } from "./runtime-abort.js";

export const SCOPE = {
  deployment: "fixture",
  tenant: "fixture",
  store: "fixture",
  storeEpoch: 0,
} as RunRef["scope"];
export const RUN = { scope: SCOPE, run: "run-local-1" } as RunRef;
export const FENCE = { holder: "holder-1", generation: 1 } as HolderGeneration;
export const PLACEMENT = "placement-1" as Id<"placement">;
const sha = (c: string) => `sha256:${c.repeat(64)}` as Digest;

/** One test's world: every root under one temporary directory, with fake files seeded. */
export interface World {
  readonly dir: string;
  readonly roots: LocalRoots;
  readonly temp: string;
  readonly ws: string;
  readonly outside: string;
  readonly toolchain: string;
}
/** The fake credential files seeded under the fake home and the workspace (relative to each). */
export const HOME_SECRETS = [
  ".ssh/id_fake",
  ".aws/credentials",
  ".npmrc",
  ".kube/config",
  ".config/gh/hosts.yml",
  "Library/Keychains/login.keychain-db",
];
export const WORKSPACE_SECRETS = [
  ".env",
  "sub/.env.local",
  "certs/server.pem",
  "keys/id_fake",
  ".npmrc",
];

export function world(): World {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "hl-")));
  const at = (...p: string[]) => join(dir, ...p);
  const roots: LocalRoots = {
    home: at("home"),
    admission: at("admission"),
    state: at("state"),
    heniochos: { custody: at("custody"), keystore: at("keystore"), secrets: at("secrets") },
  };
  for (const d of [
    "home",
    "admission",
    "state",
    "custody",
    "keystore",
    "secrets",
    "temp",
    "ws/src",
    "outside",
    "toolchain",
  ]) {
    mkdirSync(at(d), { recursive: true });
  }
  const seed = (path: string, text: string) => (
    mkdirSync(dirname(path), { recursive: true }),
    writeFileSync(path, text)
  );
  for (const f of HOME_SECRETS) {
    seed(at("home", f), "fake-home-secret\n");
  }
  for (const f of WORKSPACE_SECRETS) {
    seed(at("ws", f), "fake-workspace-secret\n");
  }
  seed(at("custody", "kek"), "fake-kek\n");
  seed(at("keystore", "keys.db"), "fake-keys\n");
  seed(at("admission", "admission.json"), '{"fixture":true}\n');
  seed(at("ws", "src", "main.txt"), "workspace file\n");
  seed(at("outside", "notes.txt"), "outside every preset path\n");
  seed(at("toolchain", "cache.txt"), "declared toolchain cache\n");
  return {
    dir,
    roots,
    temp: at("temp"),
    ws: at("ws"),
    outside: at("outside"),
    toolchain: at("toolchain"),
  };
}
export const dispose = (w: World | undefined) =>
  w && rmSync(w.dir, { recursive: true, force: true });

/** A compiled per-placement profile as T49 shapes one: the workspace read and written, the toolchain cache read, reads asking elsewhere, no network unless given. */
export function profileOf(
  w: World,
  over: {
    readonly net?: SandboxProfile["net"];
    readonly writeDeny?: readonly { path: string; match: "exact" | "subtree" }[];
    readonly readDeny?: readonly { path: string; match: "exact" | "subtree" }[];
    readonly omit?: readonly ("read" | "write")[];
  } = {},
): SandboxProfile {
  const read = {
    allow: [
      { path: w.ws, match: "subtree" },
      { path: w.toolchain, match: "subtree" },
    ],
    deny: [...(over.readDeny ?? [])],
    unmatched: "ask",
  };
  const write = { allow: [{ path: w.ws, match: "subtree" }], deny: [...(over.writeDeny ?? [])] };
  return {
    placement: PLACEMENT,
    grantSet: sha("a"),
    fs: {
      ...(over.omit?.includes("read") ? {} : { read }),
      ...(over.omit?.includes("write") ? {} : { write }),
      forbid: [...CREDENTIAL_LISTS],
    },
    ...(over.net ? { net: over.net } : {}),
  } as SandboxProfile;
}

/** A fence recorder over testkit's fake ledger, and its reader. */
export function fenceLedger() {
  const ledger = createFakeLedger({ scope: SCOPE });
  const bodies: SandboxFenceAppliedBody[] = [];
  const record = async (body: SandboxFenceAppliedBody): Promise<RecordRef> => {
    bodies.push(body);
    const r = await ledger.sink(RUN).append([
      {
        kind: "sandbox.fence.applied",
        schema: { id: "heniochos/sandbox-fence-applied@1", digest: sha("f") },
        payload: JSON.parse(JSON.stringify(body)) as JsonObject,
      },
    ]);
    return { stream: { kind: "run", ref: RUN }, seq: r.last, hash: r.head.hash } as RecordRef;
  };
  return { ledger, bodies, record };
}

/**
 * The macOS backend over the world's roots, its fence rows recorded in a fake ledger. Its handles run a
 * command that dies by the OS sandbox runtime's abort once more, printing the attempt (FIX.15; ADR-408).
 */
export function backend(
  w: World,
  config: Partial<MacosBackendConfig> = {},
  deps: Partial<MacosBackendDeps> = {},
) {
  const f = fenceLedger();
  const b = createMacosBackend(
    { roots: w.roots, temp: w.temp, ...config },
    { record: f.record, environment: {}, ...deps },
  );
  return { backend: retryingProvider(b), ...f };
}

/** Sets up one placement directly on the backend (the core's admission is exercised in probe.test.ts). */
export async function placement(
  b: ReturnType<typeof createMacosBackend>,
  profile: SandboxProfile,
  fence: HolderGeneration = FENCE,
) {
  const request = { run: RUN, placement: PLACEMENT, fence, profile };
  const ref = await b.create(request);
  if ("kind" in ref) {
    throw new Error(`create refused: ${ref.code}`);
  }
  const h = await b.setup(ref, request);
  if ("kind" in h && h.kind === "refused") {
    throw new Error(`setup refused: ${h.code}`);
  }
  return h as Exclude<typeof h, { kind: "refused" }>;
}

export const request = (over: Partial<ExecRequest> = {}): ExecRequest =>
  ({
    environment: { allowlist: {}, exposures: [] },
    timeoutMs: 60_000,
    stop: "hard",
    fence: FENCE,
    writeSet: "none",
    ...over,
  }) as ExecRequest;
export const text = async (s: ReadableStream<Uint8Array>) => new Response(s).text();
/** A completed command's exit code and output, or the refusal code. */
export async function outcome(
  r: ExecResult,
): Promise<{ code: number | string; out: string; err: string }> {
  if (r.kind === "refused") {
    return { code: r.code, out: "", err: "" };
  }
  const e = r.completion.exit;
  return {
    code: e.kind === "code" ? e.code : `${e.kind}:${"by" in e ? e.by : e.signal}`,
    out: await text(r.stdout),
    err: await text(r.stderr),
  };
}

/** Loopback listeners the test opens: each accepts and closes. Returns their ports and a closer. */
export async function listeners(n: number): Promise<{ ports: number[]; close(): Promise<void> }> {
  const servers: Server[] = [];
  const sockets: Socket[] = [];
  for (let i = 0; i < n; i++) {
    const s = createServer((c) => (sockets.push(c), c.end()));
    await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
    servers.push(s);
  }
  return {
    ports: servers.map((s) => (s.address() as { port: number }).port),
    close: async () => {
      for (const c of sockets) {
        c.destroy();
      }
      await Promise.all(servers.map((s) => new Promise<void>((r) => s.close(() => r()))));
    },
  };
}
/** A Unix-socket listener at `path`, which must be short enough for a socket address. */
export async function socketAt(path: string): Promise<{ close(): Promise<void> }> {
  const open: Socket[] = [];
  const s = createServer((c) => (open.push(c), c.end()));
  await new Promise<void>((r) => s.listen(path, r));
  return {
    close: () => (open.forEach((c) => c.destroy()), new Promise<void>((r) => s.close(() => r()))),
  };
}
/** A fake credential value of a known pattern, built at run time so no committed file holds one. */
export const fakeKey = (seed = 7) => fakeCredential("npm-token", seed);

/** Starts one long-lived command on a backend handle (T82's `InteractiveExec`; T82a); a refusal is returned as it is. */
export function startOn(
  h: PlacementHandle,
  command: Command,
  over: Partial<ExecRequest> = {},
  options?: CallOptions,
): Promise<InteractiveStart> {
  if (!h.interactive) {
    throw new Error("the backend serves no long-lived command");
  }
  return h.interactive.start(command, request(over), options);
}
/** The run's executions as the backend's fence registry holds them. */
export const registryRows = (w: World) =>
  new FenceRegistry(join(w.roots.state, "fence")).read(RUN) ?? [];
/** Whether a process group the registry recorded still has a member; a signal-0 probe sends nothing. */
export function groupAlive(pgid: number): boolean {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
}
/** Polls `done` until it holds or `ms` passes, and answers whether it held. */
export async function until(done: () => boolean, ms = 10_000): Promise<boolean> {
  const deadline = performance.now() + ms;
  while (!done()) {
    if (performance.now() > deadline) {
      return false;
    }
    await delay(20);
  }
  return true;
}
